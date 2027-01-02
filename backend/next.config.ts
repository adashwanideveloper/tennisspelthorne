import type { NextConfig } from 'next';

const { APP_URL = '' } = process.env;

/** Who may use the pages while developing, besides this computer: phones in the same WiFi, ngrok, and the address in APP_URL. Without this, buttons and forms do not react there. */
const guests = ['192.168.*.*', '10.*.*.*', '172.*.*.*', '*.ngrok-free.app', '*.ngrok-free.dev', '*.ngrok.app', '*.ngrok.dev', '*.ngrok.io'];
if (URL.canParse(APP_URL)) guests.push(new URL(APP_URL).hostname);

const config: NextConfig = {
  poweredByHeader: false,
  allowedDevOrigins: guests,
  // No badge in the corner.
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
