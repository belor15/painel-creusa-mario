import { useSyncExternalStore } from 'react'

const CHAVE_LS = 'painel-chave'
const NOME_LS = 'painel-nome'

/** A chave pode vir no endereço (?k=...), para o atalho da tela inicial do iPhone guardar. */
export function iniciarChave(): void {
  const url = new URL(window.location.href)
  const k = url.searchParams.get('k')
  if (k && /^[a-zA-Z0-9]{20,80}$/.test(k)) localStorage.setItem(CHAVE_LS, k)
}

export function lerChave(): string {
  return localStorage.getItem(CHAVE_LS) ?? ''
}

export function esquecerChave(): void {
  localStorage.removeItem(CHAVE_LS)
  localStorage.removeItem(NOME_LS)
  localStorage.removeItem('painel-dados')
  avisar()
}

export type Usuario = { fullName: string; email: string }

const ouvintes = new Set<() => void>()
function avisar() {
  ouvintes.forEach((f) => f())
}

export function guardarUsuario(nome: string): void {
  localStorage.setItem(NOME_LS, nome)
  avisar()
}

let cacheNome = ''
let cacheUsuario: Usuario | null = null
function lerUsuario(): Usuario | null {
  const nome = localStorage.getItem(NOME_LS) ?? ''
  if (nome !== cacheNome) {
    cacheNome = nome
    cacheUsuario = nome ? { fullName: nome, email: '' } : null
  }
  return cacheUsuario
}

export function useUsuario(): Usuario | null {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f)
      return () => ouvintes.delete(f)
    },
    lerUsuario,
    () => null,
  )
}
