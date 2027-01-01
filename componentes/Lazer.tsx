/* eslint-disable @next/next/no-img-element */
'use client'

import { useState } from 'react'
import { LAZER, OUTROS_ITENS, fotoPorTela } from '@/lib/conteudo'

/** Áreas comuns: a lista troca a foto ao lado. As fotos ficam empilhadas e só a escolhida aparece. */
export function Lazer() {
  const [ativo, setAtivo] = useState(0)
  return (
    <div className="lazer">
      <div className="lazer-fotos">
        {LAZER.map((item, indice) => (
          <figure key={item.id} className={indice === ativo ? 'lazer-foto-ativa' : undefined} aria-hidden={indice !== ativo}>
            <img {...fotoPorTela(item.id, 4 / 3)} sizes="(max-width: 900px) 90vw, 50vw" alt={item.descricao} loading="lazy" decoding="async" />
            <figcaption>Foto ilustrativa: @{item.autor}, Unsplash</figcaption>
          </figure>
        ))}
      </div>
      <div className="lazer-lista">
        <div role="tablist" aria-label="Áreas comuns" className="lazer-abas">
          {LAZER.map((item, indice) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={indice === ativo}
              onClick={() => setAtivo(indice)}
              onPointerEnter={(evento) => {
                if (evento.pointerType === 'mouse') setAtivo(indice)
              }}
            >
              <span>{item.onde}</span>
              <strong>{item.nome}</strong>
              <p>{item.texto}</p>
            </button>
          ))}
        </div>
        <ul className="lazer-outros">
          {OUTROS_ITENS.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </div>
  )
}
