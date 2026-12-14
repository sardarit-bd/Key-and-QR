/** @type {import('next').NextConfig} */
const securityHeaders = [
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "X-DNS-Prefetch-Control",
    value: "on",
  },
];

const nextConfig = {
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },

  async redirects() {
    return [
      {
        source: "/new-dashboard/:path*",
        destination: "/dashboard/:path*",
        permanent: true,
      },
      {
        source: "/new-dashboard",
        destination: "/dashboard",
        permanent: true,
      },
      {
        source: "/dashboard/user/my-quotes",
        destination: "/dashboard/user/favorites",
        permanent: true,
      },
      {
        source: "/my-quotes",
        destination: "/dashboard/user/favorites",
        permanent: true,
      },
    ];
  },

  async rewrites() {
    if (process.env.NODE_ENV === "development") {
      return [
        {
          source: "/api/:path*",
          destination: `${process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5001"}/api/v1/:path*`,
        },
      ];
    }
    return [];
  },

  images: {
    qualities: [75, 85, 90, 95],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "*.googleusercontent.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "placehold.co",
      },
      {
        protocol: "http",
        hostname: "localhost",
        port: "5001",
        pathname: "/**",
      },
    ],
  },

  experimental: {
    optimizePackageImports: [
      "lucide-react",
      "framer-motion",
      "recharts",
      "date-fns",
      "radix-ui",
      "react-icons",
      "@iconify/react",
    ],
  },

  // Run React Compiler in production builds only to avoid spawning
  // persistent Babel worker pools during local `next dev`.
  reactCompiler: process.env.NODE_ENV === "production",
};

export default nextConfig;
