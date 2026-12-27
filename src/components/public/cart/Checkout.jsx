"use client";

import { orderService } from "@/services/order.service";
import { useCartStore, useCartHydration } from "@/store/cartStore";
import { useAuthStore } from "@/store/authStore";
import { ProductImage } from "@/components/ui/ProductImage";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import CheckoutSkeleton from "@/components/ui/skeletons/CheckoutSkeleton";
import { CHECKOUT_CONFIG, formatPrice, getCountryName } from "@/config/checkout.config";
import { calculateGiftPersonalizationFee } from "@/utils/giftPricing.utils";
import { validateCheckoutForm } from "@/lib/validators/checkout.validator";
import { cn } from "@/lib/utils";
import { ChevronDown, ShieldCheck, Lock, Gift, Sparkles, AlertCircle } from "lucide-react";
import PaymentMethodLogos, { StripeLogo } from "@/components/public/cart/PaymentMethodLogos";
import CountryCombobox from "@/components/ui/CountryCombobox";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import toast from "react-hot-toast";

const PLACEHOLDER_IMAGE = "https://placehold.co/400x400/e2e8f0/1e293b?text=No+Image";
const DRAFT_STORAGE_KEY = "qkey_checkout_draft";

// Shared input styling for consistent premium form fields
const inputClass = (hasError) =>
    `w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-[#2E2A24] placeholder:text-[#A99B7F] transition-all duration-300 focus:outline-none focus:ring-2 ${hasError
        ? "border-red-400 focus:border-red-500 focus:ring-red-500/15"
        : "border-[#E5DCC8] focus:border-[#C6922D]/60 focus:ring-[#C6922D]/15 hover:border-[#C9BB9C]"
    }`;

function Field({ label, htmlFor, required = false, error, children }) {
    return (
        <div>
            <label htmlFor={htmlFor} className="mb-1.5 block text-[13px] font-medium text-[#5C5346]">
                {label} {required && <span className="text-red-500">*</span>}
            </label>
            {children}
            {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
        </div>
    );
}

export default function Checkout() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const orderId = searchParams.get("orderId");
    const reduceMotion = useReducedMotion();
    const isHydrated = useCartHydration();

    const { user } = useAuthStore();
    const {
        cart,
        clearCart,
        getTotalPrice,
        getTotalQuantity,
        hasItems,
        validateStock,
        getCheckoutItems,
    } = useCartStore();

    const [loading, setLoading] = useState(false);
    const [pageLoading, setPageLoading] = useState(false);
    const [imageErrors, setImageErrors] = useState({});
    const [existingOrder, setExistingOrder] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isRedirecting, setIsRedirecting] = useState(false);
    const [fieldErrors, setFieldErrors] = useState({});
    const [checkoutError, setCheckoutError] = useState(null);
    const [currentStep, setCurrentStep] = useState(1); // 1: Shipping, 2: Payment, 3: Final Review
    const [expandedGiftItems, setExpandedGiftItems] = useState({});
    const progressRestoredRef = useRef(false);
    const PROGRESS_STORAGE_KEY = "qkey_checkout_progress";
    const idempotencyStateRef = useRef({ fingerprint: null, key: null });

    const getCheckoutIdempotencyKey = (payloadWithoutKey) => {
        const fingerprint = JSON.stringify(payloadWithoutKey);
        if (
            idempotencyStateRef.current.fingerprint === fingerprint &&
            idempotencyStateRef.current.key
        ) {
            return idempotencyStateRef.current.key;
        }
        const newKey =
            typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
                ? crypto.randomUUID()
                : `chk_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
        idempotencyStateRef.current = { fingerprint, key: newKey };
        return newKey;
    };

    const [formData, setFormData] = useState(() => {
        if (typeof window !== "undefined") {
            try {
                const savedDraft = sessionStorage.getItem(DRAFT_STORAGE_KEY);
                if (savedDraft) {
                    const parsed = JSON.parse(savedDraft);
                    if (parsed && typeof parsed === "object") {
                        return {
                            email: parsed.email || "",
                            fullName: parsed.fullName || "",
                            phone: parsed.phone || "",
                            address: parsed.address || "",
                            city: parsed.city || "",
                            state: parsed.state || "",
                            postalCode: parsed.postalCode || "",
                            country: "US",
                            purchaseType: parsed.purchaseType || CHECKOUT_CONFIG.defaults.purchaseType,
                            giftMessage: parsed.giftMessage || "",
                            giftSenderName: parsed.giftSenderName || "",
                        };
                    }
                }
            } catch (e) {
                console.warn("Failed to load checkout draft:", e);
            }
        }
        return {
            email: "",
            fullName: "",
            phone: "",
            address: "",
            city: "",
            state: "",
            postalCode: "",
            country: "US",
            purchaseType: CHECKOUT_CONFIG.defaults.purchaseType,
            giftMessage: "",
            giftSenderName: "",
        };
    });

    // Get checkout items from cart
    const checkoutItems = useMemo(() => {
        if (orderId && existingOrder?.product) {
            // Legacy single product order
            return [
                {
                    id: existingOrder.product._id,
                    name: existingOrder.product.name,
                    price: existingOrder.product.price,
                    qty: existingOrder.quantity || 1,
                    img: existingOrder.product.image?.url || PLACEHOLDER_IMAGE,
                },
            ];
        }

        // Multi-product from cart
        if (cart.length > 0) {
            return cart.map(item => ({
                id: item.id,
                name: item.name,
                price: item.price,
                qty: item.qty || 1,
                img: item.img || PLACEHOLDER_IMAGE,
                purchaseType: item.purchaseType || CHECKOUT_CONFIG.defaults.purchaseType,
                giftOption: item.giftOption || "same",
                giftMessage: item.giftMessage || null,
                giftSenderName: item.giftSenderName || null,
                giftMessages: item.giftMessages || [],
            }));
        }

        return [];
    }, [orderId, existingOrder, cart]);

    const firstItem = checkoutItems?.[0];

    // Persist form data draft to sessionStorage on changes
    useEffect(() => {
        if (typeof window !== "undefined") {
            try {
                sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(formData));
            } catch (e) {
                // Ignore storage issues
            }
        }
    }, [formData]);

    // Structural cart signature (excludes gift message/recipient/sender text so gift-only edits preserve step progress)
    const cartStructuralSignature = useMemo(() => {
        if (!Array.isArray(cart) || cart.length === 0) return "";
        return cart
            .map((i) => `${i.id}:${i.qty || 1}:${i.price}:${i.purchaseType || "self"}`)
            .sort()
            .join("|");
    }, [cart]);

    // Restore & revalidate persisted checkout step once cart hydrates
    useEffect(() => {
        if (!isHydrated || typeof window === "undefined") return;
        if (!cartStructuralSignature) {
            try {
                sessionStorage.removeItem(PROGRESS_STORAGE_KEY);
            } catch {}
            return;
        }
        if (progressRestoredRef.current) return;
        progressRestoredRef.current = true;

        try {
            const raw = sessionStorage.getItem(PROGRESS_STORAGE_KEY);
            if (!raw) return;
            const saved = JSON.parse(raw);
            if (!saved || typeof saved.step !== "number" || saved.step <= 1) return;

            const hasValidShipping = Boolean(
                formData.email?.trim() &&
                formData.fullName?.trim() &&
                formData.address?.trim() &&
                formData.city?.trim() &&
                formData.state?.trim() &&
                formData.postalCode?.trim()
            );

            if (!hasValidShipping) {
                setCurrentStep(1);
                return;
            }

            // If cart structure (items/qty/prices) changed, step back to Step 2 (Payment/totals revalidation)
            if (saved.cartSignature !== cartStructuralSignature) {
                setCurrentStep(Math.min(saved.step, 2));
                return;
            }

            // Gift-only edit (or unchanged cart): restore previous valid step (e.g. Step 3 Final Review)
            setCurrentStep(Math.min(Math.max(1, saved.step), 3));
        } catch {
            // Ignore malformed storage
        }
    }, [isHydrated, cartStructuralSignature, formData]);

    // Persist current checkout step + structural cart signature
    useEffect(() => {
        if (!isHydrated || typeof window === "undefined" || !cartStructuralSignature) return;
        try {
            sessionStorage.setItem(
                PROGRESS_STORAGE_KEY,
                JSON.stringify({ step: currentStep, cartSignature: cartStructuralSignature })
            );
        } catch {
            // Ignore storage issues
        }
    }, [isHydrated, currentStep, cartStructuralSignature]);

    // Set user data to form if not already filled
    useEffect(() => {
        if (user) {
            setFormData((prev) => ({
                ...prev,
                email: prev.email || user.email || "",
                fullName: prev.fullName || user.name || "",
            }));
        }
    }, [user]);

    // Fetch existing order
    useEffect(() => {
        const fetchOrder = async () => {
            if (!orderId) return;

            try {
                setPageLoading(true);
                const response = await orderService.getOrderStatus(orderId);
                const orderData = response.data || response;
                setExistingOrder(orderData);

                setFormData((prev) => ({
                    ...prev,
                    purchaseType: orderData?.purchaseType || CHECKOUT_CONFIG.defaults.purchaseType,
                    giftMessage: orderData?.giftMessage || "",
                }));
            } catch (error) {
                console.error("Failed to load order:", error);
                toast.error("Failed to load order details");
            } finally {
                setPageLoading(false);
            }
        };

        fetchOrder();
    }, [orderId]);

    // Pre-populate gift status and message from cart items if user configured it on product page
    useEffect(() => {
        if (!orderId && isHydrated && checkoutItems.length > 0) {
            const giftItem = checkoutItems.find(
                (item) => item.purchaseType === "gift" || Boolean(item.giftMessage)
            );
            if (giftItem) {
                setFormData((prev) => {
                    if (prev.purchaseType === "gift" && (prev.giftMessage || !giftItem.giftMessage)) {
                        return prev;
                    }
                    return {
                        ...prev,
                        purchaseType: "gift",
                        giftMessage: giftItem.giftMessage || prev.giftMessage || "",
                        giftSenderName: giftItem.giftSenderName || prev.giftSenderName || "",
                    };
                });
            }
        }
    }, [orderId, isHydrated, checkoutItems]);

    // Calculate totals
    const subtotal = checkoutItems.reduce((sum, item) => sum + (item.price * (item.qty || 1)), 0);
    const giftFee =
        orderId && existingOrder
            ? Number(existingOrder.giftFee || 0)
            : calculateGiftPersonalizationFee({
                  items: checkoutItems,
                  purchaseType: formData.purchaseType,
                  giftMessage: formData.giftMessage,
              });
    const shippingCost = CHECKOUT_CONFIG.shipping.cost;
    const total = subtotal + giftFee + shippingCost;

    // Validate cart before checkout
    const validateCart = async () => {
        const errors = await validateStock();
        if (errors.length > 0) {
            for (const error of errors) {
                toast.error(
                    `${error.name}: Only ${error.available} available, you requested ${error.requested}`
                );
            }
            return false;
        }
        return true;
    };

    // Build checkout payload with items
    const buildCheckoutPayload = () => {
        if (orderId) {
            return {
                orderId,
                fullName: formData.fullName,
                email: formData.email,
                phone: formData.phone,
                address: formData.address,
                city: formData.city,
                state: formData.state,
                postalCode: formData.postalCode,
                country: formData.country,
            };
        }

        const cartItems = getCheckoutItems();

        // Determine if this order or any item is a gift, and resolve unified message
        const isGiftOrder =
            formData.purchaseType === "gift" || cartItems.some((item) => item.purchaseType === "gift");

        const hasDifferentGiftOption = cartItems.some(
            (item) => item.purchaseType === "gift" && item.giftOption === "different"
        );

        const resolvedGiftMessage = isGiftOrder
            ? (cartItems.find((item) => item.giftMessage)?.giftMessage?.trim() || formData.giftMessage?.trim() || null)
            : null;
        const resolvedGiftSenderName = isGiftOrder
            ? (cartItems.find((item) => item.giftSenderName)?.giftSenderName?.trim() || formData.giftSenderName?.trim() || null)
            : null;

        // Convert to backend expected format (preserve per-item purchaseType in mixed carts)
        const hasAnyExplicitGiftItem = cartItems.some((i) => i.purchaseType === "gift");
        const items = cartItems.map(item => {
            const isItemGift = hasAnyExplicitGiftItem
                ? item.purchaseType === "gift"
                : (isGiftOrder && (item.purchaseType === "gift" || formData.purchaseType === "gift"));
            const itemGiftOption = isItemGift ? (item.giftOption || "same") : "same";
            const itemMessages = isItemGift && itemGiftOption === "different" && Array.isArray(item.giftMessages)
                ? item.giftMessages
                : [];

            return {
                product: item.productId,
                quantity: item.quantity || 1,
                purchaseType: isItemGift ? "gift" : (item.purchaseType || "self"),
                giftOption: itemGiftOption,
                giftMessage: isItemGift ? (item.giftMessage || resolvedGiftMessage || null) : null,
                giftSenderName: isItemGift ? (item.giftSenderName || resolvedGiftSenderName || null) : null,
                giftMessages: itemMessages,
            };
        });

        // Collect all distinct gift messages across items
        const allGiftMessages = items.flatMap(i => i.giftMessages || []);

        const basePayload = {
            items,
            // Legacy support for single product
            productId: items.length === 1 ? items[0].product : undefined,
            quantity: items.length === 1 ? items[0].quantity : undefined,
            purchaseType: isGiftOrder ? "gift" : "self",
            giftOption: hasDifferentGiftOption ? "different" : "same",
            giftMessage: isGiftOrder ? resolvedGiftMessage : null,
            giftSenderName: isGiftOrder ? resolvedGiftSenderName : null,
            giftMessages: allGiftMessages.length > 0 ? allGiftMessages : undefined,
            fullName: formData.fullName,
            email: formData.email,
            phone: formData.phone,
            address: formData.address,
            city: formData.city,
            state: formData.state,
            postalCode: formData.postalCode,
            country: "US",
        };

        return {
            ...basePayload,
            idempotencyKey: getCheckoutIdempotencyKey(basePayload),
        };
    };

    // Handle checkout submission
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (isSubmitting || loading || isRedirecting) return;

        // Validate cart
        if (!orderId && !hasItems()) {
            toast.error("Your cart is empty. Please add items before checking out.");
            router.push("/shop");
            return;
        }

        // Use extracted validation (passes authoritative checkoutItems for multi-gift validation)
        const validation = validateCheckoutForm(formData, checkoutItems);
        if (!validation.valid) {
            setFieldErrors(validation.errors);
            const firstError = Object.values(validation.errors)[0];
            if (firstError) toast.error(firstError);
            return;
        }

        // Clear field and checkout errors
        setFieldErrors({});
        setCheckoutError(null);

        setIsSubmitting(true);
        setLoading(true);

        try {
            if (!orderId) {
                const isValid = await validateCart();
                if (!isValid) {
                    setLoading(false);
                    setIsSubmitting(false);
                    return;
                }
            }

            const payload = buildCheckoutPayload();
            console.log("Checkout payload:", payload);

            const response = await orderService.createCheckout(payload);

            if (response?.data?.url) {
                if (typeof window !== "undefined") {
                    try {
                        sessionStorage.removeItem(DRAFT_STORAGE_KEY);
                        sessionStorage.removeItem(PROGRESS_STORAGE_KEY);
                    } catch (e) {}
                }
                // Do NOT clear cart here - will be cleared on success page
                setIsRedirecting(true);
                window.location.href = response.data.url;
                return;
            }

            throw new Error("No checkout URL received");
        } catch (error) {
            console.error("Checkout failed:", error);

            let errorMessage = "Something went wrong. Please try again.";
            if (error.response?.data?.message) {
                errorMessage = error.response.data.message;
            } else if (error.response?.data?.error) {
                errorMessage = typeof error.response.data.error === "string" 
                    ? error.response.data.error 
                    : JSON.stringify(error.response.data.error);
            } else if (error.message) {
                errorMessage = error.message;
            }

            setCheckoutError(errorMessage);
            toast.error(errorMessage);
            setIsRedirecting(false);
        } finally {
            if (!isRedirecting) {
                setLoading(false);
                setIsSubmitting(false);
            }
        }
    };

    // Image error handler
    const handleImageError = (productId) => {
        setImageErrors((prev) => ({ ...prev, [productId]: true }));
    };

    const getImageUrl = (item) => {
        if (imageErrors[item.id]) return PLACEHOLDER_IMAGE;
        return item.img || PLACEHOLDER_IMAGE;
    };

    // Loading & hydration guard — premium skeleton, no layout shift or flash of empty cart
    if (!isHydrated || pageLoading) {
        return <CheckoutSkeleton />;
    }

    // Redirecting state - Show loading while redirecting to Stripe
    if (isRedirecting) {
        return (
            <section className="max-w-7xl mx-auto py-32 px-4 text-center">
                <div className="bg-[#FDFBF6] p-8 sm:p-10 rounded-2xl border border-[#EDE4D0] max-w-md mx-auto shadow-sm">
                    <div className="flex flex-col items-center gap-4">
                        <div className="relative flex items-center justify-center">
                            <div className="absolute inset-0 rounded-full bg-amber-500/20 blur-md animate-pulse" />
                            <svg
                                className="relative h-7 w-7 animate-spin text-amber-500"
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                                aria-hidden="true"
                            >
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                                <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                        </div>
                        <p className="text-sm font-medium tracking-wide text-[#5C5346]">Redirecting to secure payment...</p>
                    </div>
                </div>
            </section>
        );
    }

    // Empty cart - Only show when fully hydrated, not submitting, and not redirecting
    if (!orderId && isHydrated && !hasItems() && !isSubmitting && !loading) {
        return (
            <section className="max-w-7xl mx-auto py-32 px-4 text-center">
                <div className="bg-[#FDFBF6] p-8 rounded-2xl border border-[#EDE4D0] max-w-md mx-auto">
                    <h2 className="text-2xl font-bold text-[#2E2A24] mb-4">Your cart is empty</h2>
                    <p className="text-[#8A7A5C] mb-6">Add some products to your cart before checking out.</p>
                    <Link
                        href="/shop"
                        className="inline-block bg-[#2E2A24] text-white px-6 py-3 rounded-md hover:bg-[#1F1C18] transition cursor-pointer"
                    >
                        Continue Shopping
                    </Link>
                </div>
            </section>
        );
    }

    // Check if cart has multiple items
    const hasMultipleItems = checkoutItems.length > 1;
    const checkoutGiftItems = checkoutItems.filter((item) => item.purchaseType === "gift");
    const hasGiftItems = checkoutGiftItems.length > 0 || formData.purchaseType === "gift";

    const handleContinueToPayment = () => {
        const { errors } = validateCheckoutForm({ ...formData, country: "US" });
        const shippingKeys = ["phone", "fullName", "address", "city", "state", "postalCode", "country"];
        const shippingErrors = {};
        for (const k of shippingKeys) {
            if (errors[k]) shippingErrors[k] = errors[k];
        }
        if (Object.keys(shippingErrors).length > 0) {
            setFieldErrors(shippingErrors);
            toast.error("Please complete all required USA shipping fields.");
            return;
        }
        setFieldErrors({});
        setCurrentStep(2);
    };

    const CHECKOUT_STEPS = [
        { id: 1, label: "Shipping" },
        { id: 2, label: "Payment" },
        { id: 3, label: "Final Review" },
    ];

    return (
        <motion.section
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-7xl mx-auto py-12 sm:py-16 px-4 sm:px-6 bg-[#FDFBF6] text-[#2E2A24]"
        >
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#2E2A24]">
                        {orderId ? "Complete Payment" : "Checkout"}
                    </h1>
                    <p className="mt-1 text-sm text-[#8A7A5C]">
                        {orderId ? "Finish securing your order" : "3-step secure checkout — Shipping, Payment, and Final Review"}
                    </p>
                </div>
                <Link
                    href={orderId ? "/dashboard/user/orders" : "/cart"}
                    className="text-sm font-medium text-[#A99B7F] transition-colors hover:text-[#A6782B] cursor-pointer"
                >
                    ← {orderId ? "Back to Orders" : "Back to Cart"}
                </Link>
            </div>

            {/* 3-Step Checkout Stepper: 1. Shipping -> 2. Payment -> 3. Final Review */}
            <div className="mb-8 flex items-center justify-between gap-2 rounded-2xl border border-[#EDE4D0]/80 bg-white p-3.5 sm:p-4 shadow-xs" role="navigation" aria-label="Checkout steps">
                {CHECKOUT_STEPS.map((step, idx) => {
                    const isActive = currentStep === step.id;
                    const isCompleted = currentStep > step.id;
                    return (
                        <div key={step.id} className="flex flex-1 items-center gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    if (step.id < currentStep) setCurrentStep(step.id);
                                }}
                                disabled={step.id > currentStep}
                                className={cn(
                                    "flex items-center gap-2 text-left transition-colors",
                                    step.id < currentStep ? "cursor-pointer" : "cursor-default"
                                )}
                            >
                                <span
                                    className={cn(
                                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors",
                                        isActive
                                            ? "bg-[#2E2A24] text-white"
                                            : isCompleted
                                            ? "bg-[#2E5B3A] text-white"
                                            : "bg-[#F5EDDC] text-[#8A7A5C]"
                                    )}
                                >
                                    {isCompleted ? "✓" : step.id}
                                </span>
                                <span
                                    className={cn(
                                        "text-xs sm:text-sm font-semibold",
                                        isActive ? "text-[#2E2A24]" : isCompleted ? "text-[#2E5B3A]" : "text-[#A99B7F]"
                                    )}
                                >
                                    {step.label}
                                </span>
                            </button>
                            {idx < CHECKOUT_STEPS.length - 1 && (
                                <div className={cn("h-px flex-1 mx-2", isCompleted ? "bg-[#2E5B3A]/40" : "bg-[#EDE4D0]")} />
                            )}
                        </div>
                    );
                })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 lg:gap-12 items-start">
                {/* LEFT: 3-Step Checkout Form */}
                <div className="lg:col-span-3">
                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* STEP 1: SHIPPING (Contact + USA Shipping Address) */}
                        {currentStep === 1 && (
                            <div className="space-y-6">
                                <div className="rounded-2xl border border-[#EDE4D0]/80 bg-white p-5 sm:p-6 shadow-[0_2px_12px_-4px_rgb(60_45_15/0.06)]">
                                    <h2 className="mb-5 flex items-center gap-2 text-base font-bold tracking-tight text-[#2E2A24]">
                                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2E2A24] text-[13px] font-bold text-white">1</span>
                                        Shipping Details (USA Only)
                                    </h2>

                                    <div className="space-y-4">
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <Field label="Full name" htmlFor="fullName" required error={fieldErrors.fullName}>
                                                <input
                                                    id="fullName"
                                                    type="text"
                                                    required
                                                    placeholder="John Doe"
                                                    value={formData.fullName}
                                                    onChange={(e) => {
                                                        setFormData({ ...formData, fullName: e.target.value });
                                                        if (fieldErrors.fullName) {
                                                            const { errors } = validateCheckoutForm({ ...formData, fullName: e.target.value });
                                                            setFieldErrors(prev => ({ ...prev, fullName: errors.fullName }));
                                                        }
                                                    }}
                                                    className={inputClass(fieldErrors.fullName)}
                                                    disabled={isSubmitting || loading || isRedirecting}
                                                    aria-label="Full name"
                                                />
                                            </Field>

                                            <Field label="Phone number (Optional)" htmlFor="phone" error={fieldErrors.phone}>
                                                <input
                                                    id="phone"
                                                    type="tel"
                                                    value={formData.phone}
                                                    onChange={(e) => {
                                                        setFormData({ ...formData, phone: e.target.value });
                                                        if (fieldErrors.phone) {
                                                            const { errors } = validateCheckoutForm({ ...formData, phone: e.target.value });
                                                            setFieldErrors(prev => ({ ...prev, phone: errors.phone }));
                                                        }
                                                    }}
                                                    placeholder="+1 (555) 000-0000"
                                                    className={inputClass(fieldErrors.phone)}
                                                    disabled={isSubmitting || loading || isRedirecting}
                                                    aria-label="Phone number"
                                                />
                                            </Field>
                                        </div>

                                        {/* USA-Only Domestic Shipping Country */}
                                        <Field label="Country" htmlFor="country" required error={fieldErrors.country}>
                                            <div className="flex items-center justify-between rounded-xl border border-[#E5DCC8] bg-[#FDFBF6] px-4 py-2.5 text-sm text-[#2E2A24]">
                                                <span className="font-medium">🇺🇸 United States (USA)</span>
                                                <span className="rounded-full bg-[#E4F2E8] px-2.5 py-0.5 text-[11px] font-semibold text-[#2E5B3A]">
                                                    Domestic Shipping Only
                                                </span>
                                            </div>
                                        </Field>

                                        <Field label="Street Address" htmlFor="address" required error={fieldErrors.address}>
                                            <input
                                                id="address"
                                                type="text"
                                                required
                                                placeholder="123 Main Street"
                                                value={formData.address}
                                                onChange={(e) => {
                                                    setFormData({ ...formData, address: e.target.value });
                                                    if (fieldErrors.address) {
                                                        const { errors } = validateCheckoutForm({ ...formData, address: e.target.value });
                                                        setFieldErrors(prev => ({ ...prev, address: errors.address }));
                                                    }
                                                }}
                                                className={inputClass(fieldErrors.address)}
                                                disabled={isSubmitting || loading || isRedirecting}
                                                aria-label="Address"
                                            />
                                        </Field>

                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                            <Field label="City" htmlFor="city" required error={fieldErrors.city}>
                                                <input
                                                    id="city"
                                                    type="text"
                                                    placeholder="City"
                                                    value={formData.city}
                                                    onChange={(e) => {
                                                        setFormData({ ...formData, city: e.target.value });
                                                        if (fieldErrors.city) {
                                                            const { errors } = validateCheckoutForm({ ...formData, city: e.target.value });
                                                            setFieldErrors(prev => ({ ...prev, city: errors.city }));
                                                        }
                                                    }}
                                                    className={inputClass(fieldErrors.city)}
                                                    disabled={isSubmitting || loading || isRedirecting}
                                                    aria-label="City"
                                                />
                                            </Field>
                                            <Field label="State" htmlFor="state" required error={fieldErrors.state}>
                                                <input
                                                    id="state"
                                                    type="text"
                                                    placeholder="e.g. CA, NY, TX"
                                                    value={formData.state}
                                                    onChange={(e) => {
                                                        setFormData({ ...formData, state: e.target.value });
                                                        if (fieldErrors.state) {
                                                            const { errors } = validateCheckoutForm({ ...formData, state: e.target.value });
                                                            setFieldErrors(prev => ({ ...prev, state: errors.state }));
                                                        }
                                                    }}
                                                    className={inputClass(fieldErrors.state)}
                                                    disabled={isSubmitting || loading || isRedirecting}
                                                    aria-label="State"
                                                />
                                            </Field>
                                            <Field label="ZIP Code" htmlFor="postalCode" required error={fieldErrors.postalCode}>
                                                <input
                                                    id="postalCode"
                                                    type="text"
                                                    placeholder="ZIP"
                                                    value={formData.postalCode}
                                                    onChange={(e) => {
                                                        setFormData({ ...formData, postalCode: e.target.value });
                                                        if (fieldErrors.postalCode) {
                                                            const { errors } = validateCheckoutForm({ ...formData, postalCode: e.target.value });
                                                            setFieldErrors(prev => ({ ...prev, postalCode: errors.postalCode }));
                                                        }
                                                    }}
                                                    className={inputClass(fieldErrors.postalCode)}
                                                    disabled={isSubmitting || loading || isRedirecting}
                                                    aria-label="ZIP Code"
                                                />
                                            </Field>
                                        </div>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={handleContinueToPayment}
                                    className="w-full h-[52px] rounded-md bg-[#2E2A24] text-white text-sm font-bold hover:bg-[#1F1C18] transition-all cursor-pointer shadow-md"
                                >
                                    Continue to Payment →
                                </button>
                            </div>
                        )}

                        {/* STEP 2: PAYMENT */}
                        {currentStep === 2 && (
                            <div className="space-y-6">
                                <div className="rounded-2xl border border-[#EDE4D0]/80 bg-white p-5 sm:p-6 shadow-[0_2px_12px_-4px_rgb(60_45_15/0.06)]">
                                    <h2 className="mb-4 flex items-center gap-2 text-base font-bold tracking-tight text-[#2E2A24]">
                                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2E2A24] text-[13px] font-bold text-white">2</span>
                                        Payment Method
                                    </h2>

                                    <div className="rounded-xl border-2 border-[#C6922D] bg-[#FDFBF7] p-4 sm:p-5 space-y-3.5">
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-10 items-center justify-center rounded-xl border border-[#E5DCC8] bg-white px-3 shadow-2xs">
                                                    <StripeLogo className="h-4.5 w-auto" />
                                                </div>
                                                <div>
                                                    <p className="text-sm font-semibold text-[#2E2A24]">
                                                        Secure Stripe Checkout
                                                    </p>
                                                    <p className="text-xs text-[#8A7A5C]">
                                                        Powered by Stripe
                                                    </p>
                                                </div>
                                            </div>
                                            <PaymentMethodLogos />
                                        </div>

                                        <p className="text-xs text-[#5C5346] leading-relaxed">
                                            Pay securely with your credit or debit card on Stripe&apos;s encrypted checkout page after final review.
                                        </p>

                                        <div className="flex items-center gap-2 border-t border-[#EDE4D0]/70 pt-3 text-[11px] font-medium text-[#2E5B3A]">
                                            <ShieldCheck size={13} className="shrink-0" />
                                            <span>256-bit SSL encrypted · Card details are handled directly by Stripe</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setCurrentStep(1)}
                                        className="h-[52px] px-5 rounded-md border border-[#E5DCC8] bg-white text-sm font-semibold text-[#5C5346] hover:bg-[#F5EDDC]/40 transition cursor-pointer"
                                    >
                                        ← Back
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setCurrentStep(3)}
                                        className="flex-1 h-[52px] rounded-md bg-[#2E2A24] text-white text-sm font-bold hover:bg-[#1F1C18] transition-all cursor-pointer shadow-md"
                                    >
                                        Continue to Final Review →
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* STEP 3: FINAL REVIEW */}
                        {currentStep === 3 && (
                            <div className="space-y-6">
                                <div className="rounded-2xl border border-[#EDE4D0]/80 bg-white p-5 sm:p-6 shadow-[0_2px_12px_-4px_rgb(60_45_15/0.06)] space-y-5">
                                    <h2 className="flex items-center gap-2 text-base font-bold tracking-tight text-[#2E2A24]">
                                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2E2A24] text-[13px] font-bold text-white">3</span>
                                        Final Review
                                    </h2>

                                    {/* Shipping Review */}
                                    <div className="rounded-xl border border-[#EDE4D0] bg-[#FDFBF6] p-4 flex items-start justify-between gap-3">
                                        <div className="text-xs sm:text-sm space-y-0.5 text-[#5C5346]">
                                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8A7A5C]">Shipping Address (USA)</p>
                                            <p className="font-semibold text-[#2E2A24]">{formData.fullName}</p>
                                            <p>{formData.address}</p>
                                            <p>{formData.city}, {formData.state} {formData.postalCode}, United States</p>
                                            <p className="text-xs text-[#8A7A5C]">
                                                {formData.email
                                                    ? `${formData.email}${formData.phone ? ` · ${formData.phone}` : ""}`
                                                    : `Email collected on Stripe Checkout${formData.phone ? ` · ${formData.phone}` : ""}`}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setCurrentStep(1)}
                                            className="text-xs font-semibold text-[#A6782B] hover:underline cursor-pointer shrink-0"
                                        >
                                            Edit
                                        </button>
                                    </div>

                                    {/* Payment Review */}
                                    <div className="rounded-xl border border-[#EDE4D0] bg-[#FDFBF6] p-4 flex items-center justify-between gap-3">
                                        <div className="text-xs sm:text-sm text-[#5C5346]">
                                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8A7A5C]">Payment</p>
                                            <p className="font-semibold text-[#2E2A24]">Stripe Secure Checkout ({formatPrice(total)})</p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setCurrentStep(2)}
                                            className="text-xs font-semibold text-[#A6782B] hover:underline cursor-pointer shrink-0"
                                        >
                                            Edit
                                        </button>
                                    </div>

                                    {/* Read-only Gift Summary (Rendered directly from authoritative cart state, scalable for 10-20+ units) */}
                                    {hasGiftItems && (
                                        <div className="rounded-xl border border-[#C6922D]/35 bg-[#FDF8EE] p-4 space-y-3">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#A6782B]">
                                                    <Gift size={13} className="text-[#C6922D]" />
                                                    Gift Message Summary ·{" "}
                                                    {checkoutGiftItems.reduce((sum, g) => sum + (g.qty || 1), 0)} Gift{" "}
                                                    {checkoutGiftItems.reduce((sum, g) => sum + (g.qty || 1), 0) === 1 ? "Unit" : "Units"}
                                                </span>
                                                <Link
                                                    href={checkoutGiftItems[0]?.id ? `/cart?editGift=${checkoutGiftItems[0].id}` : "/cart"}
                                                    className="text-xs font-semibold text-[#A6782B] hover:underline"
                                                >
                                                    Edit in Cart
                                                </Link>
                                            </div>

                                            <div className="space-y-3">
                                                {checkoutGiftItems.map((giftItem, itemIdx) => {
                                                    const qty = giftItem.qty || 1;
                                                    const hasDifferentMsgs =
                                                        giftItem.giftOption === "different" &&
                                                        Array.isArray(giftItem.giftMessages) &&
                                                        giftItem.giftMessages.some((m) => m?.message?.trim());
                                                    const sharedMsg = giftItem.giftMessage?.trim() || formData.giftMessage?.trim() || "";
                                                    const sender = giftItem.giftSenderName?.trim() || formData.giftSenderName?.trim() || "";
                                                    const itemKey = giftItem.id || String(itemIdx);
                                                    const isExpanded = Boolean(expandedGiftItems[itemKey]);
                                                    const allEntries = hasDifferentMsgs ? giftItem.giftMessages.slice(0, qty) : [];
                                                    const PREVIEW_LIMIT = 3;
                                                    const visibleEntries =
                                                        allEntries.length > PREVIEW_LIMIT && !isExpanded
                                                            ? allEntries.slice(0, PREVIEW_LIMIT)
                                                            : allEntries;

                                                    return (
                                                        <div
                                                            key={itemKey}
                                                            className="space-y-1.5 pt-2 first:pt-0 border-t first:border-t-0 border-[#E5DCC8]"
                                                        >
                                                            {checkoutGiftItems.length > 1 && (
                                                                <div className="flex items-center justify-between gap-2">
                                                                    <p className="text-xs font-semibold text-[#2E2A24]">
                                                                        {giftItem.name} (×{qty})
                                                                    </p>
                                                                    <Link
                                                                        href={`/cart?editGift=${giftItem.id}`}
                                                                        className="text-[11px] font-semibold text-[#A6782B] hover:underline"
                                                                    >
                                                                        Edit
                                                                    </Link>
                                                                </div>
                                                            )}

                                                            {hasDifferentMsgs ? (
                                                                <div className="space-y-2">
                                                                    {visibleEntries.map((entry, idx) => (
                                                                        <div
                                                                            key={idx}
                                                                            className="rounded-lg border border-[#EDE4D0] bg-white/70 px-3 py-2 space-y-0.5"
                                                                        >
                                                                            <p className="text-[11px] font-semibold text-[#8A6D3B]">
                                                                                Gift #{entry?.tagIndex || idx + 1}
                                                                                {entry?.recipientName ? ` · For ${entry.recipientName}` : ""}
                                                                            </p>
                                                                            {entry?.message?.trim() ? (
                                                                                <p className="italic text-xs sm:text-sm text-[#2E2A24] leading-relaxed whitespace-pre-wrap">
                                                                                    &ldquo;{entry.message.trim()}&rdquo;
                                                                                </p>
                                                                            ) : (
                                                                                <p className="text-xs font-medium text-[#C25B5B]">
                                                                                    Message missing — click Edit in Cart
                                                                                </p>
                                                                            )}
                                                                        </div>
                                                                    ))}
                                                                    {allEntries.length > PREVIEW_LIMIT && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                                setExpandedGiftItems((prev) => ({
                                                                                    ...prev,
                                                                                    [itemKey]: !prev[itemKey],
                                                                                }))
                                                                            }
                                                                            className="text-xs font-semibold text-[#A6782B] hover:underline cursor-pointer"
                                                                        >
                                                                            {isExpanded
                                                                                ? "Show fewer Gift Messages"
                                                                                : `View all ${allEntries.length} Gift Messages`}
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            ) : sharedMsg ? (
                                                                <div className="space-y-1">
                                                                    <p className="italic text-xs sm:text-sm text-[#2E2A24] leading-relaxed whitespace-pre-wrap">
                                                                        &ldquo;{sharedMsg}&rdquo;
                                                                    </p>
                                                                    {qty > 1 && (
                                                                        <p className="text-[11px] font-medium text-[#8A7A5C]">
                                                                            Applies to all {qty} gift units
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            ) : (
                                                                <p className="text-xs font-medium text-[#C25B5B]">
                                                                    Gift message missing — click Edit in Cart to add one.
                                                                </p>
                                                            )}

                                                            {sender && (
                                                                <p className="text-xs font-medium text-[#8A6D3B]">
                                                                    From: {sender}
                                                                </p>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Inline Error Alert Banner */}
                                {checkoutError && (
                                    <motion.div
                                        initial={{ opacity: 0, y: -8 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -8 }}
                                        transition={{ duration: 0.2 }}
                                        className="rounded-xl border border-red-200 bg-red-50/90 p-4 text-sm text-red-700 flex items-start gap-3 shadow-sm"
                                        role="alert"
                                    >
                                        <AlertCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
                                        <div className="flex-1 min-w-0">
                                            <h4 className="font-semibold text-red-800 text-[13.5px]">Unable to process order</h4>
                                            <p className="mt-0.5 text-xs text-red-600 leading-relaxed break-words">{checkoutError}</p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setCheckoutError(null)}
                                            className="text-red-400 hover:text-red-600 cursor-pointer text-sm p-1 rounded-md transition-colors"
                                            aria-label="Dismiss error"
                                        >
                                            ✕
                                        </button>
                                    </motion.div>
                                )}

                                <div className="flex items-center gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setCurrentStep(2)}
                                        disabled={isSubmitting || loading || isRedirecting}
                                        className="h-[54px] px-5 rounded-md border border-[#E5DCC8] bg-white text-sm font-semibold text-[#5C5346] hover:bg-[#F5EDDC]/40 transition cursor-pointer disabled:opacity-50"
                                    >
                                        ← Back
                                    </button>
                                    {/* Submit Button */}
                                    {(() => {
                                        const isProcessing = Boolean(isSubmitting || loading || isRedirecting);
                                        const isEmpty = checkoutItems.length === 0;

                                        return (
                                            <button
                                                type="submit"
                                                disabled={isProcessing || isEmpty}
                                                className={`relative flex-1 h-[54px] flex items-center justify-center gap-2.5 rounded-md text-sm font-bold overflow-hidden transition-all duration-300 select-none ${
                                                    isProcessing
                                                        ? "bg-neutral-900 text-white border border-neutral-800 shadow-[0_10px_25px_-5px_rgba(0,0,0,0.35),0_0_15px_rgba(245,158,11,0.08)] cursor-wait"
                                                        : isEmpty
                                                        ? "bg-[#EDE4D0] text-[#A99B7F] cursor-not-allowed"
                                                        : "bg-[#2E2A24] text-white hover:bg-[#1F1C18] active:scale-[0.99] cursor-pointer shadow-md hover:shadow-lg hover:shadow-black/10"
                                                }`}
                                            >
                                                {isProcessing ? (
                                                    <span className="relative z-10 flex items-center justify-center gap-2.5">
                                                        <span className="tracking-wide text-white/95 font-medium text-[13.5px]">
                                                            Securing your order...
                                                        </span>
                                                    </span>
                                                ) : (
                                                    <span className="relative z-10 flex items-center justify-center gap-2">
                                                        <Lock size={15} className="text-[#D8B36E] shrink-0" />
                                                        <span>{orderId ? "Pay Now" : "Place Order & Pay"}</span>
                                                        <span className="text-white/40">•</span>
                                                        <span className="tabular-nums font-bold text-amber-200/90">{formatPrice(total)}</span>
                                                    </span>
                                                )}
                                            </button>
                                        );
                                    })()}
                                </div>

                                <p className="text-center text-xs leading-relaxed text-[#6E6350]">
                                    By completing your purchase, you agree to our{" "}
                                    <Link
                                        href="/terms"
                                        className="font-medium text-[#2E2A24] underline underline-offset-2 hover:text-[#A6782B] transition-colors"
                                    >
                                        Terms &amp; Conditions
                                    </Link>{" "}
                                    and acknowledge our{" "}
                                    <Link
                                        href="/return-policy"
                                        className="font-medium text-[#2E2A24] underline underline-offset-2 hover:text-[#A6782B] transition-colors"
                                    >
                                        Return &amp; Refund Policy
                                    </Link>
                                    .
                                </p>

                                <p className="flex items-center justify-center gap-1.5 text-xs text-[#A99B7F]">
                                    <ShieldCheck size={14} className="text-green-600" />
                                    Your payment information is encrypted and processed securely.
                                </p>
                            </div>
                        )}
                    </form>
                </div>

                {/* RIGHT: Sticky Order Summary */}
                <div className="lg:col-span-2 lg:sticky lg:top-24">
                    <div className="rounded-2xl border border-[#EDE4D0]/80 bg-white p-6 shadow-[0_12px_40px_-16px_rgb(60_45_15/0.12)] sticky top-24">
                        <h2 className="text-lg font-bold tracking-tight text-[#2E2A24]">
                            Order Summary ({checkoutItems.reduce((sum, i) => sum + (i.qty || 1), 0)} items)
                        </h2>

                        {checkoutItems.length === 0 ? (
                            <div className="py-8 text-center text-[#A99B7F]">
                                No items in cart
                            </div>
                        ) : (
                            <>
                                {/* Items */}
                                <div className="mt-5 space-y-4 max-h-80 overflow-y-auto pr-1">
                                    {checkoutItems.map((item) => (
                                        <div key={item.id} className="flex items-center gap-4">
                                            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#F5F0E4]">
                                                <ProductImage
                                                    src={getImageUrl(item)}
                                                    alt={item.name}
                                                    width={64}
                                                    height={64}
                                                    className="h-full w-full object-cover"
                                                    fill={false}
                                                />

                                                <span className="absolute right-1 top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#2E2A24] px-1 text-[11px] font-bold text-white z-50 shadow-md">
                                                    {item.qty || 1}
                                                </span>
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <h3 className="truncate text-sm font-semibold text-[#2E2A24]">{item.name}</h3>
                                                <p className="text-xs text-[#8A7A5C]">{formatPrice(item.price)} each</p>
                                            </div>
                                            <p className="text-sm font-semibold text-[#2E2A24] tabular-nums">
                                                {formatPrice((item.price || 0) * (item.qty || 1))}
                                            </p>
                                        </div>
                                    ))}
                                </div>

                                {/* Totals */}
                                <div className="mt-6 space-y-2.5 border-t border-[#EDE4D0]/70 pt-5 text-sm">
                                    <div className="flex justify-between text-[#8A7A5C]">
                                        <span>Subtotal</span>
                                        <span className="font-medium text-[#2E2A24] tabular-nums">{formatPrice(subtotal)}</span>
                                    </div>
                                    {giftFee > 0 && (
                                        <div className="flex justify-between text-[#8A7A5C]">
                                            <span>Gift Personalization</span>
                                            <span className="font-medium text-[#2E2A24] tabular-nums">{formatPrice(giftFee)}</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between text-[#8A7A5C]">
                                        <span>Shipping</span>
                                        <span className="font-medium text-[#2E5B3A]">{CHECKOUT_CONFIG.shipping.label}</span>
                                    </div>
                                    {hasMultipleItems && (
                                        <div className="flex justify-between text-[#A99B7F] text-xs italic">
                                            <span>Multiple items</span>
                                            <span>✓</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between border-t border-[#EDE4D0]/70 pt-4 text-base font-bold text-[#2E2A24]">
                                        <span>Total</span>
                                        <span className="tabular-nums">{formatPrice(total)}</span>
                                    </div>
                                </div>
                            </>
                        )}

                        {/* Trust badges */}
                        <div className="mt-6 space-y-3 border-t border-[#EDE4D0]/70 pt-5">
                            <p className="flex items-center gap-2.5 text-xs text-[#8A7A5C]">
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E4F2E8]">
                                    <ShieldCheck size={15} className="text-[#2E5B3A]" />
                                </span>
                                Secure 256-bit SSL encrypted checkout
                            </p>
                            <div className="flex items-center justify-between gap-2.5 text-xs text-[#8A7A5C]">
                                <span className="flex items-center gap-2">
                                    <span className="inline-flex h-7 items-center justify-center rounded-lg border border-[#E5DCC8] bg-white px-2">
                                        <StripeLogo className="h-3.5 w-auto" />
                                    </span>
                                    <span>Processed securely by Stripe</span>
                                </span>
                                <PaymentMethodLogos />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </motion.section>
    );
}
