// Notícias da Internação: a página pública para amigos (noticias/) e a tela
// da Nanda no app da família usam estes tipos e textos. Nada aqui chama a API.

export const TIPOS = ['Refeição', 'Fisioterapia', 'Avaliação médica', 'Recado'] as const
export type Tipo = (typeof TIPOS)[number]

export const REFEICOES = ['Café da manhã', 'Almoço', 'Lanche', 'Jantar', 'Ceia'] as const

export const COMO = [
  { id: 'Comeu tudo', cor: 'verde', frase: (n: string) => `${n} comeu toda a refeição.` },
  { id: 'Comeu parte', cor: 'amarelo', frase: (n: string) => `${n} comeu a refeição parcialmente.` },
  { id: 'Recusou', cor: 'vermelho', frase: (n: string) => `${n} recusou a refeição.` },
] as const
export type Como = (typeof COMO)[number]['id']

export type Noticia = {
  id: string
  dia: string // aaaa-mm-dd
  hora: string // HH:MM
  tipo: Tipo
  refeicao: string
  como: string
  texto: string
}

export type Publico = {
  internacao: { deQuem: string; hospital: string; onde: string; visita: string } | null
  noticias: Array<Noticia>
}

export const BOLINHA: Record<string, string> = {
  verde: 'bg-[oklch(0.68_0.17_150)]',
  amarelo: 'bg-[oklch(0.84_0.16_90)]',
  vermelho: 'bg-[oklch(0.6_0.21_27)]',
}

export function comoInfo(como: string) {
  return COMO.find((c) => c.id === como) ?? null
}

export function tipoValido(t: string): Tipo {
  return (TIPOS as ReadonlyArray<string>).includes(t) ? (t as Tipo) : 'Recado'
}

/** "18/11/2026" ou "2026-11-18" -> "2026-11-18" */
export function paraISO(v: string): string {
  const t = String(v ?? '').trim()
  const br = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(t)
  if (br) return `${br[3]}-${br[2]!.padStart(2, '0')}-${br[1]!.padStart(2, '0')}`
  return /^\d{4}-\d{2}-\d{2}/.test(t) ? t.slice(0, 10) : ''
}

export function hojeRio(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date())
}

export function ordenar(n: Array<Noticia>): Array<Noticia> {
  return n
    .filter((x) => x.dia !== '' && (x.texto !== '' || x.como !== ''))
    .sort((a, b) => (a.dia + a.hora).localeCompare(b.dia + b.hora))
}
