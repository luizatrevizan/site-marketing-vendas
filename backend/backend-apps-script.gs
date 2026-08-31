/**
 * Backend de leads — Google Apps Script + Google Sheets
 * ----------------------------------------------------
 * Recebe o POST do formulário da landing, grava numa planilha e envia
 * um e-mail de aviso. Sem servidor, sem custo, os dados são seus.
 *
 * COMO PUBLICAR (5 minutos)
 * 1. Crie uma planilha nova em sheets.new e dê um nome (ex. "Leads — site").
 * 2. Nela: Extensões → Apps Script. Apague o conteúdo do Code.gs.
 * 3. Cole TODO este arquivo lá e salve.
 * 4. Edite EMAIL_AVISO (aviso de lead novo) e ADMINS (quem abre o painel).
 *    Crie também um arquivo HTML no projeto chamado exatamente "Painel"
 *    (+ → HTML) e cole nele o conteúdo de Painel.html.
 * 5. Implantar → Nova implantação → tipo "App da Web":
 *      Executar como:      Eu
 *      Quem pode acessar:  Qualquer pessoa
 *    Clique Implantar, autorize (vai aparecer "app não verificado" →
 *    Avançado → Acessar projeto), e copie a URL /exec gerada.
 * 6. Cole essa URL no index.html em:  const ENDPOINT = '...'
 * 7. PAINEL ADMIN: Implantar → Nova implantação → App da Web de novo, agora
 *    com "Quem pode acessar: Somente eu". Essa segunda URL é a do painel —
 *    abre só logada na sua conta Google, com o MFA dela. Guarde nos favoritos.
 *
 * Sempre que alterar este código, faça "Implantar → Gerenciar implantações
 * → editar → Nova versão", senão a URL continua servindo a versão antiga.
 */

const EMAIL_AVISO = 'seu-email@exemplo.com.br';   // ← troque
const NOME_ABA    = 'Leads';

/* Token de leitura do painel admin. Invente uma sequência longa e aleatória
   (ex.: 32 caracteres) e use a MESMA no admin.html. Sem ele, o script não
   devolve nenhum lead. */
/* E-mails que podem abrir o painel. A implantação do painel deve ser criada
   com "Executar como: Eu" e "Quem pode acessar: Somente eu" (ou sua
   organização) — o Google exige login e o MFA da sua conta. */
const ADMINS = ['seu-email@exemplo.com.br'];   // ← troque

const COLUNAS = [
  'data', 'nome', 'email', 'empresa', 'segmento',
  'site', 'crm', 'ads', 'social',
  'verba', 'faturamento', 'objetivo',
  'perfil', 'qualificado', 'origem', 'status'
];

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    const aba = garantirAba_();
    aba.appendRow(COLUNAS.map(c => {
      if (c === 'data') return new Date();
      if (c === 'status') return 'Novo';
      return d[c] || '';
    }));
    avisar_(d);
    return json_({ ok: true });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, erro: String(err) });
  }
}

/**
 * Serve o painel admin (arquivo Painel.html do projeto).
 * Só entrega a página para os e-mails listados em ADMINS; para qualquer
 * outra pessoa devolve um aviso. Na implantação pública (a que recebe o
 * formulário) ninguém está logado, então o painel nunca aparece.
 */
function doGet() {
  if (!ehAdmin_()) {
    return HtmlService.createHtmlOutput(
      '<p style="font:15px/1.5 system-ui;padding:40px">Acesso restrito. Entre com a conta autorizada.</p>'
    );
  }
  return HtmlService.createHtmlOutputFromFile('Painel')
    .setTitle('Painel de Leads')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function ehAdmin_() {
  const email = (Session.getActiveUser().getEmail() || '').toLowerCase();
  return !!email && ADMINS.map(a => a.toLowerCase()).indexOf(email) !== -1;
}

/** Chamado pelo painel via google.script.run — devolve todos os leads. */
function listarLeads() {
  if (!ehAdmin_()) throw new Error('não autorizado');
  const aba = garantirAba_();
  const dados = aba.getDataRange().getValues();
  const cab = dados.shift();
  const leads = dados.map((linha, i) => {
    const o = { _linha: i + 2 };
    cab.forEach((c, j) => { o[c] = (linha[j] instanceof Date) ? linha[j].toISOString() : linha[j]; });
    return o;
  });
  return { ok: true, leads: leads, usuario: Session.getActiveUser().getEmail() };
}

/** Chamado pelo painel — grava o novo status na planilha. */
function atualizarStatus(linha, valor) {
  if (!ehAdmin_()) throw new Error('não autorizado');
  const aba = garantirAba_();
  let col = aba.getDataRange().getValues()[0].indexOf('status');
  if (col === -1) { col = COLUNAS.length - 1; aba.getRange(1, col + 1).setValue('status').setFontWeight('bold'); }
  aba.getRange(Number(linha), col + 1).setValue(valor);
  return { ok: true };
}

function garantirAba_() {
  const p = SpreadsheetApp.getActiveSpreadsheet();
  let aba = p.getSheetByName(NOME_ABA);
  if (!aba) {
    aba = p.insertSheet(NOME_ABA);
    aba.appendRow(COLUNAS);
    aba.getRange(1, 1, 1, COLUNAS.length).setFontWeight('bold');
    aba.setFrozenRows(1);
  }
  return aba;
}

function avisar_(d) {
  const prioridade = d.qualificado === 'sim' ? '🔥 QUALIFICADO' : 'a revisar';
  const corpo = [
    'Novo lead pelo site — ' + prioridade,
    '',
    'Nome:        ' + (d.nome || '—'),
    'E-mail:      ' + (d.email || '—'),
    'Empresa:     ' + (d.empresa || '—'),
    'Segmento:    ' + (d.segmento || '—'),
    '',
    'Perfil:      ' + (d.perfil || '—'),
    'Site:        ' + (d.site || '—'),
    'CRM:         ' + (d.crm || '—'),
    'Anúncios:    ' + (d.ads || '—'),
    'Redes:       ' + (d.social || '—'),
    'Verba:       ' + (d.verba || '—'),
    'Faturamento: ' + (d.faturamento || '—'),
    '',
    'Objetivo:',
    (d.objetivo || '—'),
    '',
    'Origem: ' + (d.origem || '—')
  ].join('\n');

  MailApp.sendEmail({
    to: EMAIL_AVISO,
    subject: 'Lead: ' + (d.empresa || d.nome || 'sem nome') + ' — ' + prioridade,
    body: corpo,
    replyTo: d.email || undefined
  });
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
