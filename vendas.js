// Área da Rosi: lista as vendas do site e marca o envio. Tudo entra na tela como texto, nunca como HTML.
const API = location.hostname === 'localhost' ? 'http://localhost:8791' : 'https://loja.atelierosimonteiro.workers.dev';
const $ = i => document.getElementById(i), CH = 'vendas-sessao';
let convite = (location.hash.match(/^#convite=([0-9a-f]{64})$/) || [])[1];
if (convite) history.replaceState(null, '', location.pathname);
const reais = c => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const data = t => new Date(t).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' });
const curto = p => p.split('-').slice(0, 3).join('-');

function el(tag, txt, cls) { const e = document.createElement(tag); if (txt) e.textContent = txt; if (cls) e.className = cls; return e; }
function campo(titulo, txt) { const p = el('p'); p.append(el('b', titulo), txt); return p; }

async function pedir(rota, corpo = {}) {
  let r;
  try {
    r = await fetch(API + rota, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(localStorage[CH] && { Authorization: 'Bearer ' + localStorage[CH] }) }, body: JSON.stringify(corpo) });
  } catch { throw new Error('Sem conexão agora. Tente de novo.'); }
  const j = await r.json().catch(() => ({}));
  if (r.ok) return j;
  const e = new Error(j.erro || 'Algo falhou. Tente de novo.'); e.status = r.status; throw e;
}

function telaLogin(msg = '') {
  $('area').hidden = true; $('login').hidden = false; $('le').textContent = msg; $('d2').hidden = !convite; $('s2').required = !!convite;
  $('s1').autocomplete = convite ? 'new-password' : 'current-password'; $('s1').minLength = convite ? 10 : 1;
  $('lt').textContent = convite ? 'Crie a sua senha' : 'Minhas vendas'; $('lb').textContent = convite ? 'Criar senha e entrar' : 'Entrar';
  $('lm').textContent = convite ? 'Pelo menos 10 caracteres. Só você fica sabendo: não mande a senha para ninguém, nem para a Nora.' : 'Área da Rosi. Entre com a sua senha.';
}

$('login').onsubmit = async ev => {
  ev.preventDefault(); $('le').textContent = '';
  if (convite && $('s1').value !== $('s2').value) { $('le').textContent = 'As duas senhas estão diferentes.'; return; }
  $('lb').disabled = true;
  try {
    localStorage.removeItem(CH);
    const j = await pedir(convite ? '/area/senha' : '/area/entrar', { senha: $('s1').value, convite });
    localStorage[CH] = j.sessao; convite = null; $('login').reset(); await abrir();
  } catch (e) { $('le').textContent = e.message; if (e.status === 401 && convite) { convite = null; telaLogin(e.message); } }
  $('lb').disabled = false;
};

function falha(e) { if (e.status === 401) { localStorage.removeItem(CH); telaLogin(e.message); } else $('ae').textContent = e.message; }

let vendas = [];
async function abrir() {
  $('login').hidden = true; $('area').hidden = false; $('ae').textContent = ''; $('at').disabled = true;
  try { vendas = (await pedir('/area/vendas')).vendas; desenhar(); } catch (e) { falha(e); }
  $('at').disabled = false;
}

function desenhar() {
  const falta = vendas.filter(v => !v.envio).length;
  $('re').textContent = !vendas.length ? 'Nenhuma venda registrada ainda.' : `${vendas.length} venda(s), ${falta} para enviar.`;
  $('lista').replaceChildren(...vendas.map(cartao));
}

function cartao(v) {
  const c = el('article', '', 'v'), d = v.detalhes, id = 'r-' + v.pedido;
  c.append(el('span', v.envio ? 'Enviado em ' + data(v.envio.em) : 'Para enviar', 'se' + (v.envio ? ' ok' : '')), el('h2', d ? d.peca : 'Venda pelo site'),
    el('div', `${curto(v.pedido)} · ${data(v.quando)}`, 'mu'));
  if (d) {
    const e = d.endereco;
    if (d.cor) c.append(campo('Cor e personalização', d.cor));
    c.append(campo('Valor', `${reais(d.preco)} + ${reais(d.frete)} de frete (${d.envio}) = ${reais(v.total)}`), campo('Cliente', `${d.nome}\n(${d.telefone.slice(0, 2)}) ${d.telefone.slice(2)}`),
      campo('Entrega', `${e.street}, ${e.number}${e.complement ? ', ' + e.complement : ''}\n${e.neighborhood}, ${e.city}/${e.state}\nCEP ${e.cep.slice(0, 5)}-${e.cep.slice(5)}`));
  } else c.append(campo('Valor', reais(v.total)), campo('Detalhes', 'Não ficaram registrados. Veja o pedido no app da InfinitePay.'));
  const erro = el('p', '', 'er'), ac = el('div', '', 'ac'); erro.setAttribute('role', 'alert');
  const mandar = (bt, corpo) => async () => {
    const o = corpo(); bt.disabled = true; erro.textContent = '';
    try { const n = await pedir('/area/envio', { pedido: v.pedido, ...o }); vendas = vendas.map(x => x.pedido === n.pedido ? n : x); desenhar(); } catch (e) { bt.disabled = false; if (e.status === 401) falha(e); else erro.textContent = e.message; }
  };
  const l = el('label', 'Código de rastreio'), i = el('input'); l.htmlFor = i.id = id; i.maxLength = 34; i.autocapitalize = 'characters'; i.autocomplete = 'off'; i.value = v.envio?.rastreio || '';
  const ok = el('button', v.envio ? 'Salvar rastreio' : 'Já enviei'); ok.onclick = mandar(ok, () => ({ enviado: true, rastreio: i.value })); ac.append(ok);
  if (d) {
    const z = el('a', v.envio ? 'Avisar a cliente' : 'Falar com a cliente', 'bt cl');
    const m = v.envio ? `Oi, ${d.nome.split(' ')[0]}! Seu pedido ${curto(v.pedido)} já foi enviado.` + (v.envio.rastreio ? ` Código de rastreio: ${v.envio.rastreio}.` : '') + ' Você acompanha tudo em https://rosimonteiro.art.br/acompanhar.html' : `Oi, ${d.nome.split(' ')[0]}! Aqui é a Rosi, do ateliê. Recebi o seu pedido ${curto(v.pedido)}.`;
    z.href = `https://wa.me/55${d.telefone}?text=${encodeURIComponent(m)}`; z.target = '_blank'; z.rel = 'noopener noreferrer'; ac.append(z);
  }
  if (v.envio) { const x = el('button', 'Desfazer envio', 'cl'); x.onclick = mandar(x, () => ({ enviado: false })); ac.append(x); }
  c.append(l, i, erro, ac); return c;
}

$('at').onclick = abrir;
$('sair').onclick = () => { localStorage.removeItem(CH); vendas = []; $('lista').replaceChildren(); telaLogin(); };
if (localStorage[CH] && !convite) abrir(); else telaLogin();
