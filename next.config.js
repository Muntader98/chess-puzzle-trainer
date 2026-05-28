/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          // Allow Wix to iframe-embed the app. Update the `frame-ancestors`
          // list to lock this down to specific Wix domains in production.
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self' https://*.wix.com https://*.wixsite.com https://*.editorx.io https://*.editorx.com https://*.filesusr.com *" },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
  images: { remotePatterns: [{ protocol: 'https', hostname: 'i.ytimg.com' }] },
};

module.exports = nextConfig;
