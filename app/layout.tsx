import type { Metadata, Viewport } from 'next'
import { Bricolage_Grotesque } from 'next/font/google'
import { EMPREENDIMENTO, formatarMes } from '@/lib/empreendimento'
import './globals.css'

// Uma família só. Nos títulos ela fica mais estreita e pesada; no texto, mais aberta.
const fonte = Bricolage_Grotesque({ variable: '--fonte', subsets: ['latin'], axes: ['opsz', 'wdth'] })

const titulo = `${EMPREENDIMENTO.nome} ${EMPREENDIMENTO.assinatura} — apartamentos de 2 e 3 quartos em ${EMPREENDIMENTO.cidade}`
const descricao = `Escolha o seu apartamento direto no prédio: veja a planta, a posição do sol, o valor e simule o pagamento. Entrega em ${formatarMes(EMPREENDIMENTO.entrega)}.`

// Endereço público do site, para os links de compartilhamento saírem completos. O Next já põe a subpasta
// (BASE_PATH) na imagem de compartilhamento; no endereço da página ela entra à mão.
const origem = process.env.SITE_URL || 'https://italosoousa.github.io'
const pagina = `${process.env.BASE_PATH || ''}/`

export const metadata: Metadata = {
  metadataBase: new URL(origem),
  title: titulo,
  description: descricao,
  alternates: { canonical: pagina },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    url: pagina,
    siteName: `${EMPREENDIMENTO.nome} ${EMPREENDIMENTO.assinatura}`,
    title: titulo,
    description: descricao,
  },
  twitter: { card: 'summary_large_image', title: titulo, description: descricao },
}

/**
 * Roda antes da primeira pintura: avisa o CSS de que a abertura vai ser animada, para o texto
 * não aparecer pronto e sumir quando o movimento começa. Se o restante do site não carregar,
 * o aviso é retirado sozinho e o conteúdo aparece do mesmo jeito.
 */
const PREPARAR_ABERTURA = `(function(){var r=document.documentElement;if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;r.classList.add('abertura-espera');setTimeout(function(){r.classList.remove('abertura-espera')},4000)})()`

export const viewport: Viewport = { themeColor: '#f4f3ee' }

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="pt-BR" className={fonte.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREPARAR_ABERTURA }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
