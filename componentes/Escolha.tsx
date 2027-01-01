'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { EMPREENDIMENTO, TIPOS, UNIDADES, atende, formatarPrecoCurto, formatarReais, type Filtro, type Unidade } from '@/lib/empreendimento'
import { Maquete } from './Maquete'
import { Planta } from './Planta'
import { useSelecao } from './Selecao'

const TIPOS_DE_PLANTA = [{ valor: null, nome: 'Tanto faz' }, ...TIPOS.map((tipo) => ({ valor: tipo.id, nome: tipo.nome }))]

const SOL = [
  { valor: null, nome: 'Tanto faz' },
  { valor: 'manha', nome: 'Sol da manhã' },
  { valor: 'tarde', nome: 'Sol da tarde' },
] as const

const PRECOS = [
  { valor: null, nome: 'Qualquer valor' },
  { valor: 1_000_000, nome: 'Até R$ 1 mi' },
  { valor: 1_500_000, nome: 'Até R$ 1,5 mi' },
  { valor: 1_800_000, nome: 'Até R$ 1,8 mi' },
] as const

const SITUACOES = { disponivel: 'Disponível', reservada: 'Reservada', vendida: 'Vendida' } as const

const ANDARES = Array.from({ length: EMPREENDIMENTO.andares }, (_, i) => EMPREENDIMENTO.andares - i)

function Opcoes<T extends string | number | null>({
  legenda,
  nome,
  opcoes,
  valor,
  aoMudar,
}: {
  legenda: string
  nome: string
  opcoes: readonly { valor: T; nome: string }[]
  valor: T
  aoMudar(valor: T): void
}) {
  return (
    <fieldset className="filtro">
      <legend>{legenda}</legend>
      <div className="fichas">
        {opcoes.map((opcao) => (
          <label key={opcao.nome}>
            <input type="radio" name={nome} checked={valor === opcao.valor} onChange={() => aoMudar(opcao.valor)} />
            <span>{opcao.nome}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** O que já entrou no apartamento em cada ponto do controle de mobília. Acompanha os níveis de cena/apartamento.ts. */
function descreverMobilia(nivel: number): string {
  if (nivel < 8) return 'Como é entregue: pisos, bancadas, louças e metais.'
  if (nivel < 36) return 'O essencial: camas, sofá e mesa de jantar.'
  if (nivel < 64) return 'Com armários, rack, poltrona e criados-mudos.'
  if (nivel < 86) return 'Com eletrodomésticos, tapetes e móveis da varanda.'
  if (nivel < 100) return 'Com cortinas e plantas.'
  return 'Completo: com quadros, almofadas e enfeites.'
}

const relogio = (hora: number) => `${Math.floor(hora)}h${hora % 1 ? '30' : ''}`

/** O espelho de vendas: filtros, a maquete com o apartamento aceso, a grade de unidades e a ficha da escolhida. */
export function Escolha() {
  const { unidade, escolher } = useSelecao()
  const [filtro, setFiltro] = useState<Filtro>({ tipo: null, sol: null, precoMaximo: null })
  const [hora, setHora] = useState(9)
  // 0 é a vista do prédio; cada entrada num apartamento recebe um número novo
  const [entrada, setEntrada] = useState(0)
  const entradas = useRef(0)
  const entrar = () => setEntrada(++entradas.current)
  const [mobilia, setMobilia] = useState(100)
  // Navegador sem WebGL: a maquete vira um aviso e os botões de 3D somem
  const [sem3d, setSem3d] = useState(false)
  const aoFalhar = () => {
    setSem3d(true)
    setEntrada(0)
  }
  const raiz = useRef<HTMLDivElement>(null)
  // Quando a pessoa mexe na hora ou escolhe um apartamento, o amanhecer automático não passa por cima
  const mexeuNaHora = useRef(false)
  const mudarHora = (nova: number) => {
    mexeuNaHora.current = true
    setHora(nova)
  }

  // Na primeira vez que a maquete aparece, o dia amanhece: o sol sobe das 6h às 9h
  useEffect(() => {
    // Observa a maquete, e não a seção inteira: no celular a seção é mais alta que a tela
    const alvo = raiz.current?.querySelector('.maquete')
    if (!alvo || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let quadro = 0
    const observador = new IntersectionObserver(
      (avisos) => {
        if (!avisos.some((aviso) => aviso.isIntersecting)) return
        observador.disconnect()
        if (mexeuNaHora.current) return
        const inicio = performance.now()
        const passo = (agora: number) => {
          if (mexeuNaHora.current) return
          const t = Math.min(1, (agora - inicio) / 2200)
          const suave = 1 - Math.pow(1 - t, 3)
          setHora(Math.round((6 + 3 * suave) * 2) / 2)
          if (t < 1) quadro = requestAnimationFrame(passo)
        }
        quadro = requestAnimationFrame(passo)
      },
      { threshold: 0.35 },
    )
    observador.observe(alvo)
    return () => {
      observador.disconnect()
      cancelAnimationFrame(quadro)
    }
  }, [])

  const combinam = useMemo(() => UNIDADES.filter((item) => atende(item, filtro)), [filtro])
  const disponiveis = UNIDADES.filter((item) => item.situacao === 'disponivel').length
  const semFiltro = filtro.tipo === null && filtro.sol === null && filtro.precoMaximo === null
  const solNaFrente = hora < 12
  const batendoNela = hora === 12 ? null : (unidade.face === 'frente') === solNaFrente

  const aoEscolher = (item: Unidade) => {
    // Trocar de apartamento devolve a vista ao prédio, para mostrar onde ele fica
    setEntrada(0)
    escolher(item.numero)
    // Mostra a face da unidade na hora em que o sol bate nela
    mudarHora(item.sol === 'manha' ? 9 : 16)
  }

  // Ao filtrar, a maquete já acende um apartamento que serve: o mais perto do andar em que a pessoa estava
  const mudarFiltro = (novo: Filtro) => {
    setFiltro(novo)
    if (atende(unidade, novo)) return
    const servem = UNIDADES.filter((item) => atende(item, novo))
    if (!servem.length) return
    aoEscolher(servem.reduce((melhor, item) => (Math.abs(item.andar - unidade.andar) < Math.abs(melhor.andar - unidade.andar) ? item : melhor)))
  }

  return (
    <div className="escolha" ref={raiz}>
      <div className="escolha-maquete">
        <Maquete
          hora={hora}
          unidade={unidade}
          entrada={entrada}
          mobilia={mobilia}
          sem3d={sem3d}
          aoEntrar={entrar}
          aoSair={() => setEntrada(0)}
          aoFalhar={aoFalhar}
        />
        {entrada > 0 && (
          <div className="relogio mobilia">
            <label htmlFor="mobilia">
              <span>Mobília</span> <strong>{mobilia}%</strong>
            </label>
            <input
              id="mobilia"
              type="range"
              min={0}
              max={100}
              step={2}
              value={mobilia}
              onChange={(evento) => setMobilia(Number(evento.target.value))}
              style={{ '--cheio': `${mobilia}%` } as React.CSSProperties}
            />
            <div className="mobilia-pe">
              <p aria-live="polite">{descreverMobilia(mobilia)}</p>
              <div className="mobilia-atalhos">
                <button type="button" aria-pressed={mobilia === 0} onClick={() => setMobilia(0)}>
                  Não mobiliado
                </button>
                <button type="button" aria-pressed={mobilia === 100} onClick={() => setMobilia(100)}>
                  100% mobiliado
                </button>
              </div>
            </div>
          </div>
        )}
        <div className="relogio">
          <label htmlFor="hora">
            <span>Posição do sol às</span> <strong>{relogio(hora)}</strong>
          </label>
          <input
            id="hora"
            type="range"
            min={6}
            max={18}
            step={0.5}
            value={hora}
            onChange={(evento) => mudarHora(Number(evento.target.value))}
            style={{ '--cheio': `${((hora - 6) / 12) * 100}%` } as React.CSSProperties}
          />
          <p aria-live="polite">
            {batendoNela === null
              ? 'Ao meio-dia o sol está a pino: não entra em nenhuma das faces.'
              : batendoNela
                ? `O sol bate na face do ${unidade.numero} (${unidade.face}).`
                : `A face do ${unidade.numero} (${unidade.face}) está na sombra.`}
          </p>
        </div>
      </div>

      <div className="escolha-painel">
        <div className="filtros">
          <Opcoes legenda="Tipo de apartamento" nome="tipo" opcoes={TIPOS_DE_PLANTA} valor={filtro.tipo} aoMudar={(tipo) => mudarFiltro({ ...filtro, tipo })} />
          <Opcoes legenda="Sol" nome="sol" opcoes={SOL} valor={filtro.sol} aoMudar={(sol) => mudarFiltro({ ...filtro, sol })} />
          <Opcoes legenda="Valor" nome="preco" opcoes={PRECOS} valor={filtro.precoMaximo} aoMudar={(precoMaximo) => mudarFiltro({ ...filtro, precoMaximo })} />
        </div>

        <p className="contagem" aria-live="polite">
          {semFiltro ? (
            <>
              <strong>{disponiveis}</strong> de {UNIDADES.length} apartamentos disponíveis
            </>
          ) : combinam.length ? (
            <>
              <strong>{combinam.length}</strong> {combinam.length === 1 ? 'apartamento combina' : 'apartamentos combinam'} com o que você
              escolheu
            </>
          ) : (
            <>
              Nenhum apartamento disponível com esses filtros.{' '}
              <button type="button" onClick={() => setFiltro({ tipo: null, sol: null, precoMaximo: null })}>
                Limpar filtros
              </button>
            </>
          )}
        </p>

        <div className="espelho" role="group" aria-label="Apartamentos por andar">
          <div className="espelho-topo" aria-hidden="true">
            <span />
            <span>Frente, sol da manhã</span>
            <span>Fundos, sol da tarde</span>
          </div>
          {ANDARES.map((andar) => (
            <div className="espelho-andar" key={andar}>
              <span className="espelho-rotulo">{andar}º</span>
              {UNIDADES.filter((item) => item.andar === andar).map((item) => {
                const livre = item.situacao === 'disponivel'
                return (
                  <button
                    key={item.numero}
                    type="button"
                    className={`celula celula-${item.situacao}${livre && !atende(item, filtro) ? ' celula-fora' : ''}`}
                    aria-pressed={unidade.numero === item.numero}
                    aria-label={`Apartamento ${item.numero}, ${item.tipo.nome}, ${item.tipo.area} metros quadrados, ${
                      livre ? formatarReais(item.preco) : SITUACOES[item.situacao].toLowerCase()
                    }`}
                    disabled={!livre}
                    onClick={() => aoEscolher(item)}
                  >
                    <strong>{item.numero}</strong>
                    <span>{livre ? `${item.tipo.area} m²` : SITUACOES[item.situacao]}</span>
                  </button>
                )
              })}
            </div>
          ))}
        </div>
        <ul className="legenda">
          <li className="legenda-disponivel">Disponível</li>
          <li className="legenda-reservada">Reservada</li>
          <li className="legenda-vendida">Vendida</li>
        </ul>

        <article className="ficha" aria-labelledby="titulo-ficha">
          <header>
            <div>
              <p className="ficha-andar">
                {unidade.andar}º andar, {unidade.face}, sol da {unidade.sol === 'manha' ? 'manhã' : 'tarde'}
              </p>
              <h3 id="titulo-ficha">Apartamento {unidade.numero}</h3>
              <p>{unidade.tipo.resumo}</p>
            </div>
            <p className="ficha-preco">
              <span>Valor de tabela</span>
              <strong>{formatarPrecoCurto(unidade.preco)}</strong>
            </p>
          </header>
          <dl className="ficha-dados">
            <div>
              <dt>Área privativa</dt>
              <dd>{unidade.tipo.area} m²</dd>
            </div>
            <div>
              <dt>Quartos</dt>
              <dd>
                {unidade.tipo.quartos}
                {unidade.tipo.suites ? `, ${unidade.tipo.suites} suítes` : ''}
              </dd>
            </div>
            <div>
              <dt>Vagas</dt>
              <dd>{unidade.tipo.vagas}</dd>
            </div>
            <div>
              <dt>Banheiros</dt>
              <dd>{unidade.tipo.banheiros}</dd>
            </div>
          </dl>
          {!sem3d && (
            <button type="button" className="ficha-3d" onClick={entrar} disabled={entrada > 0}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm0 9 8-4.5M12 12v9m0-9L4 7.5" />
              </svg>
              {entrada > 0 ? 'Você está vendo este apartamento em 3D' : 'Ver este apartamento mobiliado em 3D'}
            </button>
          )}
          <Planta tipo={unidade.tipo} />
          <div className="ficha-acoes">
            <a className="botao" href="#pagamento">
              Simular o pagamento
            </a>
            <a className="botao botao-claro" href="#visita">
              Agendar visita
            </a>
          </div>
        </article>
      </div>
    </div>
  )
}
