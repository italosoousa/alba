/**
 * Os móveis de reserva, em formas simples (caixas, cilindros e bolas). Entram quando o arquivo do
 * Blender (public/modelos/moveis.glb) não carrega: rede fora, arquivo ausente, estragado ou sem uma peça.
 *
 * Cada peça tem o mesmo nome e segue a mesma regra das do arquivo: piso em y = 0, frente para +z e,
 * nas que encostam em parede, a parede em z = 0. Os materiais levam só o nome (madeira, tecidoSofa...):
 * quem monta o apartamento troca cada um pelo dele, como faz com o arquivo.
 * Este arquivo só é baixado nesse caso.
 */
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

/** Até onde as peças altas sobem: a altura do corte do apartamento, menos uma folga. */
const TOPO = 1.23

export function criarMoveisEmCodigo(): THREE.Group {
  const moveis = new THREE.Group()
  const materiais = new Map<string, THREE.Material>()
  const mat = (nome: string) => {
    let material = materiais.get(nome)
    if (!material) {
      material = new THREE.MeshStandardMaterial()
      material.name = nome
      materiais.set(nome, material)
    }
    return material
  }

  let peca = new THREE.Group()
  /** Começa uma peça nova; o que vier depois entra nela. */
  function comecar(nome: string) {
    peca = new THREE.Group()
    peca.name = nome
    moveis.add(peca)
  }

  /** Caixa pelos cantos. Com raio, os cantos ficam macios (estofados, colchões). */
  function caixa(material: string, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, raio = 0) {
    const [l, h, p] = [Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0)]
    const geometria = raio ? new RoundedBoxGeometry(l, h, p, 3, Math.min(raio, l / 2, h / 2, p / 2)) : new THREE.BoxGeometry(l, h, p)
    const malha = new THREE.Mesh(geometria, mat(material))
    malha.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
    peca.add(malha)
    return malha
  }

  function cilindro(material: string, x: number, z: number, raio: number, y0: number, y1: number, raioDeCima = raio) {
    const malha = new THREE.Mesh(new THREE.CylinderGeometry(raioDeCima, raio, y1 - y0, 28), mat(material))
    malha.position.set(x, (y0 + y1) / 2, z)
    peca.add(malha)
    return malha
  }

  function bola(material: string, x: number, y: number, z: number, raio: number) {
    const malha = new THREE.Mesh(new THREE.IcosahedronGeometry(raio, 1), mat(material))
    malha.position.set(x, y, z)
    peca.add(malha)
    return malha
  }

  // ---------- Sala ----------
  // Sofá com chaise: o encosto fica em +x e a chaise avança para -x
  comecar('sofa')
  caixa('grafite', -0.115, 0.765, -0.84, 0.84, 0, 0.08)
  caixa('tecidoSofa', -0.175, 0.825, -0.9, 0.9, 0.07, 0.36, 0.06)
  caixa('tecidoSofa', 0.575, 0.825, -0.9, 0.9, 0.3, 0.86, 0.08)
  caixa('tecidoSofa', -0.175, 0.825, 0.7, 0.9, 0.3, 0.62, 0.07)
  caixa('tecidoSofa', -0.825, 0.825, -0.9, -0.25, 0.07, 0.36, 0.06)
  caixa('tecidoSofa', -0.805, 0.585, -0.88, -0.27, 0.36, 0.5, 0.06)
  caixa('tecidoSofa', -0.155, 0.585, -0.25, 0.22, 0.36, 0.5, 0.06)
  caixa('tecidoSofa', -0.155, 0.585, 0.23, 0.69, 0.36, 0.5, 0.06)
  for (const z of [-0.84, -0.23, 0.25]) caixa('tecidoSofa', 0.385, 0.605, z, z + 0.44, 0.48, 0.84, 0.09)

  comecar('sofaEnfeite')
  caixa('tecidoAmbar', 0.245, 0.425, -0.8, -0.4, 0.5, 0.82, 0.08)
  caixa('tecidoClaro', 0.245, 0.425, 0.26, 0.64, 0.5, 0.8, 0.08)
  caixa('tecidoAmbar', -0.725, -0.225, -0.85, -0.3, 0.5, 0.53, 0.02)

  // Rack e painel da TV: a parede fica em x = 0
  comecar('rack')
  caixa('madeira', 0.06, 0.46, -0.9, 0.9, 0.14, 0.5, 0.02)
  caixa('grafite', 0.1, 0.42, -0.8, 0.8, 0, 0.14)
  for (const z of [-0.3, 0.3]) caixa('madeiraEscura', 0.46, 0.465, z - 0.005, z + 0.005, 0.16, 0.48)
  caixa('grafite', 0.07, 0.11, -0.65, 0.65, 0.62, TOPO)
  caixa('tela', 0.11, 0.115, -0.62, 0.62, 0.65, TOPO - 0.03)

  comecar('rackEnfeite')
  caixa('terracota', 0.14, 0.36, -0.84, -0.8, 0.5, 0.74)
  caixa('tecidoClaro', 0.14, 0.34, -0.8, -0.76, 0.5, 0.7)
  cilindro('tecidoAmbar', 0.26, 0.8, 0.06, 0.5, 0.66, 0.08)

  comecar('mesaCentro')
  caixa('madeira', -0.325, 0.325, -0.4, 0.4, 0.3, 0.36, 0.02)
  caixa('grafite', -0.265, 0.265, -0.34, 0.34, 0, 0.3)

  comecar('mesaCentroEnfeite')
  caixa('azul', -0.225, 0.045, -0.28, -0.08, 0.36, 0.39)
  caixa('tecidoClaro', -0.205, 0.025, -0.26, -0.1, 0.39, 0.415)
  cilindro('vaso', 0.125, 0.18, 0.06, 0.36, 0.5, 0.045)

  comecar('luminaria')
  cilindro('grafite', 0, 0, 0.13, 0, 0.03)
  cilindro('grafite', 0, 0, 0.012, 0.03, 1.1)
  cilindro('luz', 0, 0, 0.15, 0.95, 1.2, 0.1)

  // Planta de vaso: um punhado de bolas verdes
  comecar('planta')
  cilindro('vaso', 0, 0, 0.17, 0, 0.36, 0.215)
  for (const [x, y, z, raio] of [
    [0, 0.66, 0, 0.31],
    [0.145, 0.9, 0.07, 0.24],
    [-0.12, 0.865, -0.095, 0.23],
    [0.025, 1.105, -0.025, 0.18],
  ]) bola('folha', x, y, z, raio)

  /** Poltrona estofada: o encosto fica em -z. */
  function poltrona(nome: string, corpo: string) {
    comecar(nome)
    const t = 0.38
    caixa('grafite', -t + 0.06, t - 0.06, -t + 0.06, t - 0.06, 0, 0.12)
    caixa(corpo, -t, t, -t, t, 0.1, 0.4, 0.08)
    caixa('tecidoClaro', -t + 0.1, t - 0.1, -t + 0.1, t - 0.1, 0.38, 0.5, 0.06)
    caixa(corpo, -t, t, -t, -t + 0.16, 0.3, 0.86, 0.08)
    for (const lado of [-1, 1]) caixa(corpo, lado * t, lado * (t - 0.14), -t, t, 0.3, 0.62, 0.07)
  }
  poltrona('poltrona', 'tecidoClaro')
  poltrona('poltronaVaranda', 'madeira')

  // Aparador: a parede fica em z = 0
  comecar('aparador')
  caixa('madeira', -0.8, 0.8, 0.07, 0.5, 0.14, 0.76, 0.02)
  caixa('grafite', -0.74, 0.74, 0.1, 0.46, 0, 0.14)
  for (const x of [-0.27, 0.27]) caixa('madeiraEscura', x - 0.005, x + 0.005, 0.5, 0.505, 0.16, 0.74)

  comecar('aparadorEnfeite')
  cilindro('vaso', 0.5, 0.28, 0.07, 0.76, 0.98, 0.05)
  bola('folha', 0.5, 1.08, 0.28, 0.13)
  caixa('tecidoSofa', -0.6, -0.3, 0.18, 0.38, 0.76, 0.8)

  // ---------- Jantar ----------
  comecar('cadeira')
  caixa('madeiraEscura', -0.22, 0.22, -0.22, 0.22, 0.4, 0.46, 0.02)
  caixa('grafite', -0.18, 0.18, -0.18, 0.18, 0, 0.4)
  caixa('madeiraEscura', -0.22, 0.22, -0.22, -0.17, 0.46, 0.86, 0.02)

  for (const [lugares, comprimento, cadeiras] of [
    [4, 1.5, [-0.38, 0.38]],
    [6, 1.9, [-0.6, 0, 0.6]],
  ] as const) {
    comecar(`mesaJantar${lugares}`)
    caixa('madeira', -comprimento / 2, comprimento / 2, -0.44, 0.44, 0.7, 0.75, 0.02)
    for (const lado of [-1, 1]) {
      const x = lado * (comprimento / 2 - 0.22)
      caixa('madeiraEscura', x - 0.04, x + 0.04, -0.32, 0.32, 0, 0.7)
    }
    comecar(`mesaJantar${lugares}Posta`)
    for (const x of cadeiras) for (const z of [-0.27, 0.27]) cilindro('louca', x, z, 0.11, 0.75, 0.765)
    caixa('tecidoClaro', -comprimento / 2 + 0.1, comprimento / 2 - 0.1, -0.09, 0.09, 0.75, 0.756)
    cilindro('vaso', 0, 0, 0.06, 0.75, 0.92, 0.08)
    bola('folha', 0, 1.04, 0, 0.14)
  }

  // ---------- Cozinha e serviço ----------
  comecar('geladeira')
  caixa('aco', -0.36, 0.36, 0.06, 0.76, 0, TOPO + 0.01, 0.02)
  caixa('grafite', -0.01, 0.01, 0.76, 0.775, 0.3, 1.2)
  caixa('grafite', -0.35, 0.35, 0.76, 0.762, 0.6, 0.61)

  comecar('torneira')
  cilindro('aco', 0, 0, 0.018, 0, 0.23)

  comecar('lavadora')
  caixa('branco', -0.31, 0.31, 0.06, 0.68, 0, 0.86, 0.03)
  // A porta redonda, de frente
  cilindro('tela', 0, 0.695, 0.19, 0.435, 0.465).rotation.x = Math.PI / 2

  // ---------- Varanda ----------
  comecar('mesaLateral')
  cilindro('madeira', 0, 0, 0.2, 0.4, 0.44)
  cilindro('grafite', 0, 0, 0.03, 0, 0.4)

  comecar('mesaLateralEnfeite')
  cilindro('louca', 0, 0, 0.06, 0.44, 0.52, 0.05)

  comecar('jardineira')
  caixa('vaso', -0.465, 0.465, -0.15, 0.15, 0, 0.36, 0.03)
  for (const x of [-0.295, 0.005, 0.305]) bola('folha', x, 0.48, 0, 0.2)

  // ---------- Quartos ----------
  // Cama: a cabeceira encosta na parede (z = 0) e a cama avança para +z. A colcha muda de cor a cada quarto.
  for (const [nome, largura, gomos] of [
    ['camaCasal', 1.6, 4],
    ['camaSolteiro', 1.05, 3],
  ] as const) {
    const meia = largura / 2
    comecar(nome)
    caixa('madeiraEscura', -meia - 0.14, meia + 0.14, 0.05, 0.09, 0, 1.08)
    const passo = (largura + 0.2) / gomos
    for (let i = 0; i < gomos; i++) caixa('tecidoClaro', -meia - 0.1 + i * passo + 0.01, -meia - 0.1 + (i + 1) * passo - 0.01, 0.08, 0.16, 0.34, 1.04, 0.035)
    caixa('madeiraEscura', -meia - 0.03, meia + 0.03, 0.15, 2.13, 0.12, 0.3, 0.02)
    caixa('grafite', -meia + 0.1, meia - 0.1, 0.25, 2, 0, 0.12)
    caixa('branco', -meia + 0.02, meia - 0.02, 0.16, 2.1, 0.3, 0.5, 0.07)
    caixa('colcha', -meia - 0.035, meia + 0.035, 0.8, 2.13, 0.3, 0.56, 0.08)
    caixa('tecidoClaro', -meia - 0.035, meia + 0.035, 0.66, 0.86, 0.5, 0.585, 0.035)
    const travesseiros = largura > 1.2 ? [[-meia + 0.1, -0.04], [0.04, meia - 0.1]] : [[-meia + 0.15, meia - 0.15]]
    for (const [x0, x1] of travesseiros) caixa('branco', x0, x1, 0.2, 0.62, 0.5, 0.65, 0.065)

    comecar(`${nome}Enfeite`)
    caixa('tecidoAmbar', -0.24, 0.24, 0.5, 0.72, 0.56, 0.74, 0.07)
    caixa('tecidoClaro', -meia - 0.04, meia + 0.04, 1.7, 2.05, 0.555, 0.59, 0.03)
  }

  // Criado-mudo com abajur
  comecar('criado')
  caixa('madeira', -0.22, 0.22, 0.06, 0.46, 0.14, 0.48, 0.02)
  caixa('grafite', -0.18, 0.18, 0.1, 0.42, 0, 0.14)
  caixa('madeiraEscura', -0.2, 0.2, 0.46, 0.465, 0.3, 0.31)
  caixa('luz', -0.07, 0.07, 0.19, 0.33, 0.62, 0.8, 0.05)
  caixa('grafite', -0.015, 0.015, 0.245, 0.275, 0.48, 0.62)

  comecar('bancoCama')
  caixa('tecidoSofa', -0.65, 0.65, -0.18, 0.18, 0.16, 0.44, 0.06)
  caixa('grafite', -0.58, 0.58, -0.13, 0.13, 0, 0.16)

  // ---------- Banheiro ----------
  // Cuba de apoio, com a torneira do lado da parede (-z)
  comecar('cuba')
  caixa('louca', -0.17, 0.17, -0.14, 0.14, 0, 0.08, 0.04)
  caixa('aco', -0.012, 0.012, -0.21, -0.18, 0, 0.2)

  comecar('vasoSanitario')
  caixa('louca', -0.19, 0.19, 0.06, 0.24, 0, 0.78, 0.03)
  caixa('louca', -0.18, 0.18, 0.2, 0.66, 0, 0.4, 0.09)
  caixa('branco', -0.17, 0.17, 0.22, 0.65, 0.4, 0.43, 0.02)

  // ---------- Cortina ----------
  // Um pano em gomos, como tecido franzido
  comecar('cortina')
  for (let gomo = 0; gomo < 4; gomo++) caixa('cortina', -0.2 + gomo * 0.1, -0.2 + gomo * 0.1 + 0.095, -0.035, 0.035, 0.03, TOPO, 0.03)

  return moveis
}
