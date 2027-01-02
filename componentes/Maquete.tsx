'use client'

import { useEffect, useRef } from 'react'
import { criarApartamento, type Apartamento } from '@/cena/apartamento'
import { carregarModelo } from '@/cena/modelos'
import { criarPredio, type Predio } from '@/cena/predio'
import type { Unidade } from '@/lib/empreendimento'

/** Tempo, em ms, em que o zoom do prédio roda sozinho antes de a vista de dentro começar a aparecer. O CSS usa o mesmo valor. */
const ESPERA = 550

const menosMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * A maquete digital. Por fora, o prédio com o apartamento escolhido aceso; ao clicar nele,
 * a câmera avança até a fachada e, sem parar, a vista de dentro assume o movimento e sobe
 * até mostrar a planta mobiliada. As cenas 3D moram em cena/; aqui elas só são ligadas à página.
 *
 * `entrada` é 0 enquanto a pessoa está fora; cada entrada num apartamento recebe um número novo.
 */
export function Maquete({
  hora,
  unidade,
  entrada,
  mobilia,
  sem3d,
  aoEntrar,
  aoSair,
  aoFalhar,
}: {
  hora: number
  unidade: Unidade
  entrada: number
  /** Quanto da mobília aparece, de 0 a 100. */
  mobilia: number
  /** O navegador não conseguiu abrir a cena 3D: a moldura mostra um aviso no lugar. */
  sem3d: boolean
  aoEntrar(): void
  aoSair(): void
  /** Chamado quando a cena 3D não abre (navegador sem WebGL, por exemplo). */
  aoFalhar(): void
}) {
  const telaDoPredio = useRef<HTMLCanvasElement>(null)
  const telaDoInterior = useRef<HTMLCanvasElement>(null)
  const predio = useRef<Predio | null>(null)
  const interior = useRef<Apartamento | null>(null)
  const entrar = useRef(aoEntrar)
  const falhar = useRef(aoFalhar)
  const mobiliaAtual = useRef(mobilia)
  const moldura = useRef<HTMLDivElement>(null)
  const dentro = entrada > 0
  const estavaDentro = useRef(dentro)
  const { andar, face, lado, tipo } = unidade

  useEffect(() => {
    entrar.current = aoEntrar
    falhar.current = aoFalhar
    mobiliaAtual.current = mobilia
  })

  useEffect(() => {
    if (!telaDoPredio.current) return
    let criado: Predio
    try {
      criado = criarPredio(telaDoPredio.current, menosMovimento(), () => entrar.current(), () => falhar.current())
    } catch {
      // Sem WebGL a página segue inteira: só a maquete dá lugar a um aviso. Se o modelo não baixar, entra o prédio em código
      falhar.current()
      return
    }
    predio.current = criado
    return () => {
      criado.destruir()
      predio.current = null
    }
  }, [])

  // Os móveis são pedidos quando a maquete aparece na tela, para já estarem na memória na hora de entrar
  useEffect(() => {
    if (!moldura.current) return
    const observador = new IntersectionObserver((avisos) => {
      if (!avisos.some((aviso) => aviso.isIntersecting)) return
      observador.disconnect()
      // Se falhar aqui, a entrada tenta de novo e, sem o arquivo, usa os móveis em código
      carregarModelo('moveis').catch(() => {})
    })
    observador.observe(moldura.current)
    return () => observador.disconnect()
  }, [])

  useEffect(() => {
    predio.current?.definirHora(hora)
    interior.current?.definirHora(hora, face)
  }, [hora, face])

  useEffect(() => {
    predio.current?.destacar({ andar, face, lado })
  }, [andar, face, lado])

  // A cena de dentro é montada antes de o zoom começar, para o custo de criá-la não cair no meio do movimento
  useEffect(() => {
    if (!entrada || !telaDoInterior.current) return
    const parado = menosMovimento()
    let criado: Apartamento
    try {
      criado = criarApartamento(telaDoInterior.current, tipo, {
        menosMovimento: parado,
        espera: parado ? 0 : ESPERA,
        mobilia: mobiliaAtual.current / 100,
        aoFalhar: () => falhar.current(),
      })
    } catch {
      falhar.current()
      return
    }
    criado.definirHora(hora, face)
    interior.current = criado
    return () => {
      criado.destruir()
      interior.current = null
    }
    // A hora e a face são acompanhadas pelo efeito acima
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entrada, tipo])

  useEffect(() => {
    if (entrada) predio.current?.aproximar()
    else predio.current?.afastar()
  }, [entrada])

  useEffect(() => {
    interior.current?.definirMobilia(mobilia / 100)
  }, [mobilia])

  // O botão que a pessoa acionou some ao entrar e ao sair: o foco vai para o botão que toma o lugar dele,
  // para quem usa o teclado não voltar ao começo da página. Se ela já está em outro controle, fica onde está.
  useEffect(() => {
    if (estavaDentro.current === dentro) return
    estavaDentro.current = dentro
    const ativo = document.activeElement as HTMLButtonElement | null
    const perdido = !ativo || ativo === document.body || ativo.disabled || moldura.current?.contains(ativo)
    if (perdido) moldura.current?.querySelector<HTMLElement>(dentro ? '.maquete-voltar' : '.maquete-entrar')?.focus({ preventScroll: true })
  }, [dentro])

  return (
    <div
      ref={moldura}
      className={`maquete${dentro ? ' maquete-dentro' : ''}`}
      onKeyDown={(evento) => {
        if (dentro && evento.key === 'Escape') aoSair()
      }}
    >
      <canvas
        ref={telaDoPredio}
        className="maquete-canvas"
        role="img"
        aria-label={`Maquete digital do prédio, com o apartamento ${unidade.numero}, no ${andar}º andar, em destaque`}
        aria-hidden={dentro || sem3d}
      />
      {sem3d && (
        <p className="maquete-aviso" role="status">
          <strong>A maquete 3D não abriu neste navegador.</strong> A escolha pelos andares, a planta e a simulação funcionam
          normalmente.
        </p>
      )}
      {!entrada && !sem3d && (
        <button type="button" className="maquete-entrar" aria-label={`Ver o ${unidade.numero} por dentro, em 3D`} onClick={aoEntrar}>
          <i aria-hidden="true" />
          <span>
            Clique no apartamento aceso para <strong>ver o {unidade.numero} por dentro</strong>
          </span>
        </button>
      )}
      {dentro && (
        <div className="maquete-interior">
          {/* Cada cena 3D pede um canvas novo: o contexto da anterior é devolvido ao sair e não volta no mesmo elemento */}
          <canvas
            key={`${entrada}-${tipo.id}`}
            ref={telaDoInterior}
            className="maquete-canvas"
            role="img"
            aria-label={`Modelo 3D do apartamento ${unidade.numero} mobiliado: ${tipo.resumo}`}
          />
          <button type="button" className="maquete-voltar" onClick={aoSair}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M10 3 5 8l5 5" />
            </svg>
            Voltar ao prédio
          </button>
          <p className="maquete-legenda">
            <strong>Apartamento {unidade.numero}</strong>
            <span>
              {tipo.nome}, {tipo.area} m²
            </span>
          </p>
          <p className="maquete-gire">Arraste para girar</p>
        </div>
      )}
    </div>
  )
}
