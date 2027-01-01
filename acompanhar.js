// Acompanhamento do pedido pela cliente. Tudo entra na tela como texto, nunca como HTML.
const API = location.hostname === 'localhost' ? 'http://localhost:8791' : 'https://loja.atelierosimonteiro.workers.dev';
const $ = i => document.getElementById(i), m = location.hash.match(/^#(RM-\d{6}-[0-9A-F]{6})$/);
if (m) $('p').value = m[1];
const data = t => new Date(t).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
function el(tag, txt, cls) { const e = document.createElement(tag); if (txt) e.textContent = txt; if (cls) e.className = cls; return e; }

function mostrar(d) {
  if (d.situacao === 'cancelado') {
    $('r').replaceChildren(el('h2', d.peca), el('div', d.pedido, 'mu'), el('p', `Pedido cancelado em ${data(d.canceladoEm)}.`), el('p', 'Dúvida sobre o cancelamento ou a devolução do valor? Fale com a Rosi no WhatsApp, pelo link abaixo.'));
    $('r').hidden = false; return;
  }
  const pago = d.situacao !== 'aguardando', enviado = d.situacao === 'enviado', ul = el('ul', '', 'pa');
  const passo = (txt, feito, nota) => { const li = el('li', txt, feito ? 'f' : ''); if (nota) li.append(el('span', nota)); ul.append(li); };
  passo(pago ? 'Pagamento confirmado' : 'Aguardando o pagamento', pago, pago ? data(d.pagoEm) : 'Se você já pagou, a confirmação pode levar alguns minutos.');
  passo(d.encomenda ? 'Em produção no ateliê' : 'Preparando para o envio', pago);
  passo('Enviado', enviado, enviado ? `${data(d.enviadoEm)}, por ${d.envio}` : '');
  $('r').replaceChildren(el('h2', d.peca), el('div', d.pedido, 'mu'), ul);
  if (enviado && d.rastreio) {
    const p = el('p', 'Código de rastreio: ' + d.rastreio), a = el('a', 'Rastrear nos Correios', 'bt cl');
    a.href = 'https://rastreamento.correios.com.br/app/index.php?objetos=' + encodeURIComponent(d.rastreio); a.target = '_blank'; a.rel = 'noopener noreferrer';
    $('r').append(p, a);
  } else if (enviado) $('r').append(el('p', 'O código de rastreio ainda não foi informado. Peça à Rosi no WhatsApp.'));
  if (pago) $('r').append(d.pediuEm ? pediu(d) : pedirCancelamento(d, enviado));
  $('r').hidden = false;
}

let telefone = ''; // o da última consulta, para o pedido de cancelamento valer para o que está na tela
// devolve a mensagem de erro, ou vazio se deu certo
async function enviar(rota, corpo) {
  try {
    const r = await fetch(API + rota, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
    const j = await r.json(); if (!r.ok) return j.erro || 'Algo falhou. Tente de novo.';
    mostrar(j); return '';
  } catch { return 'Sem conexão agora. Tente de novo.'; }
}

function pediu(d) {
  const q = el('div', '', 'pc'); q.tabIndex = -1;
  q.append(el('strong', `Cancelamento pedido em ${data(d.pediuEm)}`), el('p', 'A Rosi recebeu o seu pedido e vai falar com você pelo WhatsApp, em dia útil. O cancelamento vale quando ela confirmar, e aparece aqui.'));
  return q;
}

function pedirCancelamento(d, enviado) {
  const c = el('div', '', 'ac'), abre = el('button', 'Pedir cancelamento', 'cl'), q = el('div', '', 'pc'), l = el('label', 'Motivo (opcional)'), i = el('input'), er = el('p', '', 'er'), ac = el('div', '', 'ac');
  const sim = el('button', 'Enviar pedido de cancelamento'), nao = el('button', 'Voltar', 'cl');
  l.htmlFor = i.id = 'mo'; i.maxLength = 200; i.autocomplete = 'off'; er.setAttribute('role', 'alert'); q.hidden = true; abre.setAttribute('aria-expanded', 'false');
  q.append(el('strong', 'Quer cancelar este pedido?'), el('p', (enviado ? 'Seu pedido já foi enviado, então a Rosi vai combinar com você a devolução da peça e do valor.' : 'A Rosi recebe o seu pedido e fala com você pelo WhatsApp para confirmar e combinar a devolução do valor.')), l, i, er, ac);
  const mostra = s => { q.hidden = !s; abre.hidden = s; abre.setAttribute('aria-expanded', String(s)); (s ? i : abre).focus(); };
  abre.onclick = () => mostra(true); nao.onclick = () => mostra(false);
  sim.onclick = async () => {
    sim.disabled = true; er.textContent = '';
    er.textContent = await enviar('/pedir-cancelamento', { pedido: d.pedido, telefone, motivo: i.value });
    sim.disabled = false; $('r').querySelector('.pc[tabindex]')?.focus();
  };
  ac.append(sim, nao); c.append(abre, q); return c;
}

$('f').onsubmit = async ev => {
  ev.preventDefault(); $('e').textContent = ''; $('r').hidden = true; $('b').disabled = true; telefone = $('t').value;
  $('e').textContent = await enviar('/acompanhar', { pedido: $('p').value, telefone });
  $('b').disabled = false;
};
