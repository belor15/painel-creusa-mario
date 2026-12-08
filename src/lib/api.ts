import { esquecerChave, lerChave } from '#/lib/auth.ts'

export const API_URL: string = import.meta.env.VITE_API_URL ?? ''

export class SemAcesso extends Error {}

/** Marca própria deste aparelho, criada na primeira vez que o app abre aqui. */
function idAparelho(): string {
  try {
    let id = localStorage.getItem('painel-aparelho')
    if (!id) {
      id = crypto.randomUUID()
      localStorage.setItem('painel-aparelho', id)
    }
    return id
  } catch {
    return ''
  }
}

/** Tipo do aparelho e navegador, em português (o navegador não informa o modelo). */
function tipoAparelho(): string {
  const ua = navigator.userAgent
  const toque = navigator.maxTouchPoints > 1
  let sistema = 'Aparelho'
  if (/iPhone/.test(ua)) sistema = 'iPhone'
  else if (/iPad/.test(ua) || (/Macintosh/.test(ua) && toque)) sistema = 'iPad'
  else if (/Android/.test(ua)) sistema = /Mobile/.test(ua) ? 'Celular Android' : 'Tablet Android'
  else if (/Windows/.test(ua)) sistema = 'Computador Windows'
  else if (/Macintosh/.test(ua)) sistema = 'Mac'
  else if (/CrOS/.test(ua)) sistema = 'Chromebook'
  else if (/Linux/.test(ua)) sistema = 'Computador Linux'
  const atalho =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true
  let nav = ''
  if (/SamsungBrowser/.test(ua)) nav = 'Samsung Internet'
  else if (/Edg\//.test(ua)) nav = 'Edge'
  else if (/Firefox|FxiOS/.test(ua)) nav = 'Firefox'
  else if (/Chrome|CriOS/.test(ua)) nav = 'Chrome'
  else if (/Safari/.test(ua)) nav = 'Safari'
  return atalho ? `${sistema} · atalho da tela inicial` : `${sistema} · ${nav || 'navegador'}`
}

export async function chamar<T>(acao: string, dados?: unknown): Promise<T> {
  const k = lerChave()
  if (!k) throw new SemAcesso('sem-acesso')
  const r = await fetch(API_URL, {
    method: 'POST',
    // text/plain evita a checagem extra do navegador (CORS) no Apps Script
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ k, acao, dados, ap: idAparelho(), tipo: tipoAparelho() }),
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
