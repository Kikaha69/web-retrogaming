/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  // Empêche Next.js d'essayer de deviner si les pages sont statiques
  experimental: {
    // Cette option aide souvent quand le prerendering bloque
    forceSwcTransforms: true, 
  }
};

export default nextConfig;