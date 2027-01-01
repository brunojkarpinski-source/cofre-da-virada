/* Cofre da Virada: servidor.
   O dinheiro nunca passa por aqui. O site só guarda a contagem de quanto cada pessoa juntou.
   Testar é grátis e sozinho. Depois do pagamento único, o cofre ganha o código e o link de convite, sem limite de pessoas.
   Cada pessoa recebe uma chave própria, que fica no aparelho dela. */

const MAX_APORTES = 20000;   // por cofre, só para proteger o banco

const CABECALHOS = {
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; manifest-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Strict-Transport-Security': 'max-age=31536000',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

class Falha extends Error {
  constructor(status, msg, cod) { super(msg); this.status = status; this.cod = cod; }
}
const json = (corpo, status = 200) => Response.json(corpo, { status, headers: { ...CABECALHOS, 'Cache-Control': 'no-store' } });
const agora = () => Date.now();
const novo = bytes => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(bytes)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
/* código de convite: 8 letras e números, sem os que se confundem (0, O, 1, I, L) */
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const novoCodigo = () => { let s = ''; while (s.length < 8) for (const x of crypto.getRandomValues(new Uint8Array(16))) if (x < 248 && s.length < 8) s += LETRAS[x % 31]; return s; };
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const resumo = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));

/* ── conferência do que chega ── */
const texto = (v, max, falta) => {
  const s = typeof v === 'string' ? v.normalize('NFC').replace(/[\p{C}\s]+/gu, ' ').trim() : '';
  if (!s) throw new Falha(400, falta);
  return [...s].slice(0, max).join('');
};
const lugar = (l, falta) => {
  if (!l || !Number.isFinite(l.la) || !Number.isFinite(l.lo) || Math.abs(l.la) > 90 || Math.abs(l.lo) > 180) throw new Falha(400, falta);
  return JSON.stringify({ n: texto(l.n, 60, falta), r: typeof l.r === 'string' && l.r.trim() ? texto(l.r, 60, falta) : '', la: l.la, lo: l.lo });
};
const dia = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
const diaDaqui = (n, base = agora()) => new Date(base + n * 864e5).toISOString().slice(0, 10);
const inteiro = (v, min, max, falta) => { if (!Number.isInteger(v) || v < min || v > max) throw new Falha(400, falta); return v; };
const viagem = b => {
  if (!dia(b.data) || b.data < diaDaqui(-1) || b.data > diaDaqui(3660)) throw new Falha(400, 'Escolha uma data daqui para a frente.');
  return [lugar(b.casa, 'Escolha a cidade de saída.'), lugar(b.dest, 'Escolha o destino.'), b.data, inteiro(b.meta, 100, 1e10, 'Coloque quanto a viagem vai custar.')];
};
const corpo = async req => {
  const t = await req.text();
  if (t.length > 4096) throw new Falha(413, 'Mensagem grande demais.');
  try { const j = JSON.parse(t || '{}'); if (j && typeof j === 'object' && !Array.isArray(j)) return j; } catch {}
  throw new Falha(400, 'Não entendi o pedido.');
};

/* ── configuração ── */
const vale = s => typeof s === 'string' && s.trim() !== '' && s.trim() !== 'depois';
const preco = env => { const n = Number(env.PRECO_CENTAVOS); return Number.isInteger(n) && n >= 100 ? n : 1498; };
const dado = s => vale(s) ? s.trim() : '';
const vendedor = env => ({ nome: dado(env.VENDEDOR_NOME), doc: dado(env.VENDEDOR_DOC), endereco: dado(env.VENDEDOR_ENDERECO), email: dado(env.CONTATO_EMAIL) });
/* só vende com o pagamento ligado e com os dados de quem vende, que a lei manda mostrar */
const vende = env => vale(env.MP_TOKEN) && Object.values(vendedor(env)).every(vale);
/* modo de teste: quem tem a chave TESTE_CHAVE faz uma compra real antes de a venda abrir para o público */
const teste = (req, env) => vale(env.MP_TOKEN) && vale(env.TESTE_CHAVE) && env.TESTE_CHAVE.length >= 20 && igual(req.headers.get('X-Teste') || '', env.TESTE_CHAVE);
const aberta = (req, env) => vende(env) || teste(req, env);

/* ── acesso ── */
const acha = async (env, id) => {
  const c = await env.DB.prepare('SELECT * FROM cofres WHERE id = ?').bind(id).first();
  if (!c) throw new Falha(404, 'Este cofre não existe mais, ou o link veio cortado.', 'sumiu');
  return c;
};
const quem = async (req, env, id) => {
  const t = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
  if (!/^[\w-]{20,60}$/.test(t)) return null;
  return env.DB.prepare('SELECT id, nome FROM pessoas WHERE cofre = ? AND chave = ?').bind(id, await resumo(t)).first();
};
const membro = async (req, env, id) => {
  const c = await acha(env, id), p = await quem(req, env, id);
  if (!p) throw new Falha(403, 'Você ainda não faz parte deste cofre.', 'fora');
  return { c, p, dono: c.dono === p.id };
};
const soDono = m => { if (!m.dono) throw new Falha(403, 'Só quem criou o cofre pode fazer isso.'); };
const mexeu = (env, id) => env.DB.prepare('UPDATE cofres SET versao = versao + 1, mexido = ? WHERE id = ?').bind(agora(), id);

/* ── Mercado Pago ── */
const mp = async (env, caminho, op = {}) => {
  const r = await fetch((env.MP_API || 'https://api.mercadopago.com') + caminho, { ...op, headers: { Authorization: 'Bearer ' + env.MP_TOKEN, 'Content-Type': 'application/json', ...op.headers } });
  if (!r.ok) {
    const e = await r.json().catch(() => ({})), f = new Falha(502, 'O Mercado Pago não respondeu. Tente de novo em um minuto.');
    f.motivo = [r.status, e.message, ...[].concat(e.cause || []).map(x => x && [x.code, x.description].join(' '))].filter(Boolean).join(' | ').slice(0, 300);
    console.error('mercado pago', caminho.split('/').slice(0, 3).join('/'), f.motivo);
    throw f;
  }
  return r.json();
};
/* busca o pagamento direto no Mercado Pago: o que vale é a resposta deles, nunca o que o navegador disse */
const aplica = async (env, pagamento, soDoCofre) => {
  const p = await mp(env, '/v1/payments/' + encodeURIComponent(pagamento));
  const ped = typeof p.external_reference === 'string' && await env.DB.prepare('SELECT * FROM pedidos WHERE id = ?').bind(p.external_reference).first();
  if (!ped || soDoCofre && ped.cofre !== soDoCofre) return false;
  const certo = p.status === 'approved' && p.currency_id === 'BRL' && Math.round(p.transaction_amount * 100) >= ped.valor;
  const desfeito = ['refunded', 'charged_back', 'cancelled'].includes(p.status);
  if (!certo && !desfeito) return false;
  /* uma tentativa recusada ou cancelada não pode apagar outra que já foi paga */
  if (desfeito && ped.situacao === 'pago' && ped.pagamento !== String(p.id)) return false;
  await env.DB.batch([
    env.DB.prepare('UPDATE pedidos SET situacao = ?, pagamento = ? WHERE id = ?').bind(certo ? 'pago' : 'desfeito', String(p.id), ped.id),
    env.DB.prepare("UPDATE cofres SET pago = EXISTS(SELECT 1 FROM pedidos WHERE cofre = ?1 AND situacao = 'pago'), versao = versao + 1 WHERE id = ?1").bind(ped.cofre),
  ]);
  return certo;
};
const igual = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const assinado = async (req, env, id) => {
  const partes = Object.fromEntries((req.headers.get('x-signature') || '').split(',').map(x => x.split('=').map(y => y.trim())));
  if (!partes.ts || !partes.v1 || !id) return false;
  const rid = req.headers.get('x-request-id');
  const msg = `id:${id.toLowerCase()};` + (rid ? `request-id:${rid};` : '') + `ts:${partes.ts};`;
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.MP_SEGREDO), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return igual(hex(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(msg))), partes.v1.toLowerCase());
};

const grava = (env, ped, id, valor, origem) => env.DB.prepare('INSERT INTO pedidos (id, cofre, valor, origem, criado) VALUES (?,?,?,?,?)').bind(ped, id, valor, origem, agora()).run();
/* Pix dentro do site: devolve o QR Code e o copia e cola. O e-mail só passa para o Mercado Pago, não fica guardado */
const pix = async (env, url, id, origem, email) => {
  if (typeof email !== 'string' || email.length > 120 || !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(email.trim())) throw new Falha(400, 'Confira o seu e-mail.');
  const ped = novo(12), valor = preco(env);
  const p = await mp(env, '/v1/payments', {
    method: 'POST', headers: { 'X-Idempotency-Key': ped },
    body: JSON.stringify({ transaction_amount: valor / 100, payment_method_id: 'pix', description: 'Cofre da Virada: cofre liberado', external_reference: ped, notification_url: `${url.origin}/api/mp?source_news=webhooks`, payer: { email: email.trim() } }),
  }).catch(e => { throw Object.assign(new Falha(502, /13253|without key/i.test(e.motivo || '') ? 'O Pix ainda não foi ligado na conta que recebe. Por enquanto, pague com cartão.' : 'Não consegui gerar o Pix agora. Tente de novo ou pague com cartão.', 'sempix'), { motivo: e.motivo }); });
  const d = p.point_of_interaction?.transaction_data || {};
  if (!p.id || typeof d.qr_code !== 'string') throw new Falha(502, 'Não consegui gerar o Pix agora. Tente de novo ou pague com cartão.', 'sempix');
  await grava(env, ped, id, valor, origem);
  return { pagamento: String(p.id), copia: d.qr_code, qr: /^[\w+/=]+$/.test(d.qr_code_base64 || '') ? d.qr_code_base64 : '' };
};
/* abre a cobrança no Mercado Pago; o pedido só é gravado se a cobrança existir */
const cobra = async (env, url, id, origem, b) => {
  if (b.meio === 'pix') return { pix: await pix(env, url, id, origem, b.email) };
  const ped = novo(12), valor = preco(env), volta = `${url.origin}/c/${id}`;
  const r = await mp(env, '/checkout/preferences', {
    method: 'POST', headers: { 'X-Idempotency-Key': ped },
    body: JSON.stringify({
      items: [{ id: 'cofre', title: 'Cofre da Virada: cofre liberado', description: 'Pagamento único para um cofre, para usar sozinho ou com quantas pessoas quiser', quantity: 1, currency_id: 'BRL', unit_price: valor / 100 }],
      external_reference: ped, statement_descriptor: 'COFREVIRADA', notification_url: `${url.origin}/api/mp?source_news=webhooks`,
      back_urls: { success: volta, pending: volta, failure: volta }, auto_return: 'approved',
    }),
  });
  if (!/^https:\/\//.test(r.init_point || '') && !env.MP_API) throw new Falha(502, 'O Mercado Pago não respondeu. Tente de novo em um minuto.');
  await grava(env, ped, id, valor, origem);
  return { ir: r.init_point };
};
const deOnde = b => typeof b.origem === 'string' ? b.origem.replace(/[^\w .-]/g, '').slice(0, 60) : '';

/* ── rotas ── */
const rotas = [
  ['GET', /^\/api\/config$/, async ({ req, env }) => ({ preco: preco(env), vende: aberta(req, env), teste: !vende(env) && teste(req, env), vendedor: vendedor(env) })],

  ['POST', /^\/api\/cofres$/, async ({ req, env, ip }) => {
    if (env.LIMITE_CRIAR && !(await env.LIMITE_CRIAR.limit({ key: ip })).success) throw new Falha(429, 'Muitos cofres seguidos. Espere um minuto.');
    const b = await corpo(req), v = viagem(b), nome = texto(b.nome, 24, 'Escreva seu nome.');
    const id = novo(12), eu = novo(9), chave = novo(24), t = agora();
    const origem = deOnde(b);
    await env.DB.batch([
      env.DB.prepare('INSERT INTO cofres (id, codigo, dono, casa, dest, data, meta, origem, criado, mexido) VALUES (?,?,?,?,?,?,?,?,?,?)').bind(id, novoCodigo(), eu, ...v, origem, t, t),
      env.DB.prepare('INSERT INTO pessoas (id, cofre, nome, chave, criado) VALUES (?,?,?,?,?)').bind(eu, id, nome, await resumo(chave), t),
    ]);
    return { id, chave };
  }],

  /* compra antes de escolher a viagem: nasce um cofre em branco (dest = null), que só dá para montar depois de pago */
  ['POST', /^\/api\/comprar$/, async ({ req, env, url, ip }) => {
    if (!aberta(req, env)) throw new Falha(503, 'A venda ainda não está aberta.');
    if (env.LIMITE_CRIAR && !(await env.LIMITE_CRIAR.limit({ key: ip })).success) throw new Falha(429, 'Muitos pedidos seguidos. Espere um minuto.');
    const id = novo(12), eu = novo(9), chave = novo(24), t = agora(), b = await corpo(req), origem = deOnde(b);
    const c = await cobra(env, url, id, origem, b);
    await env.DB.batch([
      env.DB.prepare('INSERT INTO cofres (id, codigo, dono, casa, dest, data, meta, origem, criado, mexido) VALUES (?,?,?,?,?,?,?,?,?,?)').bind(id, novoCodigo(), eu, 'null', 'null', diaDaqui(365), 0, origem, t, t),
      env.DB.prepare('INSERT INTO pessoas (id, cofre, nome, chave, criado) VALUES (?,?,?,?,?)').bind(eu, id, 'Você', await resumo(chave), t),
    ]);
    return { id, chave, ...c };
  }],

  ['GET', /^\/api\/cofres\/([\w-]{16})$/, async ({ req, env, url, m: [id] }) => {
    const c = await acha(env, id), p = await quem(req, env, id), livre = !!c.pago;
    if (p && url.searchParams.get('v') === String(c.versao)) return { igual: true };
    const base = { id, casa: JSON.parse(c.casa), dest: JSON.parse(c.dest), data: c.data, meta: c.meta, pago: livre, versao: c.versao };
    if (!p) {
      /* quem só tem o convite vê o resumo, não o valor de cada pessoa */
      const [n, s, d] = await env.DB.batch([
        env.DB.prepare('SELECT COUNT(*) n FROM pessoas WHERE cofre = ?').bind(id),
        env.DB.prepare('SELECT COALESCE(SUM(v), 0) n FROM aportes WHERE cofre = ?').bind(id),
        env.DB.prepare('SELECT nome FROM pessoas WHERE id = ?').bind(c.dono),
      ]);
      const gente = n.results[0].n;
      return { ...base, eu: null, convite: { de: d.results[0]?.nome || '', gente, total: s.results[0].n, fechado: !livre || !base.dest } };
    }
    const [ps, as] = await env.DB.batch([
      env.DB.prepare('SELECT id, nome FROM pessoas WHERE cofre = ? ORDER BY criado').bind(id),
      env.DB.prepare('SELECT id, pessoa p, v, d, criado c FROM aportes WHERE cofre = ?').bind(id),
    ]);
    return { ...base, eu: p.id, dono: c.dono, codigo: livre ? c.codigo : null, pessoas: ps.results, aportes: as.results };
  }],

  /* o código só abre cofre liberado; nos outros, responde como se não existisse */
  ['GET', /^\/api\/codigo\/([A-Z2-9]{8})$/, async ({ env, m: [cod] }) => {
    const c = await env.DB.prepare('SELECT id FROM cofres WHERE codigo = ? AND pago = 1').bind(cod).first();
    if (!c) throw new Falha(404, 'Não achei esse código. Confira com quem mandou.');
    return { id: c.id };
  }],

  ['PUT', /^\/api\/cofres\/([\w-]{16})$/, async ({ req, env, m: [id] }) => {
    const x = await membro(req, env, id), b = await corpo(req), branco = x.c.dest === 'null';
    soDono(x);
    if (branco && !x.c.pago) throw new Falha(402, 'Falta o pagamento deste cofre.', 'trava');
    const v = viagem(b), nome = branco && texto(b.nome, 24, 'Escreva seu nome.');
    await env.DB.batch([...(branco ? [env.DB.prepare('UPDATE pessoas SET nome = ? WHERE id = ?').bind(nome, x.p.id)] : []), env.DB.prepare('UPDATE cofres SET casa = ?, dest = ?, data = ?, meta = ? WHERE id = ?').bind(...v, id), mexeu(env, id)]);
    return { ok: true };
  }],

  ['DELETE', /^\/api\/cofres\/([\w-]{16})$/, async ({ req, env, m: [id] }) => {
    soDono(await membro(req, env, id));
    await env.DB.prepare('DELETE FROM cofres WHERE id = ?').bind(id).run();
    return { ok: true };
  }],

  ['POST', /^\/api\/cofres\/([\w-]{16})\/entrar$/, async ({ req, env, m: [id] }) => {
    await acha(env, id);
    const nome = texto((await corpo(req)).nome, 24, 'Escreva seu nome.'), eu = novo(9), chave = novo(24);
    /* confere o pagamento e entra na mesma instrução */
    const r = await env.DB.prepare('INSERT INTO pessoas (id, cofre, nome, chave, criado) SELECT ?1, ?2, ?3, ?4, ?5 WHERE (SELECT pago FROM cofres WHERE id = ?2 AND dest <> \'null\') = 1')
      .bind(eu, id, nome, await resumo(chave), agora()).run();
    if (!r.meta.changes) throw new Falha(409, 'Este cofre ainda não foi liberado para o grupo. Fale com quem mandou o convite.', 'fechado');
    await mexeu(env, id).run();
    return { id, chave };
  }],

  ['DELETE', /^\/api\/cofres\/([\w-]{16})\/pessoas\/([\w-]{12})$/, async ({ req, env, m: [id, pid] }) => {
    const x = await membro(req, env, id);
    if (pid !== x.p.id) soDono(x);
    if (pid === x.c.dono) throw new Falha(400, 'Quem criou não pode sair. Se quiser encerrar, apague o cofre.');
    await env.DB.batch([env.DB.prepare('DELETE FROM pessoas WHERE id = ? AND cofre = ?').bind(pid, id), mexeu(env, id)]);
    return { ok: true };
  }],

  ['POST', /^\/api\/cofres\/([\w-]{16})\/aportes$/, async ({ req, env, m: [id] }) => {
    const { p, c } = await membro(req, env, id);
    if (c.dest === 'null') throw new Falha(409, 'Escolha a viagem primeiro.');
    const b = await corpo(req), v = inteiro(b.v, 1, 1e9, 'Coloque um valor maior que zero.');
    if (!dia(b.d) || b.d > diaDaqui(1) || b.d < diaDaqui(-3660)) throw new Falha(400, 'Confira o dia do depósito.');
    /* com a venda aberta, usar o cofre depende da compra, sozinho ou em grupo; antes disso é teste livre */
    if (!c.pago && aberta(req, env)) throw new Falha(402, 'Libere o cofre para marcar o que guardou.', 'trava');
    const aid = novo(9);
    const r = await env.DB.prepare('INSERT INTO aportes (id, cofre, pessoa, v, d, criado) SELECT ?1, ?2, ?3, ?4, ?5, ?6 WHERE (SELECT COUNT(*) FROM aportes WHERE cofre = ?2) < ?7').bind(aid, id, p.id, v, b.d, agora(), MAX_APORTES).run();
    if (!r.meta.changes) throw new Falha(409, 'Este cofre chegou ao limite de depósitos.');
    await mexeu(env, id).run();
    return { id: aid };
  }],

  ['DELETE', /^\/api\/cofres\/([\w-]{16})\/aportes\/([\w-]{12})$/, async ({ req, env, m: [id, aid] }) => {
    const { p } = await membro(req, env, id);
    const r = await env.DB.prepare('DELETE FROM aportes WHERE id = ? AND cofre = ? AND pessoa = ?').bind(aid, id, p.id).run();
    if (!r.meta.changes) throw new Falha(404, 'Só dá para apagar os seus depósitos.');
    await mexeu(env, id).run();
    return { ok: true };
  }],

  ['POST', /^\/api\/cofres\/([\w-]{16})\/pagar$/, async ({ req, env, url, m: [id] }) => {
    const { c } = await membro(req, env, id);
    if (!aberta(req, env)) throw new Falha(503, 'A venda ainda não está aberta.');
    if (c.pago) throw new Falha(409, 'Este cofre já está liberado.');
    return cobra(env, url, id, c.origem, await corpo(req));
  }],

  /* na volta do pagamento o site confere na hora, caso o aviso do Mercado Pago demore */
  ['POST', /^\/api\/cofres\/([\w-]{16})\/confere$/, async ({ req, env, m: [id] }) => {
    const { c } = await membro(req, env, id), n = String((await corpo(req)).pagamento || '');
    if (c.pago) return { pago: true };
    if (!vale(env.MP_TOKEN) || !/^\d{1,20}$/.test(n)) return { pago: false };
    return { pago: await aplica(env, n, id) };
  }],

  ['POST', /^\/api\/mp$/, async ({ req, env, url, ip }) => {
    const id = url.searchParams.get('data.id') || '';
    if (!vale(env.MP_TOKEN)) throw new Falha(503, 'A venda ainda não está aberta.');
    /* a assinatura é opcional: sem ela o aviso só faz o site perguntar ao Mercado Pago, que é quem diz se foi pago */
    if (vale(env.MP_SEGREDO)) { if (!await assinado(req, env, id)) throw new Falha(401, 'Assinatura inválida.'); }
    else if (env.LIMITE && !(await env.LIMITE.limit({ key: 'mp ' + ip })).success) throw new Falha(429, 'Muitos avisos seguidos.');
    if ((url.searchParams.get('type') || url.searchParams.get('topic')) === 'payment' && /^\d{1,20}$/.test(id)) await aplica(env, id);
    return { ok: true };
  }],

  ['GET', /^\/api\/painel$/, async ({ req, env }) => {
    const s = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
    if (!vale(env.PAINEL_SENHA) || env.PAINEL_SENHA.length < 12) throw new Falha(503, 'Crie a senha do painel, com 12 letras ou mais, em PAINEL_SENHA.');
    if (!igual(await resumo(s), await resumo(env.PAINEL_SENHA))) throw new Falha(401, 'Senha errada.');
    const [o, p] = await env.DB.batch([
      env.DB.prepare('SELECT origem, COUNT(*) cofres, SUM((SELECT COUNT(*) FROM pessoas WHERE cofre = cofres.id)) pessoas FROM cofres GROUP BY origem ORDER BY cofres DESC LIMIT 100'),
      env.DB.prepare("SELECT origem, COUNT(*) vendas, SUM(valor) valor FROM pedidos WHERE situacao = 'pago' GROUP BY origem"),
    ]);
    return { vende: vende(env), origens: o.results, vendas: p.results };
  }],
];

const api = async (req, env, url) => {
  const ip = req.headers.get('CF-Connecting-IP') || 'local';
  if (url.pathname !== '/api/mp' && env.LIMITE && !(await env.LIMITE.limit({ key: ip })).success) throw new Falha(429, 'Calma aí. Espere um minuto e tente de novo.');
  let existe = false;
  for (const [metodo, re, faz] of rotas) {
    const m = url.pathname.match(re);
    if (!m) continue;
    existe = true;
    if (metodo === req.method) return json(await faz({ req, env, url, ip, m: m.slice(1) }));
  }
  throw new Falha(existe ? 405 : 404, 'Endereço desconhecido.');
};

/* página: preenche o cartão que aparece quando o link é mandado no WhatsApp */
const pagina = async (req, env, url) => {
  const r = await env.ASSETS.fetch(new URL('/', url)), id = url.pathname.match(/^\/c\/([\w-]{16})$/)?.[1];
  let titulo = '';
  if (id) {
    const c = await env.DB.prepare('SELECT dest FROM cofres WHERE id = ?').bind(id).first().catch(() => null);
    if (c && c.dest !== 'null') titulo = 'Bora para ' + JSON.parse(c.dest).n + '? Entra no nosso cofre';
  }
  const h = new Headers(r.headers);
  for (const k in CABECALHOS) h.set(k, CABECALHOS[k]);
  h.set('Cache-Control', 'no-cache');
  if (id) h.set('X-Robots-Tag', 'noindex');
  h.delete('ETag');
  return new HTMLRewriter()
    .on('meta[property="og:image"]', { element(e) { e.setAttribute('content', url.origin + '/cartao.jpg'); } })
    .on('meta[property="og:title"]', { element(e) { if (titulo) e.setAttribute('content', titulo); } })
    .transform(new Response(r.body, { status: 200, headers: h }));
};

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    try {
      if (url.pathname.startsWith('/api/')) return await api(req, env, url);
      if (req.method !== 'GET' && req.method !== 'HEAD') throw new Falha(405, 'Endereço desconhecido.');
      return await pagina(req, env, url);
    } catch (e) {
      if (e instanceof Falha) return json({ erro: e.message, cod: e.cod, ...(e.motivo && teste(req, env) && { motivo: e.motivo }) }, e.status);
      console.error(e?.stack || e);
      return json({ erro: 'Algo deu errado aqui. Tente de novo.' }, 500);
    }
  },
  /* limpeza diária: cofre grátis parado há 6 meses com a data já vencida, e cofre de viagem que passou há mais de 1 ano */
  async scheduled(_, env) {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM cofres WHERE pago = 0 AND mexido < ? AND data < ?').bind(agora() - 180 * 864e5, diaDaqui(0)),
      env.DB.prepare("DELETE FROM cofres WHERE pago = 0 AND dest = 'null' AND criado < ?").bind(agora() - 30 * 864e5),
      env.DB.prepare('DELETE FROM cofres WHERE data < ? AND mexido < ?').bind(diaDaqui(-365), agora() - 180 * 864e5),
      env.DB.prepare("DELETE FROM pedidos WHERE situacao = 'aberto' AND criado < ?").bind(agora() - 60 * 864e5),
    ]);
  },
};
