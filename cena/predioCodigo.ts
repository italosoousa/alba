/**
 * O prédio de reserva, feito só de caixas, bolas e cilindros. Entra quando o modelo do Blender
 * (public/modelos/predio.glb) não carrega: rede fora, arquivo ausente ou estragado. Tem as mesmas
 * medidas e usa os mesmos materiais, então o destaque do apartamento, a câmera e o sol continuam iguais.
 * Este arquivo só é baixado nesse caso.
 */
import * as THREE from 'three'

const ANDARES = 6
const TERREO = 3.4
const PE_DIREITO = 3
const LARGURA = 24
const FUNDO = 12
const ALTURA = TERREO + ANDARES * PE_DIREITO
const AVANCO = 1.2

/** Números repetíveis: a mesma semente dá sempre as mesmas cortinas e os mesmos vasos. */
function sorteio(semente: number) {
  let estado = semente
  return () => {
    estado = (estado * 1664525 + 1013904223) % 4294967296
    return estado / 4294967296
  }
}

export interface PredioEmCodigo {
  grupo: THREE.Group
  /** As geometrias criadas aqui, para quem usa liberar depois. */
  descartaveis: { dispose(): void }[]
}

/** Monta o prédio e o terreno com os materiais da maquete, pelo nome (reboco, zinco, vidro, grama...). */
export function montarPredioEmCodigo(materiais: Record<string, THREE.Material>): PredioEmCodigo {
  const { reboco, rebocoSombra, zinco, aluminio, vidro, vidroEscuro, cortina, madeira, pedra, vaso, folha, folhaClara, folhaEscura, tronco, grama, calcada, base } = materiais
  const cubo = new THREE.BoxGeometry(1, 1, 1)
  const descartaveis: { dispose(): void }[] = [cubo]

  /** Caixa definida pelos cantos, que é como a fachada foi medida na foto. */
  function caixa(pai: THREE.Object3D, material: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, sombra = true) {
    const malha = new THREE.Mesh(cubo, material)
    malha.scale.set(x1 - x0, y1 - y0, z1 - z0)
    malha.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
    malha.castShadow = sombra
    malha.receiveShadow = true
    pai.add(malha)
    return malha
  }

  const sorte = sorteio(304)

  /** Janela de alumínio vista de frente: a moldura e as folhas de vidro, com as larguras da foto. */
  function janela(pai: THREE.Object3D, x: number, y: number, z: number, folhas: number[], altura: number, giro = 0) {
    const grupo = new THREE.Group()
    const largura = folhas.reduce((soma, folhaAtual) => soma + folhaAtual, 0)
    caixa(grupo, aluminio, -largura / 2, largura / 2, 0, altura, -0.06, 0.05, false)
    let cursor = -largura / 2
    for (const folhaAtual of folhas) {
      // Uma em cada quatro folhas tem a cortina fechada, como na foto
      const material = sorte() < 0.26 ? cortina : sorte() < 0.5 ? vidroEscuro : vidro
      caixa(grupo, material, cursor + 0.05, cursor + folhaAtual - 0.05, 0.06, altura - 0.06, 0.03, 0.07, false)
      cursor += folhaAtual
    }
    grupo.position.set(x, y, z)
    grupo.rotation.y = giro
    pai.add(grupo)
  }

  // A copa não é uma bola lisa: cada ponto é empurrado um pouco para dentro ou para fora
  const copa = new THREE.IcosahedronGeometry(1, 3)
  {
    const pontos = copa.attributes.position
    const ponto = new THREE.Vector3()
    for (let i = 0; i < pontos.count; i++) {
      ponto.fromBufferAttribute(pontos, i)
      const relevo = 1 + 0.13 * Math.sin(ponto.x * 7.1 + ponto.y * 3.3) * Math.cos(ponto.z * 6.3 - ponto.y * 4.7) + 0.06 * Math.sin(ponto.y * 13 + ponto.x * 11)
      ponto.multiplyScalar(relevo)
      pontos.setXYZ(i, ponto.x, ponto.y, ponto.z)
    }
    copa.computeVertexNormals()
  }
  descartaveis.push(copa)

  /** Um quarto do bloco: o módulo da foto, do eixo do prédio até a ponta direita. */
  function ponta(): THREE.Group {
    const grupo = new THREE.Group()
    const frente = FUNDO / 2
    const face = frente + AVANCO

    // Corpo avançado e pilar da ponta, do chão até acima da cobertura
    caixa(grupo, reboco, 5, 8.3, 0, ALTURA + 0.45, frente - 0.1, face)
    caixa(grupo, reboco, 11.4, 12, 0, ALTURA + 0.45, frente - 0.1, face)
    caixa(grupo, zinco, 4.85, 8.45, ALTURA + 0.45, ALTURA + 0.63, frente - 0.1, face + 0.2)
    caixa(grupo, zinco, 11.25, 12.15, ALTURA + 0.45, ALTURA + 0.63, frente - 0.1, face + 0.2)
    // Térreo: painel de madeira no corpo avançado e soco de pedra
    caixa(grupo, madeira, 5.25, 8.05, 0.5, TERREO - 0.5, face, face + 0.05)
    caixa(grupo, pedra, 0, 12.02, 0, 0.5, frente, face + 0.04)

    for (let andar = 0; andar < ANDARES; andar++) {
      const piso = TERREO + andar * PE_DIREITO
      // Plano recuado: uma janela de duas folhas
      janela(grupo, 2.6, piso + 0.95, frente, [1.05, 0.65], 1.5)
      // Corpo avançado: a janela larga de três folhas e o vidro de canto, que vira para a sacada
      janela(grupo, 6.65, piso + 0.9, face, [0.6, 1.15, 0.9], 1.6)
      janela(grupo, 8.3, piso + 0.12, frente + 0.62, [1], 2.3, Math.PI / 2)
      // Fundo do recuo: porta de vidro e janela alta
      janela(grupo, 9.35, piso + 0.12, frente, [0.75, 0.75], 2.2)
      janela(grupo, 10.65, piso + 1.35, frente, [0.9], 0.8)
      // Sacada em balanço: laje, reforço por baixo, mureta cega e corrimão
      caixa(grupo, reboco, 8, 12.05, piso - 0.18, piso, frente, face + 0.8)
      caixa(grupo, rebocoSombra, 8.1, 11.95, piso - 0.42, piso - 0.18, frente, face + 0.35)
      caixa(grupo, reboco, 8, 12.05, piso - 0.3, piso + 0.85, face + 0.68, face + 0.8)
      caixa(grupo, reboco, 8, 8.12, piso - 0.3, piso + 0.85, face, face + 0.8)
      caixa(grupo, reboco, 11.93, 12.05, piso - 0.3, piso + 0.85, face, face + 0.8)
      caixa(grupo, aluminio, 8, 12.05, piso + 1.0, piso + 1.04, face + 0.72, face + 0.76, false)
      for (const poste of [8.06, 9.4, 10.7, 11.99]) caixa(grupo, aluminio, poste - 0.015, poste + 0.015, piso + 0.85, piso + 1.0, face + 0.725, face + 0.755, false)
      // Vasos na mureta, em alguns andares
      for (const x of [8.5, 10.1, 11.5]) {
        if (sorte() < 0.45) {
          caixa(grupo, vaso, x - 0.14, x + 0.14, piso + 0.85, piso + 1.05, face + 0.62, face + 0.86)
          const planta = new THREE.Mesh(copa, sorte() < 0.5 ? folha : folhaClara)
          planta.scale.set(0.22, 0.2, 0.2)
          planta.position.set(x, piso + 1.18, face + 0.74)
          planta.castShadow = true
          grupo.add(planta)
        }
      }
    }
    return grupo
  }

  const grupo = new THREE.Group()

  // ---------- O bloco ----------
  const predio = new THREE.Group()
  caixa(predio, reboco, -LARGURA / 2, LARGURA / 2, 0, ALTURA, -FUNDO / 2, FUNDO / 2)
  // Capa de zinco, com beiral curto, e a casa de máquinas
  caixa(predio, zinco, -LARGURA / 2 - 0.25, LARGURA / 2 + 0.25, ALTURA, ALTURA + 0.2, -FUNDO / 2 - 0.25, FUNDO / 2 + 0.25)
  caixa(predio, rebocoSombra, -3, 3, ALTURA + 0.2, ALTURA + 2.4, -2.2, 2.2)
  caixa(predio, zinco, -3.15, 3.15, ALTURA + 2.4, ALTURA + 2.55, -2.35, 2.35)

  // As quatro pontas: a da foto, a espelhada e as duas dos fundos
  for (const [espelho, giro] of [[1, 0], [-1, 0], [1, Math.PI], [-1, Math.PI]] as const) {
    const quarto = ponta()
    quarto.scale.x = espelho
    quarto.rotation.y = giro
    predio.add(quarto)
  }

  // Laterais: duas janelas por andar
  for (let andar = 0; andar < ANDARES; andar++) {
    const piso = TERREO + andar * PE_DIREITO
    for (const lado of [1, -1]) {
      for (const z of [-3, 3]) janela(predio, (lado * LARGURA) / 2, piso + 0.95, z, [1.05, 0.65], 1.5, (lado * Math.PI) / 2)
    }
  }

  // Portaria: pano de vidro e marquise, na frente e nos fundos
  for (const lado of [1, -1]) {
    const z = (lado * FUNDO) / 2
    caixa(predio, vidroEscuro, -3, 3, 0.5, 2.9, z - 0.04 * lado, z + 0.06 * lado, false)
    for (const x of [-3, -1, 1, 3]) caixa(predio, aluminio, x - 0.04, x + 0.04, 0.5, 2.9, z, z + 0.1 * lado, false)
    caixa(predio, zinco, -3.6, 3.6, 2.9, 3.08, Math.min(z, z + 2.2 * lado), Math.max(z, z + 2.2 * lado))
  }
  grupo.add(predio)

  // ---------- A maquete em volta ----------
  const terreno = new THREE.Group()
  const disco = new THREE.Mesh(new THREE.CylinderGeometry(31, 31, 1.4, 96), [base, grama, base])
  disco.position.y = -0.7
  disco.receiveShadow = true
  terreno.add(disco)
  descartaveis.push(disco.geometry)
  for (const lado of [1, -1]) {
    caixa(terreno, calcada, -27, 27, 0, 0.06, lado === 1 ? 12.2 : -14.6, lado === 1 ? 14.6 : -12.2, false)
    caixa(terreno, calcada, -1.7, 1.7, 0, 0.06, lado === 1 ? 6 : -12.2, lado === 1 ? 12.2 : -6, false)
    // Cercas vivas ao lado da entrada
    for (const x of [-9, 9]) caixa(terreno, folha, x - 5.5, x + 5.5, 0, 0.7, lado * 10.4 - 0.4, lado * 10.4 + 0.4)
  }

  function arvore(x: number, z: number, porte: number) {
    const pe = new THREE.Group()
    const caule = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * porte, 0.28 * porte, 3.2 * porte, 8), tronco)
    caule.position.y = 1.6 * porte
    caule.castShadow = true
    pe.add(caule)
    descartaveis.push(caule.geometry)
    // A copa é um punhado de bolas de tamanhos diferentes, como a árvore da frente na foto
    for (let i = 0; i < 16; i++) {
      const bola = new THREE.Mesh(copa, i % 3 === 0 ? folhaClara : i % 3 === 1 ? folha : folhaEscura)
      const raio = (0.7 + sorte() * 0.8) * porte
      bola.scale.set(raio, raio * 0.8, raio)
      bola.rotation.set(sorte() * 6, sorte() * 6, sorte() * 6)
      bola.position.set((sorte() - 0.5) * 3.4 * porte, (3.2 + sorte() * 2.8) * porte, (sorte() - 0.5) * 3.4 * porte)
      bola.castShadow = true
      pe.add(bola)
    }
    pe.position.set(x, 0, z)
    terreno.add(pe)
  }
  arvore(-19, 11, 1.25)
  arvore(20, 9.5, 1)
  arvore(-22, -8, 1.1)
  arvore(18.5, -11, 1.3)
  arvore(-24, 1.5, 0.9)
  arvore(24.5, -1, 0.95)
  grupo.add(terreno)

  return { grupo, descartaveis }
}
