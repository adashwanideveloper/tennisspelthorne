import type { NextConfig } from 'next';

const config: NextConfig = {
  poweredByHeader: false,
  // While developing: lets phones and tablets in the same WiFi open the pages, and keeps the corner badge off the screen.
  allowedDevOrigins: ['192.168.*.*', '10.*.*.*', '172.*.*.*'],
  devIndicators: false,
  agentRules: false,
  experimental: { agentUpgrade: false },

  headers: async () => [
    {
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
        ...(process.env.APP_ENV === 'production' ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000' }] : []),
      ],
    },
    {
      // The app sends its login in the Authorization header, never as a cookie, so any address may ask.
      source: '/api/:path*',
      headers: [
        { key: 'Access-Control-Allow-Origin', value: '*' },
        { key: 'Access-Control-Allow-Methods', value: 'GET, POST, PUT, PATCH, DELETE' },
        { key: 'Access-Control-Allow-Headers', value: 'Accept, Authorization, Content-Type, ngrok-skip-browser-warning' },
        { key: 'Access-Control-Max-Age', value: '86400' },
      ],
    },
    // On the server, browsers keep pictures, the logo and the font for a day.
    ...(process.env.NODE_ENV === 'production' ? [{ source: '/:folder(site|brand)/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400' }] }] : []),
  ],

  // The addresses of the club's old website.
  redirects: async () => [{ source: '/product/:slug', destination: '/membership/:slug', statusCode: 301 }],
};

export default config;
