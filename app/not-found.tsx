import type { Metadata } from 'next'
import Link from 'next/link'
import { EMPREENDIMENTO } from '@/lib/empreendimento'

export const metadata: Metadata = { title: `Página não encontrada — ${EMPREENDIMENTO.nome} ${EMPREENDIMENTO.assinatura}` }

export default function NaoEncontrada() {
  return (
    <main className="perdida">
      <p className="abertura-local">
        {EMPREENDIMENTO.nome} {EMPREENDIMENTO.assinatura}
      </p>
      <h1>Esta página não existe</h1>
      <p>O endereço pode ter mudado ou sido digitado errado. Os apartamentos, a maquete e a simulação estão na página inicial.</p>
      <Link className="botao" href="/">
        Voltar para o início
      </Link>
    </main>
  )
}
