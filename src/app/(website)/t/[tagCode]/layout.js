import { BRAND } from "@/config/brand";

export const metadata = {
  title: "Tag Reveal",
  description: `Reveal your daily inspiration with ${BRAND.name}.`,
  robots: {
    index: false,
    follow: false,
  },
};

export default function TagScanLayout({ children }) {
  return children;
}
