/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: "https",
        hostname: "firebasestorage.googleapis.com",
        port: "",
        pathname: "/**",
      },
      process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ? {
        protocol: "https",
        hostname: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
        port: "",
        pathname: "/**",
      } : null,
    ].filter(Boolean), // This will remove null entries if the env var is not set
  },
};

module.exports = nextConfig;
