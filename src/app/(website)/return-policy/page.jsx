import ReturnPolicyView from "@/components/public/policy/ReturnPolicyView";
import { BRAND, buildPageMetadata } from "@/config/brand";

export const metadata = buildPageMetadata({
  title: "Return & Refund Policy",
  description: `Read the ${BRAND.name} Return & Refund Policy, including 30-day return eligibility, gift personalization fee terms, return shipping, and refund processing.`,
  path: "/return-policy",
});

export default function ReturnPolicyPage() {
  return <ReturnPolicyView />;
}
