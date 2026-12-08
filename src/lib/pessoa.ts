export const PESSOAS = [
  { value: 'todos', label: 'Todos' },
  { value: 'creusa', label: 'Creusa' },
  { value: 'mario', label: 'Mário' },
] as const

export type Pessoa = (typeof PESSOAS)[number]['value']

export function lerPessoa(v: unknown): Pessoa {
  return v === 'creusa' || v === 'mario' ? v : 'todos'
}

/** Um registro "Creusa e Mário" aparece para as duas pessoas. */
export function combina(deQuem: string, p: Pessoa): boolean {
  if (p === 'todos' || deQuem === '') return true
  if (p === 'creusa') return deQuem.includes('Creusa')
  return deQuem.includes('Mário')
}

export function corPessoa(deQuem: string): string {
  if (deQuem === 'Creusa')
    return 'bg-pink-100 text-pink-900 dark:bg-pink-950 dark:text-pink-100'
  if (deQuem === 'Mário')
    return 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-100'
  return 'bg-teal-100 text-teal-900 dark:bg-teal-950 dark:text-teal-100'
}

export function corFaixa(deQuem: string): string {
  if (deQuem === 'Creusa') return 'border-l-pink-300 dark:border-l-pink-700'
  if (deQuem === 'Mário') return 'border-l-sky-300 dark:border-l-sky-700'
  return 'border-l-border'
}

export type TipoDia = 'creusa' | 'mario' | 'ambos'

export function tipoDia(pessoas: string[]): TipoDia {
  if (pessoas.length > 0 && pessoas.every((p) => p === 'Creusa'))
    return 'creusa'
  if (pessoas.length > 0 && pessoas.every((p) => p === 'Mário')) return 'mario'
  return 'ambos'
}

export function tipoDeQuem(deQuem: string): TipoDia {
  return tipoDia([deQuem])
}

/** Fundo claro por pessoa, com bom contraste para o texto. */
export function corFundoDia(t: TipoDia): string {
  if (t === 'creusa')
    return 'bg-pink-200 text-pink-950 dark:bg-pink-900 dark:text-pink-50'
  if (t === 'mario')
    return 'bg-sky-200 text-sky-950 dark:bg-sky-900 dark:text-sky-50'
  return 'bg-slate-300 text-slate-950 dark:bg-slate-700 dark:text-slate-50'
}

export function corCartaoPessoa(t: TipoDia): string {
  if (t === 'creusa')
    return 'bg-pink-50 border-pink-300 dark:bg-pink-950 dark:border-pink-800'
  if (t === 'mario')
    return 'bg-sky-50 border-sky-300 dark:bg-sky-950 dark:border-sky-800'
  return 'bg-slate-100 border-slate-300 dark:bg-slate-900 dark:border-slate-700'
}

export function corBotaoPessoa(p: Pessoa): string {
  if (p === 'creusa')
    return 'bg-pink-200 text-pink-950 dark:bg-pink-800 dark:text-pink-50'
  if (p === 'mario')
    return 'bg-sky-200 text-sky-950 dark:bg-sky-800 dark:text-sky-50'
  return 'bg-primary text-primary-foreground'
}
