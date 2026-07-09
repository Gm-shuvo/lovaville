import type { NextConfig } from "next";
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');
const rawApiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3003';
const apiRewriteTarget = rawApiUrl.replace('://localhost', '://127.0.0.1');

const nextConfig: NextConfig = {
  // Enable standalone output for production deployment
  output: 'standalone',

  // Proxy API requests to avoid CORS issues in development
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${apiRewriteTarget}/:path*`,
      },
    ];
  },
  deploymentId: process.env.DEPLOYMENT_VERSION,

  // Use Turbopack for faster development builds (stable in Next.js 15+)
  turbopack: {
    // Optimize for Docker development
    resolveAlias: {
      // Add any alias optimizations if needed
    },
  },
  allowedDevOrigins: ['http://localhost:3000','http://192.168.142.158:3000','http://10.16.165.158:3000'],

  // Only configure webpack when NOT using Turbopack
  webpack: (config, { isServer, dev }) => {
    // Only apply these optimizations when not using Turbopack
    if (dev && !isServer && !process.env.TURBOPACK) {
      config.watchOptions = {
        poll: 1000, // Enable polling for Docker file watching
        aggregateTimeout: 300,
      };
    }
    return config;
  },
  images:{
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'localhost',
      },
      {
        protocol: 'https',
        hostname: 'd33qtommlzih2k.cloudfront.net',
      },
      {
        protocol: 'https',
        hostname: 'lovaville.s3.amazonaws.com',
      },
      {
        protocol: 'https',
        hostname: 'lovaville.s3.eu-west-3.amazonaws.com',
      },
      {
        protocol: 'https',
        hostname: 'cloud.lovaville.com',
      },
    ],
  },

  // Other Next.js optimizations
  poweredByHeader: false,
  compress: true,

  // Redirects for HTTPS enforcement and invalid routes
  async redirects() {
    return [
      // HTTPS enforcement
      {
        source: '/:path*',
        has: [
          {
            type: 'header',
            key: 'x-forwarded-proto',
            value: 'http',
          },
        ],
        destination: 'https://lovaville.com/:path*',
        permanent: true,
      },
      // Block invalid single-character special routes (SEO fix for Google Search Console 404s)
      {
        source: '/&',
        destination: '/',
        permanent: true, // 301 redirect
      },
      {
        source: '/$',
        destination: '/',
        permanent: true, // 301 redirect
      },
      {
        source: '/%',
        destination: '/',
        permanent: true,
      },
      {
        source: '/#',
        destination: '/',
        permanent: true,
      },
    ];
  },

  // Security headers
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin',
          },
          {
            key: 'Content-Security-Policy',
            value: "default-src 'self' http: data: blob: 'unsafe-inline'; connect-src 'self' http: https: ws: wss: wss://client.relay.crisp.chat https://client.crisp.chat; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://client.crisp.chat; frame-src 'self' https://client.crisp.chat https://*.whereby.com; img-src 'self' data: https:",
          },
        ],
      },
    ];
  },
};

export default withNextIntl(nextConfig);
