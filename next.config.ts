import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["firebase-admin", "xlsx"],
  experimental: {
    serverActions: { bodySizeLimit: "12mb" },
    staleTimes: {
      dynamic: 30, // секунд: повторный переход на уже открытый раздел идёт без запроса
    },
  },
  images: {
    qualities: [50, 75],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
        pathname: "/**",
      },
    ],
  },
  // Страницы «Ответы» и «Билеты» объединены в «Назначение билетов»
  async redirects() {
    return [
      {
        source: "/admin/answers",
        destination: "/admin/assign-tickets",
        permanent: true,
      },
      {
        source: "/admin/tickets",
        destination: "/admin/assign-tickets",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    const project = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
    return [
      {
        source: "/__/auth/:path*",
        destination: `https://${project}.firebaseapp.com/__/auth/:path*`,
      },
      {
        source: "/__/firebase/:path*",
        destination: `https://${project}.firebaseapp.com/__/firebase/:path*`,
      },
    ];
  },
};

export default nextConfig;
