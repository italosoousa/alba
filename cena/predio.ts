import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { carregarModelo, juntarPorMaterial } from './modelos'

/*
 * O prédio do Alba, modelado a partir de uma foto real (Unsplash, @boombertz). A forma é feita no
 * Blender (scripts/predio.py) e chega como public/modelos/predio.glb; aqui ficam os materiais, a luz,
 * a câmera e o que responde à pessoa (hora do dia, apartamento aceso, entrada). Se o arquivo não
 * carregar, entra o prédio em formas simples de cena/predioCodigo.ts.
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
const ALTURA = TERREO + ANDARES * PE_DIREITO
const DISTANCIA = 66
/** Materiais que o modelo do Blender precisa trazer. Sem um deles o arquivo não serve, e entra o prédio em código. */
const ESPERADOS = ['reboco', 'zinco', 'vidro', 'aluminio', 'grama', 'calcada']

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

export function criarPredio(canvas: HTMLCanvasElement, menosMovimento: boolean, aoClicarNoDestaque?: () => void, aoFalhar?: () => void): Predio {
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
  // O modelo vem do Blender (scripts/predio.py) só com a forma: cada material dele é trocado, pelo nome, por um destes
  const reboco = new THREE.MeshStandardMaterial({ color: 0xf3f2ed, roughness: 0.93, bumpMap: texturaDeReboco(), bumpScale: 0.35 })
  const luzDosPostes = new THREE.MeshStandardMaterial({ color: 0xfff1d0, emissive: 0xffd58a, emissiveIntensity: 0.4, roughness: 0.6 })
  const materiais: Record<string, THREE.Material> = {
    reboco,
    rebocoSombra: new THREE.MeshStandardMaterial({ color: 0xe6e5df, roughness: 0.95 }),
    zinco: new THREE.MeshStandardMaterial({ color: 0x3d434b, roughness: 0.55, metalness: 0.6 }),
    aluminio: new THREE.MeshStandardMaterial({ color: 0xc4c7c9, roughness: 0.45, metalness: 0.7 }),
    vidro: new THREE.MeshStandardMaterial({ color: 0xd3deea, roughness: 0.08, metalness: 0.95, envMapIntensity: 3.4 }),
    vidroEscuro: new THREE.MeshStandardMaterial({ color: 0x73879c, roughness: 0.1, metalness: 0.95, envMapIntensity: 2.4 }),
    cortina: new THREE.MeshStandardMaterial({ color: 0xe9e2df, roughness: 0.6, metalness: 0.1, envMapIntensity: 0.9 }),
    madeira: new THREE.MeshStandardMaterial({ color: 0x8a6243, roughness: 0.8 }),
    madeiraEscura: new THREE.MeshStandardMaterial({ color: 0x6b4a32, roughness: 0.85 }),
    pedra: new THREE.MeshStandardMaterial({ color: 0x8d8f8c, roughness: 0.9 }),
    peitoril: new THREE.MeshStandardMaterial({ color: 0xc9c8c2, roughness: 0.7 }),
    piso: new THREE.MeshStandardMaterial({ color: 0xb9b4aa, roughness: 0.85 }),
    laje: new THREE.MeshStandardMaterial({ color: 0xb8b6af, roughness: 0.95 }),
    painelSolar: new THREE.MeshStandardMaterial({ color: 0x1b2a44, roughness: 0.25, metalness: 0.6, envMapIntensity: 1.6 }),
    vaso: new THREE.MeshStandardMaterial({ color: 0x2f3338, roughness: 0.8 }),
    folha: new THREE.MeshStandardMaterial({ color: 0x3f7a3a, roughness: 0.9 }),
    folhaClara: new THREE.MeshStandardMaterial({ color: 0x5c9a45, roughness: 0.9 }),
    folhaEscura: new THREE.MeshStandardMaterial({ color: 0x2c5c2f, roughness: 0.95 }),
    tronco: new THREE.MeshStandardMaterial({ color: 0x4f3d2e, roughness: 1 }),
    grama: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, map: texturaDeGrama() }),
    calcada: new THREE.MeshStandardMaterial({ color: 0xcfcdc6, roughness: 0.95 }),
    base: new THREE.MeshStandardMaterial({ color: 0x1c2630, roughness: 0.6 }),
    luz: luzDosPostes,
  }
  // Vidros e luzes não fazem sombra: são finos demais, ou são a própria luz
  const semSombra = new Set(['vidro', 'vidroEscuro', 'cortina', 'luz'])
  const descartaveis: { dispose(): void }[] = Object.values(materiais)

  // ---------- O prédio e o terreno ----------
  let pronto = false
  let destruido = false

  /** O reboco não traz textura do Blender: o grão é projetado pelo lado para onde cada face olha, 4 m por repetição. */
  function projetarReboco(geometria: THREE.BufferGeometry) {
    const { position, normal } = geometria.attributes
    const uv = new Float32Array(position.count * 2)
    for (let i = 0; i < position.count; i++) {
      const [nx, ny, nz] = [Math.abs(normal.getX(i)), Math.abs(normal.getY(i)), Math.abs(normal.getZ(i))]
      const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)]
      const [u, v] = ny >= nx && ny >= nz ? [x, z] : nx >= nz ? [z, y] : [x, y]
      uv[i * 2] = u / 4
      uv[i * 2 + 1] = v / 4
    }
    geometria.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  }

  /** As peças entraram na cena: prepara os materiais antes do primeiro quadro, para a maquete não engasgar ao aparecer. */
  function concluir() {
    renderizador.compile(cena, camera)
    pronto = true
  }

  /** Monta o modelo do Blender. Nada entra na cena antes de estar tudo pronto: se algo falhar no meio, não sobra meia maquete. */
  function montar(modelo: THREE.Group) {
    if (destruido) return
    const geometrias = juntarPorMaterial(modelo)
    for (const nome of ESPERADOS) if (!geometrias.has(nome)) throw new Error(`predio.glb veio sem "${nome}"`)
    const malhas: THREE.Mesh[] = []
    for (const [nome, geometria] of geometrias) {
      if (nome === 'reboco') projetarReboco(geometria)
      const malha = new THREE.Mesh(geometria, materiais[nome] ?? materiais.rebocoSombra)
      malha.castShadow = !semSombra.has(nome)
      malha.receiveShadow = true
      malhas.push(malha)
    }
    cena.add(...malhas)
    descartaveis.push(...geometrias.values())
    concluir()
  }

  /** Sem o modelo do Blender, entra o prédio em formas simples, com as mesmas medidas. O código dele só é baixado aqui. */
  async function montarReserva() {
    const { montarPredioEmCodigo } = await import('./predioCodigo')
    if (destruido) return
    const reserva = montarPredioEmCodigo(materiais)
    // As caixas trazem a textura esticada de ponta a ponta: o grão do reboco é repetido para não ficar borrado
    reboco.bumpMap?.repeat.set(6, 6)
    cena.add(reserva.grupo)
    descartaveis.push(...reserva.descartaveis)
    concluir()
  }

  // O arquivo só é pedido quando a maquete está para entrar na tela
  const observadorDeChegada = new IntersectionObserver(
    (entradas) => {
      if (!entradas.some((entrada) => entrada.isIntersecting)) return
      observadorDeChegada.disconnect()
      carregarModelo('predio')
        .then(montar)
        .catch(montarReserva)
        // Só se a reserva também falhar a maquete dá lugar ao aviso
        .catch(() => {
          if (!destruido) aoFalhar?.()
        })
    },
    { rootMargin: '100% 0px' },
  )
  observadorDeChegada.observe(canvas)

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
    // Enquanto o modelo não chega não há o que mostrar: a tela continua transparente
    if (pronto) {
      renderizador.render(cena, camera)
      if (!canvas.dataset.pronta) canvas.dataset.pronta = 'sim'
    }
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
    // Postes, arandelas e a marquise acendem com o sol baixo
    luzDosPostes.emissiveIntensity = THREE.MathUtils.lerp(2.4, 0.25, Math.min(1, altura * 1.6))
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
    destruido = true
    cancelAnimationFrame(quadro)
    observadorDeChegada.disconnect()
    observadorDeTamanho.disconnect()
    observadorDeTela.disconnect()
    canvas.removeEventListener('pointerdown', aoApertar)
    canvas.removeEventListener('pointerup', aoLevantar)
    canvas.removeEventListener('pointermove', aoPassar)
    controles.removeEventListener('start', aoComecar)
    controles.removeEventListener('end', aoSoltar)
    controles.dispose()
    reboco.bumpMap?.dispose()
    ;(materiais.grama as THREE.MeshStandardMaterial).map?.dispose()
    for (const item of descartaveis) item.dispose()
    materialDoVolume.dispose()
    materialDoContorno.dispose()
    cena.environment?.dispose()
    renderizador.dispose()
  }

  return { definirHora, destacar, aproximar, afastar, destruir }
}
