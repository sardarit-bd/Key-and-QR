import { BRAND } from "@/config/brand";

export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin/",
          "/dashboard/",
          "/api/",
          "/cart",
          "/checkout",
          "/orders",
          "/success",
          "/cancel",
          "/subscription/success",
          "/subscription/cancel",
          "/t/",
          "/tag/",
          "/login",
          "/signup",
          "/forgot-password",
          "/reset-password",
          "/change-password",
          "/verify-email",
          "/auth-success",
          "/callback",
        ],
      },
    ],
    sitemap: `${BRAND.url}/sitemap.xml`,
    host: BRAND.url,
  };
}
