/* cofres criados e vendas, separados por anúncio */
const $ = i => document.getElementById(i), brl = c => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
$('f').onsubmit = async e => {
  e.preventDefault(); $('e').textContent = '';
  const r = await fetch('/api/painel', { headers: { Authorization: 'Bearer ' + $('s').value } }).catch(() => null), j = await r?.json().catch(() => null);
  if (!r?.ok) { $('e').textContent = j?.erro || 'Sem conexão.'; return; }
  const m = {}; for (const o of j.origens) m[o.origem] = { ...o, vendas: 0, valor: 0 };
  for (const v of j.vendas) m[v.origem] = { cofres: 0, pessoas: 0, ...m[v.origem], ...v };
  const ls = Object.entries(m), t = document.createElement('table'), li = (xs, tag) => { const tr = t.insertRow(); for (const x of xs) { const c = document.createElement(tag); c.textContent = x; tr.append(c); } }, soma = k => ls.reduce((s, [, x]) => s + (x[k] || 0), 0);
  li(['Anúncio', 'Cofres', 'Pessoas', 'Vendas', 'Valor'], 'th');
  for (const [k, x] of ls) li([k || 'direto', x.cofres, x.pessoas, x.vendas, brl(x.valor)], 'td');
  li(['Total', soma('cofres'), soma('pessoas'), soma('vendas'), brl(soma('valor'))], 'th');
  $('r').replaceChildren(t); $('f').hidden = true;
  if (!j.vende) $('e').textContent = 'A venda está desligada: faltam as chaves do Mercado Pago ou os dados de quem vende.';
};
