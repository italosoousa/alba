/* eslint-disable @next/next/no-img-element */
import { Bairro } from '@/componentes/Bairro'
import { Cabecalho } from '@/componentes/Cabecalho'
import { Escolha } from '@/componentes/Escolha'
import { Lazer } from '@/componentes/Lazer'
import { Movimento } from '@/componentes/Movimento'
import { Pagamento } from '@/componentes/Pagamento'
import { ProvedorDaSelecao } from '@/componentes/Selecao'
import { Visita } from '@/componentes/Visita'
import { preconnect, preload } from 'react-dom'
import { DECORADO, DUVIDAS, FACHADA, OBRA, RETRATO, RUA, TAMANHO_DA_FACHADA, fotoPorTela } from '@/lib/conteudo'
import { EMPREENDIMENTO, TIPOS, UNIDADES, formatarMes, formatarPrecoCurto } from '@/lib/empreendimento'

const disponiveis = UNIDADES.filter((unidade) => unidade.situacao === 'disponivel')
const menorPreco = Math.min(...disponiveis.map((unidade) => unidade.preco))
const areas = TIPOS.map((tipo) => tipo.area)
// O ano do rodapé é o da publicação: o site é remontado a cada atualização
const ANO = new Date().getFullYear()

const fachada = fotoPorTela(FACHADA.id, RETRATO, false)
// A moldura do decorado mostra 116% da altura (a foto desliza com a rolagem): o corte já vem nesse formato.
// A segunda e a terceira são quadradas; as outras, 4 por 3. Ao lado, a largura de cada uma na tela grande.
const DECORADO_FORMATO = [4 / 3 / 1.16, 1 / 1.16, 1 / 1.16, 4 / 3 / 1.16]
const DECORADO_LARGURA = ['52vw', '36vw', '36vw', '44vw']
const ruaDeitada = fotoPorTela(RUA.id, 4 / 3 / 1.16)

export default function Pagina() {
  // Só a foto da abertura é pedida antes de tudo; as outras esperam a rolagem chegar perto
  preconnect('https://images.unsplash.com')
  preload(fachada.src, { as: 'image', imageSrcSet: fachada.srcSet, imageSizes: TAMANHO_DA_FACHADA, fetchPriority: 'high' })

  return (
    <ProvedorDaSelecao>
      <Cabecalho />
      <Movimento>
        <main id="topo">
          <section className="abertura">
            <div className="abertura-texto">
              <p className="abertura-local">
                Lançamento no {EMPREENDIMENTO.bairro}, {EMPREENDIMENTO.cidade}
              </p>
              <h1>Acorde com o sol da manhã entrando pela sala</h1>
              <p className="abertura-apoio">
                O {EMPREENDIMENTO.nome} tem {UNIDADES.length} apartamentos de 2 e 3 quartos, quatro por andar, a 300 metros do Parque
                Burle Marx. Escolha o seu direto no prédio e veja onde o sol bate em cada hora do dia.
              </p>
              <div className="abertura-acoes">
                <a className="botao" href="#unidades">
                  Escolher meu apartamento
                </a>
                <a className="botao botao-claro" href="#visita">
                  Agendar visita
                </a>
              </div>
            </div>
            <figure className="abertura-foto">
              <img {...fachada} sizes={TAMANHO_DA_FACHADA} alt={FACHADA.descricao} fetchPriority="high" />
              <figcaption>Foto ilustrativa: @{FACHADA.autor}, Unsplash</figcaption>
              <p className="abertura-preco">
                <span>A partir de</span>
                <strong>{formatarPrecoCurto(menorPreco)}</strong>
                <span>{disponiveis.length} disponíveis</span>
              </p>
            </figure>
            <dl className="fatos">
              <div>
                <dt>Área privativa</dt>
                <dd>
                  {Math.min(...areas)} a {Math.max(...areas)} m²
                </dd>
              </div>
              <div>
                <dt>Quartos</dt>
                <dd>2 ou 3, até 3 suítes</dd>
              </div>
              <div>
                <dt>Vagas</dt>
                <dd>1 ou 2 cobertas</dd>
              </div>
              <div>
                <dt>Por andar</dt>
                <dd>{EMPREENDIMENTO.unidadesPorAndar} apartamentos</dd>
              </div>
              <div>
                <dt>Entrega</dt>
                <dd>{formatarMes(EMPREENDIMENTO.entrega)}</dd>
              </div>
            </dl>
          </section>

          <section className="secao" id="unidades">
            <div className="secao-topo">
              <h2>Escolha o seu apartamento no prédio</h2>
              <p>
                Escolha o tipo e a maquete acende um apartamento que serve. Clique nele: a câmera vai até a fachada e entra, para você
                ver a planta mobiliada em 3D.
              </p>
            </div>
            <Escolha />
          </section>

          <section className="secao secao-decorado" id="decorado">
            <div className="secao-topo">
              <h2>Por dentro do decorado</h2>
              <p>O apartamento modelo de 104 m² está montado no estande, com os mesmos acabamentos que serão entregues.</p>
            </div>
            <div className="decorado">
              {DECORADO.map((item, indice) => (
                <figure key={item.id} data-revela>
                  <div className="decorado-foto">
                    <img
                      {...fotoPorTela(item.id, DECORADO_FORMATO[indice])}
                      sizes={`(max-width: 900px) 90vw, ${DECORADO_LARGURA[indice]}`}
                      alt={item.descricao}
                      loading="lazy"
                      decoding="async"
                      data-paralaxe
                    />
                  </div>
                  <figcaption>
                    <strong>{item.titulo}</strong>
                    <span>{item.texto}</span>
                    <small>Foto ilustrativa: @{item.autor}, Unsplash</small>
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>

          <section className="secao secao-escura" id="lazer">
            <div className="secao-topo" data-revela>
              <h2>O prédio trabalha por você</h2>
              <p>Áreas comuns entregues prontas e mobiliadas, do térreo à cobertura.</p>
            </div>
            <Lazer />
          </section>

          <section className="secao" id="bairro">
            <div className="bairro">
              <figure className="bairro-foto" data-revela>
                {/* No celular a moldura é deitada: a foto, que é em pé e pesada, já vem cortada nesse formato */}
                <picture>
                  <source media="(max-width: 900px)" srcSet={ruaDeitada.srcSet} sizes="90vw" width={ruaDeitada.width} height={ruaDeitada.height} />
                  <img
                    {...fotoPorTela(RUA.id, RETRATO, false)}
                    sizes="36vw"
                    alt={RUA.descricao}
                    loading="lazy"
                    decoding="async"
                    data-paralaxe
                  />
                </picture>
                <figcaption>Foto ilustrativa: @{RUA.autor}, Unsplash</figcaption>
              </figure>
              <div>
                <div className="secao-topo">
                  <h2>Um bairro que se resolve a pé</h2>
                  <p>{EMPREENDIMENTO.endereco}. Veja quanto tempo leva da portaria até o que você usa todo dia.</p>
                </div>
                <Bairro />
              </div>
            </div>
          </section>

          <section className="secao secao-clara" id="pagamento">
            <div className="secao-topo" data-revela>
              <h2>Quanto cabe no seu mês</h2>
              <p>Ajuste a entrada e as parcelas da obra e veja como fica o financiamento do apartamento que você escolheu.</p>
            </div>
            <Pagamento />
          </section>

          <section className="secao" id="obra">
            <div className="obra">
              <div className="secao-topo">
                <h2>A obra está no quarto andar</h2>
                <p>
                  Atualizamos este quadro todo mês. A entrega das chaves está marcada para {formatarMes(EMPREENDIMENTO.entrega)}.
                </p>
              </div>
              <ol className="obra-etapas">
                {OBRA.map((item) => (
                  <li key={item.etapa}>
                    <p>
                      <strong>{item.etapa}</strong>
                      <span>{item.quando}</span>
                    </p>
                    <p className="obra-numero">{item.feito}%</p>
                    <i style={{ '--parte': item.feito / 100 } as React.CSSProperties} />
                  </li>
                ))}
              </ol>
            </div>
            <div className="duvidas">
              <h2>Antes de assinar</h2>
              <div>
                {DUVIDAS.map((duvida) => (
                  <details key={duvida.pergunta} name="duvidas">
                    <summary>{duvida.pergunta}</summary>
                    <p>{duvida.resposta}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>

          <section className="visita" id="visita">
            <img className="visita-fundo" {...fachada} sizes={TAMANHO_DA_FACHADA} alt="" loading="lazy" decoding="async" />
            <div className="visita-texto" data-revela>
              <h2>Venha ver de perto</h2>
              <p>
                O decorado, a maquete e a tabela completa estão no estande. Um corretor mostra o apartamento que você escolheu e as
                opções parecidas.
              </p>
              <p className="visita-estande">{EMPREENDIMENTO.estande}.</p>
            </div>
            <Visita />
          </section>
        </main>
      </Movimento>

      <footer className="rodape">
        <div>
          <p className="rodape-marca">
            {EMPREENDIMENTO.nome} <span>{EMPREENDIMENTO.assinatura}</span>
          </p>
          <p>Uma incorporação da {EMPREENDIMENTO.incorporadora}.</p>
        </div>
        <div>
          <h2>Vendas</h2>
          <p>
            <a href={`https://wa.me/${EMPREENDIMENTO.whatsapp}`} target="_blank" rel="noopener noreferrer">
              {EMPREENDIMENTO.telefone}
            </a>
          </p>
          <p>
            <a href={`mailto:${EMPREENDIMENTO.email}`}>{EMPREENDIMENTO.email}</a>
          </p>
          <p>{EMPREENDIMENTO.creci}</p>
        </div>
        <div>
          <h2>Registro</h2>
          <p>Incorporação registrada sob o nº {EMPREENDIMENTO.registro}.</p>
        </div>
        <p className="rodape-aviso">
          © {ANO} {EMPREENDIMENTO.incorporadora}. Site de demonstração: empreendimento, incorporadora, preços, registro e contatos são fictícios. As fotos são ilustrativas e
          a maquete digital é uma representação artística.
        </p>
      </footer>
    </ProvedorDaSelecao>
  )
}
