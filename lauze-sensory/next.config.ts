import type { NextConfig } from 'next';
import path from 'path';

const nextConfig: NextConfig = {
  serverExternalPackages: ['@libsql/client'],
  turbopack: {
    root: path.resolve(__dirname),
  },
};

export default nextConfig;
