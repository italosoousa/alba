'use client'

import { useState } from 'react'
import { EMPREENDIMENTO, PREMISSAS, UNIDADES, formatarMes, formatarReais, mesesEntre } from '@/lib/empreendimento'
import { montarPlano } from '@/lib/pagamento'
import { useSelecao } from './Selecao'

const MESES_DE_OBRA = mesesEntre(EMPREENDIMENTO.referencia, EMPREENDIMENTO.entrega)
const DISPONIVEIS = UNIDADES.filter((unidade) => unidade.situacao === 'disponivel')

/** Divide o valor do apartamento escolhido em entrada, parcelas da obra e financiamento. */
export function Pagamento() {
  const { unidade, escolher } = useSelecao()
  const [entrada, setEntrada] = useState(20)
  const [obra, setObra] = useState(20)
  const [anos, setAnos] = useState<number>(30)

  // As duas partes juntas não passam do preço: a obra cede quando a entrada cresce
  const obraValida = Math.min(obra, 100 - entrada)
  const plano = montarPlano({
    preco: unidade.preco,
    entrada: entrada / 100,
    obra: obraValida / 100,
    mesesDeObra: MESES_DE_OBRA,
    anos,
    jurosAoAno: PREMISSAS.jurosAoAno,
    comprometimentoDaRenda: PREMISSAS.comprometimentoDaRenda,
  })
  const banco = 100 - entrada - obraValida

  return (
    <div className="pagamento">
      <form className="pagamento-controles" onSubmit={(evento) => evento.preventDefault()}>
        <div className="campo">
          <label htmlFor="unidade">Apartamento</label>
          <select id="unidade" value={unidade.numero} onChange={(evento) => escolher(evento.target.value)}>
            {DISPONIVEIS.map((item) => (
              <option key={item.numero} value={item.numero}>
                {item.numero}, {item.tipo.nome}, {item.tipo.area} m², {formatarReais(item.preco)}
              </option>
            ))}
            {unidade.situacao !== 'disponivel' && <option value={unidade.numero}>{unidade.numero}</option>}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="entrada">
            <span>Entrada na assinatura</span> <strong>{entrada}%</strong>
          </label>
          <input
            id="entrada"
            type="range"
            min={10}
            max={60}
            step={5}
            value={entrada}
            onChange={(evento) => setEntrada(Number(evento.target.value))}
            style={{ '--cheio': `${((entrada - 10) / 50) * 100}%` } as React.CSSProperties}
          />
        </div>
        <div className="campo">
          <label htmlFor="obra">
            <span>Parcelado durante a obra</span> <strong>{obraValida}%</strong>
          </label>
          <input
            id="obra"
            type="range"
            min={0}
            max={40}
            step={5}
            value={obraValida}
            onChange={(evento) => setObra(Number(evento.target.value))}
            style={{ '--cheio': `${(obraValida / 40) * 100}%` } as React.CSSProperties}
          />
        </div>
        <fieldset className="filtro">
          <legend>Prazo do financiamento</legend>
          <div className="fichas">
            {PREMISSAS.prazos.map((prazo) => (
              <label key={prazo}>
                <input type="radio" name="prazo" checked={anos === prazo} onChange={() => setAnos(prazo)} />
                <span>{prazo} anos</span>
              </label>
            ))}
          </div>
        </fieldset>
      </form>

      <div className="pagamento-resultado" aria-live="polite">
        <p className="pagamento-total">
          <span>Apartamento {unidade.numero}</span>
          <strong>{formatarReais(unidade.preco)}</strong>
        </p>
        <div className="partes" aria-hidden="true">
          <i className="parte-entrada" style={{ flexGrow: entrada }} />
          {obraValida > 0 && <i className="parte-obra" style={{ flexGrow: obraValida }} />}
          {banco > 0 && <i className="parte-banco" style={{ flexGrow: banco }} />}
        </div>
        <ol className="etapas-do-plano">
          <li className="etapa-entrada">
            <span>Na assinatura</span>
            <strong>{formatarReais(plano.entrada)}</strong>
            <small>Entrada de {entrada}%. Pode usar o FGTS.</small>
          </li>
          <li className="etapa-obra">
            <span>Até {formatarMes(EMPREENDIMENTO.entrega)}</span>
            <strong>{obraValida ? `${MESES_DE_OBRA} × ${formatarReais(plano.parcelaDaObra)}` : 'Sem parcelas'}</strong>
            <small>{obraValida ? 'Parcelas mensais direto com a incorporadora, corrigidas pelo INCC.' : 'Nada a pagar durante a obra.'}</small>
          </li>
          <li className="etapa-banco">
            <span>Depois das chaves</span>
            <strong>{banco > 0 ? `${anos * 12} × ${formatarReais(plano.parcelaDoBanco)}` : 'Quitado'}</strong>
            <small>
              {banco > 0
                ? `Financiamento de ${formatarReais(plano.financiado)} no banco. Renda familiar de cerca de ${formatarReais(plano.rendaNecessaria)}.`
                : 'Entrada e obra cobrem o valor inteiro.'}
            </small>
          </li>
        </ol>
        <p className="nota">
          Simulação com parcelas fixas e juros de {(PREMISSAS.jurosAoAno * 100).toLocaleString('pt-BR')}% ao ano, sem seguros e taxas. A
          condição real depende do banco e da análise de crédito.
        </p>
      </div>
    </div>
  )
}
