/** Tudo o que muda de um lançamento para outro fica aqui. Os dados são fictícios. */
export const EMPREENDIMENTO = {
  nome: 'Alba',
  assinatura: 'Noroeste',
  incorporadora: 'Tramo Incorporadora',
  bairro: 'Noroeste',
  cidade: 'Brasília',
  endereco: 'SQNW 304, Bloco C, Noroeste, Brasília, DF',
  whatsapp: '5561955500177',
  telefone: '(61) 95550-0177',
  email: 'vendas@alba-noroeste.example',
  andares: 6,
  unidadesPorAndar: 4,
  /** Mês da entrega das chaves, no formato ano-mês. */
  entrega: '2028-12',
  /** Mês que o site considera "hoje" para contar as parcelas da obra. */
  referencia: '2026-12',
  registro: 'R-04/128.640, 2º Ofício de Registro de Imóveis do DF',
  creci: 'CRECI-DF J-00000',
  estande: 'Estande de vendas na CLNW 4/5, aberto todos os dias, das 9h às 19h',
} as const

export const PREMISSAS = {
  /** Preço do metro quadrado no primeiro andar, de fundos. */
  precoPorMetro: 13800,
  /** Quanto o preço sobe a cada andar. */
  acrescimoPorAndar: 0.015,
  /** Quanto a mais custa a frente, que pega o sol da manhã. */
  acrescimoDaFrente: 0.04,
  jurosAoAno: 0.105,
  prazos: [20, 30, 35],
  /** Parte da renda que os bancos aceitam comprometer com a parcela. */
  comprometimentoDaRenda: 0.3,
} as const

export type Parede = 'cima' | 'baixo' | 'esquerda' | 'direita'

export interface Comodo {
  nome: string
  x: number
  y: number
  l: number
  a: number
  /** Áreas abertas (varanda) são desenhadas de outro jeito. */
  aberto?: boolean
  /** Para que serve o cômodo: decide os móveis do modelo 3D. */
  uso: 'sala' | 'cozinha' | 'quarto' | 'banho' | 'lavabo' | 'servico' | 'varanda' | 'hall'
  /** Quarto: parede da cabeceira da cama. Banho: parede das louças. */
  encosto?: Parede
  /** Quarto: parede do armário e o trecho que ele ocupa, medido a partir do canto de cima ou da esquerda. */
  armario?: { parede: Parede; de: number; ate: number }
  /** Quarto com cama de casal. */
  casal?: boolean
  /** Banho: ponta onde fica o box do chuveiro. */
  box?: Parede
}

/** Vão numa parede: porta, passagem aberta ou janela de vidro. */
export interface Vao {
  /** 'h' é parede deitada na planta (y fixo); 'v' é parede em pé (x fixo). */
  sentido: 'h' | 'v'
  /** Posição da parede: o y dela se for deitada, o x se for em pé. */
  em: number
  de: number
  ate: number
  vidro?: boolean
}

export interface Tipo {
  id: 'a' | 'b' | 'c'
  nome: string
  area: number
  quartos: number
  suites: number
  banheiros: number
  vagas: number
  resumo: string
  /** Medidas da planta, em metros. A fachada com a varanda fica em y = 0. */
  largura: number
  altura: number
  comodos: Comodo[]
  vaos: Vao[]
}

export const TIPOS: Tipo[] = [
  {
    id: 'a',
    nome: '2 quartos, 1 banheiro',
    area: 64,
    quartos: 2,
    suites: 0,
    banheiros: 1,
    vagas: 1,
    resumo: 'Dois quartos e um banheiro, com sala e cozinha integradas e varanda.',
    largura: 8,
    altura: 8,
    comodos: [
      { nome: 'Sala', uso: 'sala', x: 0, y: 0, l: 4.8, a: 4.6 },
      { nome: 'Varanda', uso: 'varanda', x: 4.8, y: 0, l: 3.2, a: 1.8, aberto: true },
      { nome: 'Cozinha', uso: 'cozinha', x: 4.8, y: 1.8, l: 3.2, a: 2.8 },
      { nome: 'Quarto 1', uso: 'quarto', x: 0, y: 4.6, l: 3.4, a: 3.4, casal: true, encosto: 'esquerda', armario: { parede: 'cima', de: 0.1, ate: 2.2 } },
      { nome: 'Hall', uso: 'hall', x: 3.4, y: 4.6, l: 1.6, a: 1.4 },
      { nome: 'Banho', uso: 'banho', x: 3.4, y: 6, l: 1.6, a: 2, encosto: 'direita', box: 'baixo' },
      { nome: 'Quarto 2', uso: 'quarto', x: 5, y: 4.6, l: 3, a: 3.4, encosto: 'direita', armario: { parede: 'cima', de: 0.9, ate: 2.9 } },
    ],
    vaos: [
      { sentido: 'v', em: 0, de: 3.4, ate: 4.3 },
      { sentido: 'h', em: 0, de: 0.7, ate: 4.1, vidro: true },
      { sentido: 'v', em: 4.8, de: 0.2, ate: 1.6 },
      { sentido: 'v', em: 4.8, de: 1.8, ate: 4.6 },
      { sentido: 'h', em: 4.6, de: 3.4, ate: 4.8 },
      { sentido: 'v', em: 3.4, de: 4.75, ate: 5.55 },
      { sentido: 'v', em: 5, de: 4.75, ate: 5.55 },
      { sentido: 'h', em: 6, de: 3.8, ate: 4.6 },
      { sentido: 'h', em: 8, de: 0.9, ate: 2.5, vidro: true },
      { sentido: 'h', em: 8, de: 5.8, ate: 7.2, vidro: true },
    ],
  },
  {
    id: 'b',
    nome: '3 quartos, 2 suítes',
    area: 104,
    quartos: 3,
    suites: 2,
    banheiros: 3,
    vagas: 2,
    resumo: 'Três quartos, dois deles suítes, mais um banheiro social e área de serviço separada.',
    largura: 12.4,
    altura: 8.4,
    comodos: [
      { nome: 'Sala', uso: 'sala', x: 0, y: 0, l: 6.2, a: 4.4 },
      { nome: 'Varanda', uso: 'varanda', x: 6.2, y: 0, l: 3.4, a: 1.6, aberto: true },
      { nome: 'Cozinha', uso: 'cozinha', x: 6.2, y: 1.6, l: 3.4, a: 2.8 },
      { nome: 'Serviço', uso: 'servico', x: 9.6, y: 0, l: 2.8, a: 2.6 },
      { nome: 'Banho social', uso: 'banho', x: 9.6, y: 2.6, l: 2.8, a: 1.8, encosto: 'cima', box: 'direita' },
      { nome: 'Suíte 1', uso: 'quarto', x: 0, y: 4.4, l: 3.6, a: 4, casal: true, encosto: 'esquerda', armario: { parede: 'cima', de: 0.1, ate: 2.5 } },
      { nome: 'Hall', uso: 'hall', x: 3.6, y: 4.4, l: 8.8, a: 1.2 },
      { nome: 'Banho da suíte 1', uso: 'banho', x: 3.6, y: 5.6, l: 1.6, a: 2.8, encosto: 'direita', box: 'baixo' },
      { nome: 'Quarto 2', uso: 'quarto', x: 5.2, y: 5.6, l: 3, a: 2.8, encosto: 'esquerda', armario: { parede: 'direita', de: 0.3, ate: 2.1 } },
      { nome: 'Banho da suíte 2', uso: 'banho', x: 8.2, y: 5.6, l: 1.4, a: 2.8, encosto: 'esquerda', box: 'baixo' },
      { nome: 'Suíte 2', uso: 'quarto', x: 9.6, y: 5.6, l: 2.8, a: 2.8, casal: true, encosto: 'direita', armario: { parede: 'cima', de: 1.6, ate: 2.7 } },
    ],
    vaos: [
      { sentido: 'v', em: 0, de: 3.2, ate: 4.1 },
      { sentido: 'h', em: 0, de: 0.8, ate: 5.4, vidro: true },
      { sentido: 'v', em: 6.2, de: 0.2, ate: 1.4 },
      { sentido: 'v', em: 6.2, de: 1.6, ate: 4.4 },
      { sentido: 'v', em: 9.6, de: 1.7, ate: 2.5 },
      { sentido: 'h', em: 4.4, de: 3.6, ate: 6.2 },
      { sentido: 'h', em: 4.4, de: 10.2, ate: 11 },
      { sentido: 'v', em: 3.6, de: 4.5, ate: 5.3 },
      { sentido: 'v', em: 3.6, de: 6.2, ate: 7 },
      { sentido: 'h', em: 5.6, de: 5.5, ate: 6.3 },
      { sentido: 'h', em: 5.6, de: 10.2, ate: 11 },
      { sentido: 'v', em: 9.6, de: 6.4, ate: 7.2 },
      { sentido: 'h', em: 8.4, de: 1, ate: 2.6, vidro: true },
      { sentido: 'h', em: 8.4, de: 6, ate: 7.4, vidro: true },
      { sentido: 'h', em: 8.4, de: 10.3, ate: 11.7, vidro: true },
    ],
  },
  {
    id: 'c',
    nome: '3 quartos, 3 suítes',
    area: 122,
    quartos: 3,
    suites: 3,
    banheiros: 4,
    vagas: 2,
    resumo: 'Três suítes, lavabo para as visitas, sala de quase sete metros e área de serviço separada.',
    largura: 13,
    altura: 9.4,
    comodos: [
      { nome: 'Sala', uso: 'sala', x: 0, y: 0, l: 6.6, a: 4.8 },
      { nome: 'Varanda', uso: 'varanda', x: 6.6, y: 0, l: 3.6, a: 1.8, aberto: true },
      { nome: 'Cozinha', uso: 'cozinha', x: 6.6, y: 1.8, l: 3.6, a: 3 },
      { nome: 'Serviço', uso: 'servico', x: 10.2, y: 0, l: 2.8, a: 2.8 },
      { nome: 'Lavabo', uso: 'lavabo', x: 10.2, y: 2.8, l: 2.8, a: 2, encosto: 'cima' },
      { nome: 'Suíte 1', uso: 'quarto', x: 0, y: 4.8, l: 3.8, a: 4.6, casal: true, encosto: 'esquerda', armario: { parede: 'cima', de: 0.1, ate: 2.7 } },
      { nome: 'Hall', uso: 'hall', x: 3.8, y: 4.8, l: 9.2, a: 1.2 },
      { nome: 'Banho da suíte 1', uso: 'banho', x: 3.8, y: 6, l: 1.6, a: 3.4, encosto: 'direita', box: 'baixo' },
      { nome: 'Suíte 2', uso: 'quarto', x: 5.4, y: 6, l: 3, a: 3.4, casal: true, encosto: 'esquerda', armario: { parede: 'direita', de: 1.5, ate: 3.3 } },
      { nome: 'Banho da suíte 2', uso: 'banho', x: 8.4, y: 6, l: 1.4, a: 1.7, encosto: 'direita', box: 'baixo' },
      { nome: 'Banho da suíte 3', uso: 'banho', x: 8.4, y: 7.7, l: 1.4, a: 1.7, encosto: 'esquerda', box: 'cima' },
      { nome: 'Suíte 3', uso: 'quarto', x: 9.8, y: 6, l: 3.2, a: 3.4, casal: true, encosto: 'direita', armario: { parede: 'cima', de: 1.9, ate: 3.1 } },
    ],
    vaos: [
      { sentido: 'v', em: 0, de: 3.4, ate: 4.3 },
      { sentido: 'h', em: 0, de: 0.8, ate: 5.8, vidro: true },
      { sentido: 'v', em: 6.6, de: 0.2, ate: 1.6 },
      { sentido: 'v', em: 6.6, de: 1.8, ate: 4.8 },
      { sentido: 'v', em: 10.2, de: 1.9, ate: 2.7 },
      { sentido: 'h', em: 4.8, de: 3.8, ate: 6.6 },
      { sentido: 'h', em: 4.8, de: 10.8, ate: 11.6 },
      { sentido: 'v', em: 3.8, de: 4.9, ate: 5.7 },
      { sentido: 'v', em: 3.8, de: 6.6, ate: 7.4 },
      { sentido: 'h', em: 6, de: 5.8, ate: 6.6 },
      { sentido: 'v', em: 8.4, de: 6.4, ate: 7.2 },
      { sentido: 'h', em: 6, de: 10.6, ate: 11.4 },
      { sentido: 'v', em: 9.8, de: 8.5, ate: 9.2 },
      { sentido: 'h', em: 9.4, de: 1, ate: 2.8, vidro: true },
      { sentido: 'h', em: 9.4, de: 6.2, ate: 7.6, vidro: true },
      { sentido: 'h', em: 9.4, de: 10.7, ate: 12.1, vidro: true },
    ],
  },
]

export type Situacao = 'disponivel' | 'reservada' | 'vendida'
export type Face = 'frente' | 'fundos'
export type Lado = 'esquerda' | 'direita'

export interface Unidade {
  /** Número na porta: andar e posição, como 402. */
  numero: string
  andar: number
  /** 1 e 2 ficam na frente; 3 e 4, nos fundos. */
  posicao: 1 | 2 | 3 | 4
  face: Face
  lado: Lado
  /** A frente olha para o nascente; os fundos, para o poente. */
  sol: 'manha' | 'tarde'
  tipo: Tipo
  preco: number
  situacao: Situacao
}

const tipoDe = (id: Tipo['id']) => TIPOS.find((tipo) => tipo.id === id)!

/** Em todo andar: três suítes e um de dois quartos na frente; duas suítes e outro de dois quartos nos fundos. */
const TIPO_DA_POSICAO: Record<1 | 2 | 3 | 4, Tipo['id']> = { 1: 'c', 2: 'a', 3: 'b', 4: 'a' }

/** Unidades já negociadas. Num lançamento de verdade, isto vem do sistema de vendas. */
const NEGOCIADAS: Record<string, Situacao> = {
  '101': 'vendida',
  '103': 'vendida',
  '104': 'vendida',
  '202': 'vendida',
  '203': 'reservada',
  '301': 'vendida',
  '304': 'vendida',
  '402': 'reservada',
  '403': 'vendida',
  '502': 'vendida',
  '601': 'vendida',
  '604': 'reservada',
}

function criarUnidades(): Unidade[] {
  const unidades: Unidade[] = []
  for (let andar = 1; andar <= EMPREENDIMENTO.andares; andar++) {
    for (const posicao of [1, 2, 3, 4] as const) {
      const face: Face = posicao <= 2 ? 'frente' : 'fundos'
      const tipo = tipoDe(TIPO_DA_POSICAO[posicao])
      const fator =
        (1 + PREMISSAS.acrescimoPorAndar * (andar - 1)) * (face === 'frente' ? 1 + PREMISSAS.acrescimoDaFrente : 1)
      const numero = `${andar}0${posicao}`
      unidades.push({
        numero,
        andar,
        posicao,
        face,
        lado: posicao % 2 === 1 ? 'esquerda' : 'direita',
        sol: face === 'frente' ? 'manha' : 'tarde',
        tipo,
        // Arredonda para o milhar, como numa tabela de vendas
        preco: Math.round((tipo.area * PREMISSAS.precoPorMetro * fator) / 1000) * 1000,
        situacao: NEGOCIADAS[numero] ?? 'disponivel',
      })
    }
  }
  return unidades
}

export const UNIDADES = criarUnidades()

export interface Filtro {
  tipo: Tipo['id'] | null
  sol: 'manha' | 'tarde' | null
  precoMaximo: number | null
}

/** Uma unidade atende ao filtro quando está disponível e bate com tudo o que a pessoa escolheu. */
export function atende(unidade: Unidade, filtro: Filtro): boolean {
  if (unidade.situacao !== 'disponivel') return false
  if (filtro.tipo !== null && unidade.tipo.id !== filtro.tipo) return false
  if (filtro.sol !== null && unidade.sol !== filtro.sol) return false
  if (filtro.precoMaximo !== null && unidade.preco > filtro.precoMaximo) return false
  return true
}

export function formatarReais(valor: number): string {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
}

/** "R$ 1,25 mi" ou "R$ 890 mil": preço de imóvel em pouco espaço. */
export function formatarPrecoCurto(valor: number): string {
  if (valor >= 1_000_000) {
    return `R$ ${(valor / 1_000_000).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} mi`
  }
  return `R$ ${Math.round(valor / 1000)} mil`
}

/** Meses entre dois meses no formato ano-mês. */
export function mesesEntre(inicio: string, fim: string): number {
  const [anoInicial, mesInicial] = inicio.split('-').map(Number)
  const [anoFinal, mesFinal] = fim.split('-').map(Number)
  return (anoFinal - anoInicial) * 12 + (mesFinal - mesInicial)
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

/** "dezembro de 2028" a partir de "2028-12". */
export function formatarMes(mes: string): string {
  const [ano, numero] = mes.split('-').map(Number)
  return `${MESES[numero - 1]} de ${ano}`
}
