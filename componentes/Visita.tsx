'use client'

import { useState } from 'react'
import { EMPREENDIMENTO, formatarReais } from '@/lib/empreendimento'
import { useSelecao } from './Selecao'

const QUANDO = ['Sábado de manhã', 'Sábado à tarde', 'Domingo', 'Durante a semana']
const COMO = ['No estande', 'Por vídeo']

/** Pedido de visita: monta a mensagem com o apartamento escolhido e abre o WhatsApp. */
export function Visita() {
  const { unidade } = useSelecao()
  const [nome, setNome] = useState('')
  const [quando, setQuando] = useState(QUANDO[0])
  const [como, setComo] = useState(COMO[0])

  const mensagem = [
    `Olá! Vi o ${EMPREENDIMENTO.nome} ${EMPREENDIMENTO.assinatura} no site e quero agendar uma visita.`,
    nome.trim() ? `Meu nome é ${nome.trim()}.` : '',
    `Tenho interesse no apartamento ${unidade.numero} (${unidade.tipo.nome}, ${unidade.tipo.area} m², ${formatarReais(unidade.preco)}).`,
    `Prefiro: ${quando.toLowerCase()}, ${como.toLowerCase()}.`,
  ]
    .filter(Boolean)
    .join('\n')

  return (
    <form className="visita-ficha" onSubmit={(evento) => evento.preventDefault()}>
      <p className="visita-unidade">
        <span>Apartamento de interesse</span>
        <strong>
          {unidade.numero}, {unidade.tipo.nome}, {unidade.tipo.area} m²
        </strong>
        <a href="#unidades">Trocar</a>
      </p>
      <div className="campo">
        <label htmlFor="nome">Seu nome (opcional)</label>
        <input id="nome" type="text" autoComplete="name" maxLength={60} enterKeyHint="done" value={nome} onChange={(evento) => setNome(evento.target.value)} />
      </div>
      <fieldset className="filtro">
        <legend>Quando fica melhor</legend>
        <div className="fichas">
          {QUANDO.map((opcao) => (
            <label key={opcao}>
              <input type="radio" name="quando" checked={quando === opcao} onChange={() => setQuando(opcao)} />
              <span>{opcao}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="filtro">
        <legend>Como você prefere</legend>
        <div className="fichas">
          {COMO.map((opcao) => (
            <label key={opcao}>
              <input type="radio" name="como" checked={como === opcao} onChange={() => setComo(opcao)} />
              <span>{opcao}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <a
        className="botao botao-largo"
        href={`https://wa.me/${EMPREENDIMENTO.whatsapp}?text=${encodeURIComponent(mensagem)}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        Pedir a visita pelo WhatsApp
      </a>
      <p className="nota">
        Abre uma conversa com a mensagem pronta. Você confere antes de enviar. <strong>Site de demonstração:</strong> o número é
        fictício e ninguém vai responder.
      </p>
    </form>
  )
}
