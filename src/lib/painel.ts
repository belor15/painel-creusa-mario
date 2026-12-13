import { chamar, lerAba, limparCache } from '#/lib/api.ts'
import { ordenar, tipoValido } from '#/lib/noticias.ts'
import type { Noticia } from '#/lib/noticias.ts'

// Todos os dados vêm da planilha "Base do Site – Painel Creusa e Mário" (Google Sheets).
// O registro de quem mexeu vai para a aba Histórico do "Diário do Aplicativo".

const FUSO = 'America/Sao_Paulo'

// Linhas de teste (ID começa com "zz"): só a Fernanda vê.

function ehTeste(codigo: string): boolean {
  return codigo.toLowerCase().startsWith('zz')
}

function meuEmail(): string {
  return localStorage.getItem('painel-nome') ?? ''
}

function podeVerTestes(email: string | undefined): boolean {
  return email === 'Fernanda'
}

export const SITUACOES = [
  { id: '☐ Falta', label: 'Falta', curto: 'Falta' },
  {
    id: '⏳ Aguardando resposta',
    label: 'Aguardando resposta',
    curto: 'Aguardando',
  },
  { id: '☑ Resolvido', label: 'Resolvido', curto: 'Resolvido' },
] as const

export type SituacaoId = (typeof SITUACOES)[number]['id']

function diaISO(d: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: FUSO,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d)
}

function maiuscula(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/** Aceita "2026-11-18", "2026-11-18T..." ou "18/11/2026" e devolve "2026-11-18". */
function paraISO(v: string): string {
  const t = v.trim()
  const br = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(t)
  if (br) {
    const [, d = '', m = '', a = ''] = br
    return `${a}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`
  }
  return /^\d{4}-\d{2}-\d{2}/.test(t) ? t.slice(0, 10) : ''
}

function dataCurta(iso: string): string {
  const [a, m, d] = iso.split('-')
  return a && m && d ? `${d}/${m}/${a}` : ''
}

function formatar(d: Date, o: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, ...o }).format(d)
}

function texto(v: unknown): string {
  if (typeof v === 'string') return v.trim()
  if (typeof v === 'number') return String(v)
  return ''
}

function numeroDoId(id: string): number {
  const n = Number.parseInt(id.replace(/\D/g, ''), 10)
  return Number.isNaN(n) ? 9999 : n
}

/** "Lista 1 - O que o médico pediu" -> "O que o médico pediu"; "0 · Creusa – ..." -> "Creusa – ..." */
function semNumero(s: string): string {
  return s.replace(/^Lista\s*\d+\s*-\s*/i, '').replace(/^\d+\s*·\s*/, '')
}

function semSimbolo(s: string): string {
  return s.replace(/^(☐|☑|⏳|✅|✔️|✔)\s*/u, '').trim()
}

const ABA_agenda = 'Agenda'
const ABA_pendencias = 'Pendências'
const ABA_exames = 'Exames'
const ABA_remedios = 'Remédios'
const ABA_relatorios = 'Relatórios'
const ABA_duvidas = 'Dúvidas'
const ABA_contatos = 'Contatos'
const ABA_checklists = 'Checklists'

type Campos = Record<string, string>
type Registro<F extends Campos> = { id: string; fields: Record<keyof F, unknown> }

async function listar<F extends Campos>(q: { aba: string; fields: F }): Promise<{ records: Array<Registro<F>> }> {
  const linhas = await lerAba(q.aba)
  return {
    records: linhas.map((l) => {
      const fields = {} as Record<keyof F, unknown>
      for (const k of Object.keys(q.fields) as Array<keyof F>) fields[k] = l[q.fields[k] as string] ?? ''
      return { id: String(l._linha), fields }
    }),
  }
}

// ---------- Agenda ----------

const agenda = { aba: ABA_agenda, fields: {
    idEvento: 'ID do evento',
    deQuem: 'De quem é',
    data: 'Data',
    hora: 'Hora',
    diaInteiro: 'Dia inteiro',
    compromisso: 'Compromisso',
    tipo: 'Tipo',
    local: 'Local',
    sair: 'Sair de casa',
    preparo: 'Preparo',
    levar: 'Levar',
    telefone: 'Telefone',
  } } as const

export const lerAgenda = async () => {
  const res = await listar(agenda)
  const agora = Date.now()
  const hoje = diaISO(new Date())
  const itens = res.records
    .map((r) => {
      const data = paraISO(texto(r.fields.data))
      const horaTxt = texto(r.fields.hora).slice(0, 5)
      const diaInteiro =
        texto(r.fields.diaInteiro).toLowerCase().startsWith('s') ||
        horaTxt === ''
      const quando = data
        ? `${data}T${diaInteiro ? '12:00' : horaTxt}:00-03:00`
        : ''
      const dt = quando ? new Date(quando) : null
      const valido = dt !== null && !Number.isNaN(dt.getTime())
      const passado = valido
        ? diaInteiro
          ? data < hoje
          : dt.getTime() < agora - 60 * 60 * 1000
        : false
      return {
        id: r.id,
        quando,
        compromisso: texto(r.fields.compromisso),
        deQuem: texto(r.fields.deQuem),
        tipo: texto(r.fields.tipo),
        local: texto(r.fields.local),
        sair: texto(r.fields.sair),
        preparo: texto(r.fields.preparo),
        levar: texto(r.fields.levar),
        telefone: texto(r.fields.telefone),
        diaInteiro,
        dia: valido ? formatar(dt, { day: '2-digit' }) : '',
        mes: valido ? formatar(dt, { month: 'short' }).replace('.', '') : '',
        dataLonga: valido
          ? maiuscula(
              formatar(dt, {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              }),
            )
          : '',
        hora: valido && !diaInteiro ? horaTxt : '',
        passado,
      }
    })
    .filter((a) => a.compromisso !== '')
    .sort((a, b) => a.quando.localeCompare(b.quando))
  return {
    hojeTexto: maiuscula(
      formatar(new Date(), { weekday: 'long', day: 'numeric', month: 'long' }),
    ),
    itens,
  }
}

export const listAgenda = () => lerAgenda()

/** Lembrete (coluna Tipo = "Lembrete") não é compromisso de sair de casa. */
export function ehLembrete(a: { tipo: string }): boolean {
  return a.tipo.trim().toLowerCase().startsWith('lembrete')
}

/** "6ª", "sáb", "dom" a partir de "2026-12-18T..." */
export function diaSemanaCurto(quando: string): string {
  const d = new Date(quando)
  if (Number.isNaN(d.getTime())) return ''
  const curto = new Intl.DateTimeFormat('en-US', {
    timeZone: FUSO,
    weekday: 'short',
  }).format(d)
  const n = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(curto)
  return ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'][n] ?? ''
}

/** "13:15" -> "13h15"; "14:00" -> "14h" */
export function horaCurta(hora: string): string {
  const [h, m] = hora.split(':')
  if (!h) return ''
  return `${h.trim().padStart(2, '0')}:${(m ?? '00').trim().padStart(2, '0').slice(0, 2)}`
}

// ---------- Pendências ----------

const pendencias = { aba: ABA_pendencias, fields: {
    codigo: 'ID',
    tarefa: 'Tarefa',
    lista: 'Lista',
    bloco: 'Bloco',
    subtitulo: 'Subtítulo',
    grupo: 'Grupo',
    deQuem: 'De quem é',
    situacao: 'Situação',
    feitoPor: 'Feito por',
    feitoEm: 'Feito em',
    hora: 'Hora',
  } } as const

export const lerPendencias = async (email: string | undefined) => {
    const verTestes = podeVerTestes(email)
    const res = await listar(pendencias)
    return res.records
      .map((r) => {
        const listaBruta = texto(r.fields.lista)
        const situacaoBruta = texto(r.fields.situacao)
        const feitoEm = texto(r.fields.feitoEm)
        const hora = texto(r.fields.hora).slice(0, 5)
        return {
          id: r.id,
          codigo: texto(r.fields.codigo),
          teste: ehTeste(texto(r.fields.codigo)),
          tarefa: texto(r.fields.tarefa),
          listaBruta,
          lista: semNumero(listaBruta),
          bloco: texto(r.fields.bloco),
          subtitulo: texto(r.fields.subtitulo),
          grupo: texto(r.fields.grupo),
          deQuem: texto(r.fields.deQuem),
          situacao: semSimbolo(situacaoBruta),
          situacaoId: situacaoBruta,
          mudadoPor: texto(r.fields.feitoPor),
          mudadoEm: feitoEm
            ? `${dataCurta(paraISO(feitoEm)).slice(0, 5)}${hora ? ` às ${hora}` : ''}`
            : '',
        }
      })
      .filter((p) => p.tarefa !== '' && (!p.teste || verTestes))
      .sort(
        (a, b) =>
          a.listaBruta.localeCompare(b.listaBruta) ||
          a.bloco.localeCompare(b.bloco, 'pt-BR', { numeric: true }) ||
          (a.subtitulo === '' ? 0 : 1) - (b.subtitulo === '' ? 0 : 1) ||
          a.subtitulo.localeCompare(b.subtitulo) ||
          a.grupo.localeCompare(b.grupo) ||
          numeroDoId(a.codigo) - numeroDoId(b.codigo),
      )
}

export const listPendencias = () => lerPendencias(meuEmail())


export async function mudarSituacao({
  data,
}: {
  data: { id: string; situacao: SituacaoId }
}) {
  await chamar('mudarSituacao', { linha: Number(data.id), situacao: data.situacao })
  limparCache()
  return { ok: true }
}

// ---------- Exames ----------

const exames = { aba: ABA_exames, fields: {
    exame: 'Exame',
    deQuem: 'De quem é',
    data: 'Data',
    situacao: 'Situação',
    link: 'Link',
  } } as const

export const lerExames = async () => {
  const res = await listar(exames)
  return res.records
    .map((r) => {
      const data = paraISO(texto(r.fields.data))
      return {
        id: r.id,
        exame: texto(r.fields.exame),
        deQuem: texto(r.fields.deQuem),
        dataISO: data,
        dataTexto: dataCurta(data),
        situacao: texto(r.fields.situacao),
        link: texto(r.fields.link),
      }
    })
    .filter((e) => e.exame !== '')
}

export const listExames = () => lerExames()

// ---------- Remédios ----------

const remedios = { aba: ABA_remedios, fields: {
    codigo: 'ID',
    remedio: 'Remédio',
    deQuem: 'De quem é',
    dose: 'Dose',
    quantidade: 'Quantidade',
    horarios: 'Horários',
    observacao: 'Observação',
  } } as const

export type Horario = { rotulo: string; ordem: number; quantidade: string }

/** Posição do horário no dia, para ordenar (6h antes de 7h, "depois do almoço" ~12h30, "ao deitar" ~22h). */
export const ordemHorario = (rotulo: string) => {
  const t = rotulo.toLowerCase()
  const m = t.match(/(\d{1,2})\s*(?:h|:)\s*(\d{2})?/)
  if (m && !/por volta/.test(t)) return Number(m[1]) + Number(m[2] ?? 0) / 60
  if (t.includes('almo')) return 12.5
  if (t.includes('jantar')) return 19.5
  if (t.includes('deitar') || t.includes('dormir')) return 22.5
  if (m) return Number(m[1]) + 0.5
  if (t.includes('acordar')) return 6
  return 99
}

export const lerRemedios = async () => {
  const res = await listar(remedios)
  return res.records
    .map((r) => {
      const quantidade = texto(r.fields.quantidade)
      const horarios: Horario[] = texto(r.fields.horarios)
        .split(/;|\n/)
        .map((h) => h.trim())
        .filter(Boolean)
        .map((h) => {
          const [rot = '', qtd] = h.split('=').map((x) => x.trim())
          const rotulo = rot.charAt(0).toUpperCase() + rot.slice(1)
          return { rotulo, ordem: ordemHorario(rotulo), quantidade: qtd || quantidade }
        })
        .sort((x, y) => x.ordem - y.ordem)
      return {
        id: r.id,
        codigo: texto(r.fields.codigo),
        remedio: texto(r.fields.remedio),
        deQuem: texto(r.fields.deQuem),
        dose: texto(r.fields.dose),
        quantidade,
        horarios,
        observacao: texto(r.fields.observacao),
      }
    })
    .filter((m) => m.remedio !== '' && (m.horarios.length > 0 || m.observacao !== ''))
    .sort((a, b) => numeroDoId(a.codigo) - numeroDoId(b.codigo))
}

export const listRemedios = () => lerRemedios()

// ---------- Relatórios ----------

const relatorios = { aba: ABA_relatorios, fields: {
    relatorio: 'Relatório',
    deQuem: 'De quem é',
    data: 'Data',
    link: 'Link',
  } } as const

export const lerRelatorios = async () => {
  const res = await listar(relatorios)
  return res.records
    .map((r) => {
      const data = paraISO(texto(r.fields.data))
      return {
        id: r.id,
        relatorio: texto(r.fields.relatorio),
        deQuem: texto(r.fields.deQuem),
        dataISO: data,
        dataTexto: dataCurta(data),
        link: texto(r.fields.link),
      }
    })
    .filter((r) => r.relatorio !== '')
    .sort((a, b) => b.dataISO.localeCompare(a.dataISO))
}

export const listRelatorios = () => lerRelatorios()

// ---------- Dúvidas ----------

const duvidas = { aba: ABA_duvidas, fields: {
    pergunta: 'Pergunta',
    deQuem: 'De quem é',
    consulta: 'Consulta',
    explicacao: 'Explicação',
    menores: 'Perguntas menores (uma por linha)',
    link: 'Link do documento',
    resolvido: 'Resolvido',
    fora: 'Fora da lista',
    veioDe: 'Veio de',
  } } as const

export const lerDuvidas = async () => {
  const res = await listar(duvidas)
  return res.records
    .map((r) => ({
      id: r.id,
      pergunta: texto(r.fields.pergunta),
      deQuem: texto(r.fields.deQuem),
      consulta: texto(r.fields.consulta),
      explicacao: texto(r.fields.explicacao),
      menores: texto(r.fields.menores)
        .split('\n')
        .map((s) => s.trim())
        .filter((s) => s !== ''),
      link: texto(r.fields.link),
      resolvido: texto(r.fields.resolvido),
      fora: texto(r.fields.fora).toLowerCase() === 'sim',
      veioDe: texto(r.fields.veioDe),
    }))
    .filter((d) => d.pergunta !== '')
}

export const listDuvidas = () => lerDuvidas()

type Duvida = Awaited<ReturnType<typeof lerDuvidas>>[number]

export type GrupoDuvidas = {
  chave: string
  nome: string
  link: string
  deQuem: string
  itens: Array<Duvida>
}

function dataDaConsulta(nome: string): string {
  const m = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(nome)
  return m ? paraISO(m[0]) : ''
}

/**
 * As dúvidas ficam na tela até a limpeza (todo dia às 2h, ou quando a
 * Fernanda pede). A limpeza, feita no Apps Script, tira as marcadas "Sim"
 * (coluna "Fora da lista") e passa as outras para a próxima consulta.
 */
export function organizarDuvidas(duvidas: Array<Duvida>): Array<GrupoDuvidas> {
  const grupos: Array<GrupoDuvidas> = []
  const hoje = diaISO(new Date())
  for (const d of duvidas) {
    if (d.fora) continue
    // Consulta que já passou e ainda não foi limpa: esconde até a limpeza das 2h.
    const dia = dataDaConsulta(d.consulta)
    if (dia && dia < hoje) continue
    let g = grupos.find((x) => x.chave === d.consulta)
    if (!g) {
      g = { chave: d.consulta, nome: d.consulta, link: d.link, deQuem: d.deQuem, itens: [] }
      grupos.push(g)
    }
    if (!g.link && d.link) g.link = d.link
    g.itens.push(d)
  }
  return grupos.sort((a, b) =>
    (dataDaConsulta(a.nome) || '9999').localeCompare(dataDaConsulta(b.nome) || '9999'),
  )
}

export async function marcarDuvida({
  data,
}: {
  data: { id: string; resposta: 'Sim' | 'Não' | '' }
}) {
  await chamar('marcarDuvida', { linha: Number(data.id), resposta: data.resposta })
  limparCache()
  return { ok: true }
}

// ---------- Contatos ----------

const ORDEM_GRUPOS = ['Saúde', 'Remédios', 'Direitos e apoio', 'Associações']

const contatos = { aba: ABA_contatos, fields: {
    nome: 'Nome',
    grupo: 'Grupo',
    observacao: 'Observação',
    tipo1: 'Tipo 1',
    numero1: 'Número 1',
    tipo2: 'Tipo 2',
    numero2: 'Número 2',
  } } as const

function posicaoGrupo(g: string): number {
  const i = ORDEM_GRUPOS.indexOf(g)
  return i === -1 ? 99 : i
}

export const lerContatos = async () => {
  const res = await listar(contatos)
  return res.records
    .map((r) => ({
      id: r.id,
      nome: texto(r.fields.nome),
      grupo: texto(r.fields.grupo),
      observacao: texto(r.fields.observacao),
      telefones: [
        { tipo: texto(r.fields.tipo1), numero: texto(r.fields.numero1) },
        { tipo: texto(r.fields.tipo2), numero: texto(r.fields.numero2) },
      ].filter((t) => t.numero !== ''),
    }))
    .filter((c) => c.nome !== '')
    .sort(
      (a, b) =>
        posicaoGrupo(a.grupo) - posicaoGrupo(b.grupo) ||
        a.nome.localeCompare(b.nome),
    )
}

export const listContatos = () => lerContatos()

// ---------- Checklists ----------

const checklists = { aba: ABA_checklists, fields: {
    codigo: 'ID',
    item: 'Item',
    checklist: 'Checklist',
    deQuem: 'De quem é',
    data: 'Data',
    parte: 'Parte',
    feito: 'Feito',
  } } as const

export const lerChecklists = async (_email?: string) => {
    const res = await listar(checklists)
    const hoje = diaISO(new Date())
    return res.records
      .map((r) => {
        const bruto = texto(r.fields.checklist)
        const feito = r.fields.feito as unknown
        return {
          id: r.id,
          codigo: texto(r.fields.codigo),
          teste: ehTeste(texto(r.fields.codigo)),
          item: texto(r.fields.item),
          checklistBruto: bruto,
          checklist: semNumero(bruto),
          deQuem: texto(r.fields.deQuem),
          dataISO: paraISO(texto(r.fields.data)),
          parte: texto(r.fields.parte),
          feito:
            feito === true ||
            (typeof feito === 'string' && feito.toUpperCase() === 'TRUE'),
        }
      })
      .filter(
        (c) =>
          c.item !== '' &&
          !c.teste && (c.dataISO === '' || c.dataISO >= hoje),
      )
      .sort(
        (a, b) =>
          a.checklistBruto.localeCompare(b.checklistBruto, 'pt-BR', {
            numeric: true,
          }) ||
          a.parte.localeCompare(b.parte, 'pt-BR', { numeric: true }) ||
          numeroDoId(a.codigo) - numeroDoId(b.codigo),
      )
}

export const listChecklists = () => lerChecklists(meuEmail())


export async function marcarItem({
  data,
}: {
  data: { id: string; feito: boolean }
}) {
  await chamar('marcarItem', { linha: Number(data.id), feito: data.feito })
  limparCache()
  return { ok: true }
}

export async function desmarcarTudo({ data }: { data: { ids: Array<string> } }) {
  await chamar('desmarcarTudo', { linhas: data.ids.map(Number) })
  limparCache()
  return { ok: true }
}

// ---------- Internação ----------
// Aba "Internação": uma linha por internação. Só aparece no app quando
// "Internado agora" = Sim. Para encerrar, trocar para Não (fica o histórico).

const internacao = { aba: 'Internação', fields: {
    deQuem: 'De quem é',
    hospital: 'Hospital',
    onde: 'Onde está',
    visita: 'Horário de visita',
    agora: 'Internado agora',
    cafe: 'Café do acompanhante',
    almoco: 'Almoço do acompanhante',
    jantar: 'Jantar do acompanhante',
  } } as const

export type Internacao = {
  id: string; deQuem: string; hospital: string; onde: string; visita: string
  refeicoes: { nome: string; horario: string }[]
}

export const listInternacoes = async (): Promise<Array<Internacao>> => {
  const res = await listar(internacao)
  return res.records
    .filter((r) => texto(r.fields.agora).toLowerCase() === 'sim')
    .map((r) => ({
      id: r.id,
      deQuem: texto(r.fields.deQuem),
      hospital: texto(r.fields.hospital),
      onde: texto(r.fields.onde),
      visita: texto(r.fields.visita),
      refeicoes: (
        [
          ['Café', r.fields.cafe],
          ['Almoço', r.fields.almoco],
          ['Jantar', r.fields.jantar],
        ] as const
      )
        .map(([nome, v]) => ({ nome, horario: texto(v) }))
        .filter((x) => x.horario !== ''),
    }))
}

// ---------- Diário da Internação ----------
// Aba "Diário da Internação": uma linha por anotação da Nanda ou do Erick.
// Data (dd/mm/aaaa), Hora (HH:MM), Anotação, Quem escreveu, De quem é, Escrito em.

const diario = { aba: 'Diário da Internação', fields: {
    data: 'Data',
    hora: 'Hora',
    texto: 'Anotação',
    quem: 'Quem escreveu',
    deQuem: 'De quem é',
  } } as const

export type Anotacao = {
  id: string; dia: string; hora: string; texto: string; quem: string; deQuem: string
}

/** Nome que aparece no app para quem escreve ("Fernanda" vira "Nanda"). */
export function nomeAutor(nome: string): string {
  return nome === 'Fernanda' ? 'Nanda' : nome
}

/** Só a Nanda e o Erick escrevem no diário. */
export function podeEscreverDiario(): boolean {
  const n = meuEmail()
  return n === 'Fernanda' || n === 'Erick'
}

export const listDiario = async (): Promise<Array<Anotacao>> => {
  const res = await listar(diario)
  return res.records
    .map((r) => ({
      id: r.id,
      dia: paraISO(texto(r.fields.data)),
      hora: horaCurta(texto(r.fields.hora)),
      texto: texto(r.fields.texto),
      quem: nomeAutor(texto(r.fields.quem)),
      deQuem: texto(r.fields.deQuem),
    }))
    .filter((a) => a.dia !== '' && a.texto !== '')
    .sort((a, b) => (a.dia + a.hora).localeCompare(b.dia + b.hora))
}

export function hojeISO(): string {
  return diaISO(new Date())
}

export function agoraHora(): string {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: FUSO,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date())
}

export async function anotarDiario(d: {
  dia: string; hora: string; texto: string; deQuem: string; linha?: string
}) {
  await chamar('anotarDiario', {
    data: dataCurta(d.dia),
    hora: d.hora,
    texto: d.texto,
    deQuem: d.deQuem,
    linha: d.linha ? Number(d.linha) : undefined,
  })
  limparCache()
  return { ok: true }
}

// ---------- Notícias da Internação (página aberta para amigos) ----------
// Aba "Notícias da Internação": só a Nanda escreve. Data, Hora, Tipo, Refeição,
// Como comeu, Texto, De quem é, Escrito em, Corrigido em, Fora da página.

const noticiasAba = { aba: 'Notícias da Internação', fields: {
    data: 'Data',
    hora: 'Hora',
    tipo: 'Tipo',
    refeicao: 'Refeição',
    como: 'Como comeu',
    texto: 'Texto',
    deQuem: 'De quem é',
    fora: 'Fora da página',
  } } as const

/** Só a Nanda escreve as notícias para os amigos. */
export function podeEscreverNoticias(): boolean {
  return meuEmail() === 'Fernanda'
}

export const listNoticias = async (): Promise<Array<Noticia>> => {
  const res = await listar(noticiasAba)
  return ordenar(
    res.records
      .filter((r) => texto(r.fields.fora).toLowerCase() !== 'sim')
      .map((r) => ({
        id: r.id,
        dia: paraISO(texto(r.fields.data)),
        hora: horaCurta(texto(r.fields.hora)),
        tipo: tipoValido(texto(r.fields.tipo)),
        refeicao: texto(r.fields.refeicao),
        como: texto(r.fields.como),
        texto: texto(r.fields.texto),
      })),
  )
}

export async function noticiar(d: {
  dia: string; hora: string; tipo: string; refeicao: string; como: string
  texto: string; deQuem: string; linha?: string; fora?: boolean
}) {
  await chamar('noticiar', {
    data: dataCurta(d.dia),
    hora: d.hora,
    tipo: d.tipo,
    refeicao: d.refeicao,
    como: d.como,
    texto: d.texto,
    deQuem: d.deQuem,
    linha: d.linha ? Number(d.linha) : undefined,
    fora: d.fora === true,
  })
  limparCache()
  return { ok: true }
}

// ---------- Evolução dos exames (uma linha por medição) ----------

const ABA_evolucao = 'Evolução'

const evolucao = { aba: ABA_evolucao, fields: {
    deQuem: 'De quem é',
    grupo: 'Grupo',
    exame: 'Exame',
    data: 'Data',
    valor: 'Valor',
    unidade: 'Unidade',
    minimo: 'Mínimo',
    maximo: 'Máximo',
    local: 'Local',
    link: 'Link',
    obs: 'Observação',
  } } as const

/** "12,4" / "<0,5" / "1.250" -> número (ou null). */
function numeroBR(v: string): number | null {
  const t = v.replace(/[<>≤≥\s]/g, '')
  if (t === '') return null
  const limpo = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t
  const n = Number(limpo)
  return Number.isFinite(n) ? n : null
}

export type Medicao = {
  id: string
  dataISO: string
  dataTexto: string
  valor: number
  valorTexto: string
  minimo: number | null
  maximo: number | null
  local: string
  link: string
  obs: string
}

export type SerieExame = {
  chave: string
  deQuem: string
  grupo: string
  exame: string
  unidade: string
  medicoes: Array<Medicao>
}

export const GRUPOS_EVOLUCAO = [
  'Sangue',
  'Rim',
  'Sais minerais',
  'Inflamação',
  'Açúcar',
  'Fígado',
  'Nutrição',
  'Tireoide',
  'Vitaminas',
  'Músculo',
]

export const listEvolucao = async (): Promise<Array<SerieExame>> => {
  const res = await listar(evolucao)
  const mapa = new Map<string, SerieExame>()
  for (const r of res.records) {
    const exame = texto(r.fields.exame)
    const deQuem = texto(r.fields.deQuem)
    const dataISO = paraISO(texto(r.fields.data))
    const valorTexto = texto(r.fields.valor)
    const valor = numeroBR(valorTexto)
    if (!exame || !dataISO || valor === null) continue
    const chave = `${deQuem}|${exame}`
    let s = mapa.get(chave)
    if (!s) {
      s = {
        chave,
        deQuem,
        grupo: texto(r.fields.grupo) || 'Outros',
        exame,
        unidade: texto(r.fields.unidade),
        medicoes: [],
      }
      mapa.set(chave, s)
    }
    s.medicoes.push({
      id: r.id,
      dataISO,
      dataTexto: dataCurta(dataISO),
      valor,
      valorTexto,
      minimo: numeroBR(texto(r.fields.minimo)),
      maximo: numeroBR(texto(r.fields.maximo)),
      local: texto(r.fields.local),
      link: texto(r.fields.link),
      obs: texto(r.fields.obs),
    })
  }
  const series = [...mapa.values()]
  for (const s of series) s.medicoes.sort((a, b) => a.dataISO.localeCompare(b.dataISO))
  return series
}
