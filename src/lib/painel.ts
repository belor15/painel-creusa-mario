import { chamar, lerAba, limparCache } from '#/lib/api.ts'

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
    situacao: 'Situação',
    destaque: 'Destaque',
    receitadoPor: 'Receitado por',
    ondeRetirar: 'Onde retirar',
    validade: 'Validade da receita',
    laudo: 'Laudo do remédio (LME)',
    renovacao: 'Renovação',
    levar: 'Levar',
    quemFaz: 'Quem faz a receita',
    link: 'Link',
  } } as const

export const lerRemedios = async () => {
  const res = await listar(remedios)
  return res.records
    .map((r) => ({
      id: r.id,
      codigo: texto(r.fields.codigo),
      remedio: texto(r.fields.remedio),
      deQuem: texto(r.fields.deQuem),
      situacao: texto(r.fields.situacao),
      destaque: texto(r.fields.destaque),
      detalhes: [
        { rotulo: 'Receitado por', valor: texto(r.fields.receitadoPor) },
        { rotulo: 'Onde retirar', valor: texto(r.fields.ondeRetirar) },
        { rotulo: 'Validade da receita', valor: texto(r.fields.validade) },
        { rotulo: 'Laudo do remédio (LME)', valor: texto(r.fields.laudo) },
        { rotulo: 'Renovação', valor: texto(r.fields.renovacao) },
        { rotulo: 'O que levar', valor: texto(r.fields.levar) },
        { rotulo: 'Quem faz a receita', valor: texto(r.fields.quemFaz) },
      ].filter((d) => d.valor !== ''),
      link: texto(r.fields.link),
    }))
    .filter((m) => m.remedio !== '')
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
    }))
    .filter((d) => d.pergunta !== '')
}

export const listDuvidas = () => lerDuvidas()

type Duvida = Awaited<ReturnType<typeof lerDuvidas>>[number]
type Compromisso = Awaited<ReturnType<typeof lerAgenda>>['itens'][number]

export type GrupoDuvidas = {
  chave: string
  nome: string
  link: string
  deQuem: string
  /** Dúvidas que vieram de uma consulta que já passou. */
  passadas: boolean
  itens: Array<Duvida & { veioDe: string }>
}

function dataDaConsulta(nome: string): string {
  const m = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(nome)
  return m ? paraISO(m[0]) : ''
}

/**
 * Regras das dúvidas:
 * - "Sim" (resolvido): some da tela.
 * - Consulta ainda não passou (até o fim do dia dela): aparece nela.
 * - Consulta passou: some, a não ser que esteja marcada "Não". Essas vão
 *   para a próxima consulta marcada da mesma pessoa.
 */
export function organizarDuvidas(
  duvidas: Array<Duvida>,
  agenda: Array<Compromisso>,
): Array<GrupoDuvidas> {
  const hoje = diaISO(new Date())
  const grupos: Array<GrupoDuvidas> = []
  function grupo(chave: string, nome: string, link: string, deQuem: string, passadas: boolean) {
    let g = grupos.find((x) => x.chave === chave)
    if (!g) {
      g = { chave, nome, link, deQuem, passadas, itens: [] }
      grupos.push(g)
    }
    return g
  }
  const carregar: Array<Duvida & { dia: string }> = []
  for (const d of duvidas) {
    if (d.resolvido.toLowerCase() === 'sim') continue
    const dia = dataDaConsulta(d.consulta)
    if (!dia || dia >= hoje) {
      grupo(d.consulta, d.consulta, d.link, d.deQuem, false).itens.push({ ...d, veioDe: '' })
    } else if (d.resolvido === 'Não') {
      carregar.push({ ...d, dia })
    }
  }
  for (const d of carregar) {
    const veioDe = `Ficou da consulta de ${d.dia.slice(8, 10)}/${d.dia.slice(5, 7)}`
    const mesmaPessoa = (outro: string) =>
      d.deQuem === '' || outro.includes(d.deQuem) || d.deQuem.includes(outro)
    const proxima = agenda.find(
      (a) =>
        !a.passado &&
        !ehLembrete(a) &&
        a.tipo.toLowerCase().startsWith('consulta') &&
        a.quando.slice(0, 10) >= hoje &&
        mesmaPessoa(a.deQuem),
    )
    if (!proxima) {
      grupo(`prox-${d.deQuem}`, 'Para a próxima consulta (ainda sem data)', '', d.deQuem, true).itens.push({ ...d, veioDe })
      continue
    }
    const diaProx = proxima.quando.slice(0, 10)
    const ja = grupos.find(
      (g) => !g.passadas && dataDaConsulta(g.nome) === diaProx && mesmaPessoa(g.deQuem),
    )
    if (ja) {
      ja.itens.push({ ...d, veioDe })
    } else {
      const nome = `Próxima consulta: ${proxima.compromisso}, ${diaProx.slice(8, 10)}/${diaProx.slice(5, 7)}/${diaProx.slice(0, 4)}`
      grupo(`prox-${proxima.id}`, nome, '', d.deQuem, true).itens.push({ ...d, veioDe })
    }
  }
  return grupos
    .filter((g) => g.itens.length > 0)
    .sort((a, b) => (dataDaConsulta(a.nome) || '9999').localeCompare(dataDaConsulta(b.nome) || '9999'))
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

export const lerChecklists = async (email: string | undefined) => {
    const verTestes = podeVerTestes(email)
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
          (c.teste ? verTestes : c.dataISO === '' || c.dataISO >= hoje),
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
