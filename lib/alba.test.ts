import { describe, expect, it } from 'vitest'
import { TIPOS, UNIDADES, atende, formatarMes, formatarPrecoCurto, mesesEntre } from './empreendimento'
import { montarPlano, parcelaFixa } from './pagamento'

describe('unidades', () => {
  it('são 24, quatro por andar, com números únicos', () => {
    expect(UNIDADES).toHaveLength(24)
    expect(new Set(UNIDADES.map((u) => u.numero)).size).toBe(24)
    expect(UNIDADES.filter((u) => u.andar === 3)).toHaveLength(4)
  })

  it('a frente pega o sol da manhã e custa mais que os fundos do mesmo tamanho', () => {
    const frente = UNIDADES.find((u) => u.numero === '201')!
    expect(frente.face).toBe('frente')
    expect(frente.sol).toBe('manha')
    const fundos = UNIDADES.find((u) => u.numero === '204')!
    expect(frente.preco / frente.tipo.area).toBeGreaterThan(fundos.preco / fundos.tipo.area)
  })

  it('o mesmo apartamento fica mais caro a cada andar', () => {
    expect(UNIDADES.find((u) => u.numero === '504')!.preco).toBeGreaterThan(UNIDADES.find((u) => u.numero === '204')!.preco)
  })

  it('todo andar tem os três tipos, e o de dois quartos existe na frente e nos fundos', () => {
    const terceiro = UNIDADES.filter((u) => u.andar === 3)
    expect(terceiro.map((u) => u.tipo.id)).toEqual(['c', 'a', 'b', 'a'])
    expect(TIPOS.map((t) => [t.quartos, t.suites])).toEqual([[2, 0], [3, 2], [3, 3]])
  })
})

describe('plantas', () => {
  it('os cômodos cabem dentro do contorno e não se sobrepõem', () => {
    for (const tipo of TIPOS) {
      for (const c of tipo.comodos) {
        expect(c.x + c.l).toBeLessThanOrEqual(tipo.largura + 0.001)
        expect(c.y + c.a).toBeLessThanOrEqual(tipo.altura + 0.001)
      }
      for (const [i, a] of tipo.comodos.entries()) {
        for (const b of tipo.comodos.slice(i + 1)) {
          const separados = a.x + a.l <= b.x + 0.001 || b.x + b.l <= a.x + 0.001 || a.y + a.a <= b.y + 0.001 || b.y + b.a <= a.y + 0.001
          expect(separados, `${tipo.nome}: ${a.nome} sobre ${b.nome}`).toBe(true)
        }
      }
    }
  })

  it('todo vão fica em cima de uma parede de algum cômodo', () => {
    for (const tipo of TIPOS) {
      for (const vao of tipo.vaos) {
        const naParede = tipo.comodos.some((c) => {
          const [fixo, inicio, fim] = vao.sentido === 'h' ? [[c.y, c.y + c.a], c.x, c.x + c.l] : [[c.x, c.x + c.l], c.y, c.y + c.a]
          return (fixo as number[]).some((v) => Math.abs(v - vao.em) < 0.001) && vao.de >= (inicio as number) - 0.001 && vao.ate <= (fim as number) + 0.001
        })
        expect(naParede, `${tipo.nome}: vão em ${vao.sentido} ${vao.em} de ${vao.de} a ${vao.ate}`).toBe(true)
      }
    }
  })

  it('a soma dos cômodos fica perto da área anunciada', () => {
    for (const tipo of TIPOS) {
      const soma = tipo.comodos.reduce((total, c) => total + c.l * c.a, 0)
      expect(Math.abs(soma - tipo.area) / tipo.area).toBeLessThan(0.03)
    }
  })
})

describe('filtro', () => {
  const livre = { tipo: null, sol: null, precoMaximo: null }

  it('nunca mostra unidade vendida ou reservada', () => {
    expect(atende(UNIDADES.find((u) => u.numero === '101')!, livre)).toBe(false)
    expect(atende(UNIDADES.find((u) => u.numero === '102')!, livre)).toBe(true)
  })

  it('cruza tipo, sol e preço', () => {
    const unidade = UNIDADES.find((u) => u.numero === '204')!
    expect(atende(unidade, { ...livre, tipo: 'a', sol: 'tarde' })).toBe(true)
    expect(atende(unidade, { ...livre, tipo: 'b' })).toBe(false)
    expect(atende(unidade, { ...livre, sol: 'manha' })).toBe(false)
    expect(atende(unidade, { ...livre, precoMaximo: unidade.preco - 1 })).toBe(false)
  })
})

describe('pagamento', () => {
  it('sem juros, a parcela é o valor dividido pelos meses', () => {
    expect(parcelaFixa(120000, 120, 0)).toBeCloseTo(1000)
  })

  it('com juros, as parcelas somam mais que o valor financiado', () => {
    const parcela = parcelaFixa(500000, 360, 0.105)
    expect(parcela * 360).toBeGreaterThan(500000)
    expect(parcela).toBeGreaterThan(4000)
    expect(parcela).toBeLessThan(5000)
  })

  it('entrada, obra e financiamento somam o preço', () => {
    const plano = montarPlano({ preco: 1_000_000, entrada: 0.2, obra: 0.2, mesesDeObra: 24, anos: 30, jurosAoAno: 0.105, comprometimentoDaRenda: 0.3 })
    expect(plano.entrada).toBe(200000)
    expect(plano.parcelaDaObra).toBeCloseTo(200000 / 24)
    expect(plano.financiado).toBe(600000)
    expect(plano.rendaNecessaria).toBeCloseTo(plano.parcelaDoBanco / 0.3)
  })

  it('quando entrada e obra cobrem tudo, nada vai para o banco', () => {
    const plano = montarPlano({ preco: 800000, entrada: 0.6, obra: 0.4, mesesDeObra: 24, anos: 30, jurosAoAno: 0.105, comprometimentoDaRenda: 0.3 })
    expect(plano.financiado).toBe(0)
    expect(plano.parcelaDoBanco).toBe(0)
  })
})

describe('textos', () => {
  it('conta meses e escreve datas e preços', () => {
    expect(mesesEntre('2026-12', '2028-12')).toBe(24)
    expect(formatarMes('2028-12')).toBe('dezembro de 2028')
    expect(formatarPrecoCurto(1_254_000)).toBe('R$ 1,25 mi')
    expect(formatarPrecoCurto(890_000)).toBe('R$ 890 mil')
  })
})
