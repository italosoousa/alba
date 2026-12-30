'use client'

import { useEffect, useState } from 'react'
import { EMPREENDIMENTO } from '@/lib/empreendimento'

const LINKS = [
  { id: 'unidades', nome: 'Apartamentos' },
  { id: 'decorado', nome: 'Decorado' },
  { id: 'lazer', nome: 'Lazer' },
  { id: 'bairro', nome: 'Bairro' },
  { id: 'pagamento', nome: 'Pagamento' },
]

/** Cabeçalho fixo: marca a seção que está na tela e, no celular, abre o menu num painel. */
export function Cabecalho() {
  const [aberto, setAberto] = useState(false)
  const [atual, setAtual] = useState('')
  const [rolou, setRolou] = useState(false)

  useEffect(() => {
    const observador = new IntersectionObserver(
      (entradas) => {
        for (const entrada of entradas) {
          if (entrada.isIntersecting) setAtual(entrada.target.id)
          else setAtual((anterior) => (anterior === entrada.target.id ? '' : anterior))
        }
      },
      { rootMargin: '-40% 0px -55% 0px' },
    )
    for (const { id } of LINKS) {
      const secao = document.getElementById(id)
      if (secao) observador.observe(secao)
    }
    const aoRolar = () => setRolou(window.scrollY > 24)
    aoRolar()
    window.addEventListener('scroll', aoRolar, { passive: true })
    return () => {
      observador.disconnect()
      window.removeEventListener('scroll', aoRolar)
    }
  }, [])

  useEffect(() => {
    if (!aberto) return
    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') setAberto(false)
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [aberto])

  return (
    <header className={`cabecalho${rolou ? ' cabecalho-rolou' : ''}${aberto ? ' cabecalho-aberto' : ''}`}>
      <a className="marca" href="#topo" aria-label={`${EMPREENDIMENTO.nome} ${EMPREENDIMENTO.assinatura}, início`} onClick={() => setAberto(false)}>
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path d="M4 22a12 12 0 0 1 24 0" />
          <path d="M2 26h28" />
        </svg>
        <strong>{EMPREENDIMENTO.nome}</strong>
        <span>{EMPREENDIMENTO.assinatura}</span>
      </a>
      <nav id="menu" aria-label="Seções">
        {LINKS.map((link) => (
          <a key={link.id} href={`#${link.id}`} aria-current={atual === link.id ? 'true' : undefined} onClick={() => setAberto(false)}>
            {link.nome}
          </a>
        ))}
      </nav>
      <a className="botao botao-pequeno" href="#visita" onClick={() => setAberto(false)}>
        Agendar visita
      </a>
      <button
        type="button"
        className="menu-botao"
        aria-expanded={aberto}
        aria-controls="menu"
        aria-label={aberto ? 'Fechar o menu' : 'Abrir o menu'}
        onClick={() => setAberto((valor) => !valor)}
      >
        <span />
        <span />
      </button>
    </header>
  )
}
