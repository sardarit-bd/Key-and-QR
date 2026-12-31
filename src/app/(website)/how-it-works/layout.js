import { BRAND, buildPageMetadata } from "@/config/brand";

export const metadata = buildPageMetadata({
  title: "How It Works",
  description: `Learn how ${BRAND.name} physical NFC and QR tags work — tap or scan your tag to unlock daily inspirational quotes and gift messages.`,
  path: "/how-it-works",
});

export default function HowItWorksLayout({ children }) {
  return children;
}
