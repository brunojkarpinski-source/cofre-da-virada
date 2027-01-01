/* Cofre da Virada: tela. As cenas 3D ficam em cena3d.js; mapa e cidades, em mapa.js.
   Cada endereço /c/<id> é um cofre. A chave de cada pessoa fica em localStorage.cofres[id]. Valores em centavos.
   fala(metodo, caminho, corpo) conversa com o servidor; no exemplo, conversa com um servidor de mentira na memória. */
{
const $=i=>document.getElementById(i),MS=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'],ML=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const calmo=matchMedia('(prefers-reduced-motion:reduce)');
const IDEIAS=['Rio de Janeiro','Jericoacoara','Florianópolis','Porto de Galinhas','Gramado','Buenos Aires'];
/* lugares famosos que não são município ou capital: nome, estado ou país, latitude, longitude */
const FAMA='Rio de Janeiro|RJ|-22.91|-43.2;Fernando de Noronha|PE|-3.85|-32.42;Londres|Inglaterra|51.51|-.12;Edimburgo|Escócia|55.95|-3.2;Jericoacoara|CE|-2.8|-40.51;Porto de Galinhas|PE|-8.5|-35;Praia da Pipa|RN|-6.23|-35.05;Genipabu|RN|-5.7|-35.2;Lençóis Maranhenses|MA|-2.5|-43.1;Morro de São Paulo|BA|-13.38|-38.91;Trancoso|BA|-16.59|-39.1;Boipeba|BA|-13.6|-38.93;Chapada Diamantina|BA|-12.6|-41.4;Chapada dos Veadeiros|GO|-14.1|-47.6;Jalapão|TO|-10.55|-46.4;Pantanal|MS|-19|-57;Alter do Chão|PA|-2.5|-54.95;Ilha Grande|RJ|-23.15|-44.2;Ilha do Mel|PR|-25.53|-48.32;Monte Verde|MG|-22.86|-46.04;Caribe|República Dominicana|18.6|-68.4;Punta Cana|República Dominicana|18.58|-68.4;Cancún|México|21.16|-86.85;San Andrés|Colômbia|12.58|-81.7;Aruba|Caribe|12.5|-70;Curaçao|Caribe|12.2|-69;Patagônia|Argentina|-50.3|-72.3;El Calafate|Argentina|-50.34|-72.27;Bariloche|Argentina|-41.13|-71.31;Ushuaia|Argentina|-54.8|-68.3;Atacama|Chile|-22.91|-68.2;Punta del Este|Uruguai|-34.95|-54.94;Machu Picchu|Peru|-13.16|-72.54;Cusco|Peru|-13.53|-71.97;Uyuni|Bolívia|-20.46|-66.83;Disney|Estados Unidos|28.39|-81.56;Orlando|Estados Unidos|28.54|-81.38;Havaí|Estados Unidos|21.3|-157.86;Santorini|Grécia|36.4|25.43;Ibiza|Espanha|38.91|1.42;Ilha da Madeira|Portugal|32.66|-16.92;Algarve|Portugal|37.02|-7.93;Veneza|Itália|45.44|12.33;Capadócia|Turquia|38.64|34.83;Alpes|Suíça|46.56|7.98;Lapônia|Finlândia|66.5|25.73;Islândia|Europa|64.14|-21.94;Maldivas|Ásia|4.18|73.51;Bali|Indonésia|-8.41|115.19;Phuket|Tailândia|7.89|98.4;Zanzibar|Tanzânia|-6.16|39.2;Seychelles|África|-4.68|55.49'.split(';').map(l=>{const[n,r,a,o]=l.split('|');return{n,r,la:+a,lo:+o,p:3,f:0,pais:r.length>2}});
const EST={AC:'Acre',AL:'Alagoas',AP:'Amapá',AM:'Amazonas',BA:'Bahia',CE:'Ceará',DF:'Distrito Federal',ES:'Espírito Santo',GO:'Goiás',MA:'Maranhão',MT:'Mato Grosso',MS:'Mato Grosso do Sul',MG:'Minas Gerais',PA:'Pará',PB:'Paraíba',PR:'Paraná',PE:'Pernambuco',PI:'Piauí',RJ:'Rio de Janeiro',RN:'Rio Grande do Norte',RS:'Rio Grande do Sul',RO:'Rondônia',RR:'Roraima',SC:'Santa Catarina',SP:'São Paulo',SE:'Sergipe',TO:'Tocantins'};

const p2=n=>String(n).padStart(2,'0'),dia=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()),hoje=()=>dia(new Date());
const num=v=>Number.isFinite(v)?v:0,txt=v=>typeof v==='string'?v:'',ehDia=s=>/^\d{4}-\d\d-\d\d$/.test(txt(s));
const brl=c=>(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL',minimumFractionDigits:c%100?2:0,maximumFractionDigits:2}),teto=c=>Math.ceil(c/100)*100;
const cent=s=>{s=String(s).replace(/[^\d.,]/g,'');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/\.\d{3}(\.|$)/.test(s))s=s.replace(/\./g,'');return Math.round((parseFloat(s)||0)*100)};
const edv=c=>c?(c/100).toLocaleString('pt-BR',{minimumFractionDigits:c%100?2:0,maximumFractionDigits:2}):'';
const el=(t,p={},...k)=>{const e=document.createElement(t);for(const a in p)a in e?e[a]=p[a]:e.setAttribute(a,p[a]);e.append(...k);return e};
const liso=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const lugarOk=l=>l&&txt(l.n)&&Number.isFinite(l.la)&&Number.isFinite(l.lo)?l:null;

/* números que correm até o valor novo */
const conta=(e,v)=>{const de=e._v;if(de===v)return;e._v=v;cancelAnimationFrame(e._r);if(calmo.matches||de===undefined&&!v){e.textContent=brl(v);return}const a=de??0,t0=performance.now(),p=t=>{const k=Math.min(1,(t-t0)/1300),q=1-(1-k)**4;e.textContent=brl(k<1?Math.round((a+(v-a)*q)/100)*100:v);if(k<1)e._r=requestAnimationFrame(p)};e._r=requestAnimationFrame(p)};
/* moedinhas que saltam de um ponto da tela */
const confete=(alvo,n=22)=>{if(calmo.matches)return;const b=alvo.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2,c=['#ffd84d','#ff5d8f','#2fd3c0','#ffffff','#ffb52e'];for(let i=0;i<n;i++){const s=el('i',{className:'confete'}),a=i/n*6.283+Math.random()*.4,r=90+Math.random()*130;s.style.background=c[i%5];document.body.append(s);s.animate([{transform:`translate(${x}px,${y}px) scale(1.4)`},{transform:`translate(${x+Math.cos(a)*r}px,${y+Math.sin(a)*r}px) rotate(200deg)`,offset:.55,easing:'ease-in'},{transform:`translate(${x+Math.cos(a)*r*1.1}px,${y+90+Math.sin(a)*r}px) rotate(420deg) scale(0)`}],{duration:1200+Math.random()*500,easing:'cubic-bezier(.1,.8,.3,1)'}).onfinish=()=>s.remove()}};
let tn;const nota=(s,f)=>{const n=$('nota'),b=n.querySelector('button');n.firstChild.textContent=s;b.hidden=!f;b.onclick=()=>{n.hidden=true;f()};n.hidden=false;clearTimeout(tn);tn=setTimeout(()=>n.hidden=true,f?8000:5000)};
/* cada linha é criada uma vez e depois só atualizada */
const lista=(ul,xs,faz,enche)=>{const m=new Map([...ul.children].map(n=>[n.dataset.k,n])),ids=new Set(xs.map(x=>x.id));for(const[k,n]of m)if(!ids.has(k))n.remove();xs.forEach((x,i)=>{let n=m.get(x.id);if(!n){n=faz(x.id);n.dataset.k=x.id}if(ul.children[i]!==n)ul.insertBefore(n,ul.children[i]||null);enche(n,x)})};

/* ── conversa com o servidor ── */
let CFG={preco:1498,vende:false,vendedor:{}},S=null,ID=null,mem=null,vista='espera',mundo=null,porco=null,antes=null,vistos=null,todos=false,mesSel=null,passo=0;
const lugar={casa:null,dest:null};
const guardados=()=>{try{return JSON.parse(localStorage.getItem('cofres'))||{}}catch{return{}}};
const guardaChave=(id,o)=>{const g=guardados();if(o)g[id]={...g[id],...o};else delete g[id];try{localStorage.setItem('cofres',JSON.stringify(g))}catch{}};
const chave=()=>guardados()[ID]?.k||'';
/* modo de teste do dono: ?teste=CHAVE guarda a chave neste aparelho, ?teste=fim desliga */
const teste=()=>{try{return localStorage.getItem('teste')||''}catch{return''}};
{const u=new URL(location.href),v=u.searchParams.get('teste');if(v!==null){try{/^[\w-]{20,60}$/.test(v)?localStorage.setItem('teste',v):localStorage.removeItem('teste');u.searchParams.delete('teste');history.replaceState(null,'',u)}catch{}}}
const cab=()=>teste()?{'X-Teste':teste()}:{};
const fala=async(m,cam,b)=>{
  if(mem)return mem(m,cam,b);
  let r;try{r=await fetch('/api'+cam,{method:m,headers:{...cab(),...(chave()&&{Authorization:'Bearer '+chave()}),...(b&&{'Content-Type':'application/json'})},body:b&&JSON.stringify(b)})}catch{throw Object.assign(new Error('Sem conexão. Confira a internet e tente de novo.'),{cod:'rede'})}
  const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(j.erro||'Algo deu errado. Tente de novo.'),{cod:j.cod});return j};
/* servidor de mentira: exemplo da página e prévia */
const naMemoria=C=>async(m,cam,b)=>{let x;
  if(m==='GET')return structuredClone(C);
  if(m==='POST'&&cam.endsWith('/aportes')){C.aportes.push({id:x='m'+Date.now(),p:C.eu,v:b.v,d:b.d,c:Date.now()})}
  else if(m==='DELETE'&&(x=cam.match(/aportes\/(.+)$/)))C.aportes=C.aportes.filter(a=>a.id!==x[1]);
  else if(m==='DELETE'&&(x=cam.match(/pessoas\/(.+)$/))){C.pessoas=C.pessoas.filter(p=>p.id!==x[1]);C.aportes=C.aportes.filter(a=>a.p!==x[1])}
  else if(m==='PUT')Object.assign(C,b);
  else if(m==='POST'&&cam.endsWith('/pagar')&&C.id==='previa'){C.pago=true;C.codigo='VAMOS234';x='previa'}
  else throw new Error('No exemplo isso não funciona. Crie o seu cofre para usar de verdade.');
  C.versao++;return{id:x,ok:true}};
const exemplo=()=>{const h=new Date(),d=n=>dia(new Date(h.getFullYear(),h.getMonth()-n,Math.min(h.getDate(),9+n*3))),N=['Bia','Caio','Duda','Rafa','Léo'],A=[[0,300,5],[1,250,5],[2,400,4],[3,150,4],[0,300,3],[4,350,3],[1,300,2],[2,400,2],[0,350,1],[3,250,1],[4,300,1],[0,300,0],[2,450,0]].map(([p,v,n],i)=>({id:'e'+i,p:'p'+p,v:v*100,d:d(n),c:i}));
  return{id:'exemplo',eu:'p0',dono:'p0',casa:{n:'São Paulo',r:'SP',la:-23.55,lo:-46.63},dest:{n:'Jericoacoara',r:'CE',la:-2.8,lo:-40.51},data:virada(),meta:1200000,pago:true,versao:1,pessoas:N.map((nome,i)=>({id:'p'+i,nome})),aportes:A}};
/* a próxima virada que ainda dá tempo de planejar */
const virada=()=>{const h=new Date();return h.getFullYear()+(h.getMonth()>9?1:0)+'-12-30'};

/* ── tela ── */
const soma=(xs,f=()=>true)=>xs.reduce((s,x)=>s+(f(x)?num(x.v):0),0),nome=p=>S?.pessoas.find(x=>x.id===p)?.nome||'Alguém';
const mostra=v=>{vista=v;document.body.className=[v,document.body.classList.contains('sem3d')&&'sem3d'].filter(Boolean).join(' ')};
const contagem=C=>{const[fy,fm,fd]=C.data.split('-').map(Number),[hy,hm,hd]=hoje().split('-').map(Number);return{dias:Math.round((Date.UTC(fy,fm-1,fd)-Date.UTC(hy,hm-1,hd))/864e5),meses:Math.max(1,(fy-hy)*12+fm-hm)}};
const falta1=d=>d>1?'faltam '+d+' dias':d===1?'é amanhã!':d===0?'é hoje!':'boa viagem!';
const cede=lar=>{const p=document.querySelector('.porco');if(p.parentNode!==$(lar))$(lar).append(p)};
const pintaMeus=()=>{const g=Object.entries(guardados()).filter(([,x])=>x.k);$('meus').hidden=!g.length;$('meus').querySelector('ul').replaceChildren(...g.map(([id,x])=>el('li',{},el('a',{href:'/c/'+id,textContent:x.n||'Meu cofre'}))))};
/* página de venda: porquinho de brincar */
let dTot=43000;const D_META=120000,pintaDemo=()=>{const p=Math.min(1,dTot/D_META);$('d-tot').textContent=p===1?'Encheu! Bora viajar.':brl(dTot)+' de '+brl(D_META);$('d-trilha').style.setProperty('--p',p);if(vista==='venda')porco?.muda(p)};
$('d-chips').onclick=e=>{const b=e.target.closest('button');if(!b)return;const cheio=dTot>=D_META;dTot=cheio?0:Math.min(D_META,dTot+b.dataset.v*100);pintaDemo();if(!cheio){porco?.chuva();if(dTot===D_META)setTimeout(()=>confete($('porco'),34),500)}};
const venda=()=>{S=ID=mem=null;$('faixa').hidden=true;mostra('venda');cede('lar-venda');pintaMeus();pintaDemo();$('p-preco').textContent=brl(CFG.preco);$('p-breve').hidden=CFG.vende;};
const convite=()=>{const c=S.convite,d=contagem(S);mostra('convite');$('espera').hidden=$('fv').hidden=true;$('fe').hidden=false;$('tit').textContent='Bora para '+S.dest.n+'?';$('sub').textContent=(c.de||'Alguém')+' chamou você, '+falta1(d.dias)+'.';
  $('e-conta').textContent=(c.gente===1?'1 pessoa já está':c.gente+' pessoas já estão')+' no cofre, com '+brl(c.total)+' de '+brl(S.meta)+'.'+(c.fechado?' O cofre ainda não foi liberado para o grupo. Fale com quem mandou o convite e abra este link de novo.':'');$('e-entra').hidden=c.fechado;
  $('r-casa').textContent=S.casa.n;$('r-dest').textContent=S.dest.n;espaco();mundo?.muda({casa:[S.casa.la,S.casa.lo],destino:[S.dest.la,S.dest.lo],progresso:Math.min(1,c.total/S.meta)})};
const pinta=()=>{
  if(!S)return;if(!S.dest)return S.eu?montar():trava('Este cofre ainda está sendo montado. Abra de novo daqui a pouco.');if(!S.eu)return convite();if(vista!=='pronto')mostra('pronto');cede('lar-cofre');
  $('faixa').hidden=!mem;$('faixa').firstChild.textContent=window.PREVIA&&S.id!=='exemplo'?'Prévia: nada fica salvo.':'Isto é só um exemplo.';
  const A=S.aportes,t=soma(A),m=Math.max(1,S.meta),p=Math.min(1,t/m),falta=Math.max(0,m-t),h=hoje(),{dias,meses:nm}=contagem(S),n=S.pessoas.length,eu=S.eu;
  $('tit').textContent=S.dest.n;$('sub').textContent=(n===1?'Só você por enquanto':n+' pessoas no cofre')+', '+falta1(dias);
  $('r-casa').textContent=S.casa.n;$('r-dest').textContent=S.dest.n;
  $('salva').hidden=!!mem||!!guardados()[ID]?.ok;
  conta($('c-tem'),t);$('c-meta').textContent='de '+brl(m)+(t?', '+Math.floor(p*100)+'% cheio':'');
  $('trilha').style.setProperty('--p',p);$('trilha').setAttribute('aria-valuenow',Math.floor(p*100));
  const cada=k=>brl(teto(falta/k/n));$('c-mes').textContent=!falta?'Porquinho cheio. Podem comprar as passagens!':dias<=0?'Faltaram '+brl(falta)+'. Se a viagem mudou, troquem a data em “Ajustes”.':n===1?nm===1?'Faltam '+brl(falta)+'.':'Guardando '+cada(nm)+' por mês, dá tempo. Com mais gente, fica menos para cada um.':nm===1?'Faltam '+brl(falta)+', '+cada(1)+' de cada um.':cada(nm)+' por mês de cada um e dá tempo.';
  porco?.muda(p);espaco();mundo?.muda({casa:[S.casa.la,S.casa.lo],destino:[S.dest.la,S.dest.lo],progresso:p});
  /* depósito novo: moedas caem; se foi de outra pessoa, diz quem */
  const ids=new Set(A.map(x=>x.id));
  if(antes!==null&&t>antes){const a=antes/m,k=[1,.5].find(k=>a<k&&t/m>=k),de=vistos?A.filter(x=>!vistos.has(x.id)&&x.p!==eu):[];porco?.chuva();if(k){setTimeout(()=>confete($('porco'),34),700);nota(k===1?'Encheu! Já dá para viajar.':'Metade do caminho!');if(k===1)mundo?.festa(12)}else if(de.length)nota(de.length===1?nome(de[0].p)+' guardou '+brl(de[0].v)+'.':de.length+' depósitos novos no cofre.')}
  antes=t;vistos=ids;

  const por=S.pessoas.map(x=>({id:x.id,v:soma(A,a=>a.p===x.id)})).sort((a,b)=>b.v-a.v),mx=Math.max(1,por[0]?.v||0);
  lista($('quem'),por,()=>el('li',{},el('span'),el('b',{className:'n'}),el('div',{className:'barra'},el('i'))),(l,{id,v})=>{const[a,b,c]=l.children;l.className=id===eu?'eu':'';a.textContent=nome(id)+(id===eu?' (você)':'');conta(b,v);c.firstChild.style.width=v/mx*100+'%';c.firstChild.style.minWidth=v?'4px':0});
  /* por mês: você embaixo, o resto do grupo em cima; tocar num mês mostra os valores */
  const k0=[h,...A.map(x=>x.d)].sort()[0],ks=[];for(let[y,mm]=k0.split('-').map(Number),i=0;i<240;i++){const k=y+'-'+p2(mm);ks.push(k);if(k>=h.slice(0,7)&&ks.length>=6)break;if(++mm>12){mm=1;y++}}
  const g=ks.slice(-12).map(id=>({id,b:soma(A,x=>x.p!==eu&&x.d.startsWith(id)),a:soma(A,x=>x.p===eu&&x.d.startsWith(id))})),tp=Math.max(1,...g.map(x=>x.a+x.b));
  const ag=g.find(x=>x.id===mesSel)||g.find(x=>x.id===h.slice(0,7))||g[g.length-1],diz=x=>{const[y,mm]=x.id.split('-');return ML[mm-1][0].toUpperCase()+ML[mm-1].slice(1)+' de '+y+': você '+brl(x.a)+', resto do grupo '+brl(x.b)};
  $('leitura').textContent=diz(ag);
  lista($('meses'),g,k=>{const b=el('button',{type:'button'},el('span',{className:'pilha'},el('i',{className:'b'}),el('i',{className:'a'})),MS[k.slice(5)-1]);const v=()=>{mesSel=k;pinta()};b.onclick=v;b.onpointerenter=e=>{if(e.pointerType==='mouse')v()};return el('li',{},b)},(l,x)=>{const b=l.firstChild,[i,j]=b.firstChild.children;b.setAttribute('aria-label',diz(x));b.setAttribute('aria-pressed',x===ag);b.offsetHeight;i.style.height=x.b/tp*100+'%';j.style.height=x.a/tp*100+'%'});
  const hs=[...A].sort((a,b)=>b.d.localeCompare(a.d)||num(b.c)-num(a.c));$('nada').hidden=hs.length>0;$('todos').hidden=hs.length<=5;$('todos').textContent=todos?'Ver menos':'Ver todos os '+hs.length;
  lista($('hist'),todos?hs:hs.slice(0,5),id=>el('li',{},el('i',{className:'cor'}),el('span',{},el('b'),el('small')),el('b'),el('button',{type:'button',className:'x',textContent:'×',onclick:async()=>{const x=S.aportes.find(x=>x.id===id);if(await faz('DELETE','/aportes/'+id))nota('Depósito apagado.',()=>faz('POST','/aportes',{v:x.v,d:x.d}))}})),(l,x)=>{const[i,s,b,z]=l.children,[y,mm,dd]=x.d.split('-');i.className='cor '+(x.p===eu?'a':'b');s.firstChild.textContent=nome(x.p);s.lastChild.textContent=+dd+' de '+ML[mm-1]+(y===h.slice(0,4)?'':' de '+y);b.textContent=brl(x.v);z.style.visibility=x.p===eu?'':'hidden';z.setAttribute('aria-label','Apagar depósito de '+brl(x.v))});
};
/* ── buscar e gravar ── */
let pedindo=false;
const busca=async()=>{const id=ID;try{const r=await fala('GET','/cofres/'+id+(S?.eu&&!mem?'?v='+S.versao:''));if(id!==ID||r.igual)return true;S=r;if(!mem&&S.eu)guardaChave(ID,{n:S.dest?.n||'Cofre novo'});pinta();return true}
  catch(e){if(id!==ID)return false;if(e.cod==='sumiu'){guardaChave(id,null);S=null;trava(e.message)}else if(!S)trava(e.message,true);return false}};
const faz=async(m,cam,b)=>{try{const r=await fala(m,'/cofres/'+ID+cam,b);await busca();return r}catch(e){if(e.cod==='fora')await busca();nota(e.message);return null}};
const trava=(s,de)=>{mostra('espera');$('tit').textContent='Cofre da Virada';$('sub').textContent='';$('fv').hidden=$('fe').hidden=true;$('espera').hidden=false;$('espera').firstElementChild.textContent=s;$('espera').lastElementChild.hidden=false;$('e-paga').hidden=true;if(de)setTimeout(()=>ID&&!S&&busca(),6000)};
setInterval(async()=>{if(!ID||mem||!S||document.hidden||pedindo)return;pedindo=true;await busca();pedindo=false},15000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ID&&S&&!mem)busca()});

/* busca de cidades: todos os municípios do Brasil, cidades do mundo e lugares famosos */
let CID=null;const cidades=()=>{if(CID||!window.CIDADES)return CID||FAMA.map(c=>({...c,k:liso(c.n),j:liso(c.r)}));const o=[],le=(s,p)=>{for(const l of s.split('\n')){const i=l.indexOf('|'),r=l.slice(0,i);for(const c of l.slice(i+1).split(';')){const[n,a,b]=c.split(','),f=n.split('*').length-1;o.push({n:n.replace(/\*/g,''),r,la:a/100,lo:b/100,p:p+f*(p?1:.6),pais:!p,f})}}};le(window.CIDADES.br,1);le(window.CIDADES.mundo,0);const perto=(a,b)=>liso(a.n)===liso(b.n)&&Math.abs(a.la-b.la)<1.5&&Math.abs(a.lo-b.lo)<1.5;CID=[...FAMA,...o.filter(c=>!FAMA.some(f=>f.n[0]===c.n[0]&&perto(f,c)))].map(c=>({...c,k:liso(c.n),j:liso(EST[c.r]||c.r)}));return CID};
const APELIDO={eua:'estados unidos',usa:'estados unidos',floripa:'florianopolis',sampa:'sao paulo',bh:'belo horizonte',noronha:'fernando de noronha'};
const procura=(q,casa)=>{const s=APELIDO[liso(q)]||liso(q);if(!s)return[];const v=[];for(const c of cidades()){const uf=c.k+' '+c.r.toLowerCase();let n=c.pais&&c.j===s&&!casa?7+c.f:c.k===s?9:c.k.startsWith(s)?6:(' '+c.k).includes(' '+s)?4:(c.k+' '+c.j).startsWith(s)||uf.startsWith(s)?6:c.pais&&c.j.startsWith(s)&&s.length>2?3+c.f*1.5:0;if(n)v.push([n+c.p,c])}return v.sort((a,b)=>b[0]-a[0]||a[1].n.length-b[1].n.length||a[1].n.localeCompare(b[1].n)).slice(0,5).map(x=>x[1])};
const rotuloDe=l=>l.n+(l.r?', '+l.r:'');
const largo=matchMedia('(min-width:860px)'),espaco=()=>{const h=$('viagem'),g=$('mundo').parentNode,sb=Math.max(0,Math.round(h.getBoundingClientRect().bottom-g.getBoundingClientRect().bottom));g.style.setProperty('--sobra',sb+'px');mundo?.area(0,vista==='pronto'?largo.matches?96:44:sb,largo.matches?Math.round($('viagem').clientWidth*5/12):0)};new ResizeObserver(()=>espaco()).observe($('viagem'));
const previa=()=>{espaco();mundo?.muda({casa:lugar.casa&&[lugar.casa.la,lugar.casa.lo],destino:lugar.dest&&[lugar.dest.la,lugar.dest.lo],progresso:0})};
const campo=q=>{const i=$('v-'+q),u=$('l-'+q);let at=-1,rs=[];
  const fecha=()=>{u.hidden=true;i.setAttribute('aria-expanded','false');i.removeAttribute('aria-activedescendant');at=-1};
  const usa=c=>{lugar[q]={n:c.n,r:c.r,la:c.la,lo:c.lo};i.value=rotuloDe(c);fecha();erro('');if(vista==='criar'){$('r-casa').textContent=lugar.casa?.n||'';$('r-dest').textContent=lugar.dest?.n||'';previa()}};
  const marca=()=>[...u.children].forEach((l,k)=>{l.setAttribute('aria-selected',k===at);if(k===at)i.setAttribute('aria-activedescendant',l.id)});
  const abre=()=>{if(!window.CIDADES)pegaMapa().then(()=>document.activeElement===i&&!lugar[q]&&abre()).catch(()=>{});rs=procura(i.value,q==='casa');at=-1;u.hidden=!i.value.trim();i.setAttribute('aria-expanded',!u.hidden);u.replaceChildren(...rs.length?rs.map((c,k)=>el('li',{role:'option',id:'o-'+q+k,onpointerdown:e=>e.preventDefault(),onclick:()=>usa(c)},el('b',{textContent:c.n}),' '+(EST[c.r]||c.r))):[el('li',{className:'nao',textContent:window.CIDADES?'Não achei. Escreva a cidade mais próxima.':'Carregando as cidades…'})])};
  i.oninput=()=>{lugar[q]=null;abre()};i.onfocus=()=>{i.select();if(vista==='criar'&&matchMedia('(hover:none)').matches)setTimeout(()=>$('cartao').scrollIntoView({block:'start'}),300)};i.onblur=()=>setTimeout(fecha,150);
  i.onkeydown=e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){if(u.hidden||!rs.length)return;e.preventDefault();at=(at+(e.key==='ArrowDown'?1:-1)+rs.length)%rs.length;marca()}else if(e.key==='Enter'&&!u.hidden&&rs.length&&!lugar[q]){e.preventDefault();usa(rs[Math.max(0,at)])}else if(e.key==='Escape'&&!u.hidden){e.preventDefault();e.stopPropagation();fecha()}};
  return{usa,garante(){if(lugar[q])return true;const r=procura(i.value,q==='casa');if(r.length&&liso(i.value)===liso(r[0].n)){usa(r[0]);return true}if(r.length)abre();return false}}};
const erro=s=>{$('erro').hidden=!s;$('erro').textContent=s};
const campos={casa:campo('casa'),dest:campo('dest')};
$('ideias').append(...IDEIAS.map(s=>el('button',{type:'button',textContent:s,onclick:()=>campos.dest.usa(procura(s)[0])})));

/* o mesmo formulário serve para criar (um passo por vez) e para mudar (tudo junto) */
const fs=[...$('fv').querySelectorAll('fieldset')];
const CHECA=[()=>campos.dest.garante()?0:['v-dest',$('v-dest').value.trim()?'Toque no lugar certo da lista.':'Escolha para onde vocês vão.'],
  ()=>campos.casa.garante()?0:['v-casa',$('v-casa').value.trim()?'Toque na cidade certa da lista.':'Escreva a cidade de onde o grupo sai.'],
  ()=>!ehDia($('v-data').value)||$('v-data').value<hoje()?['v-data','Escolha uma data daqui para a frente.']:!cent($('v-meta').value)?['v-meta','Coloque quanto a viagem vai custar.']:0,
  ()=>S||$('v-nome').value.trim()?0:['v-nome','Escreva seu nome.']];
const falhou=n=>{const e=CHECA[n]();erro(e?e[1]:'');if(e)$(e[0]).focus();return!!e};
const etapa=n=>{passo=n;const ini=!S;fs.forEach((f,i)=>f.hidden=ini?i!==n:i===3);$('bolas').hidden=!ini;[...$('bolas').children].forEach((b,i)=>b.classList.toggle('on',i<=n));$('v-ok').textContent=!ini?'Salvar viagem':n<3?'Continuar':'Criar o cofre';$('v-volta').hidden=!ini;$('v-data').min=hoje()};
const foca=i=>{if(matchMedia('(hover:hover)').matches)$(i).focus()};
const limpaForm=()=>{$('fv').reset();lugar.casa=lugar.dest=null;passo=0;erro('')};
const pegaMapa=()=>window.MAPA?Promise.resolve():pegaMapa.p||=new Promise((r,j)=>{document.head.append(el('script',{src:'/mapa.js',onload:r,onerror:()=>{pegaMapa.p=null;j()}}))});
/* com a venda aberta: primeiro a compra, depois a montagem. Fechada: cria e testa sozinho */
let rasc=null,cfgOk=Promise.resolve();
const compra=()=>{venda();historia('/');$('dq-preco').textContent=brl(CFG.preco);$('dq-erro').hidden=true;if(!$('dq').open)$('dq').showModal()};
const comeca=async()=>{if(!window.PREVIA)await cfgOk;if(CFG.vende)return compra();historia('/criar');criar()};
/* pagar: Pix aqui dentro (QR Code e copia e cola) ou cartão no site do Mercado Pago. Sem cofre aberto, a compra cria um em branco */
let pg=null;
const xErro=s=>{$('x-erro').hidden=!s;$('x-erro').textContent=s||''};
const abrePix=()=>{for(const d of['dq','dc'])if($(d).open)$(d).close();pg=null;xErro('');$('fx').hidden=false;$('x-pix').hidden=true;$('x-gera').textContent='Gerar o Pix de '+brl(CFG.preco);$('x-gera').disabled=$('x-cartao').disabled=false;if(!$('dx').open)$('dx').showModal()};
const cobra=async b=>{if(ID)return fala('POST','/cofres/'+ID+'/pagar',b);const r=await fala('POST','/comprar',{...b,origem:origem()});guardaChave(r.id,{k:r.chave,n:'Cofre novo'});if(r.pix){historia('/c/'+r.id);entra(r.id)}return r};
$('fx').onsubmit=async e=>{e.preventDefault();const m=$('x-mail').value.trim();if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m)){xErro('Confira o seu e-mail.');return $('x-mail').focus()}xErro('');const b=$('x-gera');b.disabled=true;b.textContent='Gerando…';
  try{const{pix}=await cobra({meio:'pix',email:m});pg=pix;$('fx').hidden=true;$('x-pix').hidden=false;$('x-qr').hidden=!pix.qr;if(pix.qr)$('x-qr').src='data:image/png;base64,'+pix.qr;$('x-cod').textContent=pix.copia;$('x-copia').textContent='Copiar código Pix';$('dx').scrollTop=0}
  catch(x){xErro(x.message);b.disabled=false;b.textContent='Gerar o Pix de '+brl(CFG.preco)}};
$('x-copia').onclick=async()=>{try{await navigator.clipboard.writeText(pg.copia);$('x-copia').textContent='Copiado! Agora cole no app do banco'}catch{getSelection().selectAllChildren($('x-cod'));$('x-copia').textContent='Segure o código abaixo para copiar'}};
$('x-cartao').onclick=async()=>{const b=$('x-cartao');b.disabled=true;xErro('');try{const r=await cobra({});location.href=r.ir}catch(x){xErro(x.message);b.disabled=false}};
const confere=async()=>{if(!pg||!ID||document.hidden||confere.vai)return;confere.vai=true;const p=pg,id=ID;try{const r=await fala('POST','/cofres/'+id+'/confere',{pagamento:p.pagamento});if(r.pago&&pg===p){pg=null;await busca();if(S?.pago&&S.dest)liberado();nota('Pago! Seu cofre está liberado.')}}catch{}confere.vai=false};
setInterval(confere,5000);document.addEventListener('visibilitychange',confere);
$('dq-paga').onclick=abrePix;
addEventListener('pageshow',e=>{if(e.persisted){$('x-cartao').disabled=false;if(vista==='venda')pintaMeus()}});
/* cofre comprado e ainda em branco */
const montar=()=>{const id=ID;if(S.pago){pg=null;if($('dx').open)$('dx').close();criar();rasc=id;$('sub').textContent='Pagamento confirmado! Agora é só montar a viagem.';return}
  if(vista==='espera'&&!$('e-paga').hidden)return;trava('Falta confirmar o pagamento deste cofre. Se você já pagou por Pix, espere um instante: a página abre sozinha.');$('e-paga').hidden=false;$('e-paga').textContent='Pagar '+brl(CFG.preco)};
$('e-paga').onclick=()=>pg?$('dx').showModal():abrePix();
const criar=()=>{S=ID=mem=rasc=null;$('faixa').hidden=true;limpaForm();mostra('criar');if($('fv').parentNode!==$('cartao'))$('cartao').append($('fv'));$('espera').hidden=$('fe').hidden=true;$('fv').hidden=false;$('tit').textContent='Seu cofre';$('sub').textContent='Quatro perguntas rápidas.';$('r-casa').textContent=$('r-dest').textContent='';$('v-data').value=virada();etapa(0);scrollTo({top:0,behavior:'instant'});liga3d().then(previa)};
for(const b of document.querySelectorAll('[data-criar]'))b.onclick=comeca;
const historia=u=>{try{history.pushState(null,'',u)}catch{}};
$('fv').onsubmit=async e=>{e.preventDefault();const ini=!S;if(ini&&passo<3){if(falhou(passo))return;etapa(passo+1);foca(['','v-casa','v-data','v-nome'][passo]);return}
  for(let i=0;i<4;i++)if(CHECA[i]()){if(ini)etapa(i);falhou(i);return}
  const v={casa:lugar.casa,dest:lugar.dest,data:$('v-data').value,meta:cent($('v-meta').value)},b=$('v-ok');b.disabled=true;
  if(!ini){const ok=await faz('PUT','',v);b.disabled=false;if(ok){$('dv').close();nota('Viagem salva.')}return}
  try{const nm=$('v-nome').value.trim();if(window.PREVIA){entra('previa',null,naMemoria({id:'previa',eu:'p0',dono:'p0',pago:false,versao:1,pessoas:[{id:'p0',nome:nm}],aportes:[],...v}))}
    else if(rasc){const id=rasc;ID=id;try{await fala('PUT','/cofres/'+id,{...v,nome:nm})}catch(x){ID=null;throw x}historia('/c/'+id);entra(id)}
    else{const r=await fala('POST','/cofres',{...v,nome:nm,origem:origem()});historia('/c/'+r.id);entra(r.id,r.chave)}limpaForm();setTimeout(()=>{mundo?.festa(8);nota('Seu cofre está pronto. Vamos realizar!')},900)}catch(x){erro(x.message)}b.disabled=false};
$('v-volta').onclick=()=>{erro('');if(passo)etapa(passo-1);else{historia('/');venda();scrollTo({top:0,behavior:'instant'})}};
/* de qual anúncio a pessoa veio: ?utm_source=...&utm_campaign=... Só o nome da campanha, nada sobre a pessoa */
const origem=()=>{try{return sessionStorage.getItem('origem')||''}catch{return''}};
{const q=new URLSearchParams(location.search),o=['utm_source','utm_campaign','utm_content'].map(k=>q.get(k)).filter(Boolean).join(' ');if(o)try{sessionStorage.setItem('origem',o.slice(0,60))}catch{}}

/* entrar por convite */
$('fe').onsubmit=async e=>{e.preventDefault();const n=$('e-nome').value.trim(),er=s=>{$('e-erro').hidden=!s;$('e-erro').textContent=s};if(!n){er('Escreva seu nome.');return $('e-nome').focus()}er('');const b=$('fe').querySelector('button');b.disabled=true;
  try{const r=await fala('POST','/cofres/'+ID+'/entrar',{nome:n});guardaChave(ID,{k:r.chave});await busca();scrollTo({top:0});nota('Você entrou! Marque o primeiro valor.')}catch(x){er(x.message);if(x.cod==='fechado')busca()}b.disabled=false};
const entra=(id,k,m)=>{ID=id;S=null;mem=m||null;antes=vistos=mesSel=null;todos=false;if(k)guardaChave(id,{k});if(!m){mostra('espera');$('espera').hidden=false;$('espera').firstElementChild.textContent='Abrindo o cofre…';$('espera').lastElementChild.hidden=$('e-paga').hidden=true;$('fv').hidden=$('fe').hidden=true;$('tit').textContent=$('sub').textContent=''}scrollTo({top:0,behavior:'instant'});const r=busca();liga3d().then(()=>pinta());return r};

/* entrar digitando o código */
$('fk').onsubmit=async e=>{e.preventDefault();const v=$('k-cod').value.trim(),er=s=>{$('k-erro').hidden=!s;$('k-erro').textContent=s},vai=(id,k)=>{$('k-cod').value='';er('');historia('/c/'+id);return entra(id,k)};er('');if(window.PREVIA)return er('Na prévia o código não funciona.');
  /* aceita o código sozinho, a mensagem inteira com o código dentro, o convite ou o link pessoal */
  const l=v.match(/\/c\/([\w-]{16})(?![\w-])(?:#eu=([\w-]{20,60}))?/);if(l){await vai(l[1],l[2]);if(l[2])guardaChave(l[1],{ok:1}),pinta();return}
  const c=(v.toUpperCase().match(/(?<![A-Z0-9])[A-Z2-9]{4}-[A-Z2-9]{4}(?![A-Z0-9])/)?.[0]||v.toUpperCase()).replace(/[^A-Z0-9]/g,'');if(!/^[A-Z2-9]{8}$/.test(c)){er(c?'O código tem 8 letras e números, como ABCD-2345.':'Cole o código que mandaram para você.');return $('k-cod').focus()}
  const b=$('fk').querySelector('button');b.disabled=true;try{vai((await fala('GET','/codigo/'+c)).id)}catch(x){er(x.message)}b.disabled=false};

/* chamar o grupo, guardar o acesso e pagar */
const abreLink=(tit,p,url,msg,cod)=>{$('dc-cod').hidden=!cod;$('dc-cod').lastElementChild.textContent=cod||'';$('dc-t').textContent=tit;$('dc-p').textContent=p;$('dc-link').hidden=false;$('dc-paga').hidden=$('dc-fino').hidden=true;const o=cod?'código':'link',v=cod||url;$('dc-caixa').hidden=!!cod;$('dc-url').textContent=cod?'':url;$('dc-zap').href='https://wa.me/?text='+encodeURIComponent(cod?msg:msg+' '+url);$('dc-copia').textContent='Copiar o '+o;$('dc-copia').onclick=async()=>{try{await navigator.clipboard.writeText(v);nota(cod?'Código copiado.':'Link copiado.')}catch{getSelection().selectAllChildren(cod?$('dc-cod').lastElementChild:$('dc-url'));nota('Segure o '+o+' para copiar.')}};if(!$('dc').open)$('dc').showModal()};
const base=()=>window.PREVIA?'https://seu-site/c/'+ID:location.origin+'/c/'+ID;
const cod4=c=>c.slice(0,4)+'-'+c.slice(4);
/* uma compra só: libera marcar depósitos e chamar gente. Antes de a venda abrir, dá para testar sozinho */
const aVenda=()=>CFG.vende||S.id==='previa';
const chama=()=>{
  if(S.id==='exemplo')return nota('No exemplo não dá para convidar. Crie o seu cofre.');
  if(S.pago)return abreLink('Chamar o grupo','Mande este código. A pessoa cola na página inicial do site e entra. Mande só para quem vai viajar.','','Bora para '+S.dest.n+'? Criei um cofre para a gente juntar o dinheiro da viagem. Seu código: '+cod4(S.codigo)+'. É só colar na página inicial: '+(window.PREVIA?'https://seu-site':location.origin),cod4(S.codigo));
  const vende=aVenda();$('dc-t').textContent=vende?'Libere o seu cofre':'Chame seus amigos';$('dc-cod').hidden=$('dc-link').hidden=true;$('dc-paga').hidden=$('dc-fino').hidden=!vende;$('dc-paga').textContent='Liberar por '+brl(CFG.preco);
  $('dc-p').textContent=vende?'Uma compra só libera este cofre inteiro: marque o que guardou e use sozinho ou com quantos amigos quiser. Sem mensalidade, e quem você chamar não paga.':'A compra que libera o cofre para os amigos ainda não abriu. Por enquanto, dá para testar sozinho.';$('dc').showModal()};
const liberado=()=>{if($('dx').open)$('dx').close();chama();$('dc-t').textContent='Cofre liberado!';$('dc-p').textContent='Já dá para marcar o que você guardou. Se for com amigos, mande este código: eles colam na página inicial do site e entram.'};
$('chamar').onclick=$('mais-gente').onclick=chama;
$('dc-paga').onclick=async()=>{if(!mem)return abrePix();const r=await faz('POST','/pagar');$('dc').close();if(r?.id==='previa'){liberado();nota('Prévia: pagamento de mentira.')}};
const salva=()=>{if(mem)return nota('Isto é só um exemplo.');$('dv').open&&$('dv').close();abreLink('Seu link de acesso','Este link é só seu: quem abrir entra como você. Mande para o seu próprio WhatsApp ou guarde nas notas.',base()+'#eu='+chave(),'Meu acesso ao cofre de '+S.dest.n+' (não encaminhar):');guardaChave(ID,{ok:1});$('salva').hidden=true};
for(const b of document.querySelectorAll('[data-salva]'))b.onclick=salva;
$('salva-nao').onclick=()=>{guardaChave(ID,{ok:1});$('salva').hidden=true};

/* ajustes */
const certeza=(b,txt)=>{if(b.dataset.c){delete b.dataset.c;return true}b.dataset.c=1;const o=b.textContent;b.textContent=txt;setTimeout(()=>{if(b.dataset.c){delete b.dataset.c;b.textContent=o}},5000);return false};
const muda=i=>{if(!S?.eu)return;const dono=S.eu===S.dono;$('dv-form').hidden=!dono;if(dono){$('dv-form').append($('fv'));$('fv').hidden=false;for(const q of['casa','dest']){lugar[q]=S[q];$('v-'+q).value=rotuloDe(S[q])}$('v-data').value=S.data;$('v-meta').value=edv(S.meta);erro('');etapa(0)}
  const og=dono?S.pessoas.filter(p=>p.id!==S.eu):[];$('dv-gente').hidden=!og.length;$('dv-gente').querySelector('ul').replaceChildren(...og.map(p=>{const b=el('button',{type:'button',className:'link',textContent:'Tirar'});b.setAttribute('aria-label','Tirar '+p.nome);const l=el('li',{},el('span',{textContent:p.nome}),b);b.onclick=async()=>{if(certeza(b,'Tirar mesmo?')&&await faz('DELETE','/pessoas/'+p.id))l.remove()};return l}));
  $('dv-fim-t').textContent=dono?'Apagar o cofre':'Sair do cofre';$('dv-fim-p').textContent=dono?'Some para todo mundo e não dá para desfazer.':'Seus depósitos saem da contagem do grupo.';const f=$('dv-fim');delete f.dataset.c;f.textContent=dono?'Apagar o cofre':'Sair do cofre';
  f.onclick=async()=>{if(!certeza(f,'Toque de novo para confirmar'))return;if(mem)return nota('No exemplo isso não funciona.');const id=ID;try{await fala('DELETE','/cofres/'+id+(dono?'':'/pessoas/'+S.eu));guardaChave(id,null);$('dv').close();historia('/');venda();nota(dono?'Cofre apagado.':'Você saiu do cofre.')}catch(e){nota(e.message)}};
  $('dv').showModal();$('dv').scrollTop=0;if(i&&dono)$(i).focus()};
$('dv').onclose=limpaForm;
$('mudar').onclick=()=>muda();$('r-casa').onclick=()=>muda('v-casa');$('r-dest').onclick=()=>muda('v-dest');

/* marcar o que guardei */
$('guardar').onclick=()=>{if(!S.pago&&aVenda())return chama();$('g-v').value='';$('g-dia').open=false;$('g-d').value='';$('g-d').max=hoje();$('dg').showModal();$('g-v').focus()};
$('g-chips').onclick=e=>{const b=e.target.closest('button');if(b)$('g-v').value=edv(cent($('g-v').value)+cent(b.textContent))};
$('fg').onsubmit=async e=>{e.preventDefault();const v=cent($('g-v').value),b=$('fg').querySelector('.cheio');if(!v){$('g-v').classList.remove('treme');$('g-v').offsetWidth;$('g-v').classList.add('treme');return $('g-v').focus()}
  const d=$('g-d').value;b.disabled=true;mesSel=null;$('dg').inert=true;const ok=await faz('POST','/aportes',{v,d:$('g-dia').open&&ehDia(d)&&d<=hoje()?d:hoje()});$('dg').inert=b.disabled=false;$('dg').close();if(ok)$('cofre').scrollIntoView({block:'start'})};
for(const d of document.querySelectorAll('dialog'))d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-fecha]'))d.close()});
$('todos').onclick=()=>{todos=!todos;pinta()};
$('exemplo').onclick=()=>{historia('/exemplo');entra('exemplo',null,naMemoria(exemplo()))};$('faixa').lastChild.onclick=comeca;

$('z-mais').onclick=()=>mundo?.zoom(1.7);$('z-menos').onclick=()=>mundo?.zoom(1/1.7);$('z-rota').onclick=()=>mundo?.verRota();
/* as cenas 3D entram depois dos textos; sem elas o cofre funciona igual */
const pronto=new Promise(r=>document.readyState==='complete'||document.readyState==='interactive'&&window.criaGlobo?r():addEventListener('DOMContentLoaded',r));
const sem3d=()=>document.body.classList.add('sem3d');
let l3=null;const liga3d=()=>l3||=pronto.then(async()=>{try{await pegaMapa();mundo=criaGlobo($('mundo'),{rotulos:{casa:$('r-casa'),destino:$('r-dest')},aoMexer:l=>$('z-rota').hidden=!l})}catch{if(!window.MAPA)l3=null;sem3d()}});
pronto.then(()=>{const o=new IntersectionObserver(e=>{if(!e.some(x=>x.isIntersecting))return;o.disconnect();try{porco=criaPorco($('porco'));vista==='venda'?pintaDemo():pinta()}catch{sem3d()}},{rootMargin:'300px'});o.observe($('porco'))});

/* ── endereço ── */
const rota=async()=>{const id=location.pathname.match(/^\/c\/([\w-]{16})$/)?.[1],k=new URLSearchParams(location.hash.slice(1)).get('eu'),q=new URLSearchParams(location.search);
  for(const d of document.querySelectorAll('dialog[open]'))d.close();
  if(!id)return location.pathname==='/criar'?comeca():location.pathname==='/exemplo'?entra('exemplo',null,naMemoria(exemplo())):venda();
  /* tira a chave pessoal do endereço, para ela não ir junto num print ou num link copiado */
  if(k||location.search)try{history.replaceState(null,'',location.pathname)}catch{}
  await entra(id,/^[\w-]{20,60}$/.test(k||'')?k:null);if(k)guardaChave(id,{ok:1}),pinta();
  if(q.get('payment_id')&&S?.eu&&!S.pago){nota('Conferindo o pagamento…');for(let i=0;i<6&&S&&!S.pago;i++){try{await fala('POST','/cofres/'+id+'/confere',{pagamento:q.get('payment_id')})}catch{}await busca();if(S&&!S.pago)await new Promise(r=>setTimeout(r,4000))}
    if(S?.pago&&S.dest)liberado();nota(S?.pago||rasc?'Pago! Seu cofre está liberado.':'Ainda não recebemos a confirmação. Se foi Pix, ela chega em instantes.')}};
addEventListener('popstate',rota);
if(!window.PREVIA)cfgOk=fetch('/api/config',{headers:cab()}).then(r=>r.ok?r.json():Promise.reject()).then(c=>{CFG=c;if(c.teste)nota('Modo de teste: a compra está aberta só para você, e cobra de verdade.');if(vista==='venda')venda()}).catch(()=>{});
rota();
}
