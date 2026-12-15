import type { NextConfig } from 'next';

const apiInternalUrl = (process.env['API_INTERNAL_URL'] ?? 'http://localhost:4000').replace(/\/+$/, '');

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()' },
];

const nextConfig: NextConfig = {
  reactCompiler: true,
  devIndicators: false,
  typedRoutes: true,
  poweredByHeader: false,
  agentRules: false,
  experimental: { optimizePackageImports: ['lucide-react', 'recharts', 'date-fns'], agentUpgrade: false },
  async rewrites() {
    return [{ source: '/api/v1/:path*', destination: `${apiInternalUrl}/api/v1/:path*` }];
  },
  async headers() {
    return [{ source: '/(.*)', headers: securityHeaders }];
  },
};

export default nextConfig;
