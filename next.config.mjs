/** @type {import('next').NextConfig} */
// PLATEN_EXPORT=1 builds a static copy of the site into out/, which the desktop app bundles.
const desktop = process.env.PLATEN_EXPORT === "1";
const nextConfig = desktop
  ? { reactStrictMode: true, output: "export", trailingSlash: true, images: { unoptimized: true }, distDir: ".next-export" }
  : { reactStrictMode: true };
export default nextConfig;
