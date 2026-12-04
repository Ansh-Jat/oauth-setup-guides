/** @type {import('next').NextConfig} */
const nextConfig = {
  // Library guides are read from data/ at request/build time
  outputFileTracingIncludes: { "/guides/[slug]": ["./data/guides/**"], "/": ["./data/guides/**"] },
};
export default nextConfig;
