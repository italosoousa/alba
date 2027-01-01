/**
 * As fotos vêm direto do Unsplash, sem cópia no projeto. São ilustrativas.
 * Com `proporcao` (largura dividida pela altura), o próprio Unsplash corta a foto pelo centro no formato da moldura.
 */
export function foto(id: string, largura: number, proporcao?: number): string {
  const altura = proporcao ? `&h=${Math.round(largura / proporcao)}` : ''
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${largura}${altura}&q=75`
}

/** Larguras pedidas ao Unsplash. O navegador escolhe a menor que serve para a tela. */
const LARGURAS = [480, 640, 828, 1080, 1400]

/**
 * O que a tag da foto precisa para baixar só o tamanho que a tela pede. `formato` é a proporção
 * (largura dividida pela altura) da imagem que chega: a da moldura, quando a foto é cortada nela,
 * ou a do original. `cortar: false` mantém a foto inteira.
 */
export function fotoPorTela(id: string, formato: number, cortar = true) {
  const proporcao = cortar ? formato : undefined
  const maior = LARGURAS[LARGURAS.length - 1]
  return {
    src: foto(id, maior, proporcao),
    srcSet: LARGURAS.map((largura) => `${foto(id, largura, proporcao)} ${largura}w`).join(', '),
    width: maior,
    height: Math.round(maior / formato),
  }
}

/** Proporção da foto da fachada e da rua, que entram inteiras (retrato). */
export const RETRATO = 2 / 3

/** Largura que a foto da abertura ocupa na tela. A mesma conta vale para o fundo do agendamento, que reusa o arquivo. */
export const TAMANHO_DA_FACHADA = '(max-width: 900px) 90vw, 41vw'

export interface Foto {
  id: string
  autor: string
  descricao: string
}

export const FACHADA: Foto = { id: '1619994121345-b61cd610c5a6', autor: 'boombertz', descricao: 'Fachada branca com sacadas em balanço, vista da rua' }

export const DECORADO: (Foto & { titulo: string; texto: string })[] = [
  {
    id: '1613575831056-0acd5da8f085',
    autor: 'medbadrc',
    descricao: 'Sala de estar com janela larga e mesa de trabalho',
    titulo: 'Sala',
    texto: 'Seis metros de frente, com a janela de três folhas que marca a fachada.',
  },
  {
    id: '1630699144641-72fa7a6b8aa1',
    autor: '3dottawa',
    descricao: 'Cozinha clara com ilha e armários cinza',
    titulo: 'Cozinha',
    texto: 'Aberta para a sala ou fechada com porta de correr: você decide na personalização.',
  },
  {
    id: '1781249144235-7dff19f6e7db',
    autor: 'iistyle',
    descricao: 'Quarto com cama de casal e janela alta',
    titulo: 'Suíte',
    texto: 'Cabe cama queen, duas mesas de cabeceira e armário de três portas.',
  },
  {
    id: '1628592102751-ba83b0314276',
    autor: 'huynguyen_pch',
    descricao: 'Sala integrada com sofá claro e mesa de jantar',
    titulo: 'Estar e jantar',
    texto: 'Piso de porcelanato de 90 por 90 e pontos de ar-condicionado já entregues.',
  },
]

export const LAZER: (Foto & { nome: string; onde: string; texto: string })[] = [
  {
    id: '1572331165267-854da2b10ccc',
    autor: 'rpnickson',
    descricao: 'Piscina com espreguiçadeiras ao pôr do sol',
    nome: 'Piscina com raia de 20 metros',
    onde: 'Cobertura',
    texto: 'Aquecida, com deque de madeira e vista para o Parque Burle Marx. Aberta das 6h às 22h.',
  },
  {
    id: '1630703178161-1e2f9beddbf8',
    autor: '3dottawa',
    descricao: 'Academia com esteiras, halteres e janelas grandes',
    nome: 'Academia equipada',
    onde: 'Térreo',
    texto: 'Esteiras, bicicletas, estação de força e pesos livres, com entrega já montada.',
  },
  {
    id: '1665249934445-1de680641f50',
    autor: 'danrop',
    descricao: 'Sala de estar ensolarada com sofá e plantas',
    nome: 'Sala de estar e trabalho',
    onde: 'Térreo',
    texto: 'Espaço para receber, trabalhar ou esperar a entrega, com copa de apoio e internet do condomínio.',
  },
]

export const OUTROS_ITENS = [
  'Bicicletário com oficina',
  'Espaço para banho de pets',
  'Mercado autônomo 24 horas',
  'Tomada para carro elétrico em toda vaga',
  'Armários para entregas',
  'Energia solar nas áreas comuns',
] as const

export const RUA: Foto = { id: '1793707450673-59a318df61d3', autor: 'gchease', descricao: 'Caminho pavimentado entre as árvores de um parque' }

/** Distância de cada lugar até a portaria, em quilômetros pelo caminho. */
export const ARREDORES = [
  { nome: 'Comércio da CLNW 4/5', tipo: 'Padaria, farmácia e restaurantes', km: 0.25 },
  { nome: 'Parque Burle Marx', tipo: 'Pista de corrida e ciclovia', km: 0.3 },
  { nome: 'Escola de ensino fundamental', tipo: 'Rede particular', km: 0.7 },
  { nome: 'Supermercado', tipo: 'Loja completa', km: 1.1 },
  { nome: 'Universidade de Brasília', tipo: 'Campus Darcy Ribeiro', km: 4.5 },
  { nome: 'Esplanada dos Ministérios', tipo: 'Pelo Eixo Monumental', km: 7.5 },
  { nome: 'Aeroporto de Brasília', tipo: 'Pelo Eixão', km: 16 },
] as const

export const MODOS = [
  { id: 'pe', nome: 'A pé', kmPorHora: 4.8 },
  { id: 'bicicleta', nome: 'De bicicleta', kmPorHora: 14 },
  { id: 'carro', nome: 'De carro', kmPorHora: 32 },
] as const

/** Minutos de deslocamento, sempre arredondados para cima. */
export function minutos(km: number, kmPorHora: number): number {
  return Math.max(1, Math.ceil((km / kmPorHora) * 60))
}

export const OBRA = [
  { etapa: 'Fundação', feito: 100, quando: 'Concluída em agosto de 2026' },
  { etapa: 'Estrutura', feito: 55, quando: 'Laje do 4º andar concretada' },
  { etapa: 'Alvenaria e instalações', feito: 15, quando: 'Começou em novembro de 2026' },
  { etapa: 'Fachada e acabamento', feito: 0, quando: 'Início previsto para setembro de 2027' },
  { etapa: 'Entrega das chaves', feito: 0, quando: 'Dezembro de 2028' },
] as const

export const DUVIDAS = [
  {
    pergunta: 'Posso usar o FGTS?',
    resposta: 'Pode, na entrada ou para abater o saldo financiado, desde que você atenda às regras do fundo. O corretor confere isso com você antes da assinatura.',
  },
  {
    pergunta: 'As parcelas da obra têm correção?',
    resposta: 'Têm. Até a entrega das chaves elas são corrigidas todo mês pelo INCC, o índice da construção. A simulação do site mostra o valor de hoje, sem a correção.',
  },
  {
    pergunta: 'Quando começa o financiamento do banco?',
    resposta: 'Na entrega das chaves. Até lá você paga só a entrada e as parcelas da obra, direto para a incorporadora.',
  },
  {
    pergunta: 'Dá para mudar a planta?',
    resposta: 'Até seis meses antes do acabamento do seu andar você pode abrir ou fechar a cozinha e escolher entre três opções de piso e bancada, sem custo.',
  },
  {
    pergunta: 'O que garante que a obra termina?',
    resposta: 'O empreendimento tem patrimônio de afetação: o dinheiro das vendas fica separado das outras contas da incorporadora e só pode ser usado nesta obra.',
  },
] as const
