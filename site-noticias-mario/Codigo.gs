/**
 * Site "Notícias do Mário" – página simples para amigos, abre no navegador pelo link.
 * Totalmente separado do app da família: usa só a planilha própria (NOTICIAS_ID).
 * Aba "Card": hospital, onde está, horário de visita, internado agora (a Nanda edita).
 * Aba "Notícias": uma linha por notícia (escrita pela página com o link da Nanda).
 *
 * Implantar: Implantar > Nova implantação > App da Web
 *   Executar como: Eu  ·  Quem pode acessar: Qualquer pessoa
 * Link dos amigos: o endereço /exec.  Link da Nanda: /exec?k=CHAVE (função mostrarLinkDaNanda).
 */

const NOTICIAS_ID = '1wOnNiRqJ2cW0JlfK2n76NDXvOyb02or5zt9TNgoXxJM' // "Notícias do Mário (site dos amigos)"
const FUSO = 'America/Sao_Paulo'
const CAB = ['Data', 'Hora', 'Tipo', 'Refeição', 'Como comeu', 'Texto', 'Escrito em', 'Corrigido em', 'Fora da página']
const TIPOS = ['Refeição', 'Fisioterapia', 'Avaliação médica', 'Recado']
const COMO = ['Comeu tudo', 'Comeu parte', 'Recusou']

function doGet(e) {
  const k = (e && e.parameter && e.parameter.k) || ''
  const t = HtmlService.createTemplateFromFile('Pagina')
  t.dadosJson = JSON.stringify(lerPublico_())
  t.escreve = chaveOk_(k)
  t.chave = t.escreve ? k : ''
  return t.evaluate()
    .setTitle('Notícias do Mário')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
}

// ---------- Chave da Nanda ----------
function mostrarLinkDaNanda() {
  const p = PropertiesService.getScriptProperties()
  let k = p.getProperty('CHAVE_NANDA')
  if (!k) { k = Utilities.getUuid().replace(/-/g, ''); p.setProperty('CHAVE_NANDA', k) }
  Logger.log('Link da Nanda: ' + ScriptApp.getService().getUrl() + '?k=' + k)
  Logger.log('Link dos amigos: ' + ScriptApp.getService().getUrl())
}
function chaveOk_(k) {
  const certa = PropertiesService.getScriptProperties().getProperty('CHAVE_NANDA')
  return !!certa && k === certa
}

// ---------- Leitura (o que os amigos podem ver) ----------
function lerPublico_() {
  let card = null
  const abaC = SpreadsheetApp.openById(NOTICIAS_ID).getSheetByName('Card')
  if (abaC && abaC.getLastRow() > 1) {
    const v = abaC.getRange(1, 1, 2, abaC.getLastColumn()).getDisplayValues()
    const c = v[0].map(function (h) { return String(h).trim() })
    const r = v[1]
    if (String(r[c.indexOf('Internado agora')]).trim().toLowerCase() !== 'não') {
      card = { hospital: r[c.indexOf('Hospital')], onde: r[c.indexOf('Onde está')], visita: r[c.indexOf('Horário de visita')] }
    }
  }
  const aba = abaNoticias_()
  const n = aba.getLastRow()
  const noticias = []
  if (n > 1) {
    const v = aba.getRange(1, 1, n, aba.getLastColumn()).getDisplayValues()
    const c = v[0].map(function (h) { return String(h).trim() })
    for (let i = 1; i < v.length; i++) {
      const r = {}
      c.forEach(function (h, j) { r[h] = v[i][j] })
      if (!r['Data'] || String(r['Fora da página']).toLowerCase() === 'sim') continue
      noticias.push({ id: i + 1, data: r['Data'], hora: r['Hora'], tipo: r['Tipo'], refeicao: r['Refeição'], como: r['Como comeu'], texto: r['Texto'] })
    }
  }
  return { card: card, noticias: noticias }
}

function abaNoticias_() {
  const ss = SpreadsheetApp.openById(NOTICIAS_ID)
  let aba = ss.getSheetByName('Notícias')
  if (!aba) {
    aba = ss.insertSheet('Notícias')
    aba.getRange(1, 1, 1, CAB.length).setValues([CAB]).setFontWeight('bold')
    aba.setFrozenRows(1)
  }
  return aba
}

// ---------- Escrita (só com a chave da Nanda) ----------
function noticiar(k, d) {
  if (!chaveOk_(k)) throw new Error('Sem permissão')
  const tipo = String(d.tipo || '')
  if (TIPOS.indexOf(tipo) === -1) throw new Error('Tipo inválido')
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(d.data || '')) throw new Error('Data inválida')
  if (!/^\d{2}:\d{2}$/.test(d.hora || '')) throw new Error('Hora inválida')
  const refeicao = tipo === 'Refeição'
  if (!d.fora && refeicao && COMO.indexOf(d.como) === -1) throw new Error('Falta dizer como comeu')
  if (!d.fora && !refeicao && !String(d.texto || '').trim()) throw new Error('Notícia vazia')
  const trava = LockService.getScriptLock()
  trava.waitLock(20000)
  try {
    const aba = abaNoticias_()
    const c = aba.getRange(1, 1, 1, aba.getLastColumn()).getDisplayValues()[0].map(function (h) { return String(h).trim() })
    const agora = Utilities.formatDate(new Date(), FUSO, 'dd/MM/yyyy HH:mm')
    const dados = { 'Data': d.data, 'Hora': d.hora, 'Tipo': tipo, 'Refeição': refeicao ? String(d.refeicao || '') : '', 'Como comeu': refeicao ? d.como : '', 'Texto': refeicao ? '' : String(d.texto).trim() }
    const linha = Number(d.linha) || 0
    if (linha) {
      if (linha < 2 || linha > aba.getLastRow()) throw new Error('Linha não encontrada')
      if (d.fora) dados['Fora da página'] = 'Sim'
      dados['Corrigido em'] = agora
      Object.keys(dados).forEach(function (h) {
        if (d.fora && ['Fora da página', 'Corrigido em'].indexOf(h) === -1) return
        const j = c.indexOf(h); if (j >= 0) aba.getRange(linha, j + 1).setNumberFormat('@').setValue(dados[h])
      })
    } else {
      dados['Escrito em'] = agora
      const nova = c.map(function (h) { return dados[h] || '' })
      aba.getRange(aba.getLastRow() + 1, 1, 1, c.length).setNumberFormat('@').setValues([nova])
    }
  } finally { trava.releaseLock() }
  return lerPublico_()
}
