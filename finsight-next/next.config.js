/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Tells Next.js NOT to bundle better-sqlite3 for the browser
  // It only runs on the server side (in API routes)
  webpack(config, { isServer }) {
    if (isServer) {
      // Keep better-sqlite3 as a server-only external module
      config.externals = [...(config.externals || []), 'better-sqlite3'];
    }
    return config;
  },
};

module.exports = nextConfig;
