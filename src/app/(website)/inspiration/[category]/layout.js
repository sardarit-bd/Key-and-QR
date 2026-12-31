import { BRAND, buildPageMetadata } from "@/config/brand";

export async function generateMetadata({ params }) {
  const { category } = await params;
  const decoded = decodeURIComponent(category || "inspiration");
  const label = decoded
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

  return buildPageMetadata({
    title: `${label} Quotes & Inspiration`,
    description: `Discover ${label.toLowerCase()} quotes and daily uplifting messages curated by ${BRAND.name}.`,
    path: `/inspiration/${encodeURIComponent(decoded)}`,
  });
}

export default function InspirationCategoryLayout({ children }) {
  return children;
}
