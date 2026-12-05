/* MinhaCasa (antigo MinhaCasa) — app.js
 * Mesmo desenho e mesmas regras do "Gastos da Casa", com categorias e subcategorias
 * definidas por cada família. Dados criptografados no aparelho (AES-GCM 256, chave
 * derivada da senha da casa com PBKDF2-SHA256) antes de irem ao Firebase.
 */
(function () {
'use strict';

// Idiomas (20/11/2026): T('texto em português') devolve o texto no idioma escolhido (i18n.js).
var I18N = window.MCI18N || { lang: 'pt', locale: 'pt-BR', T: function (s) { return s; }, traduzirPagina: function () {}, definir: function () { return false; } };
var T = I18N.T;
// Diagnóstico (20/11/2026): se algo der erro enquanto a tela de carregamento está aberta, mostra o erro nela
// (em vez de ficar parado em "Abrindo a casa…"), para o usuário poder mandar um print.
(function () {
  function mostrar(msg) {
    try {
      var l = document.getElementById('app-loading'), t = document.getElementById('ld-txt');
      if (!l || l.style.display === 'none' || !t) return;
      var d = document.getElementById('ld-erro');
      if (!d) { d = document.createElement('div'); d.id = 'ld-erro'; d.style.cssText = 'margin-top:14px;max-width:520px;padding:10px 12px;border-radius:10px;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;font:12px/1.4 ui-monospace,Menlo,Consolas,monospace;white-space:pre-wrap;word-break:break-word;text-align:left'; l.appendChild(d); }
      d.textContent = (d.textContent ? d.textContent + '\n' : '') + String(msg).slice(0, 400);
    } catch (e) {}
  }
  window.addEventListener('error', function (e) { mostrar((e.message || 'erro') + (e.filename ? ' @ ' + e.filename.split('/').pop() + ':' + e.lineno : '')); });
  window.addEventListener('unhandledrejection', function (e) { var r = e.reason; mostrar('Promise: ' + (r && (r.stack || r.message || r.code) || r)); });
})();
I18N.traduzirPagina(document.body);

var VERSAO = '2.35.69';
// Ao mudar a VERSAO com algo que o usuário percebe, acrescente uma entrada NO TOPO de NOVIDADES (20/11/2026).
var NOVIDADES = [
  { v: '2.35.0', d: '23/11/2026', itens: [
    '<b>💳 Gastos por cartão</b>: em Ajustes → Cartões, cadastre os cartões da casa e marque o seu principal ⭐. Ao registrar, ele já vem escolhido; toque em "trocar" se a compra foi em outro cartão ou em dinheiro. Com Apple Pay, o app reconhece o cartão sozinho. Nos Relatórios aparece quanto foi em cada cartão, e no Histórico dá para filtrar.',
    'Usa <b>mais de um cartão no Apple Pay</b>? Reinstale o atalho em Ajustes → Lançar ao pagar e marque todos os seus cartões: assim o app sabe em qual cartão foi cada compra.'
  ] },
  { v: '2.33.1', d: '20/11/2026', itens: [
    'O aviso de atualização mostra só o que mudou desde a última vez que você o viu, em qualquer aparelho.'
  ] },
  { v: '2.33.0', d: '20/11/2026', itens: [
    '<b>🌐 Idiomas, etapa 2</b>: relatórios (semanal, por categoria e completo), projeção, gráficos, ajudas do ?, conferir com o banco, Apple Pay e novidades agora aparecem no idioma escolhido.',
    '<b>🏷️ Categorias no seu idioma</b>: as categorias padrão do app (Carro, Supermercado…) aparecem traduzidas sozinhas. Para as suas, edite a categoria em Ajustes e preencha <b>Nomes em outros idiomas</b>: cada pessoa da casa vê no idioma dela.'
  ] },
  { v: '2.32.0', d: '20/11/2026', itens: [
    '<b>🌐 Idiomas</b>: o app agora fala português, inglês e francês. Escolha na tela de entrada (PT · EN · FR) ou em Ajustes → Idioma. Cada pessoa da casa escolhe o seu. (Primeira etapa: telas principais. As demais telas chegam nas próximas versões.)'
  ] },
  { v: '2.31.6', d: '20/11/2026', itens: [
    'O nome MinhaCasa™ agora aparece com o símbolo de marca (™).',
    'Logo novo: uma casa com barras que sobem, mostrando o orçamento da família sob controle. Para ver o ícone novo na tela do iPhone, apague o atalho antigo e adicione o app de novo à Tela de Início.'
  ] },
  { v: '2.31.3', d: '20/11/2026', itens: [
    'O aviso de atualização agora mostra tudo o que mudou desde a última vez que você abriu o app, e não só a última mudança. A lista completa fica em Ajustes → Novidades.'
  ] },
  { v: '2.31.2', d: '20/11/2026', itens: [
    'Subcategorias aparecem sempre em ordem alfabética, de A a Z.',
    'No Relatório completo, um aviso explica quando escolher 3, 6 ou 12 ciclos ainda não muda nada (porque ainda não há ciclos fechados suficientes).'
  ] },
  { v: '2.31.1', d: '20/11/2026', itens: [
    '<b>🏦 Banco sem leitura própria</b> (ex.: Desjardins): a tela de conferência explica, passo a passo, como o app pergunta as colunas uma vez e guarda a resposta.'] },
  { v: '2.31.0', d: '20/11/2026', itens: [
    '<b>🏦 Vários cartões de uma vez</b>: em Conferir com o banco, escolha todos os arquivos juntos (um por cartão ou conta, de bancos diferentes). O app reconhece o banco de cada um e mostra de qual arquivo veio cada lançamento.',
    '<b>🏦 Tela da conferência em passos</b>, com ? em cada grupo do resultado explicando o que fazer.'] },
  { v: '2.30.0', d: '20/11/2026', itens: [
    '<b>❓ Botões de ajuda</b>: na Projeção e nos relatórios, toque no <b>?</b> ao lado de um número ou título para ver o que ele quer dizer.',
    '<b>🔔 Novidades</b>: quando o app for atualizado, esta janela mostra o que mudou. Para rever, vá em Ajustes → Novidades.'] },
  { v: '2.29.5', d: '19/11/2026', itens: [
    '<b>📲 Lançar ao pagar com Apple Pay</b>: pagou por aproximação com o iPhone ou o relógio, o app abre com a loja e o valor. Configure em Ajustes → Lançar ao pagar.'] },
  { v: '2.28.3', d: '16/11/2026', itens: [
    '<b>↩ Devoluções</b>: em Registrar, escolha Devolução e a compra de origem. A devolução aparece em verde e desconta da categoria.'] },
  { v: '2.27.4', d: '16/11/2026', itens: [
    '<b>🏦 Conferir com o banco</b>: agora dá para corrigir a data quando o valor bate e só a data é diferente.'] },
  { v: '2.24.0', d: '16/11/2026', itens: [
    '<b>🏦 Conferir com o banco</b>: carregue o extrato do banco (OFX ou CSV) e veja o que falta lançar, o que tem valor diferente e o que está certo. Em Ajustes.'] }
];
var PBKDF2_ITER = 310000;
var VERIF_TEXTO = 'HOMEVAULT-OK';
var PARC = 'parcelados';
// Parcelados desligados (pedido em 13/11/2026). Para religar, troque para true.
var COM_PARCELADOS = false;
var PALETA = ['#e53935', '#fb8c00', '#43a047', '#0284c7', '#00897b', '#d81b60', '#6d4c41', '#3949ab', '#f4511e', '#8e24aa', '#546e7a', '#c0a000'];
var ICO_P = {"edit": "<path d=\"M12 20h9\"/><path d=\"M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z\"/>", "trash": "<path d=\"M3 6h18\"/><path d=\"M8 6V4h8v2\"/><path d=\"M19 6l-1 14H6L5 6\"/><path d=\"M10 11v6M14 11v6\"/>", "check": "<path d=\"M20 6 9 17l-5-5\"/>", "file": "<path d=\"M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z\"/><path d=\"M14 3v6h6\"/>", "sliders": "<path d=\"M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6\"/>", "lock": "<rect x=\"4\" y=\"11\" width=\"16\" height=\"10\" rx=\"2\"/><path d=\"M8 11V7a4 4 0 0 1 8 0v4\"/>", "download": "<path d=\"M12 3v12M7 10l5 5 5-5M4 21h16\"/>", "upload": "<path d=\"M12 15V3M7 8l5-5 5 5M4 21h16\"/>", "table": "<rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M3 10h18M9 4v16\"/>", "plus": "<path d=\"M12 5v14M5 12h14\"/>", "logout": "<path d=\"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4\"/><path d=\"M16 17l5-5-5-5M21 12H9\"/>", "calendar": "<rect x=\"3\" y=\"4\" width=\"18\" height=\"18\" rx=\"2\"/><path d=\"M16 2v4M8 2v4M3 10h18\"/>", "pie": "<path d=\"M21 12A9 9 0 1 1 12 3v9z\"/><path d=\"M21 12a9 9 0 0 0-9-9\"/>", "trend": "<path d=\"M3 17l6-6 4 4 8-8\"/><path d=\"M15 7h6v6\"/>", "key": "<circle cx=\"7.5\" cy=\"15.5\" r=\"4.5\"/><path d=\"m10.7 12.3 9.8-9.8M17 6l3 3M14.5 8.5l2.5 2.5\"/>", "compass": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"m15.5 8.5-2 5-5 2 2-5z\"/>"};
function ICO(n) { return '<svg class="ic" aria-hidden="true" viewBox="0 0 24 24">' + ICO_P[n] + '</svg>'; }
var EMOJIS = ['🚗', '⛽', '🛒', '🛍️', '🏠', '💡', '✈️', '🍽️', '☕', '🩺', '💊', '🐾', '👕', '📚', '🎓', '🎉', '🎮', '💳', '🏦', '📱', '🔧', '👶', '🏋️', '💇', '🎁', '🍺', '🧾', '📦', '⚽', '🏖️'];
var MESES = I18N.meses || ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
var DIAS_C = I18N.diasCurtos || ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
var MESES_C = I18N.mesesCurtos || ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

// ═════════════════════════ utilitários ═════════════════════════
function $(id) { return document.getElementById(id); }
function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
var ALFA = 'abcdefghijkmnpqrstuvwxyz23456789';
function rid(n) {
  var b = new Uint8Array(n), s = '';
  crypto.getRandomValues(b);
  for (var i = 0; i < n; i++) s += ALFA[b[i] % ALFA.length];
  return s;
}
function isoDe(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function hoje() { return isoDe(new Date()); }
function mesAtual() { return hoje().slice(0, 7); }
function dataObj(s) { return new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10), 12); }
function proxDia(s) { var d = dataObj(s); d.setDate(d.getDate() + 1); return isoDe(d); }
function diasEntre(a, b) { return Math.round((dataObj(b) - dataObj(a)) / 86400000); }
function ultimoDiaMes(ym) { return isoDe(new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0)); }
function addMeses(dataStr, meses) {
  var ano = +dataStr.slice(0, 4), mes = +dataStr.slice(5, 7) - 1, dia = +dataStr.slice(8, 10);
  var nm = mes + meses, na = ano + Math.floor(nm / 12);
  nm = ((nm % 12) + 12) % 12;
  dia = Math.min(dia, new Date(na, nm + 1, 0).getDate());
  return na + '-' + String(nm + 1).padStart(2, '0') + '-' + String(dia).padStart(2, '0');
}
function formatarData(s) {
  if (!s) return '';
  if (I18N.lang === 'en') return MESES_C[+s.slice(5, 7) - 1] + ' ' + (+s.slice(8, 10)) + ', ' + s.slice(0, 4); // Nov 20, 2026
  return s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4);
}
// "20 nov" (pt, fr) ou "Nov 20" (en)
function diaMes(s) { var d = +s.slice(8, 10), m = MESES_C[+s.slice(5, 7) - 1]; return I18N.lang === 'en' ? m + ' ' + d : d + ' ' + m.toLowerCase(); }
function nomeMes(k) { return MESES[+k.slice(5, 7) - 1] + ' ' + k.slice(0, 4); }
var SIMB = { CAD: 'CA$', USD: 'US$', BRL: 'R$', EUR: '€' };
function moeda() { return (S.cfg && S.cfg.moeda) || 'CAD'; }
function formatar(n) {
  n = +n || 0;
  var neg = n < 0; n = Math.abs(n);
  var br = moeda() === 'BRL' || moeda() === 'EUR';
  var s = n.toFixed(2), int = s.slice(0, -3), dec = s.slice(-2);
  int = int.replace(/\B(?=(\d{3})+(?!\d))/g, br ? '.' : ',');
  return (neg ? '-' : '') + SIMB[moeda()] + ' ' + int + (br ? ',' : '.') + dec;
}
// Aceita "12,50", "12.50", "1.234,56", "1,234.56", "1.500", "R$ 7,5" → número (2 casas).
// Recusa (NaN): negativo, letras, mais de 2 casas decimais, milhar mal formado e valores acima de 10 milhões (14/11/2026).
var VALOR_MAX = 10000000;
function lerValor(txt) {
  var s = String(txt == null ? '' : txt).trim().replace(/^(CA\$|US\$|R\$|\$|€)\s*/i, '').replace(/\s+/g, '');
  if (!s || /[^\d.,]/.test(s)) return NaN;
  var ult = Math.max(s.lastIndexOf(','), s.lastIndexOf('.')), intp = s, decp = '';
  var temDois = s.indexOf(',') >= 0 && s.indexOf('.') >= 0, sep = ult >= 0 ? s.charAt(ult) : '';
  var nSep = sep ? s.split(sep).length - 1 : 0;
  if (ult >= 0) {
    var depois = s.slice(ult + 1);
    if (temDois || (nSep === 1 && depois.length !== 3)) { intp = s.slice(0, ult); decp = depois; if (decp.length > 2 || !decp.length) return NaN; }
    else { intp = s; decp = ''; }
  }
  var grupos = intp.split(/[.,]/);
  if (grupos.length > 1) {
    if (!/^\d{1,3}$/.test(grupos[0]) || /^0/.test(grupos[0])) return NaN;
    for (var g = 1; g < grupos.length; g++) if (!/^\d{3}$/.test(grupos[g])) return NaN;
  }
  var n = parseFloat(grupos.join('') + (decp ? '.' + decp : ''));
  if (!isFinite(n) || n > VALOR_MAX) return NaN;
  return Math.round(n * 100) / 100;
}
function numTxt(v) { return v ? String(v).replace('.', moeda() === 'BRL' || moeda() === 'EUR' ? ',' : '.') : ''; }
var _tmr = null;
function mostrarToast(ic, msg, ms) {
  $('ti').textContent = ic; $('tm').textContent = msg;
  var t = $('toast'); t.classList.add('visivel');
  clearTimeout(_tmr); _tmr = setTimeout(function () { t.classList.remove('visivel'); }, ms || 2400);
}
function alfa(cor, a) { return cor + a; } // cor "#rrggbb" + alfa hex "22"

// ═════════════════════════ criptografia ═════════════════════════
var enc = new TextEncoder(), dec = new TextDecoder();
function b64(buf) {
  var bytes = new Uint8Array(buf), s = '';
  for (var i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function unb64(str) { var s = atob(str), b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
function derivarChave(senha, saltB64) {
  return crypto.subtle.importKey('raw', enc.encode(senha), 'PBKDF2', false, ['deriveKey']).then(function (base) {
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: unb64(saltB64), iterations: PBKDF2_ITER, hash: 'SHA-256' },
      base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  });
}
function cifrar(chave, obj) {
  var iv = crypto.getRandomValues(new Uint8Array(12));
  return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, chave, enc.encode(JSON.stringify(obj)))
    .then(function (ct) { return { iv: b64(iv), d: b64(ct) }; });
}
// Prova da senha da casa (14/11/2026): valor que só quem tem a chave consegue calcular.
// As regras do Firebase exigem convite + ':' + prova para entrar, então o link sozinho não basta.
// AES-GCM com IV fixo só neste texto constante: o resultado é sempre o mesmo e não revela a chave.
function provaDaChave(chave) {
  return crypto.subtle.encrypt({ name: 'AES-GCM', iv: new Uint8Array(12) }, chave, enc.encode('minhacasa:prova:v1'))
    .then(function (ct) { return crypto.subtle.digest('SHA-256', ct); })
    .then(function (h) { return Array.prototype.map.call(new Uint8Array(h), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); });
}
function decifrar(chave, pac) {
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(pac.iv) }, chave, unb64(pac.d))
    .then(function (pt) { return JSON.parse(dec.decode(pt)); });
}
var IDB = {
  abrir: function () {
    return new Promise(function (ok, erro) {
      var r = indexedDB.open('homevault', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('chaves'); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { erro(r.error); };
    });
  },
  op: function (modo, fn) {
    return IDB.abrir().then(function (db) {
      return new Promise(function (ok, erro) {
        var tx = db.transaction('chaves', modo), req = fn(tx.objectStore('chaves'));
        tx.oncomplete = function () { ok(req && req.result); };
        tx.onerror = function () { erro(tx.error); };
      });
    });
  },
  get: function (k) { return IDB.op('readonly', function (s) { return s.get(k); }).catch(function () { return null; }); },
  set: function (k, v) { return IDB.op('readwrite', function (s) { return s.put(v, k); }).catch(function () {}); },
  del: function (k) { return IDB.op('readwrite', function (s) { return s.delete(k); }).catch(function () {}); }
};

// ═════════════════════════ estado ═════════════════════════
var S = {
  user: null, casa: null, chave: null, meta: null,
  cfg: null, raw: {}, perfis: {}, membros: {}, refs: [],
  tela: 'inicio', per: { hist: 'periodo', rel: 'periodo', relcat: 'periodo', proj: 'periodo' },
  mesHist: mesAtual(), rcCat: null,
  add: { cat: null, sub: null, nParc: 1, parcIni: 1, editId: null }
};
var db, auth;

// ═════════════════════════ categorias ═════════════════════════
function catsPadrao() {
  // nomes no idioma de quem cria a casa; os outros veem no idioma deles (nomeVis)
  function c(emoji, nome, cor, subs) { return { id: rid(8), emoji: emoji, nome: padT(nome), cor: cor, orc: 0, subs: subs.map(function (n) { return { id: rid(8), nome: padT(n) }; }) }; }
  return [
    c('🚗', 'Carro', '#e53935', ['Combustível', 'Manutenção', 'Seguro', 'Estacionamento', 'Outros']),
    c('🛒', 'Supermercado', '#43a047', ['Supermercado', 'Feira', 'Padaria', 'Farmácia']),
    c('🛍️', 'Diversos', '#fb8c00', ['Roupas', 'Restaurantes', 'Lazer', 'Assinaturas', 'Saúde', 'Pets', 'Outros']),
    c('🏠', 'Casa', '#00897b', ['Aluguel / Financiamento', 'Luz', 'Água', 'Internet / Telefone', 'Manutenção']),
    c('✈️', 'Viagens', '#0284c7', ['Hospedagem', 'Alimentação', 'Transporte', 'Passeios'])
  ];
}
// ── Nomes de categorias e subcategorias no idioma de quem vê (20/11/2026) ──
// O nome guardado (nome) é o que a família digitou e não muda. Para mostrar:
//  1) a tradução que a família escreveu na categoria (tr.pt / tr.en / tr.fr);
//  2) se for um nome padrão do app (Carro, Supermercado…), a tradução pronta;
//  3) senão, o nome como foi digitado.
var PAD_CAT = {
  'Carro': ['Car', 'Voiture'], 'Combustível': ['Fuel', 'Essence'], 'Manutenção': ['Maintenance', 'Entretien'], 'Seguro': ['Insurance', 'Assurance'],
  'Estacionamento': ['Parking', 'Stationnement'], 'Outros': ['Other', 'Autres'], 'Supermercado': ['Groceries', 'Épicerie'], 'Mercado': ['Groceries', 'Épicerie'],
  'Feira': ['Farmers’ market', 'Marché'], 'Padaria': ['Bakery', 'Boulangerie'], 'Farmácia': ['Pharmacy', 'Pharmacie'], 'Diversos': ['Miscellaneous', 'Divers'],
  'Roupas': ['Clothing', 'Vêtements'], 'Restaurantes': ['Restaurants', 'Restaurants'], 'Lazer': ['Leisure', 'Loisirs'], 'Assinaturas': ['Subscriptions', 'Abonnements'],
  'Saúde': ['Health', 'Santé'], 'Pets': ['Pets', 'Animaux'], 'Casa': ['Home', 'Maison'], 'Aluguel / Financiamento': ['Rent / Mortgage', 'Loyer / Hypothèque'],
  'Luz': ['Electricity', 'Électricité'], 'Água': ['Water', 'Eau'], 'Internet / Telefone': ['Internet / Phone', 'Internet / Téléphone'], 'Viagens': ['Travel', 'Voyages'],
  'Hospedagem': ['Lodging', 'Hébergement'], 'Alimentação': ['Food', 'Repas'], 'Transporte': ['Transportation', 'Transport'], 'Passeios': ['Outings', 'Sorties'],
  'Categoria': ['Category', 'Catégorie'], 'Sub': ['Sub', 'Sous']
};
// Nomes comuns que as famílias costumam criar (não são padrão do app, mas têm tradução óbvia)
var COMUNS = {
  'Carros': ['Cars', 'Voitures'], 'Veículo': ['Vehicle', 'Véhicule'], 'Veículos': ['Vehicles', 'Véhicules'], 'Moto': ['Motorcycle', 'Moto'],
  'Academia': ['Gym', 'Gym'], 'Ginástica': ['Gym', 'Gym'], 'Esportes': ['Sports', 'Sports'], 'Esporte': ['Sports', 'Sports'],
  'Juros': ['Interest', 'Intérêts'], 'Parcelamentos': ['Installments', 'Versements'], 'Parcelamento': ['Installments', 'Versements'], 'Parcelas': ['Installments', 'Versements'],
  'Juros Parcelamentos': ['Interest & installments', 'Intérêts et versements'], 'Juros e Parcelamentos': ['Interest & installments', 'Intérêts et versements'],
  'Empréstimo': ['Loan', 'Prêt'], 'Empréstimos': ['Loans', 'Prêts'], 'Dívidas': ['Debts', 'Dettes'], 'Cartão de crédito': ['Credit card', 'Carte de crédit'], 'Cartões': ['Cards', 'Cartes'],
  'Taxas': ['Fees', 'Frais'], 'Tarifas': ['Fees', 'Frais'], 'Tarifas bancárias': ['Bank fees', 'Frais bancaires'], 'Impostos': ['Taxes', 'Impôts'], 'Multas': ['Fines', 'Amendes'],
  'Investimentos': ['Investments', 'Placements'], 'Poupança': ['Savings', 'Épargne'], 'Reserva': ['Savings', 'Épargne'],
  'Educação': ['Education', 'Éducation'], 'Escola': ['School', 'École'], 'Faculdade': ['College', 'Université'], 'Cursos': ['Courses', 'Cours'], 'Curso': ['Course', 'Cours'], 'Livros': ['Books', 'Livres'],
  'Filhos': ['Kids', 'Enfants'], 'Crianças': ['Kids', 'Enfants'], 'Bebê': ['Baby', 'Bébé'], 'Babá': ['Babysitter', 'Gardienne'], 'Creche': ['Daycare', 'Garderie'], 'Mesada': ['Allowance', 'Argent de poche'],
  'Presentes': ['Gifts', 'Cadeaux'], 'Doações': ['Donations', 'Dons'], 'Igreja': ['Church', 'Église'], 'Dízimo': ['Tithe', 'Dîme'], 'Ofertas': ['Offerings', 'Offrandes'],
  'Beleza': ['Beauty', 'Beauté'], 'Cabeleireiro': ['Hair salon', 'Coiffeur'], 'Barbeiro': ['Barber', 'Barbier'], 'Cuidados pessoais': ['Personal care', 'Soins personnels'], 'Higiene': ['Hygiene', 'Hygiène'],
  'Limpeza': ['Cleaning', 'Ménage'], 'Diarista': ['Housekeeper', 'Femme de ménage'], 'Lavanderia': ['Laundry', 'Buanderie'], 'Gás': ['Gas', 'Gaz'], 'Condomínio': ['Condo fees', 'Frais de copropriété'],
  'Aluguel': ['Rent', 'Loyer'], 'Financiamento': ['Mortgage', 'Hypothèque'], 'IPTU': ['Property tax', 'Taxe foncière'], 'Reforma': ['Renovation', 'Rénovation'], 'Móveis': ['Furniture', 'Meubles'],
  'Decoração': ['Decor', 'Décoration'], 'Jardim': ['Garden', 'Jardin'], 'Eletrônicos': ['Electronics', 'Électronique'], 'Telefone': ['Phone', 'Téléphone'], 'Celular': ['Cell phone', 'Cellulaire'], 'Internet': ['Internet', 'Internet'],
  'Gasolina': ['Gas', 'Essence'], 'Pedágio': ['Tolls', 'Péages'], 'Lavagem': ['Car wash', 'Lave-auto'], 'Uber': ['Uber', 'Uber'], 'Táxi': ['Taxi', 'Taxi'], 'Ônibus': ['Bus', 'Autobus'],
  'Transporte público': ['Public transit', 'Transport en commun'], 'Seguro do carro': ['Car insurance', 'Assurance auto'], 'Seguro de vida': ['Life insurance', 'Assurance vie'],
  'Médico': ['Doctor', 'Médecin'], 'Consultas': ['Appointments', 'Rendez-vous'], 'Dentista': ['Dentist', 'Dentiste'], 'Exames': ['Medical tests', 'Examens'], 'Remédios': ['Medication', 'Médicaments'],
  'Plano de saúde': ['Health insurance', 'Assurance santé'], 'Ótica': ['Eyewear', 'Optique'], 'Óculos': ['Glasses', 'Lunettes'], 'Vestuário': ['Clothing', 'Vêtements'], 'Calçados': ['Shoes', 'Chaussures'],
  'Ração': ['Pet food', 'Nourriture pour animaux'], 'Veterinário': ['Vet', 'Vétérinaire'], 'Pet shop': ['Pet store', 'Animalerie'], 'Banho e tosa': ['Grooming', 'Toilettage'],
  'Férias': ['Vacation', 'Vacances'], 'Passagens': ['Tickets', 'Billets'], 'Hotel': ['Hotel', 'Hôtel'], 'Viagem': ['Travel', 'Voyage'],
  'Delivery': ['Delivery', 'Livraison'], 'Lanches': ['Snacks', 'Collations'], 'Café': ['Coffee', 'Café'], 'Bares': ['Bars', 'Bars'], 'Bebidas': ['Drinks', 'Boissons'], 'Cinema': ['Movies', 'Cinéma'],
  'Hobbies': ['Hobbies', 'Loisirs'], 'Streaming': ['Streaming', 'Streaming'], 'Assinatura': ['Subscription', 'Abonnement'], 'Supermercados': ['Groceries', 'Épicerie'], 'Mercados': ['Groceries', 'Épicerie'],
  'Restaurante': ['Restaurant', 'Restaurant'], 'Comida': ['Food', 'Nourriture'], 'Salário': ['Salary', 'Salaire'], 'Renda': ['Income', 'Revenu'], 'Correios': ['Postage', 'Poste'],
  'Contas': ['Bills', 'Factures'], 'Contas da casa': ['Household bills', 'Factures de la maison'], 'Despesas fixas': ['Fixed expenses', 'Dépenses fixes'], 'Despesas': ['Expenses', 'Dépenses'],
  'Pessoal': ['Personal', 'Personnel'], 'Trabalho': ['Work', 'Travail'], 'Família': ['Family', 'Famille'], 'Emergência': ['Emergency', 'Urgence'], 'Emergências': ['Emergencies', 'Urgences'], 'Extras': ['Extras', 'Extras']
};
Object.keys(COMUNS).forEach(function (k) { if (!PAD_CAT[k]) PAD_CAT[k] = COMUNS[k]; });
function chaveNome(s) { return String(s || '').trim().toLowerCase().replace(/\s+/g, ' '); }
// Nome composto de palavras conhecidas ("Juros / Parcelas", "Seguro e Manutenção"): traduz palavra por palavra
function trPalavras(nome, L) {
  L = L || I18N.lang; if (L === 'pt') return null;
  var partes = String(nome || '').trim().split(/(\s*\/\s*|\s*&\s*|\s*,\s*|\s+-\s+|\s+e\s+)/i), ok = 0, out = [];
  if (partes.length < 3) return null;
  for (var i = 0; i < partes.length; i++) {
    var p = partes[i];
    if (i % 2) { out.push(/^\s*e\s*$/i.test(p) ? (L === 'en' ? ' & ' : ' et ') : p); continue; }
    var k = PAD_IDX[chaveNome(p)]; if (!k) return null;
    out.push(PAD_CAT[k][L === 'en' ? 0 : 1]); ok++;
  }
  return ok ? out.join('') : null;
}
var PAD_IDX = (function () {
  var m = {};
  Object.keys(PAD_CAT).forEach(function (pt) { [pt, PAD_CAT[pt][0], PAD_CAT[pt][1]].forEach(function (v) { var k = chaveNome(v); if (!m[k]) m[k] = pt; }); });
  return m;
})();
function padT(pt) { var t = PAD_CAT[pt]; return !t || I18N.lang === 'pt' ? pt : t[I18N.lang === 'en' ? 0 : 1]; }
function nomeVis(o) {
  if (!o) return '';
  var tr = o.tr, L = I18N.lang;
  if (tr && tr[L]) return tr[L];
  var p = PAD_IDX[chaveNome(o.nome)];
  return p ? padT(p) : (trPalavras(o.nome) || o.nome);
}
// lista em ordem alfabética pelo nome que a pessoa vê
function ordenarVis(arr) { return arr.slice().sort(function (a, b) { return String(nomeVis(a)).localeCompare(String(nomeVis(b)), I18N.locale, { sensitivity: 'base', numeric: true }); }); }
var IDIOMAS_TR = ['pt', 'en', 'fr'];
function limparTr(tr) {
  if (!tr || typeof tr !== 'object') return null;
  var o = {}, tem = false;
  IDIOMAS_TR.forEach(function (l) { var v = txtCurto(String(tr[l] == null ? '' : tr[l]).trim(), 40); if (v) { o[l] = v; tem = true; } });
  return tem ? o : null;
}
function periodoMesAtual() { var m = mesAtual(); return { inicio: m + '-01', fim: ultimoDiaMes(m) }; }
// Garante o formato v2 (também converte casas criadas na versão 1)
function normalizarCfg(c) {
  var mudou = false;
  c = c || {};
  if (c.v !== 2) {
    c.cats = (c.cats || []).filter(function (x) { return x.tipo !== 'receita'; }).map(function (x, i) {
      return { id: x.id, emoji: x.emoji || '📦', nome: x.nome, cor: x.cor || PALETA[i % PALETA.length], orc: +x.orc || 0, subs: x.subs || [] };
    });
    if (c.limite == null) c.limite = 0;
    if (!c.alertaPct) c.alertaPct = 80;
    if (!c.periodo) c.periodo = periodoMesAtual();
    if (c.orcParc == null) c.orcParc = 0;
    c.v = 2; mudou = true;
  }
  limparCfg(c);
  return { cfg: c, mudou: mudou };
}
// Segurança (14/11/2026): tudo o que vem do banco ou de um backup é conferido antes de ir para a tela.
// Ids só com letras, números, _ e -; cores só no formato #rrggbb; textos com tamanho máximo.
var ID_OK = /^[A-Za-z0-9_-]{1,64}$/, COR_OK = /^#[0-9a-fA-F]{6}$/, DATA_OK = /^\d{4}-\d{2}-\d{2}$/;
function txtCurto(v, max) { return String(v == null ? '' : v).slice(0, max); }
// Subcategorias sempre em ordem alfabética, de A a Z, ignorando acentos e maiúsculas (17/11/2026)
function ordenarSubs(arr) { return arr.slice().sort(function (a, b) { return String(a.nome).localeCompare(String(b.nome), I18N.locale, { sensitivity: 'base', numeric: true }); }); }
function limparCfg(c) {
  c.nome = txtCurto(c.nome || T('Minha casa'), 60);
  if (!SIMB[c.moeda]) c.moeda = 'CAD';
  c.limite = isFinite(+c.limite) && +c.limite > 0 ? +c.limite : 0;
  c.alertaPct = isFinite(+c.alertaPct) && +c.alertaPct > 0 ? Math.min(100, +c.alertaPct) : 80;
  if (!c.periodo || !DATA_OK.test(c.periodo.inicio) || !DATA_OK.test(c.periodo.fim)) c.periodo = periodoMesAtual();
  c.cats = (Array.isArray(c.cats) ? c.cats : []).filter(function (x) { return x && ID_OK.test(x.id); }).map(function (x, i) {
    var o = { id: x.id, emoji: txtCurto(x.emoji || '📦', 8), nome: txtCurto(x.nome || T('Categoria'), 40),
      cor: COR_OK.test(x.cor) ? x.cor : PALETA[i % PALETA.length], orc: isFinite(+x.orc) && +x.orc > 0 ? +x.orc : 0,
      subs: ordenarSubs((Array.isArray(x.subs) ? x.subs : []).filter(function (u) { return u && ID_OK.test(u.id); }).map(function (u) { var s = { id: u.id, nome: txtCurto(u.nome || T('Sub'), 40) }, t = limparTr(u.tr); if (t) s.tr = t; return s; })) };
    var tc = limparTr(x.tr); if (tc) o.tr = tc;
    return o;
  });
  // cartões da casa (23/11/2026): {id, nome, banco (banco ou apelido livre), cor, ap (nomes que o Apple Pay usa)}
  // 'fim' (4 últimos números) era da 1ª versão: fica guardado nos cartões antigos, mas não é mais pedido nem mostrado.
  c.cartoes = (Array.isArray(c.cartoes) ? c.cartoes : []).filter(function (x) { return x && ID_OK.test(x.id) && x.id !== DIN; }).slice(0, 20).map(function (x, i) {
    var o = { id: x.id, nome: txtCurto(x.nome || T('Cartão'), 30), cor: COR_OK.test(x.cor) ? x.cor : PALETA[(i + 3) % PALETA.length] };
    if (/^\d{4}$/.test(x.fim)) o.fim = x.fim;
    var bc = txtCurto(x.banco || '', 30).trim(); if (bc) o.banco = bc;
    var ap = (Array.isArray(x.ap) ? x.ap : []).map(function (a) { return txtCurto(a, 60).trim(); }).filter(Boolean).slice(0, 10);
    if (ap.length) o.ap = ap;
    return o;
  });
  if (!c.cartoes.length) delete c.cartoes;
  return c;
}
function limparReg(id, r) {
  if (!ID_OK.test(String(id)) || !r || typeof r !== 'object') return null;
  var o = { v: Math.max(0, Math.round(+r.v || 0)), dt: DATA_OK.test(r.dt) ? r.dt : null, c: ID_OK.test(r.c) ? r.c : null,
    s: ID_OK.test(r.s) ? r.s : null, d: txtCurto(r.d, 200), por: ID_OK.test(r.por) ? r.por : null, ts: +r.ts || 0 };
  if (r.t) o.t = txtCurto(r.t, 20);
  // devolução (16/11/2026): t:'dev', o = compra de origem, lj = virou crédito na loja.
  // compra paga com crédito da loja: cl = devolução usada, clv = centavos tirados do crédito.
  if (ID_OK.test(r.o)) o.o = r.o;
  if (r.lj) o.lj = 1;
  if (r.ap) o.ap = 1; // veio de um pagamento com Apple Pay (atalho do iPhone)
  if (ID_OK.test(r.k)) o.k = r.k; // cartão usado (23/11/2026)
  if (ID_OK.test(r.cl)) { o.cl = r.cl; o.clv = Math.max(0, Math.min(o.v, Math.round(+r.clv || 0))); }
  if (r.p && typeof r.p === 'object') o.p = { n: Math.max(1, Math.round(+r.p.n || 1)), total: Math.max(1, Math.round(+r.p.total || 1)), g: ID_OK.test(r.p.g) ? r.p.g : 'g', vt: Math.max(0, Math.round(+r.p.vt || 0)) };
  if (!o.dt || !(o.v > 0) || o.v > VALOR_MAX * 100) return null;
  return o;
}
function catsComuns() { return (S.cfg && S.cfg.cats) || []; }
function catParc() { return { id: PARC, emoji: '📦', nome: T('Parcelados'), cor: '#7c3aed', orc: (S.cfg && +S.cfg.orcParc) || 0, subs: [] }; }
function todasCats() { return COM_PARCELADOS ? catsComuns().concat([catParc()]) : catsComuns(); }
function catPorId(id) {
  if (id === PARC) return catParc();
  var cs = catsComuns();
  for (var i = 0; i < cs.length; i++) if (cs[i].id === id) return cs[i];
  return null;
}
function NOME(id) { var c = catPorId(id); return c ? nomeVis(c) : T('Sem categoria'); }
function COR(id) { var c = catPorId(id); return c ? c.cor : '#9ca3af'; }
function EMO(id) { var c = catPorId(id); return c ? c.emoji : '❔'; }
function nomeSub(catId, subId) {
  if (!subId) return '';
  var c = catPorId(catId); if (!c) return '';
  for (var i = 0; i < c.subs.length; i++) if (c.subs[i].id === subId) return nomeVis(c.subs[i]);
  return '';
}
function orcDe(id) { var c = catPorId(id); return c ? (+c.orc || 0) : 0; }

// ═════════════════════════ lançamentos (visão) ═════════════════════════
// Registro guardado (cifrado): { v: centavos, dt, c, s, d, por, ts, p?: { n, total, g, vt } }
function lancamentos() {
  var G = grafiasLojas();
  return Object.keys(S.raw).map(function (id) {
    var r = S.raw[id];
    if (!r || r.t === 'receita') return null;
    return {
      id: id, data: r.dt, valor: (r.t === 'dev' ? -1 : 1) * (r.v || 0) / 100, cat: r.p ? PARC : r.c, sub: r.s || null, desc: lojaPadrao(r.d, G),
      por: r.por, ts: r.ts || 0,
      dev: r.t === 'dev', orig: r.t === 'dev' && r.o ? r.o : null, lj: !!(r.t === 'dev' && r.lj),
      cl: r.cl || null, clv: (r.clv || 0) / 100, ap: !!r.ap, cartao: r.k || null,
      parcela: r.p ? { n: r.p.n, total: r.p.total, grupoId: r.p.g, valorTotal: (r.p.vt || 0) / 100 } : null
    };
  }).filter(Boolean);
}
// Devoluções ligadas a cada compra: { idCompra: total devolvido }
function devolvidoPorCompra(exceto) {
  var m = {};
  Object.keys(S.raw).forEach(function (id) { var r = S.raw[id]; if (r && r.t === 'dev' && r.o && id !== exceto) m[r.o] = (m[r.o] || 0) + (r.v || 0) / 100; });
  return m;
}
// Créditos na loja ainda com saldo: [{ id, nome, saldo }]
function creditosLoja(excetoCompra) {
  var usado = {};
  Object.keys(S.raw).forEach(function (id) { var r = S.raw[id]; if (r && r.cl && id !== excetoCompra) usado[r.cl] = (usado[r.cl] || 0) + (r.clv || 0) / 100; });
  return lancamentos().filter(function (l) { return l.dev && l.lj; }).map(function (l) {
    return { id: l.id, nome: descLanc(l), data: l.data, cat: l.cat, saldo: c2(-l.valor - (usado[l.id] || 0)) };
  });
}
function lancamentosPeriodo(lista, p) { return lista.filter(function (l) { return l.data && l.data >= p.inicio && l.data <= p.fim; }); }
function descLanc(l) { return l.desc || nomeSub(l.cat, l.sub) || NOME(l.cat); }
// ═════════════════════════ CARTÕES (23/11/2026) ═════════════════════════
// A casa cadastra os cartões em Ajustes. Cada pessoa marca o seu principal (fica no perfil dela, cifrado).
// Registrar já vem com o principal; "trocar" muda só aquela compra. Apple Pay: o atalho manda o nome do
// cartão; o app reconhece pelo nome e pelo banco ou apelido, ou pelo que aprendeu, e pergunta uma vez se não souber.
// Sem cartão cadastrado, nada disso aparece. O orçamento continua um só; o cartão é só para saber onde foi.
var DIN = 'dinheiro';
function cartoes() { return (S.cfg && S.cfg.cartoes) || []; }
function usaCartoes() { return cartoes().length > 0; }
function opcoesCartao() { return usaCartoes() ? cartoes().concat([{ id: DIN, nome: T('Dinheiro'), cor: '#16a34a', din: true }]) : []; }
function cartaoPorId(id) { return id ? opcoesCartao().filter(function (c) { return c.id === id; })[0] || null : null; }
function nomeCartao(id, curto) {
  var c = cartaoPorId(id); if (!c) return T('Sem cartão');
  return (c.din ? '💵 ' : '💳 ') + c.nome + (!curto && c.banco ? ' · ' + c.banco : '');
}
function meuCartao() {
  var p = (S.user && S.perfis[S.user.uid]) || {};
  if (cartaoPorId(p.cartao)) return p.cartao;
  return cartoes()[0] ? cartoes()[0].id : null;
}
function cartaoDoApplePay(nome) {
  var n = normNome(nome); if (!n) return null;
  var cs = cartoes(), i;
  for (i = 0; i < cs.length; i++) if ((cs[i].ap || []).some(function (a) { return normNome(a) === n; })) return cs[i].id;
  for (i = 0; i < cs.length; i++) if (cs[i].fim && String(nome).indexOf(cs[i].fim) >= 0) return cs[i].id;
  for (i = 0; i < cs.length; i++) { var cn = normNome(cs[i].nome + ' ' + (cs[i].banco || '')), cn1 = normNome(cs[i].nome); if ((cn.length >= 3 && (n.indexOf(cn) >= 0 || cn.indexOf(n) >= 0)) || (cn1.length >= 3 && n === cn1)) return cs[i].id; }
  // todas as palavras do nome cadastrado aparecem no nome do Apple Pay ("Visa TD" × "TD Aeroplan Visa Infinite"), e só um cartão bate
  var pal = function (t) { return String(t || '').split(/[^\p{L}\p{N}]+/u).map(normNome).filter(Boolean); };
  var pAp = pal(nome), todas = function (pc) { return pc.length && pc.every(function (w) { return pAp.indexOf(w) >= 0; }); };
  var achou = cs.filter(function (c) { return todas(pal(c.nome + ' ' + (c.banco || ''))); });
  if (achou.length !== 1) achou = cs.filter(function (c) { return todas(pal(c.nome)); });
  if (achou.length !== 1) achou = cs.filter(function (c) { return c.banco && todas(pal(c.banco)); });
  return achou.length === 1 ? achou[0].id : null;
}
function renderCartaoAdd() {
  var box = $('card-cartao'); if (!box) return;
  var a = S.add;
  if (!usaCartoes() || a.parc) { box.style.display = 'none'; return; }
  box.style.display = '';
  var meu = meuCartao(), atual = cartaoPorId(a.k);
  var h = '';
  if (a.apNovo) h += '<div class="ct-ap">📲 ' + T('O Apple Pay usou o cartão “{n}”. Qual é ele? O app vai lembrar.', { n: esc(a.apNovo) }) + '</div>';
  h += '<div class="ct-linha"><span class="ct-atual">' + (atual ? '<i style="background:' + atual.cor + '"></i>' + esc(nomeCartao(atual.id)) + (atual.id === meu ? ' ⭐' : '') : esc(T('Sem cartão'))) + '</span>' +
    (a.ctAberto ? '' : '<button type="button" class="ct-trocar" id="ct-trocar">' + T('trocar') + '</button>') + '</div>';
  if (a.ctAberto) h += '<div class="ct-ops">' + opcoesCartao().map(function (c) {
    return '<button type="button" class="ct-op' + (c.id === a.k ? ' on' : '') + '" data-ctop="' + c.id + '"><i style="background:' + c.cor + '"></i>' + esc(nomeCartao(c.id)) + (c.id === meu ? ' ⭐' : '') + '</button>';
  }).join('') +
    // 23/11/2026: dá para voltar um lançamento para "sem cartão"
    '<button type="button" class="ct-op' + (!atual ? ' on' : '') + '" data-ctop=""><i style="background:#d1d5db"></i>' + esc(T('Sem cartão')) + '</button></div>';
  box.querySelector('.ct-corpo').innerHTML = h;
  var tb = $('ct-trocar'); if (tb) tb.onclick = function () { S.add.ctAberto = true; renderCartaoAdd(); };
  qsa('#card-cartao [data-ctop]').forEach(function (b) { b.onclick = function () {
    S.add.k = b.dataset.ctop || null; S.add.ctAberto = false;
    if (S.add.apNovo && S.add.k && S.add.k !== DIN) S.add.apAprender = { nome: S.add.apNovo, id: S.add.k };
    S.add.apNovo = null; renderCartaoAdd();
  }; });
}
// Ajustes → Cartões
function renderCartoesAj() {
  var box = $('aj-cartoes'); if (!box) return;
  var meu = meuCartao();
  var linha = function (c) {
    var principal = c.id === meu;
    return '<div class="aj-linha"><div class="aj-ic" style="background:' + alfa(c.cor, '22') + '">' + (c.din ? '💵' : '💳') + '</div>' +
      '<div class="aj-nm">' + esc(c.nome) + (c.banco ? ' <span style="color:#9ca3af">· ' + esc(c.banco) + '</span>' : '') +
      '<small>' + (principal ? T('⭐ Seu principal') : (c.ap && c.ap.length ? T('Apple Pay: {n}', { n: esc(c.ap.join(', ')) }) : '&nbsp;')) + '</small></div>' +
      (principal ? '' : '<button class="aj-btn" data-ctprinc="' + c.id + '">' + T('Tornar principal') + '</button>') +
      (c.din ? '' : '<button class="aj-btn" data-ctedit="' + c.id + '" aria-label="' + esc(T('Editar')) + '">✏️</button>') + '</div>';
  };
  box.innerHTML = T('<div style="font-size:13px;color:#4b5563;line-height:1.45;margin-bottom:6px">Cadastre os cartões da casa para saber em qual deles foi cada gasto. O ⭐ é o <b>seu</b> principal: ele já vem marcado ao registrar, e dá para trocar na hora. Cada pessoa escolhe o seu.</div>') + T('<div style="font-size:12.5px;color:#6b7280;line-height:1.45;margin-bottom:6px">💡 Usa cartão de <b>débito</b>? Cadastre como um cartão (ex.: <b>Débito · CIBC</b>). Assim dá para conferir com o extrato da conta.</div>') +
    opcoesCartao().map(linha).join('') +
    '<div style="display:flex;gap:8px;margin-top:10px"><input class="aj-input" id="ct-nome" maxlength="30" placeholder="' + esc(T('Nome do cartão (ex.: Visa TD)')) + '" style="flex:1;margin:0">' +
    '<input class="aj-input" id="ct-banco" maxlength="30" placeholder="' + esc(T('Banco ou apelido')) + '" style="flex:1;margin:0"></div>' +
    '<button class="aj-btn pri aj-full" id="ct-add" style="margin-top:8px">' + T('Adicionar cartão') + '</button>';
  $('ct-add').onclick = function () {
    var nome = $('ct-nome').value.trim(), banco = $('ct-banco').value.trim();
    if (!nome) { mostrarToast('⚠️', T('Digite o nome do cartão')); return; }
    if (somenteLeitura()) { avisarSomenteLeitura(); return; }
    var c = { id: 'k' + rid(7), nome: nome, cor: PALETA[(cartoes().length + 3) % PALETA.length] }; if (banco) c.banco = banco;
    var primeiro = !usaCartoes();
    S.cfg.cartoes = cartoes().concat([c]); salvarCfg();
    if (primeiro) atualizarPerfil({ cartao: c.id });
    mostrarToast('💳', T('Cartão {n} adicionado', { n: nome }));
    renderCartoesAj();
  };
  qsa('#aj-cartoes [data-ctprinc]').forEach(function (b) { b.onclick = function () {
    atualizarPerfil({ cartao: b.dataset.ctprinc }).then(function () { renderCartoesAj(); });
    mostrarToast('⭐', T('{n} agora é o seu principal', { n: nomeCartao(b.dataset.ctprinc, true) }));
  }; });
  qsa('#aj-cartoes [data-ctedit]').forEach(function (b) { b.onclick = function () { editarCartao(b.dataset.ctedit); }; });
}
function editarCartao(id) {
  var c = cartoes().filter(function (x) { return x.id === id; })[0]; if (!c) return;
  var ap = (c.ap || []).slice();
  var desenhar = function () {
    abrirSheet(T('<h3>💳 Editar cartão</h3>') +
      '<label class="aj-lbl">' + T('Nome') + '</label><input class="aj-input" id="ce-nome" maxlength="30" value="' + esc(c.nome) + '">' +
      '<label class="aj-lbl">' + T('Banco ou apelido (opcional)') + '</label><input class="aj-input" id="ce-banco" maxlength="30" placeholder="' + esc(T('Ex.: CIBC, Cartão da Kate')) + '" value="' + esc(c.banco || '') + '">' +
      (ap.length ? '<label class="aj-lbl">' + T('Nomes que o Apple Pay usa para este cartão') + '</label>' + ap.map(function (a, i) {
        return '<div class="aj-linha" style="padding:6px 0"><div class="aj-nm" style="font-weight:600">' + esc(a) + '</div><button class="aj-btn perigo" data-ceap="' + i + '">✕</button></div>';
      }).join('') : '') +
      '<div style="display:flex;gap:8px;margin-top:12px"><button class="aj-btn pri" id="ce-salvar" style="flex:1">' + T('Salvar') + '</button><button class="aj-btn" id="ce-fechar">' + T('Fechar') + '</button></div>' +
      '<button class="aj-btn perigo aj-full" id="ce-apagar" style="margin-top:10px">' + T('Excluir cartão') + '</button>');
    $('ce-fechar').onclick = fecharSheet;
    qsa('[data-ceap]').forEach(function (b) { b.onclick = function () { ap.splice(+b.dataset.ceap, 1); desenhar(); }; });
    $('ce-salvar').onclick = function () {
      var nome = $('ce-nome').value.trim(), banco = $('ce-banco').value.trim();
      if (!nome) { mostrarToast('⚠️', T('Digite o nome do cartão')); return; }
      S.cfg.cartoes = cartoes().map(function (x) { if (x.id !== id) return x; var o = { id: x.id, nome: nome, cor: x.cor }; if (banco) o.banco = banco; if (x.fim) o.fim = x.fim; if (ap.length) o.ap = ap; return o; });
      salvarCfg(); fecharSheet(); renderCartoesAj(); mostrarToast('✅', T('Cartão atualizado'));
    };
    var bx = $('ce-apagar');
    bx.onclick = function () {
      if (bx.dataset.ok !== '1') { bx.dataset.ok = '1'; bx.textContent = T('Toque de novo para excluir. Os gastos antigos ficam como "sem cartão".'); return; }
      S.cfg.cartoes = cartoes().filter(function (x) { return x.id !== id; }); if (!S.cfg.cartoes.length) delete S.cfg.cartoes;
      salvarCfg(); fecharSheet(); renderCartoesAj(); mostrarToast('🗑️', T('Cartão excluído'));
    };
  };
  desenhar();
}
// Relatório: quanto foi em cada cartão no período (devoluções descontam do cartão)
function blocoPorCartao(lista) {
  var tem = lista.some(function (l) { return l.cartao; });
  if (!usaCartoes() && !tem) return '';
  var t = {}, n = {}, total = 0;
  lista.forEach(function (l) { if (l.cat === PARC) return; var k = cartaoPorId(l.cartao) ? l.cartao : '_sem'; t[k] = (t[k] || 0) + l.valor; if (l.valor > 0) n[k] = (n[k] || 0) + 1; total += l.valor; });
  var ks = Object.keys(t).filter(function (k) { return Math.abs(t[k]) > 0.004; }).sort(function (a, b) { return t[b] - t[a]; });
  if (!ks.length) return '';
  var max = Math.max.apply(null, ks.map(function (k) { return Math.abs(t[k]); }));
  return '<details class="dobra-rel" id="rel-cartoes"' + (S.relCtAberto ? ' open' : '') + '><summary>' + T('💳 Por cartão') + '<span class="dobra-chev" aria-hidden="true"></span></summary>' + ks.map(function (k) {
    var c = cartaoPorId(k), cor = c ? c.cor : '#9ca3af', pc = total > 0 ? t[k] / total * 100 : 0;
    return '<div style="padding:8px 0;border-top:1px solid #f3f4f6"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">' +
      '<span style="font-weight:700;font-size:14px">' + esc(c ? nomeCartao(k) : T('Sem cartão')) + '<small style="color:#9ca3af;font-weight:600"> · ' + (n[k] === 1 ? T('1 compra') : T('{n} compras', { n: n[k] || 0 })) + '</small></span>' +
      '<span style="font-weight:800;color:' + cor + ';white-space:nowrap">' + formatar(t[k]) + ' <small style="color:#6b7280">' + pc.toFixed(0) + '%</small></span></div>' +
      '<div style="height:7px;background:#f3f4f6;border-radius:4px;margin-top:6px"><div style="height:7px;border-radius:4px;background:' + cor + ';width:' + Math.max(2, Math.abs(t[k]) / max * 100).toFixed(1) + '%"></div></div></div>';
  }).join('') + '</details>';
}
function textoPorCartao(lista) {
  if (!usaCartoes()) return '';
  var t = {}; lista.forEach(function (l) { if (l.cat === PARC) return; var k = cartaoPorId(l.cartao) ? l.cartao : '_sem'; t[k] = (t[k] || 0) + l.valor; });
  var ks = Object.keys(t).filter(function (k) { return Math.abs(t[k]) > 0.004; }); if (!ks.length) return '';
  return T('\n💳 *Por cartão*\n') + ks.map(function (k) { return (k === '_sem' ? T('Sem cartão') : nomeCartao(k)) + ': ' + formatar(t[k]); }).join('\n') + '\n';
}
function metaLanc(l, comData) {
  var s = (comData ? formatarData(l.data) + ' · ' : '') + NOME(l.cat);
  var sb = nomeSub(l.cat, l.sub);
  if (sb && l.desc) s += ' · ' + sb;
  if (usaCartoes() && l.cartao && cartaoPorId(l.cartao)) s += ' · ' + nomeCartao(l.cartao, true);
  if (Object.keys(S.membros).length > 1 && S.perfis[l.por]) s += ' · ' + S.perfis[l.por].nome;
  return esc(s);
}

// Parcelamentos (mesma lógica do app original)
function resolverGrupos(lista) {
  var grupos = {};
  lista.forEach(function (l) {
    if (!l.parcela) return;
    var gid = l.parcela.grupoId;
    if (!grupos[gid]) grupos[gid] = { total: l.parcela.total, valorParc: l.valor, desc: l.desc || '', lancs: {}, valorTotal: l.parcela.valorTotal };
    grupos[gid].lancs[l.parcela.n] = l;
    if (!grupos[gid].desc && l.desc) grupos[gid].desc = l.desc;
  });
  return grupos;
}
function planosAtivos(lista) {
  var hj = hoje(), grupos = resolverGrupos(lista), planos = [];
  Object.keys(grupos).forEach(function (gid) {
    var g = grupos[gid], pagas = 0;
    Object.keys(g.lancs).forEach(function (n) { if (g.lancs[n].data <= hj && +n > pagas) pagas = +n; });
    planos.push({ gid: gid, desc: g.desc || T('Parcelado'), valorParc: g.valorParc, total: g.total, pagas: pagas, quitado: pagas >= g.total, valorTotal: g.valorTotal, lancs: g.lancs });
  });
  return planos;
}
function calcularMensalParcelados(lista) {
  return planosAtivos(lista).reduce(function (s, p) { return s + (p.quitado ? 0 : p.valorParc); }, 0);
}
function buildPagasMap(lista) {
  var hj = hoje(), map = {};
  lista.forEach(function (l) {
    if (!l.parcela) return;
    var g = l.parcela.grupoId;
    if (!(g in map)) map[g] = 0;
    if (l.data < hj && l.parcela.n > map[g]) map[g] = l.parcela.n;
  });
  return map;
}
function parcelaBadgeHtml(l, pagasMap) {
  if (!l.parcela) return '';
  var pagas = (pagasMap && l.parcela.grupoId in pagasMap) ? pagasMap[l.parcela.grupoId] : 0;
  return '<span class="lanc-parcela">' + Math.min(pagas + 1, l.parcela.total) + '/' + l.parcela.total + '</span>';
}

// Totais do período: gastos comuns por categoria + parcelados (compromisso mensal ativo)
function totaisPeriodo(p) {
  var todos = lancamentos(), lista = lancamentosPeriodo(todos, p);
  var tots = {}, qtds = {}, porDia = {}, porDiaCat = {}, comum = 0, nComuns = 0;
  todasCats().forEach(function (c) { tots[c.id] = 0; qtds[c.id] = 0; porDiaCat[c.id] = {}; });
  lista.forEach(function (l) {
    var k = l.cat;
    if (!(k in tots)) { tots[k] = 0; qtds[k] = 0; porDiaCat[k] = {}; }
    if (l.valor > 0) qtds[k]++;
    if (k === PARC) return;
    tots[k] += l.valor; comum += l.valor; if (l.valor > 0) nComuns++;
    porDia[l.data] = (porDia[l.data] || 0) + l.valor;
    porDiaCat[k][l.data] = (porDiaCat[k][l.data] || 0) + l.valor;
  });
  tots[PARC] = COM_PARCELADOS ? calcularMensalParcelados(todos) : 0;
  return { todos: todos, lista: lista, tots: tots, qtds: qtds, comum: comum, nComuns: nComuns, porDia: porDia, porDiaCat: porDiaCat };
}
function orcComum() { return catsComuns().reduce(function (s, c) { return s + (+c.orc || 0); }, 0); }
// Valor-base para "Disponível": o valor para gastar no período; sem ele, a soma dos orçamentos
function baseDisponivel() { var lim = +S.cfg.limite || 0; return lim > 0 ? lim : orcComum(); }

// ═════════════════════════ telas ═════════════════════════
function mostrarEntrada(card) {
  ['card-semconfig', 'card-auth', 'card-casa', 'card-unlock'].forEach(function (id) { $(id).style.display = id === card ? '' : 'none'; });
  prepararConvite(card);
  $('tela-login').classList.add('ativa');
  $('nav').style.display = 'none';
  qsa('.tela').forEach(function (t) { t.classList.remove('ativa'); });
  $('app-loading').style.display = 'none';
}
function prepararConvite(card) {
  var c = convitePendente(); if (!c) return;
  if (card === 'card-auth' && !S.avisouConvite) {
    S.avisouConvite = true; setModoCriar(true);
    $('au-erro').innerHTML = T('<span style="color:#1f6b4a">📩 Você recebeu um convite! Crie sua conta abaixo. Se já tem conta, toque em <b>Entrar</b>.</span>');
  }
  if (card === 'card-casa') {
    setAbaCasa(true);
    $('cv-codigo').value = c;
    var campo = $('cv-codigo').parentNode; if (campo) campo.style.display = 'none';
    var nota = $('cv-nota');
    if (!nota) { nota = document.createElement('div'); nota.id = 'cv-nota'; $('box-convite').insertBefore(nota, $('box-convite').firstChild); }
    nota.innerHTML = T('<div style="background:#edf7f1;border:1px solid #c2e3d0;color:#164a34;border-radius:12px;padding:10px 12px;font-size:13.5px;margin-bottom:12px">✅ <b>Convite recebido.</b> Agora é só digitar a <b>senha da casa</b> que te passaram.</div>');
  }
}
function carregando(txt) { $('ld-txt').textContent = txt || T('Carregando…'); $('app-loading').style.display = ''; }

function irPara(tela) {
  if (!S.chave) return;
  if (tela === 'add' && !S.add.editId && somenteLeitura()) { avisarSomenteLeitura(); return; }
  if (tela === 'wrap') criarTelaWrap();
  $('tela-login').classList.remove('ativa');
  $('app-loading').style.display = 'none';
  $('nav').style.display = '';
  qsa('.tela').forEach(function (t) { t.classList.remove('ativa'); });
  $('tela-' + tela).classList.add('ativa');
  // 03/12/2026: o Início abre com o Registrar no topo (modelo do Luiz) e o painel do período logo abaixo
  var home = false; // 03/12/2026: o Início tem o seu próprio modelo (painel); o Registrar abre pelo +
  document.body.classList.toggle('home-add', home);
  $('tela-add').classList.toggle('modo-home', home);
  if (home) { montarHome(); $('tela-add').classList.add('ativa'); }
  var SUBREL = { categoria: 1, semana: 1, relcat: 1, projecao: 1, wrap: 1 }; // 30/11/2026: o ‹ volta para onde você estava (Início ou Relatórios)
  if (tela === 'ajustes' && S.tela !== 'ajustes') S.ajPg = null; // 01/12/2026: Ajustes sempre abre na lista
  if (SUBREL[tela] && !SUBREL[S.tela]) S.voltarRel = S.tela && S.tela !== 'add' ? S.tela : 'relatorio';
  S.tela = tela;
  document.body.classList.toggle('na-tela-add', tela === 'add');
  var navMap = { categoria: 'relatorio', semana: 'relatorio', relcat: 'relatorio', projecao: 'relatorio', wrap: 'relatorio' };
  if (tela === 'semana') { S.semOff = 0; S.semCic = 0; S.semAberta = false; }
  qsa('.nav button').forEach(function (b) { b.classList.remove('active'); });
  var nb = $('nb-' + (navMap[tela] || tela)); if (nb) nb.classList.add('active');
  if ((tela === 'add' && !S.add.editId) || home) novoLancamento();
  renderTela();
  window.scrollTo(0, 0);
}
function renderTela() { dCont('render ' + S.tela);
  if (!S.chave || !S.cfg) return;
  estiloSub3();
  var t = S.tela;
  if (t === 'inicio') { if (document.body.classList.contains('home-add')) { renderAdd(); renderCartaoAdd(); } renderizar(); }
  else if (t === 'add') { renderAdd(); renderCartaoAdd(); }
  else if (t === 'historico') renderizarHistorico();
  else if (t === 'relatorio') renderizarRelatorio();
  else if (t === 'relcat') renderizarRelcat();
  else if (t === 'categoria') irParaCategoria(S.catAberta, true);
  else if (t === 'projecao') atualizarProjecao();
  else if (t === 'ajustes') renderAjustes();
  else if (t === 'semana') renderizarSemana();
  else if (t === 'wrap') renderWrap();
}
var _rt;
function renderLogo() { clearTimeout(_rt); _rt = setTimeout(function () { if (!S.render1) { S.render1 = 1; diag('1º desenho da tela ' + S.tela); } renderTela(); }, 60); }

// ═════════════════════════ INÍCIO ═════════════════════════
function renderizar() {
  var c = S.cfg, p = c.periodo, TT = totaisPeriodo(p);
  renderAvisoPeriodo();
  var hj = hoje();
  var totalHoje = TT.todos.filter(function (l) { return l.data === hj; }).reduce(function (s, l) { return s + l.valor; }, 0);
  $('txt-casa').textContent = c.nome || 'MinhaCasa™';
  $('txt-total').textContent = formatar(TT.comum);
  var parc = TT.tots[PARC] || 0;
  $('hero-parc-wrap').style.display = parc > 0 ? '' : 'none';
  $('txt-total-parc').textContent = formatar(parc);
  $('hero-periodo').textContent = (diaMes(p.inicio) + ' – ' + diaMes(p.fim)).toUpperCase();

  var base = baseDisponivel(), rest = base - TT.comum;
  $('txt-disponivel').textContent = base > 0 ? formatar(rest) : formatar(0);
  $('txt-disponivel').style.color = (base > 0 && rest < 0) ? '#ff6b6b' : 'white';
  $('txt-restante').textContent = (+c.limite > 0) ? T('Limite: ') + formatar(c.limite) : (base > 0 ? T('Soma dos orçamentos: ') + formatar(base) : T('Toque em Orçamento para definir'));
  $('txt-hoje').textContent = T('Hoje: ') + formatar(totalHoje);
  var pct = base > 0 ? Math.min(TT.comum / base * 100, 100) : 0;
  var excedeu = base > 0 && TT.comum > base;
  $('barra').style.width = pct + '%';
  $('barra').style.background = excedeu ? '#f44336' : pct >= c.alertaPct ? '#ff9800' : '#4caf50';
  $('txt-pct').textContent = base > 0 ? pct.toFixed(1) + T('% utilizado') : T('Sem orçamento definido');
  // Sem orçamento (14/11/2026): o cartão "Disponível" vira um botão para definir o limite
  var pill = document.querySelector('#tela-inicio .hero-pill');
  if (pill) {
    pill.classList.toggle('sem-orc', !(base > 0));
    if (!(base > 0)) {
      $('txt-disponivel').textContent = T('Definir orçamento');
      $('txt-restante').textContent = T('Toque para informar quanto pode gastar no período');
    }
    pill.onclick = base > 0 ? null : function () { abrirOrcamentoInicial(); };
  }
  $('barra').parentNode.style.display = base > 0 ? '' : 'none';
  if (S.pedirOrc && !(base > 0)) { S.pedirOrc = false; setTimeout(abrirOrcamentoInicial, 600); }
  var al = $('alerta');
  if (excedeu) { al.className = 'alerta excedido'; al.textContent = T('🚨 LIMITE EXCEDIDO! Você gastou ') + formatar(TT.comum - base) + T(' além do disponível.'); }
  else if (base > 0 && pct >= c.alertaPct) { al.className = 'alerta atencao'; al.textContent = T('⚠️ Atenção: ') + pct.toFixed(0) + T('% do disponível utilizado. Restam ') + formatar(rest) + '.'; }
  else { al.className = 'alerta'; al.textContent = ''; }

  // Cards de categoria
  var nDev = {}; TT.lista.forEach(function (l) { if (l.valor < 0) nDev[l.cat] = (nDev[l.cat] || 0) + 1; });
  $('grid-cat').innerHTML = todasCats().map(function (cat) {
    var gasto = TT.tots[cat.id] || 0, orc = +cat.orc || 0, qtd = TT.qtds[cat.id] || 0;
    var qtdTxt = qtd + T(' lanç.') + (nDev[cat.id] ? ' · ' + nDev[cat.id] + T(' devol.') : ''), rotG = gasto < 0 ? T('Devolvido') : T('Gasto');
    var corpo;
    if (orc > 0) {
      var pC = Math.max(0, Math.min(gasto / orc * 100, 100)), restC = orc - gasto;
      var corB = gasto > orc ? '#f44336' : pC >= 80 ? '#ff9800' : cat.cor;
      corpo = '<div class="cat-linha-vals"><div><div class="cat-rotulo">' + rotG + '</div><div class="cat-valor" style="color:' + (gasto < 0 ? '#16a34a' : cat.cor) + '">' + formatar(gasto) + '</div>' +
        T('<div class="cat-sub-orc">Orç: ') + formatar(orc) + '</div></div>' +
        T('<div style="text-align:right"><div class="cat-rotulo">Disponível</div><div class="cat-valor" style="color:') + (restC < 0 ? '#f44336' : '#43a047') + '">' + formatar(restC) + '</div></div></div>' +
        '<div class="cat-barra-fundo" style="display:block"><div class="cat-barra-fill" style="width:' + pC + '%;background:' + corB + '"></div></div>' +
        '<div class="cat-orc" style="color:' + (restC < 0 ? '#f44336' : '#bbb') + '">' + pC.toFixed(0) + T('% utilizado') + '</div>';
    } else {
      corpo = '<div class="cat-linha-vals"><div><div class="cat-rotulo">' + rotG + '</div><div class="cat-valor" style="color:' + (gasto < 0 ? '#16a34a' : cat.cor) + '">' + formatar(gasto) + T('</div><div class="cat-sub-orc" style="color:#6b7280">Sem orçamento</div></div></div>');
    }
    return '<div class="card-cat" data-cat="' + cat.id + '">' +
      '<div class="cat-header"><span class="cat-icon" style="background:' + alfa(cat.cor, '22') + '">' + esc(cat.emoji) + '</span><span class="cat-nome">' + esc(nomeVis(cat)) + '</span><span class="cat-qtd">' + qtdTxt + '</span></div>' +
      corpo + '</div>';
  }).join('');

  renderizarPizza(TT, p);
  renderInicio2(TT, p);
  renderizarBarras(TT, p);
  renderizarRecentes(TT.todos);
  pintarCartaoSemana();
  if (!$('topo-config').classList.contains('editando')) preencherConfig();
}

// Distribuição por categoria em sanfona (24/11/2026): barrinha do orçamento em cada linha; tocar abre o detalhe da categoria
function renderizarPizza(TT, p) {
  if (!$('st-anel')) { var sa = document.createElement('style'); sa.id = 'st-anel'; sa.textContent = '.dc-anel{position:relative;width:48px;height:48px;flex-shrink:0;display:block}.dc-anel svg{display:block}.dc-anel-ic{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}.dc-ico{width:21px;height:21px}.dc-cab .dc-l2{margin-top:3px}.dc-pill{font-size:13px;font-weight:800;padding:3px 10px;border-radius:999px;font-variant-numeric:tabular-nums}.dc-lista .dc-item{border-bottom:0;box-shadow:0 1px 0 #dfe4ec,0 2px 0 #fff}.dc-lista .dc-item:last-child{box-shadow:none}'; document.head.appendChild(sa); }
  var tots = TT.tots, total = TT.comum, hj = hoje(), el = $('pizza-wrap');
  var faltam = hj >= p.inicio && hj <= p.fim ? diasEntre(hj, p.fim) + 1 : 0;
  var linhas = todasCats().map(function (c) {
    var v = tots[c.id] || 0, orc = +c.orc || 0;
    return { c: c, v: v, orc: orc, pct: orc > 0 ? v / orc * 100 : -1 };
  }).sort(function (a, b) { return b.v - a.v || (nomeVis(a.c) < nomeVis(b.c) ? -1 : 1); }); // maiores gastos primeiro (24/11/2026); empate: ordem alfabética
  var maxSem = Math.max.apply(null, linhas.map(function (l) { return l.orc > 0 ? 0 : l.v; }).concat([1]));
  el.innerHTML = '<div class="dc-lista">' + linhas.map(function (L) {
    var c = L.c, v = L.v, cor, larg, rot;
    if (L.orc > 0) { cor = v > L.orc ? '#dc2626' : L.pct >= 80 ? '#f59e0b' : '#16a34a'; larg = Math.max(0, Math.min(100, L.pct)); rot = Math.round(L.pct) + '%'; }
    else { cor = '#94a3b8'; larg = Math.max(0, v / maxSem * 100); rot = v < 0 ? T('devolução') : (total > 0 ? Math.round(v / total * 100) : 0) + '% ' + T('do total'); }
    var aberta = S.dcAberta === c.id, R = 20, CIRC = 2 * Math.PI * R, arco = Math.max(0, Math.min(1, (L.orc > 0 ? larg : (total > 0 ? v / total * 100 : 0)) / 100)) * CIRC; // sem orçamento: o anel é a fatia do total
    // 01/12/2026: anel em volta do ícone no lugar da barra; a cor do anel é a situação (verde, laranja, vermelho), o ícone fica na cor da categoria
    var anel = '<span class="dc-anel"><svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true"><circle cx="24" cy="24" r="' + R + '" fill="none" stroke="#e8ecf2" stroke-width="3.5"/>' +
      (arco > 0.5 ? '<circle cx="24" cy="24" r="' + R + '" fill="none" stroke="' + cor + '" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="' + arco.toFixed(1) + ' ' + CIRC.toFixed(1) + '" transform="rotate(-90 24 24)"/>' : '') +
      '</svg><span class="dc-anel-ic" style="color:' + esc(c.cor || '#475569') + '">' + icoCat(nomeVis(c), c.emoji, 'dc-ico') + '</span></span>';
    return '<div class="dc-item' + (aberta ? ' aberta' : '') + '" data-dc="' + esc(c.id) + '">' +
      '<button type="button" class="dc-cab" aria-expanded="' + aberta + '">' +
        anel +
        // 03/12/2026 (modelo do Luiz): nome e % numa pílula; embaixo "CA$ gasto de CA$ orçamento"
        '<span class="dc-meio"><span class="dc-l1"><span class="dc-nome">' + esc(nomeVis(c)) + '</span>' +
          (L.orc > 0 ? '<span class="dc-pill" style="background:' + alfa(cor, '1f') + ';color:' + (cor === '#16a34a' ? '#15803d' : cor) + '">' + Math.round(L.pct) + '%</span>' : '<span class="dc-val">' + semCent(v) + '</span>') + '</span>' +
        '<span class="dc-l2"><span class="dc-pct">' + (L.orc > 0 ? T('{g} de {o}', { g: semCent(Math.round(v)), o: semCent(L.orc) }) : rot) + '</span>' +
          (L.orc > 0 ? '' : '<span>' + T('Sem orçamento') + '</span>') + '</span></span>' +
        '<span class="dobra-chev" aria-hidden="true"></span>' +
      '</button>' + (aberta ? detalheDC(TT, c, L, faltam) : '') + '</div>';
  }).join('') + '</div>';
  el.onclick = function (ev) {
    var t = ev.target, ver = t.closest && t.closest('[data-dc-ver]');
    if (ver) { irParaCategoria(ver.getAttribute('data-dc-ver')); return; }
    var cab = t.closest && t.closest('.dc-cab'); if (!cab) return;
    var id = cab.parentNode.getAttribute('data-dc');
    S.dcAberta = S.dcAberta === id ? null : id; // só uma aberta por vez
    renderizarPizza(TT, p);
  };
}
// ═════ Início no modelo do Luiz (03/12/2026) ═════
// Cabeçalho com logo, período e "Dia X de Y"; cartão "Disponível para gastar"; Média por dia e Previsão;
// Orçamentos com a coroa (anel) de antes. O topo antigo continua no HTML, escondido, porque outras partes leem dele.
function estiloInicio2() {
  if ($('st-ini2')) return;
  var st = document.createElement('style'); st.id = 'st-ini2';
  st.textContent = '#tela-inicio{background:#eef5f0}#tela-inicio > .topo{display:none!important}#tela-inicio .acao-grid{display:none!important}' +
    // 03/12/2026: fora do modelo: aviso de período, cartão da semana e gráfico por dia (o aviso virou a pílula do período em laranja)
    '#tela-inicio #aviso-periodo,#tela-inicio #sem-card-wrap{display:none!important}#tela-inicio .card:has(#barras-div){display:none!important}' +
    '#ini2 .i2-pill{white-space:nowrap}#ini2 .i2-dia{white-space:nowrap}#tela-inicio .i2-cfg input[type=date]{min-width:0}#ini2 .i2-pill.fim{background:#fff;color:#1f5c43;box-shadow:0 0 0 2px #9fd4b8,0 2px 8px rgba(0,0,0,.12)}#ini2 .i2-pill.fim i{border-color:#1f5c43}' +
    '#tela-inicio .i2-cfg-cab{display:flex;align-items:center;justify-content:space-between;margin:-2px 0 12px}#tela-inicio .i2-cfg-cab b{font-size:16px;font-weight:800;color:#fff}' +
    '#tela-inicio .i2-cfg-salvar{display:block;width:100%;margin-top:12px;padding:13px;border:0;border-radius:999px;background:#fff;color:#1f5c43;font:inherit;font-size:15px;font-weight:800;cursor:pointer}#tela-inicio .i2-cfg-x{width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.16);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer}' +
    '#tela-inicio .i2-cfg{margin:0 14px 12px;border-radius:20px;background:linear-gradient(160deg,#0f3d2a,#1d5a40)!important;color:#fff;box-shadow:0 8px 20px rgba(10,50,32,.25)}' +
    '#ini2{background:linear-gradient(170deg,#174d36 0%,#2a7653 52%,#eef5f0 52.1%);padding:calc(env(safe-area-inset-top) + 14px) 14px 2px}' +
    '#ini2 .i2-top{display:flex;align-items:center;gap:11px}#ini2 .i2-logo{width:46px;height:46px;border-radius:12px;box-shadow:0 2px 8px rgba(0,0,0,.25);flex:none}' +
    '#ini2 .i2-marca{flex:1;min-width:0}#ini2 .i2-marca b{display:block;font-size:21px;font-weight:800;color:#fff;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#ini2 .i2-marca small{display:block;font-size:12px;color:rgba(255,255,255,.82)}' +
    '#ini2 .i2-ic{width:40px;height:40px;border:0;border-radius:50%;background:none;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;position:relative}#ini2 .i2-ic svg{width:25px;height:25px}' +
    '#ini2 .i2-sync{position:absolute;top:8px;right:8px;width:8px;height:8px;border-radius:50%;border:1.5px solid #1f5c43}' +
    '#ini2 .i2-per{display:flex;align-items:center;justify-content:space-between;margin:14px 2px 12px}#ini2 .i2-pill{display:flex;align-items:center;gap:8px;background:#fff;border:0;border-radius:999px;padding:8px 14px;font:inherit;font-size:15px;font-weight:700;color:#14261c;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.12)}' +
    '#ini2 .i2-pill i{width:8px;height:8px;border-right:2px solid #14261c;border-bottom:2px solid #14261c;transform:rotate(45deg) translateY(-2px);display:inline-block}#ini2 .i2-dia{font-size:15px;font-weight:600;color:#fff}' +
    '#ini2 .i2-hero{position:relative;overflow:hidden;background:linear-gradient(160deg,#0f3d2a,#1d5a40);border-radius:24px;padding:20px 20px 18px;color:#fff;box-shadow:0 10px 26px rgba(10,50,32,.35);border:1px solid rgba(255,255,255,.08)}' +
    '#ini2 .i2-hero::after{content:"";position:absolute;right:-70px;top:-40px;width:230px;height:200px;border-radius:50%;background:rgba(255,255,255,.05)}' +
    '#ini2 .i2-h-l{font-size:17px;font-weight:600;opacity:.95}#ini2 .i2-h-v{font-size:40px;font-weight:800;letter-spacing:-1px;margin:4px 0 2px;font-variant-numeric:tabular-nums;line-height:1.1}#ini2 .i2-h-s{font-size:14px;opacity:.85}' +
    '#ini2 .i2-bar{height:12px;border-radius:7px;background:rgba(255,255,255,.14);overflow:hidden;margin:16px 0 10px}#ini2 .i2-bar span{display:block;height:100%;border-radius:7px}' +
    '#ini2 .i2-h-b{display:flex;justify-content:space-between;font-size:14.5px;font-weight:600}' +
    '#ini2 .i2-sem{margin-top:12px;width:100%;border:0;border-radius:12px;padding:11px;background:#fbbf24;color:#3b2a00;font:inherit;font-weight:800;cursor:pointer}' +
    '#ini2 .i2-mini{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:14px 0 12px}#ini2 .i2-t{border-radius:20px;padding:15px 16px;border:1px solid;min-height:104px}' +
    '#ini2 .i2-t svg{width:28px;height:28px}#ini2 .i2-t small{display:block;font-size:14px;color:#263a30;margin-top:8px}#ini2 .i2-t b{display:block;font-size:22px;font-weight:800;color:#13261d;font-variant-numeric:tabular-nums;letter-spacing:-.3px}' +
    '#ini2 .i2-med{background:#e4f2e9;border-color:#c9e4d3;color:#1f7a4d}#ini2 .i2-prev{background:#fdeee2;border-color:#f6d9c2;color:#b7791f}' +
    '#ini2 .i2-tag{display:inline-block;white-space:nowrap;margin-top:5px;font-size:12px;font-weight:700;padding:3px 10px;border-radius:999px}#ini2 .i2-tag.mau{background:#fbd5d2;color:#b42318}#ini2 .i2-tag.bom{background:#d3efdd;color:#1f7a4d}' +
    '#tela-inicio #card-dc{border-radius:22px;border:1px solid #dfece4;box-shadow:0 2px 12px rgba(16,60,40,.06)}' +
    '#tela-inicio #card-dc .card-titulo{display:flex;justify-content:space-between;align-items:center;font-size:20px;font-weight:800;color:#13261d;text-transform:none;letter-spacing:-.2px}#tela-inicio #card-dc .card-titulo small{font-size:13.5px;font-weight:600;color:#3d5247}';
  document.head.appendChild(st);
}
function renderInicio2(TT, p) {
  estiloInicio2();
  // 03/12/2026: o cartão da retrospectiva no Início saiu a pedido; ela fica só nos Relatórios
  var tela = $('tela-inicio'), box = $('ini2');
  if (!box) {
    box = document.createElement('div'); box.id = 'ini2';
    tela.insertBefore(box, tela.querySelector('.topo'));
    // o editor de período e orçamento ficava dentro do topo antigo (escondido): vem para logo abaixo do painel
    var tc = $('topo-config'); if (tc) {
      tc.classList.add('i2-cfg'); box.parentNode.insertBefore(tc, tela.querySelector('.topo'));
      // 03/12/2026: título e botão de fechar (antes só fechava pelo topo antigo)
      var cab = document.createElement('div'); cab.className = 'i2-cfg-cab';
      cab.innerHTML = '<b>' + T('Período e orçamento') + '</b><button type="button" class="i2-cfg-x" aria-label="' + T('Fechar') + '"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
      tc.insertBefore(cab, tc.firstChild);
      cab.querySelector('.i2-cfg-x').onclick = function () { if ($('topo-config').style.display === 'block') toggleConfig(); };
      // Salvar e fechar: as datas sugeridas em "Definir novo período" não disparavam o salvamento automático
      var sv = document.createElement('button'); sv.type = 'button'; sv.className = 'i2-cfg-salvar'; sv.textContent = T('Salvar e fechar');
      sv.onclick = function () { salvarConfigTopo(null); if ($('topo-config').style.display === 'block') toggleConfig(); mostrarToast('✅', T('Período e orçamento salvos')); };
      tc.appendChild(sv);
    }
    box.onclick = function (e) {
      var b = e.target.closest && e.target.closest('[data-i2]'); if (!b) return;
      var k = b.dataset.i2;
      if (k === 'novoper' && $('btn-novo-periodo')) { $('btn-novo-periodo').click(); return; }
      if (k === 'per' || k === 'orc' || k === 'novoper') { var bc = $('btn-config-top'); if (bc) bc.click(); }
      else if (k === 'nov') mostrarNovidades(true);
      else if (k === 'conta') irPara('ajustes');
    };
  }
  var tit = document.querySelector('#card-dc .card-titulo'); if (tit) tit.innerHTML = '<span>' + T('Orçamentos') + '</span><small>' + T('Este período') + '</small>';
  var c = S.cfg, hj = hoje(), gasto = TT.comum, base = baseDisponivel(), disp = base - gasto;
  var N = diasEntre(p.inicio, p.fim) + 1, dia = hj < p.inicio ? 0 : Math.min(N, diasEntre(p.inicio, hj < p.fim ? hj : p.fim) + 1), faltam = Math.max(0, N - dia);
  var media = dia > 0 ? gasto / dia : 0, prev = media * N;
  try { var PF = projecaoFreq(p); if (PF && !PF.linear) prev = PF.final; } catch (e) {}
  var pct = base > 0 ? gasto / base * 100 : 0, corB = gasto > base ? '#f87171' : pct >= (c.alertaPct || 80) ? '#fbbf24' : '#5fdc8a';
  var ano = p.fim.slice(0, 4), per = diaMes(p.inicio) + ' – ' + diaMes(p.fim) + ', ' + ano;
  var on = $('sync-dot') ? $('sync-dot').style.background : '';
  var ICS2 = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  box.innerHTML = '<div class="i2-top"><img src="icon.svg?v=2" alt="" class="i2-logo"><div class="i2-marca"><b>' + esc(c.nome || 'MinhaCasa') + '</b><small>' + T('Seu dinheiro mais simples, juntos.') + '</small></div>' +
      '<button type="button" class="i2-ic" data-i2="nov" aria-label="' + T('Novidades do app') + '">' + ICS2('<path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9"/><path d="M10 20a2 2 0 0 0 4 0"/>') + '</button>' +
      '<button type="button" class="i2-ic" data-i2="conta" aria-label="' + T('Ajustes') + '">' + ICS2('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>') + (on ? '<span class="i2-sync" style="background:' + on + '"></span>' : '') + '</button></div>' +
    (hj > p.fim ? '<div class="i2-per"><button type="button" class="i2-pill fim" data-i2="novoper">' + T('Definir novo período') + ' <i aria-hidden="true"></i></button><span class="i2-dia">' + T('Período encerrado') + '</span></div>'
      : '<div class="i2-per"><button type="button" class="i2-pill" data-i2="per">' + esc(per) + ' <i aria-hidden="true"></i></button><span class="i2-dia">' + T('Dia {d} de {n}', { d: dia, n: N }) + '</span></div>') +
    '<div class="i2-hero">' + (base > 0 ?
      '<div class="i2-h-l">' + (disp < 0 ? T('Passou do limite') : T('Disponível para gastar')) + '</div><div class="i2-h-v"' + (disp < 0 ? ' style="color:#fca5a5"' : '') + '>' + formatar(Math.abs(disp)) + '</div>' +
      '<div class="i2-h-s">' + T('{g} gasto de {b}', { g: formatar(gasto), b: formatar(base) }) + '</div>' +
      '<div class="i2-bar"><span style="width:' + Math.min(100, pct).toFixed(1) + '%;background:' + corB + '"></span></div>' +
      '<div class="i2-h-b"><span>' + T('{p}% usado', { p: pct.toFixed(1) }) + '</span><span>' + (faltam === 1 ? T('1 dia restante') : T('{n} dias restantes', { n: faltam })) + '</span></div>'
      : '<div class="i2-h-l">' + T('Gasto no período') + '</div><div class="i2-h-v">' + formatar(gasto) + '</div><button type="button" class="i2-sem" data-i2="orc">' + T('Definir quanto pode gastar') + '</button>') + '</div>' +
    '<div class="i2-mini"><div class="i2-t i2-med">' + ICS2('<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/>') + '<small>' + T('Média por dia') + '</small><b>' + formatar(media) + '</b></div>' +
      '<div class="i2-t i2-prev">' + ICS2('<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>') + '<small>' + T('Previsão') + '</small><b>' + formatar(prev) + '</b>' +
      (base > 0 ? (prev > base ? '<span class="i2-tag mau">+ ' + T('{v} acima', { v: semCent(Math.round(prev - base)) }) + '</span>' : '<span class="i2-tag bom">' + T('{v} abaixo', { v: semCent(Math.round(base - prev)) }) + '</span>') : '') + '</div></div>';
}
function semCent(v) { return formatar(v).replace(/[.,]00(?=\D*$)/, ''); } // CA$ 1,200.00 → CA$ 1,200 (só quando os centavos são zero)
function detalheDC(TT, c, L, faltam) {
  var doCat = TT.lista.filter(function (l) { return l.cat === c.id; }), h = '<div class="dc-det">';
  var nL = TT.qtds[c.id] || 0;
  if (L.orc > 0) {
    var sobra = L.orc - L.v;
    h += '<div class="dc-sobra ' + (sobra < 0 ? 'ruim' : '') + '">' + (sobra < 0 ? T('Passou {v} do orçamento', { v: formatar(-sobra) }) :
      T('Sobram {v}', { v: formatar(sobra) }) + (faltam > 0 ? ' · ' + T('{v} por dia nos {n} dias que faltam', { v: formatar(sobra / faltam), n: faltam }) : '')) + '</div>';
  }
  var subs = {}; doCat.forEach(function (l) { var k = l.sub || ''; subs[k] = (subs[k] || 0) + l.valor; });
  var ks = Object.keys(subs).filter(function (k) { return Math.abs(subs[k]) >= 0.005; }).sort(function (a, b) { return subs[b] - subs[a]; });
  if (ks.length && !(ks.length === 1 && ks[0] === '')) {
    h += '<div class="dc-tit">' + T('Subcategorias') + '</div>' + ks.map(function (k) {
      return '<div class="dc-lin"><span>' + esc(k ? (nomeSub(c.id, k) || T('Outros')) : T('Sem subcategoria')) + '</span><b>' + formatar(subs[k]) + '</b></div>';
    }).join('');
  }
  var ult = doCat.slice().sort(function (a, b) { return a.data !== b.data ? (a.data < b.data ? 1 : -1) : b.ts - a.ts; }).slice(0, 3);
  h += '<div class="dc-tit">' + T('Últimos lançamentos') + ' · ' + (nL === 1 ? T('1 no período') : T('{n} no período', { n: nL })) + '</div>' + (ult.length ? ult.map(function (l) {
    return '<div class="dc-lin"><span><span class="dc-dt">' + diaMes(l.data) + '</span> ' + esc(descLanc(l)) + '</span><b' + (l.valor < 0 ? ' style="color:#16a34a"' : '') + '>' + formatar(l.valor) + '</b></div>';
  }).join('') : '<div class="dc-lin"><span style="color:#9ca3af">' + T('Nenhum lançamento no período') + '</span></div>');
  return h + '<button type="button" class="dc-ver" data-dc-ver="' + esc(c.id) + '">' + T('Ver todos da categoria') + ' ›</button></div>';
}

function renderizarBarras(TT, p) {
  // Gastos por dia, visual limpo (24/11/2026): uma cor, período inteiro, linha "pode gastar por dia", toque mostra o dia
  var el = $('barras-div'), hj = hoje(), pd = TT.porDia || {}, pdc = TT.porDiaCat || {};
  var dias = [];
  for (var d = p.inicio; d <= p.fim; d = proxDia(d)) { dias.push(d); if (dias.length > 400) break; }
  var pass = dias.filter(function (x) { return x <= hj; });
  if (!dias.length || !pass.length) { el.innerHTML = T('<div class="vazio">Nenhum dado no período</div>'); el.onclick = null; return; }
  var vals = dias.map(function (x) { return x <= hj ? Math.max(0, pd[x] || 0) : 0; });
  var gasto = pass.reduce(function (s, x) { return s + (pd[x] || 0); }, 0);
  var media = gasto / pass.length, lim = baseDisponivel(), dentro = hj >= p.inicio && hj <= p.fim;
  var antes = dias.reduce(function (s, x) { return x < hj ? s + (pd[x] || 0) : s; }, 0);
  var restam = dias.filter(function (x) { return x >= hj; }).length;
  var pode = lim > 0 && dentro ? (lim - antes) / restam : 0, porDiaOrc = lim > 0 ? lim / dias.length : 0;
  var ref = lim > 0 ? (dentro && pode > 0 ? pode : porDiaOrc) : media;
  var maior = 0, iMaior = -1; vals.forEach(function (v, i) { if (v > maior) { maior = v; iMaior = i; } });
  function fmtY(v) { return v >= 1000 ? SIMB[moeda()] + (v / 1000).toFixed(1) + 'k' : SIMB[moeda()] + Math.round(v); }
  function st(rot, val, cor) { return '<div class="gd-st"><div class="gd-st-rot">' + rot + '</div><div class="gd-st-val"' + (cor ? ' style="color:' + cor + '"' : '') + '>' + val + '</div></div>'; }
  var st1 = dentro ? st(T('Hoje'), fmtY(Math.max(0, pd[hj] || 0))) : st(T('Maior dia'), iMaior >= 0 ? fmtY(maior) : '—');
  var st3 = lim > 0 ? (dentro ? st(T('Pode gastar/dia'), fmtY(Math.max(0, pode)), pode > 0 ? '#16a34a' : '#dc2626') : st(T('Orçamento/dia'), fmtY(porDiaOrc))) : st(T('Dias c/ gasto'), pass.filter(function (x) { return (pd[x] || 0) > 0; }).length);
  // Barras empilhadas por categoria (24/11/2026): as 5 categorias que mais gastaram no período ganham a cor delas; o resto vira "Outras"
  var somaCat = {}, OUTRAS = '_outras';
  Object.keys(pdc).forEach(function (k) { if (k === PARC) return; var t = 0; dias.forEach(function (x) { if (x <= hj) t += Math.max(0, pdc[k][x] || 0); }); if (t > 0) somaCat[k] = t; });
  var ordem = Object.keys(somaCat).sort(function (a, b) { return somaCat[b] - somaCat[a]; });
  // Até 8 categorias com cor própria (paleta do gráfico, 8 cores bem diferentes entre si); só da 9ª em diante vira "Outras"
  var top = ordem.slice(0, 8), temOutras = ordem.length > 8;
  var PAL_G = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#6250d6', '#e34948'];
  var ordemCats = todasCats().map(function (c) { return c.id; }), usadas = {}, corFixa = {};
  // a cor segue a categoria (pela posição dela na lista de categorias), não o ranking do mês
  top.slice().sort(function (a, b) { return ordemCats.indexOf(a) - ordemCats.indexOf(b); }).forEach(function (k) {
    var j = Math.max(0, ordemCats.indexOf(k)) % 8; for (var t = 0; t < 8 && usadas[j]; t++) j = (j + 1) % 8;
    usadas[j] = 1; corFixa[k] = PAL_G[j];
  });
  function corDe(k) { return k === OUTRAS ? '#94a3b8' : corFixa[k]; }
  function nomeDe(k) { if (k === OUTRAS) return T('Outras'); var c = catPorId(k); return c ? nomeVis(c) : k; }
  var series = top.concat(temOutras ? [OUTRAS] : []), cores = {};
  series.forEach(function (k) { cores[k] = corDe(k); });
  function partes(x) {
    var r = [], outras = 0;
    ordem.forEach(function (k) { var v = Math.max(0, pdc[k][x] || 0); if (!v) return; if (top.indexOf(k) >= 0) r.push({ k: k, v: v }); else outras += v; });
    r.sort(function (a, b) { return top.indexOf(a.k) - top.indexOf(b.k); });
    if (outras > 0) r.push({ k: OUTRAS, v: outras });
    return r;
  }
  // Cresce semana a semana (24/11/2026): mostra só as semanas do período que já começaram; os dias que faltam da semana atual ficam como tracinho
  var dv = dias;
  if (dentro) { var iHj = dias.indexOf(hj); if (iHj >= 0) dv = dias.slice(0, Math.min(dias.length, (Math.floor(iHj / 7) + 1) * 7)); }
  var W = 320, L = 26, BASE = 118, TOPO = 18, n = dv.length, bw = (W - L) / n, gap = Math.min(3, bw * 0.3);
  var alturas = dv.map(function (x) { return x > hj ? 0 : partes(x).reduce(function (s, p) { return s + p.v; }, 0); });
  var mxDado = Math.max.apply(null, alturas.concat([ref, 1]));
  function passo(v) { var p = Math.pow(10, Math.floor(Math.log10(v))), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; }
  var pso = passo(mxDado / 3), mx = Math.ceil(mxDado * 1.05 / pso) * pso;
  function yv(v) { return BASE - v / mx * (BASE - TOPO); }
  var grade = '';
  for (var gv = pso; gv <= mx + 0.001; gv += pso) grade += '<line x1="' + L + '" y1="' + yv(gv).toFixed(1) + '" x2="' + W + '" y2="' + yv(gv).toFixed(1) + '" stroke="#eef0f3" stroke-width="1"/><text x="' + (L - 4) + '" y="' + (yv(gv) + 3).toFixed(1) + '" text-anchor="end" class="gd-y">' + (gv >= 1000 ? (+(gv / 1000).toFixed(1)) + 'k' : Math.round(gv)) + '</text>';
  var yRef = yv(ref);
  var iMx = alturas.indexOf(Math.max.apply(null, alturas)), iH = dentro ? dv.indexOf(hj) : -1;
  var rotulos = {}; if (bw >= 34) alturas.forEach(function (v, i) { if (v > 0) rotulos[i] = 1; }); if (alturas[iMx] > 0) rotulos[iMx] = 1; if (iH >= 0 && alturas[iH] > 0 && Math.abs(iH - iMx) > 3) rotulos[iH] = 1;
  var barras = dv.map(function (x, i) {
    var x0 = L + i * bw + gap / 2, ww = Math.max(1, bw - gap), xs = x0.toFixed(1), ws = ww.toFixed(1);
    if (x > hj || alturas[i] <= 0) return '<rect class="gd-b" data-i="' + i + '" x="' + xs + '" y="' + (BASE - 2) + '" width="' + ws + '" height="2" rx="1" fill="' + (x > hj ? '#eceef1' : '#cbd5e1') + '"/>';
    var y = BASE, h = '', ps = partes(x), sep = ww >= 5 ? 1.2 : 0.8;
    ps.forEach(function (p, j) {
      var hh = Math.max(1, p.v / mx * (BASE - TOPO)), topoSeg = j === ps.length - 1;
      var hDesenho = Math.max(0.8, hh - (topoSeg ? 0 : sep));
      h += '<rect x="' + xs + '" y="' + (y - hh).toFixed(1) + '" width="' + ws + '" height="' + hDesenho.toFixed(1) + '"' + (topoSeg ? ' rx="' + Math.min(2.5, ww / 3).toFixed(1) + '"' : '') + ' fill="' + cores[p.k] + '"/>';
      y -= hh;
    });
    if (rotulos[i]) h += '<text x="' + (x0 + ww / 2).toFixed(1) + '" y="' + Math.max(9, y - 4).toFixed(1) + '" text-anchor="' + (i < 2 ? 'start' : i > n - 3 ? 'end' : 'middle') + '" class="gd-tot' + (i === iH ? ' gd-tot-hoje' : '') + '">' + (alturas[i] >= 1000 ? (+(alturas[i] / 1000).toFixed(1)) + 'k' : Math.round(alturas[i])) + '</text>';
    return '<g class="gd-b" data-i="' + i + '">' + h + '</g>';
  }).join('');
  var toque = dv.map(function (x, i) { return x > hj ? '' : '<rect data-i="' + i + '" x="' + (L + i * bw).toFixed(1) + '" y="0" width="' + bw.toFixed(1) + '" height="' + (BASE + 4) + '" fill="transparent"/>'; }).join('');
  function rotX(i, anc, cls) { return '<text x="' + (anc === 'start' ? L : anc === 'end' ? W : L + (i + 0.5) * bw).toFixed(1) + '" y="132" text-anchor="' + anc + '" class="gd-x' + (cls || '') + '">' + (+dv[i].slice(8, 10)) + '</text>'; }
  var perto = Math.max(3, Math.round(n / 10));
  if (n <= 8) var todosX = dv.map(function (x, i) { return rotX(i, 'middle', i === iH ? ' gd-x-hoje' : ''); }).join('');
  // Eixo: início de cada semana + hoje (sem encostar um no outro)
  var semX = '';
  if (!todosX && n <= 35) dv.forEach(function (x, i) { if (i % 7 === 0 && i !== iH && (iH < 0 || Math.abs(i - iH) > 2)) semX += rotX(i, i === 0 ? 'start' : 'middle'); });
  if (!todosX && n <= 35 && (iH < 0 || n - 1 - iH > 2) && (n - 1) % 7 > 2) semX += rotX(n - 1, 'end');
  var eixo = todosX || (n <= 35 ? semX + (iH >= 0 ? rotX(iH, iH === 0 ? 'start' : iH === n - 1 ? 'end' : 'middle', ' gd-x-hoje') : '') :
    (iH < 0 || iH > perto ? rotX(0, 'start') : '') + (iH < 0 || n - 1 - iH > perto ? rotX(n - 1, 'end') : '') + (iH >= 0 ? rotX(iH, iH === 0 ? 'start' : iH === n - 1 ? 'end' : 'middle', ' gd-x-hoje') : ''));
  var linha = ref > 0 ? '<line x1="' + L + '" y1="' + yRef.toFixed(1) + '" x2="' + W + '" y2="' + yRef.toFixed(1) + '" stroke="#16a34a" stroke-width="1.2" stroke-dasharray="4 3"/>' +
    '<text x="' + W + '" y="' + Math.max(10, yRef - 4).toFixed(1) + '" text-anchor="end" class="gd-ref">' + fmtY(ref) + T('/dia') + '</text>' : '';
  var legenda = series.length ? '<div class="gd-leg">' + series.map(function (k) { return '<span><i style="background:' + cores[k] + '"></i>' + esc(nomeDe(k)) + '</span>'; }).join('') + '</div>' : '';
  if ($('gd-tit')) $('gd-tit').innerHTML = T('Gastos por Dia no Período') + aj('gastos-dia');
  el.innerHTML = '<div class="gd-sts">' + st1 + st(T('Média por dia'), fmtY(media)) + st3 + '</div>' + legenda +
    '<div class="gd-tip" id="gd-tip">' + T('Toque numa barra para ver o dia') + '</div>' +
    '<svg class="gd-svg" viewBox="0 0 ' + W + ' 138" width="100%" role="img" aria-label="' + T('Gastos por Dia no Período') + '">' + grade +
    '<line x1="' + L + '" y1="' + BASE + '" x2="' + W + '" y2="' + BASE + '" stroke="#d1d5db" stroke-width="1"/>' + barras + linha + eixo + toque + '</svg>';
  var dica = T('Toque numa barra para ver o dia'), sel = -1;
  function normal() {
    sel = -1; el.querySelectorAll('.gd-b').forEach(function (b) { b.style.opacity = ''; });
    $('gd-tip').innerHTML = dica; $('gd-tip').classList.remove('ativo');
  }
  el.onclick = function (ev) {
    var t = ev.target;
    if (t.closest && t.closest('.gd-fechar')) { normal(); return; }
    if (!(t.closest && t.closest('.gd-svg'))) return;
    var i = t.getAttribute ? t.getAttribute('data-i') : null;
    if (i === null || +i === sel) { normal(); return; } // fora das barras ou a mesma barra de novo: volta ao gráfico completo
    i = +i; sel = i; var x = dv[i], v = Math.max(0, pd[x] || 0);
    el.querySelectorAll('.gd-b').forEach(function (b) { b.style.opacity = +b.getAttribute('data-i') === i ? '1' : '.35'; });
    var ps = ordem.map(function (k) { return { k: k, v: Math.max(0, pdc[k][x] || 0) }; }).filter(function (p) { return p.v > 0; }).sort(function (a, b) { return b.v - a.v; });
    var txt = '<b>' + diaMes(x) + ' · ' + formatar(v) + '</b>' + (v > 0 ? ps.map(function (p) { return '<br><i class="gd-pt" style="background:' + (cores[p.k] || '#94a3b8') + '"></i>' + esc(nomeDe(p.k)) + ' ' + formatar(p.v); }).join('') : ' · ' + T('sem gastos'));
    $('gd-tip').innerHTML = '<span>' + txt + '</span><button type="button" class="gd-fechar" aria-label="' + esc(T('Ver o período todo')) + '">✕</button>'; $('gd-tip').classList.add('ativo');
  };
}

// Selo de devolução / crédito na loja ao lado da descrição (16/11/2026)
function seloDev(l, devMap) {
  if (l.dev) return ''; // a seta ↩ já vai na etiqueta do valor, que nunca é cortada (16/11/2026)
  var h = '';
  var dv = (devMap || devolvidoPorCompra())[l.id];
  if (dv) h += '<span class="lanc-dev">' + (dv >= l.valor - 0.005 ? T('devolvido') : T('devolvido {v}', { v: formatar(dv) })) + '</span>';
  if (l.cl && l.clv > 0) h += '<span class="lanc-dev">🎟️ ' + (l.clv >= l.valor - 0.005 ? T('pago com crédito') : formatar(l.clv) + T(' de crédito')) + '</span>';
  return h;
}
function linhaLanc(l, pagasMap, comData, classe, devMap) {
  return '<div class="' + (classe || 'lancamento') + (l.dev ? ' lanc-e-dev' : '') + '">' +
    '<div class="lanc-ponto" style="background:' + COR(l.cat) + ';flex-shrink:0"></div>' +
    '<div class="lanc-info"><div class="lanc-desc">' + esc(descLanc(l)) + parcelaBadgeHtml(l, pagasMap) + seloDev(l, devMap) + '</div>' +
    '<div class="lanc-meta">' + metaLanc(l, comData) + '</div></div>' +
    (l.dev ? '<div class="lanc-valor lanc-valor-dev"><span class="lvd-seta">\u21A9\uFE0E</span>' : '<div class="lanc-valor" style="color:' + COR(l.cat) + '">') + formatar(l.valor) + '</div>' +
    '<button class="lanc-edit" data-editar="' + l.id + '" aria-label="Editar lançamento">' + ICO('edit') + '</button>' +
    '<button class="lanc-del" data-excluir="' + l.id + '" aria-label="Excluir lançamento">' + ICO('trash') + '</button></div>';
}
function renderizarRecentes(todos) {
  var hj = hoje();
  var rec = todos.filter(function (l) { return l.data <= hj; }).sort(function (a, b) {
    return a.data < b.data ? 1 : a.data > b.data ? -1 : b.ts - a.ts;
  }).slice(0, 8);
  if (!rec.length) { $('lista-recentes').innerHTML = T('<div class="vazio">📭 Nenhum lançamento ainda.<br>Toque em <b>Registrar</b> para começar.</div>'); return; }
  var pm = buildPagasMap(todos);
  var dm = devolvidoPorCompra();
  $('lista-recentes').innerHTML = rec.map(function (l) { return linhaLanc(l, pm, true, null, dm); }).join('');
}

// Configurações (limite, alerta, período, orçamentos)
function preencherConfig() {
  var c = S.cfg;
  $('inp-limite').value = numTxt(c.limite);
  $('inp-alerta').value = c.alertaPct || 80;
  $('inp-inicio').value = c.periodo.inicio;
  $('inp-fim').value = c.periodo.fim;
  $('grid-orc').innerHTML = todasCats().map(function (cat) {
    return '<div class="campo-orc"><label>' + esc(cat.emoji + ' ' + nomeVis(cat)) + '</label>' +
      '<input type="text" inputmode="decimal" data-orc="' + cat.id + '" data-orc-antes="' + (+cat.orc || 0) + '" placeholder="0" value="' + esc(numTxt(cat.orc)) + '"></div>';
  }).join('');
  atualizarSaldoOrc();
}

// ── Trava do orçamento (14/11/2026) ──
// A soma dos orçamentos das categorias não pode passar do "Valor para gastar no período".
// Enquanto digita, a linha abaixo do título mostra quanto ainda falta distribuir; ao sair do campo,
// um valor acima do que sobra é cortado para o máximo. Diminuir um orçamento é sempre permitido.
function c2(n) { return Math.round((+n || 0) * 100) / 100; }
function valOrcInp(inp) { var v = lerValor(inp.value); return isFinite(v) && v > 0 ? v : 0; }
function somaOrcInputs(exceto) {
  return c2(qsa('#grid-orc [data-orc]').reduce(function (s, inp) {
    return inp === exceto || inp.dataset.orc === PARC ? s : s + valOrcInp(inp);
  }, 0));
}
function limiteDigitado() { var v = lerValor($('inp-limite').value); return isFinite(v) && v > 0 ? v : 0; }
function atualizarSaldoOrc() {
  var el = $('orc-saldo'); if (!el) return;
  var lim = limiteDigitado(), soma = somaOrcInputs(null), resto = c2(lim - soma);
  qsa('#grid-orc [data-orc]').forEach(function (inp) {
    if (inp.dataset.orc === PARC) return;
    var max = Math.max(0, c2(lim - somaOrcInputs(inp)));
    inp.classList.toggle('orc-excede', lim > 0 && valOrcInp(inp) > max + 0.004);
    inp.placeholder = lim > 0 ? T('até ') + numTxt(max || 0) : '0';
    if (lim > 0 && !max) inp.placeholder = '0';
  });
  if (!(lim > 0)) {
    el.className = 'orc-saldo'; el.innerHTML = T('Soma das categorias: <b>') + formatar(soma) + T('</b>. Defina o valor para gastar para controlar a distribuição.');
  } else if (resto > 0.004) {
    el.className = 'orc-saldo livre'; el.innerHTML = T('Distribuído <b>') + formatar(soma) + T('</b> de ') + formatar(lim) + T(' · ainda pode distribuir <b>') + formatar(resto) + '</b>';
  } else if (resto > -0.005) {
    el.className = 'orc-saldo cheio'; el.innerHTML = T('✅ Todo o valor para gastar (') + formatar(lim) + T(') está distribuído');
  } else {
    el.className = 'orc-saldo passou'; el.innerHTML = T('⚠️ As categorias somam <b>') + formatar(soma) + '</b>, <b>' + formatar(-resto) + T('</b> acima do valor para gastar. Reduza alguma categoria.');
  }
}
// Corta o orçamento digitado para o que ainda sobra. Devolve true se cortou.
function travarOrcInp(inp) {
  var lim = limiteDigitado(); if (!(lim > 0) || inp.dataset.orc === PARC) return false;
  var v = valOrcInp(inp), antes = +inp.dataset.orcAntes || 0, max = Math.max(0, c2(lim - somaOrcInputs(inp)));
  if (v <= max + 0.004 || v <= antes) return false; // dentro do saldo, ou diminuindo
  var novo = Math.max(max, antes);
  inp.value = numTxt(novo);
  var cat = catPorId(inp.dataset.orc);
  mostrarToast('⚠️', (novo > 0 ? T('Máximo para ') + (cat ? nomeVis(cat) : T('esta categoria')) + ': ' + formatar(novo) : T('Não sobrou nada do valor para gastar')) +
    T('. As categorias não podem passar de ') + formatar(lim) + '.', 4500);
  return true;
}
function salvarConfigTopo(alvo) {
  var c = S.cfg, limAntes = +c.limite || 0;
  if (alvo && alvo.dataset && alvo.dataset.orc) travarOrcInp(alvo);
  var lim = lerValor($('inp-limite').value);
  c.limite = isFinite(lim) && lim > 0 ? lim : 0;
  var pct = parseInt($('inp-alerta').value, 10);
  c.alertaPct = pct > 0 && pct <= 100 ? pct : 80;
  var ini = $('inp-inicio').value, fim = $('inp-fim').value;
  if (ini && fim) {
    if (ini > fim) mostrarToast('⚠️', T('Início deve ser antes do fim'));
    else c.periodo = { inicio: ini, fim: fim };
  }
  qsa('[data-orc]').forEach(function (inp) {
    var v = lerValor(inp.value); v = isFinite(v) && v > 0 ? v : 0;
    if (inp.dataset.orc === PARC) c.orcParc = v;
    else { var cat = catPorId(inp.dataset.orc); if (cat) cat.orc = v; }
    inp.dataset.orcAntes = v;
  });
  atualizarSaldoOrc();
  if (alvo && alvo.id === 'inp-limite' && c.limite > 0 && c.limite !== limAntes && orcComum() > c.limite + 0.004)
    mostrarToast('⚠️', T('As categorias somam ') + formatar(orcComum()) + T(', acima do novo valor para gastar. Reduza alguma categoria.'), 5000);
  salvarCfg();
  renderizar();
}
function toggleConfig() {
  var cfg = $('topo-config'), tg = $('cfg-toggle'), abrir = cfg.style.display !== 'block';
  cfg.style.display = abrir ? 'block' : 'none';
  tg.classList.toggle('aberto', abrir);
  if (abrir) preencherConfig();
}
// O período NÃO vira sozinho (pedido em 13/11/2026): quando ele termina, o Início mostra um aviso
// e o usuário define o novo período em Configurações. O botão já sugere as datas, mas só grava ao salvar.
function sugestaoProxPeriodo() {
  var p = S.cfg.periodo, ini = semAdd(p.fim, 1);
  return { inicio: ini, fim: semAdd(addMeses(ini, 1), -1) };
}
function renderAvisoPeriodo() {
  var wrap = $('sem-card-wrap'); if (!wrap || !S.cfg || !S.cfg.periodo) return;
  var el = $('aviso-periodo');
  if (!el) { el = document.createElement('div'); el.id = 'aviso-periodo'; wrap.parentNode.insertBefore(el, wrap); }
  var p = S.cfg.periodo;
  if (hoje() <= p.fim) { el.innerHTML = ''; return; }
  el.innerHTML = '<div class="card" style="border-left:5px solid #f59e0b;background:#fffbeb">' +
    T('<div style="font-size:15px;font-weight:800;color:#92400e">📅 O período terminou</div>') +
    T('<div style="font-size:13.5px;color:#78350f;margin-top:4px;line-height:1.45">O período <b>') + formatarData(p.inicio) + ' → ' + formatarData(p.fim) + '</b> acabou. ' +
    T('Os gastos lançados depois de ') + formatarData(p.fim) + T(' só entram nos totais quando você definir o novo período.</div>') +
    T('<button type="button" id="btn-novo-periodo" style="margin-top:10px;width:100%;padding:12px;border:0;border-radius:12px;background:#d97706;color:#fff;font-size:14px;font-weight:800;cursor:pointer;font-family:inherit">Definir novo período</button></div>');
  $('btn-novo-periodo').onclick = function () {
    if ($('topo-config').style.display !== 'block') toggleConfig();
    var sug = sugestaoProxPeriodo();
    $('inp-inicio').value = sug.inicio; $('inp-fim').value = sug.fim;
    mostrarToast('📅', T('Confira as datas sugeridas e toque em Salvar e fechar'));
    var alvo = $('inp-inicio'); if (alvo && alvo.scrollIntoView) alvo.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
}

// ═════════════════════════ DETALHE CATEGORIA ═════════════════════════
function irParaCategoria(cat, soRender) {
  S.catAberta = cat;
  var p = S.cfg.periodo, todos = lancamentos(), lista, total;
  var c = catPorId(cat) || { nome: T('Sem categoria'), emoji: '❔', cor: '#9ca3af' };
  if (cat === PARC) {
    var ultimos = {};
    todos.forEach(function (l) { if (l.parcela) { var g = l.parcela.grupoId; if (!ultimos[g] || l.data > ultimos[g].data) ultimos[g] = l; } });
    lista = Object.keys(ultimos).map(function (g) { return ultimos[g]; });
    total = calcularMensalParcelados(todos);
  } else {
    lista = lancamentosPeriodo(todos, p).filter(function (l) { return l.cat === cat; });
    total = lista.reduce(function (s, l) { return s + l.valor; }, 0);
  }
  lista.sort(function (a, b) { return b.data.localeCompare(a.data); });
  $('topo-categoria').style.background = 'linear-gradient(160deg,' + c.cor + 'cc,' + c.cor + ')';
  $('titulo-categoria').textContent = c.emoji + ' ' + nomeVis(c);
  $('resumo-categoria').innerHTML = '<div style="text-align:center;padding:8px 0 12px"><div style="font-size:11px;color:#6b7280;text-transform:uppercase;margin-bottom:4px">' +
    (cat === PARC ? T('Total Mensal Ativo') : T('Total do Período')) + '</div><div style="font-size:32px;font-weight:900;color:' + c.cor + '">' + formatar(total) + '</div></div>';
  var pm = buildPagasMap(todos);
  $('lista-categoria').innerHTML = lista.length ? (function (dm) { return lista.map(function (l) { return linhaLanc(l, pm, true, null, dm); }).join(''); })(devolvidoPorCompra()) : T('<div class="vazio">📭 Sem lançamentos neste período</div>');
  if (!soRender) irPara('categoria');
}

// ═════════════════════════ REGISTRAR / EDITAR ═════════════════════════
function novoLancamento() {
  S.add = { cat: S.add.cat && catPorId(S.add.cat) && S.add.cat !== PARC ? S.add.cat : (catsComuns()[0] ? catsComuns()[0].id : null), sub: null, nParc: 1, parcIni: 1, editId: null,
    tipo: 'compra', orig: null, lj: false, cl: null, k: meuCartao(), ctAberto: false, apNovo: null, apAprender: null };
  $('inp-valor').value = ''; $('inp-desc').value = ''; $('inp-data').value = hoje(); $('orig-busca').value = ''; if ($('desc-sug')) $('desc-sug').innerHTML = '';
  $('valor-pre').textContent = SIMB[moeda()];
  $('add-edit-extra').style.display = 'none'; $('pag-aviso').style.display = 'none';
  atualizarParcUI();
  pintarTipoAdd();
}
function editarLancamento(id) {
  var l = lancamentos().filter(function (x) { return x.id === id; })[0];
  if (!l) return;
  S.add = { cat: l.cat, sub: l.sub, nParc: 1, parcIni: 1, editId: id, tipo: l.dev ? 'dev' : 'compra', orig: l.orig, lj: l.lj, cl: l.cl, parc: !!l.parcela,
    k: l.cartao, ctAberto: false, apNovo: null, apAprender: null };
  $('inp-valor').value = numTxt(Math.abs(l.valor).toFixed(2));
  $('inp-data').value = l.data; $('inp-desc').value = l.desc || ''; $('orig-busca').value = ''; if ($('desc-sug')) $('desc-sug').innerHTML = '';
  $('valor-pre').textContent = SIMB[moeda()];
  $('add-edit-extra').style.display = ''; $('pag-aviso').style.display = 'none';
  irPara('add');
  pintarTipoAdd();
}

// ── Devolução (16/11/2026): entra negativa, na mesma categoria da compra, na data em que o dinheiro voltou ──
function pintarTipoAdd() {
  var a = S.add, dev = a.tipo === 'dev', ed = !!a.editId;
  qsa('#add-tipo [data-addtipo]').forEach(function (b) { b.classList.toggle('on', b.dataset.addtipo === a.tipo); });
  $('add-tipo').style.display = a.parc ? 'none' : '';
  $('add-hdr-title').textContent = a.parc ? T('Editar parcela') : dev ? (ed ? T('Editar Devolução') : T('Registrar Devolução')) : (ed ? T('Editar Lançamento') : T('Registrar Gasto'));
  $('btn-salvar-pro').innerHTML = ICO('check') + (ed ? T('Salvar alterações') : dev ? T('Salvar devolução') : T('Salvar lançamento'));
  $('lbl-valor').textContent = dev ? T('Valor devolvido') : T('Valor Gasto');
  $('lbl-data').textContent = dev ? T('Data da devolução') : T('Data do Gasto');
  $('inp-valor').placeholder = numTxt('0.00');
  $('inp-desc').placeholder = T('Nota (opcional)');
  $('card-orig').style.display = dev ? '' : 'none';
  $('card-forma').style.display = 'none'; // opção "crédito na loja" retirada a pedido (16/11/2026); devoluções antigas com crédito continuam valendo
  $('card-parc').style.display = !dev && !ed && COM_PARCELADOS ? '' : 'none'; // parcelamento retirado do app (13/11/2026)
  qsa('#card-forma [data-addlj]').forEach(function (b) { b.classList.toggle('on', (b.dataset.addlj === '1') === !!a.lj); });
  $('forma-dica').textContent = a.lj ? T('O dinheiro não volta para o banco: a loja guarda o valor para você usar lá. O app anota esse crédito, e na próxima compra nessa loja é só escolher "Pagou com crédito da loja".')
    : T('O valor volta no cartão ou na conta. Na conferência com o banco, essa devolução aparece junto do crédito do extrato.');
  renderOrig(); renderCreditoAdd(); atualizarAvisoValor(); renderCartaoAdd();
}
function compraPorId(id) { return id ? lancamentos().filter(function (x) { return x.id === id && !x.dev; })[0] : null; }
function restaDevolver(orig) { return orig ? c2(orig.valor - (devolvidoPorCompra(S.add.editId)[orig.id] || 0)) : 0; }
function renderOrig() {
  var a = S.add; if (a.tipo !== 'dev') return;
  var o = compraPorId(a.orig), dm = devolvidoPorCompra(a.editId);
  var item = function (l, on) {
    var dv = dm[l.id] || 0;
    return '<button type="button" class="orig-item' + (on ? ' on' : '') + '" data-origem="' + l.id + '"><span class="lanc-ponto" style="background:' + COR(l.cat) + '"></span>' +
      '<span class="oi-tx">' + esc(descLanc(l)) + '<small>' + formatarData(l.data) + ' · ' + esc(NOME(l.cat)) + (dv ? T(' · já devolvido ') + formatar(dv) : '') + '</small></span>' +
      '<span class="oi-v">' + formatar(l.valor) + '</span>' + (on ? T('<span class="oi-x" data-origtrocar>Trocar</span>') : '') + '</button>';
  };
  $('orig-escolhida').innerHTML = o ? item(o, true) : '';
  $('orig-busca-box').style.display = o ? 'none' : '';
  if (o) return;
  // Lista fechada: só abre quando digita a loja, a descrição, o valor ou o dia (16/11/2026)
  var bruto = $('orig-busca').value.trim(), dt = $('inp-data').value || hoje();
  if (!bruto) { $('orig-lista').innerHTML = T('<div class="add-dica">Digite a loja, a descrição, o valor (ex.: 78,20) ou o dia (ex.: 15/11) para achar a compra. Se não quiser ligar a uma compra, escolha só a categoria abaixo.</div>'); return; }
  var termos = bruto.split(/\s+/);
  var bate = function (l) {
    var hay = normNome(descLanc(l) + ' ' + nomeSub(l.cat, l.sub) + ' ' + NOME(l.cat) + ' ' + l.valor.toFixed(2));
    return termos.every(function (t) {
      var d = t.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/); // dia só com barra: 78.20 e 12,50 são valores
      if (d && +d[1] >= 1 && +d[1] <= 31 && +d[2] >= 1 && +d[2] <= 12) {
        var dd = ('0' + d[1]).slice(-2), mm = ('0' + d[2]).slice(-2), aa = d[3] ? (d[3].length === 2 ? '20' + d[3] : d[3]) : null;
        return l.data.slice(8, 10) === dd && l.data.slice(5, 7) === mm && (!aa || l.data.slice(0, 4) === aa);
      }
      var n = normNome(t); return !n || hay.indexOf(n) >= 0;
    });
  };
  var lista = lancamentos().filter(function (l) { return !l.dev && l.valor > 0 && l.cat !== PARC && l.data <= dt && (dm[l.id] || 0) < l.valor - 0.005; })
    .filter(bate)
    .sort(function (x, y) { return y.data.localeCompare(x.data) || y.ts - x.ts; }).slice(0, 25);
  $('orig-lista').innerHTML = lista.length ? lista.map(function (l) { return item(l, false); }).join('')
    : T('<div class="add-dica">Nenhuma compra encontrada com "') + esc(bruto) + T('". Tente outro nome, valor ou dia, ou registre sem compra escolhendo a categoria abaixo.</div>');
}
// Subcategoria da compra; se a compra não tinha, procura a que tem o mesmo nome da descrição (ex.: "Costco")
function subDaCompra(o) {
  var c = catPorId(o.cat); if (!c || !c.subs.length) return null;
  if (o.sub && c.subs.some(function (s) { return s.id === o.sub; })) return o.sub;
  var d = normNome(o.desc); if (!d) return null;
  var s = c.subs.filter(function (x) { var n = normNome(x.nome); return n && (n === d || d.indexOf(n) === 0 || n.indexOf(d) === 0); })[0];
  return s ? s.id : null;
}
// Ao escolher ou trocar a compra: categoria e subcategoria vêm dela; valor devolvido e descrição ficam em branco
// para preencher (16/11/2026). manter = vindo da conferência, que já traz valor e descrição do extrato.
function escolherOrig(id, manter) {
  var a = S.add, o = compraPorId(id); if (!o) return;
  a.orig = id; a.cat = o.cat; a.sub = subDaCompra(o);
  if (manter) { if (!$('inp-desc').value.trim()) $('inp-desc').value = descLanc(o).slice(0, 140); }
  else { $('inp-valor').value = ''; $('inp-desc').value = ''; }
  renderAdd(); renderOrig(); atualizarAvisoValor();
}
function renderCreditoAdd() {
  var a = S.add, card = $('card-credito');
  // "pagar com crédito da loja" retirado (16/11/2026): só aparece ao editar uma compra antiga que já usou crédito
  if (!(a.editId && a.cl)) { card.style.display = 'none'; a.cl = null; return; }
  if (a.tipo !== 'compra' || a.parc) { card.style.display = 'none'; return; }
  var cs = creditosLoja(a.editId).filter(function (c) { return c.saldo > 0.005 || c.id === a.cl; });
  if (!cs.length) { card.style.display = 'none'; a.cl = null; return; }
  card.style.display = '';
  $('sel-credito').innerHTML = T('<option value="">Não, paguei normalmente</option>') + cs.map(function (c) {
    return '<option value="' + c.id + '"' + (c.id === a.cl ? ' selected' : '') + '>' + esc(c.nome) + ' · saldo ' + formatar(c.saldo) + '</option>';
  }).join('');
  atualizarAvisoValor();
}
function usoCredito() {
  var a = S.add; if (a.tipo !== 'compra' || !a.cl) return null;
  var c = creditosLoja(a.editId).filter(function (x) { return x.id === a.cl; })[0]; if (!c) return null;
  var v = lerValor($('inp-valor').value); v = isFinite(v) && v > 0 ? v : 0;
  return { c: c, usa: c2(Math.min(v, Math.max(0, c.saldo))), v: v };
}
function atualizarAvisoValor() {
  var a = S.add, av = '', v = lerValor($('inp-valor').value);
  if (a.tipo === 'dev' && a.orig) {
    var o = compraPorId(a.orig), resta = restaDevolver(o);
    if (o && v > resta + 0.005) av = T('A compra foi de ') + formatar(o.valor) + (resta < o.valor - 0.005 ? T(' e já teve ') + formatar(o.valor - resta) + ' devolvido' : '') + T('. Dá para devolver até ') + formatar(resta) + '.';
  }
  $('valor-aviso').textContent = av;
  var u = usoCredito(), d = $('credito-dica');
  if (d) d.textContent = !u ? '' : !u.v ? T('Informe o valor da compra.') :
    formatar(u.usa) + T(' sai do crédito da loja') + (u.v > u.usa + 0.005 ? T('; o resto (') + formatar(u.v - u.usa) + T(') no cartão ou em dinheiro') : '') + T('. Sobra ') + formatar(Math.max(0, u.c.saldo - u.usa)) + T(' de crédito.');
}
// ── Ícones de traço para categorias e subcategorias (24/11/2026) ──
// Escolhe pelo nome (pt/en/fr) e, se não achar, pelo emoji da categoria. Sem acerto: etiqueta.
var ICS = {
  carro: '<path d="M5 11l1.6-4.3A2 2 0 0 1 8.5 5.4h7a2 2 0 0 1 1.9 1.3L19 11"/><path d="M5.5 17H4a1 1 0 0 1-1-1v-3.5A1.5 1.5 0 0 1 4.5 11h15a1.5 1.5 0 0 1 1.5 1.5V16a1 1 0 0 1-1 1h-1.5M9.5 17h5"/><circle cx="7.5" cy="17" r="2"/><circle cx="16.5" cy="17" r="2"/>',
  mercado: '<circle cx="9" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/><path d="M3 4h2l2.4 11h10.8l2-8H6.2"/>',
  casa: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  saude: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
  farmacia: '<rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="m9.5 9.5 5 5"/>',
  compras: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  utilidade: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  conta: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6.5 9.5h.01M17.5 14.5h.01"/>',
  pessoal: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  presente: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13"/><path d="M12 8S10.5 3.5 8 4.5 9 8 12 8zm0 0s1.5-4.5 4-3.5S15 8 12 8z"/>',
  caridade: '<path d="M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9z"/>',
  restaurante: '<path d="M7 3v18M5 3v5a2 2 0 0 0 4 0V3"/><path d="M17 21V3c-2 1.5-3 4-3 7v3h3"/>',
  outros: '<circle cx="12" cy="12" r="9"/><path d="M8 12h.01M12 12h.01M16 12h.01"/>',
  pet: '<circle cx="6.5" cy="10" r="1.7"/><circle cx="10" cy="6" r="1.7"/><circle cx="14" cy="6" r="1.7"/><circle cx="17.5" cy="10" r="1.7"/><path d="M12 12c-2.5 0-5 3-5 5.5 0 1.5 1.2 2.5 2.7 2.2l1.6-.4a3 3 0 0 1 1.4 0l1.6.4c1.5.3 2.7-.7 2.7-2.2 0-2.5-2.5-5.5-5-5.5z"/>',
  academia: '<path d="M6 7v10M3 9.5v5M18 7v10M21 9.5v5M6 12h12"/>',
  viagem: '<path d="M21 4 3 11l7 2.5L12.5 21z"/><path d="m10 13.5 4.5-4.5"/>',
  cartao: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
  assinatura: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/><path d="m10.5 8.5 4 2.5-4 2.5z"/>',
  educacao: '<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>',
  livro: '<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5z"/><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H20v-3"/>',
  combustivel: '<path d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M4 10h10"/><path d="M14 8h2a2 2 0 0 1 2 2v6a1.5 1.5 0 0 0 3 0V9l-3-3"/>',
  estacionamento: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M10 17V7h3.5a3 3 0 0 1 0 6H10"/>',
  seguro: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/>',
  manutencao: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L3 17.8 6.2 21l6.3-6.3a4 4 0 0 0 5.2-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>',
  padaria: '<path d="M5 10a4 4 0 0 1 1-7.9h12a4 4 0 0 1 1 7.9V20H5z"/>',
  feira: '<path d="M3 10h18l-2 10H5z"/><path d="m8 10 3-6M16 10l-3-6M9 14v3M12 14v3M15 14v3"/>',
  cafe: '<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3v2M12 3v2"/>',
  celular: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  internet: '<path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01"/>',
  agua: '<path d="M12 3s7 7.5 7 12a7 7 0 0 1-14 0c0-4.5 7-12 7-12z"/>',
  gas: '<path d="M12 3s5 4.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 0 2 1 3 2 3 0-3 .5-5.5.5-8z"/>',
  energia: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  roupa: '<path d="M8 3 3 6l2 5 2-1v11h10V10l2 1 2-5-5-3c0 1.7-1.8 3-4 3S8 4.7 8 3z"/>',
  crianca: '<circle cx="12" cy="7" r="4"/><path d="M6 21v-2a6 6 0 0 1 12 0v2M10.5 7h.01M13.5 7h.01"/>',
  transporte: '<rect x="4" y="3" width="16" height="15" rx="2"/><path d="M4 11h16M8 21v-3M16 21v-3M8 15h.01M16 15h.01"/>',
  lazer: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
  musica: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  beleza: '<circle cx="6" cy="7" r="3"/><circle cx="6" cy="17" r="3"/><path d="M8.5 8.5 20 19M8.5 15.5 20 5"/>',
  caixa: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5 12 12l9-4.5M12 12v9"/>',
  imposto: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  etiqueta: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.3"/>'
};
// palavras-chave (sem acento, minúsculas) → ícone; a ordem importa (combustível antes de gás, farmácia antes de saúde)
var ICS_PAL = [
  ['combustivel', 'combustivel gasolina etanol diesel fuel essence posto'],
  ['estacionamento', 'estacionamento parking stationnement'],
  ['seguro', 'seguro insurance assurance'],
  ['manutencao', 'manutencao maintenance entretien conserto reparo mecanic oficina pneu'],
  ['farmacia', 'farmacia remedio pharmacy pharmacie drugstore'],
  ['padaria', 'padaria bakery boulangerie pao'],
  ['feira', 'feira hortifruti market marche frutas'],
  ['cafe', 'cafe coffee'],
  ['restaurante', 'restaurante dining comida lanche ifood delivery fast food refeic almoco jantar resto'],
  ['mercado', 'mercado supermercado grocer epicerie supermarche costco walmart sobeys superstore'],
  ['carro', 'carro auto veiculo voiture car moto'],
  ['transporte', 'transporte onibus uber taxi metro transport bus'],
  ['viagem', 'viage travel voyage ferias hotel passage'],
  ['pet', 'pet animal animaux veterin racao'],
  ['academia', 'academia gym ginastica esporte fitness ymca sport'],
  ['assinatura', 'assinatura streaming netflix subscription abonnement spotify'],
  ['cartao', 'parcel cartao credit installment versement'],
  ['casa', 'casa moradia aluguel rent home house maison loyer hipoteca mortgage condominio'],
  ['saude', 'saude health sante medic hospital clinica dentista doctor'],
  ['energia', 'luz energia eletric hydro electric'],
  ['agua', 'agua water eau'],
  ['gas', 'gas'],
  ['internet', 'internet wifi'],
  ['celular', 'celular telefone phone mobile'],
  ['imposto', 'imposto taxa tax impot iptu ipva'],
  ['conta', 'conta bill boleto facture'],
  ['utilidade', 'utilidade utility servico'],
  ['educacao', 'educacao escola curso faculdade education ecole school'],
  ['livro', 'livro book livre'],
  ['roupa', 'roupa vestuario clothes vetement calcado sapato'],
  ['crianca', 'crianca bebe filho kids enfant baby'],
  ['beleza', 'beleza cabelo salao barbear hair beaute manicure'],
  ['lazer', 'lazer cinema entretenimento movie loisir passeio'],
  ['musica', 'musica music musique show'],
  ['presente', 'presente gift cadeau aniversario'],
  ['caridade', 'caridade doacao charity igreja dizimo don'],
  ['pessoal', 'pessoal personal personnel'],
  ['compras', 'diversos compras shopping loja misc divers achats'],
  ['outros', 'outro other autre']
];
var ICS_EMO = { '🚗': 'carro', '🚙': 'carro', '🛒': 'mercado', '🏠': 'casa', '🏡': 'casa', '🐾': 'pet', '🐶': 'pet', '🐱': 'pet', '🍽️': 'restaurante', '🍔': 'restaurante', '🛍️': 'compras', '📺': 'assinatura', '🏋️': 'academia', '🏋': 'academia', '✈️': 'viagem', '💳': 'cartao', '📦': 'caixa', '💊': 'farmacia', '🏥': 'saude', '⛽': 'combustivel', '🎁': 'presente', '❤️': 'caridade', '💡': 'utilidade', '📚': 'livro', '🎓': 'educacao', '👕': 'roupa', '👶': 'crianca', '🎬': 'lazer', '☕': 'cafe', '📱': 'celular', '💧': 'agua', '⚡': 'energia', '🧾': 'conta', '💵': 'conta' };
function semAcentoIc(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
function chaveIcone(nome, emoji) {
  var n = ' ' + semAcentoIc(nome).replace(/[^a-z0-9]+/g, ' ') + ' ';
  for (var i = 0; i < ICS_PAL.length; i++) {
    var ps = ICS_PAL[i][1].split(' ');
    for (var j = 0; j < ps.length; j++) if (n.indexOf(' ' + ps[j]) >= 0) return ICS_PAL[i][0];
  }
  return (emoji && ICS_EMO[emoji]) || (emoji && ICS_EMO[String(emoji).replace(/️/g, '')]) || 'etiqueta';
}
var SVG_IC = ' viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"'; // atributos no próprio desenho: fica certo mesmo se o estilo demorar a chegar
function icoCat(nome, emoji, cls) { return '<svg class="' + (cls || 'ic-cat') + '"' + SVG_IC + '>' + ICS[chaveIcone(nome, emoji)] + '</svg>'; }
// Estilo do Registrar vem junto com o código (24/11/2026): assim código e visual nunca ficam de versões diferentes
function estiloRegistrar() {
  if ($('st-reg')) return;
  var st = document.createElement('style'); st.id = 'st-reg';
  st.textContent =
    '#add-cats.cat-grid-pro{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}' +
    '.ic-tile{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;aspect-ratio:1/1;min-width:0;padding:6px 3px;border-radius:14px;border:1.5px solid transparent;background:var(--tf,#f1f3f6);font:inherit;color:#334155;cursor:pointer;transition:background .15s,border-color .15s,transform .1s;-webkit-tap-highlight-color:transparent;-webkit-appearance:none;appearance:none}' +
    '.ic-tile:active{transform:scale(.95)}' +
    '.ic-tile span{font-size:10.5px;font-weight:600;line-height:1.15;text-align:center;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;letter-spacing:-.01em}' +
    '.ic-tile.longo span{font-size:9.5px;letter-spacing:-.02em}' +
    '.ic-tile .ic-cat{color:var(--tc,#334155)}' +
    '.ic-cat{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;flex-shrink:0}' +
    '.ic-tile.on{background:var(--tb);border-color:var(--tc);color:var(--tc);box-shadow:0 0 0 3px var(--tf)}' +
    '.ic-tile.on span{font-weight:700}' +
    // subcategorias: painel na cor da categoria, com pílulas de tamanho livre (bem diferentes das caixas das categorias)
    '.sub-chips{display:flex;flex-wrap:wrap;gap:8px;padding:12px;border-radius:16px;background:var(--sp)}' +
    '.sub-bt{display:inline-flex;align-items:center;gap:7px;max-width:100%;min-height:38px;padding:4px 14px 4px 5px;border-radius:999px;border:1.5px solid var(--sb);background:#fff;font:inherit;font-size:13.5px;font-weight:600;color:#1f2937;cursor:pointer;-webkit-appearance:none;appearance:none;-webkit-tap-highlight-color:transparent;box-shadow:0 1px 2px rgba(15,23,42,.06)}' +
    '.sub-bt i{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:50%;background:var(--sp);color:var(--tc);font-style:normal;font-size:12px;font-weight:800;flex-shrink:0}' +
    '.sub-bt b{font-weight:inherit;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.sub-bt:active{transform:scale(.97)}' +
    '.sub-bt.on{background:var(--tc);border-color:var(--tc);color:#fff;font-weight:700;box-shadow:0 3px 8px var(--sb)}' +
    '.sub-bt.on i{background:rgba(255,255,255,.25);color:#fff}' +
    '.sub-resumo{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:48px;padding:8px 12px;border-radius:14px;border:1.5px dashed var(--sb);background:var(--sp);font:inherit;cursor:pointer;-webkit-appearance:none;appearance:none;text-align:left}' +
    '.sub-resumo .sr-esc{display:inline-flex;align-items:center;gap:8px;padding:5px 14px 5px 5px;border-radius:999px;background:var(--tc);color:#fff;font-size:14px;font-weight:700;max-width:70%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}' +
    '.sub-resumo .sr-esc i{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:rgba(255,255,255,.25);font-style:normal;font-size:12px}' +
    '.sub-resumo .sr-vazio{font-size:14px;font-weight:600;color:#475569}' +
    '.sub-resumo .sr-acao{display:inline-flex;align-items:center;font-size:13px;font-weight:700;color:var(--tc);white-space:nowrap}';
  document.head.appendChild(st);
}
function renderAdd() {
  estiloRegistrar(); montarRegistrar2();
  var a = S.add, editParc = a.editId && a.cat === PARC;
  var tiles = (editParc ? [catParc()] : catsComuns());
  $('add-cats').innerHTML = tiles.length ? tiles.map(function (c) {
    var on = c.id === a.cat;
    // grade de ícones de traço (24/11/2026): neutra; a escolhida fica na cor da categoria
    return '<button type="button" class="ic-tile' + (on ? ' on' : '') + (nomeVis(c).length > 10 ? ' longo' : '') + '" data-addcat="' + c.id + '" style="--tc:' + c.cor + ';--tf:' + alfa(c.cor, '1f') + ';--tb:' + alfa(c.cor, '38') + '">' +
      '<b class="ic-circ" style="background:' + alfa(c.cor, '1c') + ';color:' + c.cor + '">' + icoCat(nomeVis(c) + ' ' + c.nome, c.emoji) + '</b><span>' + esc(nomeVis(c)) + '</span></button>';
  }).join('') : T('<div class="vazio">Nenhuma categoria. Crie em Ajustes.</div>');
  var cat = catPorId(a.cat);
  var hdr = $('add-header');
  if (cat) {
    hdr.style.background = '';
    $('add-hdr-icon').textContent = cat.emoji;
    $('add-hdr-sub').textContent = nomeVis(cat) + (cat.subs.length ? T(' · subcategoria e valor') : T(' · valor e data'));
    $('btn-salvar-pro').style.background = ''; $('btn-salvar-pro').style.boxShadow = '';
  } else {
    hdr.style.background = ''; $('add-hdr-icon').innerHTML = ICO('plus'); $('add-hdr-sub').textContent = T('Selecione a categoria');
    $('btn-salvar-pro').style.background = ''; $('btn-salvar-pro').style.boxShadow = '';
  }
  if (cat && cat.subs.length && cat.id !== PARC) {
    $('grupo-sub').style.display = '';
    $('sub-titulo').textContent = T('Subcategoria — ') + nomeVis(cat);
    $('sub-step').style.background = cat.cor;
    $('sel-sub').innerHTML = T('<option value="">— Selecione —</option>') + ordenarVis(cat.subs).map(function (s) {
      return '<option value="' + s.id + '"' + (s.id === a.sub ? ' selected' : '') + '>' + esc(nomeVis(s)) + '</option>';
    }).join('');
    // subcategorias como botões, já abertos (24/11/2026): um toque escolhe; tocar de novo desmarca
    $('sub-chips').innerHTML = ordenarVis(cat.subs).map(function (s) {
      var on = s.id === a.sub;
      var ini = (nomeVis(s).match(/[A-Za-zÀ-ÿ0-9]/) || ['•'])[0].toUpperCase();
      return '<button type="button" class="sub-bt' + (on ? ' on' : '') + '" data-addsub="' + s.id + '"><i aria-hidden="true">' + (on ? '✓' : esc(ini)) + '</i><b>' + esc(nomeVis(s)) + '</b></button>';
    }).join('');
    $('sub-chips').style.cssText = '--tc:' + cat.cor + ';--sp:' + alfa(cat.cor, '14') + ';--sb:' + alfa(cat.cor, '40');
    // Minimizada por padrão (24/11/2026): abre ao tocar na categoria; escolhida a subcategoria, fecha e mostra só a escolha
    var rs = $('sub-resumo');
    if (!rs) { rs = document.createElement('button'); rs.type = 'button'; rs.id = 'sub-resumo'; rs.className = 'sub-resumo'; $('sub-chips').parentNode.insertBefore(rs, $('sub-chips')); }
    var subSel = a.sub && cat.subs.filter(function (x) { return x.id === a.sub; })[0];
    rs.style.cssText = '--tc:' + cat.cor + ';--sp:' + alfa(cat.cor, '14') + ';--sb:' + alfa(cat.cor, '40');
    rs.innerHTML = (subSel ? '<span class="sr-esc"><i aria-hidden="true">✓</i>' + esc(nomeVis(subSel)) + '</span>' : '<span class="sr-vazio">' + T('Toque para escolher a subcategoria') + '</span>') +
      '<span class="sr-acao">' + (subSel ? T('Trocar') : '') + '<span class="dobra-chev" aria-hidden="true"></span></span>';
    rs.setAttribute('aria-expanded', a.subAberta ? 'true' : 'false');
    rs.style.display = a.subAberta ? 'none' : '';
    if (!a.subAberta && !subSel) $('grupo-sub').style.display = 'none'; // 03/12/2026: fechada e sem escolha, some (abre ao tocar na categoria)
    $('sub-chips').style.display = a.subAberta ? '' : 'none';
  } else $('grupo-sub').style.display = 'none';
  renderOrcAdd(cat);
}

function montarHome() {
  var ta = $('tela-add'), ti = $('tela-inicio');
  if (ta && ti && ta.nextElementSibling !== ti) ti.parentNode.insertBefore(ta, ti);
}
// Cabeçalho do modelo: logo, nome e frase, título grande, casinha com árvores e o morro claro embaixo
function cabecalhoRegistrar2() {
  var hdr = $('add-header'); if (!hdr || $('ah-top')) return;
  var velho = document.createElement('div'); velho.hidden = true;
  while (hdr.firstChild) velho.appendChild(hdr.firstChild);
  var titulo = velho.querySelector('#add-hdr-title');
  hdr.innerHTML = '<svg class="ah-arte" viewBox="0 0 200 120" aria-hidden="true">' +
      '<circle cx="168" cy="52" r="20" fill="#8fd18a"/><circle cx="182" cy="62" r="15" fill="#6fbf72"/><rect x="179" y="70" width="3" height="16" fill="#5b4636"/>' +
      '<circle cx="112" cy="62" r="13" fill="#a6dc95"/><rect x="111" y="70" width="3" height="14" fill="#5b4636"/>' +
      '<path d="M118 60l28-24 28 24" fill="#2f6e4f"/><path d="M114 61l32-28 32 28" fill="none" stroke="#2b5f45" stroke-width="5" stroke-linejoin="round"/>' +
      '<rect x="124" y="59" width="44" height="30" fill="#fbfaf5"/><rect x="136" y="68" width="11" height="21" rx="1" fill="#f2b51e"/><rect x="152" y="66" width="10" height="9" fill="#f6d36b" stroke="#e6e1d0"/>' +
    '</svg>' +
    '<svg class="ah-morro" viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 22 C70 4 150 6 220 20 S340 36 400 14 V40 H0Z" fill="#cfe6d7"/><path d="M0 30 C90 16 180 22 260 32 S360 34 400 26 V40 H0Z" fill="#f3f7f4"/></svg>' +
    '<div class="ah-top" id="ah-top"><button type="button" class="ah-back" data-ir="inicio" aria-label="' + T('Voltar') + '"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>' +
    '<img src="icon.svg?v=2" alt="" class="ah-logo"><div class="ah-marca"><b>MinhaCasa</b><small>' + T('Seu dinheiro mais simples, juntos.') + '</small></div></div>';
  hdr.appendChild(titulo); hdr.appendChild(velho);
}
// ═════ Registrar no modelo novo (03/12/2026) ═════
// Valor no topo, grade de categorias com ícone em círculo, resumo do orçamento da categoria escolhida
// e o resto em linhas (Cartão, Data, Parcelamento, Descrição). Os campos e ids são os mesmos de antes.
function montarRegistrar2() {
  if (!$('st-reg2')) {
    var st = document.createElement('style'); st.id = 'st-reg2';
    st.textContent =
      '#tela-add{background:#f3f7f4}' +
      '#tela-add .add-header{background:linear-gradient(160deg,#164a34,#1f6b4a 70%,#2f8a60)!important;padding-bottom:22px}' +
      '#tela-add .add-hdr-icon{display:none}#tela-add .add-hdr-title{font-size:24px;font-weight:800;letter-spacing:-.4px}#tela-add .add-hdr-sub{opacity:.8;font-size:12.5px}' +
      '#tela-add .add-body{padding:14px 14px 110px;margin-top:-12px}' +
      '#tela-add .add-tipo{background:#fff;border-radius:999px;padding:5px;box-shadow:0 2px 10px rgba(16,60,40,.08);margin-bottom:12px}' +
      '#tela-add .add-tipo button{border-radius:999px;padding:11px 6px;font-size:15px;color:#1f3b2d}' +
      '#tela-add .add-tipo button.on{background:#1f5c43;color:#fff;box-shadow:0 2px 8px rgba(31,92,67,.35)}' +
      '#tela-add .add-card{border-radius:18px;box-shadow:0 2px 12px rgba(16,60,40,.06);border:1px solid #e6efe9}' +
      '#tela-add .add-card-title{display:none}' +
      '#tela-add .add-card.rw .add-card-title{display:flex;align-items:center;gap:10px;margin:0;font-size:15px;font-weight:600;color:#1f2d26;text-transform:none;letter-spacing:0}' +
      '#tela-add .add-card.rw .add-card-title svg{width:21px;height:21px;color:#2b3a33;flex:none}' +
      '#tela-add .add-card.rw{display:grid;grid-template-columns:auto 1fr;align-items:center;column-gap:10px;padding:12px 16px;margin-bottom:9px}' +
      '#tela-add .add-card.rw > *:not(.add-card-title){grid-column:2;justify-self:end}' +
      '#tela-add .add-card.rw > .full, #tela-add .add-card.rw .ct-ops, #tela-add #parcela-preview, #tela-add #sel-parcelas, #tela-add #grupo-parc-ini, #tela-add #desc-sug{grid-column:1/-1!important;justify-self:stretch!important}' +
      '#tela-add #card-cartao .ct-corpo{display:contents}#tela-add #card-cartao .ct-linha{grid-column:2;justify-self:end;gap:6px}' +
      '#tela-add .ct-atual{font-weight:600;font-size:15px}#tela-add .ct-trocar{color:#1f6b4a;font-size:0;padding:6px}#tela-add .ct-trocar::after{content:"\\203A";font-size:24px;color:#475569;line-height:1}' +
      '#tela-add .btn-hoje{display:none}#tela-add .data-row-pro{justify-self:end}#tela-add .data-row-pro input[type=date]{border:0;background:none;padding:6px 0;font-size:15px;font-weight:600;color:#1f2d26;text-align:right;min-width:0;width:auto}' +
      '#tela-add .parc-toggle-btn{padding:8px 14px;border-radius:999px;font-size:14px;border:1.5px solid #dfe8e2}#tela-add .parc-toggle-btn.ativo{border-color:#1f6b4a;background:#e8f4ed;color:#1f5c43}' +
      '#tela-add #card-desc-rw .add-textarea{grid-column:2;justify-self:stretch;border:0;background:#f1f5f2;border-radius:10px;min-height:40px;height:40px;padding:9px 12px;font-size:15px;resize:none;overflow:hidden;white-space:nowrap}#tela-add #card-desc-rw .add-card-title span{display:none}#tela-add #card-desc-rw{grid-template-columns:auto 1fr}' +
      '#tela-add .valor-card{padding:14px 16px}#tela-add .valor-big-wrap{display:flex;align-items:center;gap:14px}' +
      '#tela-add .valor-big-pre{position:static;transform:none;font-size:24px;font-weight:800;color:#2f6b52;padding-right:14px;border-right:2px solid #e3ebe6}' +
      '#tela-add .valor-big-input{padding:4px 0!important;border:0!important;background:none!important;font-size:40px!important;font-weight:800!important;color:#13261d!important;letter-spacing:-1px;height:auto!important;flex:1;min-width:0}#tela-add .valor-big-input::placeholder{color:#a9b8b0}#tela-add .valor-big-input:focus{background:none}' +
      '#tela-add .cat-card-rw{padding:12px}#tela-add .cat-grid-pro{grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:8px!important}' +
      '#tela-add .ic-tile{background:#fff!important;border:1.5px solid #e6eee9!important;border-radius:16px!important;box-shadow:0 1px 4px rgba(16,60,40,.05);padding:10px 4px 9px!important;gap:6px!important;min-height:0!important}' +
      '#tela-add .ic-tile .ic-circ{width:42px;height:42px;border-radius:50%;display:flex;align-items:center;justify-content:center}#tela-add .ic-tile .ic-circ svg{width:23px;height:23px;color:inherit!important;stroke:currentColor}' +
      '#tela-add .ic-tile span{font-size:12px!important;font-weight:600!important;color:#1f2d26!important;white-space:normal!important;overflow:visible!important;text-overflow:clip!important;line-height:1.15!important;text-align:center;word-break:normal!important;overflow-wrap:normal!important;letter-spacing:-.2px}#tela-add .ic-tile.longo span{font-size:10.5px!important}#tela-add .add-hdr-sub{display:none}' +
      '#tela-add .ic-tile.on{background:#e6f3eb!important;border-color:#1f6b4a!important;box-shadow:0 0 0 1px #1f6b4a inset}' +
      '#add-orc{background:#fff;border:1px solid #e6efe9;border-radius:18px;box-shadow:0 2px 12px rgba(16,60,40,.06);padding:13px 16px;margin:12px 0 2px}body:not(.home-add) #add-orc{display:none!important}' +
      '#add-orc .ao-top{display:flex;justify-content:space-between;align-items:flex-end;gap:10px}#add-orc small{display:block;font-size:11.5px;color:#5b6b63;font-weight:600}' +
      '#add-orc b{font-size:19px;font-weight:800;color:#13261d;font-variant-numeric:tabular-nums}#add-orc .r{text-align:right}#add-orc .ok{color:#1f8a55}#add-orc .mau{color:#d23b2f}' +
      '#add-orc .ao-bar{height:8px;border-radius:5px;background:#e9efeb;overflow:hidden;margin:9px 0 10px}#add-orc .ao-bar span{display:block;height:100%;border-radius:5px}' +
      '#add-orc .ao-k{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;text-align:center}#add-orc .ao-k div{background:#f3f7f4;border-radius:10px;padding:7px 2px}' +
      '#add-orc .ao-k small{font-size:10.5px}#add-orc .ao-k b{font-size:13.5px}' +
      '#tela-add .add-header{display:block!important;position:relative;overflow:hidden;background:linear-gradient(165deg,#174d36 0%,#25704f 45%,#79b693 100%)!important;padding:calc(env(safe-area-inset-top) + 12px) 18px 34px!important;min-height:150px}' +
      '#tela-add .ah-arte{position:absolute;right:-6px;bottom:8px;width:170px;height:102px}#tela-add .ah-morro{position:absolute;left:0;right:0;bottom:-1px;width:100%;height:34px}' +
      '#tela-add .ah-top{position:relative;display:flex;align-items:center;gap:10px}#tela-add .ah-back{width:36px;height:36px;border-radius:12px;border:0;background:rgba(255,255,255,.18);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;flex:none}' +
      '#tela-add .ah-logo{width:40px;height:40px;border-radius:11px;flex:none;box-shadow:0 2px 6px rgba(0,0,0,.2)}#tela-add .ah-marca b{display:block;font-size:19px;font-weight:800;color:#fff;line-height:1.1}#tela-add .ah-marca small{display:block;font-size:11.5px;color:rgba(255,255,255,.82)}' +
      '#tela-add #add-hdr-title{position:relative;font-size:27px!important;font-weight:800;color:#fff;margin-top:12px;letter-spacing:-.5px;max-width:62%}' +
      '#tela-add.modo-home .ah-back{display:none}' +
      '#tela-add .add-tipo button{display:flex;align-items:center;justify-content:center;gap:8px}' +
      '#tela-add .ah-calc{flex:none;width:46px;height:46px;border-radius:13px;border:0;background:#e9f2ec;color:#2f6b52;display:flex;align-items:center;justify-content:center;cursor:pointer}' +
      '#tela-add .data-row-pro{position:relative;display:flex;align-items:center;gap:6px}#tela-add .dt-lbl{font-size:15px;font-weight:600;color:#1f2d26}#tela-add .data-row-pro::after{content:"";width:8px;height:8px;border-right:2px solid #1f2d26;border-bottom:2px solid #1f2d26;transform:rotate(45deg) translateY(-3px);margin:0 4px 0 6px}' +
      '#tela-add .data-row-pro input[type=date]{position:absolute!important;inset:0;width:100%!important;height:100%;opacity:0;cursor:pointer}' +
      '#tela-add #card-cartao{cursor:pointer}#tela-add .ct-trocar::after{content:""!important;display:inline-block;width:8px;height:8px;border-right:2px solid #1f2d26;border-bottom:2px solid #1f2d26;transform:rotate(45deg) translateY(-3px);margin-left:4px}' +
      'body.home-add #tela-add .add-sticky-footer{position:static!important;background:none!important;border:0!important;padding:2px 14px 0!important}body.home-add #tela-add .add-body{padding-bottom:6px!important}' +
      'body.home-add #tela-inicio{background:#f3f7f4}body.home-add #tela-inicio .topo{margin:18px 14px 0;border-radius:22px;padding-top:0!important;overflow:hidden}' +
      '#tela-add .btn-salvar-pro{background:#1f5c43!important;border-radius:999px!important;font-size:17px!important;box-shadow:0 6px 16px rgba(31,92,67,.3)!important}';
    document.head.appendChild(st);
  }
  cabecalhoRegistrar2();
  if ($('add-orc')) { rotuloDataAdd(); return; }
  var body = document.querySelector('#tela-add .add-body'); if (!body) return;
  var valorCard = $('inp-valor').closest('.add-card'), catCard = $('add-cats').closest('.add-card');
  valorCard.classList.add('valor-card'); catCard.classList.add('cat-card-rw');
  body.insertBefore(valorCard, $('card-orig'));
  var orc = document.createElement('div'); orc.id = 'add-orc'; orc.style.display = 'none';
  var rod = document.querySelector('#tela-add .add-sticky-footer'); rod.appendChild(orc); // resumo do orçamento logo abaixo do Salvar
  var ICR = {
    ct: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 10h18M7 15h3"/>',
    dt: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
    pc: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 10h18"/><path d="M14 15h4"/>',
    ds: '<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M8 9h8M8 13h8M8 17h5"/>'
  };
  var rotular = function (card, ic, txt) {
    if (!card) return; card.classList.add('rw');
    var t = card.querySelector('.add-card-title'); if (!t) return;
    var ids = [].slice.call(t.querySelectorAll('[id]')).map(function (e) { return '<span id="' + e.id + '" hidden></span>'; }).join('');
    t.innerHTML = ids + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICR[ic] + '</svg><span>' + T(txt) + '</span>';
  };
  rotular($('card-cartao'), 'ct', 'Cartão');
  var cData = $('inp-data').closest('.add-card'); rotular(cData, 'dt', 'Data');
  rotular($('card-parc'), 'pc', 'Parcelamento');
  var cDesc = $('inp-desc').closest('.add-card'); cDesc.id = 'card-desc-rw'; rotular(cDesc, 'ds', 'Nota');
  $('inp-desc').setAttribute('rows', '1'); $('inp-desc').placeholder = T('Nota (opcional)');
  // Nota antes do parcelamento, como no modelo (Cartão, Data, Nota)
  body.insertBefore(cDesc, $('card-parc'));
  body.insertBefore($('card-cartao'), cData); // 03/12/2026: ordem pedida: Cartão, Data, Nota
  // seletor com setas, como no modelo
  var tb = function (k, ic, txt) { var b = document.querySelector('#add-tipo [data-addtipo="' + k + '"]'); if (b) b.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ic + '</svg>' + T(txt); };
  tb('compra', '<path d="M4 17L10 11l4 4 6-7"/><path d="M15 8h5v5"/>', 'Gasto');
  tb('dev', '<path d="M18 6L7 17"/><path d="M7 9v8h8"/>', 'Devolução');
  // calculadora: leva o toque para o valor
  var vw = valorCard.querySelector('.valor-big-wrap');
  var calc = document.createElement('button'); calc.type = 'button'; calc.className = 'ah-calc'; calc.setAttribute('aria-label', T('Digitar o valor'));
  calc.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7h7"/><path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01M8.5 15h.01M12 15h.01M15.5 15h.01M8.5 18h.01M12 18h.01M15.5 18h.01"/></svg>';
  calc.onclick = function () { $('inp-valor').focus(); };
  vw.appendChild(calc);
  // Data: rótulo "Hoje, 3 dez" com o seletor do iPhone por cima
  var dr = cData.querySelector('.data-row-pro');
  var lb = document.createElement('span'); lb.id = 'dt-lbl'; lb.className = 'dt-lbl'; dr.insertBefore(lb, dr.firstChild);
  $('inp-data').addEventListener('change', rotuloDataAdd); $('inp-data').addEventListener('input', rotuloDataAdd);
  // Cartão: a linha inteira abre a lista
  $('card-cartao').addEventListener('click', function (e) {
    if (e.target.closest('.ct-ops') || e.target.closest('#ct-trocar')) return;
    var tr = $('ct-trocar'); if (tr) tr.click();
  });
  rotuloDataAdd();
}
function rotuloDataAdd() {
  var lb = $('dt-lbl'), v = $('inp-data') && $('inp-data').value; if (!lb) return;
  if (!v) { lb.textContent = T('Escolher'); return; }
  var hj = hoje(), d = diasEntre(v, hj);
  lb.textContent = (d === 0 ? T('Hoje') + ', ' : d === 1 ? T('Ontem') + ', ' : '') + diaMes(v) + (v.slice(0, 4) !== hj.slice(0, 4) ? ' ' + v.slice(0, 4) : '');
}
function renderOrcAdd(cat) {
  var box = $('add-orc'); if (!box) return;
  box.style.display = 'none'; return; // o resumo do orçamento mora no Início (modelo do Luiz)
  if (!cat || cat.id === PARC || S.add.tipo === 'dev') { box.style.display = 'none'; return; }
  var p = S.cfg.periodo, hj = hoje(); if (!p || !p.inicio) { box.style.display = 'none'; return; }
  var TT = totaisPeriodo(p), gasto = TT.tots[cat.id] || 0, orc = +cat.orc || 0;
  var N = diasEntre(p.inicio, p.fim) + 1, dia = hj < p.inicio ? 0 : Math.min(N, diasEntre(p.inicio, hj < p.fim ? hj : p.fim) + 1);
  var media = dia > 0 ? gasto / dia : 0, prev = media * N;
  try { // previsão pela frequência de cada lugar, quando há histórico
    var PF = projecaoFreq(p);
    if (PF && !PF.linear) prev = gasto + PF.lugares.filter(function (l) { return l.cat === cat.id; }).reduce(function (a, l) { return a + (l.esperV || 0); }, 0);
  } catch (e) {}
  var pct = orc > 0 ? gasto / orc * 100 : 0, cor = pct > 100 ? '#d23b2f' : pct >= 80 ? '#e08a00' : '#1f8a55';
  box.style.display = '';
  box.innerHTML = '<div class="ao-top"><div><small>' + esc(nomeVis(cat)) + ' · ' + T('gasto') + '</small><b>' + formatar(gasto) + '</b></div>' +
    (orc > 0 ? '<div class="r"><small>' + (gasto > orc ? T('Passou') : T('Disponível')) + '</small><b class="' + (gasto > orc ? 'mau' : 'ok') + '">' + formatar(Math.abs(orc - gasto)) + '</b></div>' : '<div class="r"><small>' + T('Sem orçamento') + '</small></div>') + '</div>' +
    (orc > 0 ? '<div class="ao-bar"><span style="width:' + Math.min(100, pct).toFixed(1) + '%;background:' + cor + '"></span></div>' : '<div style="height:10px"></div>') +
    '<div class="ao-k"><div><small>' + T('Dia') + '</small><b>' + dia + '/' + N + '</b></div>' +
    '<div><small>' + T('Usado') + '</small><b style="color:' + (orc > 0 ? cor : '#13261d') + '">' + (orc > 0 ? Math.round(pct) + '%' : '—') + '</b></div>' +
    '<div><small>' + T('Média/dia') + '</small><b>' + semCent(Math.round(media)) + '</b></div>' +
    '<div><small>' + T('Previsão') + '</small><b style="color:' + (orc > 0 && prev > orc ? '#d23b2f' : '#13261d') + '">' + semCent(Math.round(prev)) + '</b></div></div>';
}
function atualizarParcUI() {
  var a = S.add, on = a.nParc > 1;
  var btn = $('btn-parcela-toggle');
  btn.textContent = on ? T('📦 Parcelado em ') + a.nParc + 'x' : T('💳 À vista');
  btn.classList.toggle('ativo', on);
  $('sel-parcelas').style.display = on ? '' : 'none';
  $('grupo-parc-ini').style.display = on ? '' : 'none';
  if (on) {
    var opts = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 18, 24, 36, 48];
    $('sel-parcelas').innerHTML = opts.map(function (n) { return '<option value="' + n + '"' + (n === a.nParc ? ' selected' : '') + '>' + n + 'x</option>'; }).join('');
    var ini = '';
    for (var i = 1; i <= a.nParc; i++) ini += '<option value="' + i + '"' + (i === a.parcIni ? ' selected' : '') + '>' + i + 'ª parcela' + (i === 1 ? T(' (nova compra)') : '') + '</option>';
    $('sel-parcela-ini').innerHTML = ini;
  }
  atualizarPreviewParcela();
}
function atualizarPreviewParcela() {
  var a = S.add, v = lerValor($('inp-valor').value), pv = $('parcela-preview');
  if (a.nParc > 1 && v > 0) {
    var restantes = a.nParc - a.parcIni + 1;
    pv.textContent = a.nParc + 'x de ' + formatar(Math.round(v / a.nParc * 100) / 100) + ' · ' + restantes + T(' parcela(s) serão lançadas, uma por mês, na categoria Parcelados');
  } else pv.textContent = a.nParc > 1 ? T('Informe o valor TOTAL da compra') : '';
}
function salvarLancamento() {
  var a = S.add, valor = lerValor($('inp-valor').value), data = $('inp-data').value, desc = $('inp-desc').value.trim();
  if (desc) desc = lojaPadrao(desc, grafiasLojas(a.editId));
  var dev = a.tipo === 'dev';
  if (!$('inp-valor').value.trim()) { mostrarToast('⚠️', dev ? T('Informe o valor devolvido') : T('Informe o valor gasto')); return; }
  if (!(valor > 0)) { mostrarToast('⚠️', T('Valor inválido. Use, por exemplo, 12,50 ou 1.234,56 (até 10 milhões)')); return; }
  if (!data) { mostrarToast('⚠️', T('Selecione a data')); return; }
  if (!a.cat || !catPorId(a.cat)) { mostrarToast('⚠️', T('Escolha uma categoria')); return; }
  var cat = catPorId(a.cat);
  if (cat.subs.length && cat.id !== PARC && !a.sub) { mostrarToast('⚠️', T('Escolha a subcategoria')); return; }
  var o = dev ? compraPorId(a.orig) : null;
  if (o && valor > restaDevolver(o) + 0.005) { mostrarToast('⚠️', T('A devolução passa do valor da compra. Dá para devolver até ') + formatar(restaDevolver(o)) + '.', 4500); return; }
  var u = usoCredito();
  // campos de devolução / crédito na loja, em cima do registro
  var tipar = function (r) {
    delete r.t; delete r.o; delete r.lj; delete r.cl; delete r.clv;
    if (dev) { r.t = 'dev'; if (o) r.o = o.id; if (a.lj) r.lj = 1; }
    else if (u && u.usa > 0) { r.cl = u.c.id; r.clv = Math.round(u.usa * 100); }
    if (a.viaPag && !a.editId && !dev) r.ap = 1;
    if (usaCartoes()) { delete r.k; if (cartaoPorId(a.k)) r.k = a.k; }
    return r;
  };
  var ps = [];
  if (a.editId) {
    var r = Object.assign({}, S.raw[a.editId]);
    r.v = Math.round(valor * 100); r.dt = data; r.d = desc;
    if (!r.p) { r.c = a.cat; r.s = a.sub || null; tipar(r); }
    ps.push(gravarLanc(a.editId, r));
    mostrarToast('✅', dev ? T('Devolução atualizada') : T('Lançamento atualizado'));
  } else if (dev) {
    ps.push(gravarLanc(Date.now().toString(36) + rid(6), tipar({ v: Math.round(valor * 100), dt: data, c: a.cat, s: a.sub || null, d: desc, por: S.user.uid, ts: Date.now() })));
    mostrarToast('↩️', T('Devolução de {v} em {c}', { v: formatar(valor), c: nomeVis(cat) }) + (a.lj ? T(' (crédito na loja)') : ''), 3500);
  } else if (COM_PARCELADOS && a.nParc > 1) {
    var gid = Date.now().toString(36) + rid(4), parcV = Math.round(valor / a.nParc * 100);
    for (var i = a.parcIni - 1, off = 0; i < a.nParc; i++, off++) {
      ps.push(gravarLanc(gid + '-' + (i + 1), {
        v: parcV, dt: addMeses(data, off), c: PARC, s: null, d: desc || cat.nome, por: S.user.uid, ts: Date.now(),
        p: { n: i + 1, total: a.nParc, g: gid, vt: Math.round(valor * 100), origem: a.cat }
      }));
    }
    mostrarToast('📦', T('Parcelamento salvo: ') + a.nParc + 'x de ' + formatar(parcV / 100));
  } else {
    ps.push(gravarLanc(Date.now().toString(36) + rid(6), tipar({ v: Math.round(valor * 100), dt: data, c: a.cat, s: a.sub || null, d: desc, por: S.user.uid, ts: Date.now() })));
    mostrarToast('✅', T('Salvo: {v} em {c}', { v: formatar(valor), c: nomeVis(cat) }) + (u && u.usa > 0 ? ' (' + formatar(u.usa) + T(' do crédito da loja)') : ''));
  }
  // Apple Pay com cartão novo: guarda o nome que o Apple Pay usa, para reconhecer sozinho da próxima vez
  if (a.apAprender && cartoes().some(function (x) { return x.id === a.apAprender.id; })) {
    var apr = a.apAprender;
    S.cfg.cartoes = cartoes().map(function (x) { if (x.id !== apr.id) return x; var o = Object.assign({}, x); o.ap = (x.ap || []).filter(function (n) { return normNome(n) !== normNome(apr.nome); }).concat([apr.nome]).slice(-10); return o; });
    ps.push(salvarCfg());
  }
  Promise.all(ps).catch(function () { mostrarToast('⚠️', T('Erro ao salvar. Verifique a conexão.')); });
  var voltar = a.editId ? (S.voltarPara || 'inicio') : (a.voltarConf ? 'ajustes' : 'inicio');
  var reabrirConf = !!a.voltarConf;
  S.add.editId = null; S.add.voltarConf = false; S.add.tipo = 'compra'; S.add.orig = null; S.add.lj = false; S.add.cl = null; S.add.parc = false; S.add.viaPag = false; S.add.apAprender = null; S.add.apNovo = null; S.add.ctAberto = false;
  irPara(voltar);
  if (reabrirConf) setTimeout(recalcularConferencia, 250);
}

// Exclusão (com opção de apagar o plano inteiro de parcelas)
function excluir(id) {
  if (somenteLeitura()) { avisarSomenteLeitura(); return; }
  var l = lancamentos().filter(function (x) { return x.id === id; })[0];
  if (!l) return;
  if (l.parcela) {
    var g = l.parcela.grupoId;
    var irmas = lancamentos().filter(function (x) { return x.parcela && x.parcela.grupoId === g; });
    abrirSheet(T('<h3>🗑️ Excluir parcela</h3><p style="color:#6b7280;font-size:14px">"') + esc(descLanc(l)) + T('" faz parte de um parcelamento (') + irmas.length + T(' parcela(s) lançadas).</p>') +
      T('<button class="aj-btn aj-full" id="ex-uma">Excluir só esta parcela (') + l.parcela.n + '/' + l.parcela.total + ')</button>' +
      T('<button class="aj-btn perigo aj-full" id="ex-todas">Excluir o plano inteiro</button>') +
      T('<button class="aj-btn aj-full" data-fechar>Cancelar</button>'));
    $('ex-uma').onclick = function () { fecharSheet(); apagar([id]); };
    $('ex-todas').onclick = function () { fecharSheet(); apagar(irmas.map(function (x) { return x.id; })); };
    return;
  }
  if (!confirm(T('Excluir "') + descLanc(l) + '" (' + formatar(l.valor) + ')?')) return;
  apagar([id]);
}
function apagar(ids) {
  ids.forEach(function (id) { delete S.raw[id]; });
  renderLogo();
  Promise.all(ids.map(function (id) { return db.ref('casas/' + S.casa + '/dados/lanc/' + id).remove(); }))
    .then(function () { mostrarToast('🗑️', ids.length > 1 ? ids.length + T(' lançamentos excluídos') : T('Lançamento excluído')); },
      function () { mostrarToast('⚠️', T('Erro ao excluir')); });
  if (S.tela === 'add') { S.add.editId = null; irPara(S.voltarPara || 'inicio'); }
}

// ═════════════════════════ PERÍODOS (Histórico, Relatório, Cat., Projeção) ═════════════════════════
function setPer(qual, tipo) {
  S.per[qual] = tipo;
  qsa('[data-per="' + qual + '"] .rel-per-btn').forEach(function (b) { b.classList.toggle('ativo', b.dataset.tipo === tipo); });
  var cd = $(qual + '-custom-datas'); if (cd) cd.style.display = tipo === 'custom' ? 'block' : 'none';
  if (qual === 'hist') $('hist-nav-mes').style.display = tipo === 'mes' ? 'block' : 'none';
  renderTela();
}
function getPer(qual) {
  var t = S.per[qual];
  if (t === 'periodo') return { inicio: S.cfg.periodo.inicio, fim: S.cfg.periodo.fim };
  if (t === 'mes') { var m = qual === 'hist' ? S.mesHist : mesAtual(); return { inicio: m + '-01', fim: ultimoDiaMes(m) }; }
  var ini = $(qual + '-ini').value, fim = $(qual + '-fim').value;
  if (!ini || !fim) return null;
  return ini <= fim ? { inicio: ini, fim: fim } : { inicio: fim, fim: ini };
}

// ═════════════════════════ HISTÓRICO ═════════════════════════
// 03/12/2026: filtro por categoria (fichas no topo) e busca por texto, valendo para cartões, lista, WhatsApp e PDF
function filtroHist(l) {
  if (S.histCat && l.cat !== S.histCat) return false;
  var q = (S.histBusca || '').trim().toLowerCase(); if (!q) return true;
  var txt = [descLanc(l), NOME(l.cat), nomeSub(l.cat, l.sub) || '', l.desc || '', formatar(l.valor), String(l.valor)].join(' ').toLowerCase();
  return txt.indexOf(q) >= 0 || semAcentoIc(txt).indexOf(semAcentoIc(q)) >= 0;
}
function listaHistorico(per) {
  var fk = usaCartoes() ? S.histCartao : null;
  return lancamentosPeriodo(lancamentos(), per).filter(function (l) { return l.cat !== PARC && filtroHist(l) && (!fk || (fk === '_sem' ? !cartaoPorId(l.cartao) : l.cartao === fk)); })
    .sort(function (a, b) { return b.data.localeCompare(a.data) || b.ts - a.ts; });
}
function renderizarHistorico() {
  estiloHist2(); topoHist3();
  $('label-hist').textContent = nomeMes(S.mesHist);
  var per = getPer('hist'), el = $('corpo-historico');
  if (!per) { el.innerHTML = T('<div class="vazio">Selecione as datas do período</div>'); return; }
  resumoHist3(per);
  // Com cartões (24/11/2026): primeiro só os cartões na tela; tocar num deles (ou em Todos) abre os lançamentos
  if (usaCartoes() && S.histVista !== 'lista') { el.innerHTML = resumoCartoesHist(per); ligarFiltroHist(); return; }
  var lista = listaHistorico(per);
  var filtro = '';
  if (usaCartoes()) {
    filtro = '<button type="button" class="cc-voltar" id="cc-voltar"><span aria-hidden="true">‹</span> ' + T('Voltar aos cartões') + '</button>' + cartoesFiltroHist(per);
  }
  if (!lista.length) { el.innerHTML = filtro + T('<div class="vazio">📭 Sem lançamentos neste período</div>'); ligarFiltroHist(); return; }
  var porDia = {};
  lista.forEach(function (l) { (porDia[l.data] = porDia[l.data] || []).push(l); });
  // 03/12/2026 (modelo do Luiz): um cartão por dia, ícone da categoria, nome em negrito, loja embaixo, valor e seta; tocar abre para editar
  var hj = hoje(), calIc = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/></svg>';
  el.innerHTML = Object.keys(porDia).sort(function (a, b) { return b.localeCompare(a); }).map(function (data) {
    var tot = porDia[data].reduce(function (s, l) { return s + l.valor; }, 0), d = diasEntre(data, hj);
    var rot = (d === 0 ? T('Hoje') + ', ' : d === 1 ? T('Ontem') + ', ' : '') + diaMes(data) + (data.slice(0, 4) !== hj.slice(0, 4) ? ' ' + data.slice(0, 4) : '');
    return '<div class="h3-dia"><div class="h3-dcab">' + calIc + '<b>' + esc(rot) + '</b><span' + (tot < 0 ? ' class="pos"' : '') + '>' + (tot < 0 ? '+' + formatar(-tot) : formatar(tot)) + '</span></div>' +
      porDia[data].map(function (l) {
        var c = catPorId(l.cat) || { cor: '#94a3b8', nome: NOME(l.cat), emoji: '' }, sub = nomeSub(l.cat, l.sub), loja = l.desc || sub || '';
        var extra = usaCartoes() && !S.histCartao && cartaoPorId(l.cartao) ? nomeCartao(l.cartao, true) : '';
        return '<button type="button" class="h3-lin" data-editar="' + l.id + '"><span class="h3-ic" style="background:' + alfa(c.cor, '1f') + ';color:' + c.cor + '">' + icoCat(nomeVis(c), c.emoji, 'h3-ico') + '</span>' +
          '<span class="h3-meio"><b>' + esc(nomeVis(c)) + '</b><small>' + esc(loja) + (extra ? (loja ? ' · ' : '') + esc(extra) : '') + '</small></span>' +
          '<span class="h3-val' + (l.dev ? ' pos' : '') + '">' + (l.dev ? '+' + formatar(Math.abs(l.valor)) : formatar(l.valor)) + '</span><span class="h3-chev" aria-hidden="true">›</span></button>';
      }).join('') + '</div>';
  }).join('');
  if (filtro) { el.innerHTML = filtro + el.innerHTML; ligarFiltroHist(); }
}
// Filtro do Histórico em formato de cartão de crédito (24/11/2026): cor que a casa escolheu, chip, nome, banco e o total do período
// ═════ Histórico no modelo do Luiz (03/12/2026) ═════
function topoHist3() {
  var tela = $('tela-historico'); if (!tela) return;
  if (!$('st-h3')) {
    var st = document.createElement('style'); st.id = 'st-h3';
    st.textContent = '#tela-historico{background:#eef5f0}#tela-historico > .topo-add{display:none!important}' +
      '#h3{background:linear-gradient(170deg,#174d36 0%,#2a7653 70%,#eef5f0 70.1%);padding:calc(env(safe-area-inset-top) + 14px) 14px 4px}' +
      '#h3 .h3-top{display:flex;align-items:center;gap:11px}#h3 .h3-logo{width:44px;height:44px;border-radius:12px;box-shadow:0 2px 8px rgba(0,0,0,.25);flex:none}' +
      '#h3 .h3-marca{flex:1;min-width:0}#h3 .h3-marca b{display:block;font-size:20px;font-weight:800;color:#fff;line-height:1.1}#h3 .h3-marca small{display:block;font-size:11.5px;color:rgba(255,255,255,.82)}' +
      '#h3 .h3-t{display:flex;align-items:center;justify-content:space-between;margin:8px 0 12px}#h3 .h3-t h2{margin:0;font-size:28px;font-weight:800;color:#fff;letter-spacing:-.5px}' +
      '#h3 .h3-acts{display:flex;gap:8px}#h3 .h3-bt{position:relative;width:42px;height:42px;border-radius:50%;border:1.5px solid rgba(255,255,255,.55);background:rgba(255,255,255,.1);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer}#h3 .h3-bt.on{background:#fff;color:#1f5c43;border-color:#fff}#h3 .h3-bt svg{width:21px;height:21px}' +
      '#h3 .h3-bt .pt{position:absolute;top:6px;right:6px;width:8px;height:8px;border-radius:50%;background:#fbbf24}' +
      '#h3 .h3-busca{display:flex;align-items:center;gap:8px;background:#fff;border-radius:14px;padding:0 12px;margin:0 0 10px;box-shadow:0 2px 8px rgba(0,0,0,.1)}#h3 .h3-busca input{flex:1;border:0;outline:0;background:none;font:inherit;font-size:16px;padding:11px 0;min-width:0}#h3 .h3-busca button{border:0;background:none;color:#64748b;font-size:20px;cursor:pointer}' +
      '#h3 .h3-chips{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 12px;margin:0 -14px;padding-left:14px;padding-right:14px;scrollbar-width:none}#h3 .h3-chips::-webkit-scrollbar{display:none}' +
      '#h3 .h3-chip{flex:none;display:flex;align-items:center;gap:5px;border:1.5px solid #fff;background:#fff;color:#1f2d26;border-radius:999px;padding:6px 11px;font:inherit;font-size:13px;font-weight:600;cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,.08)}#h3 .h3-chip svg{width:15px;height:15px}' +
      '#h3 .h3-chw{position:relative;margin:0 -14px}#h3 .h3-chw .h3-chips{margin:0!important}' +
      '#h3 .h3-chw::before,#h3 .h3-chw::after{content:"";position:absolute;top:0;bottom:12px;width:34px;pointer-events:none;z-index:1;transition:opacity .2s}#h3 .h3-chw::before{left:0;background:linear-gradient(90deg,#2a7653,rgba(42,118,83,0));opacity:0}#h3 .h3-chw.ini::before{opacity:1}' +
      '#h3 .h3-chw::after{right:0;width:60px;background:linear-gradient(270deg,#2a7653 40%,rgba(42,118,83,0))}#h3 .h3-chw.fim::after{opacity:0}' +
      '#h3 .h3-mais{position:absolute;right:8px;top:calc(50% - 6px);transform:translateY(-50%);z-index:2;width:28px;height:28px;border-radius:50%;border:0;background:#fff;color:#1f5c43;font-size:20px;font-weight:800;line-height:1;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,.18);cursor:pointer;transition:opacity .2s}#h3 .h3-chw.fim .h3-mais{opacity:0;pointer-events:none}' +
      '#h3 .h3-chip.on{background:#1f5c43;color:#fff;border-color:#9fd4b8}' +
      '#h3 .h3-res{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;background:#fff;border-radius:18px;padding:8px;box-shadow:0 4px 14px rgba(16,60,40,.12)}' +
      '#h3 .h3-r{display:flex;align-items:center;gap:7px;border-radius:13px;padding:9px 7px;min-width:0}#h3 .h3-r i{width:30px;height:30px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;font-style:normal}#h3 .h3-r i svg{width:17px;height:17px}' +
      '#h3 .h3-r small{display:block;font-size:11px;color:#3d5247}#h3 .h3-r b{display:block;font-size:13.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}' +
      '#h3 .r1{background:#fdecec}#h3 .r1 i{background:#fbd5d2;color:#c0392b}#h3 .r1 b{color:#9b2c2c}#h3 .r2{background:#e7f4ec}#h3 .r2 i{background:#cdebd8;color:#1f7a4d}#h3 .r2 b{color:#1f7a4d}#h3 .r3{background:#e8f0fb}#h3 .r3 i{background:#d3e2f7;color:#2563eb}#h3 .r3 b{color:#13261d}' +
      '#tela-historico .conteudo > .card:first-child{display:none}#tela-historico.h3-filtro .conteudo > .card:first-child{display:block}' +
      '.h3-dia{background:#fff;border:1px solid #e1ede5;border-radius:20px;overflow:hidden;margin-bottom:12px;box-shadow:0 2px 10px rgba(16,60,40,.05)}' +
      '.h3-dcab{display:flex;align-items:center;gap:8px;background:#e4f1e8;padding:11px 16px;color:#1f2d26}.h3-dcab b{flex:1;font-size:16px;font-weight:800}.h3-dcab span{font-size:16px;font-weight:800;font-variant-numeric:tabular-nums}.h3-dcab span.pos{color:#1f8a55}' +
      '.h3-lin{display:flex;align-items:center;gap:12px;width:100%;padding:10px 14px;border:0;border-bottom:1px solid #eef3ef;background:#fff;font:inherit;color:inherit;text-align:left;cursor:pointer}.h3-lin:last-child{border-bottom:0}' +
      '.h3-ic{width:40px;height:40px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center}.h3-ico{width:21px;height:21px}' +
      '.h3-meio{flex:1;min-width:0}.h3-meio b{display:block;font-size:15.5px;font-weight:800;color:#13261d}.h3-meio small{display:block;font-size:13px;color:#4b5a53;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '.h3-val{font-size:15.5px;font-weight:700;color:#13261d;white-space:nowrap;font-variant-numeric:tabular-nums}.h3-val.pos{color:#1f8a55}.h3-chev{color:#64748b;font-size:22px;line-height:1;margin-left:2px}' +
      '#tela-historico .cc-voltar{margin-bottom:10px}';
    document.head.appendChild(st);
  }
  var box = $('h3');
  if (!box) {
    box = document.createElement('div'); box.id = 'h3'; tela.insertBefore(box, tela.querySelector('.conteudo'));
    box.onclick = function (e) {
      var b = e.target.closest && e.target.closest('[data-h3]'); if (!b) return;
      var k = b.dataset.h3;
      if (k === 'busca') { S.histBuscaOn = !S.histBuscaOn; if (!S.histBuscaOn) S.histBusca = ''; renderizarHistorico(); if (S.histBuscaOn && $('h3-q')) $('h3-q').focus(); }
      else if (k === 'limpa') { S.histBusca = ''; renderizarHistorico(); }
      else if (k === 'filtro') { S.histFiltroOn = !S.histFiltroOn; tela.classList.toggle('h3-filtro', !!S.histFiltroOn); renderizarHistorico(); }
      else if (k === 'share') abrirMenuCompartilharHist();
      else if (k === 'cat') { S.histCat = b.dataset.cat || ''; renderizarHistorico(); }
    };
  }
  var SV = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var perMudou = S.per && S.per.hist && S.per.hist !== 'periodo';
  var chips = '<button type="button" class="h3-chip' + (!S.histCat ? ' on' : '') + '" data-h3="cat" data-cat="">' + T('Todas') + '</button>' +
    catsComuns().map(function (c) { return '<button type="button" class="h3-chip' + (S.histCat === c.id ? ' on' : '') + '" data-h3="cat" data-cat="' + c.id + '"' + (S.histCat === c.id ? '' : ' style="color:' + c.cor + '"') + '>' + icoCat(nomeVis(c), c.emoji, '') + '<span style="color:' + (S.histCat === c.id ? '#fff' : '#1f2d26') + '">' + esc(nomeVis(c)) + '</span></button>'; }).join('');
  var q = $('h3-q'), foco = q && document.activeElement === q;
  box.innerHTML = '<div class="h3-top"><img src="icon.svg?v=2" alt="" class="h3-logo"><div class="h3-marca"><b>' + esc(S.cfg.nome || 'MinhaCasa') + '</b><small>' + T('Seu dinheiro mais simples, juntos.') + '</small></div></div>' +
    '<div class="h3-t"><h2>' + T('Histórico') + '</h2><div class="h3-acts">' +
      '<button type="button" class="h3-bt' + (S.histBuscaOn ? ' on' : '') + '" data-h3="busca" aria-label="' + T('Buscar') + '">' + SV('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>') + '</button>' +
      '<button type="button" class="h3-bt' + (S.histFiltroOn ? ' on' : '') + '" data-h3="filtro" aria-label="' + T('Período') + '">' + SV('<path d="M4 5h16l-6 7.5V19l-4-2v-4.5z"/>') + (perMudou ? '<span class="pt"></span>' : '') + '</button>' +
      '<button type="button" class="h3-bt" data-h3="share" aria-label="' + T('Compartilhar') + '">' + SV('<path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>') + '</button></div></div>' +
    (S.histBuscaOn ? '<div class="h3-busca">' + SV('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>').replace('<svg ', '<svg width="18" height="18" ') + '<input id="h3-q" type="search" placeholder="' + T('Loja, categoria ou valor') + '" value="' + esc(S.histBusca || '') + '" autocomplete="off">' + (S.histBusca ? '<button type="button" data-h3="limpa" aria-label="' + T('Limpar') + '">×</button>' : '') + '</div>' : '') +
    // 03/12/2026: fichas menores, com esmaecido e seta indicando que há mais para o lado
    '<div class="h3-chw"><div class="h3-chips" id="h3-chips">' + chips + '</div><button type="button" class="h3-mais" aria-label="' + T('Mais categorias') + '">›</button></div><div class="h3-res" id="h3-res"></div>';
  tela.classList.toggle('h3-filtro', !!S.histFiltroOn);
  var qi = $('h3-q');
  if (qi) {
    qi.oninput = function () { S.histBusca = qi.value; clearTimeout(S._h3t); S._h3t = setTimeout(function () { var pos = qi.value.length; renderizarHistorico(); var n = $('h3-q'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (x) {} } }, 250); };
    if (foco) { qi.focus(); try { qi.setSelectionRange(qi.value.length, qi.value.length); } catch (x) {} }
  }
  var cw = box.querySelector('.h3-chw'), cl = $('h3-chips');
  if (cw && cl) {
    var marca = function () { var fim = cl.scrollLeft + cl.clientWidth >= cl.scrollWidth - 4; cw.classList.toggle('fim', fim); cw.classList.toggle('ini', cl.scrollLeft > 4); };
    cl.addEventListener('scroll', marca, { passive: true });
    cw.querySelector('.h3-mais').onclick = function () { cl.scrollBy({ left: cl.clientWidth * 0.7, behavior: 'smooth' }); };
    setTimeout(marca, 0);
  }
  var ch = box.querySelector('.h3-chip.on'); if (ch && ch.scrollIntoView && S.histCat) try { ch.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (x) {}
}
function resumoHist3(per) {
  var el = $('h3-res'); if (!el) return;
  var lista = listaHistorico(per), g = 0, d = 0;
  lista.forEach(function (l) { if (l.valor >= 0) g += l.valor; else d += -l.valor; });
  var SV = function (p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
  el.innerHTML = '<div class="h3-r r1"><i>' + SV('<path d="M7 7l10 10"/><path d="M17 9v8H9"/>') + '</i><div><small>' + T('Gastos') + '</small><b>' + semCent(Math.round(g)) + '</b></div></div>' +
    '<div class="h3-r r2"><i>' + SV('<path d="M17 17L7 7"/><path d="M7 15V7h8"/>') + '</i><div><small>' + T('Devoluções') + '</small><b>' + (d > 0 ? '+' : '') + semCent(Math.round(d)) + '</b></div></div>' +
    '<div class="h3-r r3"><i>' + SV('<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M16 12.5h2"/><path d="M3 9.5h18"/>') + '</i><div><small>' + T('Líquido') + '</small><b>' + semCent(Math.round(g - d)) + '</b></div></div>';
}
function cartoesFiltroHist(per, grade) {
  var todos = lancamentosPeriodo(lancamentos(), per).filter(function (l) { return l.cat !== PARC; }), tot = { '': 0, _sem: 0 }, qt = { '': 0 };
  todos.forEach(function (l) { var k = cartaoPorId(l.cartao) ? l.cartao : '_sem'; tot[k] = (tot[k] || 0) + l.valor; tot[''] += l.valor; if (l.valor > 0) { qt[k] = (qt[k] || 0) + 1; qt['']++; } });
  var op = [{ id: '', nome: T('Todos'), cor: '#1f2937', tipo: 'todos' }]
    .concat(opcoesCartao().map(function (c) { return { id: c.id, nome: c.nome, banco: c.banco, cor: c.cor || '#334155', tipo: c.din ? 'din' : 'ct' }; }))
    .concat(tot._sem ? [{ id: '_sem', nome: T('Sem cartão'), cor: '', tipo: 'sem' }] : []);
  // 03/12/2026: na fila de cima da lista, só os cartões com valor no período (o escolhido e "Todos" sempre aparecem)
  if (!grade) op = op.filter(function (o) { return o.tipo === 'todos' || o.id === (S.histCartao || '') || Math.abs(tot[o.id] || 0) >= 0.005; });
  return (grade ? '<div class="cc-dica">' + T('Toque num cartão para ver os lançamentos') + '</div>' : '') + '<div class="' + (grade ? 'cc-grade' : 'cc-fila') + '">' + op.map(function (o) {
    var on = !grade && (S.histCartao || '') === o.id, claro = o.cor && corClara(o.cor);
    var topo = o.tipo === 'ct' ? '<span class="cc-banco">' + esc(o.banco || '') + '</span><svg class="cc-nfc" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 7.5a6 6 0 0 1 0 9M12 5a10 10 0 0 1 0 14M5 10a2.5 2.5 0 0 1 0 4"/></svg>' :
      o.tipo === 'din' ? '<span class="cc-banco">' + T('Dinheiro') + '</span><span class="cc-emo">💵</span>' :
      o.tipo === 'todos' ? '<span class="cc-banco">' + T('Todos os cartões') + '</span>' : '<span class="cc-banco">' + T('Sem cartão') + '</span>';
    var meio = o.tipo === 'ct' ? '<span class="cc-chip"></span>' : o.tipo === 'todos' ? '<span class="cc-pilha"><i></i><i></i><i></i></span>' : '<span class="cc-chip" style="visibility:hidden"></span>';
    return '<button type="button" class="cc cc-' + o.tipo + (on ? ' on' : '') + (claro ? ' claro' : '') + '" data-histct="' + o.id + '" aria-pressed="' + on + '"' + (o.cor ? ' style="background:' + o.cor + '"' : '') + '>' +
      '<span class="cc-topo">' + topo + '</span>' + meio +
      '<span class="cc-nome">' + esc(o.tipo === 'ct' || o.tipo === 'din' ? o.nome : '') + '</span>' +
      '<span class="cc-val">' + semCent(tot[o.id] || 0) + (grade ? '<small>' + (qt[o.id] === 1 ? T('1 compra') : T('{n} compras', { n: qt[o.id] || 0 })) + '</small>' : '') + '</span></button>';
  }).join('') + '</div>';
}
// Histórico em lista compacta (01/12/2026): resumo do período com a barra dividida por cartão, uma linha por cartão
// usado (mini cartão, valor, % do total) e os sem uso agrupados no fim. WhatsApp e PDF viraram um ícone de compartilhar no topo.
function estiloHist2() {
  var wa = $('hist-wa'); if (wa && wa.parentNode && wa.parentNode.style.display !== 'none') wa.parentNode.style.display = 'none';
  var topo = document.querySelector('#tela-historico .topo-add');
  if (topo && !$('hist-share')) {
    var b = document.createElement('button'); b.type = 'button'; b.id = 'hist-share'; b.className = 'hs-btn'; b.setAttribute('aria-label', T('Compartilhar'));
    b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';
    b.onclick = abrirMenuCompartilharHist; topo.appendChild(b);
  }
  if ($('st-hist2')) return;
  var st = document.createElement('style'); st.id = 'st-hist2';
  st.textContent = '.hs-btn{flex:none;width:38px;height:38px;border-radius:50%;border:0;background:rgba(255,255,255,.16);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer}' +
    '.hr-res{display:block;width:100%;text-align:left;font:inherit;color:inherit;background:#fff;border:1px solid #eef1f5;border-radius:16px;padding:14px 16px;margin:0 0 12px;cursor:pointer}' +
    '.hr-l1{display:flex;justify-content:space-between;align-items:center;font-size:13px;color:#64748b}.hr-ver{color:#1f6b4a;font-weight:700;font-size:13px}' +
    '.hr-tot{font-size:26px;font-weight:800;color:#0f172a;margin:2px 0 12px;letter-spacing:-.3px}' +
    '.hr-barra{display:flex;height:10px;border-radius:6px;overflow:hidden;gap:2px;background:#eef1f5}.hr-barra span{display:block;height:100%}' +
    '.hr-leg{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:9px;font-size:12px;color:#64748b}.hr-leg i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:5px;vertical-align:0}' +
    '.hr-dica{font-size:12.5px;color:#64748b;margin:2px 4px 8px}' +
    '.hr-lista{background:#fff;border:1px solid #eef1f5;border-radius:16px;padding:2px 14px}' +
    '.hr-lin{display:flex;align-items:center;gap:12px;width:100%;padding:12px 0;border:0;border-bottom:1px solid #f1f4f8;background:none;font:inherit;color:inherit;text-align:left;cursor:pointer}.hr-lin:last-child{border-bottom:0}' +
    '.hr-mini{position:relative;width:46px;height:30px;border-radius:6px;flex:none;display:flex;align-items:center;justify-content:center;color:#fff;font-size:15px}.hr-mini .ch{position:absolute;left:6px;top:9px;width:9px;height:7px;border-radius:2px;background:linear-gradient(135deg,#f6dc8a,#d4a93f)}' +
    '.hr-meio{flex:1;min-width:0}.hr-nome,.hr-sub,.hr-val,.hr-pct{display:block}.hr-nome{font-size:15px;font-weight:700;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hr-sub{font-size:12px;color:#64748b}' +
    '.hr-dir{text-align:right}.hr-val{font-size:15px;font-weight:700;color:#0f172a;white-space:nowrap}.hr-pct{font-size:12px;color:#64748b}.hr-chev{color:#94a3b8;font-size:20px;line-height:1}' +
    '.hr-sem{display:flex;align-items:center;gap:8px;width:100%;margin:10px 0 0;padding:8px 4px;border:0;background:none;font:inherit;font-size:13px;color:#64748b;text-align:left;cursor:pointer}.hr-sem b{font-weight:600}' +
    '.hr-sem .sv{display:inline-block;transition:transform .2s}.hr-sem.on .sv{transform:rotate(90deg)}' +
    '.hs-ov{position:fixed;inset:0;z-index:9000;background:rgba(15,23,42,.35);display:flex;align-items:flex-end;justify-content:center}' +
    '.hs-folha{width:100%;max-width:520px;background:#fff;border-radius:18px 18px 0 0;padding:14px 16px calc(env(safe-area-inset-bottom) + 14px)}' +
    '.hs-tit{font-size:13px;color:#64748b;margin:0 4px 10px}.hs-op{display:flex;align-items:center;gap:12px;width:100%;padding:13px 12px;border:0;border-radius:12px;background:#f5f7fa;font:inherit;font-size:15px;font-weight:600;color:#0f172a;margin-bottom:8px;cursor:pointer;text-align:left}' +
    '.hs-op .ico{width:34px;height:34px;border-radius:10px;display:flex;align-items:center;justify-content:center;color:#fff}.hs-cancel{width:100%;padding:12px;border:0;background:none;font:inherit;font-weight:700;color:#64748b;cursor:pointer}';
  document.head.appendChild(st);
}
function abrirMenuCompartilharHist() {
  var ct = S.histVista === 'lista' && S.histCartao ? cartaoPorId(S.histCartao) : null;
  var ov = document.createElement('div'); ov.className = 'hs-ov';
  ov.innerHTML = '<div class="hs-folha" role="dialog"><div class="hs-tit">' + (ct ? T('Compartilhar os lançamentos de {c}', { c: esc(ct.nome) }) : S.histCartao === '_sem' && S.histVista === 'lista' ? T('Compartilhar os lançamentos sem cartão') : T('Compartilhar todos os lançamentos do período')) + '</div>' +
    '<button type="button" class="hs-op" data-hs="wa"><span class="ico" style="background:#16a34a">💬</span>WhatsApp</button>' +
    '<button type="button" class="hs-op" data-hs="pdf"><span class="ico" style="background:#1f6b4a">📄</span>PDF</button>' +
    '<button type="button" class="hs-cancel">' + T('Cancelar') + '</button></div>';
  var fechar = function () { if (ov.parentNode) ov.parentNode.removeChild(ov); };
  ov.onclick = function (e) {
    var op = e.target.closest && e.target.closest('[data-hs]');
    if (op) { fechar(); if (op.dataset.hs === 'wa') compartilharHistorico(); else exportarPDFHistorico(); return; }
    if (e.target === ov || (e.target.closest && e.target.closest('.hs-cancel'))) fechar();
  };
  document.body.appendChild(ov);
}
function resumoCartoesHist(per) {
  var todos = lancamentosPeriodo(lancamentos(), per).filter(function (l) { return l.cat !== PARC && filtroHist(l); }), tot = { '': 0, _sem: 0 }, qt = { '': 0 };
  todos.forEach(function (l) { var k = cartaoPorId(l.cartao) ? l.cartao : '_sem'; tot[k] = (tot[k] || 0) + l.valor; tot[''] += l.valor; if (l.valor > 0) { qt[k] = (qt[k] || 0) + 1; qt['']++; } });
  var ops = opcoesCartao().map(function (c) { return { id: c.id, nome: c.nome, banco: c.banco, cor: c.cor || '#334155', din: !!c.din }; });
  if (tot._sem || qt._sem) ops.push({ id: '_sem', nome: T('Sem cartão'), cor: '#94a3b8', sem: true });
  var usados = ops.filter(function (o) { return Math.abs(tot[o.id] || 0) >= 0.005 || qt[o.id]; }).sort(function (a, b) { return (tot[b.id] || 0) - (tot[a.id] || 0); });
  var semUso = ops.filter(function (o) { return usados.indexOf(o) < 0; }), T0 = tot[''];
  var pos = usados.filter(function (o) { return (tot[o.id] || 0) > 0; }), somaPos = pos.reduce(function (a, o) { return a + tot[o.id]; }, 0);
  var pct = function (v) { return somaPos > 0 ? Math.round(v / somaPos * 100) : 0; };
  var barra = pos.map(function (o) { return '<span style="flex:' + tot[o.id].toFixed(2) + ';background:' + esc(o.cor) + '"></span>'; }).join('');
  var leg = pos.slice(0, 4).map(function (o) { return '<span><i style="background:' + esc(o.cor) + '"></i>' + esc(o.nome) + ' ' + pct(tot[o.id]) + '%</span>'; }).join('') +
    (pos.length > 4 ? '<span><i style="background:#cbd5e1"></i>' + T('Outros') + ' ' + pct(pos.slice(4).reduce(function (a, o) { return a + tot[o.id]; }, 0)) + '%</span>' : '');
  var linha = function (o) {
    var mini = o.din ? '<span class="hr-mini" style="background:' + esc(o.cor) + '">💵</span>' : o.sem ? '<span class="hr-mini" style="background:' + esc(o.cor) + '">?</span>' : '<span class="hr-mini" style="background:' + esc(o.cor) + '"><span class="ch"></span></span>';
    var n = qt[o.id] || 0;
    return '<button type="button" class="hr-lin" data-histct="' + esc(o.id) + '">' + mini +
      '<span class="hr-meio"><span class="hr-nome">' + esc(o.nome) + '</span><span class="hr-sub">' + (n === 1 ? T('1 compra') : T('{n} compras', { n: n })) + (o.banco && !o.din ? ' · ' + esc(o.banco) : '') + '</span></span>' +
      '<span class="hr-dir"><span class="hr-val">' + formatar(tot[o.id] || 0) + '</span><span class="hr-pct">' + ((tot[o.id] || 0) > 0 ? T('{p}% do total', { p: pct(tot[o.id]) }) : '') + '</span></span><span class="hr-chev" aria-hidden="true">›</span></button>';
  };
  return '<button type="button" class="hr-res" data-histct=""><span class="hr-l1"><span>' + T('Gasto no período') + ' · ' + (qt[''] === 1 ? T('1 compra') : T('{n} compras', { n: qt[''] })) + '</span><span class="hr-ver">' + T('Ver todos ›') + '</span></span>' +
      '<span class="hr-tot" style="display:block">' + formatar(T0) + '</span>' + (barra ? '<span class="hr-barra">' + barra + '</span><span class="hr-leg">' + leg + '</span>' : '') + '</button>' +
    (usados.length ? '<div class="hr-dica">' + T('Toque num cartão para ver os lançamentos') + '</div><div class="hr-lista">' + usados.map(linha).join('') + '</div>' : '<div class="vazio">' + T('📭 Sem lançamentos neste período') + '</div>') +
    (semUso.length ? '<button type="button" class="hr-sem' + (S.histSemAberto ? ' on' : '') + '" id="hr-sem"><span class="sv" aria-hidden="true">›</span><span>' + T('Sem uso neste período:') + ' <b>' + semUso.map(function (o) { return esc(o.nome); }).join(', ') + '</b></span></button>' +
      (S.histSemAberto ? '<div class="hr-lista">' + semUso.map(linha).join('') + '</div>' : '') : '');
}
function corClara(hex) { var m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return false; var n = parseInt(m[1], 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return (0.299 * r + 0.587 * g + 0.114 * b) > 170; }
function ligarFiltroHist() {
  var on = document.querySelector('.cc.on'), fila = on && on.parentNode; if (fila) fila.scrollLeft = Math.max(0, on.offsetLeft - fila.offsetLeft - (fila.clientWidth - on.offsetWidth) / 2); // cartão escolhido sempre à vista
  qsa('[data-histct]').forEach(function (b) { b.onclick = function () {
    var daGrade = S.histVista !== 'lista'; S.histCartao = b.dataset.histct || null; S.histVista = 'lista'; renderizarHistorico();
    if (daGrade) try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
  }; });
  var hs = $('hr-sem'); if (hs) hs.onclick = function () { S.histSemAberto = !S.histSemAberto; renderizarHistorico(); };
  var v = $('cc-voltar'); if (v) v.onclick = function () { S.histVista = 'cartoes'; S.histCartao = null; renderizarHistorico(); };
}
function compartilharTexto(msg) {
  if (navigator.share) navigator.share({ text: msg }).catch(function () {});
  else window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank');
}
function compartilharHistorico() {
  var per = getPer('hist'), lista = per ? listaHistorico(per) : [];
  if (!lista.length) { mostrarToast('⚠️', T('Sem lançamentos neste período')); return; }
  var total = lista.reduce(function (s, l) { return s + l.valor; }, 0), porDia = {};
  var msg = T('📋 *HISTÓRICO — ') + formatarData(per.inicio) + ' → ' + formatarData(per.fim) + '*\n━━━━━━━━━━━━━━━━\n';
  lista.forEach(function (l) { (porDia[l.data] = porDia[l.data] || []).push(l); });
  Object.keys(porDia).sort(function (a, b) { return b.localeCompare(a); }).forEach(function (d) {
    msg += '\n📅 *' + formatarData(d) + '* — ' + formatar(porDia[d].reduce(function (s, l) { return s + l.valor; }, 0)) + '\n';
    porDia[d].forEach(function (l) { var sb = nomeSub(l.cat, l.sub); msg += '  • ' + (l.dev ? T('↩ Devolução · ') : '') + NOME(l.cat) + (sb ? ' (' + sb + ')' : '') + ': ' + formatar(l.valor) + (l.desc ? ' — ' + l.desc : '') + '\n'; });
  });
  msg += '\n━━━━━━━━━━━━━━━━\n💰 *Total: ' + formatar(total) + T('*\n\n_Enviado via MinhaCasa™_');
  compartilharTexto(msg);
}
function abrirImpressao(titulo, corpo) {
  abrirFolha(titulo, '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(titulo) + '</title><style>' +
    'body{margin:0;padding:24px;font-family:-apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;color:#111827}h1{font-size:20px;margin:0 0 4px}.sub{color:#6b7280;font-size:13px;margin-bottom:16px}' +
    'table{width:100%;border-collapse:collapse}td{padding:7px 10px;border-bottom:1px solid #f3f4f6;font-size:13px}.dia td{background:#f8fafc;font-weight:800;color:#475569;font-size:12px;text-transform:uppercase}' +
    '.v{text-align:right;font-weight:700;white-space:nowrap}.tot{margin-top:14px;font-size:16px;font-weight:800;text-align:right}.pill{display:inline-block;margin:0 8px 8px 0;padding:5px 12px;border-radius:20px;font-size:12.5px;font-weight:700;border:1.5px solid}' +
    '@media print{.np{display:none}}</style></head><body>' + corpo +
    '</body></html>');
}
function exportarPDFHistorico() {
  var per = getPer('hist'), lista = per ? listaHistorico(per) : [];
  if (!lista.length) { mostrarToast('⚠️', T('Sem lançamentos neste período')); return; }
  var porDia = {}, totCat = {}, total = 0;
  lista.forEach(function (l) { (porDia[l.data] = porDia[l.data] || []).push(l); totCat[l.cat] = (totCat[l.cat] || 0) + l.valor; total += l.valor; });
  var pills = Object.keys(totCat).map(function (c) { return '<span class="pill" style="color:' + COR(c) + ';border-color:' + COR(c) + ';background:' + alfa(COR(c), '12') + '">' + esc(EMO(c) + ' ' + NOME(c)) + ': ' + formatar(totCat[c]) + '</span>'; }).join('');
  var linhas = Object.keys(porDia).sort(function (a, b) { return b.localeCompare(a); }).map(function (d) {
    return '<tr class="dia"><td colspan="2">' + formatarData(d) + '</td><td class="v">' + formatar(porDia[d].reduce(function (s, l) { return s + l.valor; }, 0)) + '</td></tr>' +
      porDia[d].map(function (l) { return '<tr><td>' + (l.dev ? '↩ ' : '') + esc(descLanc(l)) + (l.dev ? T(' <small style="color:#16a34a">(devolução') + (l.lj ? T(', crédito na loja') : '') + ')</small>' : '') + '</td><td style="color:#6b7280">' + esc(NOME(l.cat) + (nomeSub(l.cat, l.sub) ? ' · ' + nomeSub(l.cat, l.sub) : '')) + '</td><td class="v" style="' + (l.dev ? 'color:#15803d;background:#dcfce7' : 'color:' + COR(l.cat)) + '">' + formatar(l.valor) + '</td></tr>'; }).join('');
  }).join('');
  abrirImpressao(T('MinhaCasa — Histórico'), '<h1>📋 ' + esc(S.cfg.nome || 'MinhaCasa') + T(' — Histórico</h1><div class="sub">') + formatarData(per.inicio) + ' → ' + formatarData(per.fim) + ' · ' + lista.length + T(' lançamentos</div>') +
    pills + '<table>' + linhas + T('</table><div class="tot">Total: ') + formatar(total) + '</div>');
}

// ═════════════════════════ RELATÓRIO ═════════════════════════
function renderizarRelatorio() {
  var per = getPer('rel'), el = $('corpo-relatorio');
  if (!per) { el.innerHTML = T('<div class="vazio">Selecione as datas do período</div>'); return; }
  var TT = totaisPeriodo(per), grand = TT.comum, lim = baseDisponivel();
  var disp = lim - grand, pctLim = lim > 0 ? grand / lim * 100 : 0;
  var dias = Object.keys(TT.porDia).filter(function (d) { return TT.porDia[d] > 0; }), diasCom = dias.length, mediaDia = diasCom ? grand / diasCom : 0;
  var maiorDia = '', maiorVal = 0;
  dias.forEach(function (d) { if (TT.porDia[d] > maiorVal) { maiorVal = TT.porDia[d]; maiorDia = d; } });
  var diasPeriodo = diasEntre(per.inicio, per.fim) + 1;
  // mesma conta da tela Projeção: já gasto + o que ainda deve entrar pela frequência (16/11/2026)
  var hjR = hoje(), passadosR = hjR < per.inicio ? 0 : Math.min(diasPeriodo, diasEntre(per.inicio, hjR) + 1);
  var mediaCorrida = passadosR ? grand / passadosR : 0;
  var projecao = hjR > per.fim ? grand : hjR < per.inicio ? 0 : grand + projecaoFreq(per).aindaVem; // pela frequência de compras (16/11/2026)
  mediaDia = hjR > per.fim ? grand / diasPeriodo : mediaCorrida;
  var corLim = pctLim > 100 ? '#f44336' : pctLim >= 80 ? '#ff9800' : '#1f6b4a';
  var excede = projecao > 0 && lim > 0 && projecao > lim, dentro = projecao > 0 && lim > 0 && !excede;
  var met = '<div class="rel-metricas">' +
    '<div class="rel-met-card"><div class="rel-met-val" style="color:#1f6b4a">' + formatar(grand) + T('</div><div class="rel-met-lbl">Total Gasto</div><div class="rel-met-sub">') + diasCom + T(' dias c/ gasto</div></div>') +
    (lim > 0 ? '<div class="rel-met-card"><div class="rel-met-val" style="color:' + (disp < 0 ? '#f44336' : '#43a047') + '">' + formatar(disp) + T('</div><div class="rel-met-lbl">Disponível</div><div class="rel-met-sub">Limite: ') + formatar(lim) + '</div></div>' +
    '<div class="rel-met-card"><div class="rel-met-val" style="color:' + corLim + '">' + pctLim.toFixed(1) + T('%</div><div class="rel-met-lbl">% do Limite</div><div class="rel-met-sub">') + TT.nComuns + T(' lançamentos</div></div>')
    : '') +
    '<div class="rel-met-card" style="background:' + (excede ? '#fef2f2' : dentro ? '#f0fdf4' : 'white') + ';border:' + (excede ? '2px solid #ef4444' : dentro ? '2px solid #22c55e' : 'none') + '">' +
    '<div class="rel-met-val" style="color:' + (excede ? '#ef4444' : dentro ? '#16a34a' : '#555') + '">' + formatar(mediaDia) + T('</div><div class="rel-met-lbl">Média por dia</div>') +
    '<div class="rel-met-sub" style="color:' + (excede ? '#ef4444' : dentro ? '#16a34a' : '#9ca3af') + T(';font-weight:700">Projeção: ') + formatar(projecao) + '</div></div>' +
    (maiorDia ? '<div class="rel-met-card" style="grid-column:1/-1"><div class="rel-met-val" style="color:#e53935;font-size:15px">' + formatar(maiorVal) + T('</div><div class="rel-met-lbl">Maior gasto — ') + formatarData(maiorDia) + '</div></div>' : '') +
    '</div>';
  if (!(lim > 0)) met += T('<div class="card" style="cursor:pointer;border:1px solid #fcd34d;background:#fffbeb" id="rel-sem-orc"><div style="color:#b45309;font-size:16px;font-weight:800">Sem orçamento definido</div><div style="font-size:13px;color:#4b5563;margin-top:4px">Toque para informar o limite do período e ver quanto ainda pode gastar. ') + TT.nComuns + T(' lançamentos no período.</div></div>');

  // Subtotais por subcategoria
  var subTot = {};
  TT.lista.forEach(function (l) { if (l.cat === PARC || !l.sub) return; var k = l.cat + '|' + l.sub; subTot[k] = (subTot[k] || 0) + l.valor; });
  // 24/11/2026: começa fechado; abre com um toque (e continua aberto enquanto o app estiver aberto)
  var cats = '<details class="dobra-rel" id="rel-cats"' + (S.relCatsAberto ? ' open' : '') + '><summary>' + T('Por Categoria') + '<span class="dobra-chev" aria-hidden="true"></span></summary>' +
    todasCats().filter(function (c) { return (TT.tots[c.id] || 0) !== 0; }).map(function (c) { // só categorias com gasto no período (14/11/2026)
      var g = TT.tots[c.id] || 0, o = +c.orc || 0, pC = o > 0 ? Math.max(0, Math.min(g / o * 100, 100)) : 0, pTot = grand > 0 ? g / grand * 100 : 0;
      var corB = g > o && o > 0 ? '#f44336' : pC >= 80 ? '#ff9800' : c.cor, restC = o - g;
      var barra = o > 0 ? '<div class="orc-barra-fundo"><div class="orc-barra-fill" style="width:' + pC.toFixed(1) + '%;background:' + corB + '"></div></div>' +
        '<div style="display:flex;justify-content:space-between;font-size:10px;margin-top:3px"><span style="color:#6b7280">' + pC.toFixed(0) + T('% do orçado ') + formatar(o) + '</span>' +
        '<span style="color:' + (restC < 0 ? '#f44336' : '#43a047') + ';font-weight:700">' + (restC >= 0 ? T('sobra ') : T('excedeu ')) + formatar(Math.abs(restC)) + '</span></div>' : '';
      var subs = c.subs.map(function (s) {
        var v = subTot[c.id + '|' + s.id]; if (!v) return '';
        return '<div style="display:flex;justify-content:space-between;font-size:12px;padding:4px 0;border-top:1px solid #f5f5f5"><span style="color:#888">' + esc(nomeVis(s)) + '</span><span style="font-weight:700;color:' + c.cor + '">' + formatar(v) + '</span></div>';
      }).join('');
      return '<div class="rel-cat-bloco" style="border-color:' + c.cor + '"><div class="rel-cat-header"><span class="rel-cat-nome">' + esc(c.emoji + ' ' + nomeVis(c)) + '</span><span class="rel-cat-pct-total">' + (c.id === PARC ? T('compromisso mensal') : g < 0 ? T('só devolução') : pTot.toFixed(1) + T('% do total')) + '</span></div>' +
        '<div class="rel-cat-nums"><div class="rel-cat-num"><div class="rel-cat-num-val" style="color:' + c.cor + '">' + formatar(g) + '</div><div class="rel-cat-num-lbl">' + (g < 0 ? T('Devolvido') : T('Gasto')) + '</div></div>' +
        (o > 0 ? '<div class="rel-cat-num"><div class="rel-cat-num-val" style="color:#555">' + formatar(o) + T('</div><div class="rel-cat-num-lbl">Orçado</div></div>') +
          '<div class="rel-cat-num"><div class="rel-cat-num-val" style="color:' + (restC < 0 ? '#f44336' : '#43a047') + '">' + formatar(Math.abs(restC)) + '</div><div class="rel-cat-num-lbl">' + (restC < 0 ? T('Excedeu') : T('Disponível')) + '</div></div>' : '') +
        '</div>' + barra + subs + '</div>';
    }).join('') + '</details>';

  var top5 = TT.lista.filter(function (l) { return l.cat !== PARC; }).sort(function (a, b) { return b.valor - a.valor; }).slice(0, 5);
  var top = top5.length ? '<details class="dobra-rel" id="rel-top"' + (S.relTopAberto ? ' open' : '') + '><summary>' + T('Top 5 Maiores Gastos') + '<span class="dobra-chev" aria-hidden="true"></span></summary>' + top5.map(function (l, i) {
    return '<div class="rel-top-item"><div class="rel-top-num">' + (i + 1) + '</div><div class="lanc-ponto" style="background:' + COR(l.cat) + ';flex-shrink:0;width:8px;height:8px;border-radius:50%"></div>' +
      '<div class="rel-top-info"><div class="rel-top-desc">' + esc(descLanc(l)) + '</div><div class="rel-top-meta">' + formatarData(l.data) + ' · ' + esc(NOME(l.cat)) + '</div></div>' +
      '<div class="rel-top-val" style="color:' + COR(l.cat) + '">' + formatar(l.valor) + '</div></div>';
  }).join('') + '</details>' : '';

  // "Dias até o limite por categoria" removido a pedido (14/11/2026).

  // Mapa de calor
  var maxDia = 0; dias.forEach(function (d) { if (TT.porDia[d] > maxDia) maxDia = TT.porDia[d]; });
  var heatDays = [];
  for (var d = per.inicio; d <= per.fim; d = proxDia(d)) { heatDays.push({ date: d, dow: dataObj(d).getDay(), day: +d.slice(8, 10), val: TT.porDia[d] || 0 }); if (heatDays.length > 400) break; }
  var cells = '';
  for (var i = 0; i < (heatDays[0] ? heatDays[0].dow : 0); i++) cells += '<div class="heatmap-cell heatmap-empty"></div>';
  heatDays.forEach(function (h) { cells += '<div class="heatmap-cell ' + (!h.val ? 'heatmap-zero' : h.val <= maxDia * .33 ? 'heatmap-low' : h.val <= maxDia * .67 ? 'heatmap-mid' : 'heatmap-high') + '">' + h.day + '</div>'; });
  var heat = T('<div class="heatmap-card"><div class="card-titulo">🗓️ Mapa de Calor — Gastos por Dia</div><div class="heatmap-dow-row">') +
    DIAS_C.map(function (l) { return '<div class="heatmap-dow-cell">' + l + '</div>'; }).join('') + '</div><div class="heatmap-grid">' + cells + '</div>' +
    T('<div class="heatmap-leg"><div class="heatmap-leg-dot" style="background:#f3f4f6"></div><span class="heatmap-leg-lbl">Sem gasto</span><div class="heatmap-leg-dot" style="background:#bbf7d0"></div><span class="heatmap-leg-lbl">Baixo</span>') +
    T('<div class="heatmap-leg-dot" style="background:#fde68a"></div><span class="heatmap-leg-lbl">Médio</span><div class="heatmap-leg-dot" style="background:#fca5a5"></div><span class="heatmap-leg-lbl">Alto</span></div></div>');

  // Semana a semana
  var semanas = [], st = 0, sd = 0;
  heatDays.forEach(function (h, i) { st += h.val; sd++; if ((i + 1) % 7 === 0 || i === heatDays.length - 1) { semanas.push({ lbl: T('Sem ') + (semanas.length + 1), total: st, dias: sd }); st = 0; sd = 0; } });
  var maxSem = semanas.reduce(function (m, s) { return Math.max(m, s.total); }, 0), orcDia = lim > 0 && heatDays.length ? lim / heatDays.length : 0;
  var sem = '<details class="dobra-rel" id="rel-sem"' + (S.relSemAberto ? ' open' : '') + '><summary>' + T('📅 Semana a Semana') + '<span class="dobra-chev" aria-hidden="true"></span></summary>' + semanas.map(function (s) {
    var pct = maxSem > 0 ? (s.total / maxSem * 100).toFixed(1) : 0, orcSem = orcDia * s.dias, op = orcSem > 0 ? Math.round(s.total / orcSem * 100) : null;
    var cor = op === null ? '#1f6b4a' : op <= 50 ? '#22c55e' : op <= 85 ? '#f59e0b' : '#ef4444';
    return '<div class="semana-row"><div class="semana-lbl">' + s.lbl + (s.dias < 7 ? ' <span style="font-size:10px;color:#6b7280">(' + s.dias + 'd)</span>' : '') + '</div>' +
      '<div class="semana-barra-bg"><div class="semana-barra-fill" style="width:' + pct + '%;background:' + cor + '"></div></div><div class="semana-val" style="color:' + cor + '">' + formatar(s.total) + '</div>' +
      (op !== null ? '<span style="font-size:11px;font-weight:700;color:' + cor + ';min-width:38px;text-align:right">' + op + '%</span>' : '') + '</div>';
  }).join('') + (orcDia > 0 ? T('<div style="font-size:11px;color:#6b7280;margin-top:6px;text-align:right">Limite: ') + formatar(lim) + ' ÷ ' + heatDays.length + T(' dias</div>') : '') + '</details>';

  // 03/12/2026: painel no modelo do Luiz; os blocos antigos (met, cats, top, sem, heat) ficam só como referência das contas
  void met; void cats; void top; void sem; void heat;
  el.innerHTML = painelRel3(per, TT, { lim: lim, disp: disp, pctLim: pctLim, mediaDia: mediaDia, projecao: projecao, heatDays: heatDays }) +
    '<button class="btn-whatsapp" id="rel-wa" style="display:none"></button>';
  if ($('rel-sem-orc')) $('rel-sem-orc').onclick = abrirOrcamentoInicial;
  if ($('rel-cats')) $('rel-cats').addEventListener('toggle', function () { S.relCatsAberto = $('rel-cats').open; });
  if ($('rel-cartoes')) $('rel-cartoes').addEventListener('toggle', function () { S.relCtAberto = $('rel-cartoes').open; });
  if ($('rel-top')) $('rel-top').addEventListener('toggle', function () { S.relTopAberto = $('rel-top').open; });
  if ($('rel-sem')) $('rel-sem').addEventListener('toggle', function () { S.relSemAberto = $('rel-sem').open; });
  $('rel-wa').onclick = function () {
    var msg = T('📊 *RELATÓRIO — ') + formatarData(per.inicio) + ' → ' + formatarData(per.fim) + '*\n━━━━━━━━━━━━━━━━\n';
    todasCats().forEach(function (c) { var g = TT.tots[c.id] || 0; if (g || +c.orc) msg += c.emoji + ' ' + nomeVis(c) + ': ' + formatar(g) + (+c.orc ? ' / ' + formatar(c.orc) : '') + '\n'; });
    msg += textoPorCartao(TT.lista);
    msg += T('━━━━━━━━━━━━━━━━\n💰 *Total gasto: ') + formatar(grand) + T('*\n✅ Disponível: ') + formatar(disp) + (lim ? ' (' + pctLim.toFixed(0) + '% usado)' : '') + T('\n\n_Enviado via MinhaCasa™_');
    compartilharTexto(msg);
  };
}

// ═════ Retrospectiva do ano (03/12/2026) ═════
// Aparece em dezembro e janeiro: atalho nos Relatórios e um cartão no Início em dezembro (some depois de aberto ou fechado).
// "Economizou" = quanto ficou abaixo do limite somando os períodos fechados do ano (o app não registra entradas de dinheiro).
function anoWrap() { var h = hoje(); return +h.slice(5, 7) === 1 ? +h.slice(0, 4) - 1 : +h.slice(0, 4); }
function wrapAtivo() { var m = +hoje().slice(5, 7); return m === 12 || m === 1 || /[?&]wrap\b/.test(location.search); }
function cartaoWrapInicio() {
  var ini = $('ini2'); if (!ini) return;
  var velho = $('i2-wrap'); if (velho) velho.parentNode.removeChild(velho);
  var Y = anoWrap(), chave = 'mc_wrap_visto_' + Y;
  if (+hoje().slice(5, 7) !== 12 || lsGet(chave)) return;
  criarTelaWrap(); // traz o estilo do cartão
  var c = document.createElement('div'); c.id = 'i2-wrap';
  c.innerHTML = '<button type="button" class="w-ab">🏆 <span><b>' + T('Sua retrospectiva {a} está pronta', { a: Y }) + '</b><small>' + T('Um olhar sobre o seu ano nas finanças') + '</small></span><em aria-hidden="true">›</em></button><button type="button" class="w-x" aria-label="' + T('Fechar') + '">×</button>';
  ini.appendChild(c);
  c.querySelector('.w-ab').onclick = function () { lsSet(chave, '1'); irPara('wrap'); };
  c.querySelector('.w-x').onclick = function () { lsSet(chave, '1'); c.parentNode.removeChild(c); };
}
function criarTelaWrap() {
  if ($('tela-wrap')) return;
  var t = document.createElement('div'); t.className = 'tela'; t.id = 'tela-wrap';
  t.innerHTML = '<div id="wrap-topo"></div><div class="conteudo" id="wrap-corpo"></div>';
  var ref = $('tela-semana'); ref.parentNode.insertBefore(t, ref);
  if (!$('st-wrap')) {
    var st = document.createElement('style'); st.id = 'st-wrap';
    st.textContent = '#i2-wrap{position:relative;margin:0 0 12px}#i2-wrap .w-ab{display:flex;align-items:center;gap:10px;width:100%;text-align:left;border:1px solid #f6d97a;background:linear-gradient(135deg,#fff8dc,#fdeeb5);border-radius:18px;padding:12px 40px 12px 14px;font:inherit;font-size:22px;cursor:pointer;color:#5c3d00}' +
      '#i2-wrap .w-ab span{flex:1;min-width:0}#i2-wrap .w-ab b{display:block;font-size:14.5px;font-weight:800}#i2-wrap .w-ab small{display:block;font-size:12px;opacity:.85}#i2-wrap .w-ab em{font-style:normal;font-size:22px}#i2-wrap .w-x{position:absolute;top:6px;right:8px;border:0;background:none;font-size:20px;color:#7a5200;cursor:pointer}' +
      '#tela-wrap{background:#eef5f0}#wrap-topo{position:relative;overflow:hidden;background:linear-gradient(165deg,#174d36 0%,#25704f 55%,#7cb895 100%);padding:calc(env(safe-area-inset-top) + 14px) 16px 26px;color:#fff;border-radius:0 0 28px 28px}' +
      '#wrap-topo .wt-l{display:flex;align-items:center;gap:10px}#wrap-topo .wt-v{width:38px;height:38px;border-radius:12px;border:0;background:rgba(255,255,255,.18);color:#fff;font-size:24px;cursor:pointer}#wrap-topo .wt-l img{width:38px;height:38px;border-radius:11px}#wrap-topo .wt-l b{font-size:19px;font-weight:800}' +
      '#wrap-topo h2{position:relative;margin:14px 0 4px;font-size:30px;line-height:1.08;font-weight:800;letter-spacing:-.6px;max-width:64%}#wrap-topo p{position:relative;margin:0;font-size:13.5px;opacity:.9;max-width:64%}#wrap-topo .tro{position:absolute;right:6px;bottom:8px;width:132px;height:132px}' +
      '#wrap-topo .chip{display:inline-block;margin-top:10px;background:rgba(255,255,255,.18);border-radius:999px;padding:4px 11px;font-size:12px;font-weight:700}' +
      '#tela-wrap .conteudo{padding-top:14px}.w-c{background:#fff;border:1px solid #e1ede5;border-radius:20px;padding:14px;box-shadow:0 2px 10px rgba(16,60,40,.05);margin-bottom:12px;min-width:0}' +
      '.w-hero{display:flex;align-items:center;gap:12px}.w-hero .ic{width:52px;height:52px;border-radius:16px;background:#fff3c4;display:flex;align-items:center;justify-content:center;flex:none}.w-hero .ic svg{width:28px;height:28px;color:#e0a100}' +
      '.w-hero small{display:block;font-size:13px;color:#3d5247}.w-hero b{display:block;font-size:28px;font-weight:800;color:#13261d;letter-spacing:-.6px;font-variant-numeric:tabular-nums}.w-hero .ch{margin-left:auto;align-self:flex-start;background:#d3efdd;color:#1f7a4d;font-size:12px;font-weight:800;border-radius:999px;padding:4px 10px;white-space:nowrap}.w-hero .ch.mau{background:#fbd5d2;color:#b42318}' +
      '.w-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:12px}.w-3 .w-c{margin:0;padding:11px 10px}.w-3 svg{width:22px;height:22px;color:#1f5c43}.w-3 small{display:block;font-size:11.5px;color:#3d5247;margin-top:5px;line-height:1.25}.w-3 b{display:block;font-size:14.5px;font-weight:800;color:#13261d;font-variant-numeric:tabular-nums;margin-top:2px}' +
      '.w-g2{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:10px;margin-bottom:12px}.w-g2 > .w-c{margin:0}.w-col{display:flex;flex-direction:column;gap:10px}.w-col .w-c{margin:0;flex:1}' +
      '.w-t{font-size:15px;font-weight:800;color:#13261d;margin-bottom:8px}.w-don{display:flex;flex-direction:column;align-items:center;gap:8px}.w-leg{width:100%}.w-leg div{display:flex;align-items:center;gap:6px;font-size:12px;padding:1.5px 0;color:#1f2d26}.w-leg i{width:9px;height:9px;border-radius:50%;flex:none}.w-leg span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.w-leg b{font-weight:700}' +
      '.w-mes{display:flex;gap:9px;align-items:flex-start}.w-mes i{width:34px;height:34px;border-radius:11px;display:flex;align-items:center;justify-content:center;flex:none}.w-mes i svg{width:19px;height:19px}.w-mes small{display:block;font-size:11.5px;color:#3d5247}.w-mes b{display:block;font-size:14.5px;font-weight:800;color:#13261d}.w-mes span{display:block;font-size:15px;font-weight:800;color:#13261d;font-variant-numeric:tabular-nums}' +
      '.w-ev svg{display:block;width:100%;height:auto}.w-lst div{display:flex;gap:8px;align-items:flex-start;font-size:13.5px;color:#1f2d26;padding:4px 0;line-height:1.35}.w-lst div i{width:20px;height:20px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:12px;font-weight:800;color:#fff;margin-top:1px}' +
      '.w-win{background:linear-gradient(160deg,#f3fbf5,#e3f3e9)}.w-op{background:linear-gradient(160deg,#fffaf0,#fdf0dc);border-color:#f6e2bf}' +
      '.w-bt{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;border:0;border-radius:999px;background:#1f5c43;color:#fff;font:inherit;font-size:16px;font-weight:800;padding:15px;cursor:pointer;box-shadow:0 6px 16px rgba(31,92,67,.3);margin-bottom:8px}.w-bt svg{width:19px;height:19px}' +
      '.w-nota{font-size:12px;color:#4b5a53;text-align:center;margin:4px 0 14px}';
    document.head.appendChild(st);
  }
}
function dadosWrap(Y) {
  var ini = Y + '-01-01', fim = Y + '-12-31', hj = hoje(), ate = hj < fim ? hj : fim;
  var L = lancamentos().filter(function (l) { return l.cat !== PARC && l.data >= ini && l.data <= ate; });
  var meses = {}, cats = {}, porMesCat = {}, lugares = {};
  L.forEach(function (l) {
    var m = l.data.slice(0, 7); meses[m] = (meses[m] || 0) + l.valor; cats[l.cat] = (cats[l.cat] || 0) + l.valor;
    porMesCat[m] = porMesCat[m] || {}; porMesCat[m][l.cat] = (porMesCat[m][l.cat] || 0) + l.valor;
    if (l.valor > 0) { var g = lugarDe(l); lugares[g.chave] = lugares[g.chave] || { nome: g.nome, cat: l.cat, v: 0, n: 0 }; lugares[g.chave].v += l.valor; lugares[g.chave].n++; }
  });
  var ms = Object.keys(meses).sort(), total = L.reduce(function (a, l) { return a + l.valor; }, 0);
  // períodos fechados do ano (com dados) contra o limite atual
  var base = baseDisponivel(), prim = L.reduce(function (m, l) { return l.data < m ? l.data : m; }, '9999');
  var pers = [], p = S.cfg.periodo;
  if (p && p.inicio) {
    if (p.fim < hj && p.fim >= ini && p.inicio >= prim.slice(0, 10)) pers.push(p);
    periodosAnteriores(p, 14).forEach(function (q) { if (q.fim >= ini && q.inicio <= fim && q.fim < hj && q.fim >= prim) pers.push(q); });
  }
  var todos = lancamentos();
  var ciclos = pers.map(function (q) { var g = todos.filter(function (l) { return l.cat !== PARC && l.data >= q.inicio && l.data <= q.fim; }).reduce(function (a, l) { return a + l.valor; }, 0); return { p: q, g: g }; })
    .sort(function (a, b) { return a.p.inicio.localeCompare(b.p.inicio); });
  var dentro = base > 0 ? ciclos.filter(function (c) { return c.g <= base; }).length : 0, seq = 0, melhor = 0;
  ciclos.forEach(function (c) { if (base > 0 && c.g <= base) { seq++; melhor = Math.max(melhor, seq); } else seq = 0; });
  var economia = base > 0 ? ciclos.reduce(function (a, c) { return a + (base - c.g); }, 0) : null;
  // ano anterior (mesmo trecho do ano)
  var antIni = (Y - 1) + '-01-01', antAte = (Y - 1) + ate.slice(4);
  var antTot = todos.filter(function (l) { return l.cat !== PARC && l.data >= antIni && l.data <= antAte; }).reduce(function (a, l) { return a + l.valor; }, 0);
  // categorias: primeira metade x segunda metade dos meses com dados
  var varCat = [];
  if (ms.length >= 2) {
    var meio = Math.floor(ms.length / 2), A = ms.slice(0, meio), B = ms.slice(meio);
    Object.keys(cats).forEach(function (c) {
      var a = A.reduce(function (s, m) { return s + ((porMesCat[m] || {})[c] || 0); }, 0) / A.length, b = B.reduce(function (s, m) { return s + ((porMesCat[m] || {})[c] || 0); }, 0) / B.length;
      if (a > 20 || b > 20) varCat.push({ c: c, a: a, b: b, d: a > 0 ? (b - a) / a * 100 : 100 });
    });
  }
  return { Y: Y, L: L, meses: meses, ms: ms, total: total, cats: cats, lugares: lugares, base: base, ciclos: ciclos, dentro: dentro, seq: melhor, economia: economia, antTot: antTot, varCat: varCat };
}
function renderWrap() {
  criarTelaWrap();
  var Y = anoWrap(), D = dadosWrap(Y), topo = $('wrap-topo'), el = $('wrap-corpo');
  var SV = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var nM = D.ms.length, mesNome = function (m) { return MESES[+m.slice(5, 7) - 1]; };
  topo.innerHTML = '<div class="wt-l"><button type="button" class="wt-v" data-ir="relatorio" aria-label="' + T('Voltar') + '">‹</button><img src="icon.svg?v=2" alt=""><b>' + esc(S.cfg.nome || 'MinhaCasa') + '</b></div>' +
    '<svg class="tro" viewBox="0 0 140 140" aria-hidden="true"><ellipse cx="70" cy="128" rx="58" ry="10" fill="#9fd4b8" opacity=".55"/><path d="M42 20h56v26a28 28 0 0 1-56 0z" fill="#f6c343" stroke="#d99a0b" stroke-width="3"/><path d="M42 28H26v8a18 18 0 0 0 18 18M98 28h16v8a18 18 0 0 1-18 18" fill="none" stroke="#d99a0b" stroke-width="5" stroke-linecap="round"/>' +
      '<rect x="62" y="73" width="16" height="22" fill="#e0a923"/><rect x="46" y="95" width="48" height="12" rx="3" fill="#d99a0b"/><rect x="40" y="105" width="60" height="12" rx="3" fill="#b98208"/><path d="M70 30l5 10 11 1.6-8 7.8 1.9 11L70 55.2 60.1 60.4 62 49.4l-8-7.8L65 40z" fill="#fff6c9"/>' +
      '<path d="M22 14l4 9M118 14l-4 9M14 40h9M126 40h-9" stroke="#ffe27a" stroke-width="3.5" stroke-linecap="round"/></svg>' +
    '<h2>' + T('Sua retrospectiva {a}', { a: Y }) + '</h2><p>' + T('Um olhar sobre o seu ano nas finanças') + '</p>' +
    (nM && nM < 12 ? '<span class="chip">' + (nM === 1 ? T('Até agora · 1 mês de dados') : T('Até agora · {n} meses de dados', { n: nM })) + '</span>' : '');
  if (!D.L.length) { el.innerHTML = '<div class="w-c vazio">' + T('Ainda não há lançamentos neste ano.') + '</div>'; return; }
  // destaque: economia (ou total gasto se não houver limite/período fechado)
  var temEco = D.economia !== null && D.ciclos.length, cmp = D.antTot > 0 ? (D.total - D.antTot) / D.antTot * 100 : null;
  var hero = '<div class="w-c w-hero"><span class="ic">' + SV('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>') + '</span><div><small>' + (temEco ? (D.economia >= 0 ? T('Ficou abaixo do limite') : T('Passou do limite')) : T('Total gasto')) + '</small><b>' + formatar(temEco ? Math.abs(D.economia) : D.total) + '</b></div>' +
    (cmp !== null ? '<span class="ch' + (cmp > 0 ? ' mau' : '') + '">' + (cmp > 0 ? '▲ ' : '▼ ') + Math.abs(Math.round(cmp)) + '% ' + T('vs. {a}', { a: Y - 1 }) + '</span>' : '') + '</div>';
  var tres = '<div class="w-3"><div class="w-c">' + SV('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>') + '<small>' + T('Dentro do orçamento') + '</small><b>' + (D.base > 0 && D.ciclos.length ? T('{d} de {n}', { d: D.dentro, n: D.ciclos.length }) : '—') + '</b></div>' +
    '<div class="w-c">' + SV('<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>') + '<small>' + T('Total gasto') + '</small><b>' + semCent(Math.round(D.total)) + '</b></div>' +
    '<div class="w-c">' + SV('<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/>') + '<small>' + T('Média por mês') + '</small><b>' + semCent(Math.round(D.total / Math.max(1, nM))) + '</b></div></div>';
  // categorias
  var cs = catsComuns().map(function (c) { return { c: c, v: D.cats[c.id] || 0 }; }).filter(function (o) { return o.v > 0; }).sort(function (a, b) { return b.v - a.v; });
  var soma = cs.reduce(function (a, o) { return a + o.v; }, 0), fat = cs.slice(0, 4);
  if (cs.length > 4) fat.push({ c: { nome: T('Outras'), cor: '#cbd5e1' }, v: cs.slice(4).reduce(function (a, o) { return a + o.v; }, 0), outras: true });
  var R = 34, C = 2 * Math.PI * R, off = 0, arcos = '';
  fat.forEach(function (o) { var Lg = soma > 0 ? o.v / soma * C : 0; arcos += '<circle cx="45" cy="45" r="' + R + '" fill="none" stroke="' + o.c.cor + '" stroke-width="14" stroke-dasharray="' + Math.max(Lg - 1.5, .5).toFixed(1) + ' ' + C.toFixed(1) + '" stroke-dashoffset="' + (-off).toFixed(1) + '" transform="rotate(-90 45 45)"/>'; off += Lg; });
  var top1 = fat[0];
  var don = '<div class="w-c"><div class="w-t">' + T('Onde mais gastou') + '</div><div class="w-don"><svg viewBox="0 0 90 90" width="112" height="112" aria-hidden="true">' + arcos +
    (top1 ? '<text x="45" y="43" text-anchor="middle" style="font-size:6.5px;fill:#3d5247">' + esc((function (n) { return n.length > 11 ? n.slice(0, 10) + '…' : n; })(top1.outras ? top1.c.nome : nomeVis(top1.c))) + '</text><text x="45" y="55" text-anchor="middle" style="font-size:13px;font-weight:800;fill:#13261d">' + Math.round(top1.v / soma * 100) + '%</text>' : '') + '</svg>' +
    '<div class="w-leg">' + fat.map(function (o) { return '<div><i style="background:' + o.c.cor + '"></i><span>' + esc(o.outras ? o.c.nome : nomeVis(o.c)) + '</span><b>' + Math.round(o.v / soma * 100) + '%</b></div>'; }).join('') + '</div></div></div>';
  // mês em andamento não entra em mais caro/mais barato (ainda está incompleto), a não ser que seja o único
  var mAtual = hoje().slice(0, 7), completos = D.ms.filter(function (m) { return m !== mAtual; }); if (!completos.length) completos = D.ms.slice();
  var ordM = completos.sort(function (a, b) { return D.meses[b] - D.meses[a]; }), maior = ordM[0], menor = ordM[ordM.length - 1];
  var col = '<div class="w-col"><div class="w-c w-mes"><i style="background:#fdecec;color:#c0392b">' + SV('<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/>') + '</i><div><small>' + T('Mês mais caro') + '</small><b>' + esc(mesNome(maior)) + '</b><span>' + semCent(Math.round(D.meses[maior])) + '</span></div></div>' +
    (ordM.length > 1 ? '<div class="w-c w-mes"><i style="background:#e4f2e9;color:#1f7a4d">' + SV('<path d="M12 5v14M6 13l6 6 6-6"/>') + '</i><div><small>' + T('Mês mais barato') + '</small><b>' + esc(mesNome(menor)) + '</b><span>' + semCent(Math.round(D.meses[menor])) + '</span></div></div>' : '') + '</div>';
  // evolução mês a mês
  var W = 320, H = 120, b0 = 96, mx = Math.max.apply(null, D.ms.map(function (m) { return D.meses[m]; }).concat([1])), bw = 16, passo = (W - 10) / 12;
  var ev = '';
  for (var i = 0; i < 12; i++) {
    var mk = Y + '-' + (i < 9 ? '0' : '') + (i + 1), v = D.meses[mk] || 0, x = 5 + i * passo + (passo - bw) / 2, h = v > 0 ? Math.max(4, (b0 - 14) * v / mx) : 4;
    var cor = mk === maior ? '#f4a4a0' : mk === menor && ordM.length > 1 ? '#8fd5a6' : v > 0 ? '#2f7d58' : '#e3ebe6';
    ev += '<rect x="' + x.toFixed(1) + '" y="' + (b0 - h).toFixed(1) + '" width="' + bw + '" height="' + h.toFixed(1) + '" rx="4" fill="' + cor + '"/>' +
      '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (b0 + 13) + '" text-anchor="middle" style="font-size:9px;font-weight:700;fill:#4b5a53">' + esc(MESES_C[i].slice(0, 3)) + '</text>' +
      (v > 0 ? '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (b0 - h - 4).toFixed(1) + '" text-anchor="middle" style="font-size:8px;font-weight:700;fill:#26362e">' + (v >= 1000 ? (v / 1000).toFixed(1) + 'k' : Math.round(v)) + '</text>' : '');
  }
  var evo = '<div class="w-c w-ev"><div class="w-t">' + T('Mês a mês') + '</div><svg viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">' + ev + '</svg></div>';
  // conquistas
  var wins = [];
  if (temEco && D.economia > 0) wins.push(T('Ficou {v} abaixo do limite somando os períodos', { v: formatar(D.economia) }));
  if (D.base > 0 && D.ciclos.length) wins.push(T('Dentro do orçamento em {d} de {n} períodos', { d: D.dentro, n: D.ciclos.length }));
  if (D.seq >= 2) wins.push(T('{n} períodos seguidos sem passar do limite', { n: D.seq }));
  var caiu = D.varCat.filter(function (x) { return x.d < -5; }).sort(function (a, b) { return a.d - b.d; })[0];
  if (caiu) wins.push(T('{c}: gasto por mês caiu {p}%', { c: NOME(caiu.c), p: Math.round(-caiu.d) }));
  if (ordM.length > 1) wins.push(T('Mês mais econômico: {m} ({v})', { m: mesNome(menor), v: semCent(Math.round(D.meses[menor])) }));
  if (cmp !== null && cmp < 0) wins.push(T('Gastou {p}% menos que no mesmo trecho de {a}', { p: Math.round(-cmp), a: Y - 1 }));
  if (!wins.length) wins.push(T('Começou a registrar os gastos da casa: o primeiro passo para ter um plano'));
  // oportunidades
  var ops = [], subiu = D.varCat.filter(function (x) { return x.d > 10; }).sort(function (a, b) { return (b.b - b.a) - (a.b - a.a); })[0];
  if (subiu) ops.push(T('{c} subiu {p}% por mês: voltar ao nível do começo do ano guarda cerca de {v} por mês', { c: NOME(subiu.c), p: Math.round(subiu.d), v: semCent(Math.round(subiu.b - subiu.a)) }));
  var lug = Object.keys(D.lugares).map(function (k) { return D.lugares[k]; }).sort(function (a, b) { return b.v - a.v; })[0];
  if (lug) ops.push(T('{l} foi onde mais gastou: {v} em {n} idas. Cortar uma ida por mês faz diferença', { l: lug.nome, v: semCent(Math.round(lug.v)), n: lug.n }));
  if (cs[0]) ops.push(T('Reduzir 10% em {c} guardaria cerca de {v} por ano', { c: nomeVis(cs[0].c), v: semCent(Math.round(cs[0].v / Math.max(1, nM) * 12 * 0.1)) }));
  var lista = function (arr, cor, sinal) { return '<div class="w-lst">' + arr.map(function (t) { return '<div><i style="background:' + cor + '">' + sinal + '</i><span>' + esc(t) + '</span></div>'; }).join('') + '</div>'; };
  el.innerHTML = '<div id="wrap-ex">' + hero + tres + '<div class="w-g2">' + don + col + '</div>' + evo +
    '<div class="w-c w-win"><div class="w-t">🌱 ' + T('Suas conquistas no ano') + '</div>' + lista(wins, '#2f9a62', '✓') + '</div>' +
    '<div class="w-c w-op"><div class="w-t">💡 ' + T('Oportunidades de economia') + '</div>' + lista(ops, '#e0a100', '!') + '</div></div>' +
    '<button type="button" class="w-bt" id="wrap-share">' + SV('<path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>') + T('Compartilhar a retrospectiva') + '</button>' +
    '<div class="w-nota">' + T('“Abaixo do limite” compara o gasto de cada período fechado com o limite atual. O app não registra salário nem entradas.') + '</div>';
  $('wrap-share').onclick = function () {
    var st = $('st-wrap'), ex = $('wrap-ex');
    abrirFolha(T('Retrospectiva {a}', { a: Y }), '<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;padding:0 0 14px;background:#eef5f0;font-family:-apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;color:#13261d}#conteudo{padding:14px}' + st.textContent + '</style></head><body><div id="wrap-topo">' + topo.innerHTML.replace(/<button[^>]*wt-v[^>]*>.*?<\/button>/, '') + '</div><div id="conteudo">' + ex.innerHTML + '</div></body></html>');
  };
}
// ═════ Relatórios no modelo do Luiz (03/12/2026) ═════
// Tudo numa tela: total do período, disponível e média/dia; rosca por categoria; por cartão; top 5; semana a semana com a meta;
// mapa de calor do período (por dia ou por semana) com o maior gasto.
function estiloRel3() {
  if ($('st-r3')) return;
  var st = document.createElement('style'); st.id = 'st-r3';
  st.textContent = '#tela-relatorio{background:#eef5f0}#tela-relatorio > .topo-add,#tela-relatorio .rel-hub,#tela-relatorio .rel-sec-tit{display:none!important}' +
    '#tela-relatorio .rel-periodo-card{display:none;margin-bottom:12px}#tela-relatorio.r3-per .rel-periodo-card{display:block}#tela-relatorio .rel-periodo-card .card-titulo{display:none}' +
    '#r3{background:linear-gradient(170deg,#174d36 0%,#2a7653 62%,#eef5f0 62.1%);padding:calc(env(safe-area-inset-top) + 14px) 14px 6px}' +
    '#r3 .r3-top{display:flex;align-items:center;gap:10px}#r3 .r3-logo{width:44px;height:44px;border-radius:12px;box-shadow:0 2px 8px rgba(0,0,0,.25);flex:none}' +
    '#r3 .r3-marca{flex:1;min-width:0}#r3 .r3-marca b{display:block;font-size:19px;font-weight:800;color:#fff;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#r3 .r3-marca small{display:block;font-size:11px;color:rgba(255,255,255,.82)}' +
    '#r3 .r3-bt{display:flex;align-items:center;gap:6px;height:38px;min-width:38px;justify-content:center;padding:0 11px;border-radius:999px;border:1.5px solid rgba(255,255,255,.6);background:rgba(255,255,255,.1);color:#fff;font:inherit;font-size:13px;font-weight:800;cursor:pointer}#r3 .r3-bt svg{width:18px;height:18px}' +
    '#r3 h2{margin:8px 0 10px;font-size:28px;font-weight:800;color:#fff;letter-spacing:-.5px}' +
    '#r3 .r3-tiles{display:flex;gap:8px}#r3 .r3-tiles .r3-tile{flex:1 1 0;min-width:0}#r3 .r3-tile.t-wrap{background:#fff3c4;color:#7a5200;border-color:#f6d97a}#r3 .r3-tile{display:flex;flex-direction:column;align-items:center;gap:5px;padding:10px 2px;border-radius:14px;border:1px solid rgba(255,255,255,.7);background:rgba(255,255,255,.9);color:#1f5c43;font:inherit;font-size:12px;font-weight:700;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.08)}#r3 .r3-tile svg{width:22px;height:22px}' +
    '#r3 .r3-tile.t1{background:#e6e4fb;color:#3c3489}' +
    '#r3 .r3-per{display:flex;justify-content:center;margin:12px 0 4px}#r3 .r3-pill{display:flex;align-items:center;gap:8px;background:#fff;border:1.5px solid #d6e9dd;border-radius:999px;padding:8px 16px;font:inherit;font-size:14px;font-weight:700;color:#14261c;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.1)}#r3 .r3-pill svg{width:17px;height:17px;color:#1f5c43}#r3 .r3-pill i{width:7px;height:7px;border-right:2px solid #14261c;border-bottom:2px solid #14261c;transform:rotate(45deg) translateY(-2px);display:inline-block}' +
    '.r3-hero{display:flex;flex-direction:column;gap:12px;align-items:stretch;background:linear-gradient(160deg,#0f3d2a,#1d5a40);border-radius:20px;padding:16px;color:#fff;box-shadow:0 8px 20px rgba(10,50,32,.25);margin-bottom:12px}' +
    '.r3-hero .a{min-width:0}.r3-hero .a b{display:block;font-size:32px;font-weight:800;letter-spacing:-.8px;font-variant-numeric:tabular-nums;white-space:nowrap}.r3-hero .a small{display:block;font-size:12.5px;opacity:.85;margin-top:2px}' +
    '.r3-hero .bar{height:9px;border-radius:5px;background:rgba(255,255,255,.15);margin-top:10px;overflow:hidden}.r3-hero .bar span{display:block;height:100%;border-radius:5px}' +
    '.r3-hero .b{min-width:0;border-top:1px solid rgba(255,255,255,.18);padding-top:12px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}' +
    '.r3-hero .k{display:flex;align-items:center;gap:8px}.r3-hero .k i{width:32px;height:32px;border-radius:50%;background:rgba(255,255,255,.14);display:flex;align-items:center;justify-content:center;flex:none}.r3-hero .k i svg{width:17px;height:17px}' +
    '.r3-hero .k b{display:block;font-size:14.5px;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap}.r3-hero .k small{display:block;font-size:11px;opacity:.8}' +
    '.r3-g2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;margin-bottom:10px}' +
    '.r3-c{background:#fff;border:1px solid #e1ede5;border-radius:18px;padding:12px;box-shadow:0 2px 10px rgba(16,60,40,.05);min-width:0}.r3-c.full{margin-bottom:12px}' +
    '.r3-ch{display:flex;align-items:center;gap:6px;width:100%;border:0;background:none;padding:0 0 8px;font:inherit;font-size:13.5px;font-weight:800;color:#13261d;text-align:left;cursor:pointer}.r3-ch svg{width:17px;height:17px;flex:none;color:#1f5c43}.r3-ch span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.r3-ch em{font-style:normal;color:#64748b;font-size:18px;line-height:1}' +
    '.r3-don{display:flex;flex-direction:column;align-items:center;gap:8px}.r3-leg{width:100%}.r3-leg div{display:flex;align-items:center;gap:5px;font-size:11.5px;color:#1f2d26;padding:1.5px 0}.r3-leg div i{width:8px;height:8px;border-radius:50%;flex:none}.r3-leg div span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.r3-leg div b{font-weight:700;font-variant-numeric:tabular-nums}' +
    '.r3-ct{display:flex;align-items:center;gap:7px;padding:5px 0}.r3-ct .m{position:relative;width:28px;height:19px;border-radius:4px;flex:none}.r3-ct .m:after{content:"";position:absolute;left:4px;top:6px;width:6px;height:5px;border-radius:1.5px;background:#f2cf6b}.r3-ct .m.din:after{display:none}' +
    '.r3-ct .x{flex:1;min-width:0}.r3-ct .x div{display:flex;justify-content:space-between;gap:4px;font-size:11.5px}.r3-ct .x div span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#4b5a53}.r3-ct .x div b{font-weight:800;color:#13261d;white-space:nowrap;font-variant-numeric:tabular-nums}' +
    '.r3-ct{align-items:flex-start;padding:6px 0}.r3-ct .m{margin-top:2px}.r3-ct .x b.v{display:block;font-size:13px;font-weight:800;color:#13261d;font-variant-numeric:tabular-nums}.r3-ct .x div em{font-style:normal;font-size:11px;color:#4b5a53;flex:none}.r3-ct .x p{margin:3px 0 0;height:6px;border-radius:4px;background:#e9efeb;overflow:hidden}.r3-ct .x p span{display:block;height:100%;background:#1f8a55;border-radius:4px}.r3-ct em{font-style:normal;font-size:11px;color:#4b5a53;width:28px;text-align:right}' +
    '.r3-top5 div{display:flex;align-items:center;gap:6px;padding:3px 0;font-size:12px}.r3-top5 span.t{display:flex!important;flex-direction:column;line-height:1.2}.r3-top5 span.t span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#4b5a53;font-size:11.5px}.r3-top5 span.t b{font-size:13px}.r3-top5 .n{width:17px;height:17px;border-radius:50%;background:#eef3ef;color:#4b5a53;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;flex:none}.r3-top5 .ic{width:16px;height:16px;flex:none}.r3-top5 .ic svg{width:16px;height:16px}.r3-top5 span.t{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#1f2d26}.r3-top5 b{font-weight:800;white-space:nowrap;font-variant-numeric:tabular-nums}' +
    '.r3-sem > svg{display:block;width:100%;height:auto}' +
    '.r3-heat{display:flex;gap:10px;align-items:flex-start}.r3-cal{flex:1;min-width:0}.r3-cal .dw,.r3-cal .gr{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px}.r3-cal .dw div{font-size:9.5px;font-weight:700;color:#4b5a53;text-align:center;padding-bottom:3px;text-transform:uppercase}' +
    '.r3-cal .gr div{height:25px;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:600;color:#26362e;background:#eceff1}.r3-cal .gr .fo{background:transparent;color:#b5bfba}.r3-cal .gr .lo{background:#c9ecd5}.r3-cal .gr .me{background:#fde3a7}.r3-cal .gr .hi{background:#f6b3b0}.r3-cal .gr .hj{box-shadow:inset 0 0 0 2px #1f5c43}' +
    '.r3-side{width:108px;flex:none;border:1px solid #e1ede5;border-radius:14px;padding:9px}.r3-side b{display:block;font-size:15px;font-weight:800;color:#13261d;font-variant-numeric:tabular-nums}.r3-side small{display:block;font-size:10.5px;color:#4b5a53;line-height:1.3}.r3-side .lg{margin-top:8px}.r3-side .lg div{display:flex;align-items:center;gap:6px;font-size:11px;color:#1f2d26;padding:2px 0}.r3-side .lg i{width:9px;height:9px;border-radius:50%}' +
    '.r3-tog{display:flex;background:#eef3ef;border-radius:999px;padding:3px;margin-left:auto}.r3-tog button{border:0;background:none;border-radius:999px;padding:4px 12px;font:inherit;font-size:12px;font-weight:700;color:#4b5a53;cursor:pointer}.r3-tog button.on{background:#1f5c43;color:#fff}';
  document.head.appendChild(st);
}
// Telas de detalhe dos relatórios (03/12/2026): mesmo visual do painel novo, sem mexer nos gráficos
function estiloSub3() {
  if ($('st-sub3')) return;
  var st = document.createElement('style'); st.id = 'st-sub3';
  var T3 = '#tela-relcat,#tela-projecao,#tela-semana';
  st.textContent = '#tela-relcat,#tela-projecao,#tela-semana{background:#eef5f0}' +
    '#tela-relcat .topo-add,#tela-semana .topo-add,#tela-projecao .add-header{background:linear-gradient(165deg,#174d36 0%,#25704f 60%,#3d8f68 100%)!important;border-radius:0 0 26px 26px;padding-bottom:22px!important;box-shadow:0 8px 20px rgba(10,50,32,.18)}' +
    '#tela-relcat .topo-add,#tela-semana .topo-add{justify-content:flex-start!important;gap:12px}#tela-relcat .topo-add h2,#tela-semana .topo-add h2{font-size:25px!important;letter-spacing:-.4px}' +
    '#tela-relcat .topo-add .btn-voltar,#tela-semana .topo-add .btn-voltar{order:-1;width:38px;height:38px;border-radius:12px;background:rgba(255,255,255,.18)!important;border:0;color:#fff;display:flex;align-items:center;justify-content:center;font-size:24px}' +
    '#tela-projecao .add-hdr-icon{display:none}#tela-projecao .add-hdr-title{font-size:23px!important}' +
    '#tela-relcat .conteudo,#tela-projecao .conteudo,#tela-semana .conteudo{padding-top:14px}' +
    '#tela-relcat .card,#tela-projecao .card,#tela-semana .card{border-radius:20px!important;border:1px solid #e1ede5;box-shadow:0 2px 10px rgba(16,60,40,.05)}' +
    '#tela-relcat .relcat-tabs{gap:8px!important}#tela-relcat .relcat-tab{border-radius:999px!important;background:#fff!important;border:1.5px solid #dfece4!important;color:#1f2d26!important;padding:8px 14px!important;font-size:13px!important;box-shadow:0 2px 6px rgba(16,60,40,.06)}' +
    '#tela-relcat .relcat-tab{display:flex!important;align-items:center;gap:6px;min-width:0!important}#tela-relcat .relcat-tab .rt-ic svg{width:18px;height:18px;display:block}#tela-relcat .relcat-tab[class*="ativo"]{background:#1f5c43!important;border-color:#1f5c43!important;color:#fff!important}' +
    '#tela-relcat #rc-pdf,#tela-relcat #rc-wa{background:#fff!important;color:#1f5c43!important;border:1.5px solid #cfe6d7!important;border-radius:999px!important}' +
    '#tela-relcat .rel-met-card,#tela-projecao .rel-met-card{border-radius:16px!important;border:1px solid #e1ede5}' +
    '.rel-per-btn.ativo{color:#1f5c43!important}';
  document.head.appendChild(st);
}
function topoRel3() {
  var tela = $('tela-relatorio'); if (!tela) return;
  estiloRel3();
  var box = $('r3');
  if (!box) {
    box = document.createElement('div'); box.id = 'r3'; tela.insertBefore(box, tela.querySelector('.conteudo'));
    box.onclick = function (e) {
      var b = e.target.closest && e.target.closest('[data-r3]'); if (!b) return;
      var k = b.dataset.r3;
      if (k === 'per') { S.relPerOn = !S.relPerOn; tela.classList.toggle('r3-per', !!S.relPerOn); }
      else if (k === 'wa') { var w = $('rel-wa'); if (w) w.click(); }
      else if (k === 'pdf') pdfRel3();
      else if (k === 'completo') { var c = $('btn-rel-completo'); if (c) c.click(); }
      else irPara(k);
    };
  }
  var SV = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var per = getPer('rel');
  var rot = per ? diaMes(per.inicio) + ' – ' + diaMes(per.fim) + ', ' + per.fim.slice(0, 4) : T('Escolher período');
  box.innerHTML = '<div class="r3-top"><img src="icon.svg?v=2" alt="" class="r3-logo"><div class="r3-marca"><b>' + esc(S.cfg.nome || 'MinhaCasa') + '</b><small>' + T('Seu dinheiro mais simples, juntos.') + '</small></div>' +
      '<button type="button" class="r3-bt" data-r3="wa" aria-label="' + T('Compartilhar') + '">' + SV('<path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>') + '</button>' +
      '<button type="button" class="r3-bt" data-r3="pdf">' + SV('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>') + 'PDF</button></div>' +
    '<h2>' + T('Relatórios') + '</h2>' +
    '<div class="r3-tiles"><button type="button" class="r3-tile t1" data-r3="semana">' + SV('<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/>') + T('Semanal') + '</button>' +
      // 03/12/2026: o relatório Por categoria saiu; o Histórico também não (já está na barra de baixo): ficam três atalhos
      // Retrospectiva: quarto atalho só em dezembro e janeiro

      '<button type="button" class="r3-tile" data-r3="projecao">' + SV('<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>') + T('Previsão') + '</button>' +
      '<button type="button" class="r3-tile" data-r3="completo">' + SV('<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>') + T('Completo') + '</button>' +
      (wrapAtivo() ? '<button type="button" class="r3-tile t-wrap" data-r3="wrap">' + SV('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>') + T('Retrospectiva') + '</button>' : '') + '</div>' +
    '<div class="r3-per"><button type="button" class="r3-pill" data-r3="per">' + SV('<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/>') + esc(rot) + ' <i aria-hidden="true"></i></button></div>';
  tela.classList.toggle('r3-per', !!S.relPerOn);
}
function painelRel3(per, TT, X) {
  topoRel3();
  var SV = function (d, w) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (w || 1.9) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var gasto = TT.comum, lim = X.lim, hj = hoje(), N = diasEntre(per.inicio, per.fim) + 1;
  var cab = function (ic, txt, alvo) { return '<button type="button" class="r3-ch"' + (alvo ? ' data-r3go="' + alvo + '"' : '') + '>' + SV(ic) + '<span>' + txt + '</span>' + (alvo ? '<em aria-hidden="true">›</em>' : '') + '</button>'; };
  // total
  var pct = lim > 0 ? gasto / lim * 100 : 0, corB = gasto > lim && lim > 0 ? '#f87171' : pct >= 80 ? '#fbbf24' : '#5fdc8a';
  var hero = '<div class="r3-hero"><div class="a"><b>' + formatar(gasto) + '</b><small>' + (lim > 0 ? T('Gasto · {p}% de {l}', { p: pct.toFixed(1), l: formatar(lim) }) : T('Gasto no período')) + '</small>' +
      (lim > 0 ? '<div class="bar"><span style="width:' + Math.min(100, pct).toFixed(1) + '%;background:' + corB + '"></span></div>' : '') + '</div>' +
    '<div class="b">' + (lim > 0 ? '<div class="k"><i>' + SV('<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M16 12.5h2"/><path d="M3 9.5h18"/>') + '</i><div><b' + (X.disp < 0 ? ' style="color:#fca5a5"' : '') + '>' + formatar(Math.abs(X.disp)) + '</b><small>' + (X.disp < 0 ? T('Passou') : T('Disponível')) + '</small></div></div>' : '') +
      '<div class="k"><i>' + SV('<path d="M3 17l6-6 4 4 8-8"/>') + '</i><div><b>' + formatar(X.mediaDia) + '</b><small>' + T('Média por dia') + '</small></div></div></div></div>';
  // rosca por categoria
  var cs = catsComuns().map(function (c) { return { c: c, v: TT.tots[c.id] || 0 }; }).filter(function (o) { return o.v > 0; }).sort(function (a, b) { return b.v - a.v; });
  var somaP = cs.reduce(function (a, o) { return a + o.v; }, 0), fat = cs.slice(0, 4);
  if (cs.length > 4) fat.push({ c: { nome: T('Outras'), cor: '#cbd5e1' }, v: cs.slice(4).reduce(function (a, o) { return a + o.v; }, 0), outras: true });
  var R = 34, C = 2 * Math.PI * R, off = 0, arcos = '';
  fat.forEach(function (o) { var L = somaP > 0 ? o.v / somaP * C : 0; arcos += '<circle cx="45" cy="45" r="' + R + '" fill="none" stroke="' + o.c.cor + '" stroke-width="13" stroke-dasharray="' + Math.max(L - 1.5, 0.5).toFixed(1) + ' ' + C.toFixed(1) + '" stroke-dashoffset="' + (-off).toFixed(1) + '" transform="rotate(-90 45 45)"/>'; off += L; });
  var don = '<div class="r3-c">' + cab('<path d="M21 12A9 9 0 1 1 12 3v9z"/><path d="M21 12a9 9 0 0 0-9-9"/>', T('Por categoria'), '') +
    (somaP > 0 ? '<div class="r3-don"><svg viewBox="0 0 90 90" width="104" height="104" aria-hidden="true"><circle cx="45" cy="45" r="' + R + '" fill="none" stroke="#eef3ef" stroke-width="13"/>' + arcos +
      '<text x="45" y="45" text-anchor="middle" style="font-size:10.5px;font-weight:800;fill:#13261d">' + esc(semCent(Math.round(somaP))) + '</text><text x="45" y="56" text-anchor="middle" style="font-size:8px;fill:#64748b">' + T('Total') + '</text></svg>' +
      '<div class="r3-leg">' + fat.map(function (o) { return '<div><i style="background:' + o.c.cor + '"></i><span>' + esc(o.outras ? o.c.nome : nomeVis(o.c)) + '</span><b>' + Math.round(o.v / somaP * 100) + '%</b></div>'; }).join('') + '</div></div>'
      : '<div class="vazio" style="padding:20px 0">' + T('Sem gastos') + '</div>') + '</div>';
  // por cartão
  var tk = {}; TT.lista.forEach(function (l) { if (l.cat === PARC || l.valor <= 0) return; var k = cartaoPorId(l.cartao) ? l.cartao : '_sem'; tk[k] = (tk[k] || 0) + l.valor; });
  var ks = Object.keys(tk).sort(function (a, b) { return tk[b] - tk[a]; }), somaK = ks.reduce(function (a, k) { return a + tk[k]; }, 0);
  var cts = '<div class="r3-c">' + cab('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 10h18M7 15h3"/>', T('Por cartão'), 'historico') +
    (ks.length ? ks.slice(0, 4).map(function (k) {
      var c = cartaoPorId(k), nm = c ? (c.fim ? '•••• ' + c.fim : c.nome) : T('Sem cartão'), p = somaK > 0 ? tk[k] / somaK * 100 : 0;
      return '<div class="r3-ct"><span class="m' + (c && c.din ? ' din' : '') + '" style="background:' + (c ? (c.cor || '#334155') : '#cbd5e1') + '"></span><div class="x"><div><span>' + esc(nm) + '</span><em>' + Math.round(p) + '%</em></div><b class="v">' + formatar(tk[k]) + '</b><p><span style="width:' + p.toFixed(1) + '%"></span></p></div></div>';
    }).join('') : '<div class="vazio" style="padding:20px 0">' + T('Sem gastos') + '</div>') + '</div>';
  // top 5
  var top = TT.lista.filter(function (l) { return l.cat !== PARC && l.valor > 0; }).sort(function (a, b) { return b.valor - a.valor; }).slice(0, 5);
  var t5 = '<div class="r3-c">' + cab('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>', T('Top 5 gastos'), '') + '<div class="r3-top5">' +
    (top.length ? top.map(function (l, i) { var c = catPorId(l.cat) || { cor: '#94a3b8', nome: '', emoji: '' }; return '<div><span class="n">' + (i + 1) + '</span><span class="ic" style="color:' + c.cor + '">' + icoCat(nomeVis(c), c.emoji, '') + '</span><span class="t"><span>' + esc(descLanc(l)) + '</span><b>' + formatar(l.valor) + '</b></span></div>'; }).join('') : '<div class="vazio" style="padding:20px 0">' + T('Sem gastos') + '</div>') + '</div></div>';
  // semana a semana
  var sems = [], dd = X.heatDays;
  for (var i = 0; i < dd.length; i += 7) { var bloco = dd.slice(i, i + 7); sems.push({ ini: bloco[0].date, n: bloco.length, v: bloco.reduce(function (a, h) { return a + h.val; }, 0) }); }
  var metaSem = lim > 0 ? lim / N * 7 : 0, maxV = Math.max.apply(null, sems.map(function (s) { return s.v; }).concat([metaSem, 1]));
  var W = 170, H = 112, top0 = 24, base = 86, bw = Math.min(26, (W - 8) / sems.length - 6), passo = (W - 8) / Math.max(1, sems.length);
  var yv = function (v) { return base - (base - top0) * v / maxV; };
  var barras = sems.map(function (s, i) {
    var x = 4 + i * passo + (passo - bw) / 2, fut = s.ini > hj, meta = metaSem * s.n / 7, cor = fut ? '#dfe5e2' : meta > 0 && s.v > meta ? '#f4a4a0' : '#8fd5a6', h = fut ? 10 : Math.max(3, base - yv(s.v));
    return '<rect x="' + x.toFixed(1) + '" y="' + (base - h).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="3" fill="' + cor + '"/>' +
      (!fut ? '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (base - h - 4).toFixed(1) + '" text-anchor="middle" style="font-size:7.5px;font-weight:700;fill:#26362e">' + Math.round(s.v) + '</text>' : '') +
      '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (base + 11) + '" text-anchor="middle" style="font-size:8px;font-weight:700;fill:#26362e">S' + (i + 1) + '</text>' +
      '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (base + 21) + '" text-anchor="middle" style="font-size:7px;fill:#64748b">' + esc(diaMes(s.ini)) + '</text>';
  }).join('');
  var linhaMeta = metaSem > 0 ? '<line x1="2" x2="' + (W - 2) + '" y1="' + yv(metaSem).toFixed(1) + '" y2="' + yv(metaSem).toFixed(1) + '" stroke="#5b8f74" stroke-width="1" stroke-dasharray="3 3"/>' +
    '<rect x="' + (W - 64) + '" y="2" width="62" height="18" rx="9" fill="#fff" stroke="#9fd4b8"/><text x="' + (W - 33) + '" y="14.5" text-anchor="middle" style="font-size:8px;font-weight:800;fill:#1f5c43">' + T('Meta') + ' ' + esc(semCent(Math.round(metaSem))) + '</text>' : '';
  var sm = '<div class="r3-c r3-sem">' + cab('<path d="M5 20V10M10 20V4M15 20v-7M20 20v-4"/>', T('Por semana'), 'semana') +
    '<svg viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">' + linhaMeta + barras + '</svg></div>';
  // mapa de calor
  var t = lim > 0 ? lim / N : (function () { var p = dd.filter(function (h) { return h.val > 0; }); return p.length ? p.reduce(function (a, h) { return a + h.val; }, 0) / p.length : 0; })();
  var modoSem = S.relHeat === 'sem', cl = function (v, ref) { return !(v > 0) ? '' : v <= ref * 0.75 ? 'lo' : v <= ref * 1.5 ? 'me' : 'hi'; };
  var celulas = '', d0 = dd.length ? dd[0].dow : 0;
  for (var j = 0; j < d0; j++) celulas += '<div class="fo"></div>';
  dd.forEach(function (h, i) {
    var c = modoSem ? cl(sems[Math.floor(i / 7)].v, metaSem > 0 ? metaSem * sems[Math.floor(i / 7)].n / 7 : t * 7) : cl(h.val, t);
    celulas += '<div class="' + c + (h.date === hj ? ' hj' : '') + '">' + h.day + '</div>';
  });
  var maior = TT.lista.filter(function (l) { return l.cat !== PARC; }).sort(function (a, b) { return b.valor - a.valor; })[0];
  var heat = '<div class="r3-c full"><div style="display:flex;align-items:center;gap:8px;padding-bottom:8px">' +
      '<span class="r3-ch" style="padding:0;cursor:default">' + SV('<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/>') + '<span>' + T('Mapa de gastos') + '</span></span>' +
      '<div class="r3-tog"><button type="button" class="' + (!modoSem ? 'on' : '') + '" data-r3heat="dia">' + T('Dia') + '</button><button type="button" class="' + (modoSem ? 'on' : '') + '" data-r3heat="sem">' + T('Semana') + '</button></div></div>' +
    '<div class="r3-heat"><div class="r3-cal"><div class="dw">' + DIAS_C.map(function (x) { return '<div>' + esc(x.slice(0, 3)) + '</div>'; }).join('') + '</div><div class="gr">' + celulas + '</div></div>' +
      '<div class="r3-side">' + (maior ? '<b>' + semCent(Math.round(maior.valor)) + '</b><small>' + T('Maior gasto') + '<br>' + esc(descLanc(maior)) + ' · ' + esc(diaMes(maior.data)) + '</small>' : '<small>' + T('Sem gastos') + '</small>') +
        '<div class="lg"><div><i style="background:#f6b3b0"></i>' + T('Alto') + '</div><div><i style="background:#fde3a7"></i>' + T('Médio') + '</div><div><i style="background:#c9ecd5"></i>' + T('Baixo') + '</div><div><i style="background:#eceff1"></i>' + T('Sem gasto') + '</div></div></div></div></div>';
  var html = '<div id="r3-corpo">' + hero + '<div class="r3-g2">' + don + cts + '</div><div class="r3-g2">' + t5 + sm + '</div>' + heat + '</div>';
  setTimeout(function () {
    var c = $('r3-corpo'); if (!c) return;
    c.onclick = function (e) {
      var h = e.target.closest && e.target.closest('[data-r3heat]'); if (h) { S.relHeat = h.dataset.r3heat; renderizarRelatorio(); return; }
      var ca = e.target.closest && e.target.closest('[data-r3cat]');
      if (ca) { S.histCat = ca.getAttribute('data-r3cat'); S.histVista = 'lista'; S.histCartao = null; irPara('historico'); return; }
      var g = e.target.closest && e.target.closest('[data-r3go]');
      if (g) { if (g.dataset.r3go === 'historico') { S.histCat = ''; S.histVista = usaCartoes() ? 'cartoes' : 'lista'; } irPara(g.dataset.r3go); }
    };
  }, 0);
  return html;
}
function pdfRel3() {
  var c = $('r3-corpo'), st = $('st-r3'); if (!c || !st) return;
  var per = getPer('rel'), tit = T('Relatório') + ' ' + (per ? formatarData(per.inicio) + ' → ' + formatarData(per.fim) : '');
  abrirFolha(tit, '<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;padding:14px;background:#eef5f0;font-family:-apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;color:#13261d}h1{font-size:18px;margin:0 0 12px}' + st.textContent + '</style></head><body><h1>' + esc(S.cfg.nome || 'MinhaCasa') + ' · ' + esc(tit) + '</h1>' + c.outerHTML.replace(/ id="r3-corpo"/, '') + '</body></html>');
}
// ═════════════════════════ POR CATEGORIA ═════════════════════════
function renderizarRelcat() {
  var abas = COM_PARCELADOS ? todasCats().concat([{ id: '_planos', emoji: '📊', nome: T('Planos'), cor: '#7c3aed' }]) : todasCats();
  // Só aparecem as categorias com gasto no período escolhido (14/11/2026)
  var perAbas = getPer('relcat');
  if (perAbas) {
    var comGasto = {}, todosL = lancamentos();
    lancamentosPeriodo(todosL, perAbas).forEach(function (l) { comGasto[l.cat] = true; });
    if (todosL.some(function (l) { return l.parcela; })) comGasto[PARC] = true;
    abas = abas.filter(function (a) { return a.id === '_planos' || comGasto[a.id]; });
    if (!abas.length || (abas.length === 1 && abas[0].id === '_planos' && S.rcCat !== '_planos')) {
      $('relcat-tabs').innerHTML = abas.length ? '<button class="relcat-tab" data-rc="_planos">📊<br>Planos</button>' : '';
      $('relcat-per-card').style.display = '';
      $('corpo-relcat').innerHTML = T('<div class="vazio">📭 Nenhum gasto neste período</div>');
      return;
    }
  }
  if (!S.rcCat || !abas.some(function (a) { return a.id === S.rcCat; })) S.rcCat = abas[0].id;
  $('relcat-tabs').innerHTML = abas.map(function (a) {
    var on = a.id === S.rcCat;
    // 03/12/2026: fichas no estilo novo, com o ícone de traço; a escolhida em verde
    return '<button class="relcat-tab' + (on ? ' ativo' : '') + '" data-rc="' + a.id + '"><span class="rt-ic" style="color:' + (on ? '#fff' : a.cor) + '">' + icoCat(nomeVis(a), a.emoji, '') + '</span>' + esc(nomeVis(a)) + '</button>';
  }).join('');
  var el = $('corpo-relcat');
  $('relcat-per-card').style.display = S.rcCat === '_planos' ? 'none' : '';
  if (S.rcCat === '_planos') { el.innerHTML = renderizarPlanos(); return; }
  var per = getPer('relcat');
  if (!per) { el.innerHTML = T('<div class="vazio">Selecione as datas do período</div>'); return; }
  var c = catPorId(S.rcCat), cor = c.cor, orc = +c.orc || 0, todos = lancamentos(), lista, total;
  if (c.id === PARC) {
    var ult = {};
    todos.forEach(function (l) { if (l.parcela) { var g = l.parcela.grupoId; if (!ult[g] || l.data > ult[g].data) ult[g] = l; } });
    lista = Object.keys(ult).map(function (g) { return ult[g]; });
    total = calcularMensalParcelados(todos);
  } else {
    lista = lancamentosPeriodo(todos, per).filter(function (l) { return l.cat === c.id; });
    total = lista.reduce(function (s, l) { return s + l.valor; }, 0);
  }
  lista.sort(function (a, b) { return b.data.localeCompare(a.data); });
  if (!lista.length) { el.innerHTML = T('<div class="vazio">📭 Nenhum lançamento neste período</div>'); return; }
  var subTots = {};
  lista.forEach(function (l) { var k = c.id === PARC ? descLanc(l) : (nomeSub(l.cat, l.sub) || '—'); subTots[k] = (subTots[k] || 0) + l.valor; });
  var subKeys = Object.keys(subTots).sort(function (a, b) { return subTots[b] - subTots[a]; }), maxSub = subKeys.length ? subTots[subKeys[0]] : 1;
  var porDia = {};
  lista.forEach(function (l) { porDia[l.data] = (porDia[l.data] || 0) + l.valor; });
  var diasCom = Object.keys(porDia).filter(function (d) { return porDia[d] > 0; }).length, mediaDia = diasCom ? total / diasCom : 0;
  var nCompras = lista.filter(function (l) { return l.valor > 0; }).length;
  var maior = lista.reduce(function (m, l) { return l.valor > (m.valor || 0) ? l : m; }, {});
  var pctOrc = orc > 0 ? Math.max(0, Math.min(total / orc * 100, 100)) : 0, corB = total > orc && orc > 0 ? '#f44336' : pctOrc >= 80 ? '#ff9800' : cor;
  var hero = '<div class="card" style="margin-bottom:10px"><div class="relcat-hero"><div class="relcat-hero-val" style="color:' + cor + '">' + formatar(total) + '</div>' +
    '<div class="relcat-hero-sub">' + (c.id === PARC ? lista.length + T(' planos · compromisso mensal') : lista.length + T(' lançamentos · ') + formatarData(per.inicio) + ' → ' + formatarData(per.fim)) + '</div></div>' +
    (orc > 0 ? '<div class="orc-barra-fundo" style="height:10px;margin-top:8px"><div class="orc-barra-fill" style="width:' + pctOrc.toFixed(1) + '%;background:' + corB + '"></div></div>' +
      T('<div class="relcat-orc-row"><span style="color:#6b7280">Orçado: ') + formatar(orc) + '</span><span style="color:' + corB + ';font-weight:800">' + pctOrc.toFixed(1) + T('% utilizado') + '</span>' +
      '<span style="color:' + (total > orc ? '#f44336' : '#43a047') + ';font-weight:700">' + (total > orc ? T('Excedeu ') : T('Sobra ')) + formatar(Math.abs(orc - total)) + '</span></div>' : '') + '</div>';
  var stats = '<div class="relcat-stats">' +
    '<div class="relcat-stat"><div class="relcat-stat-val" style="color:' + cor + '">' + formatar(mediaDia) + T('</div><div class="relcat-stat-lbl">Média por dia c/ gasto</div></div>') +
    '<div class="relcat-stat"><div class="relcat-stat-val" style="color:#374151">' + diasCom + T('</div><div class="relcat-stat-lbl">Dias com gasto</div></div>') +
    (maior.valor ? '<div class="relcat-stat"><div class="relcat-stat-val" style="color:#e53935">' + formatar(maior.valor) + T('</div><div class="relcat-stat-lbl">Maior gasto · ') + formatarData(maior.data) + '</div></div>' : '') +
    '<div class="relcat-stat"><div class="relcat-stat-val" style="color:#374151">' + (nCompras ? formatar(total / nCompras) : '—') + T('</div><div class="relcat-stat-lbl">Média por compra</div></div></div>');
  var subs = '<div class="card" style="margin-bottom:10px"><div class="card-titulo">' + (c.id === PARC ? T('Por Plano') : T('Por Subcategoria')) + '</div>' + subKeys.map(function (k) {
    var v = subTots[k];
    return '<div class="relcat-sub-row"><div class="relcat-sub-nome">' + esc(k) + '</div><div class="relcat-sub-bar-wrap"><div class="relcat-sub-bar-fill" style="width:' + (v / maxSub * 100).toFixed(1) + '%;background:' + cor + '"></div></div>' +
      '<div class="relcat-sub-val" style="color:' + cor + '">' + formatar(v) + '</div><div class="relcat-sub-pct">' + (total > 0 ? (v / total * 100).toFixed(0) : 0) + '%</div></div>';
  }).join('') + '</div>';
  var pm = buildPagasMap(todos);
  var acoes = '<div class="card" style="display:flex;gap:10px;margin-bottom:10px">' +
    '<button style="flex:1;padding:13px 8px;border:none;border-radius:14px;font-size:14px;font-weight:700;cursor:pointer;background:' + cor + ';color:#fff;font-family:inherit" id="rc-pdf">🖨️ PDF</button>' +
    '<button style="flex:1;padding:13px 8px;border:none;border-radius:14px;font-size:14px;font-weight:700;cursor:pointer;background:#25d366;color:#fff;font-family:inherit" id="rc-wa">📱 WhatsApp</button></div>';
  var lst = T('<div class="card"><div class="card-titulo">Lançamentos (') + lista.length + ')</div>' + lista.map(function (l) { return linhaLanc(l, pm, true); }).join('') + '</div>';
  el.innerHTML = hero + stats + subs + acoes + lst;
  $('rc-wa').onclick = function () {
    var msg = c.emoji + ' *' + nomeVis(c).toUpperCase() + '* — ' + formatarData(per.inicio) + ' → ' + formatarData(per.fim) + '\n━━━━━━━━━━━━━━━━\n';
    subKeys.forEach(function (k) { msg += '• ' + k + ': ' + formatar(subTots[k]) + '\n'; });
    msg += '━━━━━━━━━━━━━━━━\n💰 *Total: ' + formatar(total) + '*' + (orc ? T(' / orçado ') + formatar(orc) : '') + T('\n\n_Enviado via MinhaCasa™_');
    compartilharTexto(msg);
  };
  $('rc-pdf').onclick = function () {
    abrirImpressao(T('MinhaCasa — ') + nomeVis(c), '<h1>' + esc(c.emoji + ' ' + nomeVis(c)) + '</h1><div class="sub">' + formatarData(per.inicio) + ' → ' + formatarData(per.fim) + ' · ' + lista.length + T(' lançamentos</div>') +
      '<table>' + subKeys.map(function (k) { return '<tr><td>' + esc(k) + '</td><td class="v">' + formatar(subTots[k]) + '</td></tr>'; }).join('') + '</table>' +
      T('<h3 style="margin-top:20px">Lançamentos</h3><table>') + lista.map(function (l) { return '<tr><td>' + formatarData(l.data) + '</td><td>' + esc(descLanc(l)) + '</td><td class="v">' + formatar(l.valor) + '</td></tr>'; }).join('') + '</table>' +
      T('<div class="tot">Total: ') + formatar(total) + (orc ? T(' · Orçado: ') + formatar(orc) : '') + '</div>');
  };
}
function renderizarPlanos() {
  var planos = planosAtivos(lancamentos()).sort(function (a, b) { return (a.quitado - b.quitado) || b.valorParc - a.valorParc; });
  if (!planos.length) return T('<div class="vazio">📦 Nenhum parcelamento.<br>Ao registrar um gasto, toque em <b>À vista</b> para parcelar.</div>');
  return planos.map(function (p) {
    var pct = p.total ? p.pagas / p.total * 100 : 0, restante = (p.total - p.pagas) * p.valorParc;
    var nums = '';
    for (var n = 1; n <= p.total; n++) nums += '<span class="parc-num ' + (n <= p.pagas ? 'parc-num-paga' : p.lancs[n] ? 'parc-num-futura' : 'parc-num-ausente') + '">' + n + '</span>';
    return '<div class="parc-grupo-card"><div class="parc-grupo-hdr"><div><div class="parc-grupo-desc">' + esc(p.desc) + (p.quitado ? ' ✅' : '') + '</div>' +
      '<div class="parc-grupo-sub">' + p.pagas + '/' + p.total + T(' pagas · ') + formatar(p.valorParc) + T('/mês') + (p.valorTotal ? ' · total ' + formatar(p.valorTotal) : '') + '</div></div>' +
      '<div class="parc-grupo-val">' + (p.quitado ? T('Quitado') : formatar(restante)) + '</div></div>' +
      '<div class="parc-barra-wrap"><div class="parc-barra-fill" style="width:' + pct.toFixed(1) + '%"></div></div>' +
      '<div class="parc-numeros">' + nums + '</div>' +
      (!p.quitado ? '<button class="aj-btn perigo" style="margin-top:10px" data-cancelar-plano="' + p.gid + T('">Cancelar parcelas futuras</button>') : '') + '</div>';
  }).join('');
}
function cancelarPlano(gid) {
  var hj = hoje(), fut = lancamentos().filter(function (l) { return l.parcela && l.parcela.grupoId === gid && l.data > hj; });
  if (!fut.length) { mostrarToast('ℹ️', T('Não há parcelas futuras')); return; }
  if (!confirm(T('Excluir ') + fut.length + T(' parcela(s) futura(s) deste plano? As já pagas ficam no histórico.'))) return;
  apagar(fut.map(function (l) { return l.id; }));
}

// ═════════════════════════ PROJEÇÃO PELA FREQUÊNCIA (16/11/2026) ═════════════════════════
// Em vez de "gasto por dia × dias do período": para cada lugar (subcategoria ou
// descrição), quantas vezes você vai por período e quanto gasta por ida, nos
// períodos anteriores do mesmo tamanho (até 6). Nos dias que faltam conta o MENOR entre
//   • frequência × (dias que faltam ÷ dias do período)  (o ritmo normal) e
//   • frequência − idas que já fez neste período        (o que falta para o normal).
// Ex.: Costco 2×/período e já foi 2× → não conta mais nenhuma ida.
// Compra sem histórico não é repetida. Sem histórico nenhum, usa o ritmo por dia.
// nome comparável: sem acento, emoji, espaço ou apóstrofo (McDonald's = McDonalds = Mc Donalds) (16/11/2026)
var _normC = {};
function normNome(t) {
  t = String(t || ''); if (Object.prototype.hasOwnProperty.call(_normC, t)) return _normC[t];
  var n = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (t.length < 200) _normC[t] = n;
  return n;
}
// ── Nomes de lojas padronizados (20/11/2026) ──
// "Walmart", "walmart" e "Wal Mart" são a mesma loja: o app mostra, agrupa e salva uma grafia só, a mais usada
// (empate: ver abaixo). Os lançamentos antigos só mudam pelo "Juntar nomes iguais".
function grafiasLojas(exceto) {
  var g = {}, usoSub = {};
  var conta = function (d, ts, sub) {
    var k = normNome(d); if (!k) return;
    var x = g[k] || (g[k] = { k: k, sp: {}, n: 0, ts: 0 });
    var e = x.sp[d] || (x.sp[d] = { nome: d, n: 0, ts: 0, subs: [] });
    e.n += sub ? sub.n : 1; x.n += sub ? sub.n : 1; if (ts > e.ts) e.ts = ts; if (ts > x.ts) x.ts = ts;
    if (sub) e.subs.push(sub);
  };
  Object.keys(S.raw || {}).forEach(function (id) {
    var r = S.raw[id]; if (!r || id === exceto || r.t === 'receita') return;
    if (r.c && r.s && !r.d) { var q = r.c + '|' + r.s; usoSub[q] = (usoSub[q] || 0) + 1; }
    if (!r.d) return;
    conta(String(r.d).trim(), +r.ts || 0);
  });
  // subcategorias também são nomes de loja (ex.: "Walmart" em Supermercado e "walmart" digitado em Pets) (20/11/2026)
  catsComuns().forEach(function (c) {
    (c.subs || []).forEach(function (sb) { var nm = String(sb.nome || '').trim(); if (nm) conta(nm, 0, { cat: c.id, sub: sb.id, n: usoSub[c.id + '|' + sb.id] || 0 }); });
  });
  Object.keys(g).forEach(function (k) { if (!g[k].n && !Object.keys(g[k].sp).some(function (d) { return g[k].sp[d].subs.length; })) delete g[k]; });
  // empate: sem emoji/símbolo, não tudo em maiúsculas, mais palavras com inicial maiúscula
  var simb = function (t) { return /[^\p{L}\p{N}\s.,'’&\/()+-]/u.test(t) ? 1 : 0; };
  var caps = function (t) { return /\p{Lu}/u.test(t) && t === t.toUpperCase() && /\p{L}{2}/u.test(t) ? 1 : 0; };
  var ini = function (t) { return (t.match(/(^|\s)\p{Lu}/gu) || []).length; };
  Object.keys(g).forEach(function (k) {
    var x = g[k];
    x.lista = Object.keys(x.sp).map(function (n) { return x.sp[n]; }).sort(function (a, b) { return b.n - a.n || simb(a.nome) - simb(b.nome) || caps(a.nome) - caps(b.nome) || ini(b.nome) - ini(a.nome) || b.ts - a.ts; });
    x.nome = x.lista[0].nome;
  });
  return g;
}
function lojaPadrao(d, G) {
  if (!d) return '';
  var t = String(d).trim(), x = (G || grafiasLojas())[normNome(t)];
  return x ? x.nome : t;
}
// distância de edição (para "Você quis dizer…?")
function distNomes(a, b) {
  if (a === b) return 0;
  var p = [], i, j; for (j = 0; j <= b.length; j++) p[j] = j;
  for (i = 1; i <= a.length; i++) {
    var ant = p[0], c; p[0] = i;
    for (j = 1; j <= b.length; j++) { c = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, ant + (a[i - 1] === b[j - 1] ? 0 : 1)); ant = c; }
  }
  return p[b.length];
}
var _descSug = [];
function atualizarSugDesc() {
  var el = $('desc-sug'); if (!el) return;
  var campo = $('inp-desc'), v = campo.value.trim(), k = normNome(v), html = '';
  _descSug = [];
  if (k.length >= 2) {
    var G = grafiasLojas(S.add && S.add.editId), todos = Object.keys(G).map(function (x) { return G[x]; }).filter(function (x) { return x.nome.length <= 60; });
    var ordem = function (a, b) { return b.n - a.n || b.ts - a.ts; };
    var ex = G[k];
    if (ex) {
      if (ex.nome !== v) { _descSug = [ex.nome]; html = '<div class="desc-sug-av">' + T('Já existe como <b>{n}</b>. Vai ser salvo assim.', { n: esc(ex.nome) }) + '</div>'; }
    } else {
      var pre = todos.filter(function (x) { return x.k.indexOf(k) === 0 || (k.length >= 3 && x.k.indexOf(k) > 0); }).sort(function (a, b) { return (b.k.indexOf(k) === 0) - (a.k.indexOf(k) === 0) || ordem(a, b); }).slice(0, 4);
      if (pre.length) {
        _descSug = pre.map(function (x) { return x.nome; });
        html = '<div class="desc-sug-lst">' + pre.map(function (x, i) { return '<button type="button" class="desc-sug-chip" data-descsug="' + i + '">' + esc(x.nome) + '</button>'; }).join('') + '</div>';
      } else if (k.length >= 4) {
        var lim = k.length <= 6 ? 1 : 2;
        var par = todos.filter(function (x) { return x.k.length >= 4 && Math.abs(x.k.length - k.length) <= lim && distNomes(x.k, k) <= lim; }).sort(ordem)[0];
        if (par) { _descSug = [par.nome]; html = '<div class="desc-sug-dq">' + T('Você quis dizer <b>{n}</b>?', { n: esc(par.nome) }) + ' <button type="button" class="desc-sug-chip" data-descsug="0">' + T('Sim, usar') + '</button></div>'; }
      }
    }
  }
  el.innerHTML = html;
}
function lugarDe(l) {
  var nome = nomeSub(l.cat, l.sub) || (l.desc ? String(l.desc).trim() : '') || NOME(l.cat);
  return { chave: l.cat + '|' + (normNome(nome) || nome.toLowerCase()), nome: nome };
}
function periodosAnteriores(p, qtd) {
  var N = diasEntre(p.inicio, p.fim) + 1, mensal = N >= 28 && N <= 31, out = [];
  for (var j = 1; j <= qtd; j++) {
    var ini, fim;
    if (mensal) { ini = addMeses(p.inicio, -j); var prox = addMeses(p.inicio, -j + 1), d = dataObj(prox); d.setDate(d.getDate() - 1); fim = isoDe(d); }
    else { var a = dataObj(p.inicio); a.setDate(a.getDate() - N * j); ini = isoDe(a); var b = dataObj(ini); b.setDate(b.getDate() + N - 1); fim = isoDe(b); }
    out.push({ inicio: ini, fim: fim });
  }
  return out;
}
// Incerteza da projeção (01/12/2026): o valor por ida é a média sem os exageros (idas acima de Q3 + 1,5×IQR
// contam pelo teto, a partir de 4 idas) e a faixa vem de duas variações: quantas idas vão acontecer (Poisson:
// variância = número esperado de idas) e quanto custa cada ida (variância entre as idas). Soma das variâncias
// dos lugares → desvio padrão do que ainda vai entrar → faixa de 80% (± 1,28 desvio).
function estatIdas(vals) {
  var n = vals.length; if (!n) return { t: 0, m2: 0, cv: null };
  var v = vals.slice().sort(function (a, b) { return a - b; });
  if (n >= 4) {
    var q = function (p) { var i = (n - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return v[lo] + (v[hi] - v[lo]) * (i - lo); };
    var teto = q(0.75) + 1.5 * (q(0.75) - q(0.25)); v = v.map(function (x) { return Math.min(x, teto); });
  }
  var mu = v.reduce(function (a, b) { return a + b; }, 0) / n, m2 = v.reduce(function (a, b) { return a + b * b; }, 0) / n;
  var sd = n >= 2 ? Math.sqrt(Math.max(0, m2 - mu * mu) * n / (n - 1)) : null;
  return { t: mu, m2: m2, cv: sd !== null && mu > 0 ? sd / mu : null };
}
function faixaProj(lugares, gasto, nHist) {
  var cvs = lugares.map(function (s) { return s.est && s.est.cv; }).filter(function (c) { return c !== null && c !== undefined; }).sort(function (a, b) { return a - b; });
  var cvP = cvs.length ? cvs[Math.floor(cvs.length / 2)] : 0.5, vari = 0, aindaVem = 0;
  lugares.forEach(function (s) {
    aindaVem += s.esperV || 0; if (!(s.esperN > 0) || !s.ticket) return;
    var cv = s.est && s.est.cv !== null && s.est.cv !== undefined ? s.est.cv : cvP;
    vari += s.esperN * s.ticket * s.ticket * (1 + cv * cv);
  });
  var sd = Math.sqrt(vari), fim = gasto + aindaVem;
  return { sd: sd, baixo: Math.max(gasto, fim - 1.2816 * sd), alto: fim + 1.2816 * sd, conf: nHist >= 6 ? 'alta' : nHist >= 3 ? 'media' : 'baixa' };
}
function projecaoFreq(p) {
  var todos = lancamentos().filter(function (l) { return l.cat !== PARC && l.data; }), hj = hoje();
  var N = diasEntre(p.inicio, p.fim) + 1;
  var ate = hj < p.fim ? hj : p.fim;
  var passados = hj < p.inicio ? 0 : diasEntre(p.inicio, ate) + 1, rest = Math.max(0, N - passados);
  var prim = todos.reduce(function (m, l) { return l.data < m ? l.data : m; }, hj);
  // períodos anteriores com dados (para no primeiro de antes do 1º lançamento)
  var H = [];
  periodosAnteriores(p, 6).some(function (h) {
    if (h.fim < prim || diasEntre(h.inicio < prim ? prim : h.inicio, h.fim) + 1 < 0.8 * (diasEntre(h.inicio, h.fim) + 1)) return true;
    H.push(h); return false;
  });
  var m = {}, gasto = 0;
  function pega(l) { var g = lugarDe(l); if (!m[g.chave]) m[g.chave] = { chave: g.chave, nome: g.nome, cat: l.cat, nH: 0, vH: 0, n: 0, v: 0 }; return m[g.chave]; }
  // idas = DIAS em que comprou ali (várias peças no mesmo dia = 1 ida)
  H.forEach(function (h) { todos.forEach(function (l) { if (l.data < h.inicio || l.data > h.fim) return; var s = pega(l); s.vH += l.valor; s.dH = s.dH || {}; if (l.valor > 0 && !(l.data in s.dH)) s.nH++; s.dH[l.data] = (s.dH[l.data] || 0) + l.valor; }); });
  todos.forEach(function (l) { if (l.data < p.inicio || l.data > ate) return; var s = pega(l); s.v += l.valor; gasto += l.valor; s.dA = s.dA || {}; if (l.valor > 0 && !s.dA[l.data]) { s.dA[l.data] = 1; s.n++; } });
  var R = { gasto: gasto, aindaVem: 0, cat: {}, lugares: [], nHist: H.length, linear: !H.length, rest: rest, passados: passados, N: N };
  Object.keys(m).forEach(function (k) {
    var s = m[k];
    if (R.linear) { s.freq = 0; s.ticket = s.n ? s.v / s.n : 0; s.esperV = passados ? s.v * rest / passados : 0; s.esperN = s.ticket ? s.esperV / s.ticket : 0; }
    else { s.est = estatIdas(Object.keys(s.dH || {}).map(function (d) { return s.dH[d]; }).filter(function (x) { return x > 0; })); s.freq = s.nH / H.length; s.ticket = s.nH ? s.est.t : 0; s.esperN = Math.min(s.freq * rest / N, Math.max(0, s.freq - s.n)); s.esperV = s.esperN * s.ticket; }
    R.aindaVem += s.esperV; R.cat[s.cat] = (R.cat[s.cat] || 0) + s.esperV; R.lugares.push(s);
  });
  R.lugares.sort(function (a, b) { return b.esperV - a.esperV; });
  R.final = gasto + R.aindaVem;
  R.faixa = faixaProj(R.lugares, gasto, H.length);
  return R;
}
// frequência em número inteiro ("17 vezes", "1 vez", "menos de 1 vez") e idas nos dias que faltam (16/11/2026)
function nVezes(n) { return n === 1 ? T('1 vez') : T('{n} vezes', { n: n }); }
function nDias(n) { return n === 1 ? T('1 dia') : T('{n} dias', { n: n }); }
function vezesF(x) { x = +x || 0; var r = Math.round(x); return x < 0.75 ? T('menos de 1 vez') : nVezes(r); }
function idasFaltamF(e) {
  if (e < 0.95) return T('talvez 1 ({p}% de chance)', { p: Math.round(e * 100) });
  var r = Math.round(e); return Math.abs(e - r) < 0.25 ? T('cerca de {vezes}', { vezes: nVezes(r) }) : T('{a} a {b} vezes', { a: Math.floor(e), b: Math.ceil(e) });
}

// ═════════════════════════ PROJEÇÃO ═════════════════════════
function atualizarProjecao() {
  var p = getPer('proj');
  if (COM_PARCELADOS) { renderizarTermometroDivida(); renderizarProjecaoParcelados(); }
  else { $('proj-termometro').innerHTML = ''; $('proj-parcelados').innerHTML = ''; }
  var lim = baseDisponivel();
  $('proj-sem-limite').style.display = lim > 0 ? 'none' : '';
  $('proj-conteudo').style.display = lim > 0 && p ? '' : 'none';
  if (!p || lim <= 0) { $('proj-subtitle').textContent = '—'; $('proj-badge').textContent = ''; $('proj-badge').className = 'proj-badge'; return; }
  var TT = totaisPeriodo(p), hj = hoje(), gasto = TT.comum;
  var totalDias = Math.max(1, diasEntre(p.inicio, p.fim) + 1);
  var passados = Math.min(totalDias, Math.max(1, diasEntre(p.inicio, hj) + 1)), restantes = Math.max(0, totalDias - passados);
  var PF = projecaoFreq(p);
  var realDia = gasto / passados, projFinal = hj > p.fim ? gasto : gasto + PF.aindaVem, orcRest = lim - gasto;
  var metaDia = restantes > 0 ? Math.max(0, orcRest) / restantes : 0, desvio = realDia - metaDia;
  var pctTempo = passados / totalDias * 100, pctGasto = Math.min(120, gasto / lim * 100);
  function fmtD(v) { return formatar(Math.abs(v)); }
  $('proj-subtitle').textContent = T('Limite ') + formatar(lim) + T(' · Gasto: ') + formatar(gasto) + T(' · Livre ') + formatar(lim - gasto);
  var badge = $('proj-badge');
  if (projFinal > lim) { badge.textContent = T('⚠️ Vai exceder'); badge.className = 'proj-badge over'; }
  else if (desvio > metaDia * 0.15) { badge.textContent = '📈 Acima'; badge.className = 'proj-badge warn'; }
  else { badge.textContent = T('✅ No controle'); badge.className = 'proj-badge ok'; }
  $('proj-padrao').textContent = orcRest <= 0 ? formatar(0) : fmtD(metaDia);
  $('proj-padrao').nextElementSibling.textContent = orcRest <= 0 ? T('limite já passado') : T('meta/dia restante');
  $('proj-real').textContent = fmtD(realDia);
  $('proj-desvio').textContent = (desvio >= 0 ? '+' : '−') + fmtD(desvio);
  $('proj-desvio').style.color = desvio > 0 ? '#f87171' : '#4ade80';
  $('proj-desvio-sub').textContent = desvio > 0 ? T('acima/dia') : T('abaixo/dia');
  $('proj-btempo').style.width = pctTempo.toFixed(1) + '%';
  $('proj-ptempo').textContent = Math.round(pctTempo) + '%';
  var corG = pctGasto > 100 ? '#f87171' : pctGasto > 85 ? '#fbbf24' : '#4ade80';
  $('proj-bgasto').style.width = Math.min(100, pctGasto).toFixed(1) + '%'; $('proj-bgasto').style.background = corG;
  $('proj-pgasto').textContent = Math.round(pctGasto) + '%'; $('proj-pgasto').style.color = corG;
  var sa = lim - gasto;
  $('proj-saldo-atual').textContent = (sa >= 0 ? '+ ' : '− ') + formatar(Math.abs(sa)); $('proj-saldo-atual').style.color = sa >= 0 ? '#4ade80' : '#f87171';
  $('proj-saldo-atual-sub').textContent = sa >= 0 ? T('disponível') : T('acima do limite');
  var sf = lim - projFinal;
  $('proj-final').textContent = (sf >= 0 ? '+ ' : '− ') + formatar(Math.abs(sf)); $('proj-final').style.color = sf >= 0 ? '#4ade80' : '#f87171';
  $('proj-final-sub').textContent = hj > p.fim ? (sf >= 0 ? T('sobrou') : T('excedeu')) : (sf >= 0 ? (PF.linear ? T('sobrando se mantiver o ritmo por dia') : T('sobrando pela sua frequência de compras')) : (PF.linear ? T('excedendo se mantiver o ritmo por dia') : T('excedendo pela sua frequência de compras')));
  renderizarFreqProjecao(PF, gasto, projFinal, lim, hj > p.fim);
  renderizarGraficoProjecao(TT, p, lim, hj, projFinal);
}
// o que ainda deve entrar e onde você foi mais vezes que o normal (16/11/2026)
function renderizarFreqProjecao(PF, gasto, projFinal, lim, acabou) {
  var el = $('proj-freq'); if (!el) return;
  var pv0 = $('pf-vem'); if (pv0) S.pfVemAberto = pv0.open;
  var pm0 = $('pf-mais'); if (pm0) S.pfMaisAberto = pm0.open;
  if (!$('st-pfv')) { var sv = document.createElement('style'); sv.id = 'st-pfv'; sv.textContent = '.pf-vem{margin-top:14px;border-top:1px solid rgba(255,255,255,.12);padding-top:10px}.pf-vem summary{list-style:none;display:flex;align-items:center;gap:10px;cursor:pointer;padding:6px 0;font-size:12px;font-weight:800;letter-spacing:.6px;text-transform:uppercase;opacity:.9}.pf-vem summary::-webkit-details-marker{display:none}.pf-vem summary span{flex:1;min-width:0}.pf-vem summary b{font-size:15px;letter-spacing:0;text-transform:none;white-space:nowrap}.pf-vem summary i{width:8px;height:8px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(45deg);transition:transform .2s;margin:0 4px 4px 0}.pf-vem[open] summary i{transform:rotate(225deg);margin-bottom:-2px}.pf-vem-aj{text-align:right;margin:-2px 0 4px}'; document.head.appendChild(sv); }
  if (!$('st-faixa')) { var st = document.createElement('style'); st.id = 'st-faixa'; st.textContent = '.proj-faixa{margin-top:10px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.08);font-size:13px;line-height:1.45}.proj-faixa small{display:block;opacity:.7;font-size:11.5px;margin-top:2px}.proj-conf{display:inline-block;margin-top:7px;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:700}.proj-conf-baixa{background:rgba(251,191,36,.18);color:#fcd34d}.proj-conf-media{background:rgba(96,165,250,.2);color:#9ed5b8}.proj-conf-alta{background:rgba(74,222,128,.18);color:#86efac}'; document.head.appendChild(st); }
  if (acabou) { el.innerHTML = ''; return; }
  var base = PF.linear ? T('no ritmo por dia (ainda não há período anterior para medir a sua frequência)') : PF.nHist === 1 ? T('pela sua frequência no período anterior') : T('pela sua frequência nos {n} períodos anteriores', { n: PF.nHist });
  var fecha = T('→ fecha em <b style="color:{cor}">{v}</b> ({p}% do limite).', { cor: projFinal > lim ? '#f87171' : '#4ade80', v: formatar(projFinal), p: Math.round(projFinal / lim * 100) });
  var h = '<div class="proj-freq-txt">' + (PF.rest > 0 ? T('Faltam <b>{dias}</b>.', { dias: nDias(PF.rest) }) + ' ' + (PF.aindaVem >= 1 ? T('Ainda devem entrar cerca de <b>{v}</b>, {base}', { v: formatar(PF.aindaVem), base: base }) : T('Não deve entrar mais nada, {base}', { base: base })) +
    ' ' + fecha : T('Último dia do período.')) + '</div>' +
    (PF.rest > 0 && !PF.linear && PF.faixa && PF.faixa.alto - PF.faixa.baixo >= 1 ? '<div class="proj-faixa"><div>' + T('Faixa provável: <b>{a}</b> a <b>{b}</b>', { a: formatar(PF.faixa.baixo), b: formatar(PF.faixa.alto) }) + aj('proj-faixa') + '</div>' +
      '<small>' + T('8 em cada 10 vezes o período fecha dentro dela.') + ' ' + (PF.faixa.alto > lim && PF.faixa.baixo <= lim ? T('O limite está dentro da faixa: dá para fechar dentro ou passar.') : PF.faixa.baixo > lim ? T('Até o fim mais baixo da faixa passa do limite.') : T('Mesmo o fim mais alto da faixa fica dentro do limite.')) + '</small>' +
      '<span class="proj-conf proj-conf-' + PF.faixa.conf + '">' + (PF.faixa.conf === 'alta' ? T('Confiança alta') : PF.faixa.conf === 'media' ? T('Confiança média') : T('Confiança baixa')) + ' · ' + (PF.nHist === 1 ? T('baseado em 1 período') : T('baseado em {n} períodos', { n: PF.nHist })) + '</span></div>' : '');
  if (!PF.linear) {
    var cont = {}; PF.lugares.forEach(function (s) { var k = s.nome.toLowerCase(); cont[k] = (cont[k] || 0) + 1; });
    var nomeL = function (s) { return '<b>' + esc(s.nome) + '</b>' + (cont[s.nome.toLowerCase()] > 1 ? ' <span style="opacity:.6;font-weight:400">(' + esc(NOME(s.cat)) + ')</span>' : ''); };
    var vem = PF.lugares.filter(function (s) { return s.esperV >= 5; }).slice(0, 5);
    if (PF.rest > 0 && vem.length) {
      var ex = vem.filter(function (s) { return s.esperN < 0.95; })[0];
      // 03/12/2026: fechado; abre com um toque (mostra só o título e o total)
      var somaVem = vem.reduce(function (a, s) { return a + (s.esperV || 0); }, 0);
      h += '<details class="pf-vem" id="pf-vem"' + (S.pfVemAberto ? ' open' : '') + '><summary><span>' + T('O que ainda deve entrar (pelo seu costume)') + '</span><b>' + formatar(somaVem) + '</b><i aria-hidden="true"></i></summary>' +
        '<div class="pf-vem-aj">' + aj('proj-vem') + '</div>' + vem.map(function (s) {
        return '<div class="proj-freq-row"><span>' + nomeL(s) + '<small>' + T('costuma ir {vezes} por período, {v} cada', { vezes: vezesF(s.freq), v: formatar(s.ticket) }) + ' · ' + T('neste período: {x}', { x: s.n ? nVezes(s.n) : T('nenhuma') }) + ' · ' + T('nos {dias} que faltam: {x}', { dias: nDias(PF.rest), x: idasFaltamF(s.esperN) }) + '</small></span><span>' + formatar(s.esperV) + '</span></div>'; }).join('') +
        '<div style="font-size:10.5px;opacity:.55;margin-top:6px;line-height:1.4">' + T('Conta só as idas que ainda cabem no seu costume.') + ' ' + (ex ? T('Quando é menos de uma ida, entra só a parte da chance: {nome} tem {p}% de chance × {t} ≈ {v}.', { nome: esc(ex.nome), p: Math.round(ex.esperN * 100), t: formatar(ex.ticket), v: formatar(ex.esperV) }) + ' ' : '') + T('Se você não for, fecha abaixo disso.') + '</div>' + '</details>';
    }
    var mais = PF.lugares.filter(function (s) { return s.n >= 2 && s.n >= s.freq + 1; }).map(function (s) { s.extraV = s.v - s.freq * s.ticket; return s; })
      .filter(function (s) { return s.extraV >= 10; }).sort(function (a, b) { return b.extraV - a.extraV; }).slice(0, 5);
    // 03/12/2026: também fechado; abre com um toque
    var somaMais = mais.reduce(function (a, s) { return a + s.extraV; }, 0);
    if (mais.length) h += '<details class="pf-vem" id="pf-mais"' + (S.pfMaisAberto ? ' open' : '') + '><summary><span>' + T('Neste período você foi mais vezes que de costume') + '</span><b style="color:#f87171">+ ' + formatar(somaMais) + '</b><i aria-hidden="true"></i></summary><div class="pf-vem-aj">' + aj('proj-mais') + '</div>' + mais.map(function (s) {
      return '<div class="proj-freq-row"><span>' + nomeL(s) + '<small>' + T('{vezes}, {v} · você costuma ir {f} por período', { vezes: nVezes(s.n), v: formatar(s.v), f: vezesF(s.freq) }) + '</small></span><span style="color:#f87171">+ ' + formatar(s.extraV) + '</span></div>'; }).join('') + '</details>';
    var novos = PF.lugares.filter(function (s) { return !s.nH && s.v >= 50; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 4);
    if (novos.length) h += T('<div class="proj-freq-tit">Gastos que não aparecem antes (não projetados de novo)') + aj('proj-novos') + '</div>' + novos.map(function (s) {
      return '<div class="proj-freq-row"><span>' + nomeL(s) + '</span><span>' + formatar(s.v) + '</span></div>'; }).join('');
  }
  el.innerHTML = h;
}
function renderizarGraficoProjecao(TT, p, lim, hj, projFinal) {
  var dias = [];
  for (var d = p.inicio; d <= p.fim; d = proxDia(d)) { dias.push(d); if (dias.length > 400) break; }
  var N = dias.length, acum = 0;
  var cumReal = dias.map(function (dt) { if (dt <= hj) { acum += TT.porDia[dt] || 0; return acum; } return null; });
  var cumOrc = dias.map(function (dt, i) { return lim * (i + 1) / N; });
  var maxY = Math.max(lim * 1.08, acum * 1.08, (projFinal || 0) * 1.08, 1), todayIdx = dias.indexOf(hj);
  var W = 320, H = 190, pL = 46, pR = 14, pT = 14, pB = 28, cW = W - pL - pR, cH = H - pT - pB;
  function xp(i) { return pL + (N > 1 ? i / (N - 1) * cW : cW / 2); }
  function yp(v) { return pT + cH - (v / maxY * cH); }
  function fmtY(v) { return v >= 1000 ? '$' + (v / 1000).toFixed(1) + 'k' : '$' + Math.round(v); }
  var orcPath = dias.map(function (dt, i) { return (i ? 'L' : 'M') + xp(i).toFixed(1) + ',' + yp(cumOrc[i]).toFixed(1); }).join(' ');
  var pts = cumReal.map(function (v, i) { return v !== null ? { x: xp(i), y: yp(v) } : null; }).filter(Boolean);
  var realPath = pts.map(function (pt, i) { return (i ? 'L' : 'M') + pt.x.toFixed(1) + ',' + pt.y.toFixed(1); }).join(' ');
  var area = pts.length ? realPath + ' L' + pts[pts.length - 1].x.toFixed(1) + ',' + (pT + cH) + ' L' + pL + ',' + (pT + cH) + ' Z' : '';
  var corR = acum <= lim ? '#4ade80' : '#f87171', corA = acum <= lim ? 'rgba(74,222,128,.12)' : 'rgba(248,113,113,.12)';
  var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;display:block">' +
    [0, lim / 2, lim].map(function (v) { var y = yp(v).toFixed(1); return '<line x1="' + pL + '" y1="' + y + '" x2="' + (W - pR) + '" y2="' + y + '" stroke="rgba(255,255,255,.08)"/><text x="' + (pL - 5) + '" y="' + (+y + 3.5) + '" text-anchor="end" font-size="8.5" fill="rgba(255,255,255,.4)" font-family="system-ui,sans-serif">' + fmtY(v) + '</text>'; }).join('') +
    '<line x1="' + pL + '" y1="' + yp(lim).toFixed(1) + '" x2="' + (W - pR) + '" y2="' + yp(lim).toFixed(1) + '" stroke="#fbbf24" stroke-dasharray="3,3" opacity=".6"/>' +
    (area ? '<path d="' + area + '" fill="' + corA + '"/>' : '') +
    '<path d="' + orcPath + '" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1.5" stroke-dasharray="5,3"/>' +
    (realPath ? '<path d="' + realPath + '" fill="none" stroke="' + corR + '" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' : '') +
    (todayIdx >= 0 && todayIdx < N - 1 && projFinal > 0 ? '<line x1="' + xp(todayIdx).toFixed(1) + '" y1="' + yp(cumReal[todayIdx]).toFixed(1) + '" x2="' + xp(N - 1).toFixed(1) + '" y2="' + yp(projFinal).toFixed(1) + '" stroke="' + (projFinal > lim ? '#f87171' : '#4ade80') + '" stroke-width="1.8" stroke-dasharray="4,3" opacity=".8"/><circle cx="' + xp(N - 1).toFixed(1) + '" cy="' + yp(projFinal).toFixed(1) + '" r="3" fill="' + (projFinal > lim ? '#f87171' : '#4ade80') + '"/>' : '') +
    (todayIdx >= 0 ? '<line x1="' + xp(todayIdx).toFixed(1) + '" y1="' + pT + '" x2="' + xp(todayIdx).toFixed(1) + '" y2="' + (pT + cH) + '" stroke="rgba(255,255,255,.2)" stroke-dasharray="3,3"/>' +
      '<circle cx="' + xp(todayIdx).toFixed(1) + '" cy="' + yp(cumReal[todayIdx]).toFixed(1) + '" r="4.5" fill="' + corR + '" stroke="#0f172a" stroke-width="2"/>' +
      '<text x="' + xp(todayIdx).toFixed(1) + '" y="' + (pT - 3) + '" text-anchor="middle" font-size="8" fill="rgba(255,255,255,.5)" font-family="system-ui,sans-serif">hoje</text>' : '') +
    [0, Math.floor(N / 2), N - 1].map(function (i) { var dt = dias[i]; return '<text x="' + xp(i).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle" font-size="8.5" fill="rgba(255,255,255,.4)" font-family="system-ui,sans-serif">' + (+dt.slice(8, 10)) + '/' + (+dt.slice(5, 7)) + '</text>'; }).join('') +
    '</svg>';
  $('proj-grafico').innerHTML = svg;
}
function renderizarTermometroDivida() {
  var planos = planosAtivos(lancamentos()).filter(function (p) { return !p.quitado; }), el = $('proj-termometro');
  if (!planos.length) { el.innerHTML = ''; return; }
  var saldoHoje = planos.reduce(function (s, p) { return s + (p.total - p.pagas) * p.valorParc; }, 0);
  var totalOrig = planos.reduce(function (s, p) { return s + p.total * p.valorParc; }, 0), pctPago = totalOrig > 0 ? (totalOrig - saldoHoje) / totalOrig * 100 : 0;
  var base = new Date(); base.setDate(1);
  var html = T('<div class="card" style="margin-bottom:14px;border-left:4px solid #dc2626"><div class="card-titulo" style="color:#7f1d1d">💳 Termômetro da Dívida') + aj('termometro') + '</div>' +
    T('<div style="font-size:.72rem;color:#6b7280;margin-bottom:10px">Total ainda a pagar em todos os planos ativos</div>') +
    '<div class="termo-total-row"><div class="termo-total-val">' + formatar(saldoHoje) + '</div><div class="termo-total-pago"><span style="color:#16a34a;font-weight:800">' + pctPago.toFixed(0) + T('%</span> já pago<br><span style="font-size:10px">Total original: ') + formatar(totalOrig) + '</span></div></div>' +
    '<div class="termo-prog-bg"><div class="termo-prog-fill" style="width:' + pctPago.toFixed(1) + '%"></div></div>';
  for (var i = 0; i < 48; i++) {
    var dt = new Date(base); dt.setMonth(base.getMonth() + i);
    var saldo = planos.reduce(function (s, p) { var r = p.total - p.pagas - i; return s + (r > 0 ? r * p.valorParc : 0); }, 0);
    var quit = planos.filter(function (p) { return p.pagas + i < p.total && p.pagas + i + 1 === p.total; }).map(function (p) { return p.desc; });
    var badge = (i === 0 ? '<span class="parc-proj-badge parc-proj-hoje">hoje</span> ' : '') + quit.map(function (d) { return '<span class="termo-badge-ok">✓ ' + esc(d) + '</span> '; }).join('');
    if (saldo > 0) html += '<div class="termo-row"><div class="termo-mes">' + MESES_C[dt.getMonth()] + '/' + String(dt.getFullYear()).slice(2) + '</div>' +
      '<div class="termo-barra-bg"><div class="termo-barra-fill" style="width:' + (saldoHoje > 0 ? saldo / saldoHoje * 100 : 0).toFixed(1) + '%"></div></div><div class="termo-val">' + formatar(saldo) + '</div>' +
      (badge ? '<div style="display:flex;gap:3px;flex-wrap:wrap">' + badge + '</div>' : '') + '</div>';
    if (saldo <= 0) break;
  }
  el.innerHTML = html + '</div>';
}
function renderizarProjecaoParcelados() {
  var planos = planosAtivos(lancamentos()).filter(function (p) { return !p.quitado; }), el = $('proj-parcelados');
  if (!planos.length) { el.innerHTML = ''; return; }
  var base = new Date(); base.setDate(1);
  var linhas = [], maxBar = 0;
  for (var i = 0; i < 24; i++) {
    var dt = new Date(base); dt.setMonth(base.getMonth() + i);
    var tot = 0, quit = [];
    planos.forEach(function (p) { if (p.pagas + i < p.total) { tot += p.valorParc; if (p.pagas + i + 1 === p.total) quit.push(p.desc); } });
    maxBar = Math.max(maxBar, tot);
    linhas.push({ m: dt.getMonth(), a: dt.getFullYear(), tot: tot, quit: quit, hoje: i === 0 });
  }
  el.innerHTML = T('<div class="card" style="margin-bottom:14px"><div class="card-titulo" style="color:#5b21b6">📦 Projeção de Parcelados — 24 meses') + aj('parcelados') + T('</div><div style="font-size:.72rem;color:#6b7280;margin-bottom:10px">Compromisso mensal com planos ativos</div>') +
    linhas.filter(function (l) { return l.tot > 0 || l.hoje; }).map(function (l) {
      var badge = (l.hoje ? '<span class="parc-proj-badge parc-proj-hoje">hoje</span>' : '') + l.quit.map(function (d) { return ' <span class="parc-proj-badge parc-proj-fim">✓ ' + esc(d) + '</span>'; }).join('');
      return '<div class="parc-proj-row"><div class="parc-proj-mes">' + MESES_C[l.m] + '/' + String(l.a).slice(2) + '</div><div class="parc-proj-barra-bg"><div class="parc-proj-barra-fill" style="width:' + (maxBar ? l.tot / maxBar * 100 : 0).toFixed(1) + '%"></div></div>' +
        '<div class="parc-proj-val">' + formatar(l.tot) + '</div>' + (badge ? '<div style="display:flex;gap:3px;flex-wrap:wrap">' + badge + '</div>' : '') + '</div>';
    }).join('') + '</div>';
}

// ═════════════════════════ RELATÓRIO SEMANAL ═════════════════════════
// Mesma lógica do "Resumo da semana" do Gastos da Casa: compara a última semana fechada
// (segunda a domingo) com o SEU normal (média das 12 semanas anteriores) em cada
// subcategoria, aponta onde mais vazou e sugere até 4 ações para a semana que começa.
var SEM_BASE = 12, SEM_PEQ = 25, MESC = MESES_C.map(function (m) { return I18N.lang === 'en' ? m : m.toLowerCase(); });
function semAdd(s, n) { var d = dataObj(s); d.setDate(d.getDate() + n); return isoDe(d); }
function semND(a, b) { return diasEntre(a, b) + 1; }
function semFD(s) { return diaMes(s); }
function m0(n) { return formatar(Math.round(+n || 0)).replace(/[.,]00$/, ''); }
function semSub(l) { return nomeSub(l.cat, l.sub) || (l.desc ? String(l.desc).trim() : '') || NOME(l.cat) + T(' sem tipo'); }
function fimSemTipo(s) { var f = T(' sem tipo'); s = String(s); return s.slice(-f.length) === f || / sem tipo$/.test(s); }
// com que frequência compra ali nas semanas da base: "2 vezes por semana", "1 vez a cada 4 semanas" (16/11/2026)
// o que aconteceu ali nas semanas da base, como DADO (não como "costume") (16/11/2026)
function semHist(x, semBase) { return x.nb ? T('comprou em {a} das {b} semanas ({v} no total)', { a: x.sb, b: semBase, v: m0(x.base) }) : T('não comprou nas {n} semanas', { n: semBase }); }
// compras que são esporádicas por natureza: nunca viram "vazamento" só por acontecerem
var SEM_ESPOR = /roup|vestu|cal[cç]ad|sapat|t[eê]nis|presente|eletr[oô]n|m[oó]ve(l|is)|decora|cloth|shoe|gift|electron|furnitur|v[eê]tement|chaussur|cadeau|[ée]lectroni|meubl/i;
function semOutros(nome) { return /^outros?$|^outras( despesas)?$|sem (tipo|categoria)$|^others?$|^autres?$|^uncategorized$|^sans cat[ée]gorie$|untyped$|sans type$/i.test(String(nome).trim()); }
// fim do ciclo k: período que termina no último dia do mês continua terminando no último dia
function fimCicloK(fim, k) { var d1 = semAdd(fim, 1); return d1.slice(8) === '01' ? semAdd(addMeses(d1, k), -1) : addMeses(fim, k); }
function cicloDe(per, h) {
  var k = 0; while (h > fimCicloK(per.fim, k) && k < 36) k++;
  while (h < addMeses(per.inicio, k) && k > -36) k--;
  return { inicio: addMeses(per.inicio, k), fim: fimCicloK(per.fim, k) };
}
function analisarSemana(hojeRef, parcial) {
  var hj = parcial ? hoje() : (hojeRef || hoje());
  var L = lancamentos().filter(function (l) { return l.data && !l.parcela && l.cat !== PARC; });
  if (!L.length) return null;
  var w = dataObj(hj).getDay();
  var seg = semAdd(hj, -((w + 6) % 7) - (parcial ? 0 : 7)), dom = semAdd(seg, 6);
  // Semana atual (parcial): conta só até hoje e compara com a parte proporcional do normal e do alvo
  var ate = parcial ? hj : dom, diasDec = parcial ? semND(seg, hj) : 7, frac = diasDec / 7;
  var base0 = semAdd(seg, -7 * SEM_BASE), primeiro = L.reduce(function (a, l) { return l.data < a ? l.data : a; }, hj);
  var histDias = semND(primeiro < base0 ? base0 : primeiro, semAdd(seg, -1));
  var semBase = Math.max(1, Math.min(SEM_BASE, Math.floor(histDias / 7)));
  var iniBase = semAdd(seg, -7 * semBase);
  var cic = cicloDe(S.cfg.periodo, hj), diasCic = semND(cic.inicio, cic.fim);
  var lim = baseDisponivel(), alvoSem = lim * 7 / diasCic * frac;
  var Sx = L.filter(function (l) { return l.data >= seg && l.data <= ate; });
  var B = L.filter(function (l) { return l.data >= iniBase && l.data < seg; });
  var tot = Sx.reduce(function (s, l) { return s + l.valor; }, 0);
  var normalTot = B.reduce(function (s, l) { return s + l.valor; }, 0) / semBase * frac;
  var m = {};
  // mesmo lugar com nomes escritos diferente vira um só; "compras" = DIAS em que comprou ali (16/11/2026)
  function k(l) { return l.cat + '|' + (normNome(semSub(l)) || semSub(l).toLowerCase()); }
  function pegaS(l) {
    var q = k(l), x = m[q] || (m[q] = { nome: semSub(l), cat: l.cat, sem: 0, n: 0, base: 0, nb: 0, dS: {}, dB: {}, gr: {} });
    var g = semSub(l); x.gr[g] = (x.gr[g] || 0) + 1; if (x.gr[g] > (x.gr[x.nome] || 0)) x.nome = g; // mostra a grafia mais usada
    return x;
  }
  Sx.forEach(function (l) { var x = pegaS(l); x.sem += l.valor; if (l.valor > 0 && !x.dS[l.data]) { x.dS[l.data] = 1; x.n++; } });
  B.forEach(function (l) {
    var x = pegaS(l), w = Math.floor((semND(iniBase, l.data) - 1) / 7); x.base += l.valor; if (l.valor > 0 && !x.dB[l.data]) { x.dB[l.data] = 1; x.nb++; }
    x.wB = x.wB || {}; if (l.valor > 0 && !x.wB[w]) { x.wB[w] = 1; x.sb = (x.sb || 0) + 1; }
  });
  var lugares = Object.keys(m).map(function (q) { var x = m[q]; x.normal = x.base / semBase * frac; x.nNormal = x.nb / semBase * frac; x.exc = x.sem - x.normal; return x; });
  // compra "de vez em quando" (menos de 1 por semana): uma compra só, no valor de costume, não é vazamento (16/11/2026)
  // Compra esporádica (roupas e parecidos, ou o que apareceu em menos de 3 de cada 4 semanas): compara com o que você
  // gasta numa semana em que compra ali, não com a média das 12 semanas. Só vira vazamento se passar disso.
  lugares.forEach(function (x) { x.sb = x.sb || 0; x.esp = SEM_ESPOR.test(x.nome); x.raro = x.esp || (x.nb > 0 && x.sb / semBase < 0.75); x.ticketSem = x.sb ? x.base / x.sb : 0; });
  var vaz = lugares.filter(function (x) { return !x.esp && x.exc > Math.max(10, x.normal * .15) && !(x.raro && (!x.sb || x.sem <= x.ticketSem * 1.15)); }).sort(function (a, b) { return b.exc - a.exc; });
  var esporSem = lugares.filter(function (x) { return x.esp && x.sem > 0; }).sort(function (a, b) { return b.sem - a.sem; });
  var cats = catsComuns().map(function (c) {
    var sm = Sx.filter(function (l) { return l.cat === c.id; }).reduce(function (a, l) { return a + l.valor; }, 0);
    var o = (+c.orc || 0) * 7 / diasCic * frac;
    return { cat: c.id, nome: nomeVis(c), emoji: c.emoji, cor: c.cor, sem: sm, orcSem: o, exc: o ? sm - o : 0 };
  }).filter(function (c) { return c.sem > 0 || c.orcSem > 0; });
  var peq = Sx.filter(function (l) { return l.valor > 0 && l.valor < SEM_PEQ; }), peqT = peq.reduce(function (a, l) { return a + l.valor; }, 0);
  // "Mercado": a categoria com nome de mercado/supermercado, se existir
  var catMerc = catsComuns().filter(function (c) { return /mercad|grocer|[ée]picerie/i.test(c.nome); }).map(function (c) { return c.id; });
  var merc = Sx.filter(function (l) { return l.valor > 0 && catMerc.indexOf(l.cat) >= 0; }).length;
  var mercNormal = B.filter(function (l) { return l.valor > 0 && catMerc.indexOf(l.cat) >= 0; }).length / semBase * frac;
  var dias = {}; Sx.forEach(function (l) { if (l.valor > 0) dias[l.data] = 1; });
  var outros = Sx.filter(function (l) { return semOutros(semSub(l)) || fimSemTipo(semSub(l)); }).reduce(function (a, l) { return a + l.valor; }, 0);
  var assin = lugares.filter(function (x) { return /subscri|assinat|abonnement|netflix|spotify|disney|prime|apple|streaming/i.test(x.nome) && x.exc > 5; })[0];
  var hjReal = hoje() < cic.fim ? hoje() : cic.fim;
  var noCic = L.filter(function (l) { return l.data >= cic.inicio && l.data <= hjReal; }).reduce(function (a, l) { return a + l.valor; }, 0);
  var decor = semND(cic.inicio, hjReal), resta = Math.max(0, diasCic - decor);
  var ideal = lim * decor / diasCic, livre = lim - noCic, porDia = resta ? Math.max(0, livre) / resta : 0;
  // O teto de cada lugar não pode passar do que sobra do limite do ciclo (16/11/2026).
  // Limite já passado: nada até o fim do ciclo; o teto normal só volta no ciclo novo.
  var hjAgora = hoje(), cicAtual = hjAgora >= cic.inicio && hjAgora <= cic.fim;
  var domAtual = semAdd(hjAgora, 6 - ((dataObj(hjAgora).getDay() + 6) % 7)), novoCic = semAdd(cic.fim, 1) <= domAtual ? semAdd(cic.fim, 1) : null;
  var acabou = cicAtual && lim > 0 && livre <= 0;
  // Frases montadas inteiras (com {marcadores}) para poderem ser traduzidas (20/11/2026)
  function vezesTxt(n) { return n === 1 ? T('1 vez') : T('{n} vezes', { n: n }); }
  function teto(nome, normal, nVezes) {
    if (acabou) return T('O limite do ciclo já acabou: até {d}, <b>nada</b> em {nome}.', { d: semFD(cic.fim), nome: esc(nome) });
    var t = cicAtual && lim > 0 ? Math.min(normal, livre) : normal;
    var s = nVezes ? T('Esta semana, no máximo <b>{vezes}</b>, com teto de <b>{v}</b>', { vezes: vezesTxt(nVezes), v: m0(t) }) : T('Esta semana, teto de <b>{v}</b>', { v: m0(t) });
    return s + (t < normal ? T(' (é tudo o que sobra do limite até {d}, para todas as compras)', { d: semFD(cic.fim) }) : '') + '.';
  }

  var acoes = [];
  vaz.slice(0, 2).forEach(function (x) {
    var nome = x.nome;
    if (/restaur|lanche|caf[eé]|coffee|tim ?hortons|fast|pizza|delivery|ifood|uber ?eats|skip|bar\b|padaria|bakery|boulangerie/i.test(nome)) {
      var costume = Math.max(1, Math.round(x.nNormal));
      acoes.push((parcial ? T('<b>{nome}</b>: {vezes} nesta semana, até agora ({v}).', { nome: esc(nome), vezes: vezesTxt(x.n), v: m0(x.sem) }) : T('<b>{nome}</b>: {vezes} na semana passada ({v}).', { nome: esc(nome), vezes: vezesTxt(x.n), v: m0(x.sem) })) + ' ' +
        (parcial && !acabou ? T('Você costuma ir {vezes} até este dia da semana. Segure as próximas idas até domingo.', { vezes: vezesTxt(costume) }) :
          (parcial ? T('Você costuma ir {vezes} até este dia da semana.', { vezes: vezesTxt(costume) }) : T('Você costuma ir {vezes} por semana.', { vezes: vezesTxt(costume) })) + ' ' + teto(nome, x.normal, Math.max(1, Math.round(parcial ? x.nb / semBase : x.nNormal)))));
    } else if (semOutros(x.nome) || fimSemTipo(x.nome))
      acoes.push(T('<b>{nome} ({cat})</b> subiu para {v}. Ao lançar, escolha a subcategoria certa: sem saber onde foi, não dá para cortar.', { nome: esc(nome), cat: esc(NOME(x.cat)), v: m0(x.sem) }));
    else if (x.raro)
      acoes.push((parcial ? T('<b>{nome}</b>: {v} nesta semana, até agora.', { nome: esc(nome), v: m0(x.sem) }) : T('<b>{nome}</b>: {v} na semana.', { nome: esc(nome), v: m0(x.sem) })) + ' ' +
        (x.sb === 1 ? T('Nas {n} semanas antes, você comprou ali em 1 semana, cerca de {v} em cada: desta vez foi mais.', { n: semBase, v: m0(x.ticketSem) }) : T('Nas {n} semanas antes, você comprou ali em {s} semanas, cerca de {v} em cada: desta vez foi mais.', { n: semBase, s: x.sb, v: m0(x.ticketSem) })) + ' ' +
        (acabou ? T('O limite do ciclo já acabou: até {d}, <b>nada</b> em {nome}.', { d: semFD(cic.fim), nome: esc(nome) }) : T('Evite comprar de novo nas próximas semanas.')));
    else
      acoes.push((x.n === 1 ? T('<b>{nome}</b>: {v} em 1 compra, {e} acima da sua média por semana ali.', { nome: esc(nome), v: m0(x.sem), e: m0(x.exc) }) : T('<b>{nome}</b>: {v} em {n} compras, {e} acima da sua média por semana ali.', { nome: esc(nome), v: m0(x.sem), n: x.n, e: m0(x.exc) })) + ' ' + teto(nome, Math.max(parcial ? x.base / semBase : x.normal, 0)));
  });
  var cicTxt = semFD(cic.inicio) + ' – ' + semFD(cic.fim);
  if (acabou) {
    acoes.unshift(T('Ciclo {c}: o limite de {lim} já foi passado em <b style="color:#dc2626">{v}</b>. Não sobra orçamento: até {d}, só o essencial.', { c: cicTxt, lim: m0(lim), v: m0(-livre), d: semFD(cic.fim) }) + (novoCic ? ' ' + T('O ciclo novo começa em {d}.', { d: semFD(novoCic) }) : ''));
  } else if (lim > 0 && resta > 0) {
    if (noCic > ideal) acoes.push(T('Ciclo {c}: {v} adiantado. Para fechar no limite, gaste no máximo <b>{dia} por dia</b> nos próximos {n} dias.', { c: cicTxt, v: m0(noCic - ideal), dia: m0(porDia), n: resta }));
    else acoes.push(T('Ciclo {c}: você tem {v} de folga. Dá para gastar até <b>{dia} por dia</b> até o fim do ciclo e ainda fechar no limite.', { c: cicTxt, v: m0(ideal - noCic), dia: m0(porDia) }));
  }
  if (catMerc.length && merc >= Math.round(mercNormal) + 2) acoes.push(T('Foram <b>{n} idas ao mercado</b> (costuma ser {c}). Junte as compras: lista pronta e 1 ou 2 idas na semana.', { n: merc, c: Math.round(mercNormal) }));
  if (peq.length >= 6 && (peqT >= 60 || peqT > tot * .15)) acoes.push(T('<b>{n} compras pequenas</b> (abaixo de {lim}) somaram {v}. Antes de uma compra pequena por impulso, espere um dia.', { n: peq.length, lim: m0(SEM_PEQ), v: m0(peqT) }));
  if (outros > tot * .2 && outros > 40 && !vaz.slice(0, 2).some(function (x) { return semOutros(x.nome) || fimSemTipo(x.nome); }))
    acoes.push(T('{v} ({p}% da semana) foram lançados como <b>"Outros"</b> ou sem subcategoria. Escolha a subcategoria ao lançar.', { v: m0(outros), p: Math.round(outros / tot * 100) }));
  if (assin) acoes.push(T('<b>Assinaturas</b> subiram para {v}. Revise se todas ainda valem a pena.', { v: m0(assin.sem) }));
  if (!parcial && Object.keys(dias).length >= 6) acoes.push(T('Houve gasto em <b>{n} dos 7 dias</b>. Marque 2 dias sem gasto nesta semana.', { n: Object.keys(dias).length }));
  if (!acoes.length) acoes.push(T('Semana dentro da sua média. Mantenha o ritmo.'));
  return { parcial: !!parcial, ate: ate, diasDec: diasDec, seg: seg, dom: dom, semBase: semBase, poucoHist: histDias < 14, tot: tot, n: Sx.length, normalTot: normalTot, alvoSem: alvoSem, lim: lim,
    vaz: vaz.slice(0, 3), esporSem: esporSem, cats: cats, peq: peq.length, peqT: peqT, merc: merc, mercNormal: mercNormal, diasGasto: Object.keys(dias).length,
    outros: outros, ciclo: cic, noCic: noCic, ideal: ideal, resta: resta, porDia: porDia, acoes: acoes.slice(0, 4) };
}
function statusSemana(r) { var ref = r.alvoSem > 0 ? r.alvoSem : r.normalTot; return r.tot > ref * 1.05 ? 'bad' : r.tot < ref * .95 ? 'good' : 'mid'; }
function corStatus(st) { return st === 'bad' ? '#dc2626' : st === 'good' ? '#16a34a' : '#b26b00'; }
function chaveSemFechado() { return 'hv_sem_fechado_' + (S.casa || ''); }
function pintarCartaoSemana() {
  var wrap = $('sem-card-wrap'); if (!wrap) return;
  var r = null; try { r = analisarSemana(); } catch (e) { console.warn('semana:', e && e.message); }
  if (!r || !r.n) { wrap.innerHTML = ''; return; }
  try { if (localStorage.getItem(chaveSemFechado()) === r.seg) { wrap.innerHTML = ''; return; } } catch (e) {}
  var st = statusSemana(r), cor = corStatus(st), ref = r.alvoSem > 0 ? T('alvo ') + m0(r.alvoSem) : T('sua média ') + m0(r.normalTot), v = r.vaz[0];
  wrap.innerHTML = '<div style="background:#fff;border-radius:16px;padding:14px 16px;margin:0 0 12px;box-shadow:0 2px 12px rgba(0,0,0,.06);border-left:5px solid ' + cor + ';position:relative">' +
    '<button type="button" id="sem-fechar" aria-label="' + esc(T('Fechar')) + '" style="position:absolute;top:8px;right:8px;border:0;background:none;font-size:18px;color:#6b7280;cursor:pointer;padding:4px 8px">×</button>' +
    '<div style="font-size:11px;font-weight:800;letter-spacing:.06em;color:#6b7280;text-transform:uppercase">📌 ' + T('Semana') + ' ' + semFD(r.seg) + ' – ' + semFD(r.dom) + '</div>' +
    '<div style="font-size:20px;font-weight:800;margin:4px 0 2px;color:' + cor + '">' + m0(r.tot) + ' <span style="font-size:13px;font-weight:600;color:#6b7280">· ' + ref + '</span></div>' +
    (v ? T('<div style="font-size:13px;color:#374151;margin-top:4px">Maior vazamento: <b>') + esc(v.nome) + '</b>, ' + m0(v.sem) + T(' (média por semana ali: ') + m0(v.normal) + ')</div>'
      : T('<div style="font-size:13px;color:#374151;margin-top:4px">Nenhum lugar passou da sua média.</div>')) +
    '<div style="font-size:13px;color:#374151;margin-top:6px">👉 ' + r.acoes[0] + '</div>' +
    T('<button type="button" data-ir="semana" style="margin-top:8px;font-size:13px;font-weight:700;color:#1f6b4a;background:none;border:0;padding:0;cursor:pointer;font-family:inherit">Ver todas as ações ›</button></div>');
  $('sem-fechar').onclick = function () { try { localStorage.setItem(chaveSemFechado(), r.seg); } catch (e) {} wrap.innerHTML = ''; };
}
// Período (ciclo) com as semanas dentro dele; tocar numa semana abre o relatório dela (14/11/2026)
function segundaDe(s) { var w = dataObj(s).getDay(); return semAdd(s, -((w + 6) % 7)); }
function cicloSemana(k) {
  var per = (S.cfg && S.cfg.periodo) || periodoMesAtual(), c = cicloDe(per, hoje());
  var fim = addMeses(c.fim, k);
  // período que termina no último dia do mês continua terminando no último dia (30 nov → 31 out, e não 30 out)
  if (semAdd(c.fim, 1).slice(8) === '01') fim = semAdd(addMeses(semAdd(c.fim, 1), k), -1);
  return { inicio: addMeses(c.inicio, k), fim: fim };
}
function offDaSemana(seg) { return Math.round(diasEntre(seg, segundaDe(hoje())) / 7) - 1; }
function semanasDoCiclo(c) {
  var out = [], hj = hoje(), seg0 = segundaDe(hoje());
  for (var seg = segundaDe(c.inicio); seg <= c.fim; seg = semAdd(seg, 7)) {
    var off = offDaSemana(seg), fut = seg > seg0, r = null;
    if (!fut) { try { r = off < 0 ? analisarSemana(hj, true) : analisarSemana(semAdd(seg, 7)); } catch (e) {} }
    out.push({ seg: seg, dom: semAdd(seg, 6), off: off, futura: fut, atual: off === -1, r: r });
  }
  return out;
}
function renderizarListaSemanas() {
  var k = S.semCic || 0, c = cicloSemana(k), hj = hoje();
  $('sem-label').textContent = T('Período ') + semFD(c.inicio) + ' – ' + semFD(c.fim) + ' ' + c.fim.slice(0, 4);
  $('sem-prox').style.visibility = k < 0 ? 'visible' : 'hidden';
  $('sem-prox').title = '';
  var sem = semanasDoCiclo(c);
  var ate = hj < c.fim ? hj : c.fim;
  var gasto = lancamentos().filter(function (l) { return l.data && !l.parcela && l.cat !== PARC && l.data >= c.inicio && l.data <= ate; })
    .reduce(function (s2, l) { return s2 + l.valor; }, 0);
  var lim = baseDisponivel(), pctL = lim > 0 ? gasto / lim * 100 : 0, corL = pctL > 100 ? '#dc2626' : pctL >= 80 ? '#b26b00' : '#16a34a';
  var diasC = semND(c.inicio, c.fim), decor = hj < c.inicio ? 0 : Math.min(diasC, semND(c.inicio, ate));
  var topo = '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin:2px 2px 6px">' +
    T('<div><div style="font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#6b7280">Gasto no período</div>') +
    '<div style="font-size:22px;font-weight:900;color:' + corL + '">' + m0(gasto) + (lim > 0 ? T(' <span style="font-size:13px;font-weight:600;color:#6b7280">de ') + m0(lim) + '</span>' : '') + '</div></div>' +
    '<div style="text-align:right;font-size:12px;color:#6b7280">' + (k < 0 ? T('período fechado') : T('dia ') + decor + T(' de ') + diasC) + (lim > 0 ? '<br><b style="color:' + corL + '">' + pctL.toFixed(0) + T('% do limite</b>') : '') + '</div></div>' +
    (lim > 0 ? '<div class="orc-barra-fundo" style="margin:0 2px 12px"><div class="orc-barra-fill" style="width:' + Math.min(pctL, 100).toFixed(1) + '%;background:' + corL + '"></div></div>' : '');
  var linhas = sem.map(function (x, i) {
    var sel = S.semAberta && !x.futura && x.off === S.semOff, st = x.r && x.r.n ? statusSemana(x.r) : null, cor = st ? corStatus(st) : '#d1d5db';
    var dir = x.futura ? T('<span style="color:#6b7280;font-size:12px">ainda não começou</span>')
      : !x.r || !x.r.n ? T('<span style="color:#6b7280;font-size:12px">sem gastos</span>')
      : '<b style="color:' + cor + ';font-size:15px">' + m0(x.r.tot) + '</b>' + (x.r.alvoSem > 0 ? T('<div style="font-size:11px;color:#6b7280">alvo ') + m0(x.r.alvoSem) + '</div>' : '');
    return '<button type="button" class="sem-item' + (sel ? ' sel' : '') + '" data-semoff="' + x.off + '"' + (x.futura ? ' disabled' : '') +
      ' style="display:flex;align-items:center;gap:10px;width:100%;text-align:left;font-family:inherit;padding:10px 12px;margin:0 0 6px;border-radius:12px;cursor:' + (x.futura ? 'default' : 'pointer') + ';' +
      'border:' + (sel ? '2px solid #7c3aed' : '1px solid #e5e7eb') + ';background:' + (sel ? '#f5f3ff' : x.futura ? '#f9fafb' : '#fff') + ';opacity:' + (x.futura ? '.6' : '1') + '">' +
      '<span style="width:6px;align-self:stretch;border-radius:3px;background:' + cor + '"></span>' +
      T('<span style="flex:1;min-width:0"><b style="font-size:14px;color:#111827">Semana ') + (i + 1) + '</b>' + (x.atual ? T(' <span style="font-size:10.5px;font-weight:800;color:#7c3aed;background:#ede9fe;border-radius:6px;padding:2px 6px;vertical-align:1px">EM ANDAMENTO</span>') : '') +
      '<div style="font-size:12px;color:#6b7280">' + semFD(x.seg) + ' – ' + semFD(x.dom) + '</div></span>' +
      '<span style="text-align:right">' + dir + '</span>' + (x.futura ? '' : '<span style="color:' + (sel ? '#7c3aed' : '#9ca3af') + ';font-size:18px;display:inline-block;transform:rotate(' + (sel ? '90' : '0') + 'deg)">›</span>') + '</button>';
  }).join('');
  var el = $('sem-semanas'), corpo = $('corpo-semana');
  if (!el) { el = document.createElement('div'); el.id = 'sem-semanas'; corpo.parentNode.insertBefore(el, corpo); }
  // o relatório da semana fica dentro da lista, logo abaixo da semana aberta; antes de redesenhar, ele volta para fora
  if (el.contains && el.contains(corpo)) el.parentNode.insertBefore(corpo, el.nextSibling);
  el.innerHTML = '<div class="card" style="padding:12px 12px 6px">' + topo +
    T('<div style="font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#6b7280;margin:0 2px 8px">Semanas do período · toque para abrir ou fechar</div>') + linhas +
    T('<div style="font-size:11px;color:#6b7280;margin:2px 2px 6px">Semanas de segunda a domingo. A cor compara o gasto com o alvo semanal: verde abaixo, amarelo perto, vermelho acima.</div></div>');
  qsa('#sem-semanas .sem-item').forEach(function (b) {
    if (b.disabled) return;
    if (S.semAberta && b.classList.contains('sel')) b.parentNode.insertBefore(corpo, b.nextSibling);
    b.onclick = function () {
      var off = +b.dataset.semoff;
      if (S.semAberta && S.semOff === off) S.semAberta = false; else { S.semOff = off; S.semAberta = true; }
      renderizarSemana();
      var alvo = qsa('#sem-semanas .sem-item.sel')[0];
      if (alvo && alvo.scrollIntoView) setTimeout(function () { alvo.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 50);
    };
  });
}
function renderizarSemana() {
  renderizarListaSemanas();
  if (!S.semAberta) { $('corpo-semana').innerHTML = ''; return; }
  var off = S.semOff || 0, atual = off < 0;
  var hjRef = atual ? hoje() : semAdd(hoje(), -7 * off);
  var r = null; try { r = analisarSemana(hjRef, atual); } catch (e) { console.warn('semana:', e && e.message); }
  var w = dataObj(hjRef).getDay(), seg = semAdd(hjRef, -((w + 6) % 7) - (atual ? 0 : 7));
  var el = $('corpo-semana');
  var dica = '';
  if (!r || !r.n) { el.innerHTML = dica + T('<div class="vazio">📭 Nenhum gasto ') + (atual ? T('nesta semana até agora') : T('nesta semana')) + '.<br><span style="font-size:12px">' + (atual ? T('Os lançamentos de segunda até hoje aparecem aqui.') : T('Esta tela mostra a semana fechada (segunda a domingo).')) + '</span></div>'; return; }
  var st = statusSemana(r), cor = corStatus(st);
  var ref = r.alvoSem > 0 ? (r.parcial ? T('Alvo até hoje pelo limite') : T('Alvo da semana pelo limite')) + aj('sem-alvo') + ': <b>' + m0(r.alvoSem) + '</b>' : T('Sem limite definido (defina em Início → Orçamento)');
  var resumo = '<div class="card sem-st" style="border-left-color:' + cor + '">' +
    '<div class="card-titulo">' + (r.parcial ? T('Semana em andamento · até hoje (') + r.diasDec + T(' de 7 dias)') : T('Resumo da semana')) + '</div>' +
    '<div style="font-size:30px;font-weight:900;color:' + cor + ';letter-spacing:-1px">' + m0(r.tot) + '</div>' +
    '<div style="font-size:13px;color:#6b7280;margin-top:2px">' + r.n + T(' lançamentos · ') + r.diasGasto + T(' de ') + r.diasDec + T(' dias com gasto</div>') +
    '<div style="font-size:13px;color:#374151;margin-top:8px">' + ref + T('<br>Sua média') + aj('sem-media') + ': <b>' + m0(r.normalTot) + '</b> ' + (r.parcial ? T('até este dia da semana') : T('por semana')) + ' <span style="color:#6b7280">' + (r.semBase > 1 ? T('(média das {n} semanas anteriores)', { n: r.semBase }) : T('(média da semana anterior)')) + '</span></div>' +
    (r.parcial ? T('<div style="font-size:11.5px;color:#6b7280;margin-top:8px">A semana ainda não terminou. Média e alvo são proporcionais aos ') + r.diasDec + T(' dias já passados. O relatório completo sai na segunda-feira.</div>') : '') +
    (r.poucoHist ? T('<div class="alerta atencao" style="margin:10px 0 0">Ainda há pouco histórico. A média fica mais precisa depois de algumas semanas de lançamentos.</div>') : '') + '</div>';
  var catsH = r.cats.filter(function (c) { return c.orcSem > 0; }).map(function (c) {
    var pct = Math.min(c.sem / c.orcSem * 100, 100), corB = c.exc > 0 ? '#f44336' : pct >= 80 ? '#ff9800' : c.cor;
    return '<div style="margin:10px 0"><div style="display:flex;justify-content:space-between;font-size:13px"><span>' + esc(c.emoji + ' ' + c.nome) + '</span>' +
      '<span><b style="color:' + (c.exc > 0 ? '#dc2626' : '#16a34a') + '">' + m0(c.sem) + '</b> <span style="color:#6b7280">/ ' + m0(c.orcSem) + '</span></span></div>' +
      '<div class="orc-barra-fundo" style="margin-top:4px"><div class="orc-barra-fill" style="width:' + pct.toFixed(1) + '%;background:' + corB + '"></div></div></div>';
  }).join('');
  var catsCard = catsH ? T('<div class="card"><div class="card-titulo">Categorias × orçamento semanal') + aj('sem-cats') + '</div>' + catsH +
    T('<div style="font-size:11px;color:#6b7280;margin-top:6px">Orçamento semanal = orçamento do período ÷ dias do período × 7') + (r.parcial ? T(', proporcional aos dias já passados') : '') + '</div></div>' : '';
  var thMed = r.parcial ? T('Média até este dia') : T('Média por semana');
  var linhas = r.vaz.length ? r.vaz.map(function (x) {
    return '<tr><td><b>' + esc(x.nome) + '</b><br><span style="font-size:11px;color:#6b7280">' + esc(NOME(x.cat)) + T(' · nas ') + r.semBase + T(' semanas antes: ') + semHist(x, r.semBase) + '</span></td><td>' + m0(x.sem) + '<br><span style="font-size:11px;color:#6b7280">' + x.n + (x.n === 1 ? T(' compra') : T(' compras')) + '</span></td><td>' + m0(x.normal) + '</td><td style="color:#dc2626;font-weight:800">+' + m0(x.exc) + '</td></tr>';
  }).join('') : T('<tr><td colspan="4" style="color:#16a34a">Nenhum lugar passou da sua média. 👏</td></tr>');
  var vazCard = T('<div class="card"><div class="card-titulo">Onde mais vazou') + aj('sem-vazou') + '</div>' +
    T('<div style="font-size:11.5px;color:#6b7280;margin:-4px 0 8px">"Vazou" = gastou mais do que a sua média por semana naquele lugar (') + r.semBase + T(' semanas anteriores)</div>') +
    (r.esporSem.length ? T('<div style="font-size:11.5px;color:#374151;margin:0 0 8px">Compras esporádicas na semana (não entram em "vazou"): ') + r.esporSem.map(function (x) { return '<b>' + esc(x.nome) + '</b> ' + m0(x.sem); }).join(' · ') + '</div>' : '') +
    T('<div style="overflow-x:auto"><table class="sem-tab"><thead><tr><th>Onde</th><th>Esta semana</th><th>') + thMed + T('</th><th>A mais</th></tr></thead><tbody>') + linhas + '</tbody></table></div>' +
    T('<div style="font-size:11px;color:#6b7280;margin-top:6px">Média por semana = o que você gastou ali nas ') + r.semBase + T(' semanas anteriores ÷ ') + r.semBase + '.' + T(' Roupas, calçados, presentes, eletrônicos e móveis não entram aqui. O que você não compra quase toda semana só aparece se a semana passou do que você costuma gastar numa semana em que compra ali.</div></div>');
  var acoesCard = T('<div class="card" style="border-left:5px solid #7c3aed"><div class="card-titulo">✅ O que fazer nesta semana') + aj('sem-acoes') + '</div><ol class="sem-acoes">' +
    r.acoes.map(function (a) { return '<li>' + a + '</li>'; }).join('') + '</ol>' +
    '<div style="display:flex;gap:8px;margin-top:12px"><button id="sem-pdf" style="flex:1;padding:12px 8px;border:0;border-radius:12px;background:#1f6b4a;color:#fff;font-size:14px;font-weight:700;cursor:pointer;font-family:inherit">📄 PDF</button>' +
    '<button class="btn-whatsapp" id="sem-wa" style="flex:1;margin:0">📱 WhatsApp</button></div></div>';
  el.innerHTML = dica + resumo + vazCard + acoesCard + catsCard;
  $('sem-pdf').onclick = function () { exportarPDFSemana(r); };
  $('sem-wa').onclick = function () {
    var txt = function (h) { return h.replace(/<b>|<\/b>/g, '*').replace(/<[^>]+>/g, ''); };
    var msg = '📌 *' + (r.parcial ? T('SEMANA ATUAL (ATÉ ') + semFD(r.ate).toUpperCase() + ') ' : T('SEMANA ')) + semFD(r.seg).toUpperCase() + ' – ' + semFD(r.dom).toUpperCase() + '*\n━━━━━━━━━━━━━━━━\n💰 ' + T('Gasto:') + ' *' + m0(r.tot) + '*' + (r.alvoSem > 0 ? T(' (alvo ') + m0(r.alvoSem) + ')' : '') + T('\n📊 Sua média por semana: ') + m0(r.normalTot) + '\n';
    if (r.vaz.length) { msg += T('\n🔻 *Onde mais vazou*\n'); r.vaz.forEach(function (x) { msg += '• ' + x.nome + ': ' + m0(x.sem) + T(' (média por semana ali ') + m0(x.normal) + ', +' + m0(x.exc) + '; nas ' + r.semBase + T(' semanas antes: ') + semHist(x, r.semBase) + ')\n'; }); }
    msg += T('\n✅ *O que fazer nesta semana*\n'); r.acoes.forEach(function (a, i) { msg += (i + 1) + '. ' + txt(a) + '\n'; });
    compartilharTexto(msg + T('\n_Enviado via MinhaCasa™_'));
  };
}

// Relatório semanal em PDF: abre a versão para impressão, e o "Salvar PDF" fica no próprio diálogo (14/11/2026)
function exportarPDFSemana(r) {
  var st = statusSemana(r), cor = corStatus(st);
  var titulo = (r.parcial ? T('Semana atual (até ') + semFD(r.ate) + ')' : T('Semana')) + ' · ' + semFD(r.seg) + ' – ' + semFD(r.dom);
  var vaz = r.vaz.length ? r.vaz.map(function (x) {
    return '<tr><td><b>' + esc(x.nome) + '</b><br><span style="font-size:11px;color:#6b7280">' + esc(NOME(x.cat)) + '</span></td><td class="v">' + m0(x.sem) + '<br><span style="font-size:11px;color:#6b7280">' + x.n + (x.n === 1 ? T(' compra') : T(' compras')) + '</span></td><td style="font-size:12px;color:#374151">' + semHist(x, r.semBase) + '</td><td class="v" style="color:#6b7280">' + m0(x.normal) + '</td><td class="v" style="color:#dc2626">+' + m0(x.exc) + '</td></tr>';
  }).join('') : T('<tr><td colspan="5" style="color:#16a34a">Nenhum lugar passou da sua média. 👏</td></tr>');
  var cats = r.cats.filter(function (c) { return c.orcSem > 0 || c.sem > 0; }).map(function (c) {
    var pct = c.orcSem > 0 ? Math.min(c.sem / c.orcSem * 100, 100) : 0, corB = c.exc > 0 ? '#f44336' : pct >= 80 ? '#ff9800' : c.cor;
    return '<tr><td>' + esc(c.emoji + ' ' + c.nome) + '<div style="height:6px;background:#f1f5f9;border-radius:3px;margin-top:5px"><div style="height:6px;border-radius:3px;width:' + pct.toFixed(1) + '%;background:' + corB + '"></div></div></td>' +
      '<td class="v" style="color:' + (c.exc > 0 ? '#dc2626' : '#16a34a') + '">' + m0(c.sem) + '</td><td class="v" style="color:#6b7280">' + (c.orcSem > 0 ? m0(c.orcSem) : '—') + '</td></tr>';
  }).join('');
  var th = function (t, dir) { return '<th style="padding:8px 10px;background:#1f6b4a;color:#fff;font-size:11px;text-transform:uppercase;letter-spacing:.5px;text-align:' + (dir || 'left') + '">' + t + '</th>'; };
  var corpo = '<style>@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}h2{font-size:15px;margin:22px 0 8px;color:#0f172a}ol{margin:0;padding-left:20px}ol li{margin:6px 0;font-size:13.5px;line-height:1.45}</style>' +
    '<h1>📌 ' + esc(S.cfg.nome || 'MinhaCasa') + T(' — Relatório semanal</h1><div class="sub">') + esc(titulo) + '</div>' +
    '<div style="background:#f8fafc;border-left:5px solid ' + cor + ';border-radius:10px;padding:14px 18px">' +
      '<div style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#6b7280">' + (r.parcial ? T('Gasto até hoje') : T('Gasto da semana')) + '</div>' +
      '<div style="font-size:28px;font-weight:900;color:' + cor + '">' + m0(r.tot) + '</div>' +
      '<div style="font-size:13px;color:#374151;margin-top:4px">' + r.n + T(' lançamentos · ') + r.diasGasto + T(' de ') + r.diasDec + T(' dias com gasto<br>') +
      (r.alvoSem > 0 ? (r.parcial ? T('Alvo até hoje: ') : T('Alvo da semana: ')) + '<b>' + m0(r.alvoSem) + '</b> · ' : '') +
      T('Sua média por semana: <b>') + m0(r.normalTot) + '</b> <span style="color:#6b7280">' + (r.semBase > 1 ? T('(nas {n} semanas anteriores)', { n: r.semBase }) : T('(na semana anterior)')) + '</span></div></div>' +
    T('<h2>🔻 Onde mais vazou</h2><table><thead><tr>') + th(T('Onde')) + th(T('Esta semana'), 'right') + th(T('Nas ') + r.semBase + T(' semanas antes')) + th(r.parcial ? T('Média até este dia') : T('Média por semana'), 'right') + th(T('A mais'), 'right') + '</tr></thead><tbody>' + vaz + '</tbody></table>' +
    T('<h2>✅ O que fazer nesta semana</h2><ol>') + r.acoes.map(function (a) { return '<li>' + a + '</li>'; }).join('') + '</ol>' +
    (cats ? T('<h2>📊 Categorias × orçamento semanal</h2><table><thead><tr>') + th(T('Categoria')) + th(T('Gasto'), 'right') + th(T('Orçamento'), 'right') + '</tr></thead><tbody>' + cats + '</tbody></table>' : '') +
    T('<div style="margin-top:22px;font-size:11px;color:#6b7280;text-align:center">Gerado em ') + new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }) + ' · MinhaCasa™</div>';
  abrirImpressao(T('MinhaCasa — ') + titulo, corpo);
}

// ═════════════════════════ RELATÓRIO COMPLETO (vários ciclos) ═════════════════════════
// Mesmo relatório do Gastos da Casa ("Onde o orçamento está quebrando"), com filtros de período e PDF (14/11/2026).
// Abre numa janela própria com os dados já decifrados deste aparelho; nada é enviado para fora.
var REL_CSS = ":root{\n  --bg:#eef5f0; --s1:#fff; --line:#dfece4; --grid:#eceef1;\n  --tx:#14171c; --tx2:#4b5361; --tx3:#7a8392;\n    --bad:#c23a2b; --warn:#b26b00; --good:#1f7a3a; --acc:#1f6b4a;\n  --mono:-apple-system,system-ui,\"Segoe UI\",Roboto,sans-serif;\n}\n*{box-sizing:border-box}\nhtml,body{margin:0;background:var(--bg);color:var(--tx);font:14px/1.45 -apple-system,system-ui,\"Segoe UI\",Roboto,sans-serif;-webkit-text-size-adjust:100%}\n.wrap{max-width:1040px;margin:0 auto;padding:18px 16px 40px}\na{color:var(--acc)}\n.voltar{display:inline-block;margin-bottom:10px;font-size:13px;text-decoration:none;font-weight:600}\nheader.top{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap;border-bottom:2px solid var(--tx);padding-bottom:10px;margin-bottom:12px}\n.kick{font:600 11px/1 var(--mono);letter-spacing:.08em;text-transform:uppercase;color:var(--tx3)}\nh1{font-size:26px;margin:6px 0 0;letter-spacing:-.02em}\n.stamp{font:12px/1.5 var(--mono);color:var(--tx2);text-align:right}\n.barra{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:14px}\n.barra .fonte{font-size:12px;color:var(--tx3);flex:1;min-width:200px}\n.periodo{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:-4px 0 14px}\n.periodo .plab{font:600 11px/1 var(--mono);letter-spacing:.08em;text-transform:uppercase;color:var(--tx3);margin-right:4px}\n.periodo .pb{font:inherit;font-size:13px;font-weight:600;padding:7px 12px;border-radius:999px;border:1px solid var(--line);background:var(--s1);color:var(--tx2);cursor:pointer;min-height:36px}\n.periodo .pb[aria-pressed=\"true\"]{background:var(--tx);border-color:var(--tx);color:#fff}\n.periodo .pcustom[hidden]{display:none}\n.periodo .pcustom{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:13px;color:var(--tx2)}\n.periodo input[type=date]{font:13px var(--mono);padding:6px 8px;border:1px solid var(--line);border-radius:8px;background:var(--s1);color:var(--tx);min-height:36px}\n.periodo .btn{min-height:36px;padding:6px 14px}\n.paviso{margin:-6px 0 14px;padding:9px 12px;border-radius:9px;background:#fff7e6;border:1px solid #f3d9a4;color:#7a4b00;font-size:13px}\n.paviso[hidden]{display:none}\n.btn{font:inherit;font-weight:700;font-size:13px;padding:9px 14px;border-radius:9px;border:1px solid var(--tx);background:var(--tx);color:#fff;cursor:pointer;min-height:40px}\n.btn.sec{background:transparent;color:var(--tx)}\n.grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:12px;align-items:start}\n.card{background:var(--s1);border:1px solid var(--line);border-radius:12px;padding:14px 16px;min-width:0;grid-column:span 12}\n.c6{grid-column:span 6}\n@media(max-width:760px){.c6{grid-column:span 12}}\n.card h2{font-size:17px;margin:0;letter-spacing:-.01em}\n.ch{display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;margin-bottom:8px}\n.note{font-size:12px;color:var(--tx3)}\n.kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border:1px solid var(--line);border-radius:12px;background:var(--s1);overflow:hidden}\n.kpi{padding:12px 14px;border-right:1px solid var(--line);border-bottom:1px solid var(--line);min-width:0}\n.kpi .l{font-size:12px;color:var(--tx2)}\n.kpi .v{font-size:23px;font-weight:800;letter-spacing:-.02em;margin:3px 0 2px;white-space:nowrap}\n.kpi .s{font:11px/1.35 var(--mono);color:var(--tx3)}\n@media(max-width:760px){.kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.kpi .v{font-size:20px}}\n.bad{color:var(--bad)} .good{color:var(--good)} .warn{color:var(--warn)}\n.alvo{border-left:4px solid var(--bad)}\n.alvo ol{margin:6px 0 0;padding-left:20px}\n.alvo li{margin:7px 0}\n.alvo li b.v{white-space:nowrap}\n.ok-msg{border-left:4px solid var(--good)}\ntable{border-collapse:collapse;width:100%;font-size:13px;font-variant-numeric:tabular-nums}\nth,td{padding:6px 7px;border-bottom:1px solid var(--grid);text-align:right;white-space:nowrap}\nth{font:600 10px/1.25 var(--mono);color:var(--tx3);text-transform:uppercase;letter-spacing:.04em;white-space:normal;vertical-align:bottom}\ntd:first-child,th:first-child{text-align:left}\ntd.t{text-align:left;white-space:normal}\ntr.tot td{font-weight:700;border-top:1.5px solid var(--tx)}\n.tw{overflow-x:auto}\n.sw{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:-1px}\n.tag{font:600 10px/1 var(--mono);padding:2px 5px;border-radius:4px;border:1px solid var(--line);color:var(--tx3);margin-left:5px;vertical-align:1px}\n.legend{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:var(--tx2);margin:2px 0 6px}\n.legend i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}\nsvg{display:block;width:100%;height:auto;overflow:visible}\nsvg text{font-family:var(--mono);font-size:10.5px;fill:var(--tx3)}\nsvg .lbl{fill:var(--tx);font-weight:600}\n.vazio{padding:30px 10px;text-align:center;color:var(--tx3)}\n.hit{cursor:default}\n.bul{display:grid;grid-template-columns:minmax(0,30%) minmax(0,1fr) auto;gap:10px;align-items:center;padding:6px 0;border-bottom:1px solid var(--grid)}\n.bul:last-child{border-bottom:0}\n.bul .n{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.bul .trk{position:relative;height:16px;background:var(--grid);border-radius:4px}\n.bul .fill{position:absolute;left:0;top:0;bottom:0;border-radius:4px}\n.bul .orc{position:absolute;top:-4px;bottom:-4px;width:2px;background:var(--tx)}\n.bul .vv{font:12px var(--mono);text-align:right;white-space:nowrap}\n.q{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;margin-left:5px;border-radius:50%;border:1.5px solid var(--acc);background:#edf7f1;color:var(--acc);font:800 11px/1 -apple-system,system-ui,sans-serif;cursor:pointer;vertical-align:2px;padding:0;text-transform:none;letter-spacing:0}\n#ajp{position:fixed;left:12px;right:12px;bottom:12px;max-width:560px;margin:0 auto;background:#14171c;color:#fff;border-radius:14px;padding:14px 16px;box-shadow:0 10px 30px rgba(0,0,0,.35);z-index:50;font-size:14px;line-height:1.5}\n#ajp b:first-child{display:block;font-size:15px;margin-bottom:4px}\n#ajp .btn{margin-top:10px;background:#fff;color:#14171c;border-color:#fff}\n.foot{font-size:11.5px;color:var(--tx3);margin-top:16px;line-height:1.5}\n@media print{\n  @page{size:A4;margin:11mm}\n  html,body{background:#fff}\n  .wrap{max-width:none;padding:0}\n  .barra,.periodo,.paviso,.q,#ajp{display:none!important}\n  .grid,.kpis{display:block!important}\n  .card,.card.c6,.card.longa{display:block;width:auto;margin:0 0 10px;border-color:#ccc;break-inside:auto;page-break-inside:auto}\n  .kpis{border:1px solid #ccc}\n  .kpi{display:inline-block;width:24.6%;vertical-align:top;border-bottom:0}\n  svg,tr,li,.bul{break-inside:avoid;page-break-inside:avoid}\n  .ch,h2{break-after:avoid;page-break-after:avoid}\n  .legend span{display:inline-block;margin-right:12px}\n  thead{display:table-header-group}\n  .tw{overflow:visible}\n  table{font-size:10.5px}\n  th,td{padding:4px 4px}\n  th{font-size:8.5px}\n} header.top{background:linear-gradient(165deg,#174d36,#2a7653);color:#fff;border-radius:0 0 24px 24px;padding:18px 18px 22px!important;margin:-1px -16px 16px;border:0!important}header.top h1,header.top .kick,header.top .stamp{color:#fff!important}header.top .stamp{opacity:.85}.periodo .pb[aria-pressed=\"true\"]{background:#1f5c43!important;border-color:#1f5c43!important;color:#fff!important}.card{border-radius:20px!important;border:1px solid #dfece4!important;box-shadow:0 2px 10px rgba(16,60,40,.05)}.kpi{border-radius:16px}.btn{border-radius:999px!important}.btn:not(.sec){background:#1f5c43!important;border-color:#1f5c43!important;color:#fff!important}@media print{header.top{background:none;color:#000;margin:0;border-radius:0}header.top h1,header.top .kick,header.top .stamp{color:#000!important}}";
function motorRelatorio(D) {
  // Roda numa janela própria (toString): traduções chegam em D.i18n (texto em português → idioma escolhido).
  var T = (function (d) {
    d = d || {};
    function norm(s) { return String(s).replace(/\s+/g, ' ').trim(); }
    return function (s, v) {
      s = String(s);
      var r = d[s];
      if (r == null) { var n = norm(s); r = d[n]; if (r == null) r = s; else r = /^\s*/.exec(s)[0] + r + /\s*$/.exec(s)[0]; }
      if (v) r = r.replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? v[k] : m; });
      return r;
    };
  })(D.i18n);
  var NOMES = {}, COR = {}, ORC = {}, COMUNS = [];
  D.cats.forEach(function (c) { NOMES[c.id] = c.nome; COR[c.id] = c.cor || '#9ca3af'; ORC[c.id] = +c.orc || 0; COMUNS.push(c.id); });
  var DIASEM = D.diasem || ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  var MESC = D.mesesc || ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']; // roda numa janela própria (toString): vêm em D
  var PEQUENO = 25;
  var catMerc = D.cats.filter(function (c) { return /mercad|grocer|[ée]picerie/i.test(c.nome); })[0];
  function addMeses(s, m) {
    var p = s.split('-'), ano = +p[0], mes = +p[1] - 1, dia = +p[2];
    var nm = mes + m, na = ano + Math.floor(nm / 12); nm = ((nm % 12) + 12) % 12;
    dia = Math.min(dia, new Date(na, nm + 1, 0).getDate());
    return na + '-' + String(nm + 1).padStart(2, '0') + '-' + String(dia).padStart(2, '0');
  }
  function hojeIso() { var n = new Date(); return n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0'); }
  function dt(s) { return new Date(s + 'T12:00:00'); }
  function dias(a, b) { return Math.round((dt(b) - dt(a)) / 864e5) + 1; }
  function addDias(s, n) { var d = dt(s); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function fD(s) { var d = dt(s); return D.lang === 'en' ? MESC[d.getMonth()] + ' ' + d.getDate() : d.getDate() + ' ' + MESC[d.getMonth()]; }
  function fDA(s) { var d = dt(s); return D.lang === 'en' ? MESC[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear() : d.getDate() + ' ' + MESC[d.getMonth()] + ' ' + d.getFullYear(); }
  function money(n, dec) {
    n = +n || 0; var neg = n < 0; n = Math.abs(n);
    var s = n.toFixed(dec === 0 ? 0 : 2), int = dec === 0 ? s : s.slice(0, -3), cent = dec === 0 ? '' : s.slice(-2);
    int = int.replace(/\B(?=(\d{3})+(?!\d))/g, D.br ? '.' : ',');
    return (neg ? '-' : '') + D.simb + ' ' + int + (cent ? (D.br ? ',' : '.') + cent : '');
  }
  function m0(n) { return money(n, 0); }
  function semS(n) { return m0(n).replace(D.simb + ' ', ''); }
  function pct(x) { return isFinite(x) ? Math.round(x * 100) + '%' : '—'; }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function val(l) { return +l.valor || 0; }
  function subDe(l) { return l.sub || (l.desc ? String(l.desc).trim() : '') || (NOMES[l.cat] || T('Sem categoria')) + T(' (sem tipo)'); }
  function nomeCat(k) { return NOMES[k] || T('Sem categoria'); }
  function corCat(k) { return COR[k] || '#9ca3af'; }
  var d = { lancamentos: D.lanc, periodo: D.periodo, limite: +D.limite || 0 };
  var $ = function (id) { return document.getElementById(id); };

  var PER = { n: 3 };
  try { var _p = JSON.parse(localStorage.getItem('mc.relper') || 'null'); if (_p && (_p.n || (_p.de && _p.ate))) PER = _p; } catch (e) {}
  function fimK(fim, k) { var d1 = addDias(fim, 1); return d1.slice(8) === '01' ? addDias(addMeses(d1, k), -1) : addMeses(fim, k); }
  function idxAtual(p, h) { var k = 0; while (h > fimK(p.fim, k) && k < 36) k++; while (h < addMeses(p.inicio, k) && k > -36) k--; return k; }
  function prepara(c, h) {
    c.dias = dias(c.inicio, c.fim);
    c.emCurso = h >= c.inicio && h <= c.fim && c.fimCheio >= h;
    c.decorridos = c.emCurso ? dias(c.inicio, h) : c.dias;
    c.parcial = !c.emCurso && c.dias < c.cheio;
    c.peso = c.emCurso ? 0 : c.dias / c.cheio;
    c.rot = fD(c.inicio) + ' – ' + fD(c.fim);
    return c;
  }
  function cicloK(p, k) { var a = addMeses(p.inicio, k), b = fimK(p.fim, k); return { inicio: a, fim: b, fimCheio: b, cheio: dias(a, b) }; }
  function cicloAtual() { var h = hojeIso(); return prepara(cicloK(d.periodo, idxAtual(d.periodo, h)), h); }
  function ciclos() {
    var p = d.periodo, h = hojeIso(), k = idxAtual(p, h), out = [];
    if (PER.n) { for (var j = k - PER.n; j <= k; j++) out.push(cicloK(p, j)); }
    else {
      var de = PER.de, ate = PER.ate > h ? h : PER.ate;
      for (var j2 = k - 120; j2 <= k; j2++) {
        var c = cicloK(p, j2); if (c.fim < de || c.inicio > ate) continue;
        if (c.inicio < de) c.inicio = de;
        if (c.fim > ate && !(h >= c.inicio && h <= c.fimCheio && ate === h)) c.fim = ate;
        out.push(c);
      }
    }
    var prim = d.lancamentos.reduce(function (m, l) { return l.data && l.data < m ? l.data : m; }, h);
    out = out.filter(function (c) { return c.fim >= prim; });
    return out.map(function (c) { return prepara(c, h); });
  }
  function rotPeriodo(nF) {
    if (PER.n) return T('nos {n} últimos ciclos fechados', { n: nF });
    return T('de {a} a {b}', { a: fDA(PER.de), b: fDA(PER.ate > hojeIso() ? hojeIso() : PER.ate) });
  }
  function calcular(lista) {
    var C = lista || ciclos(), L = d.lancamentos, h = hojeIso();
    C.forEach(function (c) {
      c.l = L.filter(function (l) { return l.data >= c.inicio && l.data <= c.fim && l.data <= h; });
      c.cat = {}; COMUNS.forEach(function (k) { c.cat[k] = 0; });
      c.comum = 0; c.n = 0;
      c.l.forEach(function (l) { if (c.cat[l.cat] === undefined) c.cat[l.cat] = 0; c.cat[l.cat] += val(l); c.comum += val(l); if (val(l) > 0) c.n++; });
      c.fator = c.emCurso ? c.dias / Math.max(1, c.decorridos) : 1;
      c.projCat = {}; Object.keys(c.cat).forEach(function (k) { c.projCat[k] = c.cat[k]; });
      c.proj = c.comum;
      if (c.emCurso) {
        var R = restanteCiclo(); c.R = R;
        Object.keys(R.cat).forEach(function (k) { c.projCat[k] = (c.projCat[k] || 0) + R.cat[k]; });
        c.proj = c.comum + R.tot;
      }
    });
    return C;
  }
  /* Projeção pela FREQUÊNCIA (16/11/2026), não por dia: para cada lugar, quantas
     vezes você vai por ciclo e quanto gasta por ida (últimos ciclos fechados, até 6).
     Nos dias que faltam conta o MENOR entre frequência × dias que faltam ÷ dias do
     ciclo e frequência − idas já feitas no ciclo. Compra sem histórico não se repete.
     Sem ciclo fechado no app, cai no ritmo por dia. */
  function normNome(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
  function chaveLugar(l) { return l.cat + '|' + (normNome(subDe(l)) || subDe(l).toLowerCase()); }
// Incerteza da projeção (01/12/2026): o valor por ida é a média sem os exageros (idas acima de Q3 + 1,5×IQR
  // contam pelo teto, a partir de 4 idas) e a faixa vem de duas variações: quantas idas vão acontecer (Poisson:
  // variância = número esperado de idas) e quanto custa cada ida (variância entre as idas). Soma das variâncias
  // dos lugares → desvio padrão do que ainda vai entrar → faixa de 80% (± 1,28 desvio).
  function estatIdas(vals) {
    var n = vals.length; if (!n) return { t: 0, m2: 0, cv: null };
    var v = vals.slice().sort(function (a, b) { return a - b; });
    if (n >= 4) {
      var q = function (p) { var i = (n - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return v[lo] + (v[hi] - v[lo]) * (i - lo); };
      var teto = q(0.75) + 1.5 * (q(0.75) - q(0.25)); v = v.map(function (x) { return Math.min(x, teto); });
    }
    var mu = v.reduce(function (a, b) { return a + b; }, 0) / n, m2 = v.reduce(function (a, b) { return a + b * b; }, 0) / n;
    var sd = n >= 2 ? Math.sqrt(Math.max(0, m2 - mu * mu) * n / (n - 1)) : null;
    return { t: mu, m2: m2, cv: sd !== null && mu > 0 ? sd / mu : null };
  }
  function faixaProj(lugares, gasto, nHist) {
    var cvs = lugares.map(function (s) { return s.est && s.est.cv; }).filter(function (c) { return c !== null && c !== undefined; }).sort(function (a, b) { return a - b; });
    var cvP = cvs.length ? cvs[Math.floor(cvs.length / 2)] : 0.5, vari = 0, aindaVem = 0;
    lugares.forEach(function (s) {
      aindaVem += s.esperV || 0; if (!(s.esperN > 0) || !s.ticket) return;
      var cv = s.est && s.est.cv !== null && s.est.cv !== undefined ? s.est.cv : cvP;
      vari += s.esperN * s.ticket * s.ticket * (1 + cv * cv);
    });
    var sd = Math.sqrt(vari), fim = gasto + aindaVem;
    return { sd: sd, baixo: Math.max(gasto, fim - 1.2816 * sd), alto: fim + 1.2816 * sd, conf: nHist >= 6 ? 'alta' : nHist >= 3 ? 'media' : 'baixa' };
  }
  function historico() {
    var p = d.periodo, h = hojeIso(), k = idxAtual(p, h), L = d.lancamentos;
    var prim = L.reduce(function (m, l) { return l.data && l.data < m ? l.data : m; }, h), H = [];
    for (var j = k - 1; j >= k - 24 && H.length < 6; j--) {
      var c = cicloK(p, j);
      if (c.fim < prim || dias(c.inicio < prim ? prim : c.inicio, c.fim) < 0.8 * c.cheio) break;
      H.push(c);
    }
    return H;
  }
  function restanteCiclo() {
    var h = hojeIso(), at = prepara(cicloK(d.periodo, idxAtual(d.periodo, h)), h), L = d.lancamentos;
    var rest = Math.max(0, at.dias - at.decorridos), H = historico();
    var R = { cat: {}, tot: 0, lugares: [], porChave: {}, nHist: H.length, rest: rest, linear: !H.length, ciclo: at }, m = {};
    function pega(l) { var k = chaveLugar(l); if (!m[k]) m[k] = { chave: k, nome: subDe(l), cat: l.cat, nH: 0, vH: 0, n: 0, v: 0 }; return m[k]; }
    H.forEach(function (c) { L.forEach(function (l) { if (l.data < c.inicio || l.data > c.fim) return; var s = pega(l); s.vH += val(l); s.dH = s.dH || {}; if (val(l) > 0 && !(l.data in s.dH)) s.nH++; s.dH[l.data] = (s.dH[l.data] || 0) + val(l); }); });
    L.forEach(function (l) { if (l.data < at.inicio || l.data > h) return; var s = pega(l); s.v += val(l); s.dA = s.dA || {}; if (val(l) > 0 && !s.dA[l.data]) { s.dA[l.data] = 1; s.n++; } });
    Object.keys(m).forEach(function (k) {
      var s = m[k];
      if (R.linear) { s.freq = 0; s.ticket = s.n ? s.v / s.n : 0; s.esperV = at.decorridos ? s.v * rest / at.decorridos : 0; s.esperN = s.ticket ? s.esperV / s.ticket : 0; }
      else { s.est = estatIdas(Object.keys(s.dH || {}).map(function (x) { return s.dH[x]; }).filter(function (x) { return x > 0; })); s.freq = s.nH / H.length; s.ticket = s.nH ? s.est.t : 0; s.esperN = Math.min(s.freq * rest / at.dias, Math.max(0, s.freq - s.n)); s.esperV = s.esperN * s.ticket; }
      R.cat[s.cat] = (R.cat[s.cat] || 0) + s.esperV; R.tot += s.esperV; R.porChave[k] = s; R.lugares.push(s);
    });
    R.lugares.sort(function (a, b) { return b.esperV - a.esperV; });
    var gastoAt = 0; L.forEach(function (l) { if (l.data >= at.inicio && l.data <= h) gastoAt += val(l); });
    R.faixa = R.linear ? null : faixaProj(R.lugares, gastoAt, H.length);
    return R;
  }
  function nVezesM(n) { return n === 1 ? T('1 vez') : T('{n} vezes', { n: n }); }
  function vezes(x) { x = +x || 0; var r = Math.round(x); return x < 0.75 ? T('menos de 1 vez') : nVezesM(r); }
  function idasFaltam(e) {
    if (e < 0.95) return T('talvez 1 (') + Math.round(e * 100) + T('% de chance)');
    var r = Math.round(e); return Math.abs(e - r) < 0.25 ? T('cerca de {vezes}', { vezes: nVezesM(r) }) : T('{a} a {b} vezes', { a: Math.floor(e), b: Math.ceil(e) });
  }
  function blocoFrequencia(at, lim) {
    var R = at.R; if (!R) return '';
    var base = R.linear ? T('no ritmo por dia (ainda não há ciclo fechado para medir a sua frequência)') : T('pela sua frequência nos últimos ') + R.nHist + (R.nHist === 1 ? T(' ciclo') : T(' ciclos'));
    var cls = lim > 0 && at.proj > lim ? 'bad' : '';
    var x = '<p style="margin:0 0 8px">' + (R.rest > 0 ? T('Faltam ') + R.rest + (R.rest === 1 ? T(' dia') : T(' dias')) + '. ' + (R.tot >= 1 ? T('Ainda devem entrar cerca de <b>') + m0(R.tot) + '</b>, ' + base : T('Não deve entrar mais nada, ') + base) +
      T(' → o ciclo fecha em <b class="') + cls + '">' + m0(at.proj) + '</b>' + (lim > 0 ? ' (' + pct(at.proj / lim) + T(' do limite)') : '') + '.' : T('O ciclo fecha hoje em <b class="') + cls + '">' + m0(at.proj) + '</b>.') + '</p>';
    if (R.linear) return x;
    var cont = {}; R.lugares.forEach(function (s) { var k = s.nome.toLowerCase(); cont[k] = (cont[k] || 0) + 1; });
    function nomeL(s) { return '<b>' + esc(s.nome) + '</b>' + (cont[s.nome.toLowerCase()] > 1 ? ' <span class="note">(' + esc(nomeCat(s.cat)) + ')</span>' : ''); }
    var vem = R.lugares.filter(function (s) { return s.esperV >= 5; }).slice(0, 6);
    if (R.rest > 0 && vem.length) {
      var ex = vem.filter(function (s) { return s.esperN < 0.95; })[0];
      x += T('<p class="note" style="margin:0 0 4px"><b>O que ainda deve entrar até ') + fD(R.ciclo.fim) + T('</b> · pelo seu costume nos últimos ') + R.nHist + (R.nHist === 1 ? T(' ciclo') : T(' ciclos')) + '</p>' +
        T('<div class="tw"><table><thead><tr><th>Onde</th><th>Você costuma ir') + q('costuma') + T('</th><th>Neste ciclo, até hoje') + q('nociclo') + T('</th><th>Nos ') + R.rest + (R.rest === 1 ? T(' dia') : T(' dias')) + T(' que faltam') + q('faltam') + T('</th><th>Entra na projeção') + q('entra') + '</th></tr></thead><tbody>' +
        vem.map(function (s) { return '<tr><td class="t">' + nomeL(s) + '</td><td class="t">' + vezes(s.freq) + T(' por ciclo, ') + m0(s.ticket) + ' cada</td><td>' + (s.n ? s.n + (s.n === 1 ? T(' vez') : T(' vezes')) : T('nenhuma')) + '</td><td class="t">' + idasFaltam(s.esperN) + '</td><td><b>' + m0(s.esperV) + '</b></td></tr>'; }).join('') +
        T('</tbody></table></div><p class="note" style="margin:4px 0 10px">Como ler: nos dias que faltam, conta só as idas que ainda cabem no seu costume. ') +
        (ex ? T('Quando é menos de uma ida, entra só a parte da chance: ') + esc(ex.nome) + ' tem ' + Math.round(ex.esperN * 100) + T('% de chance × ') + m0(ex.ticket) + T(' por ida ≈ ') + m0(ex.esperV) + '. ' : '') +
        T('Se você não for, o ciclo fecha abaixo da projeção.</p>');
    }
    var mais = R.lugares.filter(function (s) { return s.n >= 2 && s.n >= s.freq + 1; }).map(function (s) { s.extraV = s.v - s.freq * s.ticket; return s; })
      .filter(function (s) { return s.extraV >= 10; }).sort(function (a, b) { return b.extraV - a.extraV; }).slice(0, 6);
    if (mais.length) x += T('<p class="note" style="margin:0 0 4px"><b>Neste ciclo você foi mais vezes que de costume</b></p><ul style="margin:0 0 10px;padding-left:20px">') +
      mais.map(function (s) { return '<li>' + nomeL(s) + ': ' + s.n + T(' vezes, ') + m0(s.v) + T(' (você costuma ir ') + vezes(s.freq) + T(' por ciclo, cerca de ') + m0(s.vH / R.nHist) + ') → <span class="bad">' + m0(s.extraV) + T(' a mais</span></li>'); }).join('') + '</ul>';
    var novos = R.lugares.filter(function (s) { return !s.nH && s.v >= 50; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 4);
    if (novos.length) x += T('<p class="note" style="margin:0 0 4px"><b>Gastos que não aparecem nos ciclos anteriores</b> (não foram projetados de novo)</p><ul style="margin:0 0 10px;padding-left:20px">') +
      novos.map(function (s) { return '<li>' + nomeL(s) + ': ' + m0(s.v) + (s.n > 1 ? T(' em {n} vezes', { n: s.n }) : '') + '</li>'; }).join('') + '</ul>';
    return x;
  }

  var PRINT = false;

  // Ajuda "?" (20/11/2026): toque abre uma explicação embaixo; some ao imprimir/salvar PDF.
  var AJ = {
    proj: [T('Gasto projetado no ciclo'), T('Quanto o ciclo atual deve fechar: o que você já gastou + o que ainda deve entrar pelo seu costume de compras nos últimos ciclos. Com outros períodos escolhidos, mostra a média por ciclo.')],
    acima: [T('Ciclos acima do limite'), T('Em quantos dos ciclos analisados o gasto passou do limite. Ciclos cortados pelas datas escolhidas contam proporcionalmente.')],
    atual: [T('Ciclo atual até hoje'), T('Quanto já foi gasto no ciclo atual, do primeiro dia até hoje, e em qual dia do ciclo você está. A projeção é onde ele deve fechar.')],
    pordia: [T('Pode gastar por dia'), T('Quanto ainda sobra do limite, dividido pelos dias que faltam no ciclo. Se o limite já foi passado, fica em zero: o recado é gastar só o essencial.')],
    atacar: [T('Onde atacar primeiro'), T('Categorias que estão (ou vão ficar, pela projeção) acima do orçamento, da maior diferença para a menor, com os lugares que mais pesam em cada uma.')],
    porciclo: [T('Gasto por ciclo'), T('Cada barra é um ciclo (o seu período, mês a mês), dividida por categoria. A linha tracejada é o limite. O ciclo com * está em andamento.')],
    catciclo: [T('Categorias: ciclo a ciclo × orçamento'), T('Quanto cada categoria gastou em cada ciclo.<br><br><b>Projeção do atual</b>: onde o ciclo em curso deve fechar.<br><b>Base / Média por ciclo</b>: o número usado para comparar com o orçamento.<br><b>× orç.</b>: Base ÷ orçamento. Acima de 100% (vermelho) = acima do orçamento.')],
    ritmo: [T('Ritmo do ciclo atual'), T('Compara o que você já gastou com o que <b>deveria</b> ter gasto até hoje se dividisse o limite igualmente pelos dias.<br><br>"Adiantado" = gastou mais rápido que o limite permite. Mostra também quanto pode gastar por dia daqui para a frente e o que ainda deve entrar.')],
    costuma: [T('Você costuma ir'), T('Quantas vezes você vai a esse lugar por ciclo e quanto gasta por ida, pela média dos últimos ciclos fechados (até 6).')],
    nociclo: [T('Neste ciclo, até hoje'), T('Quantas vezes você já foi a esse lugar desde o começo do ciclo atual.')],
    faltam: [T('Nos dias que faltam'), T('Quantas idas ainda devem acontecer até o fim do ciclo, pelo seu costume. Só conta as idas que ainda cabem: se você já foi as vezes de sempre, não conta mais. Menos de uma ida aparece como chance (ex.: "talvez 1, 40% de chance").')],
    entra: [T('Entra na projeção'), T('Quanto esse lugar soma na projeção do ciclo: idas que faltam × gasto por ida. Com chance de ida, entra só a parte da chance (40% × CA$ 80 = CA$ 32). Se você não for, o ciclo fecha abaixo da projeção.')],
    onde: [T('Para onde o dinheiro vai'), T('Os lugares (subcategoria ou descrição) onde mais foi dinheiro.<br><br><b>Por ciclo</b>: quanto vai ali, em média, em cada ciclo.<br><b>Média por compra</b>: total ÷ número de compras.<br><b>Último × anterior</b>: quanto subiu (▲) ou caiu (▼) do penúltimo para o último ciclo fechado.')],
    indices: [T('Índices de comportamento'), T('Números que mostram <b>hábitos</b>: muitos gastos pequenos, idas ao mercado, dias com gasto, fim de semana e concentração em poucos lugares. A coluna da direita explica cada um.')],
    diasem: [T('Gasto por dia da semana'), T('Quanto você gasta, em média, em cada dia da semana. Laranja = sábado e domingo.')]
  };
  var KQ = {}; KQ[T('Gasto projetado no ciclo')] = 'proj'; KQ[T('Gasto médio por ciclo')] = 'proj'; KQ[T('Ciclos acima do limite')] = 'acima'; KQ[T('Ciclo atual até hoje')] = 'atual'; KQ[T('Pode gastar por dia')] = 'pordia';
  function q(k) { return PRINT ? '' : '<button type="button" class="q" data-q="' + k + '" aria-label="O que é isto?">?</button>'; }
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-q]') : null, box = document.getElementById('ajp');
    if (!b) { if (box && !e.target.closest('#ajp')) box.remove(); return; }
    e.preventDefault();
    var a = AJ[b.getAttribute('data-q')]; if (!a) return;
    if (box) box.remove();
    box = document.createElement('div'); box.id = 'ajp'; box.setAttribute('role', 'dialog');
    box.innerHTML = '<b>' + a[0] + '</b><div>' + a[1] + T('</div><button type="button" class="btn" onclick="this.parentNode.remove()">Entendi</button>');
    document.body.appendChild(box);
  });
  function niceMax(v) { if (v <= 0) return 1; var p = Math.pow(10, Math.floor(Math.log10(v))), f = v / p; var st = [1, 1.2, 1.6, 2, 2.4, 3, 4, 5, 6, 8, 10].find(function (x) { return f <= x * 1.0001; }); return st * p; }
  function largura(def) { if (PRINT) return 740; var c = $('conteudo'); var cw = (c && c.clientWidth) || def; return Math.round(Math.min(def, Math.max(320, cw - 34))); }
  function barrasCiclo(C, lim, cats) {
    var W = largura(1000), H = 270, ml = 50, mr = 10, mt = 24, mb = 34, iw = W - ml - mr, ih = H - mt - mb;
    var tot = C.map(function (c) { return cats.reduce(function (s, k) { return s + (c.cat[k] || 0); }, 0); });
    var projs = C.map(function (c, i) { return c.emCurso ? cats.reduce(function (s, k) { return s + (c.projCat[k] || 0); }, 0) : tot[i]; });
    var mx = niceMax(Math.max.apply(null, projs.concat([lim * 1.05, 1])));
    var n = C.length, bw = iw / n, w = Math.min(150, bw * .5);
    var g = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Gasto por ciclo">';
    for (var i = 0; i <= 4; i++) { var y = mt + ih - ih * i / 4; g += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + y + '" y2="' + y + '" stroke="var(--grid)"/><text x="' + (ml - 6) + '" y="' + (y + 3.5) + '" text-anchor="end">' + semS(mx * i / 4) + '</text>'; }
    C.forEach(function (c, i) {
      var x = ml + i * bw + (bw - w) / 2, y = mt + ih;
      if (c.emCurso && projs[i] - tot[i] > mx * 0.04) {
        var hp = ih * projs[i] / mx;
        g += '<rect x="' + x + '" y="' + (mt + ih - hp) + '" width="' + w + '" height="' + hp + '" fill="none" stroke="var(--tx3)" stroke-dasharray="4 3" rx="4"/>';
        g += '<text x="' + (x + w / 2) + '" y="' + (mt + ih - hp - 6) + '" text-anchor="middle" style="font-weight:600;fill:var(--tx2)">proj. ' + semS(projs[i]) + '</text>';
      }
      cats.forEach(function (k) {
        var v = c.cat[k] || 0; if (!v) return; var hh = ih * v / mx;
        g += '<rect x="' + x + '" y="' + (y - hh) + '" width="' + w + '" height="' + Math.max(0, hh - 1.5) + '" fill="' + corCat(k) + '"/>';
        if (hh > 16) g += '<text x="' + (x + w / 2) + '" y="' + (y - hh / 2 + 3.5) + '" text-anchor="middle" style="fill:#fff;font-weight:600;font-size:10px">' + semS(v) + '</text>';
        y -= hh;
      });
      g += '<text class="lbl" x="' + (x + w / 2) + '" y="' + (y - 6) + '" text-anchor="middle">' + m0(tot[i]) + '</text>';
      g += '<text x="' + (x + w / 2) + '" y="' + (H - mb + 15) + '" text-anchor="middle">' + fD(c.inicio) + ' –</text><text x="' + (x + w / 2) + '" y="' + (H - mb + 27) + '" text-anchor="middle">' + fD(c.fim) + (c.emCurso ? ' *' : '') + '</text>';
    });
    if (lim > 0) { var yl = mt + ih - ih * lim / mx; g += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + yl + '" y2="' + yl + '" stroke="var(--bad)" stroke-width="1.5" stroke-dasharray="6 4"/>'; }
    return g + '</svg>';
  }
  function acumulado(C, lim) {
    var W = largura(1000), H = 240, ml = 58, mr = 12, mt = 16, mb = 30, iw = W - ml - mr, ih = H - mt - mb;
    var N = Math.max.apply(null, C.map(function (c) { return c.dias; }));
    var series = C.map(function (c) {
      var por = {}; c.l.forEach(function (l) { por[l.data] = (por[l.data] || 0) + val(l); });
      var a = [], s = 0; for (var i = 0; i < c.decorridos; i++) { s += por[addDias(c.inicio, i)] || 0; a.push(s); } return a;
    });
    var mx = niceMax(Math.max.apply(null, [lim * 1.05, 1].concat(series.map(function (s) { return s.length ? s[s.length - 1] : 0; }))));
    var X = function (i) { return ml + iw * i / Math.max(1, N - 1); }, Y = function (v) { return mt + ih - ih * v / mx; };
    var g = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Gasto acumulado no ciclo">';
    for (var i = 0; i <= 4; i++) { var y = Y(mx * i / 4); g += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + y + '" y2="' + y + '" stroke="var(--grid)"/><text x="' + (ml - 6) + '" y="' + (y + 3.5) + '" text-anchor="end">' + semS(mx * i / 4) + '</text>'; }
    if (lim > 0) g += '<line x1="' + X(0) + '" y1="' + Y(0) + '" x2="' + X(N - 1) + '" y2="' + Y(lim) + '" stroke="var(--bad)" stroke-dasharray="6 4" stroke-width="1.3"/><text x="' + X(Math.round(N * .55)) + '" y="' + (Y(lim * .55) + 16) + T('" text-anchor="start" style="fill:var(--bad);font-weight:600">ritmo do limite</text>');
    var cores = ['#c3c9d2', '#9aa3b0', '#5b6573', 'var(--acc)'];
    series.forEach(function (s, j) {
      if (!s.length) return; var p = '';
      s.forEach(function (v, i) { p += (i ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(v).toFixed(1); });
      var cor = cores[j + (4 - series.length)];
      g += '<path d="' + p + '" fill="none" stroke="' + cor + '" stroke-width="' + (j === series.length - 1 ? 2.6 : 1.6) + '"/>';
      var u = s.length - 1; g += '<circle cx="' + X(u) + '" cy="' + Y(s[u]) + '" r="3.5" fill="' + cor + '"/>';
      if (j === series.length - 1) g += '<text class="lbl" x="' + (X(u) + 7) + '" y="' + (Y(s[u]) - 7) + '">' + m0(s[u]) + T(' até hoje</text>');
    });
    [1, 8, 15, 22, 29].forEach(function (dd) { if (dd <= N) g += '<text x="' + X(dd - 1) + '" y="' + (H - mb + 16) + '" text-anchor="middle">' + T('dia ') + dd + '</text>'; });
    return g + '</svg><div class="legend">' + C.map(function (c, j) { return '<span><i style="background:' + cores[j + (4 - C.length)] + '"></i>' + esc(c.rot) + (c.emCurso ? T(' (atual)') : T(' · fechou em ') + m0(c.comum)) + '</span>'; }).join('') + '</div>';
  }
  function colunas(rows, o) {
    var W = largura(o.w || 470), H = o.h || 200, ml = 50, mr = 8, mt = 20, mb = 26, iw = W - ml - mr, ih = H - mt - mb;
    var mx = niceMax(Math.max.apply(null, rows.map(function (r) { return r.v; }).concat([1])));
    var n = rows.length, bw = iw / n, w = Math.min(46, bw * .62);
    var g = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.aria) + '">';
    for (var i = 0; i <= 4; i++) { var y = mt + ih - ih * i / 4; g += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + y + '" y2="' + y + '" stroke="var(--grid)"/><text x="' + (ml - 6) + '" y="' + (y + 3.5) + '" text-anchor="end">' + semS(mx * i / 4) + '</text>'; }
    rows.forEach(function (r, i) {
      var x = ml + i * bw + (bw - w) / 2, hh = ih * r.v / mx;
      g += '<rect x="' + x + '" y="' + (mt + ih - hh) + '" width="' + w + '" height="' + hh + '" rx="3" fill="' + (r.c || 'var(--acc)') + '"/>';
      if (r.v > 0) g += '<text class="lbl" x="' + (x + w / 2) + '" y="' + (mt + ih - hh - 5) + '" text-anchor="middle">' + semS(r.v) + '</text>';
      g += '<text x="' + (x + w / 2) + '" y="' + (H - mb + 15) + '" text-anchor="middle">' + esc(r.lab) + '</text>';
    });
    return g + '</svg>';
  }
  function kpi(l, v, s) { return '<div class="kpi"><div class="l">' + l + (KQ[l] ? q(KQ[l]) : '') + '</div><div class="v">' + v + '</div><div class="s">' + s + '</div></div>'; }
  function linhaI(a, b, c) { return '<tr><td class="t"><b>' + a + '</b></td><td>' + b + '</td><td class="t note">' + c + '</td></tr>'; }
  function topSubs(C, nEq, RF) {
    var m = {}, comumT = 0, ult = C[C.length - 1], ant = C[C.length - 2];
    C.forEach(function (c) {
      c.l.forEach(function (l) {
        var nome = subDe(l), k = l.cat + '|' + (normNome(nome) || nome.toLowerCase()); comumT += val(l);
        if (!m[k]) m[k] = { nome: nome, cat: l.cat, tot: 0, n: 0, ult: 0, ant: 0, d: {} };
        m[k].tot += val(l); if (val(l) > 0 && !m[k].d[l.data]) { m[k].d[l.data] = 1; m[k].n++; } // compras = dias com compra ali
        if (c === ult) m[k].ult += val(l); if (c === ant) m[k].ant += val(l);
      });
    });
    return Object.keys(m).map(function (k) { var s = m[k]; s.porCiclo = RF ? s.tot + ((RF.porChave[k] || {}).esperV || 0) : s.tot / (nEq || C.length || 1); s.share = comumT ? s.tot / comumT : 0; return s; }).sort(function (a, b) { return b.tot - a.tot; });
  }

  function render() {
    var el = $('conteudo');
    if (!d.lancamentos.length) { el.innerHTML = T('<div class="vazio">Ainda não há lançamentos.</div>'); return; }
    var C = calcular(), lim = d.limite;
    var atual = calcular([cicloAtual()])[0], fech = C.filter(function (c) { return !c.emCurso; }), temAtual = C.some(function (c) { return c.emCurso; });
    var h = hojeIso();
    if (!C.length) { el.innerHTML = T('<div class="vazio">Não há lançamentos nesse período. Escolha outras datas.</div>'); $('stamp').innerHTML = ''; return; }
    $('stamp').innerHTML = T('Período <b>') + fDA(C[0].inicio) + ' – ' + fDA(C[C.length - 1].fim) + '</b><br>' + d.lancamentos.length + T(' lançamentos no app<br>Gerado em ') + fDA(h);
    var MIN_PESO = 0.5;
    fech.forEach(function (c) { c.naMedia = c.peso >= MIN_PESO; });
    var curtos = fech.filter(function (c) { return !c.naMedia; });
    var F = fech.filter(function (c) { return c.naMedia; }), usaAtual = !F.length;
    if (usaAtual) { atual.peso = 1; atual.naMedia = true; F = [atual]; }
    var R = atual.R, restam = atual.dias - atual.decorridos;
    var nC = F.length || 1, nEq = F.reduce(function (s, c) { return s + c.peso; }, 0) || 1;
    var RP = usaAtual ? T('ciclo atual (') + esc(atual.rot) + T(', dia ') + atual.decorridos + T(' de ') + atual.dias + ')' : rotPeriodo(F.length);
    var notaCurtos = curtos.length ? T('Ciclos cortados com menos da metade dos dias (') + curtos.map(function (c) { return esc(c.rot); }).join(', ') + T(') aparecem só como referência e não entram nas médias. ') : '';
    // Aviso quando os botões de período não mudam nada porque os lançamentos começam depois (17/11/2026)
    var prim = d.lancamentos.reduce(function (m, l) { return l.data && l.data < m ? l.data : m; }, h);
    var semHist = prim >= atual.inicio;
    var av = $('pAviso');
    if (av) {
      var msgAv = '';
      if (semHist) msgAv = T('Seus lançamentos começam em <b>') + fDA(prim) + T('</b>, dentro do ciclo atual. Por isso 3, 6 e 12 ciclos mostram o mesmo relatório por enquanto. O primeiro ciclo fecha em <b>') + fDA(atual.fim) + T('</b> e, a partir daí, os botões passam a comparar ciclos.');
      else if (PER.n && fech.length < PER.n) msgAv = T('Seus lançamentos começam em <b>') + fDA(prim) + T('</b>: só há <b>') + fech.length + (fech.length === 1 ? T(' ciclo fechado') : T(' ciclos fechados')) + T('</b> com dados, então ') + PER.n + T(' ciclos mostra o mesmo que ') + fech.length + '.';
      av.innerHTML = msgAv; av.hidden = !msgAv;
    }
    var dicaSemFech = semHist ? T('o primeiro ciclo fecha em ') + fD(atual.fim) : T('nenhum ciclo fechado no período; escolha "3 ciclos"');
    var notaBase = usaAtual ? T('Não há ciclo fechado no período escolhido: a base é o ciclo atual (o que já gastou + o que ainda deve entrar pela sua frequência). ') + (semHist ? T('Os ciclos fechados aparecem a partir de ') + fD(atual.fim) + '. ' : T('Para comparar com ciclos inteiros, escolha "3 ciclos". ')) : '';
    function mediaCat(k) { return usaAtual ? (atual.projCat[k] || 0) : F.reduce(function (s, c) { return s + (c.cat[k] || 0); }, 0) / nEq; }
    var mediaComum = usaAtual ? atual.proj : F.reduce(function (s, c) { return s + c.comum; }, 0) / nEq;
    var acima = F.filter(function (c) { return lim > 0 && c.comum / c.peso > lim; }).length;
    var cats = COMUNS.concat(Object.keys(C.reduce(function (m, c) { Object.keys(c.cat).forEach(function (k) { if (COMUNS.indexOf(k) < 0 && c.cat[k]) m[k] = 1; }); return m; }, {})));

    var html = '<div class="kpis">' +
      kpi(usaAtual ? T('Gasto projetado no ciclo') : T('Gasto médio por ciclo'), m0(mediaComum), (lim > 0 ? '<span class="' + (mediaComum > lim ? 'bad' : 'good') + '">' + pct(mediaComum / lim) + T(' do limite de ') + m0(lim) + '</span>' : T('sem limite definido no app')) +
        (usaAtual && atual.R && atual.R.faixa && atual.R.rest > 0 ? '<br>' + T('faixa provável ') + m0(atual.R.faixa.baixo) + ' – ' + m0(atual.R.faixa.alto) + ' · ' + (atual.R.faixa.conf === 'alta' ? T('confiança alta') : atual.R.faixa.conf === 'media' ? T('confiança média') : T('confiança baixa')) : '')) +
      (usaAtual ? kpi(T('Ciclos acima do limite'), '—', dicaSemFech) :
        kpi(T('Ciclos acima do limite'), lim > 0 ? acima + T(' de ') + nC : '—', lim > 0 ? RP + (F.some(function (c) { return c.parcial; }) ? T(' (cortados, proporcional)') : '') : T('defina o limite no app'))) +
      kpi(T('Ciclo atual até hoje'), m0(atual.comum), T('dia ') + atual.decorridos + T(' de ') + atual.dias + T(' · projeção <b class="') + (lim > 0 && atual.proj > lim ? 'bad' : '') + '">' + m0(atual.proj) + '</b>' +
        (!usaAtual && atual.R && atual.R.faixa && atual.R.rest > 0 ? '<br>' + T('faixa provável ') + m0(atual.R.faixa.baixo) + ' – ' + m0(atual.R.faixa.alto) + ' · ' + (atual.R.faixa.conf === 'alta' ? T('confiança alta') : atual.R.faixa.conf === 'media' ? T('confiança média') : T('confiança baixa')) : '')) +
      (function () {
        var rest = atual.dias - atual.decorridos, livre = lim - atual.comum;
        if (!(lim > 0)) return kpi(T('Pode gastar por dia'), '—', T('defina o limite no app'));
        if (rest <= 0) return kpi(T('Pode gastar por dia'), '—', T('último dia do ciclo'));
        if (livre <= 0) return kpi(T('Pode gastar por dia'), '<span class="bad">' + m0(0) + '</span>', T('limite passado em ') + m0(-livre) + T(' · só o essencial até ') + fD(atual.fim));
        return kpi(T('Pode gastar por dia'), m0(livre / rest), m0(livre) + T(' livres · ') + rest + T(' dias até ') + fD(atual.fim));
      })() + '</div>';

    var alvos = COMUNS.map(function (k) {
      var orc = ORC[k] || 0, med = mediaCat(k), estouros = F.filter(function (c) { return orc > 0 && (c.cat[k] || 0) / c.peso > orc; }).length;
      return { k: k, orc: orc, med: med, exc: orc > 0 ? med - orc : 0, estouros: estouros };
    }).filter(function (a) { return a.med > 0; });
    var ruins = alvos.filter(function (a) { return a.orc > 0 && a.exc > 0; }).sort(function (a, b) { return b.exc - a.exc; });
    var semOrc = alvos.filter(function (a) { return !a.orc; });
    var subsTop = topSubs(F, nEq, usaAtual ? R : null);
    html += '<div class="grid" style="margin-top:12px">';
    if (ruins.length) {
      html += T('<section class="card alvo"><div class="ch"><h2>Onde atacar primeiro') + q('atacar') + '</h2><span class="note">' + (usaAtual ? T('projeção') : T('média por ciclo')) + ', ' + RP + T(' × orçamento da categoria</span></div><ol>') +
        ruins.map(function (a) {
          var sub = subsTop.filter(function (s) { return s.cat === a.k; }).slice(0, 2);
          if (usaAtual) {
            var ja = atual.cat[a.k] || 0, vem = R.cat[a.k] || 0;
            return '<li><b>' + esc(nomeCat(a.k)) + T('</b>: já gastou <b class="v">') + m0(ja) + T('</b> de <b class="v">') + m0(a.orc) + '</b>' +
              (restam > 0 ? (vem >= 1 ? T('; pela sua frequência ainda devem entrar <b class="v">') + m0(vem) + '</b>' : T('; pela sua frequência não deve entrar mais nada')) + T(' → fecha em <b class="v">') + m0(a.med) + '</b>' : '') +
              ', <b class="v bad">' + m0(a.exc) + T(' acima (') + pct(a.med / a.orc) + T(' do orçamento)</b>.') +
              (sub.length ? T(' O peso maior está em ') + sub.map(function (s) {
                var f = R.porChave[s.cat + '|' + (normNome(s.nome) || s.nome.toLowerCase())];
                return '<b>' + esc(s.nome) + '</b> (' + m0(s.tot) + T(' em ') + s.n + (s.n === 1 ? T(' ida') : T(' idas')) + (f && f.nH ? T('; você costuma ir ') + vezes(f.freq) + T(' por ciclo') : '') + ')';
              }).join(' e ') + '.' : '') + '</li>';
          }
          return '<li><b>' + esc(nomeCat(a.k)) + T('</b>: gasta em média <b class="v">') + m0(a.med) + T('</b> por ciclo, orçamento <b class="v">') + m0(a.orc) + '</b> → <b class="v bad">' + m0(a.exc) + T(' acima (') + pct(a.med / a.orc) + T(' do orçamento)</b>. Estourou em ') + a.estouros + T(' de ') + nC + T(' ciclos.') +
            (sub.length ? T(' O peso maior está em ') + sub.map(function (s) { return '<b>' + esc(s.nome) + '</b> (' + m0(s.porCiclo) + T('/ciclo: ') + vezes(s.n / nEq) + T(' por ciclo, ') + m0(s.tot / s.n) + T(' cada)'); }).join(T(' e ')) + '.' : '') + '</li>';
        }).join('') +
        '</ol>' + (lim > 0 && mediaComum > lim ? '<p class="note" style="margin:8px 0 0">' + (usaAtual ?
          (restam > 0 ? T('Faltam ') + restam + (restam === 1 ? T(' dia') : T(' dias')) + '. ' + (atual.comum >= lim ? T('O limite de ') + m0(lim) + T(' já foi passado em <b class="bad">') + m0(atual.comum - lim) + T('</b>: o que dá para fazer agora é não somar mais, só o essencial até ') + fD(atual.fim) + '.' : T('Sobram <b>') + m0(lim - atual.comum) + T('</b> do limite, mas pela sua frequência devem entrar ') + m0(R.tot) + T('. Corte ou adie ') + m0(mediaComum - lim) + T(' disso.')) : T('O ciclo fecha hoje.')) + T(' Para o próximo ciclo, veja no Ritmo onde você foi mais vezes que de costume.')
          : T('Para voltar ao limite, o gasto precisa cair <b class="bad">') + m0(mediaComum - lim) + T(' por ciclo</b> (cerca de ') + m0((mediaComum - lim) / (atual.dias / 7)) + T(' por semana).')) + '</p>' : '') + '</section>';
    } else {
      html += T('<section class="card ok-msg"><div class="ch"><h2>Onde atacar primeiro') + q('atacar') + '</h2></div><p style="margin:0">' + (alvos.some(function (a) { return a.orc > 0; }) ? T('Nenhuma categoria com orçamento está acima na média, ') + RP + '.' : T('Nenhuma categoria tem orçamento definido no app, então não há com o que comparar.')) +
        (lim > 0 && mediaComum > lim ? T(' Mas o <b>total</b> está ') + m0(mediaComum - lim) + T(' acima do limite por ciclo: o limite é menor que a soma dos orçamentos, ou há gasto em categoria sem orçamento.') : '') + '</p></section>';
    }

    html += T('<section class="card"><div class="ch"><h2>Gasto por ciclo') + q('porciclo') + '</h2><span class="note">' + D.simb + T(' por categoria · * ciclo em curso, até hoje</span></div>') +
      '<div class="legend">' + cats.filter(function (k) { return C.some(function (c) { return c.cat[k]; }); }).map(function (k) { return '<span><i style="background:' + corCat(k) + '"></i>' + esc(nomeCat(k)) + '</span>'; }).join('') + (lim > 0 ? T('<span><i style="background:none;border-top:2px dashed var(--bad);border-radius:0;height:0;vertical-align:3px"></i>Limite ') + m0(lim) + '</span>' : '') + T('<span><i style="background:none;border:1px dashed var(--tx3)"></i>Projeção do ciclo atual</span></div>') +
      barrasCiclo(C, lim, cats) + '</section>';

    html += T('<section class="card"><div class="ch"><h2>Categorias: ciclo a ciclo × orçamento') + q('catciclo') + T('</h2><span class="note">o ciclo atual mostra o gasto até hoje e a projeção pela sua frequência</span></div><div class="tw"><table><thead><tr><th>Categoria</th>') +
      C.map(function (c) { return '<th>' + esc(c.rot) + (c.emCurso ? ' *' : c.parcial ? ' (parcial)' : '') + '</th>'; }).join('') + (temAtual ? T('<th>Projeção do atual</th>') : '') + '<th>' + (usaAtual ? T('Base (projeção)') : T('Média por ciclo')) + T('</th><th>Orçamento</th><th>') + (usaAtual ? T('Base') : T('Média')) + T(' × orç.</th></tr></thead><tbody>') +
      cats.map(function (k) {
        var orc = ORC[k] || 0, vals = C.map(function (c) { return c.cat[k] || 0; });
        var proj = atual.projCat[k] || 0, med = mediaCat(k);
        if (!vals.some(Boolean) && !orc) return '';
        var r = orc ? med / orc : NaN;
        return '<tr><td><span class="sw" style="background:' + corCat(k) + '"></span>' + esc(nomeCat(k)) + '</td>' +
          vals.map(function (v, i) { var cl = orc && !C[i].emCurso && C[i].naMedia && v / C[i].peso > orc ? ' class="bad"' : ''; return '<td' + cl + '>' + m0(v) + '</td>'; }).join('') +
          (temAtual ? '<td' + (orc && proj > orc ? ' class="bad"' : '') + '>' + m0(proj) + '</td>' : '') + '<td><b>' + m0(med) + '</b></td><td>' + (orc ? m0(orc) : '—') + '</td><td class="' + (r > 1 ? 'bad' : r > .9 ? 'warn' : 'good') + '">' + (orc ? pct(r) : '—') + '</td></tr>';
      }).join('') +
      T('<tr class="tot"><td>Total</td>') + C.map(function (c) { return '<td' + (lim && !c.emCurso && c.naMedia && c.comum / c.peso > lim ? ' class="bad"' : '') + '>' + m0(c.comum) + '</td>'; }).join('') +
      (temAtual ? '<td' + (lim && atual.proj > lim ? ' class="bad"' : '') + '>' + m0(atual.proj) + '</td>' : '') + '<td>' + m0(mediaComum) + '</td><td>' + (lim ? m0(lim) : '—') + '</td><td class="' + (lim && mediaComum > lim ? 'bad' : 'good') + '">' + (lim ? pct(mediaComum / lim) : '—') + '</td></tr>' +
      '</tbody></table></div><p class="note" style="margin:6px 0 0">' + (temAtual ? T('* ciclo em curso, até ') + fD(h) + '. ' : '') + notaBase + notaCurtos + (F.some(function (c) { return c.parcial && !c.emCurso; }) ? T('Ciclos cortados nas datas escolhidas contam proporcionalmente na média. ') : '') + T('Vermelho = acima do orçamento.') + (semOrc.length ? T(' Sem orçamento no app: ') + semOrc.map(function (a) { return esc(nomeCat(a.k)); }).join(', ') + '.' : '') + '</p></section>';

    var livre = lim - atual.comum, idealHoje = lim * atual.decorridos / atual.dias;
    html += T('<section class="card"><div class="ch"><h2>Ritmo do ciclo atual') + q('ritmo') + '</h2><span class="note">' + esc(atual.rot) + T(' · dia ') + atual.decorridos + T(' de ') + atual.dias + '</span></div>' +
      (lim > 0 && livre <= 0 ? T('<p style="margin:0 0 8px">Até hoje você gastou <b>') + m0(atual.comum) + T('</b>. Você já passou do limite de ') + m0(lim) + T(' em <b class="bad">') + m0(-livre) + '</b>.' +
        (restam > 0 ? T(' Até ') + fD(atual.fim) + T(' (faltam ') + restam + (restam === 1 ? T(' dia') : T(' dias')) + T('), só o essencial.') : '') + '</p>' :
      lim > 0 ? T('<p style="margin:0 0 8px">Até hoje você gastou <b>') + m0(atual.comum) + T('</b>; no ritmo do limite seriam <b>') + m0(idealHoje) + '</b> ' +
        (atual.comum > idealHoje ? '→ <b class="bad">' + m0(atual.comum - idealHoje) + ' adiantado</b>.' : '→ <b class="good">' + m0(idealHoje - atual.comum) + T(' de folga</b>.')) +
        (restam > 0 ? T(' Para fechar dentro do limite, sobram <b class="') + (livre < 0 ? 'bad' : '') + '">' + m0(Math.max(0, livre)) + T('</b> para ') + restam + T(' dias: <b>') + m0(Math.max(0, livre) / restam) + T(' por dia</b> (até agora a média foi ') + m0(atual.comum / Math.max(1, atual.decorridos)) + T(' por dia).') : '') + '</p>' : '') +
      blocoFrequencia(atual, lim) +
      acumulado(fech.filter(function (c) { return !c.parcial; }).slice(-3).concat([atual]), lim) + '</section>';

    html += T('<section class="card longa"><div class="ch"><h2>Para onde o dinheiro vai') + q('onde') + T('</h2><span class="note">subcategoria ou descrição · ') + RP + T('</span></div><div class="tw"><table><thead><tr><th>Onde</th><th>Categoria</th><th>Compras</th><th>Total</th><th>Por ciclo</th><th>Média por compra</th><th>% do total</th><th>Último × anterior</th></tr></thead><tbody>') +
      subsTop.slice(0, 15).map(function (s) {
        var vr = s.ant > 0 ? (s.ult - s.ant) / s.ant : NaN;
        return '<tr><td class="t"><b>' + esc(s.nome) + '</b></td><td><span class="sw" style="background:' + corCat(s.cat) + '"></span>' + esc(nomeCat(s.cat)) + '</td><td>' + s.n + '</td><td>' + m0(s.tot) + '</td><td>' + m0(s.porCiclo) + '</td><td>' + money(s.tot / s.n) + '</td><td>' + pct(s.share) + '</td><td class="' + (vr > .1 ? 'bad' : vr < -.1 ? 'good' : '') + '">' + (isFinite(vr) ? (vr > 0 ? '▲ ' : '▼ ') + pct(Math.abs(vr)) : '—') + '</td></tr>';
      }).join('') +
      '</tbody></table></div><p class="note" style="margin:6px 0 0">' + (usaAtual ? T('Total = ciclo atual até hoje; "por ciclo" = total + o que ainda deve entrar pela sua frequência. ') : T('Total = soma dos ciclos usados na média; "por ciclo" = total ÷ ciclos. ')) + T('"Último × anterior" compara os dois últimos ciclos fechados') + (F.length < 2 || usaAtual ? T(' (precisa de 2 ciclos fechados)') : '') + '.</p></section>';

    var comuns = []; F.forEach(function (c) { c.l.forEach(function (l) { comuns.push(l); }); });
    var totC = comuns.reduce(function (s, l) { return s + val(l); }, 0) || 1;
    var peq = comuns.filter(function (l) { return val(l) > 0 && val(l) < PEQUENO; }), peqT = peq.reduce(function (s, l) { return s + val(l); }, 0);
    var mercTodos = catMerc ? comuns.filter(function (l) { return l.cat === catMerc.id; }) : [], merc = mercTodos.filter(function (l) { return val(l) > 0; }), mercT = mercTodos.reduce(function (s, l) { return s + val(l); }, 0);
    var diasCom = {}; comuns.forEach(function (l) { if (val(l) > 0) diasCom[l.data] = 1; });
    var diasTot = F.reduce(function (s, c) { return s + c.decorridos; }, 0) || 1, nDias = Object.keys(diasCom).length;
    var fds = comuns.filter(function (l) { var w = dt(l.data).getDay(); return w === 0 || w === 6; }).reduce(function (s, l) { return s + val(l); }, 0);
    html += T('<section class="card"><div class="ch"><h2>Índices de comportamento') + q('indices') + '</h2><span class="note">' + RP + T('</span></div><div class="tw"><table><thead><tr><th>Índice</th><th>Valor</th><th>O que quer dizer</th></tr></thead><tbody>') +
      linhaI(T('Gastos pequenos (abaixo de ') + D.simb + ' ' + PEQUENO + ')', peq.length + T(' compras · ') + m0(peqT) + ' (' + pct(peqT / totC) + ')', T('O "vazamento": cada um parece nada, somados ') + (usaAtual ? T('já são ') + m0(peqT) + T(' neste ciclo.') : 'viram ' + m0(peqT / nEq) + T(' por ciclo.'))) +
      (catMerc ? linhaI(T('Idas ao ') + esc(catMerc.nome.toLowerCase()), (usaAtual ? merc.length + T(' neste ciclo até hoje') + (R && R.nHist ? T(' (costuma ser ') + vezes(R.lugares.filter(function (s) { return s.cat === catMerc.id; }).reduce(function (t, s) { return t + s.freq; }, 0)).replace('×', '') + T(' por ciclo)') : '') : (merc.length / nEq).toFixed(1).replace('.', ',') + T(' por ciclo')) + T(' · média por compra ') + money(merc.length ? mercT / merc.length : 0), T('Menos idas, com lista, costuma baixar o total: cada ida tem compra por impulso.')) : '') +
      linhaI(T('Dias com gasto'), nDias + T(' de ') + diasTot + T(' dias (') + pct(nDias / diasTot) + ')', T('Dias "sem gasto" são o jeito mais simples de cortar sem sentir.')) +
      linhaI(T('Gasto médio por dia'), money(totC / diasTot), lim > 0 ? T('O limite permite ') + money(lim / atual.dias) + T(' por dia.') : '') +
      linhaI(T('Fim de semana'), m0(fds) + ' (' + pct(fds / totC) + ')', T('Sáb e dom são 29% dos dias; acima disso, o fim de semana pesa.')) +
      linhaI(T('Concentração'), pct(subsTop.slice(0, 3).reduce(function (s, x) { return s + x.tot; }, 0) / totC) + T(' em 3 lugares'), T('Os 3 maiores destinos: ') + subsTop.slice(0, 3).map(function (s) { return esc(s.nome); }).join(', ') + '.') +
      '</tbody></table></div></section>';

    var porDS = [0, 0, 0, 0, 0, 0, 0], ocDS = [0, 0, 0, 0, 0, 0, 0];
    F.forEach(function (c) { for (var i = 0; i < c.decorridos; i++) ocDS[dt(addDias(c.inicio, i)).getDay()]++; });
    comuns.forEach(function (l) { porDS[dt(l.data).getDay()] += val(l); });
    html += T('<section class="card c6"><div class="ch"><h2>Gasto por dia da semana') + q('diasem') + T('</h2><span class="note">média por dia, ') + D.simb + '</span></div>' +
      colunas([1, 2, 3, 4, 5, 6, 0].map(function (w) { var v = ocDS[w] ? porDS[w] / ocDS[w] : 0; return { lab: DIASEM[w], v: v, c: (w === 0 || w === 6) ? '#eb6834' : 'var(--acc)' }; }), { aria: T('Gasto médio por dia da semana'), w: 470, h: 210 }) + '</section>';
    html += T('<section class="card c6"><div class="ch"><h2>10 maiores gastos</h2><span class="note">') + RP + T('</span></div><div class="tw"><table><thead><tr><th>Data</th><th>Onde</th><th>Valor</th></tr></thead><tbody>') +
      comuns.slice().sort(function (a, b) { return val(b) - val(a); }).slice(0, 10).map(function (l) { return '<tr><td>' + fD(l.data) + '</td><td class="t"><span class="sw" style="background:' + corCat(l.cat) + '"></span>' + esc(l.desc || subDe(l)) + '</td><td>' + money(val(l)) + '</td></tr>'; }).join('') +
      '</tbody></table></div></section>';
    html += T('</div><p class="foot">Total = soma de todas as categorias do app (sem parcelados). Ciclos = o Período do app (') + fD(d.periodo.inicio) + ' → ' + fD(d.periodo.fim) + T('), repetido mês a mês. Projeção do ciclo atual = o que já gastou + o que ainda deve entrar pela sua frequência: para cada lugar, quantas vezes você vai por ciclo e quanto gasta por ida (últimos ciclos fechados, até 6); nos dias que faltam conta só as idas que ainda cabem no seu costume (se já foi as vezes de sempre, não conta mais). Compra sem histórico não é repetida. Médias, índices e "onde atacar" usam os ciclos fechados do período escolhido (') + RP + T('); ciclo cortado com menos da metade dos dias fica fora; sem nenhum ciclo fechado, a base é o ciclo atual com essa projeção. O Ritmo mostra sempre o ciclo de hoje.</p>');
    el.innerHTML = html;
  }

  function paraPDF(sim) { if (PRINT === sim) return; PRINT = sim; render(); }
  $('btPdf').onclick = function () { paraPDF(true); setTimeout(function () { window.print(); setTimeout(function () { paraPDF(false); }, 800); }, 120); };
  window.addEventListener('beforeprint', function () { paraPDF(true); });
  window.addEventListener('afterprint', function () { paraPDF(false); });
  $('btFechar').onclick = function () { window.close(); };
  function pintarPeriodo() {
    var modo = PER.n ? String(PER.n) : (PER.ano ? 'ano' : 'custom');
    document.querySelectorAll('.periodo .pb').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.n === modo ? 'true' : 'false'); });
    $('pCustom').hidden = modo !== 'custom';
    if (!PER.n) { $('pDe').value = PER.de; $('pAte').value = PER.ate; }
  }
  function usarPeriodo(p) { PER = p; try { localStorage.setItem('mc.relper', JSON.stringify(p)); } catch (e) {} pintarPeriodo(); render(); }
  document.querySelectorAll('.periodo .pb').forEach(function (b) {
    b.onclick = function () {
      var n = b.dataset.n, h = hojeIso();
      if (n === 'ano') usarPeriodo({ de: h.slice(0, 4) + '-01-01', ate: h, ano: true });
      else if (n === 'custom') {
        $('pCustom').hidden = false;
        document.querySelectorAll('.periodo .pb').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        if (!$('pDe').value) { $('pDe').value = addMeses(h, -3); $('pAte').value = h; }
        $('pDe').focus();
      } else usarPeriodo({ n: +n });
    };
  });
  $('pOk').onclick = function () {
    var a = $('pDe').value, b = $('pAte').value;
    if (!a || !b) return;
    if (a > b) { var t = a; a = b; b = t; }
    usarPeriodo({ de: a, ate: b });
  };
  pintarPeriodo();
  var rz; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { if (!PRINT) render(); }, 200); });
  render();
}

function abrirRelatorioCompleto() {
  var lanc = lancamentos().filter(function (l) { return l.cat !== PARC && l.data; }).map(function (l) {
    return { data: l.data, valor: l.valor, cat: l.cat, sub: nomeSub(l.cat, l.sub) || '', desc: l.desc || '' };
  });
  if (!lanc.length) { mostrarToast('⚠️', T('Ainda não há lançamentos')); return; }
  var D = { lanc: lanc, cats: catsComuns().map(function (c) { return { id: c.id, nome: nomeVis(c), cor: c.cor, orc: +c.orc || 0 }; }),
    limite: baseDisponivel(), periodo: S.cfg.periodo || periodoMesAtual(), simb: SIMB[moeda()] || '$', br: moeda() === 'BRL' || moeda() === 'EUR',
    i18n: I18N.dicionario ? I18N.dicionario() : null, lang: I18N.lang, mesesc: MESES_C.map(function (m) { return I18N.lang === 'en' ? m : m.toLowerCase(); }), diasem: DIAS_C.map(function (d) { return d.toLowerCase(); }) };
  var json = JSON.stringify(D).replace(/</g, '\\u003c');
  var nome = esc(S.cfg.nome || 'MinhaCasa');
  abrirFolha(S.cfg.nome || 'MinhaCasa', '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">' +
    '<title>' + nome + T(' — Relatório</title><style>') + REL_CSS + '</style></head><body><div class="wrap">' +
    '<header class="top"><div><div class="kick">' + nome + T(' · Relatório</div><h1>Onde o orçamento está quebrando</h1></div><div class="stamp" id="stamp"></div></header>') +
    T('<div class="barra"><div class="fonte">Dados do app, lidos agora</div><button class="btn sec" id="btFechar" type="button">Fechar</button><button class="btn" id="btPdf" type="button">Salvar PDF</button></div>') +
    T('<div class="periodo" role="group" aria-label="Período do relatório"><span class="plab">Período</span>') +
    T('<button type="button" class="pb" data-n="3">3 ciclos</button><button type="button" class="pb" data-n="6">6 ciclos</button><button type="button" class="pb" data-n="12">12 ciclos</button>') +
    T('<button type="button" class="pb" data-n="ano">Este ano</button><button type="button" class="pb" data-n="custom">Escolher datas</button>') +
    T('<span class="pcustom" id="pCustom" hidden><label>de <input type="date" id="pDe"></label><label>até <input type="date" id="pAte"></label><button type="button" class="btn" id="pOk">Aplicar</button></span></div>') +
    '<p class="paviso" id="pAviso" hidden></p>' +
    T('<div id="conteudo"><div class="vazio">Carregando…</div></div></div>') +
    '<script>(' + motorRelatorio.toString() + ')(' + json + ');<\/script></body></html>', true);
}
// ═════════════ FOLHA: relatórios e PDFs dentro do app (30/11/2026) ═════════════
// No app instalado no iPhone, uma janela nova não tem como voltar e o iPhone não deixa imprimir.
// Agora o relatório abre por cima do app, com "‹ Voltar", e o PDF é gerado aqui mesmo e vai para o
// menu de compartilhar (Salvar em Arquivos, Imprimir, WhatsApp, Mail…). No computador, continua a impressão normal.
function ehIOS() { return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
function estiloFolha() {
  if ($('st-folha')) return;
  var st = document.createElement('style'); st.id = 'st-folha';
  st.textContent = '#folha-ov{position:fixed;inset:0;z-index:9000;background:#fff;display:flex;flex-direction:column}' +
    '#folha-ov .fo-topo{display:flex;align-items:center;gap:8px;padding:calc(env(safe-area-inset-top) + 8px) 10px 8px;background:#174d36;color:#fff}' +
    '#folha-ov .fo-topo button{border:0;border-radius:10px;padding:9px 14px;font:700 15px -apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;cursor:pointer}' +
    '#folha-ov .fo-voltar{background:rgba(255,255,255,.14);color:#fff}#folha-ov .fo-pdf{background:#26805a;color:#fff;margin-left:auto}#folha-ov .fo-pdf[disabled]{opacity:.6}' +
    '#folha-ov .fo-tit{flex:1;min-width:0;font:600 14px -apple-system,BlinkMacSystemFont,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:.85}' +
    '#folha-ov .fo-fr{flex:1;width:100%;border:0;background:#fff}';
  document.head.appendChild(st);
}
function fecharFolha() { var ov = $('folha-ov'); if (ov) ov.parentNode.removeChild(ov); document.body.style.overflow = ''; }
function abrirFolha(titulo, html, completo) {
  estiloFolha(); fecharFolha();
  var ov = document.createElement('div'); ov.id = 'folha-ov';
  ov.innerHTML = '<div class="fo-topo"><button type="button" class="fo-voltar">' + T('‹ Voltar') + '</button><span class="fo-tit"></span><button type="button" class="fo-pdf">' + T('📄 PDF') + '</button></div><iframe class="fo-fr"></iframe>';
  document.body.appendChild(ov); document.body.style.overflow = 'hidden';
  ov.querySelector('.fo-tit').textContent = titulo;
  var fr = ov.querySelector('.fo-fr'), bt = ov.querySelector('.fo-pdf'), pronto = null;
  ov.querySelector('.fo-voltar').onclick = fecharFolha;
  fr.onload = function () {
    var d = fr.contentDocument; if (!d) return;
    if (completo) { // o relatório completo tinha os próprios botões Fechar e Salvar PDF
      var bf = d.getElementById('btFechar'), bp = d.getElementById('btPdf');
      if (bf) bf.onclick = fecharFolha;
      if (bp) bp.style.display = 'none';
    }
  };
  fr.srcdoc = html;
  var nome = String(titulo || 'MinhaCasa').replace(/[\\/:*?"<>|]+/g, '-').slice(0, 80);
  bt.onclick = function () {
    if (!ehIOS()) { // computador: impressão normal (com Salvar como PDF)
      try { fr.contentWindow.focus(); fr.contentWindow.print(); return; } catch (e) {}
    }
    if (pronto) { compartilharPDF(pronto, nome); return; }
    bt.disabled = true; bt.textContent = T('Gerando…');
    gerarPDFFolha(fr, completo).then(function (blob) {
      pronto = blob; bt.disabled = false; bt.textContent = T('📤 Enviar PDF');
      compartilharPDF(blob, nome, true);
    }).catch(function (e) {
      console.warn('pdf:', e); bt.disabled = false; bt.textContent = T('📄 PDF');
      mostrarToast('⚠️', T('Não foi possível gerar o PDF neste aparelho'));
    });
  };
}
function compartilharPDF(blob, nome, primeira) {
  var f = null; try { f = new File([blob], nome + '.pdf', { type: 'application/pdf' }); } catch (e) {}
  if (f && navigator.canShare && navigator.canShare({ files: [f] })) {
    navigator.share({ files: [f], title: nome }).catch(function (e) {
      // o iPhone às vezes exige um toque novo depois de gerar: o botão já virou "Enviar PDF"
      if (primeira && e && e.name === 'NotAllowedError') mostrarToast('📄', T('PDF pronto. Toque em Enviar PDF.'));
    });
    return;
  }
  var u = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = u; a.download = nome + '.pdf'; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
}
// Fotografa a página do relatório (SVG foreignObject → canvas) em páginas A4 e monta um PDF com essas imagens.
function gerarPDFFolha(fr, completo) {
  var w = fr.contentWindow, d = fr.contentDocument, LARG = 794, ESC = 2, larOrig = fr.style.width, posOrig = fr.style.position;
  var esperar = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  fr.style.position = 'fixed'; fr.style.left = '-10000px'; fr.style.top = '0'; fr.style.width = LARG + 'px'; fr.style.height = '50px'; // baixa: a altura medida é só a do conteúdo
  try { w.dispatchEvent(new Event('beforeprint')); } catch (e) {} // relatório completo: versão para PDF
  var restaurar = function () {
    try { w.dispatchEvent(new Event('afterprint')); } catch (e) {}
    fr.style.position = posOrig; fr.style.left = ''; fr.style.top = ''; fr.style.width = larOrig; fr.style.height = '';
  };
  return esperar(250).then(function () {
    var raiz = d.documentElement, alt = Math.max(raiz.scrollHeight, d.body ? d.body.scrollHeight : 0);
    // pontos onde dá para cortar a página sem partir uma linha ao meio
    var cortes = [].slice.call(d.querySelectorAll('tr, li, h1, h2, h3, section, .card, p, table')).map(function (el) { var r = el.getBoundingClientRect(); return Math.round(r.bottom + (w.scrollY || 0)); });
    var clone = raiz.cloneNode(true);
    [].slice.call(clone.querySelectorAll('script, .np, .barra, .periodo, .ajuda-q, button')).forEach(function (el) { el.parentNode && el.parentNode.removeChild(el); });
    var xhtml = new XMLSerializer().serializeToString(clone);
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + LARG + '" height="' + alt + '"><foreignObject x="0" y="0" width="100%" height="100%">' + xhtml + '</foreignObject></svg>';
    restaurar();
    return new Promise(function (ok, erro) {
      var img = new Image();
      img.onload = function () { ok({ img: img, alt: alt, cortes: cortes }); };
      img.onerror = function () { erro(new Error('svg')); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }, function (e) { restaurar(); throw e; }).then(function (x) {
    var PAG = Math.round(LARG * 1.4142), paginas = [], y = 0;
    var cortes = x.cortes.filter(function (c) { return c > 0; }).sort(function (a, b) { return a - b; });
    while (y < x.alt - 4) {
      var fim = Math.min(y + PAG, x.alt);
      if (fim < x.alt) { var bom = cortes.filter(function (c) { return c > y + PAG * 0.5 && c <= y + PAG; }).pop(); if (bom) fim = bom; }
      var cv = document.createElement('canvas'); cv.width = LARG * ESC; cv.height = Math.ceil((fim - y) * ESC);
      var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
      cx.drawImage(x.img, 0, y, LARG, fim - y, 0, 0, cv.width, cv.height);
      var b64 = cv.toDataURL('image/jpeg', 0.88).split(',')[1], bin = atob(b64), u8 = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      paginas.push({ jpg: u8, w: cv.width, h: cv.height });
      y = fim;
    }
    return new Blob([pdfDeImagens(paginas)], { type: 'application/pdf' });
  });
}
// PDF mínimo: uma imagem JPEG por página, largura A4 (595 pt)
function pdfDeImagens(paginas) {
  var partes = [], tam = 0, offs = [], enc = new TextEncoder();
  var add = function (x) { var b = typeof x === 'string' ? enc.encode(x) : x; partes.push(b); tam += b.length; };
  var obj = function (n, corpo) { offs[n] = tam; add(n + ' 0 obj\n'); corpo(); add('\nendobj\n'); };
  add('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  var n = paginas.length, kids = [];
  for (var i = 0; i < n; i++) kids.push((3 + i * 3) + ' 0 R');
  obj(1, function () { add('<< /Type /Catalog /Pages 2 0 R >>'); });
  obj(2, function () { add('<< /Type /Pages /Count ' + n + ' /Kids [' + kids.join(' ') + '] >>'); });
  paginas.forEach(function (p, i) {
    var np = 3 + i * 3, W = 595.28, H = +(W * p.h / p.w).toFixed(2);
    var cont = 'q ' + W + ' 0 0 ' + H + ' 0 0 cm /Im0 Do Q';
    obj(np, function () { add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /XObject << /Im0 ' + (np + 2) + ' 0 R >> >> /Contents ' + (np + 1) + ' 0 R >>'); });
    obj(np + 1, function () { add('<< /Length ' + cont.length + ' >>\nstream\n' + cont + '\nendstream'); });
    obj(np + 2, function () { add('<< /Type /XObject /Subtype /Image /Width ' + p.w + ' /Height ' + p.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + p.jpg.length + ' >>\nstream\n'); add(p.jpg); add('\nendstream'); });
  });
  var total = 3 + n * 3, xref = tam, linhas = ['xref', '0 ' + total, '0000000000 65535 f '];
  for (var k = 1; k < total; k++) linhas.push(String(offs[k]).padStart(10, '0') + ' 00000 n ');
  add(linhas.join('\n') + '\ntrailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF');
  return new Blob(partes, { type: 'application/pdf' });
}
function ligarBotaoRelatorioCompleto() {
  // o atalho agora faz parte da central de Relatórios (index.html)
  if ($('btn-rel-completo')) $('btn-rel-completo').onclick = abrirRelatorioCompleto;
}

// ═════════════════════════ AJUSTES ═════════════════════════
function codigoConvite() { return S.meta && S.meta.convite ? 'HV-' + S.casa + '-' + S.meta.convite : ''; }
// Link de convite: o código vai dentro do link, e a pessoa só precisa tocar nele (14/11/2026)
function linkConvite() { var c = codigoConvite(); return c ? location.origin + location.pathname + '#convite=' + c : ''; }
var CHAVE_CONV = 'hv_convite_pendente';
function convitePendente() { try { return localStorage.getItem(CHAVE_CONV) || ''; } catch (e) { return ''; } }
function capturarConviteDoLink() {
  var m = /[#&]convite=([^&]+)/i.exec(location.hash || '');
  if (!m) return;
  var c = decodeURIComponent(m[1]);
  if (lerConvite(c)) { try { localStorage.setItem(CHAVE_CONV, c); } catch (e) {} }
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
}
function souDono() { return S.meta && S.user && S.meta.dono === S.user.uid; }
function renderAjustes() {
  renderCartoesAj();
  if (document.activeElement !== $('aj-nome')) { $('aj-nome').value = S.cfg.nome || ''; $('aj-moeda').value = moeda(); }
  $('aj-cats').innerHTML = todasCats().map(function (c) {
    return '<div class="aj-linha"><div class="aj-ic" style="background:' + alfa(c.cor, '22') + '">' + esc(c.emoji) + '</div>' +
      '<div class="aj-nm">' + esc(nomeVis(c)) + '<small>' + (c.id === PARC ? T('Fixa · recebe as compras parceladas') : (c.subs.length === 1 ? T('1 subcategoria') : T('{n} subcategorias', { n: c.subs.length }))) +
      T(' · orçamento ') + (+c.orc ? formatar(c.orc) : '—') + '</small></div>' +
      (c.id === PARC ? '<button class="aj-btn" data-editcat="' + PARC + T('">Orçamento</button>') :
        '<button class="aj-btn" data-subircat="' + c.id + '" aria-label="Subir">↑</button><button class="aj-btn" data-editcat="' + c.id + T('">Editar</button>')) + '</div>';
  }).join('');
  $('aj-codigo').textContent = linkConvite();
  $('aj-copiar').textContent = T('Copiar link');
  var dsc = $('aj-codigo').previousElementSibling; if (dsc) dsc.innerHTML = T('Toque em <b>Compartilhar</b> e mande o link pelo WhatsApp. A pessoa toca no link, cria a conta e digita a <b>senha da casa</b>, que você passa <b>à parte</b> (pessoalmente ou por ligação).');
  $('aj-novocod').style.display = souDono() ? '' : 'none';
  if ($('aj-trocarsenha')) $('aj-trocarsenha').style.display = souDono() ? '' : 'none';
  $('aj-membros').innerHTML = Object.keys(S.membros).map(function (uid) {
    var p = S.perfis[uid] || {}, eu = uid === S.user.uid, dono = S.meta && S.meta.dono === uid;
    return '<div class="aj-linha"><div class="aj-ic" style="background:#edf7f1">👤</div><div class="aj-nm">' + esc(p.nome || T('Membro')) + (eu ? T(' (você)') : '') +
      '<small>' + esc(p.email || '') + (dono ? T(' · criou a casa') : '') + '</small></div>' +
      (souDono() && !eu ? '<button class="aj-btn perigo" data-remover="' + uid + T('">Remover</button>') : '') + '</div>';
  }).join('');
  renderLimparTeste();
  $('aj-conferir').onclick = abrirConferencia;
  $('aj-juntar').onclick = abrirJuntarNomes;
  $('aj-applepay').onclick = abrirApplePay; renderStatusApplePay();
  $('aj-conta').textContent = T('Conectado como ') + (S.user.email || '') + '.';
  $('aj-versao').textContent = VERSAO;
  if ($('aj-novidades')) $('aj-novidades').onclick = function () { mostrarNovidades(true); };
  montarMenuAjustes();
}
// Ajustes em lista agrupada (01/12/2026): cada seção virou uma linha com ícone, valor atual e seta; tocar abre só aquela parte.
// As seções continuam as mesmas (mesmos campos e botões), só que guardadas em "páginas" que aparecem uma de cada vez.
var AJ_PG = {
  casa: { t: 'Casa', ic: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>', cor: '#185FA5', acha: '#aj-nome' },
  idioma: { t: 'Idioma', ic: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>', cor: '#0F6E56', acha: '#aj-idiomas' },
  membros: { t: 'Membros', ic: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/>', cor: '#5F5E5A', acha: '#aj-membros' },
  convidar: { t: 'Convidar alguém da casa', ic: '<circle cx="10" cy="8" r="3.5"/><path d="M3.5 20a6.5 6.5 0 0 1 13 0"/><path d="M19 8v6M16 11h6"/>', cor: '#993556', acha: '#ajd-convidar' },
  cats: { t: 'Categorias e orçamentos', ic: '<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>', cor: '#D85A30', acha: '#ajd-cats' },
  cartoes: { t: 'Cartões', ic: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 10h18M7 15h3"/>', cor: '#534AB7', acha: '#ajd-cartoes' },
  pay: { t: 'Lançar ao pagar', ic: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>', cor: '#1D9E75', acha: '#aj-applepay' },
  banco: { t: 'Conferir com o banco', ic: '<path d="M3 10l9-6 9 6"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>', cor: '#3B6D11', acha: '#aj-conferir' },
  lojas: { t: 'Nomes de lojas', ic: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>', cor: '#BA7517', acha: '#aj-juntar' },
  teste: { t: 'Ambiente de teste', ic: '<path d="M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9V3"/>', cor: '#A32D2D', acha: '#aj-limpar-teste' },
  backup: { t: 'Backup', ic: '<path d="M7 18a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 8a4 4 0 0 1 0 10"/><path d="M12 12v8M9 15l3-3 3 3"/>', cor: '#378ADD', acha: '#aj-exp-json' },
  conta: { t: 'Conta e segurança', ic: '<rect x="4.5" y="11" width="15" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>', cor: '#444441', acha: '#aj-conta' }
};
var AJ_GRUPOS = [['Sua casa', ['casa', 'idioma', 'membros', 'convidar']], ['Orçamento', ['cats', 'cartoes']], ['Automação', ['pay', 'banco', 'lojas']], ['Dados e conta', ['backup', 'conta', 'novidades', 'teste']]];
function estiloAjLista() {
  if ($('st-ajl')) return;
  var st = document.createElement('style'); st.id = 'st-ajl';
  st.textContent = '#tela-ajustes{background:#eef5f0}#tela-ajustes .topo-add{background:linear-gradient(165deg,#174d36 0%,#25704f 60%,#3d8f68 100%)!important;border-radius:0 0 26px 26px;padding-bottom:22px!important;box-shadow:0 8px 20px rgba(10,50,32,.18)}#tela-ajustes .topo-add h2{font-size:26px!important;letter-spacing:-.4px}' +
    '#aj-menu .ajl-ls{background:#fff!important;border:1px solid #e1ede5!important;border-radius:20px!important;padding:0!important;overflow:hidden;margin-bottom:14px;box-shadow:0 2px 10px rgba(16,60,40,.05)}' +
    '#aj-menu .ajl-ls .ajl-gp{display:flex!important;align-items:center;gap:8px;margin:0!important;padding:11px 16px;background:#e4f1e8;color:#1f2d26!important;font-size:15.5px!important;font-weight:800!important;text-transform:none!important;letter-spacing:0!important}' +
    '#aj-menu .ajl-ls .ajl-rw{padding:11px 16px;border-bottom:1px solid #eef3ef}#aj-menu .ajl-ls .ajl-rw:last-child{border-bottom:0}' +
    '#aj-menu .ajl-ls .ajl-ic{width:40px!important;height:40px!important;border-radius:50%!important}#aj-menu .ajl-ls .ajl-ic svg{width:21px!important;height:21px!important}#aj-menu .ajl-ls .ajl-n{font-weight:800!important;color:#13261d!important}' +
    '#aj-menu .ajl-gp{font-size:12.5px;font-weight:700;letter-spacing:.3px;color:#64748b;margin:16px 6px 7px;text-transform:uppercase}#aj-menu .ajl-gp:first-child{margin-top:4px}' +
    '#aj-menu .ajl-ls{background:#fff;border:1px solid #eef1f5;border-radius:16px;padding:0 14px}' +
    '.ajl-rw{display:flex;align-items:center;gap:12px;width:100%;padding:11px 0;border:0;border-bottom:1px solid #f1f4f8;background:none;font:inherit;color:inherit;text-align:left;cursor:pointer}.ajl-rw:last-child{border-bottom:0}' +
    '.ajl-ic{width:32px;height:32px;border-radius:9px;display:flex;align-items:center;justify-content:center;flex:none;color:#fff}.ajl-ic svg{width:19px;height:19px}' +
    '.ajl-n{flex:1;min-width:0;font-size:15px;font-weight:600;color:#0f172a}.ajl-v{font-size:13px;color:#64748b;white-space:nowrap;max-width:42%;overflow:hidden;text-overflow:ellipsis}.ajl-ch{color:#94a3b8;font-size:20px;line-height:1;margin-left:2px}' +
    '.ajl-ver{text-align:center;font-size:11px;color:#6b7280;margin:16px 0 6px}' +
    '.aj-pg > .aj-sec, .aj-pg > details > summary, .aj-pg > #aj-limpar-teste > .aj-sec{display:none}.aj-pg > details > .card:first-of-type, .aj-pg > .card:first-of-type{margin-top:0}' +
    '#aj-voltar{flex:none}#tela-ajustes .topo-add{justify-content:flex-start;gap:12px}';
  document.head.appendChild(st);
}
function montarMenuAjustes() {
  var tela = $('tela-ajustes'), cont = tela && tela.querySelector('.conteudo'); if (!cont) return;
  estiloAjLista();
  if (!$('aj-menu')) { // uma vez só: separa as seções em páginas
    var filhos = [].slice.call(cont.children), atual = null, nov = $('aj-novidades'), ver = $('aj-versao') && $('aj-versao').parentNode;
    filhos.forEach(function (el) {
      if (el === nov || el === ver) return;
      var abre = el.classList.contains('aj-sec') || el.tagName === 'DETAILS' || el.id === 'aj-limpar-teste';
      if (abre || !atual) { atual = document.createElement('div'); atual.className = 'aj-pg'; cont.insertBefore(atual, el); }
      atual.appendChild(el);
    });
    [].slice.call(cont.querySelectorAll('.aj-pg')).forEach(function (pg) {
      Object.keys(AJ_PG).forEach(function (k) { if (pg.querySelector(AJ_PG[k].acha) || pg.matches(AJ_PG[k].acha)) pg.dataset.pg = k; });
      var d = pg.querySelector('details'); if (d) d.open = true;
    });
    if (nov) nov.style.display = 'none';
    if (ver) ver.className = 'ajl-ver';
    var menu = document.createElement('div'); menu.id = 'aj-menu'; cont.insertBefore(menu, cont.firstChild);
    if (ver) cont.appendChild(ver);
    menu.onclick = function (e) {
      var b = e.target.closest && e.target.closest('[data-ajpg]'); if (!b) return;
      if (b.dataset.ajpg === 'novidades') { mostrarNovidades(true); return; }
      S.ajPg = b.dataset.ajpg; montarMenuAjustes(); try { window.scrollTo(0, 0); } catch (x) {}
    };
    var topo = tela.querySelector('.topo-add');
    var bv = document.createElement('button'); bv.type = 'button'; bv.className = 'btn-voltar'; bv.id = 'aj-voltar'; bv.setAttribute('aria-label', T('Voltar'));
    bv.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
    bv.onclick = function () { S.ajPg = null; montarMenuAjustes(); try { window.scrollTo(0, 0); } catch (x) {} };
    topo.insertBefore(bv, topo.firstChild);
  }
  var pgs = [].slice.call(cont.querySelectorAll('.aj-pg')), tem = {};
  pgs.forEach(function (pg) { tem[pg.dataset.pg] = pg; });
  var testeVisivel = $('aj-limpar-teste') && $('aj-limpar-teste').style.display !== 'none';
  if (S.ajPg && !tem[S.ajPg]) S.ajPg = null;
  pgs.forEach(function (pg) { pg.style.display = S.ajPg && pg.dataset.pg === S.ajPg ? '' : 'none'; });
  var menu = $('aj-menu'), ver = cont.querySelector('.ajl-ver');
  menu.style.display = S.ajPg ? 'none' : ''; if (ver) ver.style.display = S.ajPg ? 'none' : '';
  $('aj-voltar').style.display = S.ajPg ? '' : 'none';
  tela.querySelector('.topo-add h2').textContent = S.ajPg ? T(AJ_PG[S.ajPg].t) : T('Ajustes');
  if (S.ajPg) return;
  var lingua = $('aj-idiomas') && $('aj-idiomas').querySelector('.on, .ativo, [aria-pressed="true"]');
  var nCats = todasCats().length, nCt = cartoes().length, nM = Object.keys(S.membros || {}).length;
  var val = {
    casa: S.cfg.nome || '', idioma: lingua ? lingua.textContent : '',
    membros: nM === 1 ? T('1 pessoa') : T('{n} pessoas', { n: nM }),
    cats: nCats === 1 ? T('1 categoria') : T('{n} categorias', { n: nCats }),
    cartoes: nCt ? (nCt === 1 ? T('1 cartão') : T('{n} cartões', { n: nCt })) : T('Nenhum')
  };
  menu.innerHTML = AJ_GRUPOS.map(function (g) {
    var itens = g[1].filter(function (k) { return k === 'novidades' ? !!$('aj-novidades') : tem[k] && (k !== 'teste' || testeVisivel); });
    if (!itens.length) return '';
    // 03/12/2026: cada grupo num cartão com faixa verde no topo e linhas separando, como o Histórico
    var icG = { 'Sua casa': '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>', 'Orçamento': '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M16 12.5h2"/><path d="M3 9.5h18"/>', 'Automação': '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', 'Dados e conta': '<rect x="4.5" y="11" width="15" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>' }[g[0]] || '';
    return '<div class="ajl-ls"><div class="ajl-gp"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icG + '</svg>' + T(g[0]) + '</div>' + itens.map(function (k) {
      var d = k === 'novidades' ? { t: 'Novidades do app', ic: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9"/><path d="M10 20a2 2 0 0 0 4 0"/>', cor: '#D4537E' } : AJ_PG[k];
      return '<button type="button" class="ajl-rw" data-ajpg="' + k + '"><span class="ajl-ic" style="background:' + alfa(d.cor, '1f') + ';color:' + d.cor + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d.ic + '</svg></span>' +
        '<span class="ajl-n">' + T(d.t) + '</span><span class="ajl-v">' + esc(val[k] || '') + '</span><span class="ajl-ch" aria-hidden="true">›</span></button>';
    }).join('') + '</div>';
  }).join('');
}
function salvarCasaAj() {
  var nome = $('aj-nome').value.trim();
  if (!nome) { mostrarToast('⚠️', T('Informe o nome da casa')); return; }
  S.cfg.nome = nome; S.cfg.moeda = $('aj-moeda').value;
  salvarCfg().then(function () { mostrarToast('✅', T('Salvo')); });
  renderTela();
}
function subirCat(id) {
  var cs = S.cfg.cats, i = -1;
  cs.forEach(function (c, k) { if (c.id === id) i = k; });
  if (i <= 0) return;
  var t = cs[i]; cs[i] = cs[i - 1]; cs[i - 1] = t;
  salvarCfg(); renderTela();
}

// Folha de edição de categoria
var _ed = null;
function abrirSheet(html) {
  $('sheet-box').innerHTML = html;
  $('sheet').classList.add('on');
}
function fecharSheet() { $('sheet').classList.remove('on'); _ed = null; }

// Orçamento inicial (14/11/2026): pergunta o limite do período logo depois de criar a casa,
// e também quando a pessoa toca em "Definir orçamento". Pode pular e definir depois.
function abrirOrcamentoInicial() {
  var p = S.cfg.periodo;
  abrirSheet(T('<div style="font-size:17px;font-weight:800;margin-bottom:6px">💰 Quanto vocês podem gastar?</div>') +
    T('<div style="font-size:13px;color:#4b5563;line-height:1.45;margin-bottom:10px">Com um limite, o app mostra quanto ainda está disponível, avisa quando estiver perto de estourar e calcula quanto dá para gastar por dia.</div>') +
    T('<label class="aj-label" for="oi-limite">Limite de gastos no período (') + (SIMB[moeda()] || '$') + ')</label><input class="aj-input" id="oi-limite" inputmode="decimal" placeholder="Ex.: 3.000,00">' +
    T('<div style="display:flex;gap:8px"><div style="flex:1"><label class="aj-label" for="oi-ini">Início do período</label><input class="aj-input" id="oi-ini" type="date" value="') + esc(p.inicio) + '"></div>' +
    T('<div style="flex:1"><label class="aj-label" for="oi-fim">Fim</label><input class="aj-input" id="oi-fim" type="date" value="') + esc(p.fim) + '"></div></div>' +
    T('<div style="font-size:12px;color:#6b7280;margin-top:6px">Dá para mudar depois em Início → Configurações. Os orçamentos de cada categoria ficam em Ajustes.</div>') +
    '<div id="oi-erro" style="color:#dc2626;font-size:13px;margin-top:8px;min-height:18px"></div>' +
    '<div style="display:flex;gap:8px;margin-top:4px"><button class="aj-btn" style="flex:1" id="oi-depois">Depois</button><button class="aj-btn pri" style="flex:1" id="oi-ok">Salvar</button></div>');
  $('oi-depois').onclick = fecharSheet;
  $('oi-ok').onclick = function () {
    var v = lerValor($('oi-limite').value), a = $('oi-ini').value, b = $('oi-fim').value;
    if (!(v > 0)) { $('oi-erro').textContent = T('Informe um valor válido, por exemplo 3.000,00.'); return; }
    if (!a || !b || a > b) { $('oi-erro').textContent = T('Confira as datas: o início precisa vir antes do fim.'); return; }
    S.cfg.limite = v; S.cfg.periodo = { inicio: a, fim: b };
    var somaC = orcComum();
    salvarCfg().then(function () { fecharSheet(); mostrarToast(somaC > v + 0.004 ? '⚠️' : '✅', somaC > v + 0.004 ? T('Salvo. Mas as categorias somam ') + formatar(somaC) + T(', acima do limite: reduza em Início → Configurações.') : T('Orçamento salvo'), somaC > v + 0.004 ? 5500 : undefined); renderTela(); }, function () { $('oi-erro').textContent = T('Não foi possível salvar agora. Tente de novo.'); });
  };
}

// ── Trocar senha da casa (14/11/2026) ──
// Só o dono. Gera chave nova, recriptografa config, lançamentos e perfis e troca salt, verificação, prova e convite
// numa única gravação (tudo ou nada). Os outros membros passam a precisar da senha nova.
function abrirTrocarSenha() {
  if (!souDono()) return;
  abrirSheet(T('<div class="sheet-tit" style="font-size:17px;font-weight:800;margin-bottom:6px">🔑 Trocar senha da casa</div>') +
    T('<div style="font-size:13px;color:#4b5563;line-height:1.45;margin-bottom:10px">Use quando alguém sair da casa ou se a senha vazou. Os outros membros vão precisar digitar a senha nova, e o link de convite antigo para de valer.</div>') +
    T('<label class="aj-label" for="ts-atual">Senha atual da casa</label><input class="aj-input" id="ts-atual" type="password" autocomplete="off">') +
    T('<label class="aj-label" for="ts-nova">Senha nova (mínimo 10 caracteres)</label><input class="aj-input" id="ts-nova" type="password" autocomplete="new-password">') +
    T('<label class="aj-label" for="ts-nova2">Repita a senha nova</label><input class="aj-input" id="ts-nova2" type="password" autocomplete="new-password">') +
    T('<label style="display:flex;gap:8px;align-items:flex-start;font-size:13px;color:#374151;margin-top:10px"><input type="checkbox" id="ts-ciente" style="margin-top:3px"> Anotei a senha nova. Sem ela, ninguém consegue abrir os dados (nem eu).</label>') +
    '<div id="ts-erro" style="color:#dc2626;font-size:13px;margin-top:8px;min-height:18px"></div>' +
    T('<div style="display:flex;gap:8px;margin-top:6px"><button class="aj-btn" style="flex:1" id="ts-cancelar">Cancelar</button><button class="aj-btn pri" style="flex:1" id="ts-ok">Trocar senha</button></div>'));
  $('ts-cancelar').onclick = fecharSheet;
  $('ts-ok').onclick = trocarSenhaCasa;
}
function trocarSenhaCasa() {
  var atual = $('ts-atual').value, nova = $('ts-nova').value, nova2 = $('ts-nova2').value, er = $('ts-erro');
  er.textContent = '';
  if (!atual) { er.textContent = T('Digite a senha atual.'); return; }
  if (nova.length < 10) { er.textContent = T('A senha nova precisa ter pelo menos 10 caracteres.'); return; }
  if (nova !== nova2) { er.textContent = T('As senhas novas não conferem.'); return; }
  if (nova === atual) { er.textContent = T('A senha nova precisa ser diferente da atual.'); return; }
  if (!$('ts-ciente').checked) { er.textContent = T('Confirme que anotou a senha nova.'); return; }
  var btn = $('ts-ok'); btn.disabled = true; btn.textContent = T('Trocando…');
  var casa = S.casa, salt = b64(crypto.getRandomValues(new Uint8Array(16))), convite = rid(24), nk, upd = {};
  derivarChave(atual, S.meta.salt)
    .then(function (k) { return decifrar(k, S.meta.verif).catch(function () { throw { msg: T('Senha atual incorreta.') }; }); })
    .then(function () { return derivarChave(nova, salt); })
    .then(function (k) {
      nk = k;
      var ps = [cifrar(nk, VERIF_TEXTO).then(function (v) { upd.verif = v; }),
        provaDaChave(nk).then(function (pv) { upd.prova = pv; }),
        cifrar(nk, S.cfg).then(function (c) { upd['dados/config'] = c; })];
      Object.keys(S.raw).forEach(function (id) { ps.push(cifrar(nk, S.raw[id]).then(function (c) { upd['dados/lanc/' + id] = c; })); });
      Object.keys(S.perfis || {}).forEach(function (uid) { ps.push(cifrar(nk, S.perfis[uid]).then(function (c) { upd['dados/perfis/' + uid] = c; })); });
      return Promise.all(ps);
    })
    .then(function () {
      upd.salt = salt; upd.convite = convite; upd.convVer = 2;
      upd['membros/' + S.user.uid] = convite + ':' + upd.prova;
      pararEscuta();
      return db.ref('casas/' + casa).update(upd);
    })
    .then(function () {
      S.meta.salt = salt; S.meta.verif = upd.verif; S.meta.prova = upd.prova; S.meta.convite = convite; S.meta.convVer = 2;
      return IDB.set(S.user.uid + ':' + casa, nk);
    })
    .then(function () { fecharSheet(); abrirCasa(nk); mostrarToast('🔑', T('Senha da casa trocada. Mande o link de convite novo para quem mora com você.')); })
    .catch(function (e) {
      if (S.chave && !S.refs.length) escutar();
      er.textContent = (e && e.msg) || T('Não foi possível trocar a senha agora (') + ((e && e.code) || 'erro') + T('). Nada foi alterado.');
      btn.disabled = false; btn.textContent = T('Trocar senha');
    });
}
// Membro cuja chave guardada deixou de abrir os dados: a senha da casa foi trocada
function senhaDaCasaMudou() {
  pararEscuta();
  var casa = S.casa;
  IDB.del(S.user.uid + ':' + casa).then(function () { return db.ref('casas/' + casa).once('value'); }).then(function (snap) {
    S.meta = snap.val() || S.meta; S.chave = null; S.raw = {}; S.cfg = null;
    mostrarEntrada('card-unlock');
    $('ul-erro').textContent = T('A senha da casa foi trocada. Digite a senha nova (peça para quem criou a casa).');
  }, function () { mostrarEntrada('card-unlock'); });
}
function abrirCat(id) {
  if (id === PARC) {
    abrirSheet(T('<h3>📦 Parcelados</h3><p style="color:#6b7280;font-size:13.5px">Categoria fixa: recebe automaticamente as compras parceladas. Defina o orçamento mensal para parcelas.</p>') +
      T('<label class="aj-label">Orçamento</label><input class="aj-input" id="ed-orc" inputmode="decimal" value="') + esc(numTxt(S.cfg.orcParc)) + '" placeholder="0">' +
      '<button class="aj-btn pri aj-full" id="ed-salvar">Salvar</button><button class="aj-btn aj-full" data-fechar>Cancelar</button>');
    $('ed-salvar').onclick = function () { var v = lerValor($('ed-orc').value); S.cfg.orcParc = v > 0 ? v : 0; salvarCfg(); fecharSheet(); renderTela(); };
    return;
  }
  var orig = id ? catPorId(id) : null;
  _ed = orig ? JSON.parse(JSON.stringify(orig)) : { id: rid(8), emoji: '📦', nome: '', cor: PALETA[catsComuns().length % PALETA.length], orc: 0, subs: [], nova: true };
  _ed.orcAntes = +_ed.orc || 0;
  desenharCat();
}
function desenharCat() {
  var c = _ed;
  abrirSheet('<h3>' + (c.nova ? T('Nova categoria') : T('Editar categoria')) + '</h3>' +
    T('<label class="aj-label">Nome</label><input class="aj-input" id="ed-nome" maxlength="30" value="') + esc(c.nome) + '">' +
    T('<label class="aj-label">Orçamento no período</label><input class="aj-input" id="ed-orc" inputmode="decimal" placeholder="0 = sem orçamento" value="') + esc(numTxt(c.orc)) + '">' +
    '<div class="ed-orc-info" id="ed-orc-info"></div>' +
    T('<label class="aj-label">Ícone</label><div class="emo-grid">') + EMOJIS.map(function (e) { return '<button class="' + (e === c.emoji ? 'on' : '') + '" data-emo="' + e + '">' + e + '</button>'; }).join('') + '</div>' +
    T('<label class="aj-label">Cor</label><div class="cor-grid">') + PALETA.map(function (k) { return '<button class="' + (k === c.cor ? 'on' : '') + '" data-cor="' + k + '" style="background:' + k + '"></button>'; }).join('') + '</div>' +
    T('<label class="aj-label">Subcategorias</label>') +
    c.subs.map(function (s, i) { return '<div class="sub-ed"><input class="aj-input" data-subnome="' + i + '" maxlength="40" value="' + esc(s.nome) + '"><button class="aj-btn perigo" data-subdel="' + i + T('">Excluir</button></div>'); }).join('') +
    T('<div class="sub-ed"><input class="aj-input" id="ed-novasub" maxlength="40" placeholder="Nova subcategoria"><button class="aj-btn" id="ed-addsub">Adicionar</button></div>') +
    htmlTraducoes(c) +
    '<div class="hv-erro" id="ed-erro"></div>' +
    T('<button class="aj-btn pri aj-full" id="ed-salvar">Salvar categoria</button>') +
    T('<button class="aj-btn aj-full" data-fechar>Cancelar</button>') +
    (c.nova ? '' : T('<button class="aj-btn perigo aj-full" id="ed-excluir">Excluir categoria</button>')));
  $('ed-orc').oninput = infoOrcCat; infoOrcCat();
  var st = $('ed-trlang'); if (st) st.onchange = function () { lerCatInputs(); _ed.trLang = st.value; _ed.trAberto = true; desenharCat(); var bx = $('ed-trbox'); if (bx && bx.scrollIntoView) bx.scrollIntoView({ block: 'nearest' }); };
  var dt = $('ed-trbox'); if (dt) dt.ontoggle = function () { _ed.trAberto = dt.open; };
}
// Traduções opcionais do nome (20/11/2026): cada pessoa da casa vê no idioma dela.
var NOME_IDIOMA = { pt: 'Português', en: 'English', fr: 'Français' };
function htmlTraducoes(c) {
  if (!c.trLang) c.trLang = I18N.lang === 'pt' ? 'en' : I18N.lang;
  var L = c.trLang, itens = [{ k: 'cat', o: c }].concat(c.subs.map(function (s, i) { return { k: i, o: s }; }));
  var algum = [c].concat(c.subs).some(function (o) { return o.tr && Object.keys(o.tr).length; });
  return '<details class="ed-tr" id="ed-trbox"' + (c.trAberto || algum && c.trAberto !== false ? ' open' : '') + '><summary>' + T('🌐 Nomes em outros idiomas') + ' <span class="opt-badge">' + T('opcional') + '</span></summary>' +
    '<div class="ed-tr-dica">' + T('Cada pessoa da casa vê o nome no idioma dela. Deixe em branco para mostrar o nome original.') + '</div>' +
    '<label class="aj-label" for="ed-trlang">' + T('Idioma') + '</label><select class="aj-input" id="ed-trlang" data-i18n-nao>' +
    IDIOMAS_TR.map(function (l) { return '<option value="' + l + '"' + (l === L ? ' selected' : '') + ' lang="' + l + '">' + NOME_IDIOMA[l] + '</option>'; }).join('') + '</select>' +
    itens.map(function (it) {
      var o = it.o, v = (o.tr && o.tr[L]) || '', ph = o.nome || '', pad = PAD_IDX[chaveNome(o.nome)];
      if (pad && L !== 'pt') ph = PAD_CAT[pad][L === 'en' ? 0 : 1]; else if (pad) ph = pad;
      else if (L !== 'pt') ph = trPalavras(o.nome, L) || ph;
      return '<div class="ed-tr-linha"><span class="ed-tr-orig">' + (it.k === 'cat' ? '🏷️ ' : '↳ ') + esc(o.nome || '—') + '</span>' +
        '<input class="aj-input" data-tr="' + it.k + '" maxlength="40" lang="' + L + '" value="' + esc(v) + '" placeholder="' + esc(ph) + '"></div>';
    }).join('') + '</details>';
}
// Trava do orçamento na edição da categoria: quanto ainda sobra do valor para gastar para esta categoria.
function maxOrcCat(id) {
  var lim = +S.cfg.limite || 0; if (!(lim > 0)) return Infinity;
  var outros = catsComuns().reduce(function (s, x) { return x.id === id ? s : s + (+x.orc || 0); }, 0);
  return Math.max(0, c2(lim - outros));
}
function infoOrcCat() {
  var el = $('ed-orc-info'); if (!el || !_ed) return;
  var max = maxOrcCat(_ed.id);
  if (max === Infinity) { el.textContent = T('Sem "valor para gastar" definido no Início, então não há limite para a soma das categorias.'); el.className = 'ed-orc-info'; return; }
  var v = lerValor($('ed-orc').value); v = isFinite(v) && v > 0 ? v : 0;
  var passou = v > max + 0.004 && v > (_ed.orcAntes || 0);
  el.className = 'ed-orc-info' + (passou ? ' passou' : '');
  el.innerHTML = passou ? T('⚠️ Passa {v}', { v: formatar(c2(v - max)) }) + T(' do que sobra. Máximo para esta categoria: <b>') + formatar(max) + '</b>.'
    : T('Disponível para esta categoria: até <b>') + formatar(max) + T('</b> (valor para gastar ') + formatar(+S.cfg.limite) + ').' + (v ? T(' Depois sobram ') + formatar(c2(max - v)) + T(' para as outras.') : '');
}
function lerCatInputs() {
  if (!_ed || !$('ed-nome')) return;
  _ed.nome = $('ed-nome').value;
  var v = lerValor($('ed-orc').value); _ed.orc = v > 0 ? v : 0;
  qsa('[data-subnome]').forEach(function (inp) { _ed.subs[+inp.dataset.subnome].nome = inp.value; });
  var L = _ed.trLang;
  if (L) qsa('[data-tr]').forEach(function (inp) {
    var o = inp.dataset.tr === 'cat' ? _ed : _ed.subs[+inp.dataset.tr]; if (!o) return;
    var v = inp.value.trim(); o.tr = o.tr || {};
    if (v) o.tr[L] = v; else delete o.tr[L];
  });
}
function salvarCat() {
  lerCatInputs();
  var c = _ed; c.nome = c.nome.trim();
  if (!c.nome) { $('ed-erro').textContent = T('Informe o nome da categoria.'); return; }
  var maxO = maxOrcCat(c.id);
  if (c.orc > maxO + 0.004 && c.orc > (c.orcAntes || 0)) {
    $('ed-erro').textContent = T('A soma das categorias passaria do valor para gastar (') + formatar(+S.cfg.limite) + T('). O máximo para esta categoria é ') + formatar(maxO) + '.';
    return;
  }
  delete c.orcAntes;
  var pend = $('ed-novasub').value.trim();
  if (pend) c.subs.push({ id: rid(8), nome: pend });
  c.subs = ordenarSubs(c.subs.map(function (s) { var o = { id: s.id, nome: s.nome.trim() }, t = limparTr(s.tr); if (t) o.tr = t; return o; }).filter(function (s) { return s.nome; }));
  var tc = limparTr(c.tr); if (tc) c.tr = tc; else delete c.tr; delete c.trLang; delete c.trAberto;
  var nova = c.nova; delete c.nova;
  if (nova) S.cfg.cats.push(c);
  else S.cfg.cats = S.cfg.cats.map(function (x) { return x.id === c.id ? c : x; });
  fecharSheet(); renderTela();
  salvarCfg().then(function () { mostrarToast('✅', T('Categoria salva')); });
}
function excluirCat() {
  var c = _ed, usados = lancamentos().filter(function (l) { return l.cat === c.id; }).length;
  if (!confirm(T('Excluir a categoria "') + nomeVis(c) + '"?' + (usados ? '\n\n' + usados + T(' lançamento(s) ficarão como "Sem categoria".') : ''))) return;
  S.cfg.cats = S.cfg.cats.filter(function (x) { return x.id !== c.id; });
  fecharSheet(); renderTela(); salvarCfg();
}

// Convite / membros
// ── Assinatura e aviso geral (23/11/2026) ──
// O painel /admin grava assinaturas/<casa> {plano, vence, bloqueada} e aviso {texto, id, tipo}.
// Vencida ou suspensa = só consulta: as regras do Firebase recusam gravar; aqui o app só avisa antes de tentar.
function somenteLeitura() {
  var a = S.assin; if (!a) return false;
  return a.bloqueada === true || (typeof a.vence === 'number' && a.vence <= Date.now());
}
var _avisoSL = 0;
function avisarSomenteLeitura() {
  if (Date.now() - _avisoSL < 4000) return; _avisoSL = Date.now();
  mostrarToast('🔒', S.assin && S.assin.bloqueada ? T('Esta casa está suspensa: o app está só para consulta.') : T('A assinatura venceu: o app está só para consulta até renovar.'), 4500);
}
function diasAte(ts) { return Math.ceil((ts - Date.now()) / 86400000); }
function atualizarFaixa() { dCont('faixa');
  var el = $('faixa-app'); if (!el) return;
  var h = '', a = S.assin, av = S.aviso;
  if (a && a.bloqueada) h += '<div class="fx fx-ruim">🔒 ' + T('Esta casa está suspensa. Você pode consultar tudo, mas não pode lançar nem alterar.') + '</div>';
  else if (a && typeof a.vence === 'number') {
    var d = diasAte(a.vence);
    if (a.vence <= Date.now()) h += '<div class="fx fx-ruim">🔒 ' + T('A assinatura venceu em {d}. Você pode consultar tudo, mas não pode lançar nem alterar até renovar.', { d: formatarData((function (d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); })(new Date(a.vence))) }) + '</div>';
    else if (d <= 7) h += '<div class="fx fx-alerta">⏳ ' + (d <= 1 ? T('A assinatura vence hoje.') : T('A assinatura vence em {n} dias.', { n: d })) + '</div>';
  }
  var visto = null; try { visto = localStorage.getItem('mc_aviso_visto'); } catch (e) {}
  if (av && av.texto && String(av.id) !== visto) h += '<div class="fx ' + (av.tipo === 'alerta' ? 'fx-alerta' : 'fx-info') + '"><span>📣 ' + esc(av.texto) + '</span><button type="button" class="fx-x" id="fx-aviso-x" aria-label="' + T('Fechar') + '">✕</button></div>';
  el.innerHTML = h;
  var x = $('fx-aviso-x'); if (x) x.onclick = function () { try { localStorage.setItem('mc_aviso_visto', String(av.id)); } catch (e) {} atualizarFaixa(); };
}
// ── Administrador: saiu do app em 23/11/2026. Convites, código geral, casas e assinaturas ficam no painel /admin. ──

// ═════════════════════════ CONFERIR COM O BANCO (16/11/2026) ═════════════════════════
// O arquivo do banco (OFX/CSV) é lido neste aparelho, com banco.js (window.MCBanco). Só os DÉBITOS entram.
// Estado em memória (_conf): banco escolhido, texto do arquivo e o resultado. Mapa de colunas de CSV fica
// guardado neste aparelho, por banco, para a próxima vez ser automático.
var _conf = { banco: null, texto: '', nomeArq: '', res: null, ajustando: false, verOk: false };
function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
function bancoPorId(id) { return MCBanco.BANCOS.filter(function (b) { return b.id === id; })[0] || MCBanco.BANCOS[MCBanco.BANCOS.length - 1]; }
// bancos sem leitura própria: o app usa o leitor automático e, se precisar, pergunta as colunas uma vez (20/11/2026)
var SEM_LEITOR = ['desjardins', 'outro'];
// ── Juntar nomes iguais (20/11/2026): corrige os lançamentos antigos para uma grafia só ──
var _jn = [];
function abrirJuntarNomes() {
  var G = grafiasLojas();
  _jn = Object.keys(G).map(function (k) { return G[k]; }).filter(function (x) { return x.lista.length > 1; }).sort(function (a, b) { return b.n - a.n; });
  var lanc = function (n) { return n === 1 ? T('1 lançamento') : T('{n} lançamentos', { n: n }); };
  abrirSheet(T('<h3>🔤 Juntar nomes iguais</h3>') +
    (_jn.length ? T('<div class="cf-intro">Estes nomes são a mesma loja escrita de jeitos diferentes. Escolha a grafia certa e toque em <b>Juntar</b>: os lançamentos antigos passam a usar esse nome.</div>') +
      _jn.map(function (x, i) {
        return '<div class="jn-grupo">' + x.lista.map(function (e, j) {
          return '<label class="jn-op"><input type="radio" name="jn-' + i + '" value="' + j + '"' + (j === 0 ? ' checked' : '') + '><span class="jn-nm">' + esc(e.nome) + '</span><span class="jn-n">' + (e.subs.length ? T('subcategoria') + ' · ' : '') + lanc(e.n) + '</span></label>';
        }).join('') + '<button type="button" class="aj-btn pri aj-full" data-jn="' + i + '">' + T('Juntar') + '</button></div>';
      }).join('') +
      (_jn.length > 1 ? '<button type="button" class="aj-btn aj-full" data-jn="todos" style="margin-top:4px">' + T('Juntar todos ({n})', { n: _jn.length }) + '</button>' : '')
      : T('<div class="cf-intro">✅ Nenhum nome repetido com grafia diferente. Está tudo padronizado.</div>')) +
    '<button type="button" class="aj-btn aj-full" data-acao="fechar-sheet" id="jn-fechar" style="margin-top:8px">' + T('Fechar') + '</button>');
  $('jn-fechar').onclick = fecharSheet;
  qsa('[data-jn]').forEach(function (b) {
    b.onclick = function () {
      var idx = b.dataset.jn === 'todos' ? _jn.map(function (x, i) { return i; }) : [+b.dataset.jn];
      var ps = [], n = 0, mudouCfg = false;
      idx.forEach(function (i) {
        var x = _jn[i], sel = document.querySelector('input[name="jn-' + i + '"]:checked'), nome = x.lista[sel ? +sel.value : 0].nome;
        Object.keys(S.raw).forEach(function (id) {
          var r = S.raw[id]; if (!r || !r.d || r.t === 'receita') return;
          var d = String(r.d).trim(); if (normNome(d) !== x.k || r.d === nome) return;
          var novo = Object.assign({}, r); novo.d = nome; n++; ps.push(gravarLanc(id, novo));
        });
        // subcategoria com outra grafia: passa a ter o nome escolhido
        x.lista.forEach(function (e) {
          if (e.nome === nome) return;
          e.subs.forEach(function (q) { var c = catPorId(q.cat), sb = c && (c.subs || []).filter(function (z) { return z.id === q.sub; })[0]; if (sb) { sb.nome = nome; mudouCfg = true; n += q.n; } });
        });
      });
      if (mudouCfg) ps.push(salvarCfg());
      qsa('[data-jn]').forEach(function (z) { z.disabled = true; });
      Promise.all(ps).then(function () {
        mostrarToast('✅', n === 1 ? T('1 lançamento corrigido') : T('{n} lançamentos corrigidos', { n: n }));
        renderTela(); abrirJuntarNomes();
      }, function () { mostrarToast('⚠️', T('Erro ao salvar. Tente de novo.')); abrirJuntarNomes(); });
    };
  });
}
function abrirConferencia() {
  if (!window.MCBanco) { mostrarToast('⚠️', T('Atualize o app para usar a conferência')); return; }
  if (!_conf.banco) _conf.banco = lsGet('mc_banco') || (moeda() === 'BRL' ? 'nubank' : 'cibc');
  var b = bancoPorId(_conf.banco);
  var grupo = function (pais, rot) {
    return '<optgroup label="' + rot + '">' + MCBanco.BANCOS.filter(function (x) { return x.pais === pais; }).map(function (x) {
      return '<option value="' + x.id + '"' + (x.id === b.id ? ' selected' : '') + '>' + esc(T(x.nome)) + '</option>'; }).join('') + '</optgroup>';
  };
  // Tela em passos, para quem nunca usou (20/11/2026)
  abrirSheet(T('<h3>🏦 Conferir com o banco</h3>') +
    T('<div class="cf-intro">Compare os gastos do seu cartão com o que está no app e descubra <b>o que faltou lançar</b>. O arquivo é lido só neste aparelho.</div>') +
    T('<div class="cf-passo"><span class="cf-n">1</span><div><b>Escolha o banco</b>') +
      '<select class="aj-input" id="cf-banco" style="margin-top:6px">' + grupo('BR', T('Brasil')) + grupo('CA', T('Canadá')) + grupo('', T('Outro')) + '</select></div></div>' +
    T('<div class="cf-passo"><span class="cf-n">2</span><div><b>Baixe o extrato no site do ') + esc(T(b.nome)) + '</b> <span class="cf-fmt">' + esc(T(b.formato)) + '</span>' +
      T('<details class="cf-det"><summary>Ver como baixar</summary><ol class="cf-passos">') + b.como.map(function (p) { return '<li>' + esc(T(p)) + '</li>'; }).join('') + '</ol>' +
      T('<div style="font-size:12px;color:#6b7280;margin:-4px 0 6px">Os nomes dos menus podem mudar no site do banco.</div></details>') +
      (SEM_LEITOR.indexOf(b.id) >= 0 ? '<div class="cf-aviso-banco"><b>' + (b.id === 'outro' ? T('Banco que o app ainda não conhece') : T('O app ainda não tem leitura própria do ') + esc(T(b.nome))) + T('.</b> Funciona assim mesmo:') +
        T('<ol><li>Baixe o extrato em <b>CSV</b> (ou <b>OFX</b>, se o banco oferecer: é lido sem perguntas).</li>') +
        T('<li>Escolha o arquivo normalmente. O app tenta entender sozinho.</li>') +
        T('<li>Se ele não conseguir, mostra as primeiras linhas do arquivo e pergunta <b>qual coluna é a data, o valor e a descrição</b>. É só olhar a tabela e escolher.</li>') +
        T('<li>Você responde <b>uma vez só</b>: o app guarda para as próximas conferências desse banco.</li></ol></div>') : '') +
      T('<div class="cf-dica">💳 Tem <b>mais de um cartão</b>, até de bancos diferentes? Baixe <b>um arquivo de cada</b>. No próximo passo você escolhe todos juntos.</div></div></div>') +
    T('<div class="cf-passo"><span class="cf-n">3</span><div><b>Escolha os arquivos</b>') +
      T('<div class="cf-dica" style="margin-top:6px">📱 No iPhone, na janela de arquivos: abra a pasta <b>Downloads</b> (ou onde salvou), toque em <b>Selecionar</b> em cima, marque os arquivos e toque em <b>Abrir</b>.</div>') +
      T('<label class="aj-btn pri aj-full" for="cf-arq" style="display:block;text-align:center;cursor:pointer;margin-top:8px">Escolher os arquivos</label>') +
      '<input type="file" id="cf-arq" multiple accept=".ofx,.qfx,.csv,.txt,text/csv,application/x-ofx" style="display:none"></div></div>' +
    T('<div class="cf-passo"><span class="cf-n">4</span><div><b>Veja o resultado</b><div class="cf-leg">') +
      T('<span><i style="background:#ef4444"></i>Falta no app: toque em <b>Lançar</b></span>') +
      T('<span><i style="background:#f59e0b"></i>Valor diferente: toque em <b>Corrigir</b></span>') +
      T('<span><i style="background:#a855f7"></i>Só no app: pago com outro cartão ou dinheiro</span>') +
      T('<span><i style="background:#22c55e"></i>Batem: está tudo certo</span></div></div></div>') +
    (_conf.res ? T('<button class="aj-btn aj-full" id="cf-ver">Ver a última conferência (') + esc(_conf.nomeArq || '') + ')</button>' : '') +
    T('<button class="aj-btn aj-full" data-fechar>Fechar</button>'));
  $('cf-banco').onchange = function () { _conf.banco = this.value; lsSet('mc_banco', this.value); abrirConferencia(); };
  if ($('cf-ver')) $('cf-ver').onclick = recalcularConferencia;
  $('cf-arq').onchange = function () {
    var fs = Array.prototype.slice.call(this.files || []); if (!fs.length) return;
    Promise.all(fs.map(function (f) { return lerArquivoTexto(f).then(function (t) { return { nome: f.name, texto: t }; }, function () { return { nome: f.name, erro: true }; }); }))
      .then(function (lidos) {
        var vistos = {}, arqs = [];
        lidos.forEach(function (a) {
          if (a.erro) { mostrarToast('⚠️', T('Não consegui ler ') + a.nome); return; }
          var k = a.texto.length + '|' + a.texto.slice(0, 200); if (vistos[k]) return; vistos[k] = 1; // o mesmo arquivo escolhido duas vezes
          arqs.push({ nome: a.nome, texto: a.texto, banco: MCBanco.detectarBanco ? (MCBanco.detectarBanco(a.texto, a.nome) || _conf.banco) : _conf.banco });
        });
        if (arqs.length) iniciarArquivos(arqs);
      });
  };
}
// Lê como UTF-8; se aparecer caractere quebrado (arquivo em Latin-1, comum em bancos brasileiros), relê.
function lerArquivoTexto(f) {
  function ler(enc) { return new Promise(function (ok, erro) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = erro; r.readAsText(f, enc); }); }
  return ler('UTF-8').then(function (t) { return t.indexOf('�') >= 0 ? ler('ISO-8859-1') : t; });
}
// Vários arquivos de uma vez (um por cartão ou conta, de bancos diferentes) (20/11/2026)
function iniciarArquivos(arqs) {
  _conf.arqs = arqs; _conf.idxArq = 0; _conf.ajustando = false; _conf.verOk = false;
  continuarArquivos();
}
function lerArq(a, mapaManual) {
  var b = bancoPorId(a.banco), salvo = null;
  try { salvo = JSON.parse(lsGet('mc_mapa_' + b.id) || 'null'); } catch (e) {}
  var r = MCBanco.ler(a.texto, { banco: b, mapa: mapaManual || salvo || null });
  // mapa salvo que não serve mais para este arquivo → tenta descobrir de novo
  if (!mapaManual && salvo && r.formato === 'CSV' && !r.transacoes.length) r = MCBanco.ler(a.texto, { banco: b });
  if (mapaManual) lsSet('mc_mapa_' + b.id, JSON.stringify(mapaManual));
  a.r = r;
  return r;
}
function abrirMapaArq(i) {
  var a = _conf.arqs[i];
  _conf.idxArq = i; _conf.texto = a.texto; _conf.leitura = a.r; _conf.bancoMapa = a.banco;
  _conf.rotMapa = _conf.arqs.length > 1 ? T('Arquivo ') + (i + 1) + T(' de ') + _conf.arqs.length + ': ' + a.nome : a.nome;
  mostrarMapa();
}
function continuarArquivos() {
  var A = _conf.arqs || [];
  for (; _conf.idxArq < A.length; _conf.idxArq++) {
    var a = A[_conf.idxArq];
    if (!a.r) lerArq(a);
    if (a.r.formato === 'CSV' && a.r.aviso && !a.pular) { abrirMapaArq(_conf.idxArq); return; }
  }
  juntarArquivos();
}
function rotuloArq(a) {
  var A = _conf.arqs || [], nome = T(bancoPorId(a.banco).nome);
  var mesmo = A.filter(function (x) { return x.banco === a.banco && !x.pular && x.r && x.r.transacoes.length; }).length > 1;
  return mesmo ? nome + ' · ' + a.nome.replace(/\.(csv|ofx|qfx|txt)$/i, '').slice(0, 24) : nome;
}
function juntarArquivos() {
  var A = (_conf.arqs || []).filter(function (a) { return a.r && a.r.transacoes.length; });
  if (!A.length) { mostrarToast('⚠️', T('Nenhum lançamento nos arquivos escolhidos')); abrirConferencia(); return; }
  var deb = [], cred = [];
  A.forEach(function (a) {
    var rot = rotuloArq(a);
    a.r.transacoes.forEach(function (x) { var y = Object.assign({}, x, { origem: rot }); (x.tipo === 'debito' ? deb : cred).push(y); });
  });
  _conf.debitos = deb; _conf.creditosL = cred;
  // cartão do extrato (23/11/2026): o último usado com esse banco, ou o seu principal
  var kb = 'mc_conf_ct_' + ((A[0] && A[0].banco) || _conf.banco || '');
  _conf.kBanco = kb; _conf.cartao = cartaoPorId(lsGet(kb)) ? lsGet(kb) : (lsGet(kb) === '*' ? '*' : meuCartao());
  _conf.nomeArq = A.length === 1 ? A[0].nome : A.length + ' arquivos';
  _conf.leitura = A.length === 1 ? A[0].r : null;
  recalcularConferencia();
}
// chamado ao confirmar as colunas de um arquivo
function processarConferencia(mapaManual) {
  if (!_conf.arqs) { mostrarToast('⚠️', T('Escolha o arquivo de novo')); abrirConferencia(); return; }
  var a = _conf.arqs[_conf.idxArq];
  if (a) { lerArq(a, mapaManual); a.pular = false; }
  _conf.idxArq++;
  continuarArquivos();
}
// refaz o cruzamento com os lançamentos de agora (depois de lançar ou corrigir algo)
// Débitos × compras (a parte paga com crédito da loja não passa pelo banco);
// créditos × devoluções que voltaram no cartão/conta (16/11/2026).
function recalcularConferencia() {
  if (_conf.debitos) {
    var todos = lancamentos(), deb = _conf.debitos, cred = _conf.creditosL || [];
    var datas = deb.concat(cred).map(function (x) { return x.data; }).sort();
    var faixa = { inicio: datas[0], fim: datas[datas.length - 1] };
    // só os lançamentos do cartão deste extrato (e os antigos, sem cartão). '*' = todos.
    var ck = usaCartoes() && cartaoPorId(_conf.cartao) ? _conf.cartao : null;
    var doCartao = function (l) { return !ck || !cartaoPorId(l.cartao) || l.cartao === ck; };
    _conf.outros = ck ? todos.filter(function (l) { return !l.dev && l.valor > 0 && !doCartao(l); }) : [];
    todos = todos.filter(doCartao);
    var compras = todos.filter(function (l) { return !l.dev && l.valor > 0; }).map(function (l) {
      return l.clv > 0 ? Object.assign({}, l, { valor: c2(l.valor - l.clv), credLoja: l.clv }) : l;
    }).filter(function (l) { return l.valor > 0.005; });
    var devs = todos.filter(function (l) { return l.dev && !l.lj; }).map(function (l) { return Object.assign({}, l, { valor: -l.valor }); });
    _conf.res = MCBanco.conferir(deb, compras, faixa);
    var outras = deb.concat(compras.map(function (l) { return { desc: descLanc(l) + ' ' + nomeSub(l.cat, l.sub) }; }));
    var cr = MCBanco.conferir(cred, devs, faixa);
    _conf.dev = {
      ok: cr.linhas.filter(function (l) { return l.status !== 'falta'; }),
      falta: cr.linhas.filter(function (l) { return l.status === 'falta' && MCBanco.pareceDevolucao(l.banco, outras); }),
      soApp: cr.soApp
    };
    _conf.ignorados = cred.length - _conf.dev.ok.length - _conf.dev.falta.length;
  }
  mostrarConferencia();
}
// Compra de onde provavelmente veio a devolução do extrato: mesma loja, antes da data, com valor que comporta
function compraDaDevolucao(b) {
  var dm = devolvidoPorCompra();
  return lancamentos().filter(function (l) {
    return !l.dev && l.valor > 0 && l.cat !== PARC && l.data <= b.data && l.valor - (dm[l.id] || 0) >= b.valor - 0.005 &&
      MCBanco.mesmaLoja(b.desc, descLanc(l) + ' ' + nomeSub(l.cat, l.sub));
  }).sort(function (x, y) { return y.data.localeCompare(x.data); })[0] || null;
}
function mostrarMapa() {
  var r = _conf.leitura, m = r.mapa || {}, rows = r.linhas || [], ini = m.inicio || 0;
  var nCol = Math.max.apply(null, rows.slice(0, 20).map(function (x) { return x.length; }));
  var amostra = rows.slice(Math.max(0, ini - 1), ini + 5);
  var opc = function (sel, comNenhum) {
    var h = comNenhum ? '<option value="-1">—</option>' : '';
    for (var c = 0; c < nCol; c++) h += '<option value="' + c + '"' + (sel === c ? ' selected' : '') + T('>Coluna ') + (c + 1) + '</option>';
    return h;
  };
  var duas = m.debito != null && m.debito >= 0;
  var bm = bancoPorId(_conf.bancoMapa || _conf.banco);
  abrirSheet(T('<h3>Quais colunas são quais?</h3>') +
    '<div style="font-size:13px;color:#4b5563;line-height:1.45">' + (r.aviso ? T('O app não conseguiu entender este arquivo sozinho. ') : '') + T('A tabela abaixo mostra as primeiras linhas do arquivo, com as colunas numeradas. ') +
      T('Olhe onde estão a <b>data</b>, o <b>valor</b> e a <b>descrição</b> (o nome da loja) e escolha nas listas embaixo. Você só faz isso <b>uma vez</b>: o app guarda para o ') + esc(T(bm.nome)) + '.</div>' +
    (_conf.rotMapa ? '<div style="font-size:12px;font-weight:700;color:#164a34;margin-top:6px">📄 ' + esc(_conf.rotMapa) + '</div>' : '') +
    '<table class="cf-map"><tr>' + Array.apply(null, Array(nCol)).map(function (_, c) { return T('<th>Coluna ') + (c + 1) + '</th>'; }).join('') + '</tr>' +
    amostra.map(function (row) { return '<tr>' + Array.apply(null, Array(nCol)).map(function (_, c) { return '<td>' + esc(row[c] || '') + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>' +
    T('<label class="aj-label">Data</label><select class="aj-input" id="mp-data">') + opc(m.data) + '</select>' +
    T('<label class="aj-label">Formato da data</label><select class="aj-input" id="mp-ordem"><option value="dmy"') + (m.ordem !== 'mdy' ? ' selected' : '') + T('>dia/mês/ano (Brasil)</option><option value="mdy"') + (m.ordem === 'mdy' ? ' selected' : '') + T('>mês/dia/ano (EUA)</option></select>') +
    T('<label class="aj-label">Descrição</label><select class="aj-input" id="mp-desc">') + opc(m.desc, true) + '</select>' +
    T('<label class="aj-label">Os valores vêm em</label><select class="aj-input" id="mp-modo"><option value="1"') + (!duas ? ' selected' : '') + T('>Uma coluna (com sinal)</option><option value="2"') + (duas ? ' selected' : '') + T('>Duas colunas: débito e crédito</option></select>') +
    '<div id="mp-um"' + (duas ? ' style="display:none"' : '') + T('><label class="aj-label">Valor</label><select class="aj-input" id="mp-valor">') + opc(m.valor) + '</select>' +
    T('<label class="aj-label">Os gastos aparecem como</label><select class="aj-input" id="mp-sinal"><option value="negativo"') + (m.sinal !== 'positivo' ? ' selected' : '') + T('>Negativos (ex.: -45,90)</option><option value="positivo"') + (m.sinal === 'positivo' ? ' selected' : '') + T('>Positivos (ex.: fatura de cartão)</option></select></div>') +
    '<div id="mp-dois"' + (duas ? '' : ' style="display:none"') + T('><label class="aj-label">Débito (gastos)</label><select class="aj-input" id="mp-deb">') + opc(m.debito) + '</select>' +
    T('<label class="aj-label">Crédito (entradas)</label><select class="aj-input" id="mp-cred">') + opc(m.credito) + '</select></div>' +
    T('<label class="aj-label">Primeira linha com lançamento</label><input class="aj-input" id="mp-ini" type="number" min="1" value="') + (ini + 1) + '">' +
    T('<button class="aj-btn pri aj-full" id="mp-ok" style="margin-top:12px">Usar estas colunas</button>') +
    (_conf.arqs && _conf.arqs.length > 1 ? T('<button class="aj-btn aj-full" id="mp-pular">Deixar este arquivo de fora</button>') : '') +
    T('<button class="aj-btn aj-full" id="mp-voltar">Voltar</button>'));
  if ($('mp-pular')) $('mp-pular').onclick = function () { var a = _conf.arqs[_conf.idxArq]; if (a) { a.pular = true; a.r = { formato: 'CSV', transacoes: [], aviso: '' }; } _conf.idxArq++; continuarArquivos(); };
  $('mp-modo').onchange = function () { $('mp-um').style.display = this.value === '1' ? '' : 'none'; $('mp-dois').style.display = this.value === '2' ? '' : 'none'; };
  $('mp-voltar').onclick = abrirConferencia;
  $('mp-ok').onclick = function () {
    var dois = $('mp-modo').value === '2';
    var novo = { inicio: Math.max(0, (+$('mp-ini').value || 1) - 1), data: +$('mp-data').value, desc: +$('mp-desc').value, ordem: $('mp-ordem').value };
    if (dois) { novo.debito = +$('mp-deb').value; novo.credito = +$('mp-cred').value; } else { novo.valor = +$('mp-valor').value; novo.sinal = $('mp-sinal').value; }
    _conf.ajustando = false;
    var teste = MCBanco.ler(_conf.texto, { mapa: novo });
    if (!teste.transacoes.length) { mostrarToast('⚠️', T('Com essas colunas não encontrei nenhum lançamento. Confira a data e o valor.'), 4500); return; }
    processarConferencia(novo);
  };
}
function mostrarConferencia() {
  var c = _conf.res; if (!c) { abrirConferencia(); return; }
  var por = { ok: [], data: [], valor: [], falta: [] };
  c.linhas.forEach(function (l) { por[l.status].push(l); });
  var nomeApp = function (a) { return a ? esc(descLanc(a)) : ''; };
  var item = function (cls, txt, sub, valor, botao) {
    return '<div class="cf-item ' + cls + '"><div class="cf-tx">' + txt + (sub ? '<small>' + sub + '</small>' : '') + '</div><div class="cf-v">' + valor + '</div>' + (botao || '') + '</div>';
  };
  var multi = (_conf.arqs || []).length > 1;
  var org = function (l) { return multi && l.banco && l.banco.origem ? ' · <span class="cf-org">' + esc(l.banco.origem) + '</span>' : ''; };
  var html = T('<h3>🏦 Banco × app</h3><div style="font-size:12px;color:#6b7280">') + esc(_conf.nomeArq) + ' · ' + formatarData(c.inicio) + T(' a ') + formatarData(c.fim) + T(' · gastos e devoluções') + (_conf.ignorados ? ' (' + (_conf.ignorados > 1 ? T('{n} outros créditos ignorados', { n: _conf.ignorados }) : T('1 outro crédito ignorado')) + T(': pagamentos, salário, transferências)') : '') + '</div>' +
    '<div class="cf-resumo"><div class="cf-ok"><b>' + por.ok.length + T('</b>batem</div>') + '<div class="cf-data"><b>' + por.data.length + T('</b>data dif.</div><div class="cf-valor"><b>') + por.valor.length + T('</b>valor dif.</div><div class="cf-falta"><b>') + por.falta.length + T('</b>faltam</div></div>');
  if (usaCartoes()) {
    var opsC = opcoesCartao().filter(function (x) { return !x.din; }).map(function (x) { return { id: x.id, nome: nomeCartao(x.id, true) }; }).concat([{ id: '*', nome: T('Todos os cartões') }]);
    var atualC = cartaoPorId(_conf.cartao) ? _conf.cartao : '*';
    html = html.replace('<div class="cf-resumo">', '<div class="cf-ctsel"><span>' + T('Este extrato é do cartão:') + '</span><div class="ct-filtro">' + opsC.map(function (o) {
      return '<button type="button" class="ct-fb' + (o.id === atualC ? ' on' : '') + '" data-cfcartao="' + o.id + '">' + esc(o.nome) + '</button>';
    }).join('') + '</div></div><div class="cf-resumo">');
  }
  // compra que bate com o extrato, mas foi marcada em outro cartão
  var outroCt = function (l) {
    return (_conf.outros || []).filter(function (a) { return Math.abs(a.valor - l.banco.valor) < 0.01 && Math.abs(diasEntre(a.data, l.banco.data)) <= 3; })[0] || null;
  };
  if (por.falta.length) html += T('<div class="cf-grupo">No banco e não no app') + aj('cf-falta') + '</div>' + por.falta.map(function (l) {
    var i = c.linhas.indexOf(l), oc = outroCt(l);
    if (oc) return item('cf-falta', esc(l.banco.desc || T('(sem descrição)')), formatarData(l.banco.data) + org(l) + ' · ' + T('no app em {c}: {d}', { c: esc(nomeCartao(oc.cartao, true)), d: nomeApp(oc) }), formatar(l.banco.valor), '<button class="aj-btn pri" data-cfct="' + i + '">' + T('Corrigir cartão') + '</button>');
    return item('cf-falta', esc(l.banco.desc || T('(sem descrição)')), formatarData(l.banco.data) + org(l), formatar(l.banco.valor), '<button class="aj-btn pri" data-cflancar="' + i + T('">Lançar</button>'));
  }).join('');
  var D = _conf.dev || { ok: [], falta: [], soApp: [] };
  if (D.falta.length) html += T('<div class="cf-grupo">Devolução no banco e não no app') + aj('cf-dev') + '</div>' + D.falta.map(function (l, i) {
    var o = compraDaDevolucao(l.banco);
    return item('cf-dev', esc(l.banco.desc || T('(sem descrição)')), formatarData(l.banco.data) + org(l) + (o ? T(' · da compra ') + esc(descLanc(o)) + T(' de ') + formatarData(o.data) : ''), '+' + formatar(l.banco.valor), '<button class="aj-btn pri" data-cfdev="' + i + T('">Lançar</button>'));
  }).join('');
  if (por.valor.length) html += T('<div class="cf-grupo">Valor diferente') + aj('cf-valor') + '</div>' + por.valor.map(function (l) {
    var i = c.linhas.indexOf(l);
    return item('cf-valor', esc(l.banco.desc || T('(sem descrição)')), formatarData(l.banco.data) + org(l) + T(' · no app: ') + nomeApp(l.app) + ' ' + formatar(l.app.valor) + (l.app.credLoja ? T(' no cartão (+') + formatar(l.app.credLoja) + T(' de crédito da loja)') : ''), formatar(l.banco.valor), '<button class="aj-btn" data-cfcorrigir="' + i + T('">Corrigir</button>'));
  }).join('');
  if (c.soApp.length) html += T('<div class="cf-grupo">No app e não no banco') + aj('cf-soapp') + '</div>' + c.soApp.map(function (a) {
    return item('cf-soapp', nomeApp(a), formatarData(a.data) + T(' · pode ter sido pago com outro cartão ou conta'), formatar(a.valor));
  }).join('');
  if (D.soApp.length) html += T('<div class="cf-grupo">Devolução no app e não no banco') + aj('cf-devapp') + '</div>' + D.soApp.map(function (a) {
    return item('cf-soapp', nomeApp(a), formatarData(a.data) + T(' · pode ter voltado em outro cartão ou conta, ou ainda não caiu'), '+' + formatar(a.valor));
  }).join('');
  if (D.ok.length) html += T('<div class="cf-grupo">Devoluções que batem (') + D.ok.length + ')</div>' + D.ok.map(function (l) {
    return item('cf-ok', esc(l.banco.desc || T('(sem descrição)')), formatarData(l.banco.data) + ' · ' + nomeApp(l.app) + (l.status === 'data' ? ' (app ' + formatarData(l.app.data) + ')' : l.status === 'valor' ? ' (app ' + formatar(l.app.valor) + ')' : ''), '+' + formatar(l.banco.valor));
  }).join('');
  // mesmo valor, data diferente: corrigir a data do app para a do banco, um a um ou todos (16/11/2026)
  if (por.data.length) html += T('<div class="cf-grupo">Mesmo valor, data diferente') + aj('cf-data') + '</div>' + por.data.map(function (l) {
    var i = c.linhas.indexOf(l);
    return item('cf-data', esc(l.banco.desc || T('(sem descrição)')), 'banco ' + formatarData(l.banco.data) + ' · app ' + formatarData(l.app.data) + ' (' + nomeApp(l.app) + ')' + org(l), formatar(l.banco.valor), '<button class="aj-btn" data-cfdata="' + i + T('">Corrigir data</button>'));
  }).join('') + (por.data.length > 1 ? T('<button class="aj-btn aj-full" id="cf-datas">Corrigir as ') + por.data.length + T(' datas para as do banco</button>') : '');
  if (por.ok.length) html += T('<div class="cf-grupo">Batem (') + por.ok.length + ')</div>' + (_conf.verOk ? por.ok.map(function (l) {
    return item('cf-ok', esc(l.banco.desc || T('(sem descrição)')), formatarData(l.banco.data) + ' · ' + nomeApp(l.app) + org(l), formatar(l.banco.valor));
  }).join('') : T('<button class="aj-btn aj-full" id="cf-verok">Mostrar os ') + por.ok.length + T(' que batem</button>'));
  var A = _conf.arqs || [];
  html += '<div class="cf-grupo">' + (A.length > 1 ? T('Arquivos (') + A.length + ')' : T('Arquivo')) + '</div>' + A.map(function (a, i) {
    var n = a.r ? a.r.transacoes.filter(function (x) { return x.tipo === 'debito'; }).length : 0;
    return '<div class="cf-item cf-arq"><div class="cf-tx">' + esc(a.nome) + '<small>' + esc(T(bancoPorId(a.banco).nome)) + ' · ' + (a.pular ? T('deixado de fora') : n + (n === 1 ? T(' gasto') : T(' gastos')) + (a.r && a.r.formato === 'OFX' ? ' · OFX' : '')) + '</small></div>' +
      (a.r && a.r.formato === 'CSV' ? '<button class="aj-btn" data-cfajarq="' + i + T('">Ajustar colunas</button>') : '') + '</div>';
  }).join('');
  html += T('<div style="height:8px"></div><button class="aj-btn aj-full" id="cf-outro">Escolher outros arquivos</button><button class="aj-btn aj-full" data-fechar>Fechar</button>');
  abrirSheet(html);
  if ($('cf-verok')) $('cf-verok').onclick = function () { _conf.verOk = true; mostrarConferencia(); };
  qsa('#sheet-box [data-cfajarq]').forEach(function (bt) { bt.onclick = function () { var i = +bt.dataset.cfajarq, a = _conf.arqs[i]; if (!a.r || !a.r.linhas) lerArq(a); abrirMapaArq(i); }; });
  $('cf-outro').onclick = abrirConferencia;
  qsa('#sheet-box [data-cfcartao]').forEach(function (bt) { bt.onclick = function () {
    _conf.cartao = bt.dataset.cfcartao; if (_conf.kBanco) lsSet(_conf.kBanco, _conf.cartao); recalcularConferencia();
  }; });
  qsa('#sheet-box [data-cfct]').forEach(function (bt) { bt.onclick = function () {
    var l = c.linhas[+bt.dataset.cfct], oc = outroCt(l), reg = oc && S.raw[oc.id];
    if (!reg || !cartaoPorId(_conf.cartao)) return;
    var novo = Object.assign({}, reg); novo.k = _conf.cartao;
    gravarLanc(oc.id, novo).then(function () { mostrarToast('💳', T('Cartão corrigido para {c}', { c: nomeCartao(_conf.cartao, true) })); }, function () {});
    recalcularConferencia();
  }; });
  var ctDoExtrato = function () { if (usaCartoes() && cartaoPorId(_conf.cartao)) { S.add.k = _conf.cartao; renderCartaoAdd(); } };
  qsa('#sheet-box [data-cflancar]').forEach(function (bt) { bt.onclick = function () {
    var l = c.linhas[+bt.dataset.cflancar];
    fecharSheet(); irPara('add');
    S.add.voltarConf = true; ctDoExtrato();
    $('inp-valor').value = numTxt(l.banco.valor.toFixed(2)); $('inp-data').value = l.banco.data; $('inp-desc').value = (l.banco.desc || '').slice(0, 60);
    mostrarToast('🏦', T('Escolha a categoria e salve. Depois o app volta para a conferência.'), 4000);
  }; });
  qsa('#sheet-box [data-cfdev]').forEach(function (bt) { bt.onclick = function () {
    var l = D.falta[+bt.dataset.cfdev], o = compraDaDevolucao(l.banco);
    fecharSheet(); irPara('add');
    S.add.voltarConf = true; S.add.tipo = 'dev'; S.add.lj = false; S.add.cl = null; ctDoExtrato();
    $('inp-valor').value = numTxt(l.banco.valor.toFixed(2)); $('inp-data').value = l.banco.data; $('inp-desc').value = '';
    pintarTipoAdd();
    if (o) escolherOrig(o.id, true);
    if (!$('inp-desc').value.trim()) $('inp-desc').value = (l.banco.desc || '').slice(0, 60);
    mostrarToast('↩️', o ? T('Confira a compra e salve. Depois o app volta para a conferência.') : T('Escolha a compra ou a categoria e salve.'), 4000);
  }; });
  var corrigirDatas = function (linhas) {
    var ps = [], n = 0;
    linhas.forEach(function (l) {
      var reg = S.raw[l.app.id]; if (!reg || !l.banco.data) return;
      var novo = Object.assign({}, reg); novo.dt = l.banco.data;
      ps.push(gravarLanc(l.app.id, novo)); n++;
    });
    if (!n) { mostrarToast('⚠️', T('Lançamento não encontrado')); return; }
    Promise.all(ps).then(function () { mostrarToast('📅', n === 1 ? T('Data corrigida para ') + formatarData(linhas[0].banco.data) : n + T(' datas corrigidas para as do banco')); }, function () { mostrarToast('⚠️', T('Erro ao salvar')); });
    recalcularConferencia();
  };
  qsa('#sheet-box [data-cfdata]').forEach(function (bt) { bt.onclick = function () { corrigirDatas([c.linhas[+bt.dataset.cfdata]]); }; });
  if ($('cf-datas')) $('cf-datas').onclick = function () { corrigirDatas(por.data); };
  qsa('#sheet-box [data-cfcorrigir]').forEach(function (bt) { bt.onclick = function () {
    var l = c.linhas[+bt.dataset.cfcorrigir], reg = S.raw[l.app.id];
    if (!reg) { mostrarToast('⚠️', T('Lançamento não encontrado')); return; }
    var novo = Object.assign({}, reg); novo.v = Math.round((l.banco.valor + (l.app.credLoja || 0)) * 100);
    gravarLanc(l.app.id, novo).then(function () { mostrarToast('✅', T('Corrigido para ') + formatar(l.banco.valor)); }, function () { mostrarToast('⚠️', T('Erro ao salvar')); });
    recalcularConferencia();
  }; });
}

// ═════════════════ AJUDA (?) E NOVIDADES (20/11/2026) ═════════════════
var AJUDA = {
  'proj-padrao': [T('Padrão/dia'), T('Quanto você ainda pode gastar <b>por dia</b>, de hoje até o fim do período, para fechar dentro do limite.<br><br>Conta: (limite − o que já gastou) ÷ dias que faltam.<br><br>Se já passou do limite, fica em zero.')],
  'gastos-dia': [T('Gastos por dia'), T('Cada barra é o quanto a casa gastou <b>naquele dia</b>, dividida por categoria.<br><br>O gráfico <b>cresce semana a semana</b>: mostra só as semanas do período que já começaram, para as barras ficarem largas e fáceis de ler.<br><br><b>Cores</b>: cada categoria tem a sua cor no gráfico (veja a legenda em cima). Se o período tiver mais de 8 categorias com gasto, as menores aparecem somadas em <b style="color:#64748b">Outras</b>.<br>O valor em cima da barra aparece no dia de maior gasto e hoje.<br><b style="color:#9ca3af">Tracinho cinza</b>: dia sem gastos ou que ainda vai chegar.<br><br><b style="color:#16a34a">Linha verde</b>: quanto você ainda <b>pode gastar por dia</b> para fechar o período dentro do valor para gastar.<br>Conta: (valor para gastar − o que já gastou antes de hoje) ÷ dias que faltam, contando hoje.<br>Sem valor para gastar definido, a linha mostra a sua média por dia. Num período que já acabou, mostra o valor para gastar ÷ dias do período.<br><br><b>Média por dia</b>: o que já gastou ÷ dias já passados (contando hoje).<br><br><b>Toque numa barra</b> para ver o valor de cada categoria naquele dia. Para voltar ao gráfico completo, toque na mesma barra de novo, fora das barras ou no ✕.<br><br>Parcelas de parcelados não entram neste gráfico.')],
  'proj-real': [T('Real/dia'), T('Quanto você gastou <b>em média por dia</b> até agora neste período.<br><br>Conta: o que já gastou ÷ dias já passados (contando hoje).')],
  'proj-desvio': [T('Desvio'), T('A diferença entre o <b>Real/dia</b> e o <b>Padrão/dia</b>.<br><br><span style="color:#dc2626">Vermelho</span>: você está gastando mais por dia do que o limite permite.<br><span style="color:#16a34a">Verde</span>: está gastando menos, sobra folga.')],
  'proj-barras': [T('Tempo × Gasto'), T('<b>Tempo</b>: quanto do período já passou.<br><b>Gasto</b>: quanto do limite você já gastou.<br><br>Se a barra do Gasto está <b>na frente</b> da do Tempo, você está gastando mais rápido do que o período anda. Exemplo: metade do mês passou (50%) e já gastou 70% do limite.')],
  'proj-saldo': [T('Saldo real agora'), T('Quanto ainda sobra do limite <b>hoje</b>: limite − o que já foi gasto no período.<br><br>Negativo (vermelho) = já passou do limite.')],
  'proj-final': [T('Saldo no fim do período'), T('Quanto deve sobrar (ou faltar) <b>no último dia</b> do período, se você mantiver o seu costume de compras.<br><br>Conta: limite − (o que já gastou + o que ainda deve entrar). "O que ainda deve entrar" vem da sua frequência: veja o ? de "O que ainda deve entrar".')],
  'proj-grafico': [T('Gasto acumulado × orçamento'), T('Mostra o gasto <b>somando dia a dia</b> desde o início do período.<br><br><b>Orçamento previsto</b> (tracejado claro): o limite dividido igualmente pelos dias. É onde você "deveria" estar em cada dia.<br><b>Gasto real</b> (linha cheia): o que você gastou de verdade até hoje.<br><b>Projeção</b> (tracejado colorido): de hoje até onde o período deve fechar, pelo seu costume.<br><b>Limite livre</b> (amarelo): o limite total do período.<br><br>Linha cheia acima da tracejada clara = gastando mais rápido que o previsto.')],
  'proj-faixa': [T('Faixa provável'), T('A projeção é um palpite: você pode ir mais ou menos vezes do que de costume, e cada ida custa um pouco diferente. A faixa mostra onde o período deve fechar <b>8 em cada 10 vezes</b>.<br><br>Ela junta duas variações: quantas idas ainda vão acontecer e quanto custa cada ida (o app mede o quanto os valores das suas idas variam em cada lugar).<br><br><b>Confiança</b>: baixa com 1 ou 2 períodos de histórico, média de 3 a 5 e alta com 6. Quanto mais meses no app, mais estreita e confiável fica a faixa.')],
  'proj-vem': [T('O que ainda deve entrar'), T('Uma estimativa do que você ainda vai gastar até o fim do período, <b>lugar por lugar</b>.<br><br>Para cada lugar (mercado, posto…), o app olha os últimos períodos (até 6): quantas vezes você costuma ir e quanto gasta por ida. O valor por ida é a sua média sem os exageros: uma compra muito acima do normal conta como o teto normal daquele lugar, para não inflar a projeção.<br><br>Nos dias que faltam, conta só as idas que ainda cabem no seu costume. Se você já foi as vezes de sempre, não conta mais. Quando falta menos de uma ida, entra só a chance (ex.: 50% de chance × CA$ 80 = CA$ 40).')],
  'proj-mais': [T('Foi mais vezes que de costume'), T('Lugares onde você foi <b>pelo menos uma vez a mais</b> do que costuma ir num período inteiro.<br><br>O valor em vermelho é quanto essas idas a mais custaram, comparado com o seu costume.')],
  'proj-novos': [T('Gastos que não aparecem antes'), T('Compras em lugares onde você <b>não comprou</b> nos períodos anteriores.<br><br>Elas contam no total, mas o app <b>não repete</b> esses gastos na projeção, porque não há costume para medir.')],
  'termometro': [T('Termômetro da Dívida'), T('Soma de <b>tudo o que ainda falta pagar</b> nos parcelamentos ativos.<br><br>Cada linha mostra quanto ainda vai faltar no começo de cada mês, até zerar. O ✓ marca o mês em que um parcelamento termina.')],
  'parcelados': [T('Projeção de Parcelados'), T('Quanto das suas parcelas cai <b>em cada mês</b>, nos próximos 24 meses.<br><br>Ajuda a ver quando o compromisso mensal diminui (✓ = parcelamento que termina naquele mês).')],
  'sem-alvo': [T('Alvo pelo limite'), T('Quanto o limite do período permite gastar <b>numa semana</b>.<br><br>Conta: limite ÷ dias do período × 7.<br><br>Com a semana em andamento, é proporcional aos dias que já passaram (ex.: na quinta, 4 de 7 dias).')],
  'sem-media': [T('Sua média'), T('Quanto você costuma gastar numa semana, pela <b>média das semanas anteriores</b>.<br><br>Com a semana em andamento, a média é só até o mesmo dia da semana, para comparar igual com igual.')],
  'sem-vazou': [T('Onde mais vazou'), T('Lugares onde você gastou <b>mais do que a sua média por semana</b> ali.<br><br><b>Esta semana</b>: quanto gastou ali nesta semana.<br><b>Média</b>: quanto costuma gastar ali por semana (soma das semanas anteriores ÷ número de semanas).<br><b>A mais</b>: a diferença.<br><br>Compras de vez em quando (roupas, presentes, eletrônicos, móveis) não entram. Um lugar onde você não costuma comprar pode aparecer com tudo "a mais"; nesse caso veja se não foi só troca de loja (ex.: mercado diferente).')],
  'sem-cats': [T('Categorias × orçamento semanal'), T('O orçamento de cada categoria convertido para <b>uma semana</b>: orçamento do período ÷ dias do período × 7.<br><br>A barra mostra quanto da semana você já usou em cada categoria.')],
  'cf-sem-leitor': [T('Banco sem leitura própria'), T('O app usa um leitor automático. Se não entender o arquivo, pergunta uma vez qual coluna é a data, o valor e a descrição, e guarda a resposta.')],
  'cf-falta': [T('No banco e não no app'), T('Gastos que aparecem no extrato do banco, mas <b>não foram lançados</b> no app.<br><br>Toque em <b>Lançar</b>: o app abre o registro já com o valor, a data e a loja. É só escolher a categoria e salvar.')],
  'cf-dev': [T('Devolução no banco e não no app'), T('Dinheiro que <b>voltou</b> para o cartão (uma devolução ou estorno) e ainda não foi registrado no app.<br><br>Toque em <b>Lançar</b>: o app sugere a compra de onde veio a devolução.')],
  'cf-valor': [T('Valor diferente'), T('O app achou o gasto, mas o <b>valor não é igual</b> ao do banco (ex.: gorjeta, troca de moeda ou erro de digitação).<br><br>Toque em <b>Corrigir</b> para usar o valor do banco.')],
  'cf-soapp': [T('No app e não no banco'), T('Lançamentos do app que <b>não estão nos arquivos</b> que você escolheu.<br><br>Normalmente foram pagos com <b>outro cartão, conta ou dinheiro</b>, ou ainda não caíram no banco. Se você tem outro cartão, escolha o arquivo dele também.')],
  'cf-devapp': [T('Devolução no app e não no banco'), T('Devoluções registradas no app que ainda <b>não apareceram</b> nos arquivos. Podem ter voltado em outro cartão ou ainda não caíram.')],
  'cf-data': [T('Mesmo valor, data diferente'), T('O gasto está no app com o <b>mesmo valor</b>, mas em outra data (comum quando se lança dias depois).<br><br>Toque em <b>Corrigir data</b> para usar a data do banco. Confira antes: duas compras iguais no mesmo lugar podem se confundir.')],
  'sem-acoes': [T('O que fazer nesta semana'), T('Sugestões automáticas tiradas dos números acima: limite do período, lugares onde mais vazou e quantas idas ao mercado.<br><br>São um ponto de partida. Gastos essenciais, como combustível e ração, você decide se dá para reduzir.')]
};
function aj(k) { return '<button type="button" class="aj-q" data-ajuda="' + k + '" aria-label="' + esc(T('O que é isto?')) + '">?</button>'; }
document.addEventListener('click', function (e) {
  var b = e.target && e.target.closest ? e.target.closest('[data-ajuda]') : null;
  if (!b) return;
  e.preventDefault(); e.stopPropagation();
  var a = AJUDA[b.getAttribute('data-ajuda')]; if (!a) return;
  abrirSheet('<h3>❓ ' + a[0] + '</h3><div class="aj-texto">' + a[1] + T('</div><button class="aj-btn pri aj-full" data-fechar>Entendi</button>'));
}, true);
function cmpVer(a, b) {
  var x = String(a).split('.'), y = String(b).split('.');
  for (var i = 0; i < 3; i++) { var d = (+x[i] || 0) - (+y[i] || 0); if (d) return d; }
  return 0;
}
// Mostra o que mudou desde a última versão que este aparelho viu. Primeira vez: só a mais recente.
function dataNov(d) { var m = /^(\d\d)\/(\d\d)\/(\d{4})$/.exec(d); return m ? formatarData(m[3] + '-' + m[2] + '-' + m[1]) : d; }
function mostrarNovidades(todas, tentativa) { dCont('novidades ' + (tentativa || 0));
  // Só o que mudou desde a última vez que ESTA PESSOA viu o aviso (20/11/2026).
  // A última versão vista fica no aparelho e no perfil dela (vale para todos os aparelhos).
  // Pessoa sem registro nenhum (conta nova ou aparelho novo sem perfil): mostra só a última novidade.
  var me = S.user && S.perfis ? S.perfis[S.user.uid] : null;
  if (!todas && S.user && !me && (tentativa || 0) < 5) { setTimeout(function () { mostrarNovidades(false, (tentativa || 0) + 1); }, 1500); return; } // espera o perfil chegar
  var local = lsGet('mc_versao_vista'), doPerfil = me && me.nov, vista = local;
  if (doPerfil && (!vista || cmpVer(doPerfil, vista) > 0)) vista = doPerfil;
  var lista = todas ? NOVIDADES.slice() : vista ? NOVIDADES.filter(function (n) { return cmpVer(n.v, vista) > 0; }) : NOVIDADES.slice(0, 1);
  if (!todas) {
    if (vista && cmpVer(vista, VERSAO) >= 0) { if (local !== VERSAO) lsSet('mc_versao_vista', VERSAO); return; }
    if (S.tela !== 'inicio' || $('sheet').classList.contains('on')) return; // tenta de novo na próxima abertura
    lsSet('mc_versao_vista', VERSAO);
    atualizarPerfil({ nov: VERSAO }).catch(function () {});
  }
  if (!lista.length) { if (todas) mostrarToast('ℹ️', T('Nenhuma novidade registrada')); return; }
  abrirSheet('<h3>' + (todas ? T('🔔 Novidades do app') : T('🎉 O app foi atualizado')) + '</h3>' +
    (todas ? '' : T('<div style="font-size:13px;color:#6b7280;margin-bottom:6px">Você está na versão <b>') + esc(VERSAO) + T('</b>. O que mudou:</div>')) +
    lista.slice(0, todas ? 20 : 8).map(function (n) {
      return T('<div class="nov-bloco"><div class="nov-cab">Versão ') + esc(n.v) + ' · ' + esc(dataNov(n.d)) + '</div><ul class="nov-lista">' + n.itens.map(function (t) { return '<li>' + T(t) + '</li>'; }).join('') + '</ul></div>';
    }).join('') +
    T('<button class="aj-btn pri aj-full" data-fechar>Ok</button>'));
}

// ═════════════════ IDIOMA (20/11/2026) ═════════════════
// Cada pessoa escolhe o seu (fica no aparelho e no perfil dela, criptografado com o resto da casa).
// Trocar recarrega o app para tudo ser desenhado de novo no idioma novo.
var CHAVE_LANG_PEND = 'mc_lang_pend';
function marcarIdiomaBotoes() {
  qsa('[data-idioma]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-idioma') === I18N.lang ? 'true' : 'false'); });
  var g = $('aj-idiomas'); if (g) g.setAttribute('aria-label', T('Idioma'));
}
// grava campos no perfil (criptografado) desta pessoa, mantendo os outros
function atualizarPerfil(campos) { dCont('salvar perfil ' + Object.keys(campos || {}).join(','));
  if (!S.user || !S.casa || !S.chave || !db || somenteLeitura()) return Promise.resolve();
  var atual0 = S.perfis[S.user.uid] || {};
  if (Object.keys(campos || {}).every(function (c) { return atual0[c] === campos[c]; })) return Promise.resolve(); // nada mudou: não grava (evita ciclo)
  var p = {}, at = S.perfis[S.user.uid] || {};
  for (var k in at) if (Object.prototype.hasOwnProperty.call(at, k)) p[k] = at[k];
  if (!p.nome) p.nome = nomeUsuario();
  if (p.email == null) p.email = S.user.email || '';
  for (var c in campos) if (Object.prototype.hasOwnProperty.call(campos, c)) p[c] = campos[c];
  S.perfis[S.user.uid] = p;
  return cifrar(S.chave, p).then(function (x) { return db.ref('casas/' + S.casa + '/dados/perfis/' + S.user.uid).set(x); });
}
function salvarIdiomaNoPerfil(l) { return atualizarPerfil({ idioma: l }); }
function escolherIdioma(l) {
  if (I18N.idiomas && I18N.idiomas.indexOf(l) < 0) return;
  if (l === I18N.lang) return;
  if (!S.chave) { // ainda na entrada: guarda e, quando a casa abrir, leva para o perfil
    I18N.definir(l); lsSet(CHAVE_LANG_PEND, '1'); location.reload(); return;
  }
  I18N.definir(l);
  salvarIdiomaNoPerfil(l).catch(function () { lsSet(CHAVE_LANG_PEND, '1'); }).then(function () {
    return IDB.get(S.user.uid + ':' + S.casa);
  }).then(function (k) {
    if (!k && !confirm(T('Para trocar o idioma, o app vai abrir de novo e pedir a senha da casa. Continuar?'))) { mostrarToast('🌐', T('O idioma novo vale na próxima vez que abrir o app')); return; }
    location.reload();
  });
}
// Ao abrir a casa: o idioma do perfil vale para todos os aparelhos da pessoa.
function idiomaDoPerfil() { dCont('idiomaDoPerfil');
  if (!S.user || !S.chave) return;
  var me = S.perfis[S.user.uid]; if (!me) return;
  if (lsGet(CHAVE_LANG_PEND) || !me.idioma) { // escolheu na entrada (ou perfil antigo, sem idioma): leva para o perfil
    // 23/11/2026: limpa a marca ANTES de salvar. Antes ela só era limpa quando o servidor confirmava; a gravação
    // avisa os perfis na hora (antes da confirmação), e numa rede lenta isso virava um ciclo sem fim que travava a página.
    lsSet(CHAVE_LANG_PEND, '');
    if (me.idioma !== I18N.lang) salvarIdiomaNoPerfil(I18N.lang).catch(function () {});
    return;
  }
  if (me.idioma !== I18N.lang && I18N.idiomas.indexOf(me.idioma) >= 0 && !S.idiomaAplicado) {
    S.idiomaAplicado = true;
    diag('idioma do perfil ' + me.idioma + ' ≠ ' + I18N.lang + ': recarregando');
    I18N.definir(me.idioma);
    IDB.get(S.user.uid + ':' + S.casa).then(function (k) { if (k) location.reload(); });
  }
}
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('[data-idioma]');
  if (b) { e.preventDefault(); escolherIdioma(b.getAttribute('data-idioma')); }
});
marcarIdiomaBotoes();

// ═════════════════ LANÇAR AO PAGAR (Apple Pay, 16/11/2026) ═════════════════
// O atalho do iPhone (automação "Carteira"/"Transação") abre  …/#lancar=<valor>|<loja>|<cartão>
// (a parte depois do "=" vem codificada). O app abre o Registrar já preenchido e sugere a categoria pela loja.
var CHAVE_PAG = 'mc_pag_pend';
function capturarPagamentoDoLink() {
  var m = /[#&]lancar=([^&]*)/i.exec(location.hash || '');
  if (!m) return false;
  var t = m[1];
  try { t = decodeURIComponent(t); } catch (e) {}
  try { t = decodeURIComponent(t); } catch (e) {} // se o atalho codificou duas vezes
  // separador: "|" ou quebra de linha; sem separador, o valor é o trecho com cara de dinheiro no fim ou no começo
  // ("CIRCLE K 2742 CA$45.20", "$12.50 Tim Hortons") (16/11/2026)
  if (!/[|\n]/.test(t)) {
    var mFim = /^(.*?)\s*((?:(?<=\s|^)[A-Z]{1,3})?[$€£]\s?-?\d[\d.,]*|-?\d[\d.,]*[.,]\d{2}(?:\s?(?:[$€£]|CAD|BRL|USD|EUR))?)\s*$/i.exec(t.trim());
    var mIni = /^\s*((?:[A-Z]{1,3})?[$€£]\s?-?\d[\d.,]*|-?\d[\d.,]*[.,]\d{2}(?:\s?(?:[$€£]|CAD|BRL|USD|EUR))?)\s*(.*)$/i.exec(t.trim());
    if (mFim && mFim[1]) t = mFim[1] + '|' + mFim[2]; else if (mIni) t = mIni[1] + '|' + mIni[2];
  }
  var partes = t.split(/[|\n]/).map(function (x) { return x.trim(); });
  // aceita "valor|loja" e "loja|valor": o valor é a parte que só tem número e moeda (16/11/2026)
  var ehValor = function (x) { var y = String(x || '').replace(/(CA|US|R|A|NZ|C)?\$|CAD|BRL|USD|EUR|€|£|\s/gi, ''); return /^-?\d[\d.,]*$/.test(y); };
  var iv = partes.findIndex(ehValor);
  var valorTxt = iv >= 0 ? partes[iv] : '';
  var resto = partes.filter(function (x, k) { return k !== iv && x; });
  partes = [valorTxt, resto[0] || '', resto[1] || ''];
  var v = MCBanco.numero(partes[0]);
  var pag = { valor: isFinite(v) ? Math.abs(v) : 0, loja: txtCurto((partes[1] || '').replace(/\s+/g, ' ').trim(), 140), cartao: txtCurto((partes[2] || '').trim(), 60), em: Date.now() };
  S.pagPend = pag;
  try { sessionStorage.setItem(CHAVE_PAG, JSON.stringify(pag)); } catch (e) {} // sobrevive ao login
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  return true;
}
// Categoria e subcategoria mais usadas nessa loja; se não houver histórico, uma subcategoria com o nome da loja
function sugerirCatLoja(loja) {
  if (!loja) return null;
  var pt = {}, hist = {}, hj = hoje();
  lancamentos().forEach(function (l) {
    if (l.dev || l.cat === PARC || !catPorId(l.cat)) return;
    if (!MCBanco.mesmaLoja(loja, (l.desc || '') + ' ' + (nomeSub(l.cat, l.sub) || ''))) return;
    var k = l.cat + '|' + (l.sub || ''), idade = Math.max(0, diasEntre(l.data, hj));
    pt[k] = (pt[k] || 0) + 1 + 1 / (1 + idade / 30); hist[k] = 1; // mais vezes e mais recente pesa mais
  });
  catsComuns().forEach(function (c) { c.subs.forEach(function (s) { if (MCBanco.mesmaLoja(loja, s.nome)) { var k = c.id + '|' + s.id; pt[k] = (pt[k] || 0) + 0.5; } }); });
  var melhor = Object.keys(pt).sort(function (a, b) { return pt[b] - pt[a]; })[0];
  if (!melhor) return null;
  var x = melhor.split('|');
  return { cat: x[0], sub: x[1] || null, peloNome: !hist[melhor] };
}
function aplicarPagamento() { dCont('aplicarPagamento');
  if (!S.pagPend) { try { S.pagPend = JSON.parse(sessionStorage.getItem(CHAVE_PAG) || 'null'); } catch (e) {} }
  var p = S.pagPend;
  if (!p || !S.chave || !S.cfg) return;
  S.pagPend = null; try { sessionStorage.removeItem(CHAVE_PAG); } catch (e) {}
  if (Date.now() - (p.em || 0) > 6 * 3600000) return; // link velho (ex.: aba reaberta no dia seguinte)
  // o mesmo pagamento aberto duas vezes seguidas: não abre de novo
  var assin = p.valor.toFixed(2) + '|' + normNome(p.loja), ult = null;
  try { ult = JSON.parse(lsGet('mc_pag_ult') || 'null'); } catch (e) {}
  if (ult && ult.a === assin && Date.now() - ult.t < 120000) return;
  lsSet('mc_pag_ult', JSON.stringify({ a: assin, t: Date.now() }));
  fecharSheet();
  S.add.editId = null;
  irPara('add');
  if (p.valor > 0) $('inp-valor').value = numTxt(p.valor.toFixed(2));
  $('inp-desc').value = p.loja; atualizarSugDesc();
  $('inp-data').value = hoje();
  var sg = sugerirCatLoja(p.loja);
  S.add.cat = sg ? sg.cat : null; S.add.sub = sg ? sg.sub : null;
  S.add.viaPag = !p.teste;
  if (usaCartoes()) {
    var kAp = p.cartao ? cartaoDoApplePay(p.cartao) : null;
    S.add.k = kAp || meuCartao(); S.add.apNovo = p.cartao && !kAp ? p.cartao : null; S.add.ctAberto = !!S.add.apNovo; S.add.apAprender = null;
  }
  if (!p.teste) lsSet('mc_pag_ok', JSON.stringify({ t: Date.now(), valor: p.valor, loja: p.loja }));
  renderAdd(); renderCreditoAdd(); atualizarAvisoValor(); renderCartaoAdd();
  // já existe um gasto igual hoje? (lançou à mão antes de o atalho abrir)
  var dup = p.valor > 0 && lancamentos().filter(function (l) { return !l.dev && l.data === hoje() && Math.abs(l.valor - p.valor) < 0.005; })[0];
  var av = $('pag-aviso');
  av.innerHTML = '📲 <b>' + (p.cartao ? T('Pagamento no {c}', { c: esc(p.cartao) }) : T('Pagamento com Apple Pay')) + '</b>: ' + (p.loja ? esc(p.loja) + ' · ' : '') + (p.valor > 0 ? formatar(p.valor) : T('valor não veio, digite abaixo')) + '<br>' +
    (sg ? (sg.peloNome ? T('Categoria sugerida pelo nome da subcategoria. ') : T('Categoria sugerida pelas suas compras anteriores nessa loja. ')) : T('Escolha a categoria. Da próxima vez nessa loja o app já sugere. ')) + T('Confira e toque em salvar.') +
    (dup ? T('<span class="pag-dup">⚠️ Já existe um lançamento de ') + formatar(dup.valor) + T(' hoje (') + esc(descLanc(dup)) + T('). Se for o mesmo, não salve: toque no ✕.</span>') : '');
  av.style.display = '';
}
function linkPagamento() { return location.origin + location.pathname.replace(/index\.html$/, '') + '#lancar='; }
// Links do iCloud do atalho pronto ("MinhaCasa"), um por ambiente: cada um abre o endereço do seu ambiente.
// Os dois links abrem o app oficial (minhacasaapp.com); no ambiente de teste também aparecem, com um aviso.
var ATALHO_ICLOUD = 'https://www.icloud.com/shortcuts/5e8401a26f594d0d929cf04e8255c506';   // atalho "MinhaCasa" (as ações)
var AUTOMACAO_ICLOUD = 'https://www.icloud.com/shortcuts/70c4bd58ab6140d1b934fe8032a56f74'; // 23/11/2026: com Cartão ou Passe (Card or Pass) // antes: 8d5e3595437b441fa14025435e1415c9, com Any Card // "Cartão MinhaCasa" (gatilho do cartão + Run MinhaCasa), testado 16/11/2026
function linkAtalho() { return ATALHO_ICLOUD; }
var FRASE_IA = {
  pt: 'Quando eu pagar com qualquer cartão da Carteira, sem perguntar: crie um Texto com o Comerciante e o Valor da transação, e execute o atalho "MinhaCasa" com esse Texto como entrada.',
  en: 'When I pay with any card in Wallet, without asking: make a Text with the transaction\'s Merchant and Amount, then run the shortcut "MinhaCasa" with that Text as input.'
};
function eIPhone() { return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
// Funciona? 1) algum lançamento salvo a partir do Apple Pay (vale para a casa toda, em qualquer aparelho);
// 2) um pagamento que chegou neste aparelho, mesmo sem salvar.
function statusApplePay() {
  var ult = lancamentos().filter(function (l) { return l.ap; }).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0) || b.data.localeCompare(a.data); })[0];
  var loc = null; try { loc = JSON.parse(lsGet('mc_pag_ok') || 'null'); } catch (e) {}
  if (ult) return { ok: true, txt: T('Funcionando. Último lançamento vindo do Apple Pay: ') + formatarData(ult.data) + ' · ' + descLanc(ult) + ' · ' + formatar(ult.valor) + '.' };
  if (loc && loc.t) return { ok: true, txt: T('Funcionando. Último pagamento recebido neste aparelho em ') + formatarData(isoDe(new Date(loc.t))) + (loc.loja ? ' · ' + loc.loja : '') + (loc.valor ? ' · ' + formatar(loc.valor) : '') + '.' };
  return { ok: false, txt: T('Ainda não chegou nenhum pagamento. Depois de configurar, pague algo pequeno por aproximação para testar.') };
}
function renderStatusApplePay() {
  var el = $('aj-applepay-st'); if (!el) return;
  var st = statusApplePay();
  el.className = 'ap-st ' + (st.ok ? 'ok' : 'nao'); el.textContent = (st.ok ? '✅ ' : '⏳ ') + st.txt;
}
function abrirApplePay() {
  var url = linkPagamento(), lk = linkAtalho(), st = statusApplePay(), ios = eIPhone();
  var fraseBtns = '<div class="ap-frase">' + esc(FRASE_IA.pt) + T('</div><button class="aj-btn aj-full" data-apfrase="pt">Copiar frase em português</button>') +
    '<div class="ap-frase">' + esc(FRASE_IA.en) + T('</div><button class="aj-btn aj-full" data-apfrase="en">Copiar frase em inglês</button>');
  abrirSheet(T('<h3>📲 Lançar ao pagar com Apple Pay</h3>') +
    '<div class="ap-st ' + (st.ok ? 'ok' : 'nao') + '">' + (st.ok ? '✅ ' : '⏳ ') + esc(st.txt) + '</div>' +
    (ios ? '' : T('<div class="ap-aviso">Este recurso é do <b>iPhone</b> (Apple Pay). No Android não existe um jeito de o celular avisar o app na hora do pagamento; use a <b>Conferência com o banco</b> para achar o que faltou lançar. Se você tem iPhone, abra o MinhaCasa nele para configurar.</div>')) +
    T('<div style="font-size:13px;color:#4b5563;line-height:1.45;margin-top:8px">Cada pagamento por aproximação com o cartão que você escolher abre o MinhaCasa já com o valor e a loja. São 3 passos, uns 2 minutos, com o app <b>Atalhos</b> (Shortcuts) da Apple. Os nomes aparecem em português ou em inglês, conforme o idioma do iPhone.</div>') +
    (window.MINHACASA_AMBIENTE === 'teste' ? T('<div class="ap-aviso">Ambiente de teste: estes links instalam a versão que abre o <b>app oficial</b> (minhacasaapp.com).</div>') : '') +

    T('<div class="ap-parte">1 · Instalar o atalho MinhaCasa</div>') +
    (lk ? T('<div class="ap-txt">Toque no botão. Na página que abrir, toque em <b>Obter Atalho</b> (Get Shortcut) e, no app Atalhos, em <b>Adicionar Atalho</b> (Add Shortcut). Se o iPhone pedir para baixar o app <b>Atalhos</b>, toque em <b>Mostrar na App Store</b> e baixe (é gratuito, da Apple); depois toque de novo no botão.</div><a class="aj-btn pri aj-full ap-link" href="') + esc(lk) + T('" target="_blank" rel="noopener">Instalar o atalho MinhaCasa</a>')
        : T('<div class="ap-txt">O atalho pronto para instalar com um toque ainda está sendo preparado. Por enquanto, monte à mão (leva uns minutos a mais):</div>')) +
    '<details class="ap-det"' + (lk ? '' : ' open') + T('><summary>Montar o atalho à mão</summary><ol class="cf-passos ap-passos">') +
    T('<li>No app <b>Atalhos</b>, em <b>Atalhos</b> (Shortcuts), toque no <b>+</b>. Se aparecer a caixa "Descreva um atalho" (Describe a shortcut), toque em <b>Editar</b> (Edit).</li>') +
    T('<li>Adicione <b>Codificar URL</b> (URL Encode) e, dentro dela, a variável <b>Entrada do Atalho</b> (Shortcut Input).</li>') +
    T('<li>Adicione outro <b>Texto</b> (Text) com o endereço abaixo e, colado nele, a variável <b>URL Codificado</b> (URL Encoded Text):<div class="ap-url">') + esc(url) + T('</div><button class="aj-btn aj-full" id="ap-copiar">Copiar endereço</button></li>') +
    T('<li>Adicione <b>Abrir URLs</b> (Open URLs).</li>') +
    T('<li>Dê o nome <b>MinhaCasa</b> ao atalho (tocando no nome, em cima) e saia.</li></ol></details>') +

    T('<div class="ap-parte">2 · Instalar a ligação com o cartão</div>') +
    T('<div class="ap-txt">Toque no botão e, do mesmo jeito, em <b>Obter Atalho</b> e <b>Adicionar Atalho</b>. Ele se chama <b>Cartão MinhaCasa</b>.</div>') +
    '<a class="aj-btn pri aj-full ap-link" href="' + esc(AUTOMACAO_ICLOUD) + T('" target="_blank" rel="noopener">Instalar o Cartão MinhaCasa</a>') +
    T('<div class="ap-parte">3 · Escolher o seu cartão e ligar</div>') +
    '<ol class="cf-passos ap-passos">' +
    T('<li>No app <b>Atalhos</b>, abra <b>Automação</b> (Automation) e toque em <b>Quando eu tocar num passe ou cartão da Carteira</b> (When I tap a Wallet pass or payment card).</li>') +
    T('<li>Toque em <b>Editar</b> (Edit). No bloco <b>Quando… for tocado</b> (When… is tapped), toque no nome do cartão e marque <b>os cartões que você usa</b> (pode ser mais de um). Os nomes têm que ficar <b>azuis</b>. Cadastre os mesmos cartões em <b>Ajustes → Cartões</b>.</li>') +
    T('<li>Confira se o bloco <b>Executar</b> (Run) mostra <b>MinhaCasa</b>. Se mostrar outro nome ou um aviso vermelho, toque nele e escolha <b>MinhaCasa</b>.</li>') +
    T('<li>Toque na setinha <b>›</b> ao lado de "for tocado" (is tapped) e ligue <b>Automação</b> (Automation): fica verde e some o aviso "Automação desligada" (Automation is turned off). Se o iPhone perguntar se pode executar outro atalho, toque em <b>Permitir</b> (Allow).</li></ol>') +
    T('<details class="ap-det"><summary>Não deu certo? Criar a ligação de outro jeito</summary>') +
    T('<div class="ap-txt">No app Atalhos, abra <b>Automação</b> (Automation) e toque no <b>+</b>. O que aparece?</div>') +
    T('<div class="ap-esc"><button type="button" class="aj-btn" data-apcam="a"><span>Uma caixa</span><b>"Descreva um atalho"</b></button><button type="button" class="aj-btn" data-apcam="b"><span>Uma lista</span><b>Hora, Chegar, Carteira…</b></button></div>') +
    T('<div id="ap-cam-a" class="ap-cam" style="display:none"><div class="ap-cam-t">Com a IA do iPhone</div><ol class="cf-passos ap-passos">') +
    T('<li>Copie uma das frases abaixo (a do idioma do seu iPhone), cole na caixa e envie.') + fraseBtns + '</li>' +
    T('<li>Se o iPhone perguntar se pode executar outro atalho, toque em <b>Permitir</b> (Allow).</li>') +
    T('<li>Volte em <b>Automação</b>, toque na automação nova e em <b>Editar</b> (Edit). No bloco "Quando… for tocado" (When… is tapped), toque em <b>Qualquer Cartão</b> (Any Card) e marque <b>os cartões que você usa</b> (pode ser mais de um).</li>') +
    T('<li>Confira os blocos: um <b>Texto</b> (Text) com <b>Comerciante</b> (Merchant), <b>Valor</b> (Amount) e <b>Cartão ou Passe</b> (Card or Pass), e <b>Executar MinhaCasa</b> (Run MinhaCasa) com a entrada <b>Texto</b> (toque na setinha do Run para ver).</li>') +
    T('<li>Toque na setinha do bloco do cartão e confira se <b>Automação</b> (Automation) está ligada.</li></ol></div>') +
    T('<div id="ap-cam-b" class="ap-cam" style="display:none"><div class="ap-cam-t">Sem a IA (iPhones com iOS mais antigo)</div><ol class="cf-passos ap-passos">') +
    T('<li>Se você instalou o <b>Cartão MinhaCasa</b> e ele aparece com <b>Variável Desconhecida</b> (Unknown Variable) em vermelho, apague-o (segure em cima → Apagar). Mantenha só o atalho <b>MinhaCasa</b>.</li>') +
    T('<li>Em <b>Automação</b> (Automation), toque no <b>+</b> e escolha <b>Carteira</b> (Wallet). Em alguns iPhones aparece como <b>Transação</b> (Transaction).</li>') +
    T('<li>Marque <b>os cartões que você usa</b> (pode ser mais de um). Se aparecer, escolha <b>Executar Imediatamente</b> (Run Immediately). Toque em <b>Seguinte</b> (Next).</li>') +
    T('<li>Toque em <b>Criar Novo Atalho</b> (Create New Shortcut) ou <b>Nova Automação em Branco</b> (New Blank Automation). Não escolha o MinhaCasa direto da lista.</li>') +
    T('<li>Adicione <b>Texto</b> (Text). Dentro dele, toque em <b>Entrada do Atalho</b> (Shortcut Input) acima do teclado, toque na bolinha e escolha <b>Comerciante</b> (Merchant). Digite <code>|</code> (teclas 123 → #+=). Insira de novo a Entrada do Atalho e escolha <b>Valor</b> (Amount). Digite <code>|</code> mais uma vez, insira a Entrada do Atalho e escolha <b>Cartão ou Passe</b> (Card or Pass).</li>') +
    T('<li>Adicione <b>Executar Atalho</b> (Run Shortcut), escolha <b>MinhaCasa</b> e, na setinha <b>›</b>, ponha a entrada (Input) como <b>Texto</b> (Text). Toque em <b>OK</b> (Done).</li>') +
    T('<li>Volte em <b>Automação</b>, toque na automação nova e confira se está em <b>Executar Imediatamente</b> (Run Immediately).</li></ol></div>') +
    '</details>' +

    '<div class="ap-parte">4 · Testar</div>' +
    T('<div class="ap-txt">Pague algo pequeno por aproximação com esse cartão. O MinhaCasa deve abrir com o valor e a loja; confira a categoria e salve. Esta tela passa a mostrar <b>✅ Funcionando</b>.</div>') +
    T('<div style="font-size:12.5px;color:#6b7280;line-height:1.45;margin:8px 0 10px"><b>Na primeira vez</b>, o link abre no Safari: se pedir, entre na sua conta e marque <b>lembrar a senha da casa</b>. Só funciona com pagamento por <b>aproximação</b> (Apple Pay); cartão físico na maquininha não avisa o iPhone. Depois de atualizar o iOS, confira se a automação continua ligada.</div>') +
    T('<button class="aj-btn aj-full" id="ap-testar">Ver como fica (simula um pagamento)</button>') +
    T('<button class="aj-btn aj-full" data-fechar>Fechar</button>'));
  $('ap-copiar').onclick = function () { copiar(url); };
  qsa('#sheet-box [data-apfrase]').forEach(function (b) { b.onclick = function () { copiar(FRASE_IA[b.dataset.apfrase]); }; });
  qsa('#sheet-box [data-apcam]').forEach(function (b) { b.onclick = function () {
    var c = b.dataset.apcam;
    qsa('#sheet-box [data-apcam]').forEach(function (x) { x.classList.toggle('on', x === b); });
    $('ap-cam-a').style.display = c === 'a' ? '' : 'none'; $('ap-cam-b').style.display = c === 'b' ? '' : 'none';
  }; });
  $('ap-testar').onclick = function () {
    lsSet('mc_pag_ult', '');
    S.pagPend = { valor: 12.34, loja: T('Teste do atalho'), cartao: '', em: Date.now(), teste: true };
    aplicarPagamento();
    mostrarToast('📲', T('Assim abre depois de um pagamento. Este é só um teste: toque no ✕ para não salvar.'), 4500);
  };
}

// ── Só no ambiente de teste (14/11/2026): apagar todos os lançamentos da casa ──
// Escondido em produção pelo config.js (MINHACASA_AMBIENTE). Pede dois toques.
var _limparConf = false;
function renderLimparTeste() {
  var box = $('aj-limpar-teste'); if (!box) return;
  if (window.MINHACASA_AMBIENTE !== 'teste') { box.style.display = 'none'; return; }
  box.style.display = '';
  var n = Object.keys(S.raw).length, b = $('aj-limpar-btn');
  b.disabled = !n;
  b.textContent = !n ? T('Nenhum lançamento para apagar') : _limparConf ? T('Toque de novo para apagar ') + n + T(' lançamento') + (n === 1 ? '' : 's') : T('Apagar todos os lançamentos (') + n + ')';
  b.onclick = function () {
    if (window.MINHACASA_AMBIENTE !== 'teste') return;
    if (!_limparConf) { _limparConf = true; renderLimparTeste(); setTimeout(function () { if (_limparConf) { _limparConf = false; renderLimparTeste(); } }, 5000); return; }
    _limparConf = false; b.disabled = true; b.textContent = T('Apagando…');
    db.ref('casas/' + S.casa + '/dados/lanc').remove().then(function () {
      S.raw = {}; mostrarToast('🗑️', n + T(' lançamento') + (n === 1 ? '' : 's') + ' apagado' + (n === 1 ? '' : 's')); renderLogo();
    }, function (e) { mostrarToast('⚠️', T('Erro ao apagar (') + ((e && e.code) || e) + ')'); renderLimparTeste(); });
  };
}
function copiar(txt) {
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { mostrarToast('📋', T('Copiado')); }, function () { mostrarToast('ℹ️', T('Toque e segure o código para copiar')); });
  else mostrarToast('ℹ️', T('Toque e segure o código para copiar'));
}
function compartilharConvite() {
  var txt = T('🏠 Te convidei para a nossa casa no MinhaCasa!\n\n1. Toque no link: ') + linkConvite() + T('\n2. Crie sua conta (e-mail e senha)\n3. Digite a senha da casa, que vou te passar à parte');
  if (navigator.share) navigator.share({ text: txt }).catch(function () {}); else copiar(txt);
}
function novoCodigo() {
  if (!confirm(T('Gerar um novo código? O atual deixa de funcionar para novos convites. Quem já está na casa não é afetado.'))) return;
  db.ref('casas/' + S.casa + '/convite').set(rid(24)).then(function () { mostrarToast('✅', T('Novo código gerado')); }, function () { mostrarToast('⚠️', T('Erro')); });
}
function removerMembro(uid) {
  var p = S.perfis[uid] || {};
  if (!confirm(T('Remover ') + (p.nome || T('este membro')) + T(' da casa?\n\nDepois, troque a senha da casa: a pessoa conhece a senha atual e poderia voltar a ler os dados com ela.'))) return;
  Promise.all([db.ref('casas/' + S.casa + '/membros/' + uid).remove(), db.ref('casas/' + S.casa + '/dados/perfis/' + uid).remove()])
    .then(function () { mostrarToast('✅', T('Membro removido. Agora troque a senha da casa.')); abrirTrocarSenha(); }, function () { mostrarToast('⚠️', T('Erro ao remover')); });
}

// Backup
function baixar(nome, tipo, conteudo) {
  var blob = new Blob([conteudo], { type: tipo });
  try {
    var arq = new File([blob], nome, { type: tipo });
    if (navigator.canShare && navigator.canShare({ files: [arq] }) && /iPhone|iPad|Android/i.test(navigator.userAgent)) { navigator.share({ files: [arq], title: nome }).catch(function () {}); return; }
  } catch (e) {}
  var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome;
  document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
function exportarJSON() {
  baixar('minhacasa-backup-' + hoje() + '.json', 'application/json', JSON.stringify({ app: 'HomeVault', formato: 2, exportado: new Date().toISOString(), config: S.cfg, lancamentos: S.raw }, null, 1));
}
function exportarCSV() {
  var q = function (s) { return '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"'; };
  var linhas = [T('Data;Categoria;Subcategoria;Descrição;Parcela;Valor')];
  lancamentos().sort(function (a, b) { return a.data < b.data ? -1 : 1; }).forEach(function (l) {
    linhas.push([l.data, q(NOME(l.cat)), q(nomeSub(l.cat, l.sub)), q(l.desc), l.parcela ? l.parcela.n + '/' + l.parcela.total : '', l.valor.toFixed(2).replace('.', ',')].join(';'));
  });
  baixar('minhacasa-' + hoje() + '.csv', 'text/csv;charset=utf-8', '﻿' + linhas.join('\r\n'));
}
function importarJSON(arquivo) {
  var r = new FileReader();
  r.onload = function () {
    var d; try { d = JSON.parse(r.result); } catch (e) { mostrarToast('⚠️', T('Arquivo inválido')); return; }
    if (!d || d.app !== 'HomeVault' || !d.lancamentos) { mostrarToast('⚠️', T('Não é um backup do MinhaCasa')); return; }
    var regs = d.lancamentos;
    if (Array.isArray(regs)) { // formato 1
      var obj = {}; regs.forEach(function (l) { if (l && l.id && l.v) obj[l.id] = { v: l.v, dt: l.dt, c: l.c, s: l.s, d: l.d, por: l.por, ts: l.ts, t: l.t, o: l.o, lj: l.lj, cl: l.cl, clv: l.clv }; }); regs = obj;
    }
    var ids = Object.keys(regs);
    if (!confirm(T('Restaurar ') + ids.length + T(' lançamento(s) deste backup?\n\nLançamentos com o mesmo identificador serão substituídos; os demais serão mantidos. Categorias que não existem serão adicionadas.'))) return;
    var cfgB = d.config || { cats: d.categorias || [] }, existentes = {};
    S.cfg.cats.forEach(function (c) { existentes[c.id] = true; });
    (normalizarCfg(JSON.parse(JSON.stringify(cfgB))).cfg.cats || []).forEach(function (c) { if (c && c.id && !existentes[c.id]) S.cfg.cats.push(c); });
    var ps = [salvarCfg()];
    ids.forEach(function (id) { var x = limparReg(id, regs[id]); if (x) ps.push(gravarLanc(id, x)); });
    Promise.all(ps).then(function () { mostrarToast('✅', T('Backup restaurado')); }, function () { mostrarToast('⚠️', T('Parte do backup não foi salva')); });
  };
  r.readAsText(arquivo);
}

// ═════════════════════════ gravação ═════════════════════════
function salvarCfg() { dCont('salvar config');
  if (somenteLeitura()) { avisarSomenteLeitura(); return Promise.resolve(); }
  return cifrar(S.chave, S.cfg).then(function (c) { return db.ref('casas/' + S.casa + '/dados/config').set(c); })
    .catch(function () { mostrarToast('⚠️', T('Erro ao salvar configurações')); });
}
function gravarLanc(id, reg) {
  if (somenteLeitura()) { avisarSomenteLeitura(); return Promise.reject(new Error('somente-leitura')); }
  S.raw[id] = reg; renderLogo();
  return cifrar(S.chave, reg).then(function (c) { return db.ref('casas/' + S.casa + '/dados/lanc/' + id).set(c); });
}

// ═════════════════════════ entrada: conta, casa, chave ═════════════════════════
function iniciar() {
  var cfg = window.HOMEVAULT_FIREBASE;
  capturarConviteDoLink();
  capturarPagamentoDoLink();
  window.addEventListener('hashchange', function () { if (capturarPagamentoDoLink()) aplicarPagamento(); });
  ligarEventos();
  if (!cfg || !cfg.apiKey || /COLE_AQUI/.test(cfg.apiKey) || typeof firebase === 'undefined') {
    // 05/12/2026: quase sempre é a internet que falhou ao baixar o Firebase (gstatic) ou o config.js, e não configuração.
    // Tenta de novo sozinho duas vezes; depois mostra um aviso claro com botão para tentar de novo.
    var falta = !cfg || !cfg.apiKey ? 'config' : typeof firebase === 'undefined' ? 'firebase' : 'chave';
    var n = 0; try { n = +sessionStorage.getItem('mc_tent') || 0; } catch (x) {}
    mostrarEntrada('card-semconfig');
    var sub = document.querySelector('#card-semconfig .login-sub');
    if (falta !== 'chave' && n < 2) {
      try { sessionStorage.setItem('mc_tent', String(n + 1)); } catch (x) {}
      if (sub) sub.textContent = T('Carregando… tentando de novo');
      setTimeout(function () { location.reload(); }, 1500 + n * 1500);
      return;
    }
    if (sub && falta !== 'chave') {
      sub.innerHTML = esc(T('Não foi possível carregar o app. Confira a internet e tente de novo.')) + '<br><button type="button" id="btn-tentar" style="margin-top:14px;padding:12px 22px;border:0;border-radius:999px;background:#1f5c43;color:#fff;font:inherit;font-weight:800;cursor:pointer">' + esc(T('Tentar de novo')) + '</button>';
      var bt = document.getElementById('btn-tentar'); if (bt) bt.onclick = function () { try { sessionStorage.removeItem('mc_tent'); } catch (x) {} location.reload(); };
    }
    return;
  }
  try { sessionStorage.removeItem('mc_tent'); } catch (x) {}
  firebase.initializeApp(cfg);
  auth = firebase.auth(); db = firebase.database();
  try { auth.languageCode = I18N.locale; } catch (e) {} // e-mails do Firebase (redefinir senha) no idioma do app
  auth.onAuthStateChanged(function (u) {
    pararEscuta(); limparFormularios();
    S.user = u; S.casa = null; S.chave = null; S.cfg = null; S.raw = {}; S.perfis = {}; S.membros = {};
    if (!u) { mostrarEntrada('card-auth'); return; }
    var cr = u.metadata && Date.parse(u.metadata.creationTime); // quando a conta foi criada (para o painel do admin)
    var ct = { email: u.email || '', ultimo: firebase.database.ServerValue.TIMESTAMP, v: VERSAO }; if (cr && cr <= Date.now()) ct.criado = cr;
    db.ref('contas/' + u.uid).update(ct).catch(function () { delete ct.criado; db.ref('contas/' + u.uid).update(ct).catch(function () {}); });
    carregarCasa();
  });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
}
function limparFormularios() {
  qsa('#tela-login input').forEach(function (i) { if (i.type === 'checkbox') i.checked = i.id === 'ul-lembrar'; else i.value = ''; });
  qsa('.login-erro').forEach(function (e) { e.textContent = ''; });
  setAbaCasa(false); setModoCriar(false);
  $('nc-moeda').value = 'CAD';
  fecharSheet();
  $('topo-config').style.display = 'none'; $('cfg-toggle').classList.remove('aberto');
  S.per = { hist: 'periodo', rel: 'periodo', relcat: 'periodo', proj: 'periodo' }; S.rcCat = null; S.mesHist = mesAtual();
  qsa('[data-per]').forEach(function (g) { qsa('.rel-per-btn', g).forEach(function (b) { b.classList.toggle('ativo', b.dataset.tipo === 'periodo'); }); });
  ['hist', 'rel', 'relcat', 'proj'].forEach(function (q) { $(q + '-custom-datas').style.display = 'none'; });
  $('hist-nav-mes').style.display = 'none';
}
// 28/11/2026: uma falha passageira (token vencido, internet ruim) não desfaz mais a ligação da conta com a casa.
// Tenta de novo uma vez com o login renovado; se ainda negar, mostra o aviso sem apagar usuarios/{uid}/casa
// (criar uma casa ou aceitar um convite já sobrescreve esse campo, então apagar nunca foi necessário).
function carregarCasa(tentativa) {
  carregando();
  db.ref('usuarios/' + S.user.uid + '/casa').once('value').then(function (snap) {
    var casa = snap.val();
    if (!casa) { mostrarEntrada('card-casa'); return; }
    return db.ref('casas/' + casa).once('value').then(function (cs) {
      var m = cs.val();
      if (!m || !m.salt) throw { code: 'PERMISSION_DENIED' };
      S.casa = casa; S.meta = m;
      return IDB.get(S.user.uid + ':' + casa).then(function (k) {
        if (!k) { mostrarEntrada('card-unlock'); return; }
        return decifrar(k, m.verif).then(function () { abrirCasa(k); }, function () { mostrarEntrada('card-unlock'); });
      });
    });
  }).catch(function (e) {
    if (e && /PERMISSION_DENIED|permission/i.test(e.code || e.message || '')) {
      if (!tentativa && auth.currentUser) {
        auth.currentUser.getIdToken(true).then(function () { carregarCasa(1); }, function () { carregarCasa(1); });
        return;
      }
      mostrarEntrada('card-casa');
      $('nc-erro').textContent = T('Não foi possível abrir a sua casa agora. Feche e abra o app de novo. Se continuar, crie uma casa ou use um convite.');
    } else {
      carregando(T('Não foi possível conectar. Verifique a internet e abra o app de novo.'));
    }
  });
}
function abrirCasa(chave) {
  S.chave = chave; S.cfg = null;
  // o dono grava a prova uma vez (casas criadas antes da 2.10 não têm)
  if (souDono() && S.meta && !S.meta.prova) {
    var casaP = S.casa;
    provaDaChave(chave).then(function (pv) {
      return db.ref('casas/' + casaP + '/prova').set(pv).then(function () { return db.ref('casas/' + casaP + '/convVer').set(2); })
        .then(function () { if (S.meta) { S.meta.prova = pv; S.meta.convVer = 2; } });
    }).catch(function (e) { console.warn('prova:', e && (e.code || e.message)); });
  }
  carregando(T('Abrindo a casa…'));
  diag('abrir casa ' + String(S.casa || '').slice(0, 6) + '… v' + VERSAO);
  escutar();
  // vigia (23/11/2026): se em 15 s a casa não abriu, mostra o que aconteceu em vez de ficar parado
  clearTimeout(S.vigia);
  S.vigia = setTimeout(function () {
    if (S.cfg || $('app-loading').style.display === 'none') return;
    diag('15 s sem abrir');
    var l = $('app-loading'), d = $('ld-diag');
    if (!d) { d = document.createElement('div'); d.id = 'ld-diag'; d.style.cssText = 'margin-top:14px;max-width:520px;padding:10px 12px;border-radius:10px;background:#fffbeb;border:1px solid #fde68a;color:#78350f;font:12px/1.45 ui-monospace,Menlo,Consolas,monospace;white-space:pre-wrap;text-align:left'; l.appendChild(d); }
    var verDiag = /[?&#]diag\b/.test(location.search + location.hash);
    d.style.fontFamily = verDiag ? d.style.fontFamily : 'inherit'; d.style.textAlign = verDiag ? 'left' : 'center';
    d.textContent = verDiag ? T('A casa está demorando para abrir. Mande um print desta caixa para o suporte.') + '\n\n' + S.diagLog.join('\n') : T('A casa está demorando para abrir. Confira a internet e toque em Tentar de novo.');
    var b = document.createElement('button'); b.textContent = T('Tentar de novo'); b.style.cssText = 'display:block;margin-top:10px;padding:10px 16px;border-radius:10px;border:0;background:#1f6b4a;color:#fff;font-weight:700';
    b.onclick = function () { location.reload(); }; d.appendChild(b);
  }, 15000);
}
// diag (23/11/2026): cada passo fica guardado neste aparelho. Se a página travar ou recarregar sozinha,
// na próxima abertura o app mostra os passos da vez anterior, para descobrir onde parou.
// conta chamadas repetidas: registra as 3 primeiras e depois a cada 50 (mostra se algo entrou em ciclo)
var _dc = {};
function dCont(k) { var n = _dc[k] = (_dc[k] || 0) + 1; if (n <= 3 || n % 50 === 0) diag(k + ' #' + n); }
function diag(m) {
  if (!S.diagLog) S.diagLog = []; var t = new Date();
  S.diagLog.push(('0' + t.getHours()).slice(-2) + ':' + ('0' + t.getMinutes()).slice(-2) + ':' + ('0' + t.getSeconds()).slice(-2) + ' ' + m);
  if (S.diagLog.length > 60) S.diagLog.shift();
  try { localStorage.setItem('mc_diag', S.diagLog.join('\n')); } catch (e) {}
}
(function () {
  var ant = null, ok = null; try { ant = localStorage.getItem('mc_diag'); ok = localStorage.getItem('mc_diag_ok'); } catch (e) {}
  try { localStorage.setItem('mc_diag_ok', '0'); localStorage.removeItem('mc_diag'); } catch (e) {}
  if (!ant || ok !== '0' || !/[?&#]diag\b/.test(location.search + location.hash)) return; // só para suporte: abrir com ?diag
  var mostrarAnt = function () {
    var l = $('app-loading'); if (!l || $('ld-ant')) return;
    var d = document.createElement('div'); d.id = 'ld-ant';
    d.style.cssText = 'margin-top:14px;max-width:520px;max-height:40vh;overflow:auto;padding:10px 12px;border-radius:10px;background:#edf7f1;border:1px solid #c2e3d0;color:#164a34;font:12px/1.45 ui-monospace,Menlo,Consolas,monospace;white-space:pre-wrap;text-align:left';
    d.textContent = T('Da última vez o app não terminou de abrir. Mande um print desta caixa para o suporte.') + '\n\n' + ant;
    l.appendChild(d);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mostrarAnt); else mostrarAnt();
})();
function pararEscuta() { S.refs.forEach(function (r) { r.off(); }); S.refs = []; }
function escutar() {
  pararEscuta();
  var base = 'casas/' + S.casa;
  var rCfg = db.ref(base + '/dados/config'), rLanc = db.ref(base + '/dados/lanc'), rPerf = db.ref(base + '/dados/perfis');
  var rMem = db.ref(base + '/membros'), rConv = db.ref(base + '/convite'), rCon = db.ref('.info/connected');
  var rAss = db.ref('assinaturas/' + S.casa), rAviso = db.ref('aviso');
  S.refs = [rCfg, rLanc, rPerf, rMem, rConv, rCon, rAss, rAviso];
  // painel do administrador (23/11/2026): assinatura desta casa e aviso para todos. Sem permissão (regras antigas) = ignora.
  if (S.user) db.ref('contas/' + S.user.uid + '/casa').set(S.casa).catch(function () {});
  rAss.on('value', function (s) { S.assin = s.val(); atualizarFaixa(); }, function (e) { diag('assinatura: ' + ((e && e.code) || e)); S.assin = null; atualizarFaixa(); });
  rAviso.on('value', function (s) { S.aviso = s.val(); atualizarFaixa(); }, function () { S.aviso = null; });
  var negado = function (e) { diag('negado: ' + ((e && (e.code || e.message)) || e)); carregarCasa(); };
  var primeiro = true;
  rCfg.on('value', function (s) {
    var v = s.val(); diag('config recebida (' + (v ? 'com dados' : 'vazia') + ')');
    var p = v ? decifrar(S.chave, v) : Promise.resolve(null);
    p.catch(function (e) { diag('config não decifrou: ' + ((e && e.name) || e)); senhaDaCasaMudou(); return 'mudou'; }).then(function (c) {
      if (c === 'mudou') return;
      diag('config decifrada (' + ((c && c.cats) || []).length + ' categorias)');
      var n = normalizarCfg(c || { cats: catsPadrao(), nome: T('Minha casa'), moeda: 'CAD' });
      S.cfg = n.cfg; diag('config conferida' + (n.mudou ? ' (alterada)' : ''));
      if (n.mudou || !c) salvarCfg();
      if (primeiro) { primeiro = false; diag('abrindo tela inicial'); irPara('inicio'); diag('tela inicial aberta'); setTimeout(function () { diag('20 s funcionando'); try { localStorage.setItem('mc_diag_ok', '1'); } catch (e) {} }, 20000); setTimeout(aplicarPagamento, 1200); setTimeout(function () { mostrarNovidades(false); }, 2500); } // espera os lançamentos para sugerir a categoria
      else renderLogo();
    }).catch(function (e) { diag('erro ao abrir: ' + ((e && e.message) || e)); throw e; });
  }, negado);
  var nLanc = 0;
  function addLanc(s) { var id = s.key; if (++nLanc % 200 === 1) diag('lançamentos recebidos: ' + nLanc); decifrar(S.chave, s.val()).then(function (l) { var r = limparReg(id, l); if (r) S.raw[id] = r; else delete S.raw[id]; renderLogo(); }, function () {}); }
  rLanc.on('child_added', addLanc, negado);
  rLanc.on('child_changed', addLanc);
  rLanc.on('child_removed', function (s) { delete S.raw[s.key]; renderLogo(); });
  rPerf.on('value', function (s) {
    var v = s.val() || {}, out = {}; dCont('perfis recebidos');
    Promise.all(Object.keys(v).map(function (uid) { return decifrar(S.chave, v[uid]).then(function (p) { out[uid] = p; }, function () {}); }))
      .then(function () { S.perfis = out; idiomaDoPerfil(); renderLogo(); });
  });
  rMem.on('value', function (s) { dCont('membros'); S.membros = s.val() || {}; renderLogo(); });
  rConv.on('value', function (s) { if (S.meta) S.meta.convite = s.val(); renderLogo(); });
  rCon.on('value', function (s) {
    var on = !!s.val(); diag(on ? 'conectado ao servidor' : 'sem conexão com o servidor');
    $('sync-dot').style.background = on ? '#43a047' : '#f59e0b';
    $('sync-txt').textContent = on ? T('sincronizado ✓') : T('offline');
  });
}

var modoCriar = false;
function msgAuth(e) {
  var c = (e && e.code) || '';
  if (/invalid-credential|wrong-password|user-not-found|invalid-login/.test(c)) return T('E-mail ou senha incorretos.');
  if (/email-already-in-use/.test(c)) return T('Já existe uma conta com este e-mail. Use "Entrar".');
  if (/weak-password/.test(c)) return T('Senha fraca. Use pelo menos 8 caracteres.');
  if (/invalid-email/.test(c)) return T('E-mail inválido.');
  if (/too-many-requests/.test(c)) return T('Muitas tentativas. Aguarde alguns minutos.');
  if (/network/.test(c)) return T('Sem conexão com a internet.');
  return T('Não foi possível concluir (') + (c || 'erro') + ').';
}
function setModoCriar(v) {
  modoCriar = v;
  $('tab-entrar').classList.toggle('on', !v); $('tab-criar').classList.toggle('on', v);
  $('campo-nome').style.display = v ? '' : 'none';
  $('au-btn').textContent = v ? T('Criar conta') : T('Entrar');
  $('au-esqueci').style.display = v ? 'none' : '';
  $('au-erro').textContent = '';
}
function setAbaCasa(convite) {
  $('tab-nova').classList.toggle('on', !convite); $('tab-convite').classList.toggle('on', convite);
  $('box-nova').style.display = convite ? 'none' : ''; $('box-convite').style.display = convite ? '' : 'none';
}
function enviarAuth() {
  var email = $('au-email').value.trim(), senha = $('au-senha').value, nome = $('au-nome').value.trim(), er = $('au-erro');
  er.textContent = '';
  if (!email || !senha) { er.textContent = T('Preencha e-mail e senha.'); return; }
  if (modoCriar && !nome) { er.textContent = T('Informe seu nome.'); return; }
  if (modoCriar && senha.length < 8) { er.textContent = T('A senha precisa ter pelo menos 8 caracteres.'); return; }
  var btn = $('au-btn'); btn.disabled = true;
  var p = modoCriar ? auth.createUserWithEmailAndPassword(email, senha).then(function (r) { return r.user.updateProfile({ displayName: nome }); })
    : auth.signInWithEmailAndPassword(email, senha);
  p.catch(function (e) { er.textContent = msgAuth(e); }).then(function () { btn.disabled = false; });
}
function esqueci() {
  var email = $('au-email').value.trim();
  if (!email) { $('au-erro').textContent = T('Digite seu e-mail acima e toque de novo em "Esqueci minha senha".'); return; }
  auth.sendPasswordResetEmail(email).then(function () { $('au-erro').innerHTML = T('<span style="color:#16a34a">Enviamos um e-mail para redefinir a senha.</span>'); },
    function (e) { $('au-erro').textContent = msgAuth(e); });
}
function nomeUsuario() { return (S.user && (S.user.displayName || (S.user.email || '').split('@')[0])) || T('Eu'); }
function criarCasa() {
  var nome = $('nc-nome').value.trim(), md = $('nc-moeda').value, s1 = $('nc-senha').value, s2 = $('nc-senha2').value, er = $('nc-erro');
  er.textContent = '';
  // Fase de testes (14/11/2026): só cria casa quem tem o código de acesso. A conferência é feita nas regras do Firebase (admin/codigoAcesso).
  var acesso = $('nc-acesso').value.trim().toUpperCase().replace(/\s+/g, '');
  if (!acesso) { er.textContent = T('Digite o código de acesso. O Minha Casa está em fase de testes.'); return; }
  if (!/^[A-Z0-9-]{6,40}$/.test(acesso)) { er.textContent = T('Código de acesso inválido. Confira o código que você recebeu.'); return; }
  if (!nome) { er.textContent = T('Dê um nome para a casa.'); return; }
  if (s1.length < 8) { er.textContent = T('A senha da casa precisa ter pelo menos 8 caracteres.'); return; }
  if (s1 !== s2) { er.textContent = T('As senhas da casa não conferem.'); return; }
  if (!$('nc-ciente').checked) { er.textContent = T('Confirme que anotou a senha da casa.'); return; }
  var btn = $('nc-btn'); btn.disabled = true; btn.textContent = T('Criando…');
  var casa = rid(20), convite = rid(24), salt = b64(crypto.getRandomValues(new Uint8Array(16))), chave;
  derivarChave(s1, salt).then(function (k) { chave = k; return cifrar(k, VERIF_TEXTO); }).then(function (verif) {
    var m = {}; m[S.user.uid] = convite;
    var nova = { dono: S.user.uid, convite: convite, salt: salt, verif: verif, membros: m, acesso: acesso, criada: firebase.database.ServerValue.TIMESTAMP };
    var negado = function (e) { return e && /permission/i.test(e.code || e.message || ''); };
    // 1º convite com nome (grava junto quem usou; tudo ou nada) · 2º código geral
    var upd = {}; upd['casas/' + casa] = nova;
    upd['convites/' + acesso + '/usadoPor'] = S.user.uid; upd['convites/' + acesso + '/usadoEm'] = firebase.database.ServerValue.TIMESTAMP; upd['convites/' + acesso + '/email'] = S.user.email || '';
    return db.ref().update(upd).catch(function (e) {
      if (!negado(e)) throw e;
      return db.ref('casas/' + casa).set(nova);
    }).catch(function (e) { if (negado(e)) throw { codigoAcesso: true }; throw e; });
  }).then(function () {
    return cifrar(chave, { v: 2, nome: nome, moeda: md, cats: catsPadrao(), limite: 0, alertaPct: 80, periodo: periodoMesAtual(), orcParc: 0 });
  }).then(function (c) { return db.ref('casas/' + casa + '/dados/config').set(c); })
    .then(function () { return entrouNaCasa(casa, chave, true); })
    .catch(function (e) { er.textContent = e && e.codigoAcesso ? T('Código de acesso inválido. Confira o código que você recebeu.') : T('Não foi possível criar a casa (') + ((e && e.code) || e) + ').'; })
    .then(function () { btn.disabled = false; btn.textContent = T('Criar casa'); });
}
function lerConvite(txt) {
  var m = String(txt || '').trim().toLowerCase().replace(/\s+/g, '').match(/^hv-([a-z0-9]{20})-([a-z0-9]{24})$/);
  return m ? { casa: m[1], convite: m[2] } : null;
}
function entrarConvite() {
  var cv = lerConvite($('cv-codigo').value), senha = $('cv-senha').value, er = $('cv-erro');
  er.textContent = '';
  if (!cv) { er.textContent = T('Convite inválido. Toque de novo no link que você recebeu, ou cole o código inteiro (começa com HV-).'); var cp = $('cv-codigo').parentNode; if (cp) cp.style.display = ''; try { localStorage.removeItem(CHAVE_CONV); } catch (e) {} return; }
  if (!senha) { er.textContent = T('Digite a senha da casa.'); return; }
  var btn = $('cv-btn'); btn.disabled = true; btn.textContent = T('Entrando…');
  var memRef = db.ref('casas/' + cv.casa + '/membros/' + S.user.uid), chave;
  // 1) lê o salt (público) e a versão do convite; 2) calcula a chave e a prova com a senha digitada;
  // 3) só entra se as regras aceitarem convite + prova (senha certa e convite válido)
  Promise.all([db.ref('casas/' + cv.casa + '/salt').once('value'), db.ref('casas/' + cv.casa + '/convVer').once('value')])
    .catch(function () { throw { msg: T('Convite inválido ou expirado. Peça um link novo.') }; })
    .then(function (r) {
      if (!r[0].exists()) throw { msg: T('Convite inválido ou expirado. Peça um link novo.') };
      if (r[1].val() !== 2) throw { msg: T('Este convite ainda não está ativo. Peça para quem criou a casa abrir o MinhaCasa uma vez e mandar o link de novo.') };
      return derivarChave(senha, r[0].val());
    })
    .then(function (k) { chave = k; return provaDaChave(k); })
    .then(function (pv) { return memRef.set(cv.convite + ':' + pv).catch(function () { throw { msg: T('Senha da casa incorreta, ou o convite expirou. Confira a senha ou peça um link novo.') }; }); })
    .then(function () { return db.ref('casas/' + cv.casa).once('value'); })
    .then(function (snap) {
      var m = snap.val();
      return decifrar(chave, m.verif).then(function () { S.meta = m; try { localStorage.removeItem(CHAVE_CONV); } catch (e) {} return entrouNaCasa(cv.casa, chave, false); },
        function () { return memRef.remove().then(function () { throw { msg: T('Senha da casa incorreta.') }; }); });
    }).catch(function (e) { er.textContent = (e && e.msg) || T('Não foi possível entrar (') + ((e && e.code) || e) + ').'; })
    .then(function () { btn.disabled = false; btn.textContent = T('Entrar na casa'); });
}
function entrouNaCasa(casa, chave, criou) {
  return db.ref('usuarios/' + S.user.uid + '/casa').set(casa)
    .then(function () { return IDB.set(S.user.uid + ':' + casa, chave); })
    .then(function () { return cifrar(chave, { nome: nomeUsuario(), email: S.user.email || '', idioma: I18N.lang }); })
    .then(function (p) { return db.ref('casas/' + casa + '/dados/perfis/' + S.user.uid).set(p); })
    .then(function () { return db.ref('casas/' + casa).once('value'); })
    .then(function (snap) {
      S.casa = casa; S.meta = snap.val();
      abrirCasa(chave);
      mostrarToast(criou ? '🎉' : '👋', criou ? T('Casa criada!') : T('Bem-vindo(a) à casa!'));
      if (criou) S.pedirOrc = true;
    });
}
function desbloquear() {
  var senha = $('ul-senha').value, er = $('ul-erro');
  er.textContent = '';
  if (!senha) { er.textContent = T('Digite a senha da casa.'); return; }
  var btn = $('ul-btn'); btn.disabled = true; btn.textContent = T('Verificando…');
  derivarChave(senha, S.meta.salt).then(function (k) {
    return decifrar(k, S.meta.verif).then(function () {
      return ($('ul-lembrar').checked ? IDB.set(S.user.uid + ':' + S.casa, k) : Promise.resolve()).then(function () { $('ul-senha').value = ''; abrirCasa(k); });
    }, function () { er.textContent = T('Senha da casa incorreta.'); });
  }).catch(function () { er.textContent = T('Não foi possível desbloquear.'); })
    .then(function () { btn.disabled = false; btn.textContent = T('Desbloquear'); });
}
function bloquear() {
  if (!confirm(T('Bloquear? Será preciso digitar a senha da casa para abrir de novo neste aparelho.'))) return;
  IDB.del(S.user.uid + ':' + S.casa).then(function () { pararEscuta(); S.chave = null; S.raw = {}; S.cfg = null; mostrarEntrada('card-unlock'); });
}
function sair() {
  var p = (S.user && S.casa) ? IDB.del(S.user.uid + ':' + S.casa) : Promise.resolve();
  p.then(function () { pararEscuta(); S.chave = null; return auth.signOut(); });
}

// ═════════════════════════ eventos ═════════════════════════
function ligarEventos() {
  ligarBotaoRelatorioCompleto();
  $('tab-entrar').onclick = function () { setModoCriar(false); };
  $('tab-criar').onclick = function () { setModoCriar(true); };
  $('au-btn').onclick = enviarAuth;
  $('au-senha').onkeydown = function (e) { if (e.key === 'Enter') enviarAuth(); };
  $('au-esqueci').onclick = esqueci;
  $('tab-nova').onclick = function () { setAbaCasa(false); };
  $('tab-convite').onclick = function () { setAbaCasa(true); };
  $('nc-btn').onclick = criarCasa;
  $('cv-btn').onclick = entrarConvite;
  $('ul-btn').onclick = desbloquear;
  $('ul-senha').onkeydown = function (e) { if (e.key === 'Enter') desbloquear(); };

  // Histórico: tocar no fundo vazio (fora dos cartões, lançamentos e botões) volta para a tela dos cartões (24/11/2026)
  // Registrar: tocar fora das subcategorias (no branco, no valor, na data…) minimiza a lista (24/11/2026)
  document.addEventListener('click', function (e) {
    if (S.tela !== 'add' || !S.add || !S.add.subAberta) return;
    var t = e.target;
    if (t.closest && (t.closest('#sub-chips') || t.closest('#sub-resumo') || t.closest('[data-addcat]'))) return;
    S.add.subAberta = false; renderAdd();
  });
  document.addEventListener('click', function (e) {
    if (S.tela !== 'historico' || !usaCartoes() || S.histVista !== 'lista') return;
    var t = e.target;
    if (t === document.body || t === document.documentElement || t.id === 'tela-historico' || t.id === 'corpo-historico' || (t.classList && (t.classList.contains('conteudo') || t.classList.contains('cc-fila')))) {
      S.histVista = 'cartoes'; S.histCartao = null; renderizarHistorico();
    }
  });
  document.addEventListener('click', function (e) {
    var t = e.target, b;
    if ((b = t.closest('[data-acao="sair"]'))) { sair(); return; }
    if ((b = t.closest('.btn-voltar[data-ir="relatorio"]'))) { irPara(S.voltarRel || 'relatorio'); return; }
    if ((b = t.closest('[data-ir]'))) { if (b.dataset.ir === 'add') S.add.editId = null; if (b.dataset.ir === 'historico') { S.histVista = 'cartoes'; S.histCartao = null; } irPara(b.dataset.ir); return; }
    if ((b = t.closest('[data-editar]'))) { if (somenteLeitura()) { avisarSomenteLeitura(); return; } S.voltarPara = S.tela === 'add' ? 'inicio' : S.tela; editarLancamento(b.dataset.editar); return; }
    if ((b = t.closest('[data-excluir]'))) { excluir(b.dataset.excluir); return; }
    if ((b = t.closest('.card-cat[data-cat]'))) { irParaCategoria(b.dataset.cat); return; }
    if ((b = t.closest('[data-addtipo]'))) { if (S.add.tipo !== b.dataset.addtipo) { S.add.tipo = b.dataset.addtipo; if (S.add.tipo === 'compra') { S.add.orig = null; S.add.lj = false; } else S.add.cl = null; pintarTipoAdd(); } return; }
    if ((b = t.closest('[data-addlj]'))) { S.add.lj = b.dataset.addlj === '1'; pintarTipoAdd(); return; }
    if ((b = t.closest('[data-descsug]'))) { var ns = _descSug[+b.dataset.descsug]; if (ns) { $('inp-desc').value = ns; atualizarSugDesc(); } return; }
    if (t.closest('[data-origtrocar]')) { S.add.orig = null; $('inp-valor').value = ''; $('inp-desc').value = ''; renderOrig(); atualizarAvisoValor(); return; }
    if ((b = t.closest('[data-origem]'))) { if (S.add.orig !== b.dataset.origem) escolherOrig(b.dataset.origem); return; }
    if ((b = t.closest('[data-addcat]'))) {
      var trocou = S.add.cat !== b.dataset.addcat; if (trocou) S.add.sub = null; S.add.cat = b.dataset.addcat;
      S.add.subAberta = trocou || !S.add.subAberta; renderAdd(); // tocar de novo na mesma categoria minimiza
      if (S.add.subAberta && $('grupo-sub').style.display !== 'none') setTimeout(function () { $('grupo-sub').scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 60); // abre as subcategorias
      return;
    }
    if ((b = t.closest('[data-addsub]'))) { S.add.sub = S.add.sub === b.dataset.addsub ? null : b.dataset.addsub; if (S.add.sub) S.add.subAberta = false; renderAdd(); return; }
    if ((b = t.closest('#sub-resumo'))) { S.add.subAberta = true; renderAdd(); return; }
    if ((b = t.closest('[data-per] .rel-per-btn'))) { setPer(b.parentNode.dataset.per, b.dataset.tipo); return; }
    if ((b = t.closest('[data-rc]'))) { S.rcCat = b.dataset.rc; renderizarRelcat(); return; }
    if ((b = t.closest('[data-cancelar-plano]'))) { cancelarPlano(b.dataset.cancelarPlano); return; }
    if ((b = t.closest('[data-editcat]'))) { abrirCat(b.dataset.editcat); return; }
    if ((b = t.closest('[data-subircat]'))) { subirCat(b.dataset.subircat); return; }
    if ((b = t.closest('[data-remover]'))) { removerMembro(b.dataset.remover); return; }
    if ((b = t.closest('[data-fechar]'))) { fecharSheet(); return; }
    // dentro da folha de categoria
    if (_ed) {
      if ((b = t.closest('[data-emo]'))) { lerCatInputs(); _ed.emoji = b.dataset.emo; desenharCat(); return; }
      if ((b = t.closest('[data-cor]'))) { lerCatInputs(); _ed.cor = b.dataset.cor; desenharCat(); return; }
      if ((b = t.closest('[data-subdel]'))) { lerCatInputs(); _ed.subs.splice(+b.dataset.subdel, 1); desenharCat(); return; }
      if (t.id === 'ed-addsub') { lerCatInputs(); var n = $('ed-novasub').value.trim(); if (n) { _ed.subs.push({ id: rid(8), nome: n }); desenharCat(); $('ed-novasub').focus(); } return; }
      if (t.id === 'ed-salvar') { salvarCat(); return; }
      if (t.id === 'ed-excluir') { excluirCat(); return; }
    }
  });
  $('sheet').onclick = function (e) { if (e.target.id === 'sheet') fecharSheet(); };
  $('sheet').onkeydown = function (e) { if (e.key === 'Enter' && e.target.id === 'ed-novasub') { e.preventDefault(); $('ed-addsub').click(); } };

  // Início / config
  $('btn-config-top').onclick = toggleConfig;
  $('cfg-toggle').onclick = toggleConfig;
  $('topo-config').addEventListener('focusin', function () { $('topo-config').classList.add('editando'); });
  $('topo-config').addEventListener('focusout', function () { $('topo-config').classList.remove('editando'); });
  $('topo-config').addEventListener('change', function (e) { if (e.target.tagName === 'INPUT') salvarConfigTopo(e.target); });
  $('topo-config').addEventListener('input', function (e) { if (e.target.id === 'inp-limite' || (e.target.dataset && e.target.dataset.orc)) atualizarSaldoOrc(); });
  $('cfg-cats').onclick = function () { irPara('ajustes'); };
  $('cfg-ajustes').onclick = function () { irPara('ajustes'); };
  $('cfg-backup').onclick = exportarJSON;
  $('cfg-restaurar').onclick = function () { $('inp-restaurar').click(); };
  $('inp-restaurar').onchange = function () { if (this.files[0]) importarJSON(this.files[0]); this.value = ''; };

  // Registrar
  $('sel-sub').onchange = function () { S.add.sub = this.value || null; };
  $('btn-hoje').onclick = function () { $('inp-data').value = hoje(); };
  // Valor com as duas casas decimais já prontas (24/11/2026): os números entram pela direita, como no caixa eletrônico.
  // 7 → 0.07, 75 → 0.75, 7500 → 75.00. Não tem como digitar 75 e sair 7500.
  $('inp-valor').oninput = function () {
    var d = this.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 9);
    this.value = d ? numTxt((parseInt(d, 10) / 100).toFixed(2)) : '';
    try { this.setSelectionRange(this.value.length, this.value.length); } catch (e) {}
    atualizarPreviewParcela(); atualizarAvisoValor();
  };
  $('orig-busca').oninput = renderOrig;
  $('inp-desc').addEventListener('input', atualizarSugDesc);
  $('inp-data').addEventListener('change', renderOrig);
  $('sel-credito').onchange = function () { S.add.cl = this.value || null; atualizarAvisoValor(); };
  if (!COM_PARCELADOS) {
    $('card-parc').style.display = 'none';
    var n5 = $('inp-desc') && $('inp-desc').parentNode.querySelector('.add-step-n'); if (n5) n5.textContent = '4';
  }
  $('btn-parcela-toggle').onclick = function () { S.add.nParc = S.add.nParc > 1 ? 1 : 2; S.add.parcIni = 1; atualizarParcUI(); };
  $('sel-parcelas').onchange = function () { S.add.nParc = +this.value; if (S.add.parcIni > S.add.nParc) S.add.parcIni = 1; atualizarParcUI(); };
  $('sel-parcela-ini').onchange = function () { S.add.parcIni = +this.value; atualizarPreviewParcela(); };
  $('btn-salvar-pro').onclick = salvarLancamento;
  $('btn-excluir-edit').onclick = function () { excluir(S.add.editId); };

  // Histórico
  $('hist-mes-ant').onclick = function () { S.mesHist = addMeses(S.mesHist + '-01', -1).slice(0, 7); renderizarHistorico(); };
  $('hist-mes-prox').onclick = function () { S.mesHist = addMeses(S.mesHist + '-01', 1).slice(0, 7); renderizarHistorico(); };
  ['hist', 'rel', 'relcat', 'proj'].forEach(function (q) { [q + '-ini', q + '-fim'].forEach(function (id) { $(id).onchange = renderTela; }); });
  $('hist-wa').onclick = compartilharHistorico;
  $('sem-ant').onclick = function () { S.semCic = (S.semCic || 0) - 1; S.semAberta = false; renderizarSemana(); };
  $('sem-prox').onclick = function () { S.semCic = Math.min(0, (S.semCic || 0) + 1); S.semAberta = false; renderizarSemana(); };
  $('hist-pdf').onclick = exportarPDFHistorico;

  // Ajustes
  $('aj-salvar').onclick = salvarCasaAj;
  $('aj-novacat').onclick = function () { abrirCat(null); };
  $('aj-copiar').onclick = function () { copiar(linkConvite()); };
  $('aj-compart').onclick = compartilharConvite;
  $('aj-novocod').onclick = novoCodigo;
  if (!$('aj-trocarsenha') && $('aj-membros')) {
    var bts = document.createElement('button'); bts.id = 'aj-trocarsenha'; bts.className = 'aj-btn aj-full'; bts.type = 'button';
    bts.style.display = 'none'; bts.innerHTML = ICO('key') + T('Trocar senha da casa');
    $('aj-membros').parentNode.insertBefore(bts, $('aj-membros').nextSibling);
    bts.onclick = abrirTrocarSenha;
  }
  $('aj-exp-json').onclick = exportarJSON;
  $('aj-exp-csv').onclick = exportarCSV;
  $('aj-imp').onclick = function () { $('inp-restaurar').click(); };
  $('aj-bloquear').onclick = bloquear;
}

if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__HV = { gravarLanc: gravarLanc, analisarSemana: analisarSemana, S: S, lerValor: lerValor, formatar: formatar, lancamentos: lancamentos, totaisPeriodo: totaisPeriodo, abrirCasa: abrirCasa, irPara: irPara, abrirRelatorioCompleto: abrirRelatorioCompleto, mostrarNovidades: mostrarNovidades, aplicarPagamento: aplicarPagamento };
iniciar();
})();
