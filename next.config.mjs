/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      {
        source: "/careers",
        destination: "/career-opportunities",
        permanent: false,
      },
      {
        source: "/career",
        destination: "/career-opportunities",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
