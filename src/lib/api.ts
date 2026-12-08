import { esquecerChave, lerChave } from '#/lib/auth.ts'

export const API_URL: string = import.meta.env.VITE_API_URL ?? ''

export class SemAcesso extends Error {}

export async function chamar<T>(acao: string, dados?: unknown): Promise<T> {
  const k = lerChave()
  if (!k) throw new SemAcesso('sem-acesso')
  const r = await fetch(API_URL, {
    method: 'POST',
    // text/plain evita a checagem extra do navegador (CORS) no Apps Script
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ k, acao, dados }),
    redirect: 'follow',
  })
  const j = (await r.json()) as { erro?: string } & T
  if (j.erro === 'sem-acesso') {
    esquecerChave()
    throw new SemAcesso('sem-acesso')
  }
  if (j.erro) throw new Error(j.erro)
  return j
}

export type Linha = Record<string, string | boolean | number> & { _linha: number }
type Abas = Record<string, Array<Linha>>

// Os dados ficam guardados no aparelho: a tela abre na hora com o que já tem
// e busca a versão nova por trás. Quando chega, as páginas se atualizam.
const GUARDADO = 'painel-dados'
const FRESCO_MS = 20_000

let memoria: { quando: number; abas: Abas } | null = (() => {
  try {
    const t = localStorage.getItem(GUARDADO)
    return t ? (JSON.parse(t) as { quando: number; abas: Abas }) : null
  } catch {
    return null
  }
})()
let buscando: Promise<Abas> | null = null
const ouvintes = new Set<() => void>()

export function aoAtualizar(f: () => void): () => void {
  ouvintes.add(f)
  return () => ouvintes.delete(f)
}

function buscar(): Promise<Abas> {
  if (buscando) return buscando
  buscando = chamar<{ abas: Abas }>('ler')
    .then((r) => {
      memoria = { quando: Date.now(), abas: r.abas }
      try {
        localStorage.setItem(GUARDADO, JSON.stringify(memoria))
      } catch {
        /* sem espaço: segue sem guardar */
      }
      return r.abas
    })
    .finally(() => {
      buscando = null
    })
  return buscando
}

export function lerAbas(): Promise<Abas> {
  if (!memoria) return buscar()
  if (Date.now() - memoria.quando > FRESCO_MS) {
    const antes = memoria.quando
    void buscar()
      .then(() => {
        if (memoria && memoria.quando !== antes) ouvintes.forEach((f) => f())
      })
      .catch(() => {})
  }
  return Promise.resolve(memoria.abas)
}

/** Depois de gravar: a próxima leitura busca de novo antes de mostrar. */
export function limparCache(): void {
  memoria = null
  localStorage.removeItem(GUARDADO)
}

export async function lerAba(nome: string): Promise<Array<Linha>> {
  const abas = await lerAbas()
  return abas[nome] ?? []
}
