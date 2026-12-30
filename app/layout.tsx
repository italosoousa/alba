import type { Metadata, Viewport } from 'next'
import { Bricolage_Grotesque } from 'next/font/google'
import { EMPREENDIMENTO } from '@/lib/empreendimento'
import './globals.css'

// Uma família só. Nos títulos ela fica mais estreita e pesada; no texto, mais aberta.
const fonte = Bricolage_Grotesque({ variable: '--fonte', subsets: ['latin'], axes: ['opsz', 'wdth'] })

export const metadata: Metadata = {
  title: `${EMPREENDIMENTO.nome} ${EMPREENDIMENTO.assinatura} — apartamentos de 2 e 3 quartos em ${EMPREENDIMENTO.cidade}`,
  description:
    'Escolha o seu apartamento direto no prédio: veja a planta, a posição do sol, o valor e simule o pagamento. Entrega em dezembro de 2028.',
}

export const viewport: Viewport = { themeColor: '#f4f3ee' }

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="pt-BR" className={fonte.variable}>
      <body>{children}</body>
    </html>
  )
}
