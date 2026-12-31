export const BRAND = {
  name: "MyInspireTag",
  url: "https://myinspiretag.com",
  logoPath: "/logo/MyInspireTag-Logo.png",
  logoWhitePath: "/logo/MyInspireTag-White-Logo.png",
  faviconPath: "/favicon.png",
  defaultDescription:
    "MyInspireTag is a physical NFC and QR tag experience delivering daily inspirational quotes, personal collections, and meaningful gifts.",
};

export function getCanonicalUrl(path = "/") {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return normalizedPath === "/" ? BRAND.url : `${BRAND.url}${normalizedPath}`;
}

export function buildPageMetadata({ title, absoluteTitle, description, path = "/" }) {
  const canonical = getCanonicalUrl(path);
  const fullTitle = absoluteTitle || `${title} | ${BRAND.name}`;
  const defaultImage = {
    url: BRAND.logoPath,
    alt: `${BRAND.name} Logo`,
  };

  return {
    title: absoluteTitle ? { absolute: absoluteTitle } : title,
    description,
    alternates: {
      canonical,
    },
    openGraph: {
      type: "website",
      siteName: BRAND.name,
      url: canonical,
      title: fullTitle,
      description,
      images: [defaultImage],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [BRAND.logoPath],
    },
  };
}
