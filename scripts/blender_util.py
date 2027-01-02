"""
Ferramentas comuns aos scripts que modelam o Alba no Blender (predio.py e moveis.py).

As medidas são escritas no sistema do site (Three.js): x para a direita, y para cima e z para
a frente, em metros. A conversão para o Blender (z para cima) acontece aqui dentro, e o
exportador de GLB desfaz a troca: o que sai no arquivo bate com o que foi escrito.

Cada `Peca` vira um nó do GLB, com uma malha por material. Os nomes dos nós e dos materiais são
o contrato com o código do site: cena/predio.ts e cena/apartamento.ts procuram por eles.
"""
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector, noise


def B(x, y, z):
    """Ponto do site (y para cima) no sistema do Blender (z para cima)."""
    return Vector((x, -z, y))


def limpar():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def opcoes():
    """O que veio depois de `--` na linha de comando."""
    return sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def raiz_do_projeto():
    return os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


# ---------- Materiais ----------
def _linear(canal):
    canal /= 255
    return canal / 12.92 if canal <= 0.04045 else ((canal + 0.055) / 1.055) ** 2.4


def material(nome, cor, aspereza=0.8, metal=0.0, emissao=None, forca=1.0, alfa=1.0):
    """Material PBR simples. `cor` é o hexadecimal usado no site (0xRRGGBB)."""
    mat = bpy.data.materials.get(nome)
    if mat:
        return mat
    mat = bpy.data.materials.new(nome)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes['Principled BSDF']
    rgb = [_linear((cor >> desloca) & 255) for desloca in (16, 8, 0)]
    bsdf.inputs['Base Color'].default_value = (*rgb, 1)
    bsdf.inputs['Roughness'].default_value = aspereza
    bsdf.inputs['Metallic'].default_value = metal
    if emissao is not None:
        bsdf.inputs['Emission Color'].default_value = (*[_linear((emissao >> d) & 255) for d in (16, 8, 0)], 1)
        bsdf.inputs['Emission Strength'].default_value = forca
    if alfa < 1:
        bsdf.inputs['Alpha'].default_value = alfa
        mat.surface_render_method = 'BLENDED'
    mat.diffuse_color = (*rgb, 1)
    return mat


def girar(pivo, eixo, graus):
    """Matriz que gira uma forma em torno de um ponto do site. `eixo` é 'x', 'y' (o de pé) ou 'z'."""
    centro = B(*pivo)
    giro = {'x': Matrix.Rotation(math.radians(graus), 4, 'X'), 'y': Matrix.Rotation(math.radians(graus), 4, 'Z'), 'z': Matrix.Rotation(math.radians(-graus), 4, 'Y')}[eixo]
    return Matrix.Translation(centro) @ giro @ Matrix.Translation(-centro)


def sorteio(semente):
    return random.Random(semente)


# ---------- Peças ----------
class Peca:
    """Um objeto do GLB. As formas são acrescentadas uma a uma, cada qual com o seu material."""

    def __init__(self, nome):
        self.nome = nome
        self.bm = bmesh.new()
        self.materiais = []
        self.uvs = []

    def uv_de_cima(self, mat, tamanho):
        """Textura vista de cima nas faces deste material: `tamanho` metros cobrem a imagem inteira."""
        self.uvs.append((mat, tamanho))

    def _indice(self, mat):
        if mat not in self.materiais:
            self.materiais.append(mat)
        return self.materiais.index(mat)

    def _juntar(self, temporario, mat, suave=True, matriz=None, conferir=True):
        """Copia a forma pronta para a malha da peça."""
        if conferir:
            bmesh.ops.recalc_face_normals(temporario, faces=temporario.faces[:])
        indice = self._indice(mat)
        novos = {}
        for v in temporario.verts:
            novos[v] = self.bm.verts.new(matriz @ v.co if matriz else v.co)
        for f in temporario.faces:
            try:
                face = self.bm.faces.new([novos[v] for v in f.verts])
            except ValueError:
                continue
            face.material_index = indice
            face.smooth = suave
        temporario.free()

    # --- formas retas ---
    def caixa(self, mat, x0, x1, y0, y1, z0, z1, chanfro=0.0, gomos=1, matriz=None):
        """Caixa pelos cantos. Com chanfro, as arestas são quebradas de verdade."""
        x0, x1 = min(x0, x1), max(x0, x1)
        y0, y1 = min(y0, y1), max(y0, y1)
        z0, z1 = min(z0, z1), max(z0, z1)
        t = bmesh.new()
        centro = B((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
        bmesh.ops.create_cube(t, size=1, matrix=Matrix.Translation(centro) @ Matrix.Diagonal((x1 - x0, z1 - z0, y1 - y0, 1)))
        if chanfro:
            largura = min(chanfro, 0.45 * min(x1 - x0, y1 - y0, z1 - z0))
            bmesh.ops.bevel(t, geom=t.edges[:], offset=largura, offset_type='OFFSET', segments=gomos, profile=0.5, affect='EDGES')
        self._juntar(t, mat, matriz=matriz)

    def quadro(self, mat, pontos, para):
        """Face plana de quatro cantos (pontos do site), virada para a direção `para`."""
        t = bmesh.new()
        verts = [t.verts.new(B(*p)) for p in pontos]
        face = t.faces.new(verts)
        face.normal_update()
        if face.normal.dot(B(*para)) < 0:
            face.normal_flip()
        self._juntar(t, mat, conferir=False)

    # --- formas redondas ---
    def cilindro(self, mat, x, z, raio, y0, y1, raio_de_cima=None, lados=20, chanfro=0.0, gomos=2, matriz=None):
        """Cilindro em pé (ou tronco de cone, com `raio_de_cima`)."""
        t = bmesh.new()
        topo = raio if raio_de_cima is None else raio_de_cima
        bmesh.ops.create_cone(t, cap_ends=True, segments=lados, radius1=raio, radius2=topo, depth=y1 - y0,
                              matrix=Matrix.Translation(B(x, (y0 + y1) / 2, z)))
        if chanfro:
            t.normal_update()
            tampas = list({e for f in t.faces if abs(f.normal.z) > 0.9 for e in f.edges})
            bmesh.ops.bevel(t, geom=tampas, offset=min(chanfro, 0.45 * (y1 - y0), 0.45 * min(raio, topo)), offset_type='OFFSET', segments=gomos, profile=0.5, affect='EDGES')
        self._juntar(t, mat, matriz=matriz)

    def tubo(self, mat, de, ate, raio, lados=10, raio_final=None):
        """Cilindro entre dois pontos do site: pernas, hastes, corrimãos, galhos."""
        a, b = B(*de), B(*ate)
        eixo = b - a
        t = bmesh.new()
        giro = Vector((0, 0, 1)).rotation_difference(eixo.normalized()).to_matrix().to_4x4()
        bmesh.ops.create_cone(t, cap_ends=True, segments=lados, radius1=raio, radius2=raio if raio_final is None else raio_final,
                              depth=eixo.length, matrix=Matrix.Translation((a + b) / 2) @ giro)
        self._juntar(t, mat)

    def esfera(self, mat, x, y, z, rx, ry=None, rz=None, detalhe=2, relevo=0.0, grao=1.0, semente=0.0, matriz=None):
        """Esfera (ou elipsoide). Com relevo, a superfície é empurrada por um ruído: copas e arbustos."""
        ry = rx if ry is None else ry
        rz = rx if rz is None else rz
        t = bmesh.new()
        bmesh.ops.create_icosphere(t, subdivisions=detalhe, radius=1)
        for v in t.verts:
            n = v.co.copy()
            if relevo:
                n *= 1 + relevo * noise.noise(n * grao + Vector((semente, semente * 1.7, -semente)))
            v.co = B(x, y, z) + Vector((n.x * rx, n.y * rz, n.z * ry))
        self._juntar(t, mat, matriz=matriz)

    def torno(self, mat, x, z, perfil, lados=24, matriz=None):
        """Peça torneada: o perfil é uma lista de (raio, altura), de baixo para cima."""
        t = bmesh.new()
        aneis = []
        for raio, y in perfil:
            if raio < 1e-5:
                aneis.append([t.verts.new(B(x, y, z))])
            else:
                aneis.append([t.verts.new(B(x + raio * math.cos(2 * math.pi * i / lados), y, z + raio * math.sin(2 * math.pi * i / lados))) for i in range(lados)])
        for a, b in zip(aneis, aneis[1:]):
            for i in range(lados):
                j = (i + 1) % lados
                if len(a) == 1 and len(b) == 1:
                    continue
                if len(a) == 1:
                    t.faces.new([a[0], b[j], b[i]])
                elif len(b) == 1:
                    t.faces.new([a[i], a[j], b[0]])
                else:
                    t.faces.new([a[i], a[j], b[j], b[i]])
        self._juntar(t, mat, matriz=matriz)

    def macia(self, mat, x0, x1, y0, y1, z0, z1, raio=0.05, estufa=0.0, gomos=2, miolo=2, matriz=None, ondas=0.0, semente=0.0):
        """
        Caixa de cantos redondos, para estofados, colchões e almofadas. `estufa` enche a face de
        cima, como espuma; `ondas` amassa a superfície de leve, como tecido solto.
        """
        x0, x1 = min(x0, x1), max(x0, x1)
        y0, y1 = min(y0, y1), max(y0, y1)
        z0, z1 = min(z0, z1), max(z0, z1)
        meias = Vector(((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2))
        raio = min(raio, meias.x * 0.98, meias.y * 0.98, meias.z * 0.98)

        def cortes(meia):
            # Mais pontos na faixa que vira curva, poucos no miolo plano
            borda = [meia - raio * (1 - i / gomos) for i in range(gomos + 1)]
            meio = [(-1 + 2 * i / miolo) * (meia - raio) for i in range(1, miolo)] if meia - raio > 1e-4 else []
            return sorted(set([round(-v, 6) for v in borda] + [round(v, 6) for v in meio] + [round(v, 6) for v in borda]))

        eixos = [cortes(meias.x), cortes(meias.y), cortes(meias.z)]
        t = bmesh.new()
        feitos = {}

        def vert(p):
            chave = tuple(round(c, 5) for c in p)
            if chave not in feitos:
                feitos[chave] = t.verts.new(p)
            return feitos[chave]

        for fixo in range(3):
            u, v = [e for e in range(3) if e != fixo]
            for sinal in (-1, 1):
                for i in range(len(eixos[u]) - 1):
                    for j in range(len(eixos[v]) - 1):
                        canto = []
                        for du, dv in ((0, 0), (1, 0), (1, 1), (0, 1)):
                            p = [0, 0, 0]
                            p[fixo] = sinal * meias[fixo]
                            p[u] = eixos[u][i + du]
                            p[v] = eixos[v][j + dv]
                            canto.append(vert(p))
                        t.faces.new(canto)
        centro = B((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
        for v in t.verts:
            p = v.co.copy()
            dentro = Vector((max(-meias.x + raio, min(meias.x - raio, p.x)), max(-meias.y + raio, min(meias.y - raio, p.y)), max(-meias.z + raio, min(meias.z - raio, p.z))))
            fora = p - dentro
            if fora.length > 1e-9:
                p = dentro + fora.normalized() * raio
            if estufa and p.y > 0:
                p.y += estufa * max(0, 1 - (p.x / meias.x) ** 2) * max(0, 1 - (p.z / meias.z) ** 2) * (p.y / meias.y)
            # p está em (x, y, z) do site; vira Blender na saída
            v.co = p
        for v in t.verts:
            p = v.co
            if ondas:
                p = p + p.normalized() * ondas * noise.noise(Vector((p.x * 3.1 + semente, p.y * 3.1, p.z * 3.1 - semente)))
            v.co = centro + Vector((p.x, -p.z, p.y))
        self._juntar(t, mat, matriz=matriz)

    def malha(self, mat, pontos, faces, suave=True, conferir=True):
        """Malha livre: pontos do site e faces por índice."""
        t = bmesh.new()
        verts = [t.verts.new(B(*p)) for p in pontos]
        for face in faces:
            try:
                t.faces.new([verts[i] for i in face])
            except ValueError:
                pass
        self._juntar(t, mat, suave=suave, conferir=conferir)

    # --- saída ---
    def _malha(self):
        if self.uvs:
            camada = self.bm.loops.layers.uv.new('UVMap')
            for mat, tamanho in self.uvs:
                indice = self._indice(mat)
                for face in self.bm.faces:
                    if face.material_index == indice:
                        for canto in face.loops:
                            canto[camada].uv = (canto.vert.co.x / tamanho + 0.5, canto.vert.co.y / tamanho + 0.5)
        mesh = bpy.data.meshes.new(self.nome)
        self.bm.to_mesh(mesh)
        self.bm.free()
        for mat in self.materiais:
            mesh.materials.append(mat)
        return mesh

    def finalizar(self, quina=50.0, pai=None, cortes=None):
        """
        Cria o objeto. As faces são lisas, com quina viva só acima do ângulo dado; as normais são
        pesadas pela área da face, para o chanfro pegar brilho e os planos continuarem planos.
        `cortes` é outra peça, cujo volume é subtraído desta (os vãos das janelas, por exemplo).
        """
        obj = bpy.data.objects.new(self.nome, self._malha())
        bpy.context.scene.collection.objects.link(obj)

        def aplicar():
            grafo = bpy.context.evaluated_depsgraph_get()
            pronta = bpy.data.meshes.new_from_object(obj.evaluated_get(grafo), preserve_all_data_layers=True, depsgraph=grafo)
            antiga = obj.data
            obj.modifiers.clear()
            obj.data = pronta
            bpy.data.meshes.remove(antiga)

        if cortes:
            faca = bpy.data.objects.new('cortes', cortes._malha())
            bpy.context.scene.collection.objects.link(faca)
            furo = obj.modifiers.new('vaos', 'BOOLEAN')
            furo.operation = 'DIFFERENCE'
            furo.solver = 'EXACT'
            furo.use_self = True
            furo.object = faca
            aplicar()
            bpy.data.meshes.remove(faca.data)
        for face in obj.data.polygons:
            face.use_smooth = True
        obj.data.set_sharp_from_angle(angle=math.radians(quina))
        pesadas = obj.modifiers.new('normais', 'WEIGHTED_NORMAL')
        pesadas.keep_sharp = True
        pesadas.weight = 60
        aplicar()
        obj.data.name = self.nome
        if pai:
            obj.parent = pai
        return obj


def copia(obj, nome, x=0.0, y=0.0, z=0.0, giro=0.0, escala=(1, 1, 1), pai=None):
    """Outra cópia do mesmo objeto, sem repetir a malha no arquivo. Posição e escala no sistema do site."""
    novo = bpy.data.objects.new(nome, obj.data)
    novo.location = B(x, y, z)
    novo.rotation_euler = (0, 0, giro)
    novo.scale = (escala[0], escala[2], escala[1])
    bpy.context.scene.collection.objects.link(novo)
    if pai:
        novo.parent = pai
    return novo


def vazio(nome, pai=None):
    obj = bpy.data.objects.new(nome, None)
    bpy.context.scene.collection.objects.link(obj)
    if pai:
        obj.parent = pai
    return obj


def exportar(caminho):
    os.makedirs(os.path.dirname(caminho), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=caminho,
        export_format='GLB',
        export_yup=True,
        export_apply=False,
        export_normals=True,
        export_texcoords=True,
        export_materials='EXPORT',
        export_animations=False,
        export_cameras=False,
        export_lights=False,
        export_skins=False,
        export_morph=False,
        export_extras=False,
    )
    print(f'GLB: {caminho} ({os.path.getsize(caminho) / 1024:.0f} KB)')


def previa(caminho, de, para, lente=35, largura=1100, altura=800, sol=(0.9, 0.2, 0.7)):
    """Imagem de conferência, feita no próprio Blender. Não entra no site."""
    cena = bpy.context.scene
    cam = bpy.data.objects.new('camera', bpy.data.cameras.new('camera'))
    cam.data.lens = lente
    cam.data.clip_end = 1000
    cena.collection.objects.link(cam)
    cam.location = B(*de)
    cam.rotation_euler = (B(*para) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    cena.camera = cam
    luz = bpy.data.objects.new('sol', bpy.data.lights.new('sol', 'SUN'))
    luz.data.energy = 3.2
    luz.data.angle = 0.05
    luz.rotation_euler = sol
    cena.collection.objects.link(luz)
    mundo = bpy.data.worlds.new('ceu')
    mundo.use_nodes = True
    mundo.node_tree.nodes['Background'].inputs['Color'].default_value = (0.62, 0.74, 0.9, 1)
    mundo.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.9
    cena.world = mundo
    cena.render.engine = 'BLENDER_EEVEE'
    cena.render.resolution_x = largura
    cena.render.resolution_y = altura
    cena.render.filepath = caminho
    cena.view_settings.view_transform = 'Standard'
    try:
        cena.eevee.use_gtao = True
    except Exception:
        pass
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(cam)
    bpy.data.objects.remove(luz)
    print(f'Prévia: {caminho}')
