/* preenche preço e dados de quem vende nos termos e na privacidade */
fetch('/api/config').then(r => r.json()).then(c => {
  const v = c.vendedor, val = { preco: (c.preco / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }), email: v.email, vendedor: [v.nome, v.doc, v.endereco, v.email].filter(Boolean).join(' · ') };
  for (const e of document.querySelectorAll('[data-v]')) if (val[e.dataset.v]) e.textContent = val[e.dataset.v];
}).catch(() => {});
