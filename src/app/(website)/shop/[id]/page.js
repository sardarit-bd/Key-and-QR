import { HydrationBoundary, dehydrate, QueryClient } from "@tanstack/react-query";
import { productKeys } from "@/hooks/product-service/useProducts";
import productService from "@/services/product-service/product.service";
import ProductDetails from "@/components/public/shop/product-details/ProductDetails";
import { BRAND, getCanonicalUrl } from "@/config/brand";

async function fetchProductSafe(id) {
    try {
        const res = await productService.getProductById(id);
        return res?.data?.product || res?.data || res || null;
    } catch {
        return null;
    }
}

export async function generateMetadata({ params }) {
    const { id } = await params;
    const product = await fetchProductSafe(id);
    const canonical = getCanonicalUrl(`/shop/${id}`);

    if (!product?.name) {
        return {
            title: "Product Details",
            description: `Explore physical NFC and QR inspiration tags from ${BRAND.name}.`,
            alternates: { canonical },
        };
    }

    const description =
        product.description?.trim() ||
        `${product.name} — physical NFC and QR daily inspiration tag from ${BRAND.name}.`;
    const imageUrl = product.mainImage?.url || product.image?.url || BRAND.logoPath;

    return {
        title: product.name,
        description,
        alternates: { canonical },
        openGraph: {
            type: "website",
            url: canonical,
            title: `${product.name} | ${BRAND.name}`,
            description,
            images: [{ url: imageUrl, alt: product.name }],
        },
        twitter: {
            card: "summary_large_image",
            title: `${product.name} | ${BRAND.name}`,
            description,
            images: [imageUrl],
        },
    };
}

export default async function ProductDetailsPage({ params }) {
    const { id } = await params;
    const queryClient = new QueryClient();

    // Prefetch product details on the server
    const product = await fetchProductSafe(id);
    await queryClient.prefetchQuery({
        queryKey: productKeys.detail(id),
        queryFn: () => productService.getProductById(id),
        staleTime: 60 * 1000,
    });

    const productJsonLd = product?.name
        ? {
              "@context": "https://schema.org",
              "@type": "Product",
              name: product.name,
              ...(product.description ? { description: product.description } : {}),
              ...(product.mainImage?.url ? { image: [product.mainImage.url] } : {}),
              brand: {
                  "@type": "Brand",
                  name: product.brand || BRAND.name,
              },
              ...(typeof product.price === "number"
                  ? {
                        offers: {
                            "@type": "Offer",
                            url: getCanonicalUrl(`/shop/${id}`),
                            priceCurrency: "USD",
                            price: product.price,
                            availability:
                                typeof product.stock === "number" && product.stock <= 0
                                    ? "https://schema.org/OutOfStock"
                                    : "https://schema.org/InStock",
                        },
                    }
                  : {}),
          }
        : null;

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            {productJsonLd && (
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
                />
            )}
            <ProductDetails />
        </HydrationBoundary>
    );
}