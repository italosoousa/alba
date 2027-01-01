'use client'

import { useState } from 'react'
import { ARREDORES, MODOS, minutos } from '@/lib/conteudo'

/** Tempo até cada lugar do bairro, a pé, de bicicleta ou de carro. */
export function Bairro() {
  const [modo, setModo] = useState<(typeof MODOS)[number]['id']>('pe')
  const escolhido = MODOS.find((item) => item.id === modo)!
  const maior = Math.max(...ARREDORES.map((lugar) => minutos(lugar.km, escolhido.kmPorHora)))

  return (
    <div className="trajetos">
      <fieldset className="filtro">
        <legend>Como você vai</legend>
        <div className="fichas">
          {MODOS.map((item) => (
            <label key={item.id}>
              <input type="radio" name="modo" checked={modo === item.id} onChange={() => setModo(item.id)} />
              <span>{item.nome}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <ul aria-live="polite">
        {ARREDORES.map((lugar) => {
          const tempo = minutos(lugar.km, escolhido.kmPorHora)
          return (
            <li key={lugar.nome}>
              <p>
                <strong>{lugar.nome}</strong>
                <span>{lugar.tipo}</span>
              </p>
              <p className="trajeto-tempo">
                {tempo < 60 ? `${tempo} min` : tempo % 60 ? `${Math.floor(tempo / 60)} h ${tempo % 60} min` : `${tempo / 60} h`}
              </p>
              <i style={{ '--parte': tempo / maior } as React.CSSProperties} />
            </li>
          )
        })}
      </ul>
      <p className="nota">Tempos estimados pela distância, sem contar trânsito e semáforos.</p>
    </div>
  )
}
