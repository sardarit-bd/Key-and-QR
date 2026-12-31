import { BRAND, getCanonicalUrl } from "@/config/brand";
import { getApiBaseUrl } from "@/lib/config/api.config";

export default async function sitemap() {
  const now = new Date();

  const staticRoutes = [
    { url: getCanonicalUrl("/"), lastModified: now, changeFrequency: "weekly", priority: 1.0 },
    { url: getCanonicalUrl("/shop"), lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: getCanonicalUrl("/how-it-works"), lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: getCanonicalUrl("/inspiration"), lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: getCanonicalUrl("/subscription"), lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: getCanonicalUrl("/return-policy"), lastModified: now, changeFrequency: "yearly", priority: 0.4 },
  ];

  const dynamicRoutes = [];
  const apiBase = getApiBaseUrl();

  try {
    const [productsRes, categoriesRes] = await Promise.allSettled([
      fetch(`${apiBase}/products?limit=100`, { next: { revalidate: 3600 } }),
      fetch(`${apiBase}/categories`, { next: { revalidate: 3600 } }),
    ]);

    if (productsRes.status === "fulfilled" && productsRes.value.ok) {
      const json = await productsRes.value.json();
      const items = json?.data?.products || json?.data?.data || json?.data || [];
      if (Array.isArray(items)) {
        for (const product of items) {
          const id = product?._id || product?.id;
          if (id) {
            dynamicRoutes.push({
              url: `${BRAND.url}/shop/${id}`,
              lastModified: product.updatedAt ? new Date(product.updatedAt) : now,
              changeFrequency: "weekly",
              priority: 0.8,
            });
          }
        }
      }
    }

    if (categoriesRes.status === "fulfilled" && categoriesRes.value.ok) {
      const json = await categoriesRes.value.json();
      const categories = json?.data?.categories || json?.data || [];
      if (Array.isArray(categories)) {
        for (const category of categories) {
          const slug = category?.slug;
          if (slug) {
            dynamicRoutes.push({
              url: `${BRAND.url}/inspiration/${encodeURIComponent(slug)}`,
              lastModified: category.updatedAt ? new Date(category.updatedAt) : now,
              changeFrequency: "weekly",
              priority: 0.7,
            });
          }
        }
      }
    }
  } catch {
    // Gracefully fall back to static routes if backend is unreachable at build time
  }

  return [...staticRoutes, ...dynamicRoutes];
}
