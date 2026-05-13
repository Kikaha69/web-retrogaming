/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [
      {
        // On autorise toutes les routes API à recevoir des appels externes en dév
        source: "/api/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Access-Control-Allow-Methods", value: "GET,POST,OPTIONS" },
          { key: "Access-Control-Allow-Headers", value: "Content-Type" },
        ],
      },
    ];
  },
};

export default nextConfig;