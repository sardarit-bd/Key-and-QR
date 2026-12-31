import { BRAND, buildPageMetadata } from "@/config/brand";

export const metadata = buildPageMetadata({
  title: "Premium Subscription",
  description: `Unlock unlimited daily quotes, full category selection, and exclusive features with ${BRAND.name} Premium.`,
  path: "/subscription",
});

export default function SubscriptionLayout({ children }) {
  return children;
}
