import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

/*
 * O prédio do Alba, modelado a partir de uma foto real (Unsplash, @boombertz).
 *
 * O que a foto mostra e o modelo repete: reboco branco liso; um plano recuado com uma janela de
 * duas folhas por andar; um corpo avançado com a janela larga de três folhas; a sacada em balanço
 * com mureta branca cega, corrimão fino por cima e a porta de vidro no fundo do recuo; o pilar
 * estreito na ponta; e a capa escura de zinco na cobertura, mais alta sobre o corpo avançado.
 *
 * O que a foto não mostra e foi inventado: o térreo, os fundos, as laterais e o tamanho total.
 * O módulo visto na foto foi espelhado para formar as quatro pontas do bloco.
 */

export interface Destaque {
  andar: number
  face: 'frente' | 'fundos'
  lado: 'esquerda' | 'direita'
}

export interface Predio {
  /** Hora do dia, de 6 a 18: move o sol da frente (nascente) para os fundos (poente). */
  definirHora(hora: number): void
  /** Acende o volume de um apartamento e gira a maquete para a face dele. */
  destacar(destaque: Destaque | null): void
  /** Leva a câmera até a fachada do apartamento em destaque. A promessa se cumpre quando ela chega. */
  aproximar(): Promise<void>
  /** Devolve a câmera à vista do prédio inteiro. */
  afastar(): void
  destruir(): void
}

const ANDARES = 6
const TERREO = 3.4
const PE_DIREITO = 3
const LARGURA = 24
const FUNDO = 12
const ALTURA = TERREO + ANDARES * PE_DIREITO
const AVANCO = 1.2
const DISTANCIA = 66

/** Números repetíveis: a mesma semente dá sempre as mesmas cortinas e os mesmos vasos. */
function sorteio(semente: number) {
  let estado = semente
  return () => {
    estado = (estado * 1664525 + 1013904223) % 4294967296
    return estado / 4294967296
  }
}

function texturaDeReboco(): THREE.CanvasTexture {
  const tela = document.createElement('canvas')
  tela.width = tela.height = 256
  const ctx = tela.getContext('2d')!
  const sorte = sorteio(7)
  const imagem = ctx.createImageData(256, 256)
  for (let i = 0; i < imagem.data.length; i += 4) {
    const tom = 118 + sorte() * 20
    imagem.data[i] = imagem.data[i + 1] = imagem.data[i + 2] = tom
    imagem.data[i + 3] = 255
  }
  ctx.putImageData(imagem, 0, 0)
  const textura = new THREE.CanvasTexture(tela)
  textura.wrapS = textura.wrapT = THREE.RepeatWrapping
  textura.repeat.set(6, 6)
  return textura
}

/** Gramado com manchas mais claras e mais escuras, para o chão não parecer uma chapa pintada. */
function texturaDeGrama(): THREE.CanvasTexture {
  const tela = document.createElement('canvas')
  tela.width = tela.height = 512
  const ctx = tela.getContext('2d')!
  ctx.fillStyle = '#6a9453'
  ctx.fillRect(0, 0, 512, 512)
  const sorte = sorteio(11)
  for (let i = 0; i < 2600; i++) {
    const claro = sorte() < 0.5
    ctx.fillStyle = claro ? 'rgba(150,190,110,0.16)' : 'rgba(40,80,40,0.16)'
    ctx.beginPath()
    ctx.ellipse(sorte() * 512, sorte() * 512, 2 + sorte() * 16, 2 + sorte() * 9, sorte() * 3, 0, Math.PI * 2)
    ctx.fill()
  }
  const textura = new THREE.CanvasTexture(tela)
  textura.colorSpace = THREE.SRGBColorSpace
  return textura
}

/** Céu simples em volta da maquete, só para os vidros terem o que refletir. */
function ambienteDeCeu(renderizador: THREE.WebGLRenderer): THREE.Texture {
  const tela = document.createElement('canvas')
  tela.width = 512
  tela.height = 256
  const ctx = tela.getContext('2d')!
  const degrade = ctx.createLinearGradient(0, 0, 0, 256)
  degrade.addColorStop(0, '#5f93c8')
  degrade.addColorStop(0.42, '#bcd8ee')
  degrade.addColorStop(0.5, '#eef3f4')
  degrade.addColorStop(0.52, '#7d8b78')
  degrade.addColorStop(1, '#4c5a48')
  ctx.fillStyle = degrade
  ctx.fillRect(0, 0, 512, 256)
  // Nuvens largas, para o reflexo não ficar chapado
  ctx.fillStyle = 'rgba(255,255,255,0.75)'
  const sorte = sorteio(21)
  for (let i = 0; i < 14; i++) {
    ctx.beginPath()
    ctx.ellipse(sorte() * 512, 30 + sorte() * 80, 20 + sorte() * 40, 5 + sorte() * 9, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  const equiretangular = new THREE.CanvasTexture(tela)
  equiretangular.mapping = THREE.EquirectangularReflectionMapping
  equiretangular.colorSpace = THREE.SRGBColorSpace
  const pmrem = new THREE.PMREMGenerator(renderizador)
  const ambiente = pmrem.fromEquirectangular(equiretangular).texture
  equiretangular.dispose()
  pmrem.dispose()
  return ambiente
}

export function criarPredio(canvas: HTMLCanvasElement, menosMovimento: boolean, aoClicarNoDestaque?: () => void): Predio {
  const renderizador = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderizador.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderizador.toneMapping = THREE.ACESFilmicToneMapping
  renderizador.toneMappingExposure = 1.08
  renderizador.shadowMap.enabled = true
  renderizador.shadowMap.type = THREE.PCFShadowMap

  const cena = new THREE.Scene()
  cena.environment = ambienteDeCeu(renderizador)
  cena.environmentIntensity = 0.55

  const camera = new THREE.PerspectiveCamera(28, 1, 1, 400)
  const alvo = new THREE.Vector3(0, ALTURA * 0.5, 0)

  const controles = new OrbitControls(camera, canvas)
  controles.target.copy(alvo)
  controles.enablePan = false
  controles.enableZoom = false
  controles.enableDamping = true
  controles.dampingFactor = 0.08
  controles.minPolarAngle = 0.95
  controles.maxPolarAngle = 1.52
  canvas.style.touchAction = 'pan-y'

  // ---------- Materiais ----------
  const reboco = new THREE.MeshStandardMaterial({ color: 0xf3f2ed, roughness: 0.93, bumpMap: texturaDeReboco(), bumpScale: 0.35 })
  const rebocoSombra = new THREE.MeshStandardMaterial({ color: 0xe6e5df, roughness: 0.95 })
  const zinco = new THREE.MeshStandardMaterial({ color: 0x3d434b, roughness: 0.55, metalness: 0.6 })
  const aluminio = new THREE.MeshStandardMaterial({ color: 0xc4c7c9, roughness: 0.45, metalness: 0.7 })
  const vidro = new THREE.MeshStandardMaterial({ color: 0xd3deea, roughness: 0.08, metalness: 0.95, envMapIntensity: 3.4 })
  const vidroEscuro = new THREE.MeshStandardMaterial({ color: 0x73879c, roughness: 0.1, metalness: 0.95, envMapIntensity: 2.4 })
  const cortina = new THREE.MeshStandardMaterial({ color: 0xe9e2df, roughness: 0.6, metalness: 0.1, envMapIntensity: 0.9 })
  const madeira = new THREE.MeshStandardMaterial({ color: 0x8a6243, roughness: 0.8 })
  const pedra = new THREE.MeshStandardMaterial({ color: 0x8d8f8c, roughness: 0.9 })
  const vaso = new THREE.MeshStandardMaterial({ color: 0x2f3338, roughness: 0.8 })
  const folha = new THREE.MeshStandardMaterial({ color: 0x3f7a3a, roughness: 0.9 })
  const folhaClara = new THREE.MeshStandardMaterial({ color: 0x5c9a45, roughness: 0.9 })
  const folhaEscura = new THREE.MeshStandardMaterial({ color: 0x2c5c2f, roughness: 0.95 })
  const tronco = new THREE.MeshStandardMaterial({ color: 0x4f3d2e, roughness: 1 })
  const grama = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, map: texturaDeGrama() })
  const calcada = new THREE.MeshStandardMaterial({ color: 0xcfcdc6, roughness: 0.95 })
  const baseDaMaquete = new THREE.MeshStandardMaterial({ color: 0x1c2630, roughness: 0.6 })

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
  cena.add(predio)

  // ---------- A maquete em volta ----------
  const terreno = new THREE.Group()
  const disco = new THREE.Mesh(new THREE.CylinderGeometry(31, 31, 1.4, 96), [baseDaMaquete, grama, baseDaMaquete])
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
    const grupo = new THREE.Group()
    const caule = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * porte, 0.28 * porte, 3.2 * porte, 8), tronco)
    caule.position.y = 1.6 * porte
    caule.castShadow = true
    grupo.add(caule)
    descartaveis.push(caule.geometry)
    // A copa é um punhado de bolas de tamanhos diferentes, como a árvore da frente na foto
    for (let i = 0; i < 16; i++) {
      const bola = new THREE.Mesh(copa, i % 3 === 0 ? folhaClara : i % 3 === 1 ? folha : folhaEscura)
      const raio = (0.7 + sorte() * 0.8) * porte
      bola.scale.set(raio, raio * 0.8, raio)
      bola.rotation.set(sorte() * 6, sorte() * 6, sorte() * 6)
      bola.position.set((sorte() - 0.5) * 3.4 * porte, (3.2 + sorte() * 2.8) * porte, (sorte() - 0.5) * 3.4 * porte)
      bola.castShadow = true
      grupo.add(bola)
    }
    grupo.position.set(x, 0, z)
    terreno.add(grupo)
  }
  arvore(-19, 11, 1.25)
  arvore(20, 9.5, 1)
  arvore(-22, -8, 1.1)
  arvore(18.5, -11, 1.3)
  arvore(-24, 1.5, 0.9)
  arvore(24.5, -1, 0.95)
  cena.add(terreno)

  // ---------- Luz ----------
  const ceu = new THREE.HemisphereLight(0xdcebf7, 0x6f7f62, 0.9)
  cena.add(ceu)
  const sol = new THREE.DirectionalLight(0xfff3df, 3)
  sol.castShadow = true
  sol.shadow.mapSize.set(2048, 2048)
  sol.shadow.camera.left = sol.shadow.camera.bottom = -36
  sol.shadow.camera.right = sol.shadow.camera.top = 36
  sol.shadow.camera.far = 160
  sol.shadow.bias = -0.0004
  sol.shadow.normalBias = 0.04
  sol.target.position.copy(alvo)
  cena.add(sol, sol.target)

  // ---------- Destaque do apartamento escolhido ----------
  const corDoDestaque = 0xf2a93b
  const volume = new THREE.BoxGeometry(12.3, PE_DIREITO - 0.08, 8.3)
  const contornoDoVolume = new THREE.EdgesGeometry(volume)
  descartaveis.push(volume, contornoDoVolume)
  const materialDoVolume = new THREE.MeshBasicMaterial({ color: corDoDestaque, transparent: true, opacity: 0, depthWrite: false })
  const materialDoContorno = new THREE.LineBasicMaterial({ color: corDoDestaque, transparent: true, opacity: 0 })
  const marca = new THREE.Group()
  const malhaDoVolume = new THREE.Mesh(volume, materialDoVolume)
  marca.add(malhaDoVolume, new THREE.LineSegments(contornoDoVolume, materialDoContorno))
  marca.visible = false
  cena.add(marca)
  let opacidadeAlvo = 0

  // ---------- Câmera ----------
  let giroAlvo: number | null = null
  let arrastando = false
  const esferica = new THREE.Spherical(DISTANCIA, 1.43, 0.62)

  function posicionarCamera() {
    camera.position.setFromSpherical(esferica).add(alvo)
    camera.lookAt(alvo)
  }

  function ajustar() {
    const largura = canvas.clientWidth
    const altura = canvas.clientHeight
    if (!largura || !altura) return
    renderizador.setSize(largura, altura, false)
    camera.aspect = largura / altura
    // Em tela estreita a câmera recua, para o bloco inteiro caber na largura
    esferica.radius = DISTANCIA / Math.min(1, camera.aspect * 0.8)
    camera.updateProjectionMatrix()
    esferica.theta = controles.getAzimuthalAngle()
    esferica.phi = controles.getPolarAngle()
    posicionarCamera()
  }
  posicionarCamera()
  controles.update()

  const aoComecar = () => {
    arrastando = true
    giroAlvo = null
  }
  const aoSoltar = () => {
    arrastando = false
  }
  controles.addEventListener('start', aoComecar)
  controles.addEventListener('end', aoSoltar)

  // ---------- Clique no apartamento aceso ----------
  const raio = new THREE.Raycaster()
  const ponteiro = new THREE.Vector2()
  let toque: { x: number; y: number } | null = null
  const sobreODestaque = (evento: PointerEvent) => {
    if (!marca.visible || zoomAlvo) return false
    const quadroDaTela = canvas.getBoundingClientRect()
    ponteiro.set(((evento.clientX - quadroDaTela.left) / quadroDaTela.width) * 2 - 1, -((evento.clientY - quadroDaTela.top) / quadroDaTela.height) * 2 + 1)
    raio.setFromCamera(ponteiro, camera)
    return raio.intersectObject(malhaDoVolume).length > 0
  }
  const aoApertar = (evento: PointerEvent) => {
    toque = { x: evento.clientX, y: evento.clientY }
  }
  const aoLevantar = (evento: PointerEvent) => {
    // Só conta como clique se o dedo quase não andou; senão foi um giro
    const parado = toque && Math.hypot(evento.clientX - toque.x, evento.clientY - toque.y) < 6
    toque = null
    if (parado && sobreODestaque(evento)) aoClicarNoDestaque?.()
  }
  const aoPassar = (evento: PointerEvent) => {
    if (evento.pointerType === 'mouse' && !toque) canvas.style.cursor = sobreODestaque(evento) ? 'pointer' : ''
  }
  canvas.addEventListener('pointerdown', aoApertar)
  canvas.addEventListener('pointerup', aoLevantar)
  canvas.addEventListener('pointermove', aoPassar)

  // ---------- Aproximação ----------
  let zoom = 0
  let zoomAlvo = 0
  let zoomDe = 0
  let zoomInicio = 0
  let giroDe = 0
  let giroPara = 0
  let giroDoDestaque = 0
  /** Giro da vista do prédio que mostra a face do destaque; fica guardado se a troca acontece com a câmera perto. */
  let giroDaVista: number | null = null
  let aoChegar: (() => void) | null = null
  const centro = new THREE.Vector3()
  /** Fachada para onde a câmera foi: não muda se o destaque trocar no meio do caminho. */
  const fachada = new THREE.Vector3()
  const perto = new THREE.Spherical()

  function irPara(destino: number) {
    zoomDe = zoom
    zoomAlvo = destino
    zoomInicio = performance.now()
    controles.enabled = false
    canvas.style.cursor = ''
  }

  function aproximar(): Promise<void> {
    giroAlvo = null
    // Uma entrada que emenda na volta continua no mesmo caminho, sem salto: as fachadas são iguais
    if (zoom === 0) {
      giroDe = controles.getAzimuthalAngle()
      esferica.phi = controles.getPolarAngle()
      fachada.copy(marca.position)
      giroPara = giroDe + Math.atan2(Math.sin(giroDoDestaque - giroDe), Math.cos(giroDoDestaque - giroDe))
    }
    return new Promise((cumprir) => {
      aoChegar = cumprir
      irPara(1)
    })
  }

  function afastar() {
    aoChegar = null
    if (zoom || zoomAlvo) irPara(0)
  }

  const observadorDeTamanho = new ResizeObserver(ajustar)
  observadorDeTamanho.observe(canvas)
  ajustar()

  // ---------- Quadros ----------
  let naTela = true
  let quadro = 0
  const observadorDeTela = new IntersectionObserver((entradas) => {
    // Numa rolagem rápida chegam vários avisos de uma vez: vale o último, que é o estado de agora
    naTela = entradas[entradas.length - 1].isIntersecting
    if (naTela && !quadro) quadro = requestAnimationFrame(desenhar)
  })
  observadorDeTela.observe(canvas)

  function desenhar() {
    quadro = 0
    if (!naTela) return
    if (zoom !== zoomAlvo) {
      // Na ida a câmera só acelera, sem frear na fachada: quem freia é a vista de dentro, que assume o movimento.
      // Na volta ela sai e pousa devagar.
      const indo = zoomAlvo === 1
      const passo = menosMovimento ? 1 : Math.min(1, (performance.now() - zoomInicio) / (indo ? 1000 : 1100))
      const suave = indo ? passo ** 2 : passo < 0.5 ? 4 * passo ** 3 : 1 - (-2 * passo + 2) ** 3 / 2
      zoom = zoomDe + (zoomAlvo - zoomDe) * suave
      if (passo >= 1) {
        zoom = zoomAlvo
        aoChegar?.()
        aoChegar = null
        if (zoom === 0) {
          // De volta à vista do prédio: a câmera pousa no ponto de partida, o arraste volta a valer
          // e, se o apartamento mudou lá dentro, a maquete gira para a face do novo
          esferica.theta = giroDe
          posicionarCamera()
          controles.enabled = true
          giroAlvo = giroDaVista
          giroDaVista = null
        }
      }
    }
    if (zoom > 0 || zoomAlvo > 0) {
      // A câmera desce da vista do prédio até ficar de frente para a fachada do apartamento
      centro.copy(alvo).lerp(fachada, zoom)
      perto.set(
        THREE.MathUtils.lerp(esferica.radius, 8, zoom),
        THREE.MathUtils.lerp(esferica.phi, 1.52, zoom),
        THREE.MathUtils.lerp(giroDe, giroPara, zoom),
      )
      camera.position.setFromSpherical(perto).add(centro)
      camera.lookAt(centro)
    } else if (giroAlvo !== null && !arrastando) {
      const atual = controles.getAzimuthalAngle()
      // Vai pelo caminho mais curto em volta do prédio
      const falta = Math.atan2(Math.sin(giroAlvo - atual), Math.cos(giroAlvo - atual))
      if (Math.abs(falta) < 0.004 || menosMovimento) {
        esferica.theta = giroAlvo
        giroAlvo = null
      } else {
        esferica.theta = atual + falta * 0.07
      }
      esferica.phi = controles.getPolarAngle()
      posicionarCamera()
    }
    if (zoom === 0 && zoomAlvo === 0) controles.update()
    // Com a câmera parada na fachada, a vista de dentro cobre a maquete: não há o que redesenhar
    if (zoom === 1 && zoomAlvo === 1 && canvas.dataset.pronta) {
      quadro = requestAnimationFrame(desenhar)
      return
    }
    // O volume pulsa de leve, para chamar o clique
    const pulso = menosMovimento ? 0.3 : 0.3 + 0.13 * Math.sin(performance.now() / 380)
    materialDoVolume.opacity += (opacidadeAlvo * pulso - materialDoVolume.opacity) * 0.15
    materialDoContorno.opacity += (opacidadeAlvo - materialDoContorno.opacity) * 0.15
    marca.visible = materialDoContorno.opacity > 0.01
    renderizador.render(cena, camera)
    if (!canvas.dataset.pronta) canvas.dataset.pronta = 'sim'
    quadro = requestAnimationFrame(desenhar)
  }
  quadro = requestAnimationFrame(desenhar)

  const corDoMeioDia = new THREE.Color(0xfff6e6)
  const corDaBeira = new THREE.Color(0xffb574)

  function definirHora(hora: number) {
    const fracao = THREE.MathUtils.clamp((hora - 6) / 12, 0, 1)
    const angulo = Math.PI * (0.07 + 0.86 * fracao)
    const altura = Math.sin(angulo)
    // O sol nasce na frente do prédio (+Z) e se põe nos fundos
    sol.position.set(alvo.x + 22, alvo.y + 6 + altura * 70, alvo.z + Math.cos(angulo) * 80)
    sol.color.copy(corDaBeira).lerp(corDoMeioDia, Math.min(1, altura * 1.4))
    sol.intensity = 1.6 + altura * 1.9
    ceu.intensity = 0.55 + altura * 0.45
  }
  definirHora(9)

  function destacar(destaque: Destaque | null) {
    if (!destaque) {
      opacidadeAlvo = 0
      return
    }
    const naFrente = destaque.face === 'frente'
    // Esquerda e direita valem para quem olha a face de fora
    const paraADireita = destaque.lado === 'direita'
    const x = (naFrente ? paraADireita : !paraADireita) ? 6 : -6
    marca.position.set(x, TERREO + (destaque.andar - 1) * PE_DIREITO + PE_DIREITO / 2 - 0.1, naFrente ? 3.95 : -3.95)
    opacidadeAlvo = 1
    giroDoDestaque = (naFrente ? 0 : Math.PI) + (paraADireita ? 0.3 : -0.3)
    const vista = (naFrente ? 0 : Math.PI) + (paraADireita ? 0.5 : -0.5)
    if (zoom || zoomAlvo) giroDaVista = vista
    else giroAlvo = vista
  }

  function destruir() {
    cancelAnimationFrame(quadro)
    observadorDeTamanho.disconnect()
    observadorDeTela.disconnect()
    canvas.removeEventListener('pointerdown', aoApertar)
    canvas.removeEventListener('pointerup', aoLevantar)
    canvas.removeEventListener('pointermove', aoPassar)
    controles.removeEventListener('start', aoComecar)
    controles.removeEventListener('end', aoSoltar)
    controles.dispose()
    for (const item of descartaveis) item.dispose()
    cena.traverse((objeto) => {
      const material = (objeto as THREE.Mesh).material
      for (const m of Array.isArray(material) ? material : material ? [material] : []) {
        const comTextura = m as THREE.MeshStandardMaterial
        comTextura.bumpMap?.dispose()
        comTextura.map?.dispose()
        m.dispose()
      }
    })
    cena.environment?.dispose()
    renderizador.dispose()
  }

  return { definirHora, destacar, aproximar, afastar, destruir }
}
