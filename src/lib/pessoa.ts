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
    return 'bg-purple-100 text-purple-900 dark:bg-purple-950 dark:text-purple-100'
  if (deQuem === 'Mário')
    return 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-100'
  return 'bg-teal-100 text-teal-900 dark:bg-teal-950 dark:text-teal-100'
}

export function corFaixa(deQuem: string): string {
  if (deQuem === 'Creusa') return 'border-l-purple-300 dark:border-l-purple-700'
  if (deQuem === 'Mário') return 'border-l-amber-300 dark:border-l-amber-700'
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
    return 'bg-purple-200 text-purple-950 dark:bg-purple-900 dark:text-purple-50'
  if (t === 'mario')
    return 'bg-amber-200 text-amber-950 dark:bg-amber-900 dark:text-amber-50'
  return 'bg-slate-300 text-slate-950 dark:bg-slate-700 dark:text-slate-50'
}

export function corCartaoPessoa(t: TipoDia): string {
  if (t === 'creusa')
    return 'bg-[oklch(0.955_0.035_305)] border-[oklch(0.8_0.08_305)] dark:bg-purple-950 dark:border-purple-800'
  if (t === 'mario')
    return 'bg-[oklch(0.97_0.055_95)] border-[oklch(0.85_0.1_90)] dark:bg-amber-950 dark:border-amber-800'
  return 'bg-slate-100 border-slate-300 dark:bg-slate-900 dark:border-slate-700'
}

export function corBotaoPessoa(p: Pessoa): string {
  if (p === 'creusa' || p === 'mario')
    return 'bg-[var(--pessoa-forte)] font-semibold text-[var(--pessoa-texto)] shadow-sm'
  return 'bg-primary text-primary-foreground'
}

/** Lembretes têm cor própria: vermelho sutil. */
export const COR_FUNDO_LEMBRETE =
  'bg-red-200 text-red-950 dark:bg-red-900 dark:text-red-50'
export const COR_CARTAO_LEMBRETE =
  'bg-red-50 border-red-300 dark:bg-red-950 dark:border-red-800'

/**
 * Cartões de Remédios e Checklist: cor da pessoa só na visão "Todos"
 * (um tom mais forte que o fundo); vendo uma pessoa só, cartão branco.
 */
export function corCartaoDestaque(deQuem: string, pessoa: Pessoa): string {
  if (pessoa !== 'todos')
    return 'bg-white border-black/10 dark:bg-card dark:border-border'
  const t = tipoDeQuem(deQuem)
  if (t === 'creusa')
    return 'bg-[oklch(0.91_0.06_305)] border-[oklch(0.76_0.1_305)] dark:bg-purple-950 dark:border-purple-800'
  if (t === 'mario')
    return 'bg-[oklch(0.92_0.1_92)] border-[oklch(0.78_0.13_88)] dark:bg-amber-950 dark:border-amber-800'
  return corCartaoPessoa(t)
}
