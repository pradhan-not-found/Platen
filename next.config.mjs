/** @type {import('next').NextConfig} */
// PLATEN_EXPORT=1 builds a static copy of the site into .next-export/, which the Android app bundles.
const bundled = process.env.PLATEN_EXPORT === "1";
const nextConfig = bundled
  ? { reactStrictMode: true, output: "export", trailingSlash: true, images: { unoptimized: true }, distDir: ".next-export" }
  : { reactStrictMode: true };
export default nextConfig;
