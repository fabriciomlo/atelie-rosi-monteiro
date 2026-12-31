// Botão Comprar, frete e pagamento. Se o serviço estiver fora do ar, o site segue só com o WhatsApp.
(() => {
  const API = location.hostname === 'localhost' ? 'http://localhost:8791' : 'https://loja.atelierosimonteiro.workers.dev';
  const brl = c => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const pedir = async (rota, corpo) => {
    let r, j;
    try { r = await fetch(API + rota, corpo ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) } : {}); j = await r.json(); }
    catch { throw new Error('Sem conexão com a loja. Tente de novo.'); }
    if (!r.ok) throw new Error(j.erro || 'Algo falhou. Tente de novo.');
    return j;
  };
  const dlg = document.createElement('dialog');
  dlg.className = 'loja'; dlg.setAttribute('aria-labelledby', 'lj-n');
  dlg.innerHTML = `<button class="fx" type="button" aria-label="Fechar">×</button>
<div class="pc"><img alt=""><div><h3 id="lj-n"></h3><p class="pr"></p><p class="tp"></p></div></div>
<form class="f1"><label>CEP de entrega<input name="cep" inputmode="numeric" autocomplete="postal-code" maxlength="9" placeholder="00000-000" required></label><button class="btn sm">Calcular frete</button></form>
<p class="nt">Quer retirar pessoalmente? Combine antes com a Rosi pelo <a href="https://wa.me/5561999019111" target="_blank" rel="noopener">WhatsApp (61) 99901-9111</a>. A retirada é só com hora marcada.</p>
<form class="f2" hidden><fieldset class="op"><legend>Entrega</legend></fieldset>
<label class="cor">Cor e personalização<input name="cor" maxlength="60" placeholder="Ex.: caramelo, nome Ana"><small>A Rosi confirma os detalhes com você no WhatsApp antes de produzir.</small></label>
<label>Seu nome<input name="nome" autocomplete="name" maxlength="80" required></label>
<label>WhatsApp com DDD<input name="telefone" type="tel" autocomplete="tel-national" maxlength="20" required><small>Você recebe aqui a confirmação da compra, enviada pela Nora, assistente virtual do ateliê, de segunda a sexta, das 8h às 20h. Comprou à noite, no fim de semana ou em feriado? A mensagem chega no próximo dia útil, quando o ateliê abrir.</small></label>
<label>Rua<input name="rua" autocomplete="address-line1" maxlength="100" required></label>
<div class="d2"><label>Número<input name="numero" maxlength="12" required></label><label>Complemento<input name="complemento" maxlength="60"></label></div>
<label>Bairro<input name="bairro" maxlength="60" required></label>
<div class="d2 uf"><label>Cidade<input name="cidade" maxlength="60" required></label><label>UF<input name="uf" maxlength="2" required></label></div>
<p class="nt lc" hidden>Cidade e UF vêm do CEP. Se não forem as suas, corrija o CEP lá em cima.</p>
<p class="tt"></p><button class="btn">Ir para o pagamento</button>
<p class="nt">Pix ou cartão, pela InfinitePay. Você tem 7 dias após receber para desistir. <a href="trocas.html" target="_blank">Trocas</a> e <a href="privacidade.html" target="_blank">privacidade</a>.</p></form>
<p class="av" role="alert"></p>`;
  document.body.append(dlg);
  const $ = s => dlg.querySelector(s), f1 = $('.f1'), f2 = $('.f2'), av = $('.av');
  let id, cota;
  const total = () => { const o = cota.opcoes.find(x => x.id === +f2.servico.value); return o ? cota.preco + o.preco : 0; };
  const mostrarTotal = () => { $('.tt').textContent = 'Total: ' + brl(total()); };
  const ocupado = (b, txt) => { const t = b.textContent; b.disabled = true; b.textContent = txt; return () => { b.disabled = false; b.textContent = t; }; };

  function abrir(card, foto, p) {
    id = foto; cota = null; av.textContent = ''; f2.hidden = true;
    $('.pc img').src = card.querySelector('.ph img').src;
    $('h3').textContent = card.querySelector('h3').textContent;
    $('.pr').textContent = brl(p.preco);
    $('.tp').textContent = p.tipo === 'pronta' ? 'Pronta entrega: postada em 1 dia útil.' : `Feita para você: ${p.producao} dias úteis de produção, mais 1 para postar.`;
    $('.cor').hidden = p.tipo === 'pronta'; f2.cor.required = p.tipo !== 'pronta'; f2.cor.value = '';
    dlg.showModal(); f1.cep.focus();
  }
  f1.cep.oninput = () => { const n = f1.cep.value.replace(/\D/g, '').slice(0, 8); f1.cep.value = n.length > 5 ? n.slice(0, 5) + '-' + n.slice(5) : n; f2.hidden = true; };
  f1.onsubmit = async e => {
    e.preventDefault(); av.textContent = ''; const fim = ocupado(f1.querySelector('button'), 'Calculando…'), alvo = id, cep = f1.cep.value;
    try {
      const r = await pedir('/frete', { id, cep });
      if (alvo !== id || cep !== f1.cep.value) return;
      cota = r; $('.pr').textContent = brl(r.preco);
      f2.querySelectorAll('.op label').forEach(x => x.remove());
      r.opcoes.forEach((o, i) => {
        const l = document.createElement('label'), n = document.createElement('input'), s = document.createElement('span'), b = document.createElement('b');
        n.type = 'radio'; n.name = 'servico'; n.value = o.id; n.checked = !i; n.onchange = mostrarTotal;
        s.textContent = `${o.nome}: até ${o.dias} dias úteis após o pagamento`; b.textContent = brl(o.preco); l.append(n, s, b); $('.op').append(l);
      });
      for (const k of ['rua', 'bairro', 'cidade', 'uf']) f2[k].value = r.endereco[k] || '';
      // Cidade e UF vêm do CEP e ficam travadas; só abrem para digitar se a consulta do CEP falhar.
      const travar = !!(r.endereco.cidade && r.endereco.uf);
      f2.cidade.readOnly = f2.uf.readOnly = travar; $('.lc').hidden = !travar;
      f2.hidden = false; mostrarTotal();
    } catch (x) { if (alvo === id) av.textContent = x.message; } finally { fim(); }
  };
  f2.onsubmit = async e => {
    e.preventDefault(); av.textContent = ''; const fim = ocupado(f2.querySelector('.btn'), 'Abrindo o pagamento…');
    try {
      const r = await pedir('/comprar', { ...Object.fromEntries(new FormData(f2)), id, cep: f1.cep.value, total: total() });
      location.href = r.url;
    } catch (x) { av.textContent = x.message; fim(); }
  };
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  $('.fx').onclick = () => dlg.close();
  dlg.onclick = e => { const q = dlg.getBoundingClientRect(); if (e.target === dlg && (e.clientX < q.left || e.clientX > q.right || e.clientY < q.top || e.clientY > q.bottom)) dlg.close(); };

  pedir('/pecas').then(ps => document.querySelectorAll('.card').forEach(c => {
    const foto = c.querySelector('.ph img').getAttribute('src').split('/').pop(), p = ps[foto], zap = c.querySelector('.ci .btn');
    if (!p || !zap) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm'; b.textContent = 'Comprar'; b.onclick = () => abrir(c, foto, p);
    zap.before(b); zap.classList.add('o'); zap.textContent = 'Tirar dúvida';
  })).catch(() => {});
})();
