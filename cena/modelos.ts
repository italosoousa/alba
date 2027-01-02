/**
 * Os modelos feitos no Blender (scripts/predio.py e scripts/moveis.py), que moram em public/modelos.
 * São baixados só quando a maquete precisa deles, uma vez por visita, e sem compressão especial:
 * o navegador lê o GLB direto, sem decodificador à parte.
 */
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

// Quando o site fica numa subpasta (GitHub Pages), os arquivos de public/ também ficam
const PASTA = `${process.env.BASE_PATH ?? ''}/modelos`

const pedidos = new Map<string, Promise<THREE.Group>>()

/** Baixa um modelo, ou devolve o pedido que já está em andamento. Se a rede falhar, a próxima chamada tenta de novo. */
export function carregarModelo(nome: 'predio' | 'moveis'): Promise<THREE.Group> {
  let pedido = pedidos.get(nome)
  if (!pedido) {
    pedido = new GLTFLoader().loadAsync(`${PASTA}/${nome}.glb`).then((gltf) => gltf.scene)
    pedido.catch(() => pedidos.delete(nome))
    pedidos.set(nome, pedido)
  }
  return pedido
}

/**
 * Junta todas as malhas de um modelo em uma geometria por material, já na posição final.
 * O GLB guarda uma malha só para o que se repete (um andar, uma árvore) e a espalha em cópias;
 * somadas, elas viram poucas peças grandes, que a placa de vídeo desenha de uma vez.
 */
export function juntarPorMaterial(raiz: THREE.Object3D): Map<string, THREE.BufferGeometry> {
  raiz.updateMatrixWorld(true)
  const grupos = new Map<string, { posicoes: number[]; normais: number[]; uvs: number[]; temUv: boolean; indices: number[] }>()
  const ponto = new THREE.Vector3()
  const normal = new THREE.Vector3()
  const matrizDaNormal = new THREE.Matrix3()
  raiz.traverse((objeto) => {
    const malha = objeto as THREE.Mesh
    if (!malha.isMesh) return
    const nome = (malha.material as THREE.Material).name
    let grupo = grupos.get(nome)
    if (!grupo) grupos.set(nome, (grupo = { posicoes: [], normais: [], uvs: [], temUv: true, indices: [] }))
    const { position, normal: normais, uv } = malha.geometry.attributes
    const base = grupo.posicoes.length / 3
    matrizDaNormal.getNormalMatrix(malha.matrixWorld)
    for (let i = 0; i < position.count; i++) {
      ponto.fromBufferAttribute(position, i).applyMatrix4(malha.matrixWorld)
      normal.fromBufferAttribute(normais, i).applyMatrix3(matrizDaNormal).normalize()
      grupo.posicoes.push(ponto.x, ponto.y, ponto.z)
      grupo.normais.push(normal.x, normal.y, normal.z)
      if (uv) grupo.uvs.push(uv.getX(i), uv.getY(i))
    }
    if (!uv) grupo.temUv = false
    // Cópia espelhada: os triângulos precisam ser virados, ou ficariam de costas
    const espelhada = malha.matrixWorld.determinant() < 0
    const indice = malha.geometry.index
    for (let i = 0; i < (indice ?? position).count; i += 3) {
      const [a, b, c] = indice ? [indice.getX(i), indice.getX(i + 1), indice.getX(i + 2)] : [i, i + 1, i + 2]
      grupo.indices.push(base + a, base + (espelhada ? c : b), base + (espelhada ? b : c))
    }
  })
  const geometrias = new Map<string, THREE.BufferGeometry>()
  for (const [nome, grupo] of grupos) {
    const geometria = new THREE.BufferGeometry()
    geometria.setAttribute('position', new THREE.Float32BufferAttribute(grupo.posicoes, 3))
    geometria.setAttribute('normal', new THREE.Float32BufferAttribute(grupo.normais, 3))
    if (grupo.temUv) geometria.setAttribute('uv', new THREE.Float32BufferAttribute(grupo.uvs, 2))
    geometria.setIndex(grupo.indices)
    geometrias.set(nome, geometria)
  }
  return geometrias
}
