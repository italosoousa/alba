'use client'

import { useState } from 'react'
import type { Tipo } from '@/lib/empreendimento'

const numero = (valor: number, casas: number) =>
  valor.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })

/** Planta desenhada a partir das medidas dos cômodos. Passe o mouse ou o dedo para ver a área de cada um. */
export function Planta({ tipo }: { tipo: Tipo }) {
  const [ativo, setAtivo] = useState<string | null>(null)
  const comodo = tipo.comodos.find((item) => item.nome === ativo)
  const margem = 0.25

  return (
    <figure className="planta">
      <svg
        viewBox={`${-margem} ${-margem} ${tipo.largura + margem * 2} ${tipo.altura + margem * 2}`}
        role="group"
        aria-label={`Planta do apartamento de ${tipo.nome}, ${tipo.area} metros quadrados`}
        onPointerLeave={(evento) => {
          // No toque o dedo "sai" assim que levanta: a área continua na tela até outro cômodo ser tocado
          if (evento.pointerType === 'mouse') setAtivo(null)
        }}
      >
        {tipo.comodos.map((item) => {
          // Cômodo estreito recebe o nome em pé; "Banho da suíte" vira "Banho" no desenho
          const deitado = item.l >= 2.4 && item.a >= 1.2
          const emPe = !deitado && item.a >= 2.4 && item.l >= 1
          const rotulo = item.nome.split(' da ')[0]
          const cx = item.x + item.l / 2
          const cy = item.y + item.a / 2
          return (
            <g
              key={item.nome}
              className={`comodo${item.aberto ? ' comodo-aberto' : ''}${ativo === item.nome ? ' comodo-ativo' : ''}`}
              tabIndex={0}
              role="img"
              aria-label={`${item.nome}, ${numero(item.l * item.a, 1)} metros quadrados`}
              onPointerEnter={() => setAtivo(item.nome)}
              onPointerDown={() => setAtivo(item.nome)}
              onFocus={() => setAtivo(item.nome)}
              onBlur={() => setAtivo(null)}
            >
              <rect x={item.x} y={item.y} width={item.l} height={item.a} />
              {(deitado || emPe) && (
                <text x={cx} y={cy} dominantBaseline="middle" textAnchor="middle" transform={emPe ? `rotate(-90 ${cx} ${cy})` : undefined}>
                  {rotulo}
                </text>
              )}
            </g>
          )
        })}
        <rect className="planta-contorno" x={0} y={0} width={tipo.largura} height={tipo.altura} />
      </svg>
      <figcaption aria-live="polite">
        {comodo ? (
          <>
            <strong>{comodo.nome}</strong> {numero(comodo.l * comodo.a, 1)} m² ({numero(comodo.l, 2)} × {numero(comodo.a, 2)} m)
          </>
        ) : (
          'Passe o mouse ou toque em um cômodo para ver a área'
        )}
      </figcaption>
    </figure>
  )
}
