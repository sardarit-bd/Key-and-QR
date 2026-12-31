import ShopGrid from "@/components/public/shop/Products";
import { HydrationBoundary, dehydrate, QueryClient } from "@tanstack/react-query";
import { productKeys } from "@/hooks/product-service/useProducts";
import productService from "@/services/product-service/product.service";
import { BRAND, buildPageMetadata } from "@/config/brand";

export const metadata = buildPageMetadata({
    title: "Shop NFC & QR Inspiration Tags",
    description: `Browse physical ${BRAND.name} NFC and QR tags, keepsakes, and giftable designs for daily inspiration.`,
    path: "/shop",
});


export default async function ShopPage() {
    const queryClient = new QueryClient();

    // Prefetch initial products on the server
    await queryClient.prefetchQuery({
        queryKey: productKeys.list({ page: 1, limit: 12 }),
        queryFn: () => productService.getProducts({ page: 1, limit: 12 }),
        staleTime: 60 * 1000,
    });

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <ShopGrid />
        </HydrationBoundary>
    );
}