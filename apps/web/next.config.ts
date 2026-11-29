import type { NextConfig } from 'next';

const config: NextConfig = {
  transpilePackages: ['@bathom/shared', '@bathom/meter'],
  rewrites: async () => [{ source: '/.well-known/bathom-terms.json', destination: '/api/terms' }],
};

export default config;
