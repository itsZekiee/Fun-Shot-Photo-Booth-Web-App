/** @type {import('next').NextConfig} */
const isProd = process.env.NODE_ENV === 'production';

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Native/WASM Postgres drivers and SMTP mailer must not be bundled.
  serverExternalPackages: ['pg', '@electric-sql/pglite', 'nodemailer'],
  async headers() {
    const globalHeaders = [
      // Cross-origin isolation => SharedArrayBuffer => multi-threaded ffmpeg.wasm.
      // `credentialless` keeps cross-origin images (R2/S3 CORS) working under COEP.
      { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
      { key: 'Cross-Origin-Embedder-Policy', value: 'credentialless' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      ...(isProd
        ? [
            { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
            { key: 'Content-Security-Policy', value: 'upgrade-insecure-requests' },
          ]
        : []),
    ];

    return [
      { source: '/:path*', headers: globalHeaders },
      {
        source: '/og-preview.png',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=86400, s-maxage=86400' },
          { key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' },
        ],
      },
      {
        source: '/ffmpeg/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
          { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
        ],
      },
    ];
  },
};

export default nextConfig;
