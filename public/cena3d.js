/* Cenas 3D: criaGlobo (mapa, casa, rota e avião) e criaPorco (moedas caindo).
   Precisa do three.js (global THREE) e de mapa.js. Nada aqui lê ou grava dados: o app.js chama os métodos devolvidos. */
{
const V=(x,y,z)=>new THREE.Vector3(x,y,z),TAU=Math.PI*2,rad=g=>g*Math.PI/180,gra=r=>r*180/Math.PI,lim=(v,a,b)=>Math.max(a,Math.min(b,v)),suave=(x,a,b)=>{x=lim((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const calmo=matchMedia('(prefers-reduced-motion:reduce)');
const escuro=()=>{const t=document.documentElement.dataset.theme;return t?t==='dark':matchMedia('(prefers-color-scheme:dark)').matches};
const noTema=f=>{matchMedia('(prefers-color-scheme:dark)').addEventListener('change',f);new MutationObserver(f).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})};
const ponto=(lat,lon,r=1)=>V(Math.cos(rad(lat))*Math.sin(rad(lon)),Math.sin(rad(lat)),Math.cos(rad(lat))*Math.cos(rad(lon))).multiplyScalar(r);

/* renderizador que só trabalha quando está na tela */
const palco=(cv,mede,quadro)=>{
  const r=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'high-performance'});
  r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
  let vis=false,ult=0,id=0;
  const passo=t=>{id=0;const d=Math.min(.1,(t-ult)/1000||.016);ult=t;quadro(d,t/1000);if(vis&&!document.hidden&&!calmo.matches)id=requestAnimationFrame(passo)};
  const pede=()=>{if(!id)id=requestAnimationFrame(passo)};
  const tam=()=>{const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;r.setPixelRatio(Math.min(devicePixelRatio||1,w<700?2:1.75));r.setSize(w,h,false);mede(w,h);pede()};
  const olho=new IntersectionObserver(e=>{vis=e[0].isIntersecting;if(vis)pede()});olho.observe(cv);
  const regua=new ResizeObserver(tam);regua.observe(cv);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&vis)pede()});
  noTema(pede);
  return{r,pede,tam};
};

/* reflexos de estúdio, para o mar, o vidro e o ouro brilharem */
const estudio=(r,noite)=>{
  const s=new THREE.Scene(),b=(cor,f,x,y,z,w,h)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(cor).multiplyScalar(f),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
  s.background=new THREE.Color(noite?'#2a2f7a':'#ffc2a8');
  b('#ffffff',noite?5:7,-4,5,4,4,3);b('#ffe2b0',noite?2:4,5,2,3,2,5);b('#8fa8ff',3,0,-5,1,8,5);b('#ff7f9e',3,4,1,-5,5,4);
  const p=new THREE.PMREMGenerator(r),t=p.fromScene(s,.03).texture;p.dispose();return t;
};
const mat=(cor,p={})=>new THREE.MeshStandardMaterial({color:cor,roughness:.5,...p});

/* ───────── mapa: placas de terra com contorno nítido em qualquer zoom ───────── */
const ALT=1.006;
/* cor da terra calculada ponto a ponto: manchas suaves de verde, desertos e neve sem emendas */
const DESERTO=()=>[[23,5,17],[24,20,15],[23,45,13],[31,60,10],[42,102,12],[-25,131,16],[-22,17,8],[33,-111,8],[-23.5,-68.5,5]].map(([a,b,r])=>{const p=ponto(a,b);return new THREE.Vector4(p.x,p.y,p.z,Math.cos(rad(r)))});
const pintaTerra=m=>{m.onBeforeCompile=s=>{s.uniforms.uD={value:DESERTO()};s.uniforms.uA={value:new THREE.Color('#ffd591')};s.uniforms.uN={value:new THREE.Color('#f7fbff')};
  s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
  s.fragmentShader=`varying vec3 vP;uniform vec4 uD[9];uniform vec3 uA,uN;
float gr(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ru(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(gr(i),gr(i+vec3(1,0,0)),f.x),mix(gr(i+vec3(0,1,0)),gr(i+vec3(1,1,0)),f.x),f.y),mix(mix(gr(i+vec3(0,0,1)),gr(i+vec3(1,0,1)),f.x),mix(gr(i+vec3(0,1,1)),gr(i+vec3(1,1,1)),f.x),f.y),f.z);}
`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
vec3 q=normalize(vP);float r1=ru(q*13.+7.),r2=ru(q*61.+3.),a=0.;
for(int i=0;i<9;i++)a=max(a,(dot(q,uD[i].xyz)-uD[i].w)/(1.-uD[i].w)*2.4);
diffuseColor.rgb*=.86+.2*r1+.1*r2;
diffuseColor.rgb=mix(diffuseColor.rgb,uA*(.92+.12*r2),smoothstep(.05,1.05,a+(r1-.5)*.5));
diffuseColor.rgb=mix(diffuseColor.rgb,uN,max(smoothstep(.85,.95,q.y+(r1-.5)*.05),smoothstep(.85,.9,-q.y)));`)};return m};
const fazMapa=()=>{
  const M=window.MAPA,q=M.q,dec=s=>new Int16Array(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer),A=dec(M.aneis),L=dec(M.linhas);
  const VERDES=['#43c271','#35b468','#56cb7c','#2ea860','#62d085'];
  const pos=[],nor=[],col=[],mur=[],bor=[],aneis=[];
  /* corta o contorno em quadros de 6 graus, para a placa acompanhar a curva do globo */
  const corta=(P,e,l,m)=>{const o=[];for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[j],b=P[i],da=m?a[e]>=l:a[e]<=l,db=m?b[e]>=l:b[e]<=l;if(da!==db){const t=(l-a[e])/(b[e]-a[e]);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}if(db)o.push(b)}return o};
  let k=0;M.tam.forEach((n,r)=>{
    const P=[];for(let i=0;i<n;i++,k+=2)P.push([A[k]/q,A[k+1]/q]);aneis.push(P);
    const pais=M.paises[M.cod[r]],base=new THREE.Color(pais==='BRA'?'#1fb765':VERDES[M.cod[r]%5]),h=ALT+(['LSO','SMR','VAT'].includes(pais)?.0007:0),S=6;
    const xs=P.map(p=>p[0]),ys=P.map(p=>p[1]),x0=Math.floor(Math.min(...xs)/S),x1=Math.ceil(Math.max(...xs)/S),y0=Math.floor(Math.min(...ys)/S),y1=Math.ceil(Math.max(...ys)/S);
    for(let i=x0;i<x1;i++){const F=corta(corta(P,0,i*S,true),0,(i+1)*S,false);if(F.length<3)continue;
      for(let j=y0;j<y1;j++){const C=corta(corta(F,1,j*S,true),1,(j+1)*S,false);if(C.length<3)continue;
        const v=C.map(c=>{const p=ponto(c[1],c[0]);return{p,c:base}});
        for(const t of THREE.ShapeUtils.triangulateShape(C.map(c=>new THREE.Vector2(c[0],c[1])),[])){const[a,b,d]=t,z=(C[b][0]-C[a][0])*(C[d][1]-C[a][1])-(C[d][0]-C[a][0])*(C[b][1]-C[a][1]);for(const g of z>0?[a,b,d]:[a,d,b]){const{p,c}=v[g];pos.push(p.x*h,p.y*h,p.z*h);nor.push(p.x,p.y,p.z);col.push(c.r,c.g,c.b)}}}}
    const E=P.map(p=>ponto(p[1],p[0]));for(let i=0;i<n;i++){const a=E[i],b=E[(i+1)%n];if(Math.abs(P[i][0])>179.9&&Math.abs(P[(i+1)%n][0])>179.9||P[i][1]<-89)continue;const g=(p,m)=>[p.x*m,p.y*m,p.z*m];mur.push(...g(a,.997),...g(b,.997),...g(b,h),...g(a,.997),...g(b,h),...g(a,h));bor.push(...g(a,h+.0009),...g(b,h+.0009))}
  });
  const est=[];k=0;for(const n of M.lt){let a=null;for(let i=0;i<n;i++,k+=2){const b=ponto(L[k+1]/q,L[k]/q,ALT+.0009);if(a)est.push(a.x,a.y,a.z,b.x,b.y,b.z);a=b}}
  const geo=(p,n,c)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));if(n)g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));if(c)g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return g};
  /* mar com água rasa clareando perto da costa, e um mapinha de terra firme para plantar árvores */
  const pinta=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:w<800});f(x,w,h);return[c,x]},traca=(x,w,h)=>{for(const P of aneis){x.beginPath();P.forEach((p,i)=>x[i?'lineTo':'moveTo']((p[0]+180)/360*w,(90-p[1])/180*h));x.closePath();x.fill()}};
  const[agua]=pinta(2048,1024,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#3f63ee');g.addColorStop(.5,'#2747ea');g.addColorStop(1,'#3f63ee');x.fillStyle=g;x.fillRect(0,0,w,h);x.fillStyle='#35c3e6';for(const b of[34,15,5]){x.shadowColor=b>20?'#2f86f2':'#4fdcea';x.shadowBlur=b;traca(x,w,h)}});
  const[,mx]=pinta(720,360,(x,w,h)=>{x.fillStyle='#000';x.fillRect(0,0,w,h);x.fillStyle='#fff';traca(x,w,h)}),mk=mx.getImageData(0,0,720,360).data;
  return{topo:geo(pos,nor,col),muro:geo(mur),borda:geo(bor),estados:geo(est),agua,terra:(la,lo)=>mk[(lim(Math.floor((90-la)*2),0,359)*720+((Math.floor((lo+180)*2)%720)+720)%720)*4]>128};
};

/* ───────── globo ───────── */
window.criaGlobo=(cv,{rotulos,aoMexer})=>{
  const cena=new THREE.Scene(),cam=new THREE.PerspectiveCamera(26,1,.1,40),giro=new THREE.Group();cena.add(giro);
  const ceu=new THREE.HemisphereLight('#fff','#5a6de0',1),sol=new THREE.DirectionalLight('#fff',3),contra=new THREE.DirectionalLight('#ff8fa6',1);
  sol.position.set(-2.2,2.6,3.6);contra.position.set(3,1,-2.5);sol.castShadow=true;sol.shadow.mapSize.set(2048,2048);sol.shadow.normalBias=.008;sol.shadow.radius=3;sol.shadow.camera.near=1;sol.shadow.camera.far=8;cena.add(ceu,sol,sol.target,contra);
  const mp=fazMapa(),tx=new THREE.CanvasTexture(mp.agua);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;
  const esfera=new THREE.SphereGeometry(1,128,96).rotateY(-Math.PI/2),mar=new THREE.Mesh(esfera,mat('#fff',{map:tx,roughness:.4,envMapIntensity:.4}));mar.receiveShadow=true;giro.add(mar);
  const chao=new THREE.Group();giro.add(chao);
  const topo=new THREE.Mesh(mp.topo,pintaTerra(mat('#fff',{vertexColors:true,roughness:.85,envMapIntensity:.25})));topo.receiveShadow=true;
  const muro=new THREE.Mesh(mp.muro,new THREE.MeshBasicMaterial({color:'#ffe9b8',side:2}));
  const borda=new THREE.LineSegments(mp.borda,new THREE.LineBasicMaterial({color:'#ffffff',transparent:true,opacity:.75})),ufs=new THREE.LineSegments(mp.estados,new THREE.LineBasicMaterial({color:'#ffffff',transparent:true,opacity:0}));chao.add(topo,muro,borda,ufs);
  const halo=new THREE.Mesh(new THREE.SphereGeometry(1.2,64,48),new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthWrite:false,uniforms:{c:{value:new THREE.Color()},f:{value:1}},vertexShader:'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec3 n,v;uniform vec3 c;uniform float f;void main(){float a=pow(clamp(-dot(n,v)*1.75,0.,1.),3.2);gl_FragColor=vec4(c,a*f);}'}));cena.add(halo);

  /* árvores e montanhas de brinquedo: encolhem quando o mapa chega perto */
  const uE={value:0};{
    const enc=m=>{m.onBeforeCompile=s=>{s.uniforms.uE=uE;s.vertexShader='uniform float uE;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed*=uE;')};return m};
    let s=11;const al=()=>(s=(s*16807)%2147483647)/2147483647,planta=(g,m,xs)=>{const im=new THREE.InstancedMesh(g,enc(m),xs.length),o=new THREE.Object3D();xs.forEach(([la,lo,e,c],i)=>{const n=ponto(la,lo);o.position.copy(n).multiplyScalar(ALT-.001);o.quaternion.setFromUnitVectors(V(0,1,0),n);o.rotateY(al()*6);o.scale.setScalar(e);o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,new THREE.Color(c))});im.receiveShadow=true;im.frustumCulled=false;chao.add(im)};
    const joga=(la,lo,r,n,e,cs)=>{const o=[];for(let i=0;i<n*4&&o.length<n;i++){const a=al()*TAU,d=Math.sqrt(al())*r,y=la+Math.sin(a)*d,x=lo+Math.cos(a)*d/Math.cos(rad(la));if(mp.terra(y,x))o.push([y,x,e*(.75+al()*.5),cs[al()*cs.length|0]])}return o};
    const redonda=[...joga(-5,-62,10,46,.015,['#128a50','#17a05d','#0f7a48']),...joga(0,21,8,26,.015,['#128a50','#17a05d']),...joga(1,113,5,12,.014,['#128a50','#17a05d'])],pinho=[...joga(57,-108,13,30,.016,['#1c7f63','#26936f']),...joga(60,95,22,54,.016,['#1c7f63','#26936f']),...joga(61,20,8,14,.015,['#1c7f63'])];
    const pico=[];for(const[a,b,n]of[[-48,-73,3],[-42,-71.5,4],[-36,-70,5],[-30,-69.5,5],[-23,-67.5,5],[-17,-69,6],[-11,-75,5],[-4,-78.5,4],[2,-76.5,3],[36,-106.5,6],[43,-110,6],[50,-116,6],[58,-128,5],[46,9.5,5],[42.5,44,4],[29,84,8],[33,90,8],[36,76,7],[63,13,4]])for(let i=0;i<n;i++){const y=a+(al()-.5)*5,x=b+(al()-.5)*3;if(mp.terra(y,x))pico.push([y,x,.02*(.7+al()*.6),'#fff'])}
    planta(new THREE.IcosahedronGeometry(1,1).scale(1,1.15,1).translate(0,.8,0),mat('#fff',{roughness:.9,flatShading:true,envMapIntensity:.25}),redonda);
    planta(new THREE.ConeGeometry(.75,2.1,6).translate(0,1,0),mat('#fff',{roughness:.9,flatShading:true,envMapIntensity:.25}),pinho);
    const g=new THREE.ConeGeometry(1,1.7,5,2).translate(0,.8,0).toNonIndexed(),y=g.attributes.position,c=[];for(let i=0;i<y.count;i+=3){const m=(y.getY(i)+y.getY(i+1)+y.getY(i+2))/3;for(let j=0;j<3;j++)c.push(...(m>.85?[1,1,1]:[.52,.36,.3]))}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
    planta(g,mat('#fff',{vertexColors:true,roughness:.9,flatShading:true,envMapIntensity:.25}),pico);
  }
  /* nuvens */
  const nuvens=new THREE.Group();giro.add(nuvens);const nuvemM=mat('#fff',{roughness:1,emissive:'#ffffff',emissiveIntensity:.12,envMapIntensity:.4,transparent:true});
  {const P=[];let s=7;const al=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<12;i++){const n=ponto(al()*110-55,al()*360),e=V(0,1,0).cross(n).normalize(),k=n.clone().cross(e),t=.55+al()*.5;for(let j=0;j<6;j++){const x=(j-2.5)*.032*t;P.push([n.clone().multiplyScalar(1.13).addScaledVector(e,x).addScaledVector(k,(al()-.5)*.03*t),(.036-.0042*Math.abs(j-2.5)**1.4+al()*.008)*t,n])}}
  const im=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,3),nuvemM,P.length),o=new THREE.Object3D();P.forEach(([p,r,n],i)=>{o.position.copy(p);o.quaternion.setFromUnitVectors(V(0,1,0),n);o.scale.set(r,r*.72,r);o.updateMatrix();im.setMatrixAt(i,o.matrix)});im.castShadow=true;im.frustumCulled=false;nuvens.add(im)}

  const peca=(g,m,p,pai,rot)=>{const x=new THREE.Mesh(g,m);x.position.set(...p);if(rot)x.rotation.set(...rot);x.castShadow=true;pai.add(x);return x};
  /* casa */
  const casa=new THREE.Group();giro.add(casa);
  {const b=mat('#fff'),t=mat('#e0326c'),j=mat('#ffd84d',{emissive:'#ffb52e',emissiveIntensity:.5}),az=mat('#2636b8');
  peca(new THREE.BoxGeometry(1,.8,.9),b,[0,.4,0],casa);
  const f=new THREE.Shape();f.moveTo(-.68,0);f.lineTo(0,.62);f.lineTo(.68,0);f.closePath();peca(new THREE.ExtrudeGeometry(f,{depth:1.06,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:2}),t,[0,.8,-.53],casa);
  peca(new THREE.BoxGeometry(.24,.46,.05),az,[-.2,.23,.46],casa);peca(new THREE.BoxGeometry(.24,.24,.05),j,[.24,.45,.46],casa);peca(new THREE.BoxGeometry(.16,.4,.16),b,[.32,1.25,-.15],casa)}
  /* alfinete do destino */
  const pin=new THREE.Group(),pinC=new THREE.Group();pin.add(pinC);giro.add(pin);
  {const m=mat('#e0326c',{roughness:.25}),pt=new THREE.SplineCurve([[0,0],[.1,.2],[.3,.58],[.44,.95],[.42,1.2],[.27,1.42],[0,1.5]].map(p=>new THREE.Vector2(...p))).getPoints(28);peca(new THREE.LatheGeometry(pt.map(p=>new THREE.Vector2(Math.max(0,p.x),p.y)),32),m,[0,0,0],pinC);peca(new THREE.SphereGeometry(.2,24,16),mat('#fff'),[0,1.03,.33],pinC).scale.z=.6;peca(new THREE.SphereGeometry(.2,24,16),mat('#fff'),[0,1.03,-.33],pinC).scale.z=.6}
  const onda=new THREE.Mesh(new THREE.RingGeometry(.8,1,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#ffd84d',transparent:true,depthWrite:false,side:2}));pin.add(onda);

  /* avião: bico para +z */
  const aviao=new THREE.Group(),av=new THREE.Group();aviao.add(av);giro.add(aviao);
  {const b=mat('#fff',{roughness:.22}),r=mat('#e0326c',{roughness:.3}),y=mat('#ffd84d',{roughness:.3}),z=mat('#1b1a52',{roughness:.12});
  const pf=new THREE.SplineCurve([[0,-.62],[.045,-.58],[.1,-.36],[.135,-.1],[.14,.2],[.125,.4],[.075,.54],[0,.6]].map(p=>new THREE.Vector2(...p))).getPoints(40).map(p=>new THREE.Vector2(Math.max(0,p.x),p.y));
  peca(new THREE.LatheGeometry(pf,32).rotateX(Math.PI/2),b,[0,0,0],av);
  const placa=(pts,e,m)=>{const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(...p)));return peca(new THREE.ExtrudeGeometry(s,{depth:e,bevelEnabled:true,bevelSize:.014,bevelThickness:.01,bevelSegments:3}),m,[0,0,0],av)};
  for(const k of[-1,1]){
    placa([[k*.08,.2],[k*.66,-.16],[k*.68,-.27],[k*.6,-.27],[k*.08,-.12]],.02,y).rotation.x=Math.PI/2;
    const c=placa([[k*.04,-.42],[k*.26,-.56],[k*.26,-.64],[k*.04,-.58]],.015,y);c.rotation.x=Math.PI/2;c.position.y=.05;
    peca(new THREE.CapsuleGeometry(.048,.13,6,16).rotateX(Math.PI/2),r,[k*.31,-.07,.05],av);
    for(let i=0;i<7;i++)peca(new THREE.SphereGeometry(.017,10,8),z,[k*.133,.035,.3-i*.075],av).castShadow=false;
  }
  const l=placa([[-.36,.06],[-.6,.36],[-.7,.36],[-.6,.03]],.022,r);l.rotation.y=-Math.PI/2;l.position.x=.011;
  const v=peca(new THREE.SphereGeometry(.1,20,14),z,[0,.045,.44],av);v.scale.set(.9,.55,1);v.castShadow=false}
  const rota=new THREE.Group();giro.add(rota);let comp=1,curva=null,tubo=null,pontos=null;const seg=160;
  /* linha e pontos da rota: a grossura é calculada na tela, então não engordam com o zoom */
  const uK={value:.001},fino=(cor,centro,soma)=>{const m=new THREE.MeshBasicMaterial({color:cor});m.onBeforeCompile=s=>{s.uniforms.uK=uK;s.vertexShader='uniform float uK;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nfloat rk=uK*max(.001,-(modelViewMatrix*${centro}).z);${soma}`)};return m};
  const matT=fino('#ffd84d','vec4(position,1.)','transformed+=normal*rk*1.9;'),matP=fino('#1b1a52','instanceMatrix*vec4(0.,0.,0.,1.)','transformed*=rk*2.1;');
  /* fogos */
  const FG=Array.from({length:6},()=>{const n=70,k=5,g=new THREE.BufferGeometry(),d=new Float32Array(n*k*3),a=new Float32Array(n*k);for(let i=0;i<n;i++){const y=1-2*(i+.5)/n,q=i*2.39996,s=Math.sqrt(1-y*y),v=.75+Math.random()*.4;for(let j=0;j<k;j++){d.set([Math.cos(q)*s*v,y*v,Math.sin(q)*s*v],(i*k+j)*3);a[i*k+j]=j/k}}
    g.setAttribute('position',new THREE.BufferAttribute(d,3));g.setAttribute('aK',new THREE.BufferAttribute(a,1));
    const m=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:9},c:{value:new THREE.Color()},up:{value:V(0,1,0)},r:{value:.3},z:{value:10}},vertexShader:'attribute float aK;uniform float t,r,z;uniform vec3 up;varying float a;void main(){float q=max(0.,t-aK*.16);vec3 p=position*r*(1.-exp(-3.2*q))-up*r*.42*q*q;vec4 m=modelViewMatrix*vec4(p,1.);a=(1.-smoothstep(.55,1.5,t))*(1.-aK)*step(.001,q);gl_PointSize=z*(1.-aK*.6)/-m.z;gl_Position=projectionMatrix*m;}',fragmentShader:'uniform vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5);if(d>.5||a<.01)discard;gl_FragColor=vec4(mix(c,vec3(1.),smoothstep(.3,0.,d)*.6),a*smoothstep(.5,.3,d));\n#include <colorspace_fragment>\n}'}));m.frustumCulled=false;m.visible=false;giro.add(m);return m});
  const CORES=['#ff3d7f','#ffd84d','#ffffff','#2fd3c0','#ff7a4d'];let vez=0,fila=[];
  const solta=(p,raio)=>{const f=FG[vez++%FG.length];f.position.copy(p);f.material.uniforms.up.value.copy(p).normalize();f.material.uniforms.c.value.set(CORES[Math.random()*CORES.length|0]);f.material.uniforms.r.value=raio;f.material.uniforms.t.value=0;f.visible=true};
  const est=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(Array.from({length:420},()=>[(Math.random()-.5)*26,(Math.random()-.5)*16,-9]).flat()),3)),new THREE.PointsMaterial({color:'#dfe5ff',size:2.2,sizeAttenuation:false,transparent:true,opacity:.8}));cena.add(est);

  /* câmera: olha para (cLat,cLon) com zoom z; o que a pessoa ajusta fica onde ela deixou */
  let W=1,H=1,area=[0,0,0],raio=200,base=200,cLat=-14,cLon=-52,z=1,aLat=-14,aLon=-52,aZ=1,vLat=0,vLon=0,livre=false,parado=0,nC=null,nD=null,ang=0,prog=0,alvo=0,pC=0,pD=0,agora=0;
  const tz=Math.tan(rad(13));
  const camera=()=>{const vis=Math.max(120,H-area[0]-area[1]),yc=area[0]+vis/2;base=Math.min(vis*.47,(W-area[2])*.46);raio=base*z;const inc=.12+.42*suave(z,1,3.2),p=Math.min(z,1.15),D=Math.sqrt(1+(H/2/(base*p*tz))**2),cy=yc+suave(z,.95,1.7)*raio*Math.sqrt(D*D-1)*ALT*Math.sin(inc)/(D-ALT*Math.cos(inc));
    /* depois de 1,15 a câmera para de chegar perto e usa a lente, senão ela encosta no chão e tudo distorce */
    cam.aspect=W/H;cam.zoom=z/p;cam.position.set(0,0,D);cam.near=Math.max(.02,(D-1)*.35);cam.far=D+12;cam.setViewOffset(W,H,-area[2]/2,H/2-cy,W,H);cam.updateProjectionMatrix();giro.rotation.set(lim(rad(cLat)-inc,-1.5,1.5),-rad(cLon),0);giro.updateMatrixWorld();return inc};
  /* maior zoom em que a casa e o destino aparecem inteiros, com espaço para as etiquetas */
  const zr=(la,lo)=>{const g=[cLat,cLon,z],cabe=n=>{const[x,y]=tela(n,ALT);return x>area[2]+46&&x<W-46&&y>area[0]+100&&y<H-area[1]-84&&tmp2.copy(n).applyQuaternion(giro.quaternion).z>.25};let k=24;cLat=la;cLon=lo;for(;k>.8;k*=.95){z=k;camera();cam.updateMatrixWorld();if(cabe(nC)&&cabe(nD))break}[cLat,cLon,z]=g;camera();return k},tmp2=V(0,0,0);
  const mira=(la,lo,k)=>{let d=(lo-cLon)%360;if(d>180)d-=360;if(d<-180)d+=360;aLat=la;aLon=cLon+d;aZ=k;vLat=vLon=0;P.pede()};
  const verRota=()=>{livre=false;if(nC&&nD&&ang){const m=nC.clone().add(nD).normalize();const a=gra(Math.asin(m.y)),b=gra(Math.atan2(m.x,m.z));mira(a,b,zr(a,b))}else if(nC||nD){const n=nC||nD;mira(gra(Math.asin(n.y)),gra(Math.atan2(n.x,n.z)),4)}else mira(-14,-52,1);aoMexer?.(false)};
  const refaz=()=>{for(const o of[...rota.children]){rota.remove(o);o.geometry.dispose()}curva=null;ang=nC&&nD?nC.angleTo(nD):0;if(ang<.002){ang=0}
    const poe=(g,n)=>{if(n){g.position.copy(n).multiplyScalar(ALT);g.quaternion.setFromUnitVectors(V(0,1,0),n)}};poe(casa,nC);poe(pin,nD);
    if(ang){const al=lim(ang*.36,.004,.42),s=Math.sin(ang),Q=[];for(let i=0;i<=48;i++){const t=i/48;Q.push(nC.clone().multiplyScalar(Math.sin((1-t)*ang)/s).addScaledVector(nD,Math.sin(t*ang)/s).normalize().multiplyScalar(ALT+.004*Math.min(1,ang)+al*Math.sin(Math.PI*t)**.85))}curva=new THREE.CatmullRomCurve3(Q);comp=curva.getLength();tubo=new THREE.Mesh(new THREE.TubeGeometry(curva,seg,0,8),matT);tubo.frustumCulled=false;const n=34;pontos=new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,6),matP,n);const o=new THREE.Object3D();for(let i=0;i<n;i++){o.position.copy(curva.getPointAt(1-(i+.5)/n));o.updateMatrix();pontos.setMatrixAt(i,o.matrix)}pontos.frustumCulled=false;rota.add(tubo,pontos)}
    aviao.visible=!!curva};
  const cores=()=>{const n=escuro();ceu.color.set(n?'#a8b4ff':'#fff3e6');ceu.groundColor.set(n?'#2a2a78':'#7a8cff');ceu.intensity=n?.65:1;sol.color.set(n?'#cfd8ff':'#fff2dc');sol.intensity=n?2:2.5;contra.color.set(n?'#ff6fa3':'#ff9a7a');contra.intensity=n?2.4:1.4;mar.material.color.set(n?'#a9b4f5':'#ffffff');muro.material.color.set(n?'#c9b48f':'#ffe9b8');halo.material.uniforms.c.value.set(n?'#7f95ff':'#fff1d0');halo.material.uniforms.f.value=n?.75:.8;est.visible=n;matP.color.set(n?'#ffffff':'#1b1a52');cena.environment?.dispose();cena.environment=estudio(P.r,n)};
  const tmp=V(0,0,0),X=V(0,0,0),M=new THREE.Matrix4(),Q=new THREE.Quaternion();
  const orienta=(p,f,b)=>{const u=p.clone().normalize();X.crossVectors(u,f).normalize();u.crossVectors(f,X).normalize();M.makeBasis(X,u,f);aviao.position.copy(p);aviao.quaternion.setFromRotationMatrix(M).multiply(Q.setFromAxisAngle(V(0,0,1),b))};
  const tela=(n,r)=>{tmp.copy(n).multiplyScalar(r).applyQuaternion(giro.quaternion).project(cam);return[(tmp.x+1)/2*W,(1-tmp.y)/2*H]};
  /* quanto mede um pixel da tela na altura do ponto n: mantém casa, alfinete e avião do mesmo tamanho em qualquer zoom */
  const umPx=n=>2*tz/(H*cam.zoom)*Math.max(.001,cam.position.z-tmp.copy(n).applyQuaternion(giro.quaternion).z);
  const rotulo=(e,n,alt,cima)=>{if(!n||!e.textContent){e.style.opacity=0;e.style.visibility='hidden';return}tmp.copy(n).applyQuaternion(giro.quaternion);const ve=tmp.z>.2,[x,b]=tela(n,ALT),t=tela(n,ALT+alt)[1],h=e.offsetHeight,y=cima?Math.max(2,Math.min(b,t)-10-h):Math.min(H-area[1]-h-6,Math.max(b,t)+10);const on=ve&&x>area[2]-10&&x<W+10&&b>-10&&b<H-area[1]+20;e.style.opacity=on?1:0;e.style.visibility=on?'visible':'hidden';const m=e.offsetWidth/2+8;e.style.transform=`translate(-50%,0) translate(${lim(x,area[2]+m,W-m).toFixed(1)}px,${y.toFixed(1)}px)`};
  const quadro=(d,t)=>{
    agora=t;const j=calmo.matches,f=j?1:1-Math.exp(-d*3.4);
    if(!pegos.size&&!j&&(Math.abs(vLon)+Math.abs(vLat)>.01)){aLon+=vLon*d;aLat=lim(aLat+vLat*d,-78,82);vLon*=Math.exp(-d*3);vLat*=Math.exp(-d*3)}
    const r=livre?j?1:1-Math.exp(-d*14):f;z*=Math.exp(Math.log(aZ/z)*r);cLat+=(aLat-cLat)*r;cLon+=(aLon-cLon+(livre||j?0:Math.sin(t*.4)*3/z))*r;prog+=(alvo-prog)*(j?1:1-Math.exp(-d*1.6));
    camera();const px=2*tz/(H*cam.zoom)*(cam.position.z-ALT),cresce=(v,on)=>j?+!!on:v+((on?1:0)-v)*(1-Math.exp(-d*6));pC=cresce(pC,nC);pD=cresce(pD,nD);
    /* casa, alfinete e avião têm sempre o mesmo tamanho na tela */
    const mola=v=>v+Math.sin(v*Math.PI)*.35;casa.visible=!!nC;if(nC)casa.scale.setScalar(Math.max(1e-5,19*umPx(casa.position)*mola(pC)));pin.visible=!!nD;if(nD)pin.scale.setScalar(Math.max(1e-5,23*umPx(pin.position)*mola(pD)));uK.value=2*tz/(H*cam.zoom);
    uE.value+=(Math.min(1,330*px)-uE.value)*(j?1:1-Math.exp(-d*3));ufs.material.opacity=.5*suave(z,1.25,2.4);nuvemM.opacity=1-suave(z,1.5,2.6);nuvens.visible=nuvemM.opacity>.02;nuvens.children[0].castShadow=z<1.8;nuvens.rotation.y=t*.012;
    const s=lim(1.35/z,.12,1.45);if(Math.abs(sol.shadow.camera.right-s)>s*.04){Object.assign(sol.shadow.camera,{left:-s,right:s,top:s,bottom:-s});sol.shadow.camera.updateProjectionMatrix()}const foco=z>1.3?tmp.copy(ponto(cLat,cLon)).applyQuaternion(giro.quaternion):tmp.set(0,0,0);sol.target.position.copy(foco);sol.position.set(-2.2,2.6,3.6).add(foco);
    if(curva){const q=lim(prog,.05,.95),p=curva.getPointAt(q),e=Math.min(36*umPx(p),ang*.34),g=curva.getTangentAt(q),u=p.clone().normalize();aviao.scale.setScalar(e);p.addScaledVector(u,e*(.12+Math.sin(t*1.9)*.05));orienta(p,g,Math.sin(t*1.1)*.13);tubo.geometry.setDrawRange(0,Math.floor(q*seg)*48);pontos.count=Math.max(0,Math.floor((1-q-e*.95/comp)*34))}
    pinC.position.y=.1+Math.abs(Math.sin(t*2.1))*.2;pinC.rotation.y=t*.9;const o=(t*.55)%1;onda.scale.setScalar(.3+o*1.5);onda.material.opacity=(1-o)*.9;
    fila=fila.filter(g=>{if(t<g[0])return true;solta(g[1],g[2]);return false});for(const g of FG)if(g.visible){g.material.uniforms.t.value+=d*.8;g.material.uniforms.z.value=9*Math.min(devicePixelRatio||1,2)*cam.position.z*.9;if(g.material.uniforms.t.value>1.6)g.visible=false}
    rotulo(rotulos.casa,nC,casa.scale.x*1.4,false);rotulo(rotulos.destino,nD,pin.scale.x*1.6,true);
    P.r.render(cena,cam)};
  /* gestos: um dedo gira, dois dedos aproximam, roda do mouse também */
  const pegos=new Map();let dist=0,toque=0,fixo=false,tf;const segura=()=>{fixo=true;cv.style.touchAction='none';clearTimeout(tf);tf=setTimeout(()=>{fixo=false;cv.style.touchAction='pan-y'},4000)};cv.style.touchAction='pan-y';
  const P=palco(cv,(w,h)=>{W=w;H=h;if(!livre)verRota()},quadro);cores();noTema(cores);refaz();
  const mexe=()=>{segura();if(!livre){livre=true;aLat=cLat;aLon=cLon;aZ=z;aoMexer?.(true)}P.pede()},zoom=k=>{mexe();aZ=lim(aZ*k,.8,24)};
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);pegos.set(e.pointerId,{x:e.clientX,y:e.clientY,t:performance.now(),ini:false});vLat=vLon=0;if(pegos.size===2){const[a,b]=[...pegos.values()];dist=Math.hypot(a.x-b.x,a.y-b.y)}else{const n=performance.now();if(n-toque<300)zoom(2);toque=n}});
  cv.addEventListener('pointermove',e=>{const p=pegos.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y,n=performance.now(),dt=Math.max(.008,(n-p.t)/1000);if(!p.ini){if(Math.abs(dx)+Math.abs(dy)<6)return;if(e.pointerType==='touch'&&!fixo&&pegos.size===1&&Math.abs(dy)>Math.abs(dx))return;p.ini=true}p.x=e.clientX;p.y=e.clientY;p.t=n;mexe();const k=57.3/raio/pegos.size,a=-dx*k/Math.max(.35,Math.cos(rad(cLat))),b=dy*k;aLon+=a;aLat=lim(aLat+b,-78,82);vLon=lim(a/dt,-160,160);vLat=lim(b/dt,-160,160);if(pegos.size===2){const[u,v]=[...pegos.values()],q=Math.hypot(u.x-v.x,u.y-v.y);if(dist)aZ=lim(aZ*q/dist,.8,24);dist=q;vLat=vLon=0;toque=0}});
  const larga=e=>{const p=pegos.get(e.pointerId);pegos.delete(e.pointerId);dist=0;if(p&&performance.now()-p.t>90)vLat=vLon=0;P.pede()};for(const n of['pointerup','pointercancel'])cv.addEventListener(n,larga);
  cv.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-lim(e.deltaY,-90,90)*.004))},{passive:false});
  cv.addEventListener('keydown',e=>{const k={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[1,0],ArrowDown:[-1,0]}[e.key];if(k){e.preventDefault();mexe();aLat=lim(aLat+k[0]*12/z,-78,82);aLon+=k[1]*12/z}else if(e.key==='+'||e.key==='=')zoom(1.5);else if(e.key==='-')zoom(1/1.5)});
  return{
    muda(e){const a=e.casa?ponto(e.casa[0],e.casa[1]):null,b=e.destino?ponto(e.destino[0],e.destino[1]):null,m=(x,y)=>x===y||x&&y&&x.distanceTo(y)<1e-6;alvo=lim(e.progresso||0,0,1);if(!m(a,nC)||!m(b,nD)){if(!m(a,nC))pC=0;if(!m(b,nD))pD=0;nC=a;nD=b;refaz();verRota()}P.pede()},
    foca(la,lo,k=5){livre=false;mira(la,lo,k);aoMexer?.(false)},verRota,zoom,
    /* espaço ocupado por outras coisas: em cima, embaixo e à esquerda */
    area(...a){if(a.some((v,i)=>v!==area[i])){area=a;if(!livre)verRota();P.pede()}},
    festa(n=6){if(calmo.matches||!(nD||nC))return;const b=nD||nC,e=1/z;for(let i=0;i<n;i++)fila.push([agora+i*.22,b.clone().add(V(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(.7*e)).normalize().multiplyScalar(ALT+(.2+Math.random()*.4)*e),(.24+Math.random()*.16)*e]);P.pede()}
  };
};

/* ───────── porquinho ───────── */
window.criaPorco=cv=>{
  const cena=new THREE.Scene(),cam=new THREE.PerspectiveCamera(26,1,.1,30),porco=new THREE.Group();cena.add(porco);
  const ceu=new THREE.HemisphereLight('#fff','#8fa0ff',1.1),sol=new THREE.DirectionalLight('#fff4e0',2.8);sol.position.set(-2,4,3);sol.castShadow=true;sol.shadow.mapSize.set(1024,1024);sol.shadow.radius=6;sol.shadow.normalBias=.02;Object.assign(sol.shadow.camera,{left:-2,right:2,top:2,bottom:-2,near:1,far:9});cena.add(ceu,sol);
  const tela=document.createElement('canvas');tela.width=tela.height=128;{const x=tela.getContext('2d'),g=x.createRadialGradient(64,64,4,64,64,64);g.addColorStop(0,'rgba(8,14,84,.75)');g.addColorStop(.55,'rgba(8,14,84,.4)');g.addColorStop(1,'rgba(8,14,84,0)');x.fillStyle=g;x.fillRect(0,0,128,128)}
  const sombra=new THREE.CanvasTexture(tela);sombra.colorSpace=THREE.SRGBColorSpace;
  const chao=new THREE.Mesh(new THREE.PlaneGeometry(2.9,2.3).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:sombra,transparent:true,depthWrite:false}));chao.position.set(.05,-1.13,-.05);chao.renderOrder=-1;cena.add(chao);
  const rosa=mat('#ff86a8',{roughness:.28}),forte=mat('#e8477f',{roughness:.3}),olhoM=mat('#1b1a52',{roughness:.1});
  const E=[1.12,.94,.94],corpo=new THREE.SphereGeometry(1,64,48).scale(...E);
  const vid=l=>new THREE.MeshPhysicalMaterial({color:'#ffb3c8',transparent:true,opacity:l===2?.3:.2,roughness:.04,metalness:0,clearcoat:1,envMapIntensity:1.5,side:l,depthWrite:false});
  const tras=new THREE.Mesh(corpo,vid(THREE.BackSide)),frente=new THREE.Mesh(corpo,vid(THREE.FrontSide));tras.renderOrder=1;frente.renderOrder=3;
  const borda=new THREE.Mesh(corpo,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{c:{value:new THREE.Color('#ff9dbb')}},vertexShader:'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec3 n,v;uniform vec3 c;void main(){float f=pow(1.-abs(dot(n,v)),2.);gl_FragColor=vec4(mix(c,vec3(1.),f*.35),f*.92);}'}));borda.renderOrder=4;porco.add(tras,frente,borda);
  const poe=(g,m,p,r,s)=>{const x=new THREE.Mesh(g,m);x.position.set(...p);if(r)x.rotation.set(...r);if(s)x.scale.set(...s);x.castShadow=true;porco.add(x);return x};
  poe(new THREE.CylinderGeometry(.29,.33,.24,40).rotateZ(-Math.PI/2),rosa,[1.14,-.02,0],[0,0,0],[1,1,1.12]);poe(new THREE.TorusGeometry(.27,.05,14,40).rotateY(Math.PI/2),rosa,[1.26,-.02,0],null,[1,1,1.12]);
  for(const k of[-1,1]){
    poe(new THREE.SphereGeometry(.058,16,12),forte,[1.27,0,k*.12],null,[.5,1.35,1]);
    poe(new THREE.SphereGeometry(.082,20,16),olhoM,[.86,.34,k*.42]).renderOrder=5;poe(new THREE.SphereGeometry(.026,10,8),mat('#fff',{emissive:'#ffffff'}),[.925,.385,k*.425]);
    for(const x of[-.55,.55])poe(new THREE.CapsuleGeometry(.17,.2,8,20),rosa,[x,-.86,k*.45]);
  }
  const orelha=new THREE.Shape();orelha.moveTo(-.2,0);orelha.quadraticCurveTo(-.2,.3,.04,.42);orelha.quadraticCurveTo(.24,.24,.2,0);orelha.closePath();
  const og=new THREE.ExtrudeGeometry(orelha,{depth:.05,bevelEnabled:true,bevelSize:.035,bevelThickness:.03,bevelSegments:4});
  const orelhas=[-1,1].map(k=>poe(og,rosa,[.5,.62,k*.44-.02],[k*.5,Math.PI/2-.35*k,0]));
  const rabo=new THREE.CatmullRomCurve3(Array.from({length:26},(_,i)=>V(-1.1-i*.011,.12+Math.sin(i*.52)*.09,Math.cos(i*.52)*.09-.09)));poe(new THREE.TubeGeometry(rabo,60,.036,10),rosa,[0,0,0]);
  poe(new THREE.CapsuleGeometry(.035,.36,6,12).rotateZ(Math.PI/2),olhoM,[0,.935,0],null,[1,.35,1]).renderOrder=6;

  /* moedas: de baixo para cima, em anéis que cabem na barriga */
  const L=[];for(let y=-.76,k=0;y<.6;y+=.062,k++){const R=.9*Math.sqrt(Math.max(0,1-(y/.9)**2))-.13;for(const[r,n]of[[0,1],[.29,6],[.57,12],[.82,17]]){if(r>R)break;for(let i=0;i<n;i++){const a=i/n*TAU+k*.7+r*3,j=()=>(Math.random()-.5);L.push({x:(Math.cos(a)*r+j()*.05)*1.13,z:(Math.sin(a)*r+j()*.05)*.95,y:y+j()*.03,rx:j()*.55,rz:j()*.55,ry:a,o:Math.random()})}}}
  let ini=0;for(let i=1;i<=L.length;i++)if(i===L.length||L[i].y>L[ini].y+.045){L.splice(ini,i-ini,...L.slice(ini,i).sort((a,b)=>a.o-b.o));ini=i}
  const perfil=[[0,-.026],[.112,-.026],[.12,-.036],[.142,-.036],[.15,-.028],[.15,.028],[.142,.036],[.12,.036],[.112,.026],[0,.026]].map(p=>new THREE.Vector2(...p));
  const moedas=new THREE.InstancedMesh(new THREE.LatheGeometry(perfil,28),new THREE.MeshStandardMaterial({color:'#ffc83a',metalness:.75,roughness:.26}),L.length);moedas.castShadow=moedas.receiveShadow=true;moedas.frustumCulled=false;moedas.renderOrder=2;porco.add(moedas);
  const est=L.map(()=>({t:-1,v:false}));let tem=0,quer=0,rel=0,pula=0,gy=-.55,dv=0,pega=null,W=1,H=1,largada=-9;const o=new THREE.Object3D();
  const quadro=(d,t)=>{
    if(calmo.matches){while(tem<quer)est[tem++]={t:9,v:true}}
    if(tem>quer){for(let i=quer;i<tem;i++)est[i].v=false;tem=quer}
    rel+=d;const passo=Math.min(.045,1.8/Math.max(1,quer));while(tem<quer&&rel>passo){est[tem++]={t:0,v:true};rel-=passo;if(tem%9===0)pula=1}if(tem>=quer)rel=Math.min(rel,passo);
    L.forEach((l,i)=>{const s=est[i];if(s.v)s.t+=d;if(!s.v||s.t<0)o.scale.setScalar(0);else{const T=.62,q=s.t/T,alto=2.3;let y=l.y,f=1;if(q<1){f=q*q;y=l.y+(alto-l.y)*(1-f)}else if(q<1.5){const b=(q-1)*2;y=l.y+.1*4*b*(1-b)}const k=Math.min(1,f*1.15);o.position.set(l.x*k*k,y,l.z*k*k);o.rotation.set(l.rx+(q<1?(1-q)*9:0),l.ry,l.rz+(q<1?Math.PI/2*(1-f):0));o.scale.setScalar(y>1.9?Math.max(.01,(2.3-y)/.4):1)}o.updateMatrix();moedas.setMatrixAt(i,o.matrix)});moedas.instanceMatrix.needsUpdate=true;
    pula*=Math.exp(-d*5);if(!pega){gy+=dv*d;dv*=Math.exp(-d*2.5);if(t-largada>3)gy+=(-.55-gy)*(1-Math.exp(-d*1.5))}
    const m=calmo.matches?0:1;porco.rotation.y=gy+Math.sin(t*.6)*.16*m;porco.rotation.z=Math.sin(t*1.3)*.018*m;const e=Math.sin(t*22)*pula*.035;porco.scale.set(1+e,1-e,1+e);porco.position.y=Math.abs(Math.sin(t*1.3))*.03*m+pula*.05;
    orelhas.forEach((q,i)=>q.rotation.z=Math.sin(t*2.2+i)*.05*m);
    P.r.render(cena,cam)};
  const P=palco(cv,(w,h)=>{W=w;H=h;cam.aspect=w/h;const D=Math.max(6.1,7.1/Math.min(1.3,w/h));cam.position.set(0,D*.2,D);cam.lookAt(0,-.04,0);cam.updateProjectionMatrix()},quadro);cena.environment=estudio(P.r,false);
  cv.addEventListener('pointerdown',e=>{pega={x:e.clientX,t:performance.now()};dv=0;pula=.7;cv.setPointerCapture(e.pointerId);P.pede()});
  cv.addEventListener('pointermove',e=>{if(!pega)return;const a=(e.clientX-pega.x)*.009,n=performance.now();gy+=a;dv=lim(a/Math.max(.008,(n-pega.t)/1000),-7,7);pega={x:e.clientX,t:n};P.pede()});
  for(const n of['pointerup','pointercancel'])cv.addEventListener(n,()=>{pega=null;largada=performance.now()/1000});
  return{muda(f){const n=f>0?Math.max(4,Math.round(Math.min(1,f)*L.length)):0;if(n!==quer){quer=n;P.pede()}},
    /* todo depósito derruba pelo menos algumas moedas, mesmo quando o valor é pequeno */
    chuva(n=10){for(let i=0;i<Math.min(n,tem);i++){est[tem-1-i].t=-i*.07}pula=1;P.pede()}};
};
}
