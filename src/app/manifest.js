import { BRAND } from "@/config/brand";

export default function manifest() {
  return {
    name: BRAND.name,
    short_name: BRAND.name,
    description: BRAND.defaultDescription,
    start_url: "/",
    display: "standalone",
    background_color: "#FAF9F7",
    theme_color: "#1A1714",
    icons: [
      {
        src: BRAND.faviconPath,
        sizes: "any",
        type: "image/png",
      },
    ],
  };
}
