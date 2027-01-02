"""
A maquete do prédio do Alba, modelada no Blender e exportada para public/modelos/predio.glb.

    blender -b -P scripts/predio.py            gera o GLB
    blender -b -P scripts/predio.py -- previa  gera também imagens de conferência (pasta temporária)

As proporções são as mesmas de antes (cena/predio.ts guardava tudo em caixas): bloco de 24 x 12 m,
térreo de 3,4 m, seis andares de 3 m, corpo avançado de 1,2 m e a sacada em balanço. O que mudou é
o acabamento: vãos recuados de verdade, esquadrias com montantes, peitoris, guarda-corpo tubular,
ripado de madeira, portaria com marquise e colunas, cobertura com placas solares e caixas d'água,
árvores com galhos, arbustos, postes e bancos.

Os nomes dos materiais são o contrato com cena/predio.ts, que troca cada um pelo material do site
(mesma paleta, mesmo reflexo nos vidros). O que se repete por andar é um objeto só, copiado sem
repetir a malha: o arquivo fica pequeno e o site junta tudo por material ao carregar.
"""
import math
import os
import sys

import bpy
from mathutils import Matrix

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from blender_util import B, Peca, copia, exportar, limpar, material, opcoes, previa, raiz_do_projeto, sorteio  # noqa: E402

ANDARES = 6
TERREO = 3.4
PE_DIREITO = 3
LARGURA = 24
FUNDO = 12
ALTURA = TERREO + ANDARES * PE_DIREITO
AVANCO = 1.2
FRENTE = FUNDO / 2
FACE = FRENTE + AVANCO
# Quanto a esquadria fica para dentro do reboco
RECUO = 0.14

limpar()

# ---------- Materiais (as cores são as de cena/predio.ts) ----------
reboco = material('reboco', 0xF3F2ED, 0.93)
reboco_sombra = material('rebocoSombra', 0xE6E5DF, 0.95)
zinco = material('zinco', 0x3D434B, 0.55, 0.6)
aluminio = material('aluminio', 0xC4C7C9, 0.45, 0.7)
vidro = material('vidro', 0xD3DEEA, 0.08, 0.95)
vidro_escuro = material('vidroEscuro', 0x73879C, 0.1, 0.95)
cortina = material('cortina', 0xE9E2DF, 0.6, 0.1)
madeira = material('madeira', 0x8A6243, 0.8)
madeira_escura = material('madeiraEscura', 0x6B4A32, 0.85)
pedra = material('pedra', 0x8D8F8C, 0.9)
peitoril = material('peitoril', 0xC9C8C2, 0.7)
piso = material('piso', 0xB9B4AA, 0.85)
laje = material('laje', 0xB8B6AF, 0.95)
painel = material('painelSolar', 0x1B2A44, 0.25, 0.6)
vaso = material('vaso', 0x2F3338, 0.8)
folha = material('folha', 0x3F7A3A, 0.9)
folha_clara = material('folhaClara', 0x5C9A45, 0.9)
folha_escura = material('folhaEscura', 0x2C5C2F, 0.95)
tronco = material('tronco', 0x4F3D2E, 1)
grama = material('grama', 0x6A9453, 1)
calcada = material('calcada', 0xCFCDC6, 0.95)
base = material('base', 0x1C2630, 0.6)
luz = material('luz', 0xFFF1D0, 0.6, emissao=0xFFD58A, forca=1.5)

sorte = sorteio(304)


# ---------- Esquadrias ----------
def janela(x, y, z, folhas, altura, giro=0.0, porta=False):
    return dict(x=x, y=y, z=z, folhas=folhas, altura=altura, giro=giro, porta=porta)


def no_vao(j, u, v, w):
    """Ponto medido no vão: u ao longo da largura, v para cima, w para fora da parede."""
    c, s = math.cos(j['giro']), math.sin(j['giro'])
    return (j['x'] + u * c + w * s, j['y'] + v, j['z'] - u * s + w * c)


def caixa_no_vao(peca, mat, j, u0, u1, v0, v1, w0, w1, leva=None, **mais):
    a, b = no_vao(j, u0, v0, w0), no_vao(j, u1, v1, w1)
    if leva:
        a, b = leva(a), leva(b)
    peca.caixa(mat, a[0], b[0], a[1], b[1], a[2], b[2], **mais)


def esquadria(peca, j):
    """Moldura de alumínio, montantes entre as folhas e o peitoril de pedra, tudo dentro do vão."""
    largura = sum(j['folhas'])
    meia, alto = largura / 2, j['altura']
    fundo, frente = -RECUO, -RECUO + 0.07
    caixa_no_vao(peca, aluminio, j, -meia, meia, 0, 0.05, fundo, frente)
    caixa_no_vao(peca, aluminio, j, -meia, meia, alto - 0.05, alto, fundo, frente)
    caixa_no_vao(peca, aluminio, j, -meia, -meia + 0.05, 0.05, alto - 0.05, fundo, frente)
    caixa_no_vao(peca, aluminio, j, meia - 0.05, meia, 0.05, alto - 0.05, fundo, frente)
    cursor = -meia
    for folha_atual in j['folhas'][:-1]:
        cursor += folha_atual
        caixa_no_vao(peca, aluminio, j, cursor - 0.022, cursor + 0.022, 0.05, alto - 0.05, fundo, frente - 0.008)
    if j['porta']:
        # Puxador da folha de correr
        caixa_no_vao(peca, zinco, j, -meia + j['folhas'][0] - 0.08, -meia + j['folhas'][0] - 0.06, alto * 0.38, alto * 0.52, frente - 0.01, frente + 0.025)
    else:
        caixa_no_vao(peca, peitoril, j, -meia - 0.05, meia + 0.05, -0.06, 0.0, fundo, 0.045, chanfro=0.008)


def vao(cortes, j, leva):
    """O buraco que a janela abre no reboco."""
    meia = sum(j['folhas']) / 2
    caixa_no_vao(cortes, reboco, j, -meia, meia, 0, j['altura'], -RECUO, 0.3, leva=leva)


def panos(vidros, j, leva):
    """As folhas de vidro. Uma em cada quatro tem a cortina fechada, como na foto."""
    cursor = -sum(j['folhas']) / 2
    fora = leva(no_vao(j, 0, 0, 1))
    dentro = leva(no_vao(j, 0, 0, 0))
    para = tuple(a - b for a, b in zip(fora, dentro))
    for folha_atual in j['folhas']:
        mat = cortina if sorte.random() < 0.26 else vidro_escuro if sorte.random() < 0.5 else vidro
        w = -RECUO + 0.03
        cantos = [(cursor + 0.03, 0.03), (cursor + folha_atual - 0.03, 0.03), (cursor + folha_atual - 0.03, j['altura'] - 0.03), (cursor + 0.03, j['altura'] - 0.03)]
        vidros.quadro(mat, [leva(no_vao(j, u, v, w)) for u, v in cantos], para)
        cursor += folha_atual


# ---------- O que se repete em cada andar de cada ponta ----------
# As medidas são as do módulo visto na foto, do eixo do prédio até a ponta direita
JANELAS = [
    janela(2.6, 0.95, FRENTE, [1.05, 0.65], 1.5),
    janela(6.65, 0.9, FACE, [0.6, 1.15, 0.9], 1.6),
    janela(8.3, 0.02, FRENTE + 0.62, [1], 2.4, math.pi / 2, porta=True),
    janela(9.35, 0.02, FRENTE, [0.75, 0.75], 2.3, porta=True),
    janela(10.65, 1.35, FRENTE, [0.9], 0.8),
]
JANELA_LATERAL = janela(0, 0, 0, [1.05, 0.65], 1.5)

andar = Peca('andar')
for j in JANELAS:
    esquadria(andar, j)
# Faixa da laje no plano recuado
andar.caixa(reboco_sombra, 0, 5, -0.2, -0.06, FRENTE, FRENTE + 0.035)
# Sacada em balanço: laje, reforço por baixo, mureta cega com capa de pedra e corrimão tubular
andar.caixa(reboco, 8, 12.05, -0.18, 0, FRENTE, FACE + 0.8, chanfro=0.02)
andar.caixa(reboco_sombra, 8.1, 11.95, -0.42, -0.18, FRENTE, FACE + 0.35, chanfro=0.02)
andar.caixa(piso, 8.12, 11.93, 0, 0.012, FRENTE, FACE + 0.68)
andar.caixa(reboco, 8, 12.05, -0.3, 0.85, FACE + 0.68, FACE + 0.8, chanfro=0.015)
andar.caixa(reboco, 8, 8.12, -0.3, 0.85, FACE, FACE + 0.7, chanfro=0.015)
andar.caixa(reboco, 11.93, 12.05, -0.3, 0.85, FACE, FACE + 0.7, chanfro=0.015)
andar.caixa(peitoril, 7.98, 12.07, 0.85, 0.88, FACE + 0.66, FACE + 0.82, chanfro=0.006)
andar.caixa(peitoril, 7.98, 8.14, 0.85, 0.88, FACE, FACE + 0.66, chanfro=0.006)
andar.caixa(peitoril, 11.91, 12.07, 0.85, 0.88, FACE, FACE + 0.66, chanfro=0.006)
corrimao = 1.03
andar.tubo(aluminio, (8.06, corrimao, FACE + 0.74), (11.99, corrimao, FACE + 0.74), 0.022, lados=8)
andar.tubo(aluminio, (8.06, corrimao, FACE + 0.02), (8.06, corrimao, FACE + 0.74), 0.022, lados=8)
andar.tubo(aluminio, (11.99, corrimao, FACE + 0.02), (11.99, corrimao, FACE + 0.74), 0.022, lados=8)
for i in range(7):
    x = 8.06 + i * (11.99 - 8.06) / 6
    andar.tubo(aluminio, (x, 0.88, FACE + 0.74), (x, corrimao, FACE + 0.74), 0.012, lados=6)
for x in (8.06, 11.99):
    andar.tubo(aluminio, (x, 0.88, FACE + 0.36), (x, corrimao, FACE + 0.36), 0.012, lados=6)
# Arandela no fundo da sacada
andar.caixa(zinco, 10.05, 10.17, 2.0, 2.16, FRENTE, FRENTE + 0.07, chanfro=0.01)
andar.caixa(luz, 10.07, 10.15, 1.985, 2.0, FRENTE + 0.01, FRENTE + 0.06)
andar = andar.finalizar()

lateral = Peca('janelaLateral')
esquadria(lateral, JANELA_LATERAL)
lateral = lateral.finalizar()

# ---------- A casca de reboco, com os vãos abertos ----------
casca = Peca('casca')
cortes = Peca('cortes')
vidros = Peca('vidros')

# Três vasos de sacada, para não serem todos iguais
VASOS = []
for i, (mat, alto) in enumerate(((folha, 0.62), (folha_clara, 0.85), (folha_escura, 0.5))):
    molde = Peca(f'vaso{i}')
    molde.torno(vaso, 0, 0, [(0.0, 0.0), (0.11, 0.0), (0.16, 0.34), (0.13, 0.34), (0.0, 0.3)], lados=10)
    molde.esfera(mat, 0, 0.34 + alto * 0.5, 0, 0.25, alto * 0.6, 0.23, detalhe=2, relevo=0.22, grao=2.2, semente=i * 4.1)
    molde.esfera(mat, 0.06, 0.34 + alto * 0.95, -0.03, 0.17, 0.2, 0.16, detalhe=2, relevo=0.2, grao=2.5, semente=i + 7.3)
    molde.esfera(mat, -0.1, 0.34 + alto * 0.55, 0.08, 0.16, 0.22, 0.15, detalhe=2, relevo=0.2, grao=2.5, semente=i + 2.9)
    VASOS.append(molde.finalizar(quina=80))
plantas = 0
casca.caixa(reboco, -LARGURA / 2, LARGURA / 2, 0, ALTURA, -FUNDO / 2, FUNDO / 2, chanfro=0.03)

PONTAS = [(1, 1), (-1, 1), (-1, -1), (1, -1)]
numero = 0
for sx, sz in PONTAS:
    # Corpo avançado e pilar da ponta, do chão até acima da cobertura
    for x0, x1 in ((5, 8.3), (11.4, 12)):
        casca.caixa(reboco, sx * x0, sx * x1, 0, ALTURA + 0.45, sz * (FRENTE - 0.1), sz * FACE, chanfro=0.03)
    for n in range(ANDARES):
        nivel = TERREO + n * PE_DIREITO

        def leva(p, sx=sx, sz=sz, nivel=nivel):
            return (sx * p[0], p[1] + nivel, sz * p[2])

        numero += 1
        copia(andar, f'andar.{numero:02d}', y=nivel, escala=(sx, 1, sz))
        for j in JANELAS:
            vao(cortes, j, leva)
            panos(vidros, j, leva)
        # Vasos no piso da sacada, em alguns andares: a folhagem aparece por cima da mureta
        for x in (8.55, 10.3, 11.5):
            if sorte.random() < 0.45:
                px, py, pz = leva((x, 0.012, FACE + 0.42))
                plantas += 1
                copia(VASOS[int(sorte.random() * 3)], f'vaso.{plantas:02d}', x=px, y=py, z=pz, giro=sorte.random() * 6.28)

# Laterais: duas janelas por andar
numero = 0
for n in range(ANDARES):
    nivel = TERREO + n * PE_DIREITO
    for lado in (1, -1):
        for z in (-3, 3):
            j = dict(JANELA_LATERAL, x=lado * LARGURA / 2, y=nivel + 0.95, z=z, giro=lado * math.pi / 2)
            numero += 1
            copia(lateral, f'janelaLateral.{numero:02d}', x=j['x'], y=j['y'], z=j['z'], giro=j['giro'])
            vao(cortes, j, lambda p: p)
            panos(vidros, j, lambda p: p)
        # Faixa da laje nas laterais
        casca.caixa(reboco_sombra, lado * (LARGURA / 2), lado * (LARGURA / 2 + 0.035), nivel - 0.2, nivel - 0.06, -FRENTE + 0.4, FRENTE - 0.4)

# Portaria: o pano de vidro fica recuado no reboco, na frente e nos fundos
for sz in (1, -1):
    cortes.caixa(reboco, -3, 3, 0.16, 2.9, sz * (FRENTE - 0.28), sz * (FRENTE + 0.3))
    for i in range(6):
        x0 = -3 + i
        mat = vidro if i in (2, 3) else vidro_escuro
        vidros.quadro(mat, [(x0, 0.16, sz * (FRENTE - 0.2)), (x0 + 1, 0.16, sz * (FRENTE - 0.2)), (x0 + 1, 2.9, sz * (FRENTE - 0.2)), (x0, 2.9, sz * (FRENTE - 0.2))], (0, 0, sz))

casca.finalizar(cortes=cortes)
vidros.finalizar()
# Os moldes ficaram no chão só para serem copiados
for molde in [andar, lateral, *VASOS]:
    bpy.data.objects.remove(molde)

# ---------- Térreo ----------
terreo = Peca('terreo')
# Soco de pedra e ripado de madeira no corpo avançado
terreo.caixa(pedra, 3.3, 12.03, 0, 0.5, FRENTE, FACE + 0.05, chanfro=0.02)
terreo.caixa(madeira_escura, 5.25, 8.05, 0.5, TERREO - 0.5, FACE, FACE + 0.02)
for i in range(28):
    x = 5.27 + i * 0.1
    terreo.caixa(madeira, x, x + 0.06, 0.5, TERREO - 0.5, FACE + 0.02, FACE + 0.065, chanfro=0.006)
terreo.caixa(zinco, 5.2, 8.1, TERREO - 0.5, TERREO - 0.44, FACE, FACE + 0.08)
# Faixa que separa o térreo dos andares
terreo.caixa(reboco_sombra, 0, 5, TERREO - 0.2, TERREO - 0.06, FRENTE, FRENTE + 0.035)
# Vaso grande ao pé do ripado
terreo.caixa(vaso, 4.0, 4.7, 0.0, 0.55, FRENTE + 0.25, FRENTE + 0.95, chanfro=0.03)
terreo.esfera(folha_escura, 4.35, 0.85, FRENTE + 0.6, 0.42, 0.38, 0.42, detalhe=3, relevo=0.3, grao=1.8, semente=3)
terreo = terreo.finalizar()
for i, (sx, sz) in enumerate(PONTAS[1:], 2):
    copia(terreo, f'terreo.{i:02d}', escala=(sx, 1, sz))

portaria = Peca('portaria')
# Patamar com um degrau, montantes do pano de vidro, porta dupla e a marquise sobre duas colunas
portaria.caixa(pedra, -3.3, 3.3, 0, 0.16, FRENTE - 0.25, FRENTE + 2.3, chanfro=0.015)
portaria.caixa(pedra, -2.6, 2.6, 0, 0.08, FRENTE + 2.3, FRENTE + 2.65, chanfro=0.015)
for x in (-3, -2, -1, 0, 1, 2, 3):
    largura = 0.035 if x else 0.02
    portaria.caixa(aluminio, x - largura, x + largura, 0.16, 2.9, FRENTE - 0.23, FRENTE - 0.15)
portaria.caixa(aluminio, -3, 3, 2.25, 2.31, FRENTE - 0.23, FRENTE - 0.15)
portaria.caixa(aluminio, -3, 3, 0.16, 0.22, FRENTE - 0.23, FRENTE - 0.15)
for x in (-0.09, 0.09):
    portaria.tubo(zinco, (x, 0.95, FRENTE - 0.1), (x, 1.55, FRENTE - 0.1), 0.014, lados=8)
portaria.caixa(zinco, -3.6, 3.6, 2.9, 3.08, FRENTE - 0.02, FRENTE + 2.2, chanfro=0.02)
portaria.caixa(madeira, -3.45, 3.45, 2.86, 2.9, FRENTE, FRENTE + 2.05)
for x in (-3.25, 3.25):
    portaria.cilindro(zinco, x, FRENTE + 1.95, 0.06, 0.16, 2.9, lados=12)
    # Vaso redondo ao lado de cada coluna
    portaria.torno(vaso, x * 0.8, FRENTE + 1.75, [(0.0, 0.16), (0.2, 0.16), (0.3, 0.66), (0.26, 0.66), (0.0, 0.6)], lados=14)
    portaria.esfera(folha, x * 0.8, 0.98, FRENTE + 1.75, 0.36, 0.36, 0.36, detalhe=3, relevo=0.32, grao=2, semente=x)
# Luz embutida na marquise
for x in (-2, 0, 2):
    portaria.cilindro(luz, x, FRENTE + 1.1, 0.07, 2.845, 2.86, lados=10)
portaria = portaria.finalizar()
copia(portaria, 'portaria.02', escala=(-1, 1, -1))

# ---------- Cobertura ----------
cobertura = Peca('cobertura')
# Rufo de zinco em volta, com beiral curto, e a laje impermeabilizada no meio
borda = 0.25
for x0, x1, z0, z1 in (
    (-LARGURA / 2 - borda, LARGURA / 2 + borda, FRENTE - 0.15, FRENTE + borda),
    (-LARGURA / 2 - borda, LARGURA / 2 + borda, -FRENTE - borda, -FRENTE + 0.15),
    (-LARGURA / 2 - borda, -LARGURA / 2 + 0.15, -FRENTE + 0.15, FRENTE - 0.15),
    (LARGURA / 2 - 0.15, LARGURA / 2 + borda, -FRENTE + 0.15, FRENTE - 0.15),
):
    cobertura.caixa(zinco, x0, x1, ALTURA, ALTURA + 0.2, z0, z1, chanfro=0.025)
cobertura.caixa(laje, -LARGURA / 2 + 0.1, LARGURA / 2 - 0.1, ALTURA, ALTURA + 0.06, -FRENTE + 0.1, FRENTE - 0.1)
for sx, sz in PONTAS:
    cobertura.caixa(zinco, sx * 4.85, sx * 8.45, ALTURA + 0.45, ALTURA + 0.63, sz * (FRENTE - 0.1), sz * (FACE + 0.2), chanfro=0.025)
    cobertura.caixa(zinco, sx * 11.25, sx * 12.15, ALTURA + 0.45, ALTURA + 0.63, sz * (FRENTE - 0.1), sz * (FACE + 0.2), chanfro=0.025)
# Casa de máquinas, com porta e venezianas
cobertura.caixa(reboco_sombra, -3, 3, ALTURA + 0.06, ALTURA + 2.4, -2.2, 2.2, chanfro=0.03)
cobertura.caixa(zinco, -3.15, 3.15, ALTURA + 2.4, ALTURA + 2.55, -2.35, 2.35, chanfro=0.025)
cobertura.caixa(zinco, 3.0, 3.03, ALTURA + 0.06, ALTURA + 2.05, -0.5, 0.5)
for lado_z in (1, -1):
    for i in range(7):
        y = ALTURA + 1.2 + i * 0.12
        cobertura.caixa(aluminio, -1.1, 1.1, y, y + 0.07, lado_z * 2.2, lado_z * 2.24)
# Caixas d'água sobre a casa de máquinas
for x in (-1.5, 1.5):
    cobertura.torno(reboco, x, 0, [(0.0, ALTURA + 2.55), (0.95, ALTURA + 2.55), (1.0, ALTURA + 2.62), (1.0, ALTURA + 3.55), (0.93, ALTURA + 3.68), (0.5, ALTURA + 3.82), (0.0, ALTURA + 3.86)], lados=28)
    cobertura.cilindro(zinco, x, 0, 0.22, ALTURA + 3.82, ALTURA + 3.9, lados=12)
cobertura.tubo(aluminio, (2.7, ALTURA + 2.55, -1.9), (2.7, ALTURA + 5.2, -1.9), 0.025, lados=6)
# Placas solares, em duas fileiras de cada lado, inclinadas para a frente (a face da manhã)
for lado in (1, -1):
    for fileira, z in enumerate((2.6, -0.4, -3.4)):
        eixo = B(lado * 7.6, ALTURA + 0.5, z)
        tomba = Matrix.Translation(eixo) @ Matrix.Rotation(math.radians(14), 4, 'X') @ Matrix.Translation(-eixo)
        for i in range(5):
            x = lado * 7.6 + (i - 2) * 1.12
            cobertura.caixa(aluminio, x - 0.54, x + 0.54, ALTURA + 0.47, ALTURA + 0.5, z - 0.9, z + 0.9, matriz=tomba)
            cobertura.caixa(painel, x - 0.51, x + 0.51, ALTURA + 0.5, ALTURA + 0.515, z - 0.87, z + 0.87, matriz=tomba)
        for x in (lado * 7.6 - 2.5, lado * 7.6 + 2.5):
            cobertura.caixa(aluminio, x - 0.03, x + 0.03, ALTURA + 0.06, ALTURA + 0.68, z - 0.78, z - 0.72)
            cobertura.caixa(aluminio, x - 0.03, x + 0.03, ALTURA + 0.06, ALTURA + 0.3, z + 0.72, z + 0.78)
cobertura.finalizar()

# ---------- O terreno da maquete ----------
terreno = Peca('terreno')
RAIO = 31
lados = 96
aro_de_cima = [(RAIO - 0.12) * math.cos(2 * math.pi * i / lados) for i in range(lados)], [(RAIO - 0.12) * math.sin(2 * math.pi * i / lados) for i in range(lados)]
terreno.malha(grama, [(aro_de_cima[0][i], 0, aro_de_cima[1][i]) for i in range(lados)], [list(range(lados))[::-1]], conferir=False)
terreno.uv_de_cima(grama, 2 * RAIO)
terreno.torno(base, 0, 0, [(0.0, -1.4), (RAIO - 0.1, -1.4), (RAIO, -1.3), (RAIO, -0.12), (RAIO - 0.12, 0.0)], lados=lados)
for lado in (1, -1):
    # Calçada da rua, com meio-fio, e o caminho até a portaria
    terreno.caixa(calcada, -27, 27, 0, 0.07, lado * 12.2, lado * 14.6, chanfro=0.015)
    terreno.caixa(pedra, -27.05, 27.05, 0, 0.1, lado * 14.6, lado * 14.78, chanfro=0.015)
    terreno.caixa(calcada, -1.7, 1.7, 0, 0.07, lado * (FRENTE + 2.6), lado * 12.2, chanfro=0.015)
    for x in (-1.78, 1.78):
        terreno.caixa(pedra, x - 0.07, x + 0.07, 0, 0.1, lado * (FRENTE + 2.7), lado * 12.2, chanfro=0.012)
    # Juntas do piso do caminho
    for i in range(1, 6):
        z = lado * (FRENTE + 2.6 + i * 0.6)
        terreno.caixa(pedra, -1.68, 1.68, 0.066, 0.072, z - 0.012, z + 0.012)
terreno = terreno.finalizar()

# Cerca viva: um pano aparado, com a superfície irregular de folhagem
cerca = Peca('cercaViva')
for i in range(6):
    x0 = -5.5 + i * 11 / 6
    cerca.macia(folha, x0 - 0.05, x0 + 11 / 6 + 0.05, 0, 0.74 + 0.05 * math.sin(i * 2.1), -0.42, 0.42, raio=0.2, gomos=2, miolo=3, ondas=0.1, semente=i * 3.7)
cerca = cerca.finalizar()
numero = 0
for lado in (1, -1):
    for x in (-9, 9):
        numero += 1
        copia(cerca, f'cercaViva.{numero:02d}', x=x, z=lado * 10.4, giro=0 if lado * x > 0 else math.pi)
bpy.data.objects.remove(cerca)

# Arbustos: três moldes, espalhados pelo gramado
moldes = []
for i, (mat, achatado) in enumerate(((folha_clara, 0.8), (folha_escura, 0.95), (folha, 0.7))):
    arbusto = Peca(f'arbusto{i}')
    arbusto.esfera(mat, 0, 0.42 * achatado, 0, 0.6, 0.55 * achatado, 0.6, detalhe=3, relevo=0.38, grao=1.9, semente=i * 5.3)
    arbusto.esfera(mat, 0.32, 0.3, 0.2, 0.36, 0.34, 0.36, detalhe=2, relevo=0.3, grao=2.3, semente=i + 9)
    moldes.append(arbusto.finalizar(quina=80))
sorte_do_jardim = sorteio(12)
ARBUSTOS = [
    (-12.9, 7.3), (-12.9, 4.6), (-13.0, -4.8), (-12.9, -7.4), (12.9, 7.2), (13.0, 4.4), (12.9, -4.6), (12.9, -7.5),
    (-3.1, 10.2), (3.1, 10.2), (-3.1, -10.2), (3.1, -10.2), (-16.5, 10.6), (16.8, 10.4), (-16.4, -10.5), (16.6, -10.6),
    (-2.6, 15.8), (2.9, 16.1), (-2.8, -15.9), (2.5, -16.2), (-13.0, 0.9), (13.0, -0.8),
]
for i, (x, z) in enumerate(ARBUSTOS):
    porte = 0.75 + sorte_do_jardim.random() * 0.7
    copia(moldes[i % 3], f'arbusto.{i:02d}', x=x, z=z, giro=sorte_do_jardim.random() * 6.28, escala=(porte, porte * (0.85 + sorte_do_jardim.random() * 0.3), porte))
for molde in moldes:
    bpy.data.objects.remove(molde)

# Árvores: dois moldes, com tronco que se abre em galhos e a copa em tufos de três verdes
moldes = []
for i in range(2):
    s = sorteio(40 + i)
    arvore = Peca(f'arvore{i}')
    arvore.torno(tronco, 0, 0, [(0.36, 0.0), (0.27, 0.25), (0.22, 1.2), (0.19, 2.9), (0.0, 3.3)], lados=9)
    for g in range(4):
        angulo = g * 1.57 + s.random() * 0.8
        alcance = 0.9 + s.random() * 0.7
        arvore.tubo(tronco, (0, 2.2 + g * 0.18, 0), (math.cos(angulo) * alcance, 3.7 + s.random() * 0.7, math.sin(angulo) * alcance), 0.11, lados=6, raio_final=0.04)
    for t in range(11):
        mat = (folha_clara, folha, folha_escura)[t % 3]
        raio = 0.85 + s.random() * 0.75
        angulo, longe = s.random() * 6.28, s.random() ** 0.6 * 1.75
        # Os tufos claros ficam por cima, onde bate o sol; os escuros, por baixo
        alto = 3.4 + (2.6 if t % 3 == 0 else 1.7 if t % 3 == 1 else 0.9) * (0.55 + 0.45 * s.random()) * (1 - longe / 3.2)
        arvore.esfera(mat, math.cos(angulo) * longe, alto, math.sin(angulo) * longe, raio, raio * 0.78, raio, detalhe=3, relevo=0.42, grao=1.7, semente=i * 11 + t * 2.3)
    moldes.append(arvore.finalizar(quina=80))
ARVORES = [(-19, 11, 1.25), (20, 9.5, 1), (-22, -8, 1.1), (18.5, -11, 1.3), (-24, 1.5, 0.9), (24.5, -1, 0.95)]
for i, (x, z, porte) in enumerate(ARVORES):
    copia(moldes[i % 2], f'arvore.{i:02d}', x=x, z=z, giro=i * 1.9, escala=(porte, porte, porte))
for molde in moldes:
    bpy.data.objects.remove(molde)

# Postes de jardim e bancos
poste = Peca('poste')
poste.cilindro(zinco, 0, 0, 0.09, 0, 0.12, lados=10)
poste.tubo(zinco, (0, 0.1, 0), (0, 3.1, 0), 0.045, lados=8, raio_final=0.035)
poste.tubo(zinco, (0, 3.08, 0), (0.55, 3.2, 0), 0.03, lados=6)
poste.caixa(zinco, 0.4, 0.8, 3.17, 3.23, -0.09, 0.09, chanfro=0.015)
poste.caixa(luz, 0.45, 0.75, 3.155, 3.17, -0.06, 0.06)
poste = poste.finalizar()
POSTES = [(-2.3, 10.6, 0), (2.3, 10.6, math.pi), (-2.3, -10.6, 0), (2.3, -10.6, math.pi), (-15, 12.6, -math.pi / 2), (15, 12.6, -math.pi / 2), (-15, -12.6, math.pi / 2), (15, -12.6, math.pi / 2)]
for i, (x, z, giro) in enumerate(POSTES):
    copia(poste, f'poste.{i:02d}', x=x, z=z, giro=giro)
bpy.data.objects.remove(poste)

banco = Peca('banco')
for i in range(4):
    z = -0.2 + i * 0.13
    banco.caixa(madeira, -0.8, 0.8, 0.42, 0.455, z, z + 0.1, chanfro=0.008)
for i in range(2):
    banco.caixa(madeira, -0.8, 0.8, 0.6 + i * 0.13, 0.7 + i * 0.13, -0.27, -0.235, chanfro=0.008)
for x in (-0.62, 0.62):
    banco.caixa(zinco, x - 0.025, x + 0.025, 0, 0.42, -0.2, 0.28, chanfro=0.006)
    banco.caixa(zinco, x - 0.025, x + 0.025, 0.42, 0.86, -0.29, -0.25, chanfro=0.006)
banco = banco.finalizar()
for i, (x, z, giro) in enumerate([(-6.5, 13.2, 0), (6.5, 13.2, 0), (-6.5, -13.2, math.pi), (6.5, -13.2, math.pi)]):
    copia(banco, f'banco.{i:02d}', x=x, z=z, giro=giro)
bpy.data.objects.remove(banco)

exportar(os.path.join(raiz_do_projeto(), 'public', 'modelos', 'predio.glb'))

if 'previa' in opcoes():
    pasta = os.environ.get('PREVIA', '/tmp')
    previa(os.path.join(pasta, 'predio-longe.png'), (42, 22, 52), (0, ALTURA * 0.45, 0), lente=50)
    previa(os.path.join(pasta, 'predio-perto.png'), (12, 9.5, 19), (7, 8.6, 6), lente=40)
    previa(os.path.join(pasta, 'predio-terreo.png'), (4, 2.6, 19), (2, 2.2, 6), lente=40)
