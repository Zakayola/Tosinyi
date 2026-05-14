/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Required for @stellar/freighter-api browser-only module
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.externals = [...(config.externals ?? []), "@stellar/freighter-api"];
    }
    return config;
  },
};

export default nextConfig;
