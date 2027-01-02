"""
Os móveis do apartamento por dentro, modelados no Blender e exportados para public/modelos/moveis.glb.

    blender -b -P scripts/moveis.py            gera o GLB
    blender -b -P scripts/moveis.py -- previa  gera também uma imagem de conferência (pasta temporária)

Cada móvel é um nó do GLB, pousado na origem: o piso é y = 0 e a frente do móvel olha para +z.
Quem encosta na parede (cama, criado-mudo, aparador, vaso sanitário, geladeira, lavadora) tem a
parede em z = 0. cena/apartamento.ts procura cada nó pelo nome e o põe no cômodo, com as medidas
da planta. O que muda de tamanho com a planta (paredes, bancadas, armários, tapetes) continua no código.

Os nomes dos materiais também são contrato: o site troca cada um pelo material dele, e usa
`colcha` e `estofado` para dar a cor de cada cama e de cada poltrona.
"""
import math
import os
import sys

import bpy
from mathutils import Matrix

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from blender_util import B, Peca, exportar, girar, limpar, material, opcoes, previa, raiz_do_projeto, sorteio  # noqa: E402

# Altura do corte da maquete: nada passa daqui (cena/apartamento.ts)
CORTE = 1.25

limpar()

# ---------- Materiais (as cores são as de cena/apartamento.ts) ----------
madeira = material('madeira', 0xB48A62, 0.6)
madeira_escura = material('madeiraEscura', 0x7A5A41, 0.6)
branco = material('branco', 0xFBFAF7, 0.5)
louca = material('louca', 0xFFFFFF, 0.2)
grafite = material('grafite', 0x2A323B, 0.5)
aco = material('aco', 0xBFC4C9, 0.3, 0.8)
tecido_sofa = material('tecidoSofa', 0x71866F, 0.95)
tecido_claro = material('tecidoClaro', 0xECE6DA, 0.95)
tecido_ambar = material('tecidoAmbar', 0xE2A544, 0.95)
cortina = material('cortina', 0xF0EBE0, 1)
tela = material('tela', 0x11161C, 0.15, 0.4)
folha = material('folha', 0x3F7A45, 0.9)
folha_clara = material('folhaClara', 0x5E9A52, 0.9)
vaso = material('vaso', 0xD8D2C5, 0.8)
terra = material('terra', 0x4A3A2C, 1)
luz = material('luz', 0xFFF1D0, 0.6, emissao=0xFFD58A, forca=0.9)
azul = material('azul', 0x7E93A6, 0.95)
terracota = material('terracota', 0xC78F6A, 0.95)
# Trocados pelo site em cada cópia: a colcha de cada quarto, o estofado de cada poltrona
colcha = material('colcha', 0x7E93A6, 0.95)
estofado = material('estofado', 0xECE6DA, 0.95)

pecas = []


def peca(nome):
    nova = Peca(nome)
    pecas.append(nova)
    return nova


def pes(p, mat, cantos, alto, raio=0.02, abre=0.0):
    """Pés torneados, um em cada canto; `abre` afasta a ponta de baixo, como pé palito."""
    for x, z in cantos:
        sx, sz = (1 if x > 0 else -1), (1 if z > 0 else -1)
        p.tubo(mat, (x + sx * abre, 0, z + sz * abre), (x, alto, z), raio * 0.7, lados=8, raio_final=raio)


def folhagem(p, x, y, z, porte, semente, folhas=16):
    """Planta de folhas largas: hastes que saem do vaso e uma folha na ponta de cada uma."""
    s = sorteio(semente)
    for i in range(folhas):
        angulo = i * 2.4 + s.random() * 0.5
        alto = (0.25 + 0.75 * (i / folhas) + 0.1 * s.random()) * porte
        longe = (0.32 - 0.2 * (i / folhas) + 0.06 * s.random()) * porte
        ponta = (x + math.cos(angulo) * longe, y + alto, z + math.sin(angulo) * longe)
        p.tubo(terra, (x, y, z), ponta, 0.008 * porte, lados=5, raio_final=0.005 * porte)
        comprida = (0.17 + 0.05 * s.random()) * porte
        # A folha nasce deitada ao longo de x, inclina para cima e vira para fora do vaso
        matriz = girar(ponta, 'y', -math.degrees(angulo)) @ girar(ponta, 'z', 28 + 30 * (i / folhas))
        p.esfera(folha if i % 3 else folha_clara, ponta[0] + comprida * 0.8, ponta[1], ponta[2], comprida, 0.012 * porte, comprida * 0.52, detalhe=2, matriz=matriz)


# ---------- Sala ----------
# Sofá com chaise, na posição em que fica na sala: encosto do lado +x, chaise do lado -z
p = peca('sofa')
pes(p, madeira_escura, [(-0.74, -0.82), (0.74, -0.82), (0.74, 0.82), (-0.1, 0.82), (-0.74, -0.33)], 0.1, 0.022)
p.macia(tecido_sofa, -0.175, 0.825, 0.09, 0.36, -0.9, 0.9, raio=0.05)
p.macia(tecido_sofa, -0.825, 0.825, 0.09, 0.36, -0.9, -0.25, raio=0.05)
p.macia(tecido_sofa, 0.585, 0.825, 0.3, 0.84, -0.9, 0.9, raio=0.09)
p.macia(tecido_sofa, -0.175, 0.825, 0.3, 0.62, 0.69, 0.9, raio=0.08)
# Assentos e encostos soltos, cheios como espuma
p.macia(tecido_sofa, -0.81, 0.58, 0.35, 0.5, -0.885, -0.265, raio=0.055, estufa=0.03, miolo=4)
p.macia(tecido_sofa, -0.16, 0.58, 0.35, 0.5, -0.255, 0.215, raio=0.055, estufa=0.03, miolo=3)
p.macia(tecido_sofa, -0.16, 0.58, 0.35, 0.5, 0.225, 0.69, raio=0.055, estufa=0.03, miolo=3)
for z in (-0.86, -0.25, 0.23):
    centro = (0.5, 0.5, z + 0.22)
    p.macia(tecido_sofa, 0.36, 0.56, 0.47, 0.84, z, z + 0.45, raio=0.085, matriz=girar(centro, 'z', 9))

p = peca('sofaEnfeite')
p.macia(tecido_ambar, 0.2, 0.36, 0.5, 0.84, -0.8, -0.42, raio=0.075, matriz=girar((0.3, 0.5, -0.6), 'z', 16))
p.macia(tecido_claro, 0.2, 0.36, 0.5, 0.82, 0.27, 0.63, raio=0.075, matriz=girar((0.3, 0.5, 0.45), 'z', 16))
# Manta dobrada na ponta da chaise
p.macia(tecido_ambar, -0.74, -0.24, 0.5, 0.535, -0.86, -0.3, raio=0.016, ondas=0.006, miolo=3)

p = peca('poltrona')
pes(p, madeira_escura, [(-0.3, -0.3), (0.3, -0.3), (0.3, 0.3), (-0.3, 0.3)], 0.13, 0.022, abre=0.02)
p.macia(estofado, -0.38, 0.38, 0.12, 0.4, -0.38, 0.38, raio=0.08)
p.macia(estofado, -0.38, 0.38, 0.3, 0.86, -0.38, -0.21, raio=0.085, matriz=girar((0, 0.3, -0.3), 'x', -7))
for sx in (-1, 1):
    p.macia(estofado, sx * 0.24, sx * 0.38, 0.3, 0.62, -0.36, 0.38, raio=0.068)
p.macia(tecido_claro, -0.25, 0.25, 0.37, 0.51, -0.22, 0.36, raio=0.06, estufa=0.03)

# Poltrona de varanda: armação de madeira com almofadas soltas
p = peca('poltronaVaranda')
for sx in (-1, 1):
    p.caixa(madeira, sx * 0.33, sx * 0.38, 0, 0.58, -0.38, -0.33, chanfro=0.008)
    p.caixa(madeira, sx * 0.33, sx * 0.38, 0, 0.58, 0.33, 0.38, chanfro=0.008)
    p.caixa(madeira, sx * 0.31, sx * 0.4, 0.58, 0.62, -0.4, 0.4, chanfro=0.01)
    p.caixa(madeira, sx * 0.33, sx * 0.38, 0.22, 0.27, -0.33, 0.33, chanfro=0.006)
p.caixa(madeira, -0.33, 0.33, 0.22, 0.27, -0.38, 0.38, chanfro=0.006)
for i in range(5):
    x = -0.28 + i * 0.14
    p.caixa(madeira, x - 0.03, x + 0.03, 0.27, 0.84, -0.39, -0.36, chanfro=0.006, matriz=girar((0, 0.27, -0.37), 'x', -8))
p.caixa(madeira, -0.36, 0.36, 0.8, 0.86, -0.4, -0.355, chanfro=0.008, matriz=girar((0, 0.27, -0.37), 'x', -8))
p.macia(tecido_claro, -0.31, 0.31, 0.27, 0.41, -0.3, 0.36, raio=0.055, estufa=0.03)
p.macia(tecido_claro, -0.3, 0.3, 0.4, 0.8, -0.34, -0.2, raio=0.06, matriz=girar((0, 0.4, -0.27), 'x', -8))

# Rack e TV, encostados na parede da esquerda (x = 0)
p = peca('rack')
pes(p, grafite, [(0.11, -0.8), (0.41, -0.8), (0.41, 0.8), (0.11, 0.8)], 0.16, 0.016)
p.caixa(madeira, 0.06, 0.46, 0.16, 0.5, -0.9, 0.9, chanfro=0.012)
for z in (-0.3, 0.3):
    p.caixa(madeira_escura, 0.457, 0.463, 0.18, 0.48, z - 0.006, z + 0.006)
for z in (-0.6, 0.0, 0.6):
    p.caixa(grafite, 0.46, 0.47, 0.44, 0.455, z - 0.06, z + 0.06)
p.caixa(grafite, 0.065, 0.1, 0.62, CORTE - 0.02, -0.66, 0.66, chanfro=0.008)
p.caixa(tela, 0.1, 0.106, 0.645, CORTE - 0.045, -0.635, 0.635)

p = peca('rackEnfeite')
for i, (mat, alto) in enumerate(((terracota, 0.24), (tecido_claro, 0.2), (azul, 0.22))):
    z = -0.84 + i * 0.045
    p.caixa(mat, 0.14, 0.36 - i * 0.02, 0.5, 0.5 + alto, z, z + 0.038, chanfro=0.004)
p.torno(tecido_ambar, 0.26, 0.8, [(0.0, 0.5), (0.05, 0.5), (0.085, 0.58), (0.06, 0.67), (0.035, 0.7), (0.04, 0.72), (0.0, 0.7)], lados=16)

p = peca('mesaCentro')
p.caixa(madeira, -0.325, 0.325, 0.32, 0.36, -0.4, 0.4, chanfro=0.016, gomos=2)
p.caixa(madeira_escura, -0.29, 0.29, 0.1, 0.12, -0.365, 0.365, chanfro=0.006)
for x, z in ((-0.29, -0.365), (0.29, -0.365), (0.29, 0.365), (-0.29, 0.365)):
    p.caixa(grafite, x - 0.014, x + 0.014, 0, 0.32, z - 0.014, z + 0.014)

p = peca('mesaCentroEnfeite')
p.caixa(azul, -0.22, 0.05, 0.36, 0.39, -0.28, -0.08, chanfro=0.004)
p.caixa(tecido_claro, -0.2, 0.03, 0.39, 0.415, -0.26, -0.1, chanfro=0.004, matriz=girar((-0.08, 0.39, -0.18), 'y', 12))
p.torno(vaso, 0.12, 0.18, [(0.0, 0.36), (0.045, 0.36), (0.07, 0.42), (0.05, 0.49), (0.03, 0.5), (0.0, 0.48)], lados=16)
folhagem(p, 0.12, 0.47, 0.18, 0.32, 5, folhas=6)

p = peca('luminaria')
p.cilindro(grafite, 0, 0, 0.13, 0, 0.025, lados=24, chanfro=0.008)
p.tubo(grafite, (0, 0.02, 0), (0, 1.0, 0), 0.011, lados=8)
p.torno(luz, 0, 0, [(0.0, 0.93), (0.15, 0.93), (0.1, 1.2), (0.0, 1.2)], lados=24)

# Aparador, com a parede em z = 0
p = peca('aparador')
pes(p, grafite, [(-0.7, 0.13), (0.7, 0.13), (0.7, 0.44), (-0.7, 0.44)], 0.15, 0.016)
p.caixa(madeira, -0.8, 0.8, 0.14, 0.76, 0.07, 0.5, chanfro=0.012)
for x in (-0.27, 0.27):
    p.caixa(madeira_escura, x - 0.006, x + 0.006, 0.16, 0.74, 0.497, 0.503)
for x in (-0.33, 0.21, 0.33):
    p.caixa(grafite, x - 0.008, x + 0.008, 0.4, 0.52, 0.5, 0.515)

p = peca('aparadorEnfeite')
p.torno(vaso, 0.5, 0.28, [(0.0, 0.76), (0.05, 0.76), (0.08, 0.86), (0.055, 0.96), (0.04, 0.98), (0.0, 0.96)], lados=16)
folhagem(p, 0.5, 0.95, 0.28, 0.42, 8, folhas=7)
p.caixa(terracota, -0.6, -0.3, 0.76, 0.8, 0.18, 0.38, chanfro=0.006)
p.caixa(tecido_claro, -0.58, -0.34, 0.8, 0.83, 0.2, 0.36, chanfro=0.006)

# ---------- Jantar ----------
p = peca('cadeira')
for sx in (-1, 1):
    p.tubo(madeira_escura, (sx * 0.2, 0, 0.2), (sx * 0.18, 0.43, 0.18), 0.014, lados=8, raio_final=0.02)
    p.tubo(madeira_escura, (sx * 0.2, 0, -0.21), (sx * 0.18, 0.43, -0.18), 0.014, lados=8, raio_final=0.02)
    p.tubo(madeira_escura, (sx * 0.18, 0.43, -0.18), (sx * 0.19, 0.84, -0.235), 0.018, lados=8, raio_final=0.014)
p.caixa(madeira_escura, -0.21, 0.21, 0.42, 0.45, -0.21, 0.21, chanfro=0.012)
p.macia(tecido_claro, -0.195, 0.195, 0.445, 0.485, -0.18, 0.2, raio=0.018, estufa=0.012)
p.macia(madeira_escura, -0.205, 0.205, 0.6, 0.86, -0.25, -0.215, raio=0.016, matriz=girar((0, 0.73, -0.23), 'x', -7))

for nome, comprimento, lugares in (('mesaJantar6', 1.9, (-0.6, 0, 0.6)), ('mesaJantar4', 1.5, (-0.38, 0.38))):
    meia = comprimento / 2
    p = peca(nome)
    p.caixa(madeira, -meia, meia, 0.71, 0.75, -0.44, 0.44, chanfro=0.014, gomos=2)
    p.caixa(madeira_escura, -meia + 0.14, meia - 0.14, 0.64, 0.71, -0.33, 0.33, chanfro=0.006)
    for sx in (-1, 1):
        for sz in (-1, 1):
            p.tubo(madeira_escura, (sx * (meia - 0.1), 0, sz * 0.36), (sx * (meia - 0.16), 0.71, sz * 0.31), 0.022, lados=10, raio_final=0.036)
    # A mesa posta entra com os enfeites
    p = peca(nome + 'Posta')
    p.caixa(tecido_claro, -meia + 0.1, meia - 0.1, 0.75, 0.756, -0.1, 0.1)
    for x in lugares:
        for z in (-0.28, 0.28):
            p.torno(louca, x, z, [(0.0, 0.75), (0.075, 0.75), (0.12, 0.768), (0.118, 0.772), (0.07, 0.758), (0.0, 0.757)], lados=14)
    p.torno(vaso, 0, 0, [(0.0, 0.756), (0.045, 0.756), (0.075, 0.82), (0.05, 0.9), (0.035, 0.92), (0.0, 0.9)], lados=16)
    folhagem(p, 0, 0.9, 0, 0.36, 3, folhas=7)

# ---------- Quartos ----------
for nome, largura in (('camaCasal', 1.6), ('camaSolteiro', 1.05)):
    meia = largura / 2
    p = peca(nome)
    # Cabeceira estofada em gomos, sobre um painel de madeira
    p.caixa(madeira_escura, -meia - 0.14, meia + 0.14, 0, 1.08, 0.05, 0.09, chanfro=0.01)
    gomos = 4 if largura > 1.2 else 3
    passo = (largura + 0.2) / gomos
    for i in range(gomos):
        x0 = -meia - 0.1 + i * passo
        p.macia(tecido_claro, x0 + 0.008, x0 + passo - 0.008, 0.34, 1.04, 0.08, 0.17, raio=0.04)
    # Estrado com pés, colchão, lençol dobrado, edredom caído dos lados e travesseiros
    pes(p, madeira_escura, [(-meia + 0.06, 0.26), (meia - 0.06, 0.26), (meia - 0.06, 2.04), (-meia + 0.06, 2.04)], 0.13, 0.024)
    p.caixa(madeira_escura, -meia - 0.03, meia + 0.03, 0.12, 0.3, 0.15, 2.13, chanfro=0.018)
    p.macia(branco, -meia + 0.02, meia - 0.02, 0.29, 0.5, 0.16, 2.1, raio=0.06, miolo=2)
    p.macia(colcha, -meia - 0.045, meia + 0.045, 0.24, 0.57, 0.82, 2.14, raio=0.075, estufa=0.025, ondas=0.014, miolo=4, semente=largura)
    p.macia(tecido_claro, -meia - 0.045, meia + 0.045, 0.27, 0.59, 0.64, 0.88, raio=0.04, ondas=0.006)
    travesseiros = [(-meia + 0.1, -0.04), (0.04, meia - 0.1)] if largura > 1.2 else [(-meia + 0.15, meia - 0.15)]
    for i, (x0, x1) in enumerate(travesseiros):
        p.macia(branco, x0, x1, 0.49, 0.66, 0.2, 0.62, raio=0.075, estufa=0.03, miolo=3, matriz=girar(((x0 + x1) / 2, 0.5, 0.4), 'x', -10))
    p = peca(nome + 'Enfeite')
    p.macia(tecido_ambar, -0.24, 0.24, 0.58, 0.8, 0.5, 0.66, raio=0.07, matriz=girar((0, 0.58, 0.58), 'x', -24))
    p.macia(tecido_claro, -meia - 0.055, meia + 0.055, 0.3, 0.61, 1.68, 2.06, raio=0.03, ondas=0.008, miolo=3)

p = peca('criado')
pes(p, madeira_escura, [(-0.17, 0.11), (0.17, 0.11), (0.17, 0.41), (-0.17, 0.41)], 0.15, 0.018, abre=0.015)
p.caixa(madeira, -0.22, 0.22, 0.14, 0.48, 0.06, 0.46, chanfro=0.012)
p.caixa(madeira_escura, -0.2, 0.2, 0.305, 0.315, 0.457, 0.463)
for y in (0.39, 0.23):
    p.caixa(grafite, -0.04, 0.04, y, y + 0.012, 0.46, 0.475)
# Abajur
p.cilindro(grafite, 0, 0.26, 0.05, 0.48, 0.5, lados=16, chanfro=0.005)
p.tubo(grafite, (0, 0.5, 0.26), (0, 0.64, 0.26), 0.01, lados=6)
p.torno(luz, 0, 0.26, [(0.0, 0.62), (0.085, 0.62), (0.06, 0.8), (0.0, 0.8)], lados=20)

p = peca('bancoCama')
pes(p, madeira_escura, [(-0.56, -0.12), (0.56, -0.12), (0.56, 0.12), (-0.56, 0.12)], 0.2, 0.02, abre=0.02)
p.caixa(madeira_escura, -0.63, 0.63, 0.18, 0.23, -0.17, 0.17, chanfro=0.012)
p.macia(tecido_sofa, -0.65, 0.65, 0.22, 0.44, -0.18, 0.18, raio=0.06, estufa=0.02, miolo=4)

# ---------- Plantas ----------
p = peca('planta')
p.torno(vaso, 0, 0, [(0.0, 0.0), (0.13, 0.0), (0.145, 0.02), (0.185, 0.3), (0.16, 0.3), (0.15, 0.27), (0.0, 0.27)], lados=20)
p.cilindro(terra, 0, 0, 0.152, 0.25, 0.275, lados=16)
folhagem(p, 0, 0.27, 0, 1.0, 1, folhas=20)

p = peca('jardineira')
p.caixa(vaso, -0.465, 0.465, 0, 0.36, -0.15, 0.15, chanfro=0.025)
p.caixa(terra, -0.43, 0.43, 0.33, 0.365, -0.115, 0.115)
for i, x in enumerate((-0.3, 0.0, 0.3)):
    p.esfera(folha if i != 1 else folha_clara, x, 0.5, 0.0, 0.2, 0.19, 0.18, detalhe=3, relevo=0.3, grao=2.4, semente=i * 3.1)

# ---------- Varanda ----------
p = peca('mesaLateral')
p.cilindro(grafite, 0, 0, 0.14, 0, 0.02, lados=20, chanfro=0.006)
p.tubo(grafite, (0, 0.02, 0), (0, 0.41, 0), 0.02, lados=10)
p.cilindro(madeira, 0, 0, 0.21, 0.405, 0.44, lados=28, chanfro=0.012)

p = peca('mesaLateralEnfeite')
p.torno(louca, 0, 0, [(0.0, 0.44), (0.03, 0.44), (0.05, 0.5), (0.047, 0.5), (0.028, 0.45), (0.0, 0.45)], lados=16)
p.torno(louca, 0, 0, [(0.0, 0.44), (0.07, 0.44), (0.075, 0.446), (0.0, 0.446)], lados=16)

# ---------- Banheiros ----------
# Vaso sanitário, com a parede em z = 0: caixa acoplada, bacia oval e tampa
p = peca('vasoSanitario')
oval = Matrix.Translation(B(0, 0, 0.44)) @ Matrix.Diagonal((1, 1.3, 1, 1)) @ Matrix.Translation(-B(0, 0, 0.44))
p.macia(louca, -0.19, 0.19, 0.36, 0.78, 0.06, 0.24, raio=0.03)
p.macia(louca, -0.13, 0.13, 0.0, 0.38, 0.1, 0.36, raio=0.04)
p.torno(louca, 0, 0.44, [(0.0, 0.0), (0.11, 0.0), (0.125, 0.04), (0.14, 0.26), (0.17, 0.38), (0.175, 0.4), (0.0, 0.4)], lados=24, matriz=oval)
p.torno(branco, 0, 0.44, [(0.0, 0.398), (0.18, 0.398), (0.183, 0.41), (0.175, 0.425), (0.0, 0.43)], lados=24, matriz=oval)
p.caixa(aco, -0.03, 0.03, 0.78, 0.788, 0.12, 0.18, chanfro=0.003)

# Cuba de apoio com torneira; y = 0 é o tampo da bancada e a parede fica para -z
p = peca('cuba')
oval = Matrix.Diagonal((1, 0.8, 1, 1))
p.torno(louca, 0, 0, [(0.0, 0.0), (0.1, 0.0), (0.16, 0.06), (0.172, 0.085), (0.16, 0.085), (0.1, 0.03), (0.0, 0.026)], lados=24, matriz=oval)
p.cilindro(aco, 0, 0.0, 0.014, 0.026, 0.03, lados=10)
p.cilindro(aco, 0, -0.19, 0.022, 0, 0.03, lados=12)
p.tubo(aco, (0, 0.02, -0.19), (0, 0.2, -0.19), 0.012, lados=10)
p.tubo(aco, (0, 0.195, -0.195), (0, 0.18, -0.07), 0.01, lados=10)
p.tubo(aco, (0.03, 0.09, -0.19), (0.07, 0.11, -0.19), 0.008, lados=8)

# ---------- Cozinha e serviço ----------
# Geladeira, cortada na altura da maquete como as paredes; a parede fica em z = 0
p = peca('geladeira')
p.caixa(aco, -0.36, 0.36, 0.02, CORTE - 0.01, 0.06, 0.72, chanfro=0.02, gomos=2)
p.caixa(aco, -0.355, -0.008, 0.03, CORTE - 0.01, 0.72, 0.76, chanfro=0.014)
p.caixa(aco, 0.008, 0.355, 0.03, CORTE - 0.01, 0.72, 0.76, chanfro=0.014)
for x in (-0.05, 0.05):
    p.caixa(grafite, x - 0.01, x + 0.01, 0.55, 1.15, 0.76, 0.785, chanfro=0.004)
p.caixa(grafite, -0.34, 0.34, 0, 0.03, 0.1, 0.7)

p = peca('lavadora')
p.caixa(branco, -0.31, 0.31, 0.02, 0.86, 0.06, 0.68, chanfro=0.022, gomos=2)
p.caixa(grafite, -0.29, 0.29, 0, 0.03, 0.1, 0.64)
p.tubo(aco, (0, 0.42, 0.675), (0, 0.42, 0.705), 0.2, lados=28)
p.tubo(tela, (0, 0.42, 0.7), (0, 0.42, 0.712), 0.155, lados=28)
p.caixa(grafite, -0.27, 0.27, 0.72, 0.81, 0.678, 0.684)
p.tubo(aco, (0.18, 0.765, 0.68), (0.18, 0.765, 0.7), 0.028, lados=14)

# Torneira de bancada, de bica alta
p = peca('torneira')
p.cilindro(aco, 0, 0, 0.024, 0, 0.025, lados=12)
caminho = [(0, 0.02, 0), (0, 0.24, 0), (0, 0.29, 0.03), (0, 0.3, 0.08), (0, 0.28, 0.125), (0, 0.23, 0.14)]
for a, b in zip(caminho, caminho[1:]):
    p.tubo(aco, a, b, 0.011, lados=8)
for ponto in caminho[1:-1]:
    p.esfera(aco, *ponto, 0.011, detalhe=1)
p.tubo(aco, (0.02, 0.06, 0), (0.06, 0.08, 0), 0.007, lados=6)

# ---------- Cortina ----------
# Um pano franzido de 40 cm: as pregas são ondas de verdade, do piso até o corte
p = peca('cortina')
pontos, faces = [], []
amostras = 36
for i in range(amostras + 1):
    x = -0.2 + 0.4 * i / amostras
    onda = 0.026 * math.sin(2 * math.pi * i / 9)
    for y, folga in ((0.03, 1.0), (CORTE - 0.02, 0.7)):
        pontos.append((x, y, onda * folga + 0.007))
        pontos.append((x, y, onda * folga - 0.007))
for i in range(amostras):
    a = i * 4
    b = a + 4
    faces += [(a, b, b + 2, a + 2), (a + 1, a + 3, b + 3, b + 1), (a + 2, b + 2, b + 3, a + 3), (a, a + 1, b + 1, b)]
faces += [(0, 2, 3, 1), (amostras * 4, amostras * 4 + 1, amostras * 4 + 3, amostras * 4 + 2)]
p.malha(cortina, pontos, faces)

# ---------- Saída ----------
for item in pecas:
    item.finalizar(quina=55)

exportar(os.path.join(raiz_do_projeto(), 'public', 'modelos', 'moveis.glb'))

if 'previa' in opcoes():
    # Espalha as peças numa grade só para a foto
    por_linha = 6
    for i, obj in enumerate([o for o in bpy.data.objects if o.type == 'MESH']):
        obj.location = B((i % por_linha) * 2.3, 0, (i // por_linha) * 2.6)
    chao = Peca('chao')
    chao.caixa(material('chao', 0xD9CFC0, 0.8), -2, 14, -0.02, 0, -2, 16)
    chao.finalizar()
    pasta = os.environ.get('PREVIA', '/tmp')
    previa(os.path.join(pasta, 'moveis.png'), (5.8, 13, 19), (5.8, 0, 6.2), lente=42, largura=1500, altura=1300, sol=(0.6, 0.15, 0.5))
    previa(os.path.join(pasta, 'moveis-perto.png'), (2.5, 3.2, 6.2), (2.8, 0.3, 1.0), lente=35, largura=1400, altura=900, sol=(0.6, 0.15, 0.5))
