/**
 * O apartamento por dentro: uma maquete aberta, cortada a 1,25 m do piso, como nas
 * plantas humanizadas de lançamento. Paredes, vãos e pisos saem das medidas da planta
 * (lib/empreendimento.ts); os móveis são colocados cômodo a cômodo, pelo uso de cada um.
 *
 * O que muda de tamanho com a planta (paredes, pisos, bancadas, armários, tapetes) é montado aqui.
 * Os móveis de forma própria (sofá, camas, cadeiras, plantas, louças) são modelados no Blender
 * (scripts/moveis.py) e chegam em public/modelos/moveis.glb: cada um é procurado pelo nome.
 * Se o arquivo não carregar, entram os móveis em formas simples de cena/moveisCodigo.ts.
 */
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { Comodo, Face, Parede, Tipo } from '@/lib/empreendimento'
import { carregarModelo } from './modelos'

export interface Apartamento {
  /** Posiciona o sol para a hora do dia; `face` diz de que lado do prédio o apartamento está. */
  definirHora(hora: number, face: Face): void
  /** Mostra a mobília até o nível dado, de 0 (como é entregue) a 1 (mobiliado e decorado). */
  definirMobilia(nivel: number): void
  destruir(): void
}

/** Altura do corte: as paredes e os móveis altos param aqui. */
const CORTE = 1.25

function texturaDeTacos(clara: string, escura: string, tabua: number): THREE.CanvasTexture {
  const tela = document.createElement('canvas')
  tela.width = tela.height = 512
  const ctx = tela.getContext('2d')!
  const fileiras = Math.round(512 / tabua)
  let semente = 7
  const sorte = () => (semente = (semente * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < fileiras; i++) {
    let x = -sorte() * 300
    while (x < 512) {
      const comprimento = 180 + sorte() * 220
      const tom = sorte()
      ctx.fillStyle = tom > 0.5 ? clara : escura
      ctx.globalAlpha = 0.75 + sorte() * 0.25
      ctx.fillRect(x, i * tabua, comprimento, tabua)
      ctx.globalAlpha = 0.22
      ctx.fillStyle = '#3b2a1c'
      ctx.fillRect(x, i * tabua, 1.5, tabua)
      ctx.fillRect(x, i * tabua, comprimento, 1.2)
      x += comprimento
    }
  }
  ctx.globalAlpha = 1
  const textura = new THREE.CanvasTexture(tela)
  textura.wrapS = textura.wrapT = THREE.RepeatWrapping
  textura.colorSpace = THREE.SRGBColorSpace
  textura.anisotropy = 8
  return textura
}

function texturaDePorcelanato(): THREE.CanvasTexture {
  const tela = document.createElement('canvas')
  tela.width = tela.height = 256
  const ctx = tela.getContext('2d')!
  ctx.fillStyle = '#c6cacb'
  ctx.fillRect(0, 0, 256, 256)
  ctx.strokeStyle = '#a3a8aa'
  ctx.lineWidth = 3
  ctx.strokeRect(0, 0, 256, 256)
  const textura = new THREE.CanvasTexture(tela)
  textura.wrapS = textura.wrapT = THREE.RepeatWrapping
  textura.colorSpace = THREE.SRGBColorSpace
  textura.anisotropy = 8
  return textura
}

function texturaDeTapete(): THREE.CanvasTexture {
  const tela = document.createElement('canvas')
  tela.width = tela.height = 256
  const ctx = tela.getContext('2d')!
  ctx.fillStyle = '#e4dac8'
  ctx.fillRect(0, 0, 256, 256)
  ctx.fillStyle = '#d3c6ae'
  for (let y = 0; y < 256; y += 16) ctx.fillRect(0, y, 256, 5)
  ctx.strokeStyle = '#b9a98c'
  ctx.lineWidth = 10
  ctx.strokeRect(9, 9, 238, 238)
  const textura = new THREE.CanvasTexture(tela)
  textura.colorSpace = THREE.SRGBColorSpace
  return textura
}

export interface OpcoesDoApartamento {
  menosMovimento: boolean
  /** Quanto esperar, em ms, antes de a câmera começar a entrar: o tempo em que a vista do prédio ainda cobre esta. */
  espera: number
  /** Quanto da mobília aparece logo de início, de 0 a 1. */
  mobilia: number
  /** Chamado se nem o arquivo dos móveis nem os móveis de reserva puderem ser montados. */
  aoFalhar?(): void
}

export function criarApartamento(canvas: HTMLCanvasElement, tipo: Tipo, { menosMovimento, espera, mobilia: mobiliaInicial, aoFalhar }: OpcoesDoApartamento): Apartamento {
  const renderizador = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderizador.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderizador.outputColorSpace = THREE.SRGBColorSpace
  renderizador.toneMapping = THREE.ACESFilmicToneMapping
  renderizador.toneMappingExposure = 0.9
  renderizador.shadowMap.enabled = true
  renderizador.shadowMap.type = THREE.PCFShadowMap

  const cena = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderizador)
  const sala = new RoomEnvironment()
  cena.environment = pmrem.fromScene(sala, 0.04).texture
  cena.environmentIntensity = 0.35
  sala.dispose()
  pmrem.dispose()

  // Tudo é desenhado nas medidas da planta: x para a direita, y da planta vira z
  const apto = new THREE.Group()
  apto.position.set(-tipo.largura / 2, 0, -tipo.altura / 2)
  cena.add(apto)

  // ---------- Materiais ----------
  const m = (cor: number, aspereza = 0.8, metal = 0) => new THREE.MeshStandardMaterial({ color: cor, roughness: aspereza, metalness: metal })
  const parede = m(0xeceae4, 0.9)
  const topoDoCorte = m(0x2a323b, 0.7)
  const madeira = m(0xb48a62, 0.6)
  const madeiraEscura = m(0x7a5a41, 0.6)
  const branco = m(0xfbfaf7, 0.5)
  const louca = m(0xffffff, 0.2)
  const pedra = m(0xe9e6df, 0.35)
  const grafite = m(0x2a323b, 0.5)
  const aco = m(0xbfc4c9, 0.3, 0.8)
  const tecidoSofa = m(0x71866f, 0.95)
  const tecidoClaro = m(0xece6da, 0.95)
  const tecidoAmbar = m(0xe2a544, 0.95)
  const cortina = m(0xf0ebe0, 1)
  const tela = m(0x11161c, 0.15, 0.4)
  const espelho = m(0xdde6ea, 0.04, 1)
  const folha = m(0x3f7a45, 0.9)
  const vaso = m(0xd8d2c5, 0.8)
  const luz = new THREE.MeshStandardMaterial({ color: 0xfff1d0, emissive: 0xffd58a, emissiveIntensity: 0.9, roughness: 0.6 })
  const colchas = [m(0x7e93a6, 0.95), m(0xc78f6a, 0.95), m(0x71866f, 0.95)]
  const vidro = new THREE.MeshStandardMaterial({ color: 0xcfe2f2, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.32 })
  /** Os materiais do arquivo dos móveis, pelo nome que têm lá. `colcha` muda a cada quarto. */
  const materiais: Record<string, THREE.Material> = {
    madeira, madeiraEscura, branco, louca, grafite, aco, tecidoSofa, tecidoClaro, tecidoAmbar, cortina, tela, folha, vaso, luz,
    folhaClara: m(0x5e9a52, 0.9),
    terra: m(0x4a3a2c, 1),
    azul: colchas[0],
    terracota: colchas[1],
    colcha: colchas[0],
    estofado: tecidoClaro,
  }

  const tacos = texturaDeTacos('#c9a57c', '#b98f66', 46)
  const deque = texturaDeTacos('#8d6a4b', '#7c5b3f', 64)
  const porcelanato = texturaDePorcelanato()
  const listras = texturaDeTapete()
  const tapeteListrado = new THREE.MeshStandardMaterial({ map: listras, roughness: 1 })
  const pisos = {
    madeira: new THREE.MeshStandardMaterial({ map: tacos, roughness: 0.55 }),
    deque: new THREE.MeshStandardMaterial({ map: deque, roughness: 0.8 }),
    frio: new THREE.MeshStandardMaterial({ map: porcelanato, roughness: 0.3 }),
  }

  // ---------- Peças ----------
  /**
   * Cada peça de mobília guarda a partir de que nível ela aparece (0 a 1). O que tem
   * nível 0 vem com o apartamento: paredes, bancadas, louças.
   */
  const QUANDO = { cama: 0.08, sofa: 0.16, jantar: 0.26, armario: 0.36, estar: 0.46, apoio: 0.56, eletro: 0.64, tapete: 0.72, varanda: 0.8, cortina: 0.86, planta: 0.93, enfeite: 1 }
  let nivelDaVez = 0
  const mobilia: THREE.Object3D[] = []
  function registrar<T extends THREE.Object3D>(objeto: T): T {
    apto.add(objeto)
    if (nivelDaVez) {
      objeto.userData.nivel = nivelDaVez
      objeto.userData.mostra = 1
      objeto.userData.escala = objeto.scale.x
      mobilia.push(objeto)
    }
    return objeto
  }
  function mobiliar(nivel: number, montar: () => void) {
    nivelDaVez = nivel
    montar()
    nivelDaVez = 0
  }

  /** Caixa nas medidas da planta. Com raio, os cantos ficam macios (estofados, tampos). */
  function bloco(material: THREE.Material, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, raio = 0) {
    const [l, h, p] = [Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0)]
    const geometria = raio ? new RoundedBoxGeometry(l, h, p, 3, Math.min(raio, l / 2, h / 2, p / 2)) : new THREE.BoxGeometry(l, h, p)
    const malha = new THREE.Mesh(geometria, material)
    malha.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
    malha.castShadow = true
    malha.receiveShadow = true
    return registrar(malha)
  }

  /** Caixa encostada numa parede do cômodo: u corre ao longo da parede, v é a distância até ela. */
  function naParede(c: Comodo, lado: Parede, material: THREE.Material, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, raio = 0) {
    if (lado === 'cima') return bloco(material, c.x + u0, c.x + u1, c.y + v0, c.y + v1, y0, y1, raio)
    if (lado === 'baixo') return bloco(material, c.x + u0, c.x + u1, c.y + c.a - v1, c.y + c.a - v0, y0, y1, raio)
    if (lado === 'esquerda') return bloco(material, c.x + v0, c.x + v1, c.y + u0, c.y + u1, y0, y1, raio)
    return bloco(material, c.x + c.l - v1, c.x + c.l - v0, c.y + u0, c.y + u1, y0, y1, raio)
  }

  function cilindro(material: THREE.Material, x: number, z: number, raio: number, y0: number, y1: number, raioDeCima = raio) {
    const malha = new THREE.Mesh(new THREE.CylinderGeometry(raioDeCima, raio, y1 - y0, 28), material)
    malha.position.set(x, (y0 + y1) / 2, z)
    malha.castShadow = true
    malha.receiveShadow = true
    return registrar(malha)
  }

  /** Onde fica, e para onde olha, um móvel encostado numa parede do cômodo: u ao longo da parede, v a distância até ela. */
  function junto(c: Comodo, lado: Parede, u: number, v = 0): [number, number, number] {
    if (lado === 'cima') return [c.x + u, c.y + v, 0]
    if (lado === 'baixo') return [c.x + u, c.y + c.a - v, Math.PI]
    if (lado === 'esquerda') return [c.x + v, c.y + u, Math.PI / 2]
    return [c.x + c.l - v, c.y + u, -Math.PI / 2]
  }

  /**
   * Os móveis do Blender entram quando o arquivo chega. Até lá, cada pedido fica anotado,
   * com o nível de mobília em que foi feito.
   */
  const pedidos: { nome: string; colocar(moveis: THREE.Object3D): void }[] = []
  /** Móvel do arquivo, pelo nome: x e z são o ponto da planta onde ele pousa; o giro diz para onde olha (0 é para baixo na planta). */
  function movel(nome: string, x: number, z: number, giro = 0, { y = 0, escala = 1, trocas }: { y?: number; escala?: number; trocas?: Record<string, THREE.Material> } = {}) {
    const nivel = nivelDaVez
    pedidos.push({ nome, colocar })
    function colocar(moveis: THREE.Object3D) {
      const molde = moveis.getObjectByName(nome)
      if (!molde) return
      const copia = molde.clone()
      copia.traverse((objeto) => {
        const malha = objeto as THREE.Mesh
        if (!malha.isMesh) return
        const material = (malha.material as THREE.Material).name
        malha.material = trocas?.[material] ?? materiais[material] ?? malha.material
        malha.castShadow = material !== 'luz'
        malha.receiveShadow = true
      })
      copia.position.set(x, y, z)
      copia.rotation.y = giro
      copia.scale.setScalar(escala)
      mobiliar(nivel, () => registrar(copia))
    }
  }

  // ---------- Pisos ----------
  bloco(topoDoCorte, -0.2, tipo.largura + 0.2, -0.2, tipo.altura + 0.2, -0.3, -0.02).castShadow = false
  for (const c of tipo.comodos) {
    const material = c.uso === 'varanda' ? pisos.deque : ['sala', 'quarto', 'hall'].includes(c.uso) ? pisos.madeira : pisos.frio
    const geometria = new THREE.PlaneGeometry(c.l, c.a)
    // A textura segue as medidas reais, para as tábuas terem o mesmo tamanho em todo cômodo
    const uv = geometria.attributes.uv
    const escala = material === pisos.frio ? 0.6 : 2.4
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (c.x + uv.getX(i) * c.l) / escala, (c.y + (1 - uv.getY(i)) * c.a) / escala)
    const chao = new THREE.Mesh(geometria, material)
    chao.rotation.x = -Math.PI / 2
    chao.position.set(c.x + c.l / 2, 0, c.y + c.a / 2)
    chao.receiveShadow = true
    apto.add(chao)
  }

  // ---------- Paredes ----------
  // Cada borda de cômodo vira um trecho numa linha da planta. Onde dois cômodos se
  // encostam a parede é interna; onde só há um, é a parede de fora; nos vãos não há parede.
  const linhas = new Map<string, { sentido: 'h' | 'v'; em: number; trechos: { de: number; ate: number; aberto: boolean }[] }>()
  const anotar = (sentido: 'h' | 'v', em: number, de: number, ate: number, aberto: boolean) => {
    const chave = `${sentido}${Math.round(em * 100)}`
    if (!linhas.has(chave)) linhas.set(chave, { sentido, em, trechos: [] })
    linhas.get(chave)!.trechos.push({ de, ate, aberto })
  }
  for (const c of tipo.comodos) {
    anotar('h', c.y, c.x, c.x + c.l, !!c.aberto)
    anotar('h', c.y + c.a, c.x, c.x + c.l, !!c.aberto)
    anotar('v', c.x, c.y, c.y + c.a, !!c.aberto)
    anotar('v', c.x + c.l, c.y, c.y + c.a, !!c.aberto)
  }
  for (const linha of linhas.values()) {
    const vaos = tipo.vaos.filter((vao) => vao.sentido === linha.sentido && Math.abs(vao.em - linha.em) < 0.001)
    const cortes = [...new Set([...linha.trechos.flatMap((t) => [t.de, t.ate]), ...vaos.flatMap((v) => [v.de, v.ate])].map((v) => Math.round(v * 100) / 100))].sort((a, b) => a - b)
    for (let i = 0; i < cortes.length - 1; i++) {
      const [de, ate] = [cortes[i], cortes[i + 1]]
      const meio = (de + ate) / 2
      const donos = linha.trechos.filter((t) => t.de < meio && t.ate > meio)
      if (!donos.length) continue
      const vao = vaos.find((v) => v.de < meio && v.ate > meio)
      const deFora = donos.length === 1
      const guardaCorpo = deFora && donos[0].aberto
      const meia = (deFora ? 0.16 : 0.1) / 2
      const peca = (material: THREE.Material, y0: number, y1: number, espessura: number) =>
        linha.sentido === 'h'
          ? bloco(material, de, ate, linha.em - espessura, linha.em + espessura, y0, y1)
          : bloco(material, linha.em - espessura, linha.em + espessura, de, ate, y0, y1)
      if (vao?.vidro) {
        // Janela: peitoril baixo e vidro até o corte. Na fachada da sala o vidro vai até o piso.
        const peitoril = vao.em === 0 ? 0.06 : 0.5
        peca(parede, 0, peitoril, meia)
        peca(vidro, peitoril, CORTE, 0.02).castShadow = false
        peca(grafite, peitoril, peitoril + 0.03, 0.035)
        // Montantes da esquadria: um em cada ponta e os do meio a cada metro, mais ou menos
        const folhas = Math.max(1, Math.round((ate - de) / 1.1))
        for (let n = 0; n <= folhas; n++) {
          const em = de + 0.02 + ((ate - de - 0.04) * n) / folhas
          if (linha.sentido === 'h') bloco(grafite, em - 0.02, em + 0.02, linha.em - 0.03, linha.em + 0.03, peitoril, CORTE)
          else bloco(grafite, linha.em - 0.03, linha.em + 0.03, em - 0.02, em + 0.02, peitoril, CORTE)
        }
      } else if (vao) {
        continue
      } else if (guardaCorpo) {
        peca(vidro, 0.05, 1, 0.015).castShadow = false
        peca(grafite, 1, 1.04, 0.03)
        peca(grafite, 0, 0.05, 0.05)
      } else {
        // As pontas avançam meia espessura, para os cantos fecharem
        const longa = linha.sentido === 'h'
          ? bloco(parede, de - meia, ate + meia, linha.em - meia, linha.em + meia, 0, CORTE)
          : bloco(parede, linha.em - meia, linha.em + meia, de - meia, ate + meia, 0, CORTE)
        const topo = longa.clone()
        topo.material = topoDoCorte
        topo.scale.y = 0.012
        topo.position.y = CORTE + 0.008
        topo.castShadow = false
        apto.add(topo)
      }
    }
  }

  // ---------- Móveis ----------
  // Marcos de vão de porta: fazem parte do apartamento, não da mobília
  for (const vao of tipo.vaos) {
    if (vao.vidro || vao.ate - vao.de > 1) continue
    for (const ponta of [vao.de, vao.ate]) {
      if (vao.sentido === 'h') bloco(madeiraEscura, ponta - 0.03, ponta + 0.03, vao.em - 0.085, vao.em + 0.085, 0, CORTE + 0.012)
      else bloco(madeiraEscura, vao.em - 0.085, vao.em + 0.085, ponta - 0.03, ponta + 0.03, 0, CORTE + 0.012)
    }
  }

  // Cortinas nas pontas de cada janela: um pano franzido de cada lado
  mobiliar(QUANDO.cortina, () => {
    for (const vao of tipo.vaos) {
      if (!vao.vidro || vao.sentido !== 'h') continue
      const paraDentro = vao.em === 0 ? 1 : -1
      for (const meio of [vao.de + 0.22, vao.ate - 0.22]) movel('cortina', meio, vao.em + paraDentro * 0.14)
    }
  })

  /** Quadro pendurado numa parede do cômodo. */
  function quadroNaParede(c: Comodo, lado: Parede, u0: number, u1: number, cor: THREE.Material, y0 = 0.72) {
    naParede(c, lado, grafite, u0, u1, 0.055, 0.08, y0, CORTE - 0.04)
    naParede(c, lado, tecidoClaro, u0 + 0.03, u1 - 0.03, 0.08, 0.086, y0 + 0.03, CORTE - 0.07).castShadow = false
    naParede(c, lado, cor, u0 + 0.1, u1 - 0.1, 0.086, 0.09, y0 + 0.1, CORTE - 0.14).castShadow = false
  }

  let quartos = 0
  for (const c of tipo.comodos) {
    if (c.uso === 'sala') {
      const grande = c.l > 6
      mobiliar(QUANDO.tapete, () => {
        bloco(tapeteListrado, c.x + 0.7, c.x + 3.95, c.y + 0.25, c.y + 2.35, 0.001, 0.022, 0.01).castShadow = false
      })
      // Estar: rack e TV na parede da esquerda, sofá com chaise de frente para eles
      mobiliar(QUANDO.estar, () => {
        movel('rack', c.x, c.y + 1.3)
        movel('mesaCentro', c.x + 1.775, c.y + 1.6)
      })
      mobiliar(QUANDO.sofa, () => movel('sofa', c.x + 2.975, c.y + 1.3))
      mobiliar(QUANDO.enfeite, () => {
        // Almofadas e manta no sofá, livros e vaso na mesa de centro, objetos no rack, luminária de piso e um quadro
        movel('sofaEnfeite', c.x + 2.975, c.y + 1.3)
        movel('mesaCentroEnfeite', c.x + 1.775, c.y + 1.6)
        movel('rackEnfeite', c.x, c.y + 1.3)
        movel('luminaria', c.x + 4.05, c.y + 2.05)
        quadroNaParede(c, 'baixo', 1.25, 2.55, colchas[0])
      })
      mobiliar(QUANDO.planta, () => movel('planta', c.x + 0.4, c.y + 2.65, 0.6, { escala: 1.05 }))
      if (grande) mobiliar(QUANDO.estar, () => movel('poltrona', c.x + 1.7, c.y + 2.95, Math.PI))
      // Aparador na parede dos quartos
      mobiliar(QUANDO.apoio, () => movel('aparador', c.x + 1.9, c.y + c.a, Math.PI))
      mobiliar(QUANDO.enfeite, () => movel('aparadorEnfeite', c.x + 1.9, c.y + c.a, Math.PI))
      // Jantar: perto da cozinha
      const mesa = grande ? 'mesaJantar6' : 'mesaJantar4'
      const mx = c.x + c.l - (grande ? 2.2 : 1.9)
      const mz = c.y + c.a - 1.25
      mobiliar(QUANDO.jantar, () => {
        movel(mesa, mx, mz)
        for (const dx of grande ? [-0.6, 0, 0.6] : [-0.38, 0.38]) {
          movel('cadeira', mx + dx, mz - 0.6)
          movel('cadeira', mx + dx, mz + 0.6, Math.PI)
        }
      })
      mobiliar(QUANDO.enfeite, () => movel(`${mesa}Posta`, mx, mz))
    }

    if (c.uso === 'cozinha') {
      // Duas bancadas paralelas: a da pia, do lado da varanda, e a do fogão. Vêm com o apartamento.
      const fim = c.x + c.l
      bloco(branco, c.x + 0.15, fim - 1.15, c.y + 0.06, c.y + 0.64, 0.1, 0.88, 0.008)
      bloco(grafite, c.x + 0.17, fim - 1.17, c.y + 0.1, c.y + 0.6, 0, 0.1)
      bloco(pedra, c.x + 0.13, fim - 1.13, c.y + 0.05, c.y + 0.67, 0.88, 0.92, 0.008)
      bloco(aco, c.x + 0.7, c.x + 1.3, c.y + 0.15, c.y + 0.55, 0.9, 0.925, 0.006)
      bloco(grafite, c.x + 0.76, c.x + 1.24, c.y + 0.2, c.y + 0.5, 0.92, 0.927).castShadow = false
      movel('torneira', c.x + 1, c.y + 0.11, 0, { y: 0.92 })
      bloco(branco, c.x + 0.15, fim - 0.85, c.y + c.a - 0.64, c.y + c.a - 0.06, 0.1, 0.88, 0.008)
      bloco(grafite, c.x + 0.17, fim - 0.87, c.y + c.a - 0.6, c.y + c.a - 0.1, 0, 0.1)
      bloco(pedra, c.x + 0.13, fim - 0.83, c.y + c.a - 0.67, c.y + c.a - 0.05, 0.88, 0.92, 0.008)
      // Frisos e puxadores das portas dos armários, cooktop e forno embutido
      for (let dx = 0.55; dx < c.l - 1.25; dx += 0.5) {
        bloco(grafite, c.x + dx - 0.004, c.x + dx + 0.004, c.y + 0.64, c.y + 0.645, 0.12, 0.86).castShadow = false
        bloco(aco, c.x + dx - 0.2, c.x + dx - 0.08, c.y + 0.64, c.y + 0.655, 0.8, 0.812).castShadow = false
      }
      for (let dx = 0.5; dx < c.l - 0.9; dx += 0.5) bloco(grafite, c.x + dx - 0.004, c.x + dx + 0.004, c.y + c.a - 0.645, c.y + c.a - 0.64, 0.12, 0.86).castShadow = false
      bloco(grafite, c.x + 0.9, c.x + 1.55, c.y + c.a - 0.6, c.y + c.a - 0.12, 0.92, 0.93)
      for (const [dx, dz] of [[1.07, 0.47], [1.38, 0.47], [1.07, 0.25], [1.38, 0.25]]) cilindro(aco, c.x + dx, c.y + c.a - dz, 0.07, 0.93, 0.94)
      bloco(tela, c.x + 0.93, c.x + 1.52, c.y + c.a - 0.655, c.y + c.a - 0.64, 0.2, 0.8)
      bloco(aco, c.x + 0.97, c.x + 1.48, c.y + c.a - 0.67, c.y + c.a - 0.655, 0.72, 0.74)
      mobiliar(QUANDO.eletro, () => movel('geladeira', fim - 0.44, c.y + c.a, Math.PI))
      mobiliar(QUANDO.enfeite, () => {
        cilindro(madeira, c.x + 2, c.y + 0.36, 0.13, 0.92, 0.97, 0.17)
        for (const [dx, dz] of [[-0.05, 0], [0.06, 0.03], [0, -0.06]]) {
          const fruta = registrar(new THREE.Mesh(new THREE.IcosahedronGeometry(0.05, 2), tecidoAmbar))
          fruta.position.set(c.x + 2 + dx, 1, c.y + 0.36 + dz)
        }
        bloco(madeira, c.x + 0.25, c.x + 0.55, c.y + c.a - 0.5, c.y + c.a - 0.2, 0.92, 0.94, 0.01)
        cilindro(aco, c.x + 1.95, c.y + c.a - 0.36, 0.08, 0.92, 1.08, 0.06)
        cilindro(grafite, c.x + 0.4, c.y + 0.3, 0.05, 0.92, 1.12)
      })
      mobiliar(QUANDO.planta, () => movel('planta', c.x + 1.6, c.y + 0.4, 1, { y: 0.92, escala: 0.42 }))
    }

    if (c.uso === 'varanda') {
      const meio = c.y + c.a / 2 + 0.12
      mobiliar(QUANDO.tapete, () => {
        bloco(tapeteListrado, c.x + 0.25, c.x + 2.45, c.y + 0.35, c.y + c.a - 0.2, 0.001, 0.02, 0.01).castShadow = false
      })
      mobiliar(QUANDO.varanda, () => {
        movel('poltronaVaranda', c.x + 0.72, meio, Math.PI / 2)
        movel('poltronaVaranda', c.x + 2, meio, -Math.PI / 2)
        movel('mesaLateral', c.x + 1.36, meio)
      })
      mobiliar(QUANDO.planta, () => {
        movel('jardineira', c.x + c.l - 0.585, c.y + 0.27)
        movel('planta', c.x + c.l - 0.4, c.y + c.a - 0.4, 2, { escala: 1.05 })
      })
      mobiliar(QUANDO.enfeite, () => movel('mesaLateralEnfeite', c.x + 1.36, meio))
    }

    if (c.uso === 'quarto') {
      const colcha = colchas[quartos++ % colchas.length]
      const lado = c.encosto ?? 'esquerda'
      const largura = c.casal ? 1.6 : 1.05
      const noAlto = c.armario?.parede === 'cima'
      const centro = noAlto ? 0.62 + (c.a - 0.62) / 2 : c.a - largura / 2 - 0.7
      const [u0, u1] = [centro - largura / 2, centro + largura / 2]
      const cama = c.casal ? 'camaCasal' : 'camaSolteiro'
      mobiliar(QUANDO.tapete, () => {
        naParede(c, lado, tapeteListrado, u0 - 0.5, u1 + 0.5, 0.9, 2.6, 0.001, 0.022, 0.01).castShadow = false
      })
      // Cabeceira estofada, estrado, colchão, edredom e travesseiros: a colcha muda de cor a cada quarto
      mobiliar(QUANDO.cama, () => movel(cama, ...junto(c, lado, centro), { trocas: { colcha } }))
      mobiliar(QUANDO.enfeite, () => movel(`${cama}Enfeite`, ...junto(c, lado, centro)))
      // Criados-mudos só onde cabem
      mobiliar(QUANDO.apoio, () => {
        for (const u of [u0 - 0.34, u1 + 0.34]) {
          if (u - 0.24 < 0.04 || u + 0.24 > c.a - 0.04) continue
          if (noAlto && u - 0.24 < 0.66) continue
          movel('criado', ...junto(c, lado, u))
        }
        // Banco aos pés da cama de casal, quando sobra passagem
        if (c.casal && c.l - 2.6 >= 0.75 && c.armario?.parede !== 'direita' && c.armario?.parede !== 'esquerda') movel('bancoCama', ...junto(c, lado, centro, 2.38))
      })
      if (c.armario) {
        const armario = c.armario
        mobiliar(QUANDO.armario, () => {
          naParede(c, armario.parede, branco, armario.de, armario.ate, 0.06, 0.62, 0.06, CORTE - 0.01, 0.008)
          naParede(c, armario.parede, grafite, armario.de + 0.02, armario.ate - 0.02, 0.08, 0.6, 0, 0.06)
          const portas = Math.max(2, Math.round((armario.ate - armario.de) / 0.55))
          for (let i = 1; i < portas; i++) {
            const u = armario.de + ((armario.ate - armario.de) * i) / portas
            naParede(c, armario.parede, grafite, u - 0.006, u + 0.006, 0.62, 0.626, 0.08, CORTE - 0.03).castShadow = false
            naParede(c, armario.parede, madeiraEscura, u - 0.05, u - 0.03, 0.62, 0.64, 0.6, 0.9).castShadow = false
          }
        })
      }
    }

    if (c.uso === 'banho' || c.uso === 'lavabo') {
      const lado = c.encosto ?? 'direita'
      const aoLongo = lado === 'cima' || lado === 'baixo' ? c.l : c.a
      let [ua, ub] = [0.1, aoLongo - 0.1]
      if (c.box) {
        const fundo = 0.85
        // Box: piso rebaixado, vidro e chuveiro
        if (c.box === 'baixo') {
          bloco(pedra, c.x + 0.06, c.x + c.l - 0.06, c.y + c.a - fundo, c.y + c.a - 0.06, 0.001, 0.015).castShadow = false
          bloco(vidro, c.x + 0.06, c.x + c.l - 0.06, c.y + c.a - fundo - 0.012, c.y + c.a - fundo + 0.012, 0, CORTE - 0.02).castShadow = false
          cilindro(aco, c.x + c.l / 2, c.y + c.a - 0.12, 0.02, 0.9, CORTE)
          ub = c.a - fundo - 0.1
        } else if (c.box === 'cima') {
          bloco(pedra, c.x + 0.06, c.x + c.l - 0.06, c.y + 0.06, c.y + fundo, 0.001, 0.015).castShadow = false
          bloco(vidro, c.x + 0.06, c.x + c.l - 0.06, c.y + fundo - 0.012, c.y + fundo + 0.012, 0, CORTE - 0.02).castShadow = false
          cilindro(aco, c.x + c.l / 2, c.y + 0.12, 0.02, 0.9, CORTE)
          ua = fundo + 0.1
        } else {
          bloco(pedra, c.x + c.l - fundo, c.x + c.l - 0.06, c.y + 0.06, c.y + c.a - 0.06, 0.001, 0.015).castShadow = false
          bloco(vidro, c.x + c.l - fundo - 0.012, c.x + c.l - fundo + 0.012, c.y + 0.06, c.y + c.a - 0.06, 0, CORTE - 0.02).castShadow = false
          cilindro(aco, c.x + c.l - 0.12, c.y + c.a / 2, 0.02, 0.9, CORTE)
          ub = c.l - fundo - 0.1
        }
      }
      const vao = ub - ua
      const bancada = Math.min(0.8, Math.max(0.42, vao - 0.6))
      // Bancada com cuba e espelho numa ponta, vaso na outra: louças e metais vêm com o apartamento
      naParede(c, lado, madeira, ua, ua + bancada, 0.06, 0.48, 0.3, 0.78, 0.008)
      naParede(c, lado, pedra, ua - 0.01, ua + bancada + 0.01, 0.05, 0.5, 0.78, 0.82, 0.008)
      movel('cuba', ...junto(c, lado, ua + bancada / 2, 0.28), { y: 0.82 })
      naParede(c, lado, espelho, ua + 0.03, ua + bancada - 0.03, 0.055, 0.07, 0.96, CORTE - 0.02).castShadow = false
      let vaso = ub
      if (vao - bancada >= 0.42) {
        vaso = Math.min(ub - 0.22, Math.max(ua + bancada + 0.24, ub - 0.3))
        movel('vasoSanitario', ...junto(c, lado, vaso))
      }
      mobiliar(QUANDO.tapete, () => {
        naParede(c, lado, tecidoClaro, ua + 0.05, ua + bancada - 0.05, 0.56, 0.95, 0.001, 0.02, 0.01).castShadow = false
      })
      mobiliar(QUANDO.enfeite, () => {
        naParede(c, lado, colchas[quartos % colchas.length], ua + 0.08, ua + 0.2, 0.1, 0.3, 0.82, 0.9, 0.03)
        naParede(c, lado, grafite, ua + bancada - 0.12, ua + bancada - 0.06, 0.12, 0.18, 0.82, 0.98, 0.02)
        if (vaso - (ua + bancada) > 0.7) naParede(c, lado, tecidoClaro, ua + bancada + 0.1, ua + bancada + 0.4, 0.06, 0.1, 0.55, 1.05, 0.02)
      })
    }

    if (c.uso === 'servico') {
      // Tanque na parede do fundo; a máquina entra com a mobília
      naParede(c, 'direita', branco, 1.05, 1.75, 0.06, 0.6, 0.1, 0.8, 0.008)
      naParede(c, 'direita', pedra, 1.03, 1.77, 0.05, 0.62, 0.8, 0.88, 0.008)
      naParede(c, 'direita', aco, 1.15, 1.65, 0.14, 0.52, 0.86, 0.885)
      naParede(c, 'direita', grafite, 1.2, 1.6, 0.18, 0.48, 0.88, 0.887).castShadow = false
      movel('torneira', ...junto(c, 'direita', 1.4, 0.1), { y: 0.88 })
      mobiliar(QUANDO.eletro, () => movel('lavadora', ...junto(c, 'direita', 0.56)))
      mobiliar(QUANDO.apoio, () => {
        naParede(c, 'cima', madeira, 0.3, 1.5, 0.06, 0.36, 0.5, 0.54)
        naParede(c, 'cima', grafite, 0.32, 0.36, 0.08, 0.34, 0, 0.5)
        naParede(c, 'cima', grafite, 1.44, 1.48, 0.08, 0.34, 0, 0.5)
        // Varal de chão
        for (const dz of [1.55, 2.05]) bloco(aco, c.x + 0.35, c.x + 1.45, c.y + dz - 0.012, c.y + dz + 0.012, 0.9, 0.925)
        for (const dx of [0.4, 1.4]) bloco(aco, c.x + dx - 0.012, c.x + dx + 0.012, c.y + 1.55, c.y + 2.05, 0, 0.9)
      })
      mobiliar(QUANDO.enfeite, () => {
        naParede(c, 'cima', tecidoClaro, 0.4, 0.8, 0.08, 0.34, 0.54, 0.74, 0.04)
        naParede(c, 'cima', tecidoAmbar, 0.9, 1.3, 0.08, 0.34, 0.54, 0.68, 0.04)
        naParede(c, 'cima', madeira, 0.45, 0.95, 0.08, 0.34, 0.03, 0.34, 0.03)
        bloco(colchas[0], c.x + 0.6, c.x + 1.2, c.y + 1.54, c.y + 1.56, 0.5, 0.92, 0.008)
      })
    }

    if (c.uso === 'hall' && c.l > 3) {
      mobiliar(QUANDO.tapete, () => {
        bloco(tapeteListrado, c.x + 0.6, c.x + c.l - 0.6, c.y + 0.3, c.y + c.a - 0.3, 0.001, 0.018, 0.008).castShadow = false
      })
      const u = c.l * 0.45
      mobiliar(QUANDO.apoio, () => {
        naParede(c, 'baixo', madeira, u, u + 1, 0.06, 0.32, 0.7, 0.75, 0.01)
        naParede(c, 'baixo', grafite, u + 0.04, u + 0.08, 0.1, 0.28, 0, 0.7)
        naParede(c, 'baixo', grafite, u + 0.92, u + 0.96, 0.1, 0.28, 0, 0.7)
      })
      mobiliar(QUANDO.enfeite, () => {
        naParede(c, 'baixo', luz, u + 0.12, u + 0.26, 0.12, 0.26, 0.75, 0.98, 0.05).castShadow = false
        naParede(c, 'baixo', colchas[1], u + 0.55, u + 0.85, 0.1, 0.28, 0.75, 0.79)
        quadroNaParede(c, 'baixo', u + 0.2, u + 0.8, tecidoAmbar, 0.85)
      })
    }
  }

  // ---------- Luz ----------
  const ceu = new THREE.HemisphereLight(0xffffff, 0xb9ad9c, 0.4)
  const sol = new THREE.DirectionalLight(0xfff3e0, 2.6)
  sol.castShadow = true
  sol.shadow.mapSize.set(2048, 2048)
  sol.shadow.bias = -0.0004
  sol.shadow.normalBias = 0.03
  const alcance = Math.max(tipo.largura, tipo.altura) * 0.75
  Object.assign(sol.shadow.camera, { left: -alcance, right: alcance, top: alcance, bottom: -alcance, near: 1, far: 60 })
  cena.add(ceu, sol, sol.target)

  // Sombra do bloco inteiro no "tampo" onde a maquete está pousada
  const tampo = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.16 }))
  tampo.rotation.x = -Math.PI / 2
  tampo.position.y = -0.3
  tampo.receiveShadow = true
  cena.add(tampo)

  /** Algo na cena mudou desde o último quadro. Com tudo parado, a imagem não é refeita: poupa bateria. */
  let mudou = true

  const corDoMeioDia = new THREE.Color(0xfff6e6)
  const corDaBeira = new THREE.Color(0xffb574)
  function definirHora(hora: number, face: Face) {
    const fracao = THREE.MathUtils.clamp((hora - 6) / 12, 0, 1)
    const angulo = Math.PI * (0.07 + 0.86 * fracao)
    const altura = Math.sin(angulo)
    // A fachada do apartamento fica em z negativo. Na frente do prédio o sol entra por ela de manhã; nos fundos, à tarde.
    const peloVidro = Math.cos(angulo) * (face === 'frente' ? 1 : -1)
    sol.position.set(5, 5 + altura * 13, -peloVidro * 15)
    sol.color.copy(corDaBeira).lerp(corDoMeioDia, Math.min(1, altura * 1.4))
    sol.intensity = 1.3 + altura * 1.1
    ceu.intensity = 0.3 + altura * 0.2
    mudou = true
  }
  definirHora(9, 'frente')

  // ---------- Câmera ----------
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 200)
  const alvo = new THREE.Vector3(0, 0.2, 0)
  const controles = new OrbitControls(camera, canvas)
  controles.target.copy(alvo)
  controles.enablePan = false
  controles.enableZoom = false
  controles.enableDamping = true
  controles.dampingFactor = 0.08
  controles.minPolarAngle = 0.2
  controles.maxPolarAngle = 1.15
  canvas.style.touchAction = 'pan-y'

  // A fachada fica em z negativo: a câmera chega por ela, como quem vem de fora do prédio
  const GIRO_FINAL = Math.PI - 0.38
  const QUEDA_FINAL = 0.72
  const pose = new THREE.Spherical(20, QUEDA_FINAL, GIRO_FINAL)
  let distancia = 20
  /**
   * Chegada, num movimento só: a câmera continua o avanço que vinha da vista do prédio,
   * rente ao piso, e no meio do caminho sobe até mostrar a planta inteira.
   */
  let chegada = menosMovimento ? 1 : 0
  let inicio = 0
  let anterior = 0

  // ---------- Mobília ----------
  let nivelDaMobilia = mobiliaInicial
  function definirMobilia(nivel: number, jaPronta = false) {
    nivelDaMobilia = nivel
    for (const peca of mobilia) {
      peca.userData.alvo = peca.userData.nivel <= nivel + 0.001 ? 1 : 0
      if (jaPronta || menosMovimento) peca.userData.mostra = peca.userData.alvo
    }
    mudou = true
    aplicarMobilia(0)
  }
  /** Cada peça cresce ou encolhe até o tamanho dela em cerca de um quarto de segundo. */
  function aplicarMobilia(passo: number) {
    for (const peca of mobilia) {
      const { alvo, mostra } = peca.userData
      const agora = alvo > mostra ? Math.min(alvo, mostra + passo) : Math.max(alvo, mostra - passo)
      if (agora !== mostra) mudou = true
      peca.userData.mostra = agora
      peca.visible = agora > 0.01
      peca.scale.setScalar(peca.userData.escala * (0.55 + 0.45 * (1 - (1 - agora) ** 3)))
    }
  }
  definirMobilia(mobiliaInicial, true)

  // Os móveis modelados: o arquivo costuma já estar na memória, pedido quando a maquete apareceu na tela
  let destruido = false
  /** Os móveis de reserva, quando foram usados: as formas deles são liberadas junto com a cena. */
  let reserva: THREE.Group | null = null

  function mobiliarCom(moveis: THREE.Object3D) {
    if (destruido) return
    const antes = mobilia.length
    for (const pedido of pedidos) pedido.colocar(moveis)
    // Se a pessoa já está vendo o apartamento, os móveis crescem no lugar em vez de surgir de uma vez
    if (canvas.dataset.pronta && !menosMovimento) for (const peca of mobilia.slice(antes)) peca.userData.mostra = 0
    definirMobilia(nivelDaMobilia, !canvas.dataset.pronta)
    renderizador.compile(cena, camera)
  }

  carregarModelo('moveis')
    .then((moveis) => {
      // Confere tudo antes de colocar a primeira peça: um arquivo pela metade não deixa o apartamento meio mobiliado
      for (const { nome } of pedidos) if (!moveis.getObjectByName(nome)) throw new Error(`moveis.glb veio sem "${nome}"`)
      return moveis
    })
    // Sem o arquivo do Blender, entram os móveis em formas simples. O código deles só é baixado aqui.
    .catch(async () => (reserva = (await import('./moveisCodigo')).criarMoveisEmCodigo()))
    .then(mobiliarCom)
    // Só se a reserva também falhar a vista de dentro dá lugar ao aviso
    .catch(() => {
      if (!destruido) aoFalhar?.()
    })

  function ajustar() {
    const largura = canvas.clientWidth
    const altura = canvas.clientHeight
    if (!largura || !altura) return
    renderizador.setSize(largura, altura, false)
    camera.aspect = largura / altura
    camera.updateProjectionMatrix()
    mudou = true
    // Recuo que faz a planta caber na largura e na altura do quadro
    const metade = Math.tan(THREE.MathUtils.degToRad(15))
    const porLargura = (tipo.largura * 0.68) / (metade * camera.aspect)
    const porAltura = (tipo.altura * 0.84) / metade
    distancia = Math.max(porLargura, porAltura)
    if (chegada >= 1) {
      pose.radius = distancia
      pose.theta = controles.getAzimuthalAngle()
      pose.phi = controles.getPolarAngle()
      camera.position.setFromSpherical(pose).add(alvo)
      controles.update()
    }
  }
  const observadorDeTamanho = new ResizeObserver(ajustar)
  observadorDeTamanho.observe(canvas)
  ajustar()

  let naTela = true
  let quadro = 0
  const observadorDeTela = new IntersectionObserver((entradas) => {
    // Numa rolagem rápida chegam vários avisos de uma vez: vale o último, que é o estado de agora
    naTela = entradas[entradas.length - 1].isIntersecting
    if (naTela) mudou = true
    if (naTela && !quadro) quadro = requestAnimationFrame(desenhar)
  })
  observadorDeTela.observe(canvas)

  function desenhar(agora: number) {
    quadro = 0
    if (!naTela) return
    aplicarMobilia(anterior ? Math.min(0.2, (agora - anterior) / 240) : 0)
    anterior = agora
    if (chegada < 1) {
      inicio ||= agora + espera
      chegada = THREE.MathUtils.clamp((agora - inicio) / 2100, 0, 1)
      // O avanço já começa em velocidade, para emendar no zoom do prédio; a subida vem depois
      const avanco = 1 - (1 - Math.min(1, chegada / 0.4)) ** 2
      const t = THREE.MathUtils.clamp((chegada - 0.16) / 0.84, 0, 1)
      const subida = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2
      pose.radius = distancia * (0.66 - 0.2 * avanco + 0.54 * subida)
      pose.phi = 1.43 - (1.43 - QUEDA_FINAL) * subida
      pose.theta = Math.PI - (Math.PI - GIRO_FINAL) * subida
      camera.position.setFromSpherical(pose).add(alvo)
      camera.lookAt(alvo)
      controles.enabled = chegada >= 1
      if (chegada >= 1) controles.update()
      mudou = true
    } else if (controles.update()) {
      // A câmera ainda está girando, pelo arraste ou pelo embalo dele
      mudou = true
    }
    if (mudou) {
      mudou = false
      renderizador.render(cena, camera)
      if (!canvas.dataset.pronta) canvas.dataset.pronta = 'sim'
    }
    quadro = requestAnimationFrame(desenhar)
  }
  if (chegada >= 1) {
    camera.position.setFromSpherical(pose.set(distancia, QUEDA_FINAL, GIRO_FINAL)).add(alvo)
    controles.update()
  }
  // Prepara os materiais agora, para a primeira imagem não engasgar no meio da entrada
  camera.position.setFromSpherical(pose).add(alvo)
  camera.lookAt(alvo)
  renderizador.compile(cena, camera)
  quadro = requestAnimationFrame(desenhar)

  function destruir() {
    destruido = true
    cancelAnimationFrame(quadro)
    observadorDeTamanho.disconnect()
    observadorDeTela.disconnect()
    controles.dispose()
    const usados = new Set<THREE.Material>(Object.values(materiais))
    const liberar = (objeto: THREE.Object3D) => {
      const malha = objeto as THREE.Mesh
      malha.geometry?.dispose()
      for (const material of Array.isArray(malha.material) ? malha.material : malha.material ? [malha.material] : []) usados.add(material)
    }
    cena.traverse(liberar)
    reserva?.traverse(liberar)
    for (const material of usados) material.dispose()
    for (const textura of [tacos, deque, porcelanato, listras]) textura.dispose()
    cena.environment?.dispose()
    renderizador.dispose()
    // Cada entrada cria um canvas novo: o contexto é devolvido na hora, para o navegador não derrubar o da maquete
    renderizador.forceContextLoss()
    delete canvas.dataset.pronta
  }

  return { definirHora, definirMobilia, destruir }
}
