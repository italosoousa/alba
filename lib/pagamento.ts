export interface EntradaDoPlano {
  preco: number
  /** Parte paga na assinatura, de 0 a 1. */
  entrada: number
  /** Parte paga em parcelas mensais até a entrega das chaves, de 0 a 1. */
  obra: number
  mesesDeObra: number
  /** Prazo do financiamento do saldo, em anos. */
  anos: number
  jurosAoAno: number
  comprometimentoDaRenda: number
}

export interface Plano {
  entrada: number
  parcelaDaObra: number
  /** Saldo que vai para o banco na entrega das chaves. */
  financiado: number
  parcelaDoBanco: number
  /** Renda da família para o banco aprovar essa parcela. */
  rendaNecessaria: number
}

/** Parcela fixa (tabela Price) de um valor financiado. */
export function parcelaFixa(valor: number, meses: number, jurosAoAno: number): number {
  if (valor <= 0 || meses <= 0) return 0
  const jurosAoMes = (1 + jurosAoAno) ** (1 / 12) - 1
  if (jurosAoMes === 0) return valor / meses
  return (valor * jurosAoMes) / (1 - (1 + jurosAoMes) ** -meses)
}

/** Divide o preço em entrada, parcelas durante a obra e saldo financiado no banco. */
export function montarPlano(e: EntradaDoPlano): Plano {
  const entrada = e.preco * e.entrada
  const durante = e.preco * e.obra
  const financiado = Math.max(0, e.preco - entrada - durante)
  const parcelaDoBanco = parcelaFixa(financiado, e.anos * 12, e.jurosAoAno)
  return {
    entrada,
    parcelaDaObra: e.mesesDeObra > 0 ? durante / e.mesesDeObra : 0,
    financiado,
    parcelaDoBanco,
    rendaNecessaria: parcelaDoBanco / e.comprometimentoDaRenda,
  }
}
