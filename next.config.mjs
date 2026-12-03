/** @type {import('next').NextConfig} */
const nextConfig = {
  // Static export: `npm run build` writes a plain static site to `out/`.
  output: 'export',
  // Each route becomes `<route>/index.html`, which every static host serves at `/<route>/`.
  trailingSlash: true,
};

export default nextConfig;
