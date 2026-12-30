'use client'

import { createContext, useContext, useMemo, useState } from 'react'
import { UNIDADES, type Unidade } from '@/lib/empreendimento'

interface Selecao {
  unidade: Unidade
  escolher(numero: string): void
}

const Contexto = createContext<Selecao | null>(null)

/** Guarda o apartamento escolhido, para a simulação e o agendamento falarem da mesma unidade. */
export function ProvedorDaSelecao({ children }: { children: React.ReactNode }) {
  const [numero, setNumero] = useState('302')
  const valor = useMemo(
    () => ({ unidade: UNIDADES.find((unidade) => unidade.numero === numero) ?? UNIDADES[0], escolher: setNumero }),
    [numero],
  )
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function useSelecao(): Selecao {
  const selecao = useContext(Contexto)
  if (!selecao) throw new Error('useSelecao precisa ficar dentro de ProvedorDaSelecao')
  return selecao
}
