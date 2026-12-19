// 라이드룸 · 실감 3D 월드
// 실제 경로 + 실제 지형(DEM) + 실제 건물·물·도로·숲(OpenStreetMap 벡터 타일) 위에
// 지역별 풍경(나무·집 양식·돌담·다리)을 입혀 주행 화면을 만든다.
// 시점은 3인칭(내 라이더 뒤 추적 카메라)과 1인칭. 다른 라이더·차량·고스트 상대가 함께 달린다.
import * as THREE from 'three';
import {Sky} from 'three/addons/objects/Sky.js';
import {Water} from 'three/addons/objects/Water.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

/* ---------- 지역 스타일 ---------- */
const BASE={walls:['#e9e4da','#d8d0c2','#f2efe8'],roofs:['#6b6f74','#545a60'],lv:[1,3],roof:'flat',bldN:6,trees:[['broad',1]],treeN:260,ground:'#6f9a4c',sand:'#d8c9a3',dry:0,snow:99999,water:null,sun:12,haze:'#e9dcc8',rail:0,wall:null,city:0,left:0,center:'#f2f2ea',roadW:6.5,bridge:null,bridgeH:8,hills:25,cars:10};
const ST={
 jeju:{walls:['#e8e2d6','#d9d2c5','#f3efe7','#cfc6b8'],roofs:['#d9653b','#3d7ea6','#5c8a57','#c94f3d'],lv:[1,2],roof:'gable',trees:[['palm',.55],['broad',.45]],treeN:220,ground:'#7aa457',sand:'#4a4743',water:'sea',wall:'basalt',center:'#e8c337',sun:9,haze:'#f0dcc0'},
 shima:{walls:['#ecebe6','#d9d6cf','#b9b4aa'],roofs:['#4a5560','#3e4a55','#6a6f73'],lv:[1,2],roof:'gable',trees:[['pine',.5],['broad',.5]],treeN:320,water:'sea',left:1,bridge:'#e9edef',bridgeH:28,sun:14},
 tama:{trees:[['pine',.45],['broad',.55]],treeN:700,bldN:1,water:'lake',left:1,sun:18,haze:'#dfe6dc'},
 amalfi:{walls:['#f3d9a4','#f2c2b0','#f6efe1','#e8b98c','#d9e3e8'],roofs:['#c66f45','#b55f3c'],lv:[2,5],trees:[['cypress',.35],['broad',.4],['umbrella',.25]],treeN:240,ground:'#7d9551',dry:.35,water:'sea',rail:1,sun:10,haze:'#f2dcc0',bldN:10},
 ggb:{walls:['#f1ece2','#e4d6c2','#d6e1e6','#f3d7c7'],roofs:['#6b6f74','#8a5a44'],lv:[2,3],trees:[['cypress',.5],['pine',.5]],treeN:200,water:'sea',bridge:'#c0362c',bridgeH:67,rail:1,sun:11,haze:'#e7dccd'},
 vic:{walls:['#efe8da','#d6c7ad','#c9d6da'],roofs:['#5a5f66','#7a4b3a'],lv:[1,3],roof:'gable',trees:[['pine',.5],['broad',.5]],treeN:280,water:'sea',sun:13},
 brienz:{walls:['#8a5a3a','#9b6a46','#f2efe8'],roofs:['#5b4a3e','#4a3f37'],lv:[2,3],roof:'gable',trees:[['pine',.8],['broad',.2]],treeN:420,ground:'#5f9446',water:'lake',snow:2300,sun:16,haze:'#dfe8ef'},
 luzern:{walls:['#f2efe8','#e8dcc6','#9b6a46'],roofs:['#8a4a3a','#5b4a3e'],lv:[2,4],roof:'gable',trees:[['broad',.5],['pine',.5]],treeN:380,ground:'#5f9446',water:'lake',snow:2200,sun:15},
 hall:{walls:['#f2efe8','#e9d9b8','#8a5a3a'],roofs:['#4a3f37','#5b4a3e'],lv:[2,4],roof:'gable',trees:[['pine',.8],['broad',.2]],treeN:460,ground:'#5a8f45',water:'lake',snow:1900,sun:14},
 geir:{walls:['#c23b2e','#f2efe8','#e3c15a'],roofs:['#3a3a3a','#4a3f37'],lv:[1,2],roof:'gable',trees:[['pine',.7],['broad',.3]],treeN:380,ground:'#4f8a42',water:'sea',snow:1300,sun:18,haze:'#dbe6ee',bldN:3},
 bow:{trees:[['pine',1]],treeN:900,bldN:0,ground:'#5d8248',snow:2400,sun:16,haze:'#dbe6ee'},
 wak:{walls:['#efe8da','#d6dde2'],roofs:['#5a5f66'],lv:[1,2],trees:[['pine',.4],['broad',.6]],treeN:260,ground:'#7a9a4f',dry:.2,water:'lake',left:1,snow:1700,sun:13,bldN:3},
 han:{walls:['#eef0f2','#dfe3e6','#cfd5da','#e6e1d8'],roofs:['#8a9096'],lv:[12,25],trees:[['broad',1]],treeN:300,water:'lake',city:1,center:'#e8c337',bldN:8,sun:9,haze:'#efd9bf'},
 paris:{walls:['#e9dcc2','#e3d4b6','#ece2cf'],roofs:['#5f6872','#56606b'],lv:[5,7],roof:'mansard',trees:[['broad',1]],treeN:220,water:'lake',city:1,roadW:9,bldN:14,sun:10,haze:'#f0dcc2'},
 ams:{walls:['#8a3f2c','#6e3426','#a5553a','#3f3a36','#e9e2d3'],roofs:['#3a3a3a'],lv:[3,5],trees:[['broad',1]],treeN:260,water:'lake',city:1,roadW:7,bldN:16,sun:12,hills:0},
 lon:{walls:['#a65a40','#d9cdb5','#8a4a35','#efe9dd'],roofs:['#5a5f66'],lv:[3,6],trees:[['broad',1]],treeN:260,water:'lake',city:1,left:1,roadW:9,bldN:12,sun:11},
 prg:{walls:['#f1d9a6','#efe6d6','#e9c2a8','#d8e0d0','#f2e2c2'],roofs:['#b5532f','#a84a2a'],lv:[3,5],roof:'mansard',trees:[['broad',1]],treeN:220,water:'lake',city:1,bldN:12,sun:10,haze:'#f2dcc0'},
 namsan:{trees:[['broad',.7],['pine',.3]],treeN:900,bldN:1,center:'#e8c337',rail:1,sun:12},
 mallorca:{walls:['#e9d9b5','#f3ead8','#d8c29a'],roofs:['#b5683f','#9c5a38'],lv:[1,3],trees:[['umbrella',.45],['palm',.25],['cypress',.3]],treeN:200,ground:'#8f9a5a',dry:.55,sand:'#e8d6a8',water:'sea',rail:1,sun:10,haze:'#f2dcc0'},
 nyc:{walls:['#b8a48a','#8a5a44','#d9d2c5','#6e7378','#c9b79a'],roofs:['#5a5f66','#3f4448'],lv:[8,30],trees:[['broad',1]],treeN:700,water:'lake',city:1,roadW:8,bldN:10,sun:11,haze:'#e6ddd0'},
 kyoto:{walls:['#e9e4da','#8a7a66','#d9d0c0','#6b5a48'],roofs:['#4a4d52','#3c3f44'],lv:[2,4],roof:'gable',trees:[['broad',.65],['pine',.2],['cypress',.15]],treeN:300,water:'lake',city:1,roadW:6,bldN:14,sun:12,haze:'#ece3d4'},
 bruges:{walls:['#8a3f2c','#a5553a','#c9b79a','#e9e2d3','#7a3626'],roofs:['#7a3b2a','#5a4a42'],lv:[2,4],roof:'gable',trees:[['broad',1]],treeN:320,water:'lake',city:1,roadW:6,bldN:16,sun:12,hills:0},
 champs:{walls:['#e9dcc2','#e3d4b6','#ece2cf'],roofs:['#5f6872'],lv:[6,7],roof:'mansard',trees:[['broad',1]],treeN:320,city:1,roadW:14,bldN:16,sun:9,haze:'#f0dcc2'}
};
export const styleOf=id=>({...BASE,...(ST[id]||{})});

/* ---------- 유틸 ---------- */
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),sstep=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
function rng(seed){let s=Math.abs(seed)%2147483647||7;return()=>(s=s*16807%2147483647)/2147483647}
const hash2=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s)};
function vnoise(x,z){const xi=Math.floor(x),zi=Math.floor(z),u=sstep(x-xi),v=sstep(z-zi);return lerp(lerp(hash2(xi,zi),hash2(xi+1,zi),u),lerp(hash2(xi,zi+1),hash2(xi+1,zi+1),u),v)}
const fbm=(x,z)=>vnoise(x,z)*.5+vnoise(x*2.1,z*2.1)*.3+vnoise(x*4.3,z*4.3)*.2;
const col=h=>new THREE.Color(h);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const withTimeout=(p,ms)=>Promise.race([p,sleep(ms).then(()=>{throw new Error('timeout')})]);
const lon2tx=(lon,z)=>(lon+180)/360*2**z;
const lat2ty=(lat,z)=>{const r=lat*Math.PI/180;return(1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*2**z};
const ty2lat=(Y,z)=>Math.atan(Math.sinh(Math.PI*(1-2*Y/2**z)))*180/Math.PI;

/* ---------- 고도(DEM) ---------- */
class Dem{
  constructor(z){this.z=z;this.t=new Map();this.ok=0}
  async load(bb,maxTiles=40){
    let z=this.z;const cnt=z=>(Math.floor(lon2tx(bb.e,z))-Math.floor(lon2tx(bb.w,z))+1)*(Math.floor(lat2ty(bb.s,z))-Math.floor(lat2ty(bb.n,z))+1);
    while(z>6&&cnt(z)>maxTiles)z--;this.z=z;
    const x0=Math.floor(lon2tx(bb.w,z)),x1=Math.floor(lon2tx(bb.e,z)),y0=Math.floor(lat2ty(bb.n,z)),y1=Math.floor(lat2ty(bb.s,z)),J=[];
    for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)J.push(this.tile(x,y));
    await withTimeout(Promise.all(J),15000).catch(()=>{});
  }
  tile(x,y){const k=x+'/'+y;if(this.t.has(k))return this.t.get(k).p;const o={d:null};
    o.p=new Promise(res=>{const im=new Image();im.crossOrigin='anonymous';
      im.onload=()=>{try{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);const px=g.getImageData(0,0,256,256).data,d=new Float32Array(65536);for(let i=0;i<65536;i++)d[i]=px[i*4]*256+px[i*4+1]+px[i*4+2]/256-32768;o.d=d;this.ok++}catch(e){}res()};
      im.onerror=()=>res();im.src=`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${this.z}/${x}/${y}.png`});
    this.t.set(k,o);return o.p}
  px(X,Y){const tx=Math.floor(X/256),ty=Math.floor(Y/256),o=this.t.get(tx+'/'+ty);if(!o||!o.d)return 0;return o.d[(Y-ty*256)*256+(X-tx*256)]}
  h(lat,lon){const z=this.z,fx=lon2tx(lon,z)*256-.5,fy=lat2ty(lat,z)*256-.5,x=Math.floor(fx),y=Math.floor(fy),u=fx-x,v=fy-y;
    return lerp(lerp(this.px(x,y),this.px(x+1,y),u),lerp(this.px(x,y+1),this.px(x+1,y+1),u),v)}
}

/* ---------- 지도 데이터 (OpenFreeMap 벡터 타일) ---------- */
let TJ=null;
async function tileURL(){if(!TJ)TJ=fetch('https://tiles.openfreemap.org/planet').then(r=>r.json());return(await TJ).tiles[0]}
let MVT=null;
const mvtLib=()=>MVT||(MVT=Promise.all([import('https://esm.sh/@mapbox/vector-tile@2.0.3'),import('https://esm.sh/pbf@4.0.1')]).then(([a,b])=>({VectorTile:a.VectorTile,Pbf:b.default})));
async function readTile(z,x,y,want,cb){
  const [{VectorTile,Pbf},url]=await Promise.all([mvtLib(),tileURL()]);
  const r=await fetch(url.replace('{z}',z).replace('{x}',x).replace('{y}',y));if(!r.ok)return;
  const vt=new VectorTile(new Pbf(new Uint8Array(await r.arrayBuffer())));
  for(const name of want){const L=vt.layers[name];if(!L)continue;for(let f=0;f<L.length;f++){const ft=L.feature(f);
    const toLL=pt=>[ty2lat(y+pt.y/ft.extent,z),(x+pt.x/ft.extent)/2**z*360-180];cb(name,ft,toLL)}}
}
const ringSign=r=>{let A=0;for(let k=0;k<r.length-1;k++)A+=r[k].x*r[k+1].y-r[k+1].x*r[k].y;return Math.sign(A)};
/* 경로 주변 z14 타일: 건물 · 도로 · 숲/공원 · 물,  넓은 범위 z11 타일: 큰 물(호수·강·바다) */
async function fetchMapData(P,S){
  const near=new Set(),z=14;
  for(let i=0;i<P.n;i+=25){const[la,lo]=P.toLL(P.xs[i],P.zs[i]);for(const [a,b] of [[0,0],[.0016,0],[-.0016,0],[0,.0022],[0,-.0022]])near.add(Math.floor(lon2tx(lo+b,z))+'/'+Math.floor(lat2ty(la+a,z)))}
  if(near.size>70)throw new Error('too many tiles '+near.size);
  const D={b:[],roads:[],wood:[],park:[],water:[],ocean:0};
  const conv=(ring,toLL)=>ring.map(pt=>{const[la,lo]=toLL(pt);return P.toXZ(la,lo)});
  const polys=(ft,toLL)=>{const out=[];let cur=null,s0=0;for(const r of ft.loadGeometry()){if(r.length<4)continue;const s=ringSign(r);if(!s0)s0=s;const c=conv(r,toLL);if(s===s0){cur=[c];out.push(cur)}else if(cur)cur.push(c)}return out};
  const tasks=[...near].map(k=>{const[x,y]=k.split('/').map(Number);return readTile(z,x,y,['building','transportation','landcover','park','water'],(name,ft,toLL)=>{
    if(name==='building'&&ft.type===3){for(const pg of polys(ft,toLL))D.b.push({p:pg[0].slice(0,-1),h:+(ft.properties.render_height||0)})}
    else if(name==='transportation'&&ft.type===2){const c=ft.properties.class;if(['motorway','trunk','primary','secondary','tertiary','minor','service','track','path','raceway','busway'].includes(c))for(const ln of ft.loadGeometry())D.roads.push({c,brunnel:ft.properties.brunnel,l:conv(ln,toLL)})}
    else if(name==='landcover'&&ft.type===3){const c=ft.properties.class;if(c==='wood'||c==='forest')D.wood.push(...polys(ft,toLL));else if(c==='grass'||c==='farmland')D.park.push(...polys(ft,toLL))}
    else if(name==='park'&&ft.type===3)D.park.push(...polys(ft,toLL));
    else if(name==='water'&&ft.type===3&&!ft.properties.brunnel&&ft.properties.class!=='swimming_pool'){const oc=ft.properties.class==='ocean';if(oc)D.ocean++;for(const pg of polys(ft,toLL))D.water.push({oc,pg})}
  }).catch(()=>{})});
  /* 넓은 물: 경로 경계 ±3km 를 z11 로 */
  let mnx=1e9,mxx=-1e9,mnz=1e9,mxz=-1e9;for(let i=0;i<P.n;i+=5){mnx=Math.min(mnx,P.xs[i]);mxx=Math.max(mxx,P.xs[i]);mnz=Math.min(mnz,P.zs[i]);mxz=Math.max(mxz,P.zs[i])}
  const a=P.toLL(mnx-3000,mxz+3000),b=P.toLL(mxx+3000,mnz-3000),z2=11,wide=[];
  for(let x=Math.floor(lon2tx(a[1],z2));x<=Math.floor(lon2tx(b[1],z2));x++)for(let y=Math.floor(lat2ty(b[0],z2));y<=Math.floor(lat2ty(a[0],z2));y++)wide.push([x,y]);
  if(wide.length<=16)for(const [x,y] of wide)tasks.push(readTile(z2,x,y,['water'],(name,ft,toLL)=>{if(ft.type!==3||ft.properties.brunnel)return;const oc=ft.properties.class==='ocean';if(oc)D.ocean++;for(const pg of polys(ft,toLL))D.waterW=(D.waterW||[]).concat([{oc,pg}])}).catch(()=>{}));
  await Promise.all(tasks);
  if(!D.b.length&&!D.roads.length)throw new Error('no map data');
  return D;
}
/* 실제 건물 대안: Overpass */
const OVERPASS=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter'];
async function overpassBuildings(P,S){
  const step=Math.max(1,Math.floor(P.n/120)),co=[];for(let i=0;i<P.n;i+=step){const[la,lo]=P.toLL(P.xs[i],P.zs[i]);co.push(la.toFixed(5),lo.toFixed(5))}
  const q=`[out:json][timeout:40];way["building"](around:${S.city?140:110},${co.join(',')});out tags geom 2500;`;
  const one=u=>fetch(u,{method:'POST',body:'data='+encodeURIComponent(q),headers:{'Content-Type':'application/x-www-form-urlencoded'}}).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()});
  const j=await Promise.any(OVERPASS.map(one)),out=[];
  for(const e of j.elements||[]){if(!e.geometry||e.geometry.length<4)continue;const t=e.tags||{};out.push({p:e.geometry.slice(0,-1).map(g=>P.toXZ(g.lat,g.lon)),h:parseFloat(t.height)||(parseFloat(t['building:levels'])||0)*3.2||0})}
  return out;
}

/* ---------- 래스터 마스크 (물 R · 숲 G · 공원/풀밭 B) ---------- */
class Mask{
  constructor(x0,z0,x1,z1){this.res=Math.max(3,Math.max(x1-x0,z1-z0)/2600);this.x0=x0;this.z0=z0;this.w=Math.ceil((x1-x0)/this.res)+1;this.h=Math.ceil((z1-z0)/this.res)+1;
    const c=document.createElement('canvas');c.width=this.w;c.height=this.h;this.g=c.getContext('2d',{willReadFrequently:true});this.g.globalCompositeOperation='lighter'}
  fill(pg,color){const g=this.g;g.fillStyle=color;g.beginPath();for(const r of pg){r.forEach((p,i)=>{const X=(p[0]-this.x0)/this.res,Y=(p[1]-this.z0)/this.res;i?g.lineTo(X,Y):g.moveTo(X,Y)});g.closePath()}g.fill('evenodd')}
  done(){this.d=this.g.getImageData(0,0,this.w,this.h).data;this.g=null}
  at(x,z,ch){const X=Math.floor((x-this.x0)/this.res),Y=Math.floor((z-this.z0)/this.res);if(X<0||Y<0||X>=this.w||Y>=this.h)return 0;return this.d[(Y*this.w+X)*4+ch]}
}

/* ---------- 공간 색인 ---------- */
class Idx{
  constructor(xs,zs,cell){this.c=cell;this.xs=xs;this.zs=zs;this.m=new Map();for(let i=0;i<xs.length;i++){const k=this.k(Math.floor(xs[i]/cell),Math.floor(zs[i]/cell));let a=this.m.get(k);if(!a)this.m.set(k,a=[]);a.push(i)}}
  k(a,b){return a*1000003+b}
  each(x,z,R,cb){const c=this.c,cx=Math.floor(x/c),cz=Math.floor(z/c),r=Math.ceil(R/c);for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){const a=this.m.get(this.k(cx+i,cz+j));if(a)for(const q of a){const d=Math.hypot(this.xs[q]-x,this.zs[q]-z);if(d<R)cb(q,d)}}}
  near(x,z,R){const c=this.c,cx=Math.floor(x/c),cz=Math.floor(z/c),r=Math.ceil(R/c);let bd=R*R,bi=-1;
    for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){const a=this.m.get(this.k(cx+i,cz+j));if(a)for(const q of a){const dx=this.xs[q]-x,dz=this.zs[q]-z,d=dx*dx+dz*dz;if(d<bd){bd=d;bi=q}}}
    return bi<0?null:{i:bi,d:Math.sqrt(bd)}}
}

/* ---------- 텍스처 ---------- */
function canvasTex(w,h,draw,repeat=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping}t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
function speckle(g,w,h,n,a,b){for(let i=0;i<n;i++){const v=a+Math.random()*(b-a);g.fillStyle=`rgba(${v},${v},${v},${Math.random()*.5})`;g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2,1+Math.random()*2)}}
const texRoad=(center,mark=true)=>canvasTex(512,512,(g,w,h)=>{g.fillStyle='#3b3d40';g.fillRect(0,0,w,h);speckle(g,w,h,26000,30,120);
  g.fillStyle='rgba(0,0,0,.12)';g.fillRect(w*.18,0,w*.14,h);g.fillRect(w*.68,0,w*.14,h);if(!mark)return;
  g.fillStyle='#ecece4';g.fillRect(w*.035,0,w*.02,h);g.fillRect(w*.945,0,w*.02,h);
  g.fillStyle=center;if(center!=='#f2f2ea'){g.fillRect(w*.488,0,w*.01,h);g.fillRect(w*.503,0,w*.01,h)}else g.fillRect(w*.492,0,w*.016,h*.55)});
const texFacade=(kind)=>canvasTex(256,256,(g,w,h)=>{g.fillStyle='#ffffff';g.fillRect(0,0,w,h);speckle(g,w,h,6000,160,235);
  if(kind==='brick'){g.fillStyle='rgba(0,0,0,.07)';for(let y=0;y<h;y+=8){g.fillRect(0,y,w,1);for(let x=(y/8%2)*12;x<w;x+=24)g.fillRect(x,y,1,8)}}
  g.fillStyle='rgba(0,0,0,.14)';g.fillRect(0,h-12,w,4);g.fillStyle='rgba(255,255,255,.6)';g.fillRect(0,h-16,w,4);
  const gr=g.createLinearGradient(0,60,0,200);gr.addColorStop(0,'#55697d');gr.addColorStop(.45,'#a7bccd');gr.addColorStop(.5,'#3a4855');gr.addColorStop(1,'#232d36');
  g.fillStyle='rgba(0,0,0,.28)';g.fillRect(70,52,116,156);g.fillStyle=gr;g.fillRect(76,58,104,144);
  g.fillStyle='rgba(255,255,255,.9)';g.fillRect(126,58,4,144);g.fillRect(76,112,104,4);
  if(kind==='shutter'){g.fillStyle='rgba(60,90,70,.85)';g.fillRect(48,58,26,144);g.fillRect(182,58,26,144)}
  g.fillStyle='rgba(40,40,40,.75)';g.fillRect(64,200,128,6);for(let x=66;x<190;x+=8)g.fillRect(x,180,2,22)});
const texGround=()=>canvasTex(256,256,(g,w,h)=>{g.fillStyle='#bdbdbd';g.fillRect(0,0,w,h);for(let i=0;i<9000;i++){const v=140+Math.random()*115;g.fillStyle=`rgba(${v},${v},${v},.55)`;g.fillRect(Math.random()*w,Math.random()*h,1,2+Math.random()*3)}});
const texStone=()=>canvasTex(256,128,(g,w,h)=>{g.fillStyle='#2f2e2d';g.fillRect(0,0,w,h);for(let i=0;i<120;i++){const v=40+Math.random()*50;g.fillStyle=`rgb(${v},${v-2},${v-4})`;g.beginPath();g.ellipse(Math.random()*w,Math.random()*h,8+Math.random()*16,6+Math.random()*10,Math.random()*3,0,7);g.fill()}speckle(g,w,h,3000,10,90)});
const texWalk=()=>canvasTex(256,256,(g,w,h)=>{g.fillStyle='#b9b4aa';g.fillRect(0,0,w,h);g.strokeStyle='rgba(0,0,0,.18)';for(let i=0;i<=8;i++){g.beginPath();g.moveTo(0,i*32);g.lineTo(w,i*32);g.stroke();g.beginPath();g.moveTo(i*32,0);g.lineTo(i*32,h);g.stroke()}speckle(g,w,h,4000,120,220)});
function texWaterNormals(){const N=256,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),im=g.createImageData(N,N),H=new Float32Array(N*N);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let v=0;for(let o=0;o<5;o++){const f=2**o*4/N;v+=Math.sin((x*f+Math.sin(y*f*.7+o)*1.3)*3.14+o*1.7)*Math.cos((y*f+Math.cos(x*f*.6+o))*3.1)/(2**o)}H[y*N+x]=v}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const dx=H[y*N+(x+1)%N]-H[y*N+(x-1+N)%N],dy=H[((y+1)%N)*N+x]-H[((y-1+N)%N)*N+x],v=new THREE.Vector3(-dx,-dy,1.2).normalize(),i=(y*N+x)*4;im.data[i]=(v.x*.5+.5)*255;im.data[i+1]=(v.y*.5+.5)*255;im.data[i+2]=(v.z*.5+.5)*255;im.data[i+3]=255}
  g.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
/* 창문 반사: 같은 배치로 G=거칠기, B=금속성 (유리는 매끈하게 → 하늘이 비침) */
const texFacadeRM=(kind)=>canvasTex(256,256,(g,w,h)=>{g.fillStyle='rgb(0,225,0)';g.fillRect(0,0,w,h);g.fillStyle='rgb(0,34,150)';g.fillRect(76,58,50,54);g.fillRect(130,58,50,54);g.fillRect(76,116,50,86);g.fillRect(130,116,50,86)});
/* 도심 1층 상점 */
const texShop=()=>canvasTex(256,256,(g,w,h)=>{g.fillStyle='#ffffff';g.fillRect(0,0,w,h);speckle(g,w,h,5000,170,240);
  g.fillStyle='rgba(0,0,0,.55)';g.fillRect(0,34,w,22);for(let x=0;x<w;x+=32){g.fillStyle='rgba(255,255,255,.18)';g.fillRect(x,34,16,22)}
  g.fillStyle='rgba(0,0,0,.12)';g.fillRect(0,56,w,6);
  const gl=g.createLinearGradient(0,66,0,250);gl.addColorStop(0,'#2b3640');gl.addColorStop(.35,'#7f95a6');gl.addColorStop(.4,'#26313a');gl.addColorStop(1,'#141a20');
  g.fillStyle='rgba(30,30,30,.85)';g.fillRect(12,66,166,186);g.fillStyle=gl;g.fillRect(18,72,154,176);g.fillStyle='rgba(255,236,190,.35)';g.fillRect(18,190,154,58);
  g.fillStyle='rgba(30,30,30,.85)';g.fillRect(96,72,4,176);g.fillRect(190,80,56,172);g.fillStyle='#3a2c22';g.fillRect(196,86,44,166);g.fillStyle='rgba(255,255,255,.55)';g.fillRect(232,166,4,14);
  g.fillStyle='rgba(0,0,0,.35)';for(let x=30;x<150;x+=11+Math.random()*6)g.fillRect(x,10,6+Math.random()*4,14)});
const texShopRM=()=>canvasTex(256,256,(g,w,h)=>{g.fillStyle='rgb(0,225,0)';g.fillRect(0,0,w,h);g.fillStyle='rgb(0,30,160)';g.fillRect(18,72,154,176)});
/* 잎 아틀라스: 왼쪽 반 = 잎 무늬(불투명), 오른쪽 반 = 잎 뭉치(투명 가장자리) */
const texLeaf=()=>canvasTex(256,128,(g,w,h)=>{g.fillStyle='#a9a9a9';g.fillRect(0,0,128,128);
  const leaf=(x,y,s,v,a)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle=`rgb(${v},${v},${v})`;g.beginPath();g.ellipse(0,0,s,s*.48,0,0,7);g.fill();g.restore()};
  for(let i=0;i<900;i++)leaf(Math.random()*128,Math.random()*128,2+Math.random()*3,110+Math.random()*145,Math.random()*6.3);
  for(let i=0;i<700;i++){const a=Math.random()*6.28,r=Math.sqrt(Math.random())*56;leaf(192+Math.cos(a)*r,64+Math.sin(a)*r,2.4+Math.random()*3.4,100+Math.random()*155*(1-r/90),Math.random()*6.3)}},false);
const texGrass=()=>canvasTex(64,64,(g,w,h)=>{for(let i=0;i<26;i++){const x=4+Math.random()*56,v=120+Math.random()*135,bend=(Math.random()-.5)*18,hh=26+Math.random()*36;g.fillStyle=`rgb(${v},${v},${v})`;g.beginPath();g.moveTo(x-2,64);g.quadraticCurveTo(x+bend*.4,64-hh*.5,x+bend,64-hh);g.quadraticCurveTo(x+bend*.4+1,64-hh*.5,x+2,64);g.fill()}},false);
const texCloud=()=>canvasTex(256,128,(g,w,h)=>{for(let i=0;i<26;i++){const x=40+Math.random()*176,y=50+Math.random()*40,r=18+Math.random()*30,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,h)}},false);

/* ---------- 지오메트리 도우미 ---------- */
function paint(geo,hex,shade=0){const c=col(hex),n=geo.attributes.position.count,a=new Float32Array(n*3),p=geo.attributes.position;let ymin=1e9,ymax=-1e9;for(let i=0;i<n;i++){ymin=Math.min(ymin,p.getY(i));ymax=Math.max(ymax,p.getY(i))}
  for(let i=0;i<n;i++){const k=shade?1-shade+shade*((p.getY(i)-ymin)/((ymax-ymin)||1)):1;a[i*3]=c.r*k;a[i*3+1]=c.g*k;a[i*3+2]=c.b*k}geo.setAttribute('color',new THREE.BufferAttribute(a,3));return geo.index?geo.toNonIndexed():geo}
const keep=g=>{for(const k of Object.keys(g.attributes))if(!['position','normal','color','uv'].includes(k))g.deleteAttribute(k);if(!g.attributes.uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2));return g};
const uvBox=(g,u0,u1)=>{const uv=g.attributes.uv;if(uv)for(let i=0;i<uv.count;i++)uv.setX(i,u0+clamp(uv.getX(i),0,1)*(u1-u0));return g};
/* 나무: 부드러운 잎 덩어리 + 가장자리 잎 카드(투명)로 실루엣을 풍성하게 */
function treeGeo(kind){const P=[],tv=new THREE.Vector3();
  const add=(g,hex,x=0,y=0,z=0,sx=1,sy=1,sz=1,rz=0,shade=0)=>{g.scale(sx,sy,sz);g.rotateZ(rz);g.translate(x,y,z);P.push(keep(paint(g,hex,shade)))};
  const trunk=(g,hex,x,y,z,rz=0)=>add(uvBox(g,0,.03),hex,x,y,z,1,1,1,rz);
  const blob=(r,d)=>{const g=new THREE.IcosahedronGeometry(r,d),p=g.attributes.position;for(let i=0;i<p.count;i++){const k=1+(hash2(p.getX(i)*3.1,p.getY(i)*2.7+p.getZ(i))-.5)*.22;p.setXYZ(i,p.getX(i)*k,p.getY(i)*k,p.getZ(i)*k)}return uvBox(g,0,.5)};
  const cards=(x,y,z,r,hex,n,sy=1)=>{for(let k=0;k<n;k++){const g=new THREE.PlaneGeometry(r*1.25,r*1.25*Math.min(1.6,sy));uvBox(g,.5,1);
    const a=hash2(k*1.7+x,y+k)*6.28,b=(hash2(z+k,k*2.3)-.5)*1.4;g.rotateX(b);g.rotateY(a);
    tv.set(Math.cos(a*1.3+k),(hash2(k,y)-.35)*1.2,Math.sin(a*1.3+k)).normalize();g.translate(x+tv.x*r*.72,y+tv.y*r*.72*sy,z+tv.z*r*.72);
    const p=g.attributes.position,nm=g.attributes.normal;for(let i=0;i<p.count;i++){tv.set(p.getX(i)-x,(p.getY(i)-y)/sy+r*.35,p.getZ(i)-z).normalize();nm.setXYZ(i,tv.x,tv.y,tv.z)}
    P.push(keep(paint(g,hex)))}};
  if(kind==='broad'){trunk(new THREE.CylinderGeometry(.18,.3,3.6,7),'#5b4632',0,1.8);for(const [x,y,z,r] of [[0,4.8,0,2.3],[1.2,5.8,.5,1.7],[-1.1,5.4,-.6,1.7],[.3,6.6,-.4,1.5],[-.5,4.4,1.1,1.5]]){add(blob(r,2),'#557f38',x,y,z,1,1,1,0,.45);cards(x,y,z,r,'#5d8a3c',5)}}
  else if(kind==='pine'){trunk(new THREE.CylinderGeometry(.14,.26,3,6),'#4a3626',0,1.5);[[2.4,4,3.2],[1.9,3.6,5],[1.3,3,6.7],[.7,2,8.1]].forEach(([r,h,y])=>add(uvBox(new THREE.ConeGeometry(r,h,10),0,.5),'#2f5a34',0,y,0,1,1,1,0,.4))}
  else if(kind==='cypress'){trunk(new THREE.CylinderGeometry(.12,.2,1.4,6),'#4a3626',0,.7);add(blob(1,2),'#2e4f2c',0,5,0,.9,4.2,.9,0,.35);cards(0,5,0,.95,'#335a30',7,3.4)}
  else if(kind==='umbrella'){trunk(new THREE.CylinderGeometry(.16,.3,6,6),'#5b4632',0,3,0,.08);add(blob(2.6,2),'#4a6e33',.4,6.4,0,1.6,.55,1.6,0,.4);cards(.4,6.5,0,3.2,'#527a38',8,.5)}
  else if(kind==='palm'){for(let i=0;i<6;i++)trunk(new THREE.CylinderGeometry(.17,.21,1.25,7),'#7a6245',Math.sin(i*.25)*.5,.62+i*1.2,0,-.06*i);
    for(let i=0;i<12;i++){const a=i/12*Math.PI*2+hash2(i,3)*.25,len=3.4+hash2(i,7)*.8,g=new THREE.PlaneGeometry(1.1,len,2,8);uvBox(g,0,.5);g.rotateX(-Math.PI/2);g.translate(0,0,len/2);
      const p=g.attributes.position;for(let k=0;k<p.count;k++){const z=p.getZ(k),t=z/len,x=p.getX(k);p.setX(k,x*(1-t*.75));p.setY(k,.9*t-1.9*t*t*(.8+(i%3)*.15)-Math.abs(x)*.35)}
      g.rotateY(a);g.translate(1.05,7.55,0);g.computeVertexNormals();P.push(keep(paint(g,i%2?'#3d7a36':'#4f8c3e')))}
    add(uvBox(new THREE.SphereGeometry(.38,6,5),0,.03),'#6b5a32',1.05,7.4,0)}
  return mergeGeometries(P)}
/* 자동차: 옆모습을 돌출시킨 차체 + 유리 캐빈 + 지붕 */
function carGeo(){const P=[];const add=(g,hex,x=0,y=0,z=0)=>{g.translate(x,y,z);P.push(keep(paint(g,hex)))};
  const ext=(pts,depth,bevel)=>{const g=new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([a,b])=>new THREE.Vector2(a,b))),{depth,bevelEnabled:!!bevel,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:4});g.translate(0,0,-depth/2);g.rotateY(-Math.PI/2);return g};
  add(ext([[-2.12,.34],[2.1,.34],[2.2,.62],[2.05,.86],[1.1,.98],[-1.9,1.0],[-2.18,.84]],1.66,.07),'#ffffff');
  add(ext([[1.08,.98],[.42,1.4],[-1.18,1.43],[-1.86,1.0]],1.58,.02),'#1a2129');
  add(new THREE.BoxGeometry(1.5,.06,1.5),'#ffffff',0,1.45,-.38);
  for(const [x,z] of [[-.84,1.36],[.84,1.36],[-.84,-1.36],[.84,-1.36]]){const w=new THREE.CylinderGeometry(.35,.35,.26,14);w.rotateZ(Math.PI/2);add(w,'#141414',x,.35,z);const h=new THREE.CylinderGeometry(.2,.2,.27,10);h.rotateZ(Math.PI/2);add(h,'#9aa1a8',x,.35,z)}
  add(new THREE.BoxGeometry(.42,.12,.06),'#fff6d0',-.6,.72,2.2);add(new THREE.BoxGeometry(.42,.12,.06),'#fff6d0',.6,.72,2.2);
  add(new THREE.BoxGeometry(.4,.12,.06),'#c0201a',-.62,.8,-2.2);add(new THREE.BoxGeometry(.4,.12,.06),'#c0201a',.62,.8,-2.2);
  return mergeGeometries(P)}
/* 자전거 탄 사람: 크랭크에 맞춰 다리가 돌아가는 모델 (앞이 +z) */
function makeCyclist(jersey,ghost){
  const g=new THREE.Group(),mats=new Map(),Y=new THREE.Vector3(0,1,0),tv=new THREE.Vector3(),V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const M=(hex,o={})=>{const k=hex+(o.metalness||0);if(!mats.has(k))mats.set(k,new THREE.MeshStandardMaterial(ghost?{color:ghost,emissive:ghost,emissiveIntensity:.35,transparent:true,opacity:.42,depthWrite:false,roughness:.5}:{color:hex,roughness:.55,metalness:0,...o}));return mats.get(k)};
  const mesh=(geo,hex,o)=>{const m=new THREE.Mesh(geo,M(hex,o));m.castShadow=!ghost;g.add(m);return m};
  const seg=(m,a,b)=>{tv.subVectors(b,a);const L=tv.length()||1;m.position.addVectors(a,b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(Y,tv.divideScalar(L));m.scale.set(1,L,1);return m};
  const rod=(a,b,r,hex,o)=>seg(mesh(new THREE.CylinderGeometry(r,r,1,8),hex,o),a,b);
  const frame=jersey,skin='#e0ac86',dark='#1b1d20';
  for(const z of[-.5,.5]){const t=mesh(new THREE.TorusGeometry(.335,.03,8,30),dark);t.rotation.y=Math.PI/2;t.position.set(0,.36,z);
    const rim=mesh(new THREE.TorusGeometry(.3,.014,6,30),'#a7adb3',{metalness:.8});rim.rotation.y=Math.PI/2;rim.position.set(0,.36,z);
    for(let k=0;k<3;k++){const s=mesh(new THREE.BoxGeometry(.012,.58,.02),'#7d8389',{metalness:.6});s.position.set(0,.36,z);s.rotation.x=k*Math.PI/3}}
  const R=V(0,.36,-.5),F=V(0,.36,.5),BB=V(0,.3,-.04),ST=V(0,.88,-.21),HT=V(0,.86,.36),HB=V(0,.66,.42),BAR=V(0,.93,.47);
  for(const [a,b,r] of [[BB,ST,.022],[ST,HT,.02],[BB,HB,.028],[BB,R,.016],[V(0,.84,-.2),R,.014],[HB,F,.018],[HT,HB,.03],[HT,BAR,.018]])rod(a,b,r,frame,{metalness:.3});
  rod(V(-.21,.93,.47),V(.21,.93,.47),.016,dark);for(const sx of[-1,1])rod(V(.21*sx,.93,.47),V(.2*sx,.82,.55),.015,dark);
  const sad=mesh(new THREE.BoxGeometry(.13,.045,.27),dark);sad.position.set(0,.925,-.24);
  const crank=[0,1].map(()=>mesh(new THREE.BoxGeometry(.02,.17,.035),'#8d9399',{metalness:.7})),pedal=[0,1].map(()=>mesh(new THREE.BoxGeometry(.1,.02,.08),dark));
  const hipC=V(0,1.0,-.2),sh=V(0,1.39,.17);rod(hipC,sh,.15,jersey);const tor=g.children[g.children.length-1];tor.scale.x=1.25;
  const head=mesh(new THREE.SphereGeometry(.1,14,10),skin);head.position.set(0,1.52,.29);
  const hel=mesh(new THREE.SphereGeometry(.128,14,8,0,Math.PI*2,0,Math.PI/2),'#f4f4f4');hel.position.set(0,1.54,.27);hel.rotation.x=.35;
  for(const sx of[-1,1]){const s=V(.19*sx,1.37,.16),e=V(.23*sx,1.13,.33),h=V(.2*sx,.95,.5);rod(s,e,.05,jersey);rod(e,h,.04,skin)}
  const leg=[0,1].map(()=>({th:mesh(new THREE.CylinderGeometry(.078,.062,1,10),dark),sh:mesh(new THREE.CylinderGeometry(.056,.042,1,10),skin),ft:mesh(new THREE.BoxGeometry(.09,.07,.24),'#f2f2f2')}));
  const L1=.44,L2=.45,A=new THREE.Vector3(),T=new THREE.Vector3(),K=new THREE.Vector3(),u=new THREE.Vector3();
  const update=ph=>{for(let s=0;s<2;s++){const a=ph+s*Math.PI,x=(s?-.1:.1),py=BB.y-.17*Math.cos(a),pz=BB.z+.17*Math.sin(a);
      crank[s].position.set(x*.9,(BB.y+py)/2,(BB.z+pz)/2);crank[s].rotation.x=-a;pedal[s].position.set(x*1.1,py,pz);
      A.set(x,.98,-.19);T.set(x,py+.06,pz-.02);u.subVectors(T,A);const d=Math.min(u.length(),L1+L2-.002);u.normalize();
      const aa=(L1*L1-L2*L2+d*d)/(2*d),hh=Math.sqrt(Math.max(0,L1*L1-aa*aa));K.copy(A).addScaledVector(u,aa);K.y+=u.z*hh;K.z+=-u.y*hh;
      seg(leg[s].th,A,K);seg(leg[s].sh,K,T);leg[s].ft.position.set(x,py+.035,pz+.03)}};
  update(0);return{g,update}}
function lampGeo(){const P=[];const a=new THREE.CylinderGeometry(.07,.1,6.5,6);a.translate(0,3.25,0);P.push(keep(paint(a,'#3a3d40')));const b=new THREE.BoxGeometry(.1,.1,1.6);b.translate(0,6.45,.8);P.push(keep(paint(b,'#3a3d40')));return mergeGeometries(P)}

class Buf{constructor(){this.p=[];this.n=[];this.c=[];this.u=[]}
  tri(a,b,c,C,ua=[0,0],ub=[0,0],uc=[0,0],n){if(!n){const e1=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),e2=new THREE.Vector3(c[0]-a[0],c[1]-a[1],c[2]-a[2]);n=e1.cross(e2).normalize();if(n.y<-.01)n.negate()}
    for(const [p,uv] of [[a,ua],[b,ub],[c,uc]]){this.p.push(p[0],p[1],p[2]);this.n.push(n.x,n.y,n.z);this.c.push(C.r,C.g,C.b);this.u.push(uv[0],uv[1])}}
  quad(a,b,c,d,C,uv=[[0,0],[0,0],[0,0],[0,0]],n){this.tri(a,b,c,C,uv[0],uv[1],uv[2],n);this.tri(a,c,d,C,uv[0],uv[2],uv[3],n)}
  geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));return g}}

/* ---------- 경로 ---------- */
const STEP=4;
function buildPath(pts){
  const lat0=pts[0][0],lng0=pts[0][1],kx=111320*Math.cos(lat0*Math.PI/180),kz=110540;
  const toXZ=(la,lo)=>[(lo-lng0)*kx,-(la-lat0)*kz],toLL=(x,z)=>[lat0-z/kz,lng0+x/kx];
  let P=pts.map(p=>toXZ(p[0],p[1])).filter((p,i,a)=>!i||Math.hypot(p[0]-a[i-1][0],p[1]-a[i-1][1])>.5);
  const R=[P[0]];let carry=0;
  for(let i=1;i<P.length;i++){const [ax,az]=P[i-1],[bx,bz]=P[i],L=Math.hypot(bx-ax,bz-az);let d=STEP-carry;while(d<=L){R.push([ax+(bx-ax)*d/L,az+(bz-az)*d/L]);d+=STEP}carry=L-(d-STEP)}
  if(R.length<4)R.push(P[P.length-1]);
  for(let pass=0;pass<3;pass++){const Q=R.map(p=>p.slice());for(let i=2;i<R.length-2;i++){Q[i][0]=(R[i-2][0]+R[i-1][0]+R[i][0]+R[i+1][0]+R[i+2][0])/5;Q[i][1]=(R[i-2][1]+R[i-1][1]+R[i][1]+R[i+1][1]+R[i+2][1])/5}for(let i=0;i<R.length;i++)R[i]=Q[i]}
  const n=R.length,xs=new Float32Array(n),zs=new Float32Array(n),dx=new Float32Array(n),dz=new Float32Array(n);
  for(let i=0;i<n;i++){xs[i]=R[i][0];zs[i]=R[i][1]}
  for(let i=0;i<n;i++){const a=Math.max(0,i-2),b=Math.min(n-1,i+2),l=Math.hypot(xs[b]-xs[a],zs[b]-zs[a])||1;dx[i]=(xs[b]-xs[a])/l;dz[i]=(zs[b]-zs[a])/l}
  return{n,xs,zs,dx,dz,len:(n-1)*STEP,toXZ,toLL,lat0,lng0}
}
const quantile=(a,q)=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y);return s[Math.floor(clamp(q,0,1)*(s.length-1))]};

/* ---------- 메인 ---------- */
export async function createWorld(box,o){
  const msg=o.onMsg||(()=>{}),S=styleOf(o.id),rand=rng([...o.id].reduce((a,c)=>a*31+c.charCodeAt(0),7));
  const P=buildPath(o.pts),N=P.n,W=S.roadW,HW=W/2,SHO=HW+2.5;
  const mobile=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent),HQ=!mobile&&o.quality!=='low';
  const RES=HQ?28:20,FL=SHO+200/RES*1.5; // 지형 격자와, 도로보다 높아지지 않는 옆 띠 폭
  msg('3D 월드 만드는 중 · 실제 지형과 지도 받는 중…');
  let mnx=1e9,mxx=-1e9,mnz=1e9,mxz=-1e9;for(let i=0;i<N;i++){mnx=Math.min(mnx,P.xs[i]);mxx=Math.max(mxx,P.xs[i]);mnz=Math.min(mnz,P.zs[i]);mxz=Math.max(mxz,P.zs[i])}
  const bbOf=m=>{const a=P.toLL(mnx-m,mxz+m),b=P.toLL(mxx+m,mnz-m);return{s:a[0],w:a[1],n:b[0],e:b[1]}};
  const dem=new Dem(13),far=new Dem(10);
  const mapP=fetchMapData(P,S).catch(e=>{console.log('mapdata',e);return null});
  await Promise.all([dem.load(bbOf(700),40),far.load(bbOf(9000),24)]);
  const hasDem=dem.ok>0;
  const MD=await withTimeout(mapP,16000).catch(()=>null);
  const rawH=(x,z)=>{if(!hasDem)return S.hills*(fbm(x/900+3,z/900+7)-.5)*2+S.hills;const[la,lo]=P.toLL(x,z);return dem.h(la,lo)};
  const farH=(x,z)=>{if(!far.ok)return rawH(x,z);const[la,lo]=P.toLL(x,z);return far.h(la,lo)};
  const fine=new Idx(P.xs,P.zs,40);
  const cxs=[],czs=[];for(let i=0;i<N;i+=10){cxs.push(P.xs[i]);czs.push(P.zs[i])}
  const coarse=new Idx(Float32Array.from(cxs),Float32Array.from(czs),300);

  /* ---------- 물 ---------- */
  let mask=null,seaL=null,lakeL=null;const lakePolys=[];
  if(MD){mask=new Mask(mnx-700,mnz-700,mxx+700,mxz+700);
    const all=[...MD.water,...(MD.waterW||[])];
    for(const w of all){mask.fill(w.pg,w.oc?'rgb(255,0,0)':'rgb(100,0,0)');if(!w.oc)lakePolys.push(w.pg)}
    for(const pg of MD.wood)mask.fill(pg,'rgb(0,255,0)');for(const pg of MD.park)mask.fill(pg,'rgb(0,0,255)');mask.done();
    if(MD.ocean&&hasDem)seaL=0;
    if(lakePolys.length&&hasDem){const hs=[];for(const pg of lakePolys)for(const v of pg[0]){const q=coarse.near(v[0],v[1],900);if(q)hs.push(rawH(v[0],v[1]))}const l=quantile(hs,.12);if(l!=null)lakeL=l-.3}
  }else if(S.water&&hasDem){ // 지도 데이터를 못 받았을 때: 지형으로 추정
    if(S.water==='sea')seaL=0;
    else{const smp=[],cH=[];for(let i=0;i<N;i+=20){cH.push(rawH(P.xs[i],P.zs[i]));for(const o2 of [-300,-160,-80,-40,40,80,160,300])smp.push(rawH(P.xs[i]-P.dz[i]*o2,P.zs[i]+P.dx[i]*o2))}const q=quantile(smp,.03)+.6;if(q<Math.min(...cH)-1.2)lakeL=q}
  }
  const waterAt=(x,z)=>{if(mask){const r=mask.at(x,z,0);if(r>=200)return seaL??0;if(r>=60)return lakeL??seaL;return null}
    const h=rawH(x,z);if(seaL!=null&&h<seaL-.3)return seaL;if(lakeL!=null&&h<lakeL-.3)return lakeL;return null};
  const refL=lakeL??seaL;

  /* ---------- 도로 높이 · 다리 ---------- */
  const cH=new Float32Array(N),bridge=new Uint8Array(N),bwl=new Float32Array(N);
  for(let i=0;i<N;i++){cH[i]=rawH(P.xs[i],P.zs[i]);const w=waterAt(P.xs[i],P.zs[i]);if(w!=null){bridge[i]=1;bwl[i]=w}}
  for(let i=0;i<N;i++)if(bridge[i]){let j=i;while(j<N&&bridge[j])j++;if(j-i<5)for(let k=i;k<j;k++)bridge[k]=0;i=j}
  /* 터널: 지도(OSM)의 터널 도로와 겹치는 구간. 도로는 입구~출구를 곧게 잇고, 위 지형은 그대로 둔다 */
  const tun=new Uint8Array(N);
  if(MD)for(const r of MD.roads){if(r.brunnel!=='tunnel')continue;for(let k=0;k<r.l.length-1;k++){const a=r.l[k],b=r.l[k+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let t=0;t<=L;t+=3){const q=fine.near(lerp(a[0],b[0],t/(L||1)),lerp(a[1],b[1],t/(L||1)),5);if(q)tun[q.i]=1}}}
  for(let i=1;i<N;i++)if(!tun[i]&&tun[i-1]){let j=i;while(j<N&&!tun[j]&&j-i<6)j++;if(j<N&&tun[j])for(let k=i;k<j;k++)tun[k]=1;i=j}
  const tSpans=[];for(let i=0;i<N;i++)if(tun[i]){let j=i;while(j<N&&tun[j])j++;if(j-i<8){for(let k=i;k<j;k++)tun[k]=0}else{tSpans.push([i,j]);const a=cH[Math.max(0,i-2)],b=cH[Math.min(N-1,j+1)];for(let k=i;k<j;k++){bridge[k]=0;cH[k]=lerp(a,b,(k-i)/(j-i))}}i=j}
  const smooth=(a,r)=>{const o3=new Float32Array(a.length);for(let i=0;i<a.length;i++){let s=0,c=0;for(let k=-r;k<=r;k++){const j=i+k;if(j>=0&&j<a.length){s+=a[j];c++}}o3[i]=s/c}return o3};
  let rh=smooth(cH,12);
  if(bridge.some(b=>b)){const t=new Float32Array(N);for(let i=0;i<N;i++)t[i]=bridge[i]?bwl[i]+S.bridgeH:rh[i];const t2=smooth(smooth(t,30),30);for(let i=0;i<N;i++)rh[i]=Math.max(rh[i],t2[i],bridge[i]?bwl[i]+Math.min(S.bridgeH,6):-1e9)}
  if(refL!=null)for(let i=0;i<N;i++)rh[i]=Math.max(rh[i],refL+1.4);
  const groundH=(x,z,ret)=>{let h=rawH(x,z);if(hasDem)h+=(fbm(x/37,z/37)-.5)*1.2;const w=waterAt(x,z);if(w!=null)h=Math.min(h,w-1.6);
    const q=fine.near(x,z,FL+24);if(q&&tun[q.i]){h=Math.max(h,rh[q.i]+8.5)}else if(q&&!bridge[q.i]&&w==null){const r=rh[q.i]-.15;
      // 도로 옆 띠(FL)까지는 도로보다 높아지지 않게(지형 삼각형이 도로를 덮지 않도록), 그 밖은 원래 지형으로 서서히
      if(q.d<SHO)h=r;else{const band=Math.max(Math.min(h,r),r-(Math.min(q.d,FL)-SHO)*.5);h=q.d<FL?band:lerp(band,h,sstep((q.d-FL)/22))}
      // 가까이 지나는 경로의 다른 구간(굽이길·왕복)도 덮지 않도록
      fine.each(x,z,FL,(j,d)=>{if(Math.abs(j-q.i)>25&&!tun[j]&&!bridge[j])h=Math.min(h,d<SHO?rh[j]-.15:rh[j]-.15+(d-SHO)*.0)})}
    if(ret){ret.d=q?q.d:99;ret.i=q?q.i:-1;ret.w=w}return h};

  /* ---------- 장면 ---------- */
  msg('3D 월드 만드는 중 · 풍경 배치 중…');await sleep(0);
  const renderer=new THREE.WebGLRenderer({antialias:!mobile,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,HQ?1.5:1));renderer.setSize(box.clientWidth||innerWidth,box.clientHeight||innerHeight);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.62;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  box.appendChild(renderer.domElement);renderer.domElement.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block';
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(68,(box.clientWidth||innerWidth)/(box.clientHeight||innerHeight),.3,40000);
  const sky=new Sky();sky.scale.setScalar(45000);const su=sky.material.uniforms;su.turbidity.value=2.2;su.rayleigh.value=1.8;su.mieCoefficient.value=.004;su.mieDirectionalG.value=.82;
  const head0=Math.atan2(P.dx[0],-P.dz[0]),sunDir=new THREE.Vector3().setFromSphericalCoords(1,THREE.MathUtils.degToRad(90-S.sun),head0+.6);su.sunPosition.value.copy(sunDir);scene.add(sky);
  const pm=new THREE.PMREMGenerator(renderer),skyScene=new THREE.Scene(),sky2=new Sky();sky2.scale.setScalar(1000);sky2.material.uniforms.sunPosition.value.copy(sunDir);for(const k of['turbidity','rayleigh','mieCoefficient','mieDirectionalG'])sky2.material.uniforms[k].value=su[k].value;skyScene.add(sky2);
  const envRT=pm.fromScene(skyScene);scene.environment=envRT.texture;
  scene.fog=new THREE.FogExp2(S.haze,hasDem?.00006:.00014);
  scene.add(new THREE.HemisphereLight(0xcfe3ff,0x6b5a3a,.55));
  const sunL=new THREE.DirectionalLight(0xffe0b5,3.2);sunL.castShadow=true;sunL.shadow.mapSize.set(HQ?2048:1024,HQ?2048:1024);const sc=sunL.shadow.camera;sc.left=-110;sc.right=110;sc.top=110;sc.bottom=-110;sc.near=1;sc.far=900;sunL.shadow.bias=-.0004;sunL.shadow.normalBias=.4;scene.add(sunL,sunL.target);
  {const cm=new THREE.SpriteMaterial({map:texCloud(),transparent:true,depthWrite:false,fog:false,opacity:.9});const cx=(mnx+mxx)/2,cz=(mnz+mxz)/2;
    for(let i=0;i<34;i++){const s=new THREE.Sprite(cm),a=rand()*Math.PI*2,r=4000+rand()*9000;s.position.set(cx+Math.cos(a)*r,1300+rand()*1600,cz+Math.sin(a)*r);s.scale.set(2600+rand()*2600,900+rand()*700,1);scene.add(s)}}
  /* 지형 */
  const groundMat=new THREE.MeshStandardMaterial({vertexColors:true,map:texGround(),roughness:.95,metalness:0});
  const cGrass=col(S.ground),cDry=col('#b59f6b'),cSand=col(S.sand),cRock=col('#7a756c'),cSnow=col('#f4f6f8'),cGravel=col('#8b8478'),cWood=col('#3f5f2e'),cPark=col('#6fa04a'),cUrban=col('#9a958b'),tmp=new THREE.Color();
  const colorAt=(h,ny,d,x,z,out)=>{const v=fbm(x/60,z/60);out.copy(cGrass).lerp(cDry,clamp(S.dry+(v-.5)*.8,0,1)).multiplyScalar(.82+v*.35);
    if(mask&&mask.at(x,z,1)>100)out.lerp(cWood,.7);else if(mask&&mask.at(x,z,2)>100)out.lerp(cPark,.5);else if(S.city&&d>SHO+3)out.copy(cUrban).multiplyScalar(.85+v*.25);
    if(refL!=null&&h<refL+1.8&&d>SHO)out.lerp(cSand,sstep((refL+1.8-h)/1.2));
    const sl=1-ny;if(sl>.28)out.lerp(cRock,sstep((sl-.28)/.25));
    if(h>S.snow-150)out.lerp(cSnow,sstep((h-S.snow+150)/250)*(ny>.55?1:.3));
    if(d<SHO+1.5)out.lerp(cGravel,.85)};
  {const CH=200,chunks=new Set();for(let i=0;i<N;i+=12){const cx=Math.floor(P.xs[i]/CH),cz=Math.floor(P.zs[i]/CH);for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){if(Math.hypot((cx+a+.5)*CH-P.xs[i],(cz+b+.5)*CH-P.zs[i])<460)chunks.add((cx+a)+','+(cz+b))}}
    const geos=[];const ret={};
    for(const key of chunks){const [cx,cz]=key.split(',').map(Number),g=new THREE.PlaneGeometry(CH,CH,RES,RES);g.rotateX(-Math.PI/2);g.translate((cx+.5)*CH,0,(cz+.5)*CH);
      const p=g.attributes.position,dd=new Float32Array(p.count);for(let i=0;i<p.count;i++){p.setY(i,groundH(p.getX(i),p.getZ(i),ret));dd[i]=ret.d}
      g.computeVertexNormals();const nm=g.attributes.normal,cc=new Float32Array(p.count*3),uv=g.attributes.uv;
      for(let i=0;i<p.count;i++){colorAt(p.getY(i),nm.getY(i),dd[i],p.getX(i),p.getZ(i),tmp);cc[i*3]=tmp.r;cc[i*3+1]=tmp.g;cc[i*3+2]=tmp.b;uv.setXY(i,p.getX(i)/7,p.getZ(i)/7)}
      g.setAttribute('color',new THREE.BufferAttribute(cc,3));geos.push(g)}
    const m=new THREE.Mesh(mergeGeometries(geos),groundMat);m.receiveShadow=true;scene.add(m);
    const FR=150,fw=Math.max(mxx-mnx,mxz-mnz)+18000,fg=new THREE.PlaneGeometry(fw,fw,FR,FR);fg.rotateX(-Math.PI/2);fg.translate((mnx+mxx)/2,0,(mnz+mxz)/2);
    const fp=fg.attributes.position;for(let i=0;i<fp.count;i++){const x=fp.getX(i),z=fp.getZ(i),q=coarse.near(x,z,1100);let h=farH(x,z);const w=mask?waterAt(x,z):null;if(w!=null)h=Math.min(h,w-2);if(q&&q.d<1000){h-=8+(1000-q.d)*.04;if(q.d<800)h=Math.min(h,rh[Math.min(N-1,q.i*10)]-30-(800-q.d)*.15)}fp.setY(i,h)}
    fg.computeVertexNormals();const fn=fg.attributes.normal,fc=new Float32Array(fp.count*3),fu=fg.attributes.uv;
    for(let i=0;i<fp.count;i++){colorAt(fp.getY(i),fn.getY(i),99,fp.getX(i),fp.getZ(i),tmp);tmp.multiplyScalar(.92);fc[i*3]=tmp.r;fc[i*3+1]=tmp.g;fc[i*3+2]=tmp.b;fu.setXY(i,fp.getX(i)/40,fp.getZ(i)/40)}
    fg.setAttribute('color',new THREE.BufferAttribute(fc,3));scene.add(new THREE.Mesh(fg,groundMat))}
  /* 물 표면 */
  const waters=[];const wn=texWaterNormals();
  const mkWater=(geo,y,colr,reflect)=>{let m;if(reflect&&HQ){m=new Water(geo,{textureWidth:512,textureHeight:512,waterNormals:wn,sunDirection:sunDir.clone(),sunColor:0xfff1d6,waterColor:colr,distortionScale:2.2,fog:true});m.material.uniforms.size.value=2.2}
    else m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:colr,roughness:.06,metalness:.55,envMapIntensity:1.3}));m.rotation.x=-Math.PI/2;m.position.y=y;scene.add(m);waters.push(m)};
  if(seaL!=null){const g=new THREE.PlaneGeometry(80000,80000);g.translate((mnx+mxx)/2,-(mnz+mxz)/2,0);mkWater(g,seaL,0x0b4f6c,true)}
  if(lakeL!=null){if(lakePolys.length){const shapes=[];for(const pg of lakePolys){const sh=new THREE.Shape(pg[0].map(v=>new THREE.Vector2(v[0],-v[1])));for(const h of pg.slice(1))sh.holes.push(new THREE.Path(h.map(v=>new THREE.Vector2(v[0],-v[1]))));shapes.push(sh)}
      try{mkWater(new THREE.ShapeGeometry(shapes),lakeL,0x1d5a5e,seaL==null)}catch(e){console.log(e)}}
    else{const g=new THREE.PlaneGeometry(80000,80000);g.translate((mnx+mxx)/2,-(mnz+mxz)/2,0);mkWater(g,lakeL,0x1d5a5e,seaL==null)}}
  /* 주변 도로망 (실제 도로) */
  if(MD&&MD.roads.length){const WD={motorway:12,trunk:11,primary:10,secondary:9,tertiary:8,minor:6,service:4,busway:6,raceway:8,track:3,path:2},nb=new Buf(),pb=new Buf(),cw=col('#ffffff');
    for(const r of MD.roads){if(r.brunnel==='tunnel')continue;const w=(WD[r.c]||5)/2,isP=r.c==='path'||r.c==='track',B=isP?pb:nb;
      for(let k=0;k<r.l.length-1;k++){const a=r.l[k],b=r.l[k+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.5)continue;const qa=fine.near(a[0],a[1],260),qb=fine.near(b[0],b[1],260);if(!qa&&!qb)continue;
        if(qa&&qb&&qa.d<HW+2&&qb.d<HW+2)continue; // 주행 도로와 겹치는 구간
        const n=Math.max(1,Math.ceil(L/8)),ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L,nx=-uz*w,nz=ux*w;
        for(let s=0;s<n;s++){const t0=s/n,t1=(s+1)/n,x0=lerp(a[0],b[0],t0),z0=lerp(a[1],b[1],t0),x1=lerp(a[0],b[0],t1),z1=lerp(a[1],b[1],t1);
          if(waterAt(x0,z0)!=null||waterAt(x1,z1)!=null)continue;const y0=groundH(x0,z0)+.05,y1=groundH(x1,z1)+.05,v0=t0*L/10,v1=t1*L/10;
          B.quad([x0-nx,y0,z0-nz],[x0+nx,y0,z0+nz],[x1+nx,y1,z1+nz],[x1-nx,y1,z1-nz],cw,[[0,v0],[1,v0],[1,v1],[0,v1]],new THREE.Vector3(0,1,0))}}}
    const mk=(B,mat)=>{if(!B.p.length)return;const m=new THREE.Mesh(B.geo(),mat);m.receiveShadow=true;scene.add(m)};
    mk(nb,new THREE.MeshStandardMaterial({map:texRoad('#f2f2ea',false),vertexColors:true,roughness:.85,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
    mk(pb,new THREE.MeshStandardMaterial({color:S.city?0xb9b3a6:0xa89a7c,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}))}
  /* 주행 도로 */
  {const road=new Buf(),C=col('#ffffff');let v=0;
    for(let i=0;i<N-1;i++){const L=(i,o)=>[P.xs[i]-P.dz[i]*o,rh[i]+.08,P.zs[i]+P.dx[i]*o],v2=v+STEP/12;road.quad(L(i,-HW),L(i,HW),L(i+1,HW),L(i+1,-HW),C,[[0,v],[1,v],[1,v2],[0,v2]],new THREE.Vector3(0,1,0));v=v2}
    const m=new THREE.Mesh(road.geo(),new THREE.MeshStandardMaterial({map:texRoad(S.center),roughness:.8,metalness:0,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));m.receiveShadow=true;scene.add(m);
    if(S.city){const wb=new Buf(),cw=col('#ffffff'),ck=col('#9a958c');let u=0;for(const sd of[-1,1])for(let i=0;i<N-1;i++){if(bridge[i])continue;const L=(i,o,y)=>[P.xs[i]-P.dz[i]*o*sd,rh[i]+y,P.zs[i]+P.dx[i]*o*sd];const u2=u+STEP/8;
      wb.quad(L(i,HW,.18),L(i,HW+3.5,.18),L(i+1,HW+3.5,.18),L(i+1,HW,.18),cw,[[0,u],[.44,u],[.44,u2],[0,u2]]);wb.quad(L(i,HW,0),L(i,HW,.18),L(i+1,HW,.18),L(i+1,HW,0),ck);u=u2}
      const wm=new THREE.Mesh(wb.geo(),new THREE.MeshStandardMaterial({map:texWalk(),vertexColors:true,roughness:.9,side:THREE.DoubleSide}));wm.receiveShadow=true;scene.add(wm)}
    const rail=new Buf(),stone=new Buf(),cr=col('#b9bec4'),cs=col('#ffffff');
    for(const sd of[-1,1])for(let i=0;i<N-1;i++){if(tun[i]||tun[i+1])continue;const o4=(i,off)=>[P.xs[i]-P.dz[i]*off*sd,P.zs[i]+P.dx[i]*off*sd];
      const side12=o4(i,12),drop=rh[i]-Math.min(rawH(...side12),waterAt(...side12)??1e9)>2.5;
      if(bridge[i]||(S.rail&&drop)){const[a,b2]=o4(i,HW+.4),[c,d]=o4(i+1,HW+.4);rail.quad([a,rh[i]+.45,b2],[c,rh[i+1]+.45,d],[c,rh[i+1]+1.05,d],[a,rh[i]+1.05,b2],cr)}
      else if(S.wall==='basalt'&&!drop&&(i%90)<70){const off=HW+4,[a,b2]=o4(i,off),[c,d]=o4(i+1,off),ga=groundH(a,b2),gc=groundH(c,d),u=i*STEP/2.5;
        stone.quad([a,ga-.2,b2],[c,gc-.2,d],[c,gc+1.05,d],[a,ga+1.05,b2],cs,[[u,0],[u+STEP/2.5,0],[u+STEP/2.5,1],[u,1]]);stone.quad([a,ga+1.05,b2],[c,gc+1.05,d],[c-P.dz[i]*.5*sd,gc+1.05,d+P.dx[i]*.5*sd],[a-P.dz[i]*.5*sd,ga+1.05,b2+P.dx[i]*.5*sd],cs,[[u,0],[u+1,0],[u+1,.3],[u,.3]])}}
    if(rail.p.length){const m2=new THREE.Mesh(rail.geo(),new THREE.MeshStandardMaterial({vertexColors:true,metalness:.8,roughness:.35,side:THREE.DoubleSide}));m2.castShadow=true;scene.add(m2)}
    if(stone.p.length){const m3=new THREE.Mesh(stone.geo(),new THREE.MeshStandardMaterial({map:texStone(),vertexColors:true,roughness:1,side:THREE.DoubleSide}));m3.castShadow=m3.receiveShadow=true;scene.add(m3)}
    const pil=[];for(let i=0;i<N;i+=10)if(bridge[i]){const g=new THREE.CylinderGeometry(1.1,1.4,rh[i]-bwl[i]+8,10);g.translate(P.xs[i],(rh[i]+bwl[i]-8)/2-.5,P.zs[i]);pil.push(keep(paint(g,'#cfcac2')))}
    {const deck=new Buf(),cd=col('#9c968c');for(let i=0;i<N-1;i++)if(bridge[i]){const L=(i,o,y)=>[P.xs[i]-P.dz[i]*o,rh[i]+y,P.zs[i]+P.dx[i]*o];deck.quad(L(i,-HW-1,-1.6),L(i,HW+1,-1.6),L(i+1,HW+1,-1.6),L(i+1,-HW-1,-1.6),cd);deck.quad(L(i,HW+1,-1.6),L(i,HW+1,.1),L(i+1,HW+1,.1),L(i+1,HW+1,-1.6),cd);deck.quad(L(i,-HW-1,-1.6),L(i,-HW-1,.1),L(i+1,-HW-1,.1),L(i+1,-HW-1,-1.6),cd)}
      if(deck.p.length)scene.add(new THREE.Mesh(deck.geo(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,side:THREE.DoubleSide})))}
    if(S.bridge){let i=0;while(i<N){if(!bridge[i]){i++;continue}let j=i;while(j<N&&bridge[j])j++;
      if((j-i)*STEP>500){const wl=bwl[i],tw=[i+Math.floor((j-i)*.22),i+Math.floor((j-i)*.78)],TH=S.bridgeH*1.8+40,tops=[];
        for(const t of tw){for(const sd of[-1,1]){const x=P.xs[t]-P.dz[t]*(HW+2.5)*sd,z=P.zs[t]+P.dx[t]*(HW+2.5)*sd,g=new THREE.BoxGeometry(3.2,TH,3.2);g.rotateY(Math.atan2(P.dx[t],P.dz[t]));g.translate(x,wl+TH/2,z);pil.push(keep(paint(g,S.bridge)));tops.push([x,wl+TH,z])}
          for(const y of[rh[t]+12,wl+TH*.62,wl+TH-4]){const g=new THREE.BoxGeometry(W+6,3,2.4);g.rotateY(Math.atan2(P.dx[t],P.dz[t])+Math.PI/2);g.translate(P.xs[t],y,P.zs[t]);pil.push(keep(paint(g,S.bridge)))}}
        for(const sd of[0,1]){const A=tops[sd],B=tops[2+sd],pts=[];for(let k=0;k<=40;k++){const t=k/40;pts.push(new THREE.Vector3(lerp(A[0],B[0],t),lerp(A[1],B[1],t)-Math.sin(t*Math.PI)*(TH-S.bridgeH-14),lerp(A[2],B[2],t)))}
          pil.push(keep(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),60,.5,6),S.bridge)));
          for(let k=1;k<40;k++){const p=pts[k],q=fine.near(p.x,p.z,40),g2=new THREE.CylinderGeometry(.08,.08,Math.max(1,p.y-(q?rh[q.i]:p.y)-1),4);g2.translate(p.x,(p.y+(q?rh[q.i]:p.y))/2,p.z);pil.push(keep(paint(g2,S.bridge)))}}}
      i=j}}
    /* 터널 관 · 입구 · 천장 조명 */
    if(tSpans.length){const tb=new Buf(),lb=[],cw=col('#d9d4cb'),TW=HW+1.3,sec=[[-TW,-.2],[-TW,3.6],[-TW*.72,5.6],[0,6.6],[TW*.72,5.6],[TW,3.6],[TW,-.2]];
      const pt=(i,u,v)=>[P.xs[i]-P.dz[i]*u,rh[i]+v,P.zs[i]+P.dx[i]*u];
      for(const [a,b] of tSpans){const i0=Math.max(0,a-1),i1=Math.min(N-1,b);
        for(let i=i0;i<i1;i++){for(let k=0;k<sec.length-1;k++){const [u0,v0]=sec[k],[u1,v1]=sec[k+1],sh=k===0||k===sec.length-2?.85:1;tb.quad(pt(i,u0,v0),pt(i+1,u0,v0),pt(i+1,u1,v1),pt(i,u1,v1),new THREE.Color(cw.r*sh,cw.g*sh,cw.b*sh),undefined,new THREE.Vector3(0,-1,0))}
          if((i-i0)%3===0){const g=new THREE.BoxGeometry(.5,.12,2.2);const c=pt(i,0,6.45);g.rotateY(Math.atan2(P.dx[i],P.dz[i]));g.translate(c[0],c[1],c[2]);lb.push(keep(g))}}
        for(const [i,dir] of [[i0,-1],[i1,1]]){const sh=new THREE.Shape([[-TW-5,-2],[TW+5,-2],[TW+5,10],[-TW-5,10]].map(v=>new THREE.Vector2(...v)));sh.holes.push(new THREE.Path(sec.map(v=>new THREE.Vector2(v[0],v[1]))));
          const g=new THREE.ShapeGeometry(sh),rx=-P.dz[i],rz=P.dx[i],m=new THREE.Matrix4().makeBasis(new THREE.Vector3(-rx,0,-rz),new THREE.Vector3(0,1,0),new THREE.Vector3(P.dx[i]*dir,0,P.dz[i]*dir));
          m.setPosition(P.xs[i],rh[i],P.zs[i]);g.applyMatrix4(m);pil.push(keep(paint(g,'#a8a399')))}}
      const tm=new THREE.Mesh(tb.geo(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,side:THREE.DoubleSide}));tm.castShadow=true;tm.receiveShadow=true;scene.add(tm);
      if(lb.length)scene.add(new THREE.Mesh(mergeGeometries(lb),new THREE.MeshStandardMaterial({color:0xffe3a8,emissive:0xffd890,emissiveIntensity:2.5})))}
    if(pil.length){const m4=new THREE.Mesh(mergeGeometries(pil),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6,metalness:.2}));m4.castShadow=true;scene.add(m4)}
  }
  /* 건물 */
  msg('3D 월드 만드는 중 · 건물 세우는 중…');await sleep(0);
  const bIdxX=[],bIdxZ=[],bPolys=[];let bSrc='none';
  {let list=MD?MD.b:[];if(list.length)bSrc='osm';
    if(!list.length&&S.bldN>0){list=await withTimeout(overpassBuildings(P,S),9000).catch(()=>[]);if(list.length)bSrc='overpass'}
    if(list.length<25&&S.bldN>0){bSrc='style';const every=Math.max(30,1000/S.bldN);for(let s=rand()*every;s<P.len;s+=every*(.6+rand()*.8)){const i=Math.floor(s/STEP);if(bridge[i])continue;
      for(const sd of[-1,1]){if(rand()<.25)continue;const off=(S.city?HW+6:HW+9)+rand()*(S.city?4:22),w=S.city?14+rand()*14:7+rand()*7,d=S.city?12+rand()*10:7+rand()*5,cx=P.xs[i]-P.dz[i]*(off+d/2)*sd,cz=P.zs[i]+P.dx[i]*(off+d/2)*sd;
        if(waterAt(cx,cz)!=null)continue;const ux=P.dx[i],uz=P.dz[i],vx=-uz,vz=ux;
        list.push({p:[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([a,b])=>[cx+ux*a+vx*b,cz+uz*a+vz*b]),h:0})}}}
    const kind=S.walls.some(c=>/^#[6-a]/.test(c)&&S.city)?'brick':(S.roof==='gable'||S.roof==='mansard'?'shutter':'plain');
    const wall=new Buf(),roof=new Buf(),shop=new Buf(),WC=S.walls.map(col),RC=S.roofs.map(col);let cnt=0;
    if(list.length>3000)list=list.map(B=>{const v=B.p[0],q=fine.near(v[0],v[1],500);return[q?q.d:1e9,B]}).sort((a,b)=>a[0]-b[0]).map(a=>a[1]); // 가까운 건물부터
    for(const B of list){const p=B.p;if(p.length<3)continue;let A=0,cx=0,cz=0;for(let k=0;k<p.length;k++){const a=p[k],b=p[(k+1)%p.length];A+=a[0]*b[1]-b[0]*a[1];cx+=a[0];cz+=a[1]}A=Math.abs(A/2);cx/=p.length;cz/=p.length;
      if(A<14||A>30000||cnt>5000)continue;const q=fine.near(cx,cz,S.city?420:160);if(!q||q.d<HW+1.5)continue;if(waterAt(cx,cz)!=null||(bridge[q.i]&&q.d<45))continue;
      let gmin=1e9,gmax=-1e9;for(const v of p){const g=groundH(v[0],v[1]);gmin=Math.min(gmin,g);gmax=Math.max(gmax,g)}if(gmax-gmin>14)continue;
      const r1=hash2(cx*.13,cz*.07),lvls=Math.round(lerp(S.lv[0],S.lv[1],r1*r1)),h=B.h>2?B.h:(A<60?3.4:lvls*3.2+(A>400&&S.city?3:0)),base=gmin-1.2,top=gmax+h-1,wc=WC[Math.floor(r1*997)%WC.length].clone().multiplyScalar(.9+hash2(cz,cx)*.15),rc=RC[Math.floor(r1*331)%RC.length];
      const shopOn=S.city&&h>=7&&q.d<140,sy=gmax+4.2;
      let u=0,us=0;for(let k=0;k<p.length;k++){const a=p[k],b=p[(k+1)%p.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]),u2=u+L/4;
        if(shopOn){const us2=us+Math.max(1,Math.round(L/7)),vb=(base-gmax)/4.2,vt=(top-sy)/3.2;
          shop.quad([a[0],base,a[1]],[b[0],base,b[1]],[b[0],sy,b[1]],[a[0],sy,a[1]],wc,[[us,vb],[us2,vb],[us2,1],[us,1]]);
          wall.quad([a[0],sy,a[1]],[b[0],sy,b[1]],[b[0],top,b[1]],[a[0],top,a[1]],wc,[[u,0],[u2,0],[u2,vt],[u,vt]]);us=us2}
        else{const vb=(base-gmax)/3.2,vt=(top-gmax)/3.2;wall.quad([a[0],base,a[1]],[b[0],base,b[1]],[b[0],top,b[1]],[a[0],top,a[1]],wc,[[u,vb],[u2,vb],[u2,vt],[u,vt]])}
        u=u2}
      /* 처마 돌림띠(코니스): 지붕 가장자리를 살짝 내밀어 상자 느낌을 줄임 */
      if(h>6&&S.roof!=='gable'){const cc2=wc.clone().multiplyScalar(1.08),out=v=>{const dx=v[0]-cx,dz=v[1]-cz,l=Math.hypot(dx,dz)||1;return[v[0]+dx/l*.38,v[1]+dz/l*.38]};
        for(let k=0;k<p.length;k++){const a=p[k],b=p[(k+1)%p.length],oa=out(a),ob=out(b);roof.quad([a[0],top,a[1]],[b[0],top,b[1]],[ob[0],top,ob[1]],[oa[0],top,oa[1]],cc2);roof.quad([oa[0],top-.42,oa[1]],[ob[0],top-.42,ob[1]],[ob[0],top,ob[1]],[oa[0],top,oa[1]],cc2.clone().multiplyScalar(.92))}}
      const gable=S.roof==='gable'&&p.length===4&&A<500,mans=S.roof==='mansard'&&A>80&&h>9;
      if(gable){let [a,b,c,d]=p;if(Math.hypot(b[0]-a[0],b[1]-a[1])<Math.hypot(c[0]-b[0],c[1]-b[1]))[a,b,c,d]=[b,c,d,a];const rise=Math.min(5,Math.hypot(c[0]-b[0],c[1]-b[1])*.38),m1=[(b[0]+c[0])/2,top+rise,(b[1]+c[1])/2],m2=[(d[0]+a[0])/2,top+rise,(d[1]+a[1])/2],
        A3=[a[0],top,a[1]],B3=[b[0],top,b[1]],C3=[c[0],top,c[1]],D3=[d[0],top,d[1]];roof.quad(A3,B3,m1,m2,rc);roof.quad(C3,D3,m2,m1,rc);roof.tri(B3,C3,m1,wc);roof.tri(D3,A3,m2,wc)}
      else{let rp=p,rt=top;
        if(mans){const ins=1.6,mh=3.4,ip=p.map(v=>[v[0]+(cx-v[0])*Math.min(.3,ins/Math.max(4,Math.hypot(cx-v[0],cz-v[1]))),v[1]+(cz-v[1])*Math.min(.3,ins/Math.max(4,Math.hypot(cx-v[0],cz-v[1])))]);
          for(let k=0;k<p.length;k++){const a=p[k],b=p[(k+1)%p.length],ia=ip[k],ib=ip[(k+1)%p.length];roof.quad([a[0],top,a[1]],[b[0],top,b[1]],[ib[0],top+mh,ib[1]],[ia[0],top+mh,ia[1]],rc);
            if(k%2===0&&Math.hypot(b[0]-a[0],b[1]-a[1])>5){const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,ox=(ia[0]+ib[0])/2,oz=(ia[1]+ib[1])/2;roof.quad([lerp(mx,ox,.3)-.6,top+.6,lerp(mz,oz,.3)],[lerp(mx,ox,.3)+.6,top+.6,lerp(mz,oz,.3)],[lerp(mx,ox,.3)+.6,top+2.2,lerp(mz,oz,.3)],[lerp(mx,ox,.3)-.6,top+2.2,lerp(mz,oz,.3)],col('#e9e2d2'))}}
          rp=ip;rt=top+mh}
        const tri=THREE.ShapeUtils.triangulateShape(rp.map(v=>new THREE.Vector2(v[0],v[1])),[]),up=new THREE.Vector3(0,1,0);for(const t of tri)roof.tri([rp[t[0]][0],rt,rp[t[0]][1]],[rp[t[1]][0],rt,rp[t[1]][1]],[rp[t[2]][0],rt,rp[t[2]][1]],rc,undefined,undefined,undefined,up);
        if(!mans&&A>120)for(let k=0;k<p.length;k++){const a=p[k],b=p[(k+1)%p.length];roof.quad([a[0],top,a[1]],[b[0],top,b[1]],[b[0],top+.8,b[1]],[a[0],top+.8,a[1]],wc)}}
      bIdxX.push(cx);bIdxZ.push(cz);bPolys.push(p);cnt++}
    if(cnt){const rmF=texFacadeRM(kind),wm=new THREE.Mesh(wall.geo(),new THREE.MeshStandardMaterial({map:texFacade(kind),roughnessMap:rmF,metalnessMap:rmF,vertexColors:true,roughness:1,metalness:1,side:THREE.DoubleSide,envMapIntensity:1}));wm.castShadow=wm.receiveShadow=true;scene.add(wm);
      if(shop.p.length){const rmS=texShopRM(),sm=new THREE.Mesh(shop.geo(),new THREE.MeshStandardMaterial({map:texShop(),roughnessMap:rmS,metalnessMap:rmS,vertexColors:true,roughness:1,metalness:1,side:THREE.DoubleSide}));sm.castShadow=sm.receiveShadow=true;scene.add(sm)}
      const rm=new THREE.Mesh(roof.geo(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,side:THREE.DoubleSide}));rm.castShadow=rm.receiveShadow=true;scene.add(rm)}
  }
  /* 도시 원경: 멀리 보이는 스카이라인 블록 */
  if(S.city){const L=[];const cx0=(mnx+mxx)/2,cz0=(mnz+mxz)/2,R0=Math.max(mxx-mnx,mxz-mnz)/2+2500;
    for(let t=0;t<9000&&L.length<2200;t++){const x=cx0+(rand()*2-1)*R0,z=cz0+(rand()*2-1)*R0,q=coarse.near(x,z,600);if(q&&q.d<430)continue;
      if(mask&&(mask.at(x,z,0)>=60||mask.at(x,z,1)>100||mask.at(x,z,2)>100))continue;if(!mask&&waterAt(x,z)!=null)continue;
      const r=rand(),h=(lerp(S.lv[0],S.lv[1],r*r)*3.2+3)*(S.lv[1]>10?1:1)*(.8+rand()*.5);L.push([x,groundH(x,z)-24,z,18+rand()*30,h+22,14+rand()*26,rand()*Math.PI])}
    if(L.length){const g=new THREE.BoxGeometry(1,1,1);g.translate(0,.5,0);const im=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({map:texFacade(S.walls.some(c=>/^#[6-a]/.test(c))?'brick':'plain'),roughness:.85}),L.length),m=new THREE.Matrix4(),qq=new THREE.Quaternion(),cc=new THREE.Color(),WC=S.walls.map(col);
      g.attributes.uv.array.forEach((v,i,a)=>{a[i]=v*3});
      L.forEach((b,k)=>{qq.setFromAxisAngle(new THREE.Vector3(0,1,0),b[6]);m.compose(new THREE.Vector3(b[0],b[1],b[2]),qq,new THREE.Vector3(b[3],b[4]+2,b[5]));im.setMatrixAt(k,m);im.setColorAt(k,cc.copy(WC[k%WC.length]).multiplyScalar(.85))});
      im.receiveShadow=true;scene.add(im)}}
  const bIdx=new Idx(Float32Array.from(bIdxX),Float32Array.from(bIdxZ),60);
  const pip=(x,z,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
  bIdx.inside=(x,z,pad=3)=>{const c=60,cx=Math.floor(x/c),cz=Math.floor(z/c);for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const a=bIdx.m.get(bIdx.k(cx+i,cz+j));if(a)for(const q of a){const p=bPolys[q];if(pip(x,z,p)||pip(x+pad,z,p)||pip(x-pad,z,p)||pip(x,z+pad,p)||pip(x,z-pad,p))return true}}return false};
  /* 나무: 숲·공원 지도에 맞춰 */
  {const total=Math.min(HQ?8000:4000,Math.round(S.treeN*P.len/1000*(mask?1.6:1))),per={};let acc=0;const ret={};for(const [k] of S.trees)per[k]=[];
    for(let t=0;t<total*4&&acc<total;t++){const i=Math.floor(rand()*N),sd=rand()<.5?-1:1,off=SHO+3+Math.pow(rand(),1.5)*190,x=P.xs[i]-P.dz[i]*off*sd+(rand()-.5)*8,z=P.zs[i]+P.dx[i]*off*sd+(rand()-.5)*8;
      if(mask){const wd=mask.at(x,z,1)>100,pk=mask.at(x,z,2)>100,pr=wd?1:pk?.55:(S.city?.04:.3);if(rand()>pr)continue}
      const y=groundH(x,z,ret);if(ret.d<SHO+2.5||ret.w!=null)continue;if(refL!=null&&y<refL+.8)continue;if(bSrc==='style'?bIdx.near(x,z,12):bIdx.inside(x,z,3))continue;
      let r=rand(),kind=S.trees[0][0];for(const [k,w] of S.trees){if(r<w){kind=k;break}r-=w}per[kind].push([x,y,z]);acc++}
    if(S.city)for(let i=0;i<N;i+=Math.round(14/STEP))if(!bridge[i])for(const sd of[-1,1]){const off=HW+2.6,x=P.xs[i]-P.dz[i]*off*sd,z=P.zs[i]+P.dx[i]*off*sd;if(bIdx.inside(x,z,2.5))continue;(per.broad||(per.broad=[])).push([x,rh[i]+.18,z])}
    const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),sv=new THREE.Vector3(),cc=new THREE.Color();
    const leafTex=texLeaf(),treeMat=new THREE.MeshStandardMaterial({vertexColors:true,map:leafTex,alphaTest:.5,roughness:.88,side:THREE.DoubleSide});
    for(const kind in per){const L=per[kind];if(!L.length)continue;const im=new THREE.InstancedMesh(treeGeo(kind),treeMat,L.length);
      L.forEach((p,k)=>{const s=.75+rand()*.6;e.set(0,rand()*6.28,(rand()-.5)*.05);q.setFromEuler(e);sv.set(s,s*(.85+rand()*.35),s);m4.compose(new THREE.Vector3(p[0],p[1]-.2,p[2]),q,sv);im.setMatrixAt(k,m4);cc.setRGB(.85+rand()*.3,.85+rand()*.3,.8+rand()*.25);im.setColorAt(k,cc)});
      im.castShadow=true;im.receiveShadow=true;scene.add(im)}}
  /* 길가 풀: 도로 옆 가까운 땅에 풀 포기를 깔아 바닥이 밋밋하지 않게 */
  {const total=HQ?16000:3500,L=[],ret={};
    for(let t=0;t<total*3&&L.length<total;t++){const i=Math.floor(rand()*N),sd=rand()<.5?-1:1,off=SHO+.8+Math.pow(rand(),1.4)*22,x=P.xs[i]-P.dz[i]*off*sd+(rand()-.5)*3,z=P.zs[i]+P.dx[i]*off*sd+(rand()-.5)*3;
      if(bridge[i]||tun[i])continue;if(mask&&S.city&&!(mask.at(x,z,2)>100||mask.at(x,z,1)>100))continue;if(!mask&&S.city)continue;
      const y=groundH(x,z,ret);if(ret.d<SHO+.6||ret.w!=null||y>S.snow-200)continue;if(refL!=null&&y<refL+2)continue;if(bIdx.inside(x,z,1))continue;L.push([x,y,z])}
    if(L.length){const g1=new THREE.PlaneGeometry(1.1,.62);g1.translate(0,.29,0);const g2=g1.clone().rotateY(Math.PI/2),g3=g1.clone().rotateY(Math.PI/4),gg=mergeGeometries([g1,g2,g3]),nm=gg.attributes.normal;for(let i=0;i<nm.count;i++)nm.setXYZ(i,0,1,0);
      const im=new THREE.InstancedMesh(gg,new THREE.MeshStandardMaterial({map:texGrass(),alphaTest:.45,side:THREE.DoubleSide,roughness:.95}),L.length),m=new THREE.Matrix4(),qq=new THREE.Quaternion(),sv=new THREE.Vector3(),cc=new THREE.Color(),base=col(S.ground);
      L.forEach((p,k)=>{const s=.7+rand()*.8;qq.setFromAxisAngle(new THREE.Vector3(0,1,0),rand()*6.28);sv.set(s,s*(.7+rand()*.7),s);m.compose(new THREE.Vector3(p[0],p[1]-.05,p[2]),qq,sv);im.setMatrixAt(k,m);
        cc.copy(base).lerp(col('#b9a565'),S.dry*rand()).multiplyScalar(.95+rand()*.4);im.setColorAt(k,cc)});im.receiveShadow=true;scene.add(im)}}
  /* 가로등 */
  {const L=[];for(let i=0;i<N;i+=Math.round(36/STEP))if(S.city||bridge[i])for(const sd of[-1,1]){const off=HW+(S.city?3.2:1.2);L.push([P.xs[i]-P.dz[i]*off*sd,rh[i]+(S.city?.18:0),P.zs[i]+P.dx[i]*off*sd,Math.atan2(P.dz[i]*sd,-P.dx[i]*sd)])}
    if(L.length){const im=new THREE.InstancedMesh(lampGeo(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.6}),L.length),m=new THREE.Matrix4();
      L.forEach((p,k)=>{m.makeRotationY(p[3]);m.setPosition(p[0],p[1],p[2]);im.setMatrixAt(k,m)});im.castShadow=true;scene.add(im)}}
  /* 차량 */
  const CARS=S.cars,cars=[],carMesh=new THREE.InstancedMesh(carGeo(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.35,metalness:.55,envMapIntensity:1.2}),CARS);
  {const pal=['#d8dadc','#1d1f22','#8b1d1d','#24476b','#f1f1f1','#5a5f66','#c9a227','#2d5a3d'],cc=new THREE.Color();for(let k=0;k<CARS;k++){cars.push({s:rand()*P.len,v:(9+rand()*7)*(k%2?1:-1),lane:k%2?1:-1});carMesh.setColorAt(k,cc.set(pal[k%pal.length]))}carMesh.castShadow=true;scene.add(carMesh)}
  const side=S.left?-1:1;
  let composer=null;
  /* 영화 같은 색감: 대비·채도 살짝, 밝은 곳은 따뜻하게·어두운 곳은 푸르게, 가장자리 비네팅 */
  const GRADE={uniforms:{tDiffuse:{value:null},sat:{value:1.16},con:{value:1.1},vig:{value:.5}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform sampler2D tDiffuse;uniform float sat,con,vig;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);vec3 x=c.rgb;float l=dot(x,vec3(.2126,.7152,.0722));x=mix(vec3(l),x,sat);x=(x-.5)*con+.5;x+=vec3(.03,.012,-.025)*smoothstep(.4,1.,l)+vec3(-.02,.004,.025)*(1.-smoothstep(0.,.4,l));vec2 d=vUv-.5;x*=1.-dot(d,d)*vig;gl_FragColor=vec4(clamp(x,0.,1.),c.a);}'};
  if(HQ){composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));composer.addPass(new UnrealBloomPass(new THREE.Vector2(box.clientWidth,box.clientHeight),.22,.5,.88));composer.addPass(new OutputPass());composer.addPass(new ShaderPass(GRADE))}
  /* 나 · 다른 라이더 · 고스트 */
  const me=makeCyclist(o.color||'#ff5a36');scene.add(me.g);me.g.rotation.order='YXZ';
  const npcPal=['#2f80ff','#ffd166','#22c55e','#e11d74','#f4f4f4','#ff7a2f','#8b5cf6'],NPC=HQ?6:2,npcs=[];
  for(let k=0;k<NPC;k++){const c=makeCyclist(npcPal[k%npcPal.length]);c.g.rotation.order='YXZ';scene.add(c.g);npcs.push({...c,s:0,v:(6+rand()*3.2)*(k%3===2?-1:1),ph:rand()*6,init:false})}
  const ghosts=[];
  let view=o.view==='first'?'first':'third',camPos=new THREE.Vector3(),camInit=false;const CAM={back:3.9,up:1.8,ahead:7,lookY:1.15};
  const placeRider=(c,s,lat,lean)=>{const p=poseAt(s),p2=poseAt(s+1.5),yaw=Math.atan2(p.dx,p.dz),pitch=-Math.atan2(p2.y-p.y,1.5);c.g.position.set(p.x-p.dz*lat,p.y+.08,p.z+p.dx*lat);c.g.rotation.set(pitch,yaw,lean||0);return p};
  /* ---------- 주행 ---------- */
  const poseAt=s=>{s=clamp(s,0,P.len-.01);const f=s/STEP,i=Math.floor(f),t=f-i,j=Math.min(N-1,i+1);return{x:lerp(P.xs[i],P.xs[j],t),z:lerp(P.zs[i],P.zs[j],t),y:lerp(rh[i],rh[j],t),dx:lerp(P.dx[i],P.dx[j],t),dz:lerp(P.dz[i],P.dz[j],t),i}};
  let dd=null,last=0,raf=0,dead=false,phase=0,roll=0,first=true;const camQ=new THREE.Quaternion(),tmpM=new THREE.Matrix4(),up=new THREE.Vector3(0,1,0),eye=new THREE.Vector3(),look=new THREE.Vector3(),cm=new THREE.Matrix4(),cq=new THREE.Quaternion(),zAx=new THREE.Vector3(0,0,1),rq=new THREE.Quaternion();
  function frame(ts){if(dead)return;raf=requestAnimationFrame(frame);const st=o.getState();if(!st){api.dispose();return}
    const dt=Math.min(.1,(ts-(last||ts))/1000);last=ts;if(dd==null)dd=st.dist;dd+=(st.paused?0:st.spd)/3600*dt;dd+=(st.dist-dd)*.04;
    const km=o.km,fr=((dd%km)+km)%km/km,s=fr*P.len,p=poseAt(s),q=poseAt(s+22),lat=(HW-1.3)*side;
    phase+=(st.paused?0:(st.cad||0))/60*Math.PI*2*dt;
    const turn=Math.atan2(p.dx*q.dz-p.dz*q.dx,p.dx*q.dx+p.dz*q.dz);roll=lerp(roll,clamp(-turn*(st.spd||0)*.02,-.12,.12),1-Math.exp(-dt*3));
    /* 내 자전거와 다리 */
    placeRider(me,s,lat,-roll*1.6);me.update(phase);me.g.visible=view==='third';
    if(view==='third'){ // 3인칭: 라이더 뒤·위에서 따라가는 추적 카메라 (도로를 따라 휘어짐)
      const b=poseAt(s-CAM.back);eye.set(b.x-b.dz*lat*.8,Math.max(b.y,p.y-1)+CAM.up,b.z+b.dx*lat*.8);look.set(p.x-p.dz*lat+p.dx*CAM.ahead,p.y+CAM.lookY,p.z+p.dx*lat+p.dz*CAM.ahead);
      if(!camInit){camPos.copy(eye);camInit=true}else camPos.lerp(eye,1-Math.exp(-dt*6));eye.copy(camPos)}
    else{eye.set(p.x-p.dz*lat+Math.sin(phase)*.025,p.y+1.55+Math.abs(Math.sin(phase))*.025,p.z+p.dx*lat);look.set(q.x-q.dz*lat,q.y+1.25,q.z+q.dx*lat);camInit=false}
    camera.position.copy(eye);cm.lookAt(eye,look,up);cq.setFromRotationMatrix(cm);cq.multiply(rq.setFromAxisAngle(zAx,view==='third'?roll*.4:roll));
    if(first){camQ.copy(cq);first=false}else camQ.slerp(cq,1-Math.exp(-dt*5));camera.quaternion.copy(camQ);    sunL.position.copy(eye).addScaledVector(sunDir,400);sunL.target.position.copy(eye);
    /* 다른 라이더: 같은 방향은 바깥 차선, 반대 방향은 맞은편 */
    for(const c of npcs){if(!c.init||Math.abs(c.s-s)>520||c.s<2||c.s>P.len-2){c.s=clamp(s+(c.v>0?1:-1)*(c.init?1:.4)*(rand()<.5?-1:1)*(140+rand()*300),3,P.len-3);c.init=true}
      c.s+=c.v*dt;c.ph+=Math.abs(c.v)/2.1*dt*1.6;const pl=(c.v>0?1:-1)*Math.max(HW-.6,1.6)*side;
      const cp=placeRider(c,c.s,pl,0);if(c.v<0)c.g.rotation.y+=Math.PI;c.update(c.ph)}
    /* 고스트 레이스 상대: 기록된 거리 위치에 반투명 라이더 */
    const gs=st.ghosts||[];while(ghosts.length<gs.length){const c=makeCyclist('#fff',gs[ghosts.length].color||'#9fd3ff');c.g.rotation.order='YXZ';scene.add(c.g);ghosts.push(c)}
    ghosts.forEach((c,k)=>{const gd=gs[k];if(!gd||gd.d==null){c.g.visible=false;return}const gsS=((gd.d%km)+km)%km/km*P.len;c.g.visible=Math.abs(gsS-s)<400;if(c.g.visible){placeRider(c,gsS,lat-.9*side,0);c.update(phase+k)}});
    for(const w of waters)if(w.material.uniforms&&w.material.uniforms.time)w.material.uniforms.time.value+=dt*.6;
    for(let k=0;k<CARS;k++){const c=cars[k];c.s+=c.v*dt;if(Math.abs(c.s-s)>900||c.s<0||c.s>P.len){c.s=clamp(s+(c.v<0?1:-1)*(300+rand()*500),5,P.len-5)}
      const cp=poseAt(c.s),lo=(c.lane>0?Math.max(.2,HW/2-.9):-HW/2)*side,yaw=Math.atan2(cp.dx*(c.v>0?1:-1),cp.dz*(c.v>0?1:-1));tmpM.makeRotationY(yaw);tmpM.setPosition(cp.x-cp.dz*lo,cp.y+.08,cp.z+cp.dx*lo);carMesh.setMatrixAt(k,tmpM)}
    carMesh.instanceMatrix.needsUpdate=true;
    composer?composer.render(dt):renderer.render(scene,camera)}
  const onResize=()=>{const w=box.clientWidth||innerWidth,h=box.clientHeight||innerHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();composer&&composer.setSize(w,h)};
  addEventListener('resize',onResize);
  const gH=smooth(rh,8); // 경사 계산용으로 한 번 더 고른 도로 높이
  const api={
    info:{len:Math.round(P.len),dem:hasDem,map:!!MD,buildings:bIdxX.length,bSrc,sea:seaL,lake:lakeL==null?null:Math.round(lakeL*10)/10,bridges:bridge.reduce((a,b)=>a+b,0)*STEP,tunnels:tSpans.map(([a,b])=>[+(a/N).toFixed(3),+(b/N).toFixed(3)])},
    // 실제 도로 경사(%): 앞뒤 40m씩, 다리 진입로·DEM 잡음을 줄여 −12~15%로 제한
    gradeAt:fr=>{const i=Math.round(clamp(fr,0,1)*(N-1)),a=Math.max(0,i-10),b=Math.min(N-1,i+10);return b>a?clamp((gH[b]-gH[a])/((b-a)*STEP)*100,-12,15):0},
    // 고도 그래프용: 경로를 n등분한 지점의 높이(m)
    profile:n=>Array.from({length:n+1},(_,k)=>Math.round(gH[Math.round(k/n*(N-1))]*10)/10),
    // 시점: 'third'(내 라이더 뒤에서) · 'first'(라이더 눈높이)
    get view(){return view},setView(v){view=v==='first'?'first':'third'},
    dispose(){if(dead)return;dead=true;cancelAnimationFrame(raf);removeEventListener('resize',onResize);scene.traverse(x=>{x.geometry&&x.geometry.dispose();if(x.material){for(const m of[].concat(x.material)){for(const k in m)if(m[k]&&m[k].isTexture)m[k].dispose();m.dispose()}}});envRT.dispose();pm.dispose();composer&&composer.dispose();renderer.dispose();renderer.domElement.remove()}
  };
  raf=requestAnimationFrame(frame);
  return api;
}
