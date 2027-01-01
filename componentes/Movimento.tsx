'use client'

import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useRef } from 'react'

gsap.registerPlugin(useGSAP, ScrollTrigger)

/** Movimento da página: blocos que surgem, números que contam e fotos que deslizam com a rolagem. */
export function Movimento({ children }: { children: React.ReactNode }) {
  const raiz = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      // A partir daqui quem esconde e mostra a abertura é a animação (veja PREPARAR_ABERTURA em app/layout.tsx)
      document.documentElement.classList.remove('abertura-espera')
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // Abertura: um único momento ao carregar. O texto sobe em ordem e a foto se abre de baixo para cima.
        const abertura = gsap.timeline({ defaults: { ease: 'power3.out' } })
        abertura
          .from('.abertura-texto > *', { autoAlpha: 0, y: 26, duration: 0.8, stagger: 0.09 })
          .from('.abertura-foto img', { clipPath: 'inset(100% 0 0 0 round 999px 999px 0 0)', duration: 1.3, ease: 'power4.out' }, 0.1)
          .from('.abertura-preco', { autoAlpha: 0, y: 18, duration: 0.6 }, 0.9)
          .from('.fatos div', { autoAlpha: 0, y: 14, duration: 0.6, stagger: 0.05 }, 0.7)

        // Barras da obra e dos trajetos enchem quando chegam à tela
        gsap.utils.toArray<HTMLElement>('.obra-etapas li').forEach((linha, indice) => {
          gsap.from(linha.querySelector('i'), {
            '--parte': 0,
            duration: 1.1,
            ease: 'power3.out',
            delay: indice * 0.08,
            scrollTrigger: { trigger: linha, start: 'top 88%', once: true },
          })
        })

        gsap.set('[data-revela]', { autoAlpha: 0, y: 28 })
        ScrollTrigger.batch('[data-revela]', {
          start: 'top 90%',
          once: true,
          onEnter: (blocos) =>
            gsap.to(blocos, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.07, overwrite: true }),
        })

        gsap.utils.toArray<HTMLElement>('[data-conta]').forEach((numero) => {
          const fim = Number(numero.dataset.conta)
          const casas = Number(numero.dataset.casas ?? 0)
          const escrever = (valor: number) => {
            numero.textContent = valor.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })
          }
          const contador = { valor: 0 }
          escrever(0)
          gsap.to(contador, {
            valor: fim,
            duration: 1.6,
            ease: 'power2.out',
            onUpdate: () => escrever(contador.valor),
            scrollTrigger: { trigger: numero, start: 'top 92%', once: true },
          })
        })

        gsap.utils.toArray<HTMLElement>('[data-paralaxe]').forEach((imagem) => {
          gsap.fromTo(
            imagem,
            { yPercent: -7 },
            { yPercent: 7, ease: 'none', scrollTrigger: { trigger: imagem.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } },
          )
        })
      })
    },
    { scope: raiz },
  )

  return <div ref={raiz}>{children}</div>
}
