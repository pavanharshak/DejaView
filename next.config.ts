import type { NextConfig } from 'next'

const rawBasePath = process.env.NEXT_PUBLIC_BASE_PATH?.trim() ?? ''
const cleaned = rawBasePath.replace(/^\/+|\/+$/g, '')
const basePath = cleaned ? `/${cleaned}` : ''

const nextConfig: NextConfig = {
  devIndicators: false,
  output: 'export',
  trailingSlash: true,
  basePath,
  assetPrefix: basePath || undefined,
  images: {
    unoptimized: true,
  },
}

export default nextConfig
