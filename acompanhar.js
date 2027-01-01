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
  $('r').hidden = false;
}

$('f').onsubmit = async ev => {
  ev.preventDefault(); $('e').textContent = ''; $('r').hidden = true; $('b').disabled = true;
  try {
    const r = await fetch(API + '/acompanhar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pedido: $('p').value, telefone: $('t').value }) });
    const j = await r.json(); if (r.ok) mostrar(j); else $('e').textContent = j.erro || 'Algo falhou. Tente de novo.';
  } catch { $('e').textContent = 'Sem conexão agora. Tente de novo.'; }
  $('b').disabled = false;
};
