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

// Uma leitura só para todas as abas; as páginas reaproveitam por alguns segundos.
let cache: { quando: number; dados: Promise<Abas> } | null = null
const VALIDADE_MS = 15_000

export function lerAbas(): Promise<Abas> {
  if (cache && Date.now() - cache.quando < VALIDADE_MS) return cache.dados
  const dados = chamar<{ abas: Abas }>('ler').then((r) => r.abas)
  cache = { quando: Date.now(), dados }
  dados.catch(() => {
    cache = null
  })
  return dados
}

export function limparCache(): void {
  cache = null
}

export async function lerAba(nome: string): Promise<Array<Linha>> {
  const abas = await lerAbas()
  return abas[nome] ?? []
}
