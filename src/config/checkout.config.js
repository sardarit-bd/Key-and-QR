import { COUNTRIES, getCountryName, getCountryByCode, getCountryFlag } from "./countries.data";

/**
 * Checkout Configuration
 * All checkout-related configuration in one place
 */
export const CHECKOUT_CONFIG = {
    // Domestic shipping restricted to USA only
    countries: [{ code: 'US', name: 'United States', flag: '🇺🇸' }],

    // Currency
    currency: {
        code: 'USD',
        symbol: '$',
        locale: 'en-US',
    },

    // Shipping
    shipping: {
        cost: 0,
        freeThreshold: 50,
        label: 'Free',
    },

    // Active Stripe Checkout payment configuration (matches backend payment_method_types: ["card"])
    payment: {
        gateway: 'stripe',
        cardBrands: ['visa', 'mastercard'],
        // Only display wallet badges when explicitly enabled in the Stripe account
        wallets: {
            applePay: process.env.NEXT_PUBLIC_STRIPE_APPLE_PAY === 'true',
            googlePay: process.env.NEXT_PUBLIC_STRIPE_GOOGLE_PAY === 'true',
        },
    },

    // Default form values
    defaults: {
        purchaseType: 'self',
        country: 'US',
    },

    // Validation
    validation: {
        maxGiftMessageLength: 500,
        minNameLength: 2,
        minPasswordLength: 6,
    },
};

export { getCountryName, getCountryByCode, getCountryFlag };

// Helper: Format price
export const formatPrice = (amount) => {
    return `${CHECKOUT_CONFIG.currency.symbol}${Number(amount).toFixed(2)}`;
};