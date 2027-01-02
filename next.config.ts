import type { NextConfig } from 'next'

// O site é exportado como arquivos estáticos, para caber em qualquer hospedagem gratuita.
// BASE_PATH só é usado quando ele fica numa subpasta (GitHub Pages).
const nextConfig: NextConfig = {
  output: 'export',
  basePath: process.env.BASE_PATH || undefined,
  // Os modelos 3D de public/ são pedidos pelo endereço completo: o código precisa saber a subpasta
  env: { BASE_PATH: process.env.BASE_PATH || '' },
  images: { unoptimized: true },
}

export default nextConfig
