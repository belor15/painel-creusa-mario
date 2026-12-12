import { useEffect, useRef, useState } from 'react'
import { useRouter } from '@tanstack/react-router'
import { RefreshCwIcon } from 'lucide-react'
import { limparCache } from '#/lib/api.ts'
import { cn } from '#/lib/utils.ts'

const LIMITE = 70 // quanto puxar (px) para atualizar
const MAXIMO = 110

/**
 * Puxar a tela para baixo, estando no topo, busca os dados de novo na planilha.
 * Funciona no atalho da tela inicial (iPhone e Android), que não tem isso sozinho.
 */
export default function PuxarParaAtualizar() {
  const router = useRouter()
  const [puxado, setPuxado] = useState(0)
  const [atualizando, setAtualizando] = useState(false)
  const inicio = useRef<number | null>(null)
  const atual = useRef(0)
  const ocupado = useRef(false)

  useEffect(() => {
    function comeca(e: TouchEvent) {
      if (ocupado.current || window.scrollY > 0 || e.touches.length !== 1) return
      const alvo = e.target as HTMLElement | null
      if (alvo?.closest('[role="dialog"], [data-sidebar="sidebar"]')) return
      inicio.current = e.touches[0]!.clientY
    }
    function move(e: TouchEvent) {
      if (inicio.current === null) return
      const d = e.touches[0]!.clientY - inicio.current
      if (d <= 0 || window.scrollY > 0) {
        atual.current = 0
        setPuxado(0)
        return
      }
      if (e.cancelable) e.preventDefault()
      atual.current = Math.min(MAXIMO, d * 0.5)
      setPuxado(atual.current)
    }
    async function solta() {
      if (inicio.current === null) return
      inicio.current = null
      const foi = atual.current >= LIMITE
      atual.current = 0
      if (!foi) {
        setPuxado(0)
        return
      }
      ocupado.current = true
      setAtualizando(true)
      setPuxado(LIMITE)
      try {
        limparCache()
        await router.invalidate()
      } finally {
        ocupado.current = false
        setAtualizando(false)
        setPuxado(0)
      }
    }
    window.addEventListener('touchstart', comeca, { passive: true })
    window.addEventListener('touchmove', move, { passive: false })
    window.addEventListener('touchend', solta)
    window.addEventListener('touchcancel', solta)
    return () => {
      window.removeEventListener('touchstart', comeca)
      window.removeEventListener('touchmove', move)
      window.removeEventListener('touchend', solta)
      window.removeEventListener('touchcancel', solta)
    }
  }, [router])

  if (puxado === 0 && !atualizando) return null
  const pronto = puxado >= LIMITE
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center"
      style={{ transform: `translateY(${puxado + 8}px)`, transition: inicio.current === null ? 'transform 0.2s' : undefined }}
    >
      <div className="flex items-center gap-2 rounded-full border bg-card px-4 py-2 text-base font-semibold shadow-md">
        <RefreshCwIcon
          className={cn('size-5 text-primary', atualizando && 'animate-spin')}
          style={atualizando ? undefined : { transform: `rotate(${puxado * 3}deg)` }}
        />
        {atualizando ? 'Atualizando…' : pronto ? 'Solte para atualizar' : 'Puxe para atualizar'}
      </div>
    </div>
  )
}
