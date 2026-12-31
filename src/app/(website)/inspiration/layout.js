import { BRAND, buildPageMetadata } from "@/config/brand";

export const metadata = buildPageMetadata({
  title: "Daily Inspiration Categories",
  description: `Explore curated daily inspiration categories and uplifting quotes on ${BRAND.name}.`,
  path: "/inspiration",
});

export default function InspirationLayout({ children }) {
  return children;
}
