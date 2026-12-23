// 라이드룸 · 실감 3D 월드
// 실제 경로 + 실제 지형(DEM) + 실제 건물·물·도로·숲(OpenStreetMap 벡터 타일) 위에
// 지역별 풍경(나무·집 양식·돌담·다리)을 입혀 주행 화면을 만든다.
// 시점은 3인칭(내 라이더 뒤 추적 카메라)과 1인칭. 다른 라이더·차량·고스트 상대가 함께 달린다.
import * as THREE from 'three';
import {Sky} from 'three/addons/objects/Sky.js';
import {Water} from 'three/addons/objects/Water.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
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
 brienz:{walls:['#a88763','#b39470','#f2efe8','#e6dfd0'],roofs:['#7b5e4c','#665347'],lv:[2,3],roof:'gable',trees:[['pine',.8],['broad',.2]],treeN:420,ground:'#5f9446',water:'lake',snow:2300,sun:16,haze:'#dfe8ef'},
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

/* ---------- 지오메트리 도우미 ---------- */
function paint(geo,hex,shade=0){const c=col(hex),n=geo.attributes.position.count,a=new Float32Array(n*3),p=geo.attributes.position;let ymin=1e9,ymax=-1e9;for(let i=0;i<n;i++){ymin=Math.min(ymin,p.getY(i));ymax=Math.max(ymax,p.getY(i))}
  for(let i=0;i<n;i++){const k=shade?1-shade+shade*((p.getY(i)-ymin)/((ymax-ymin)||1)):1;a[i*3]=c.r*k;a[i*3+1]=c.g*k;a[i*3+2]=c.b*k}geo.setAttribute('color',new THREE.BufferAttribute(a,3));return geo.index?geo.toNonIndexed():geo}
const keep=g=>{for(const k of Object.keys(g.attributes))if(!['position','normal','color','uv'].includes(k))g.deleteAttribute(k);if(!g.attributes.uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2));return g};
function lampGeo(){const P=[];const C_='#5c6164',a=new THREE.CylinderGeometry(.045,.085,6.4,10);a.translate(0,3.2,0);P.push(keep(paint(a,C_)));const f=new THREE.CylinderGeometry(.13,.15,.5,10);f.translate(0,.25,0);P.push(keep(paint(f,C_)));
  const b=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0,6.3,0],[0,6.95,.12],[0,7.25,.55],[0,7.32,1.25]].map(v=>new THREE.Vector3(...v))),14,.036,8);P.push(keep(paint(b,C_)));const h=new THREE.SphereGeometry(1,12,8);h.scale(.13,.05,.34);h.translate(0,7.31,1.5);P.push(keep(paint(h,C_)));const l=new THREE.BoxGeometry(.16,.012,.42);l.translate(0,7.265,1.5);P.push(keep(paint(l,'#ffffff')));return mergeGeometries(P)}

class Buf{constructor(){this.p=[];this.n=[];this.c=[];this.u=[]}
  tri(a,b,c,C,ua=[0,0],ub=[0,0],uc=[0,0],n){if(!n){const e1=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),e2=new THREE.Vector3(c[0]-a[0],c[1]-a[1],c[2]-a[2]);n=e1.cross(e2).normalize();if(n.y<-.01){n.negate();[b,c,ub,uc]=[c,b,uc,ub]}}
    else{const ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2],bx=c[0]-a[0],by=c[1]-a[1],bz=c[2]-a[2];if((ay*bz-az*by)*n.x+(az*bx-ax*bz)*n.y+(ax*by-ay*bx)*n.z<0)[b,c,ub,uc]=[c,b,uc,ub]}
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

const FIR=new Set(['brienz','luzern','hall','geir','bow','wak']),SKY={jeju:'autumn_field_puresky',tama:'autumn_field_puresky',shima:'autumn_field_puresky',ggb:'autumn_field_puresky',vic:'table_mountain_1_puresky',geir:'table_mountain_1_puresky'};
const FACADE={han:'apt',nyc:'brick',ams:'brick',lon:'brick',bruges:'brick',paris:'iron',champs:'iron',prg:'stone',ggb:'plain',kyoto:'plain',vic:'plain',wak:'plain',shima:'plain',jeju:'plain'};
/* 지붕 등: 면의 기울기를 따라 재질 좌표를 만든다 (길이 단위 m) */
function slopeUV(g,k){const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,a=new THREE.Vector3(),b=new THREE.Vector3(),N=new THREE.Vector3(),q=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0);for(let i=0;i<p.count;i++){N.fromBufferAttribute(n,i);q.fromBufferAttribute(p,i);if(Math.abs(N.y)>.98)a.set(1,0,0);else a.crossVectors(Y,N).normalize();b.crossVectors(N,a);u.setXY(i,q.dot(a)/k,q.dot(b)/k)}return g}
/* ---------- 메인 ---------- */
export async function createWorld(box,o){
  const msg=o.onMsg||(()=>{}),S=styleOf(o.id),rand=rng([...o.id].reduce((a,c)=>a*31+c.charCodeAt(0),7));
  const P=buildPath(o.pts),N=P.n,W=S.roadW,HW=W/2,SHO=HW+2.5;
  /* 화질 단계 TQ: 0 가볍게(휴대폰) · 1 태블릿 · 2 PC. POST = 후처리(음영·대기·색 보정)와 물 반사 */
  const ua=navigator.userAgent,touch=/Android|iPhone|iPad|Mobile/i.test(ua)||(navigator.maxTouchPoints>1&&/Macintosh|X11; Linux/.test(ua)),tablet=touch&&Math.min(screen.width||innerWidth,screen.height||innerHeight)>=600,
    TQ=o.quality==='smooth'?0:!touch?2:o.quality==='high'||tablet?1:0,HQ=TQ>0,POST=TQ===2||(TQ===1&&o.quality==='high'),SHARP=o.quality!=='smooth',pk=(a,b,c)=>[a,b,c][TQ]; // SHARP: 고해상도 화면에서 또렷하게(가볍게를 고르면 끔)
  /* 사진 재질은 지도와 동시에 받기 시작한다 */
  const R3=await import('./real3d.js'+new URL(import.meta.url).search),facK=FACADE[o.id]||(S.roof==='gable'?'shutter':'plain'),tk=k=>k==='pine'&&FIR.has(o.id)?'fir':k,tKinds=new Set([...S.trees.map(t=>tk(t[0])),'broad']);
  const A={sky:R3.loadSky(SKY[o.id]||'kloofendal_48d_partly_cloudy_puresky',HQ?'2k':'1k'),gnd:R3.loadGround(HQ?1024:512),leaf:R3.leafAtlases(tKinds),asph:R3.photo('asphalt_04'),asphN:R3.photo('asphalt_04','nor_gl'),grav:R3.photo('gravel_floor_02'),bark:R3.photo(tKinds.has('fir')?'bark_brown_02':'bark_brown_02'),
    wall:R3.photo(facK==='brick'?'brick_wall_006':facK==='stone'||facK==='iron'?'sandstone_blocks_08':'painted_plaster_wall'),roof:R3.photo(S.roofs.some(c=>/^#[a-d]/.test(c))?'clay_roof_tiles_03':'grey_roof_tiles_02'),walk:R3.photo('concrete_pavement'),stone:S.wall?R3.photo('stone_wall_04'):null};
  const RES=pk(22,30,40),FL=SHO+200/RES*1.5; // 지형 격자와, 도로보다 높아지지 않는 옆 띠 폭
  msg('3D 월드 만드는 중 · 실제 지형과 지도 받는 중…');
  let mnx=1e9,mxx=-1e9,mnz=1e9,mxz=-1e9;for(let i=0;i<N;i++){mnx=Math.min(mnx,P.xs[i]);mxx=Math.max(mxx,P.xs[i]);mnz=Math.min(mnz,P.zs[i]);mxz=Math.max(mxz,P.zs[i])}
  const fw=Math.max(mxx-mnx,mxz-mnz)+18000,fx0=(mnx+mxx-fw)/2,fz0=(mnz+mxz-fw)/2;A.sat=R3.loadSat(P,fx0,fz0,fx0+fw,fz0+fw,pk(2048,2048,4096));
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
  const renderer=new THREE.WebGLRenderer({antialias:SHARP,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,SHARP?1.5:1));renderer.setSize(box.clientWidth||innerWidth,box.clientHeight||innerHeight);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.62;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  box.appendChild(renderer.domElement);renderer.domElement.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block';
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(68,(box.clientWidth||innerWidth)/(box.clientHeight||innerHeight),.3,40000);
  const maxA=renderer.capabilities.getMaxAnisotropy();
  /* 하늘과 빛: 실제로 찍은 HDR 하늘이 배경·간접광·반사를 모두 맡고, 해는 그 사진 속 해의 위치에 둔다 */
  const az=Math.atan2(P.dz[0],P.dx[0])+1.15*(hash2(S.sun,N)<.5?-1:1),hdr=await A.sky,sunDir=new THREE.Vector3();let fogM=null;let envRT=null,pm=null,haze=null;const sunCol=new THREE.Color();
  const sunL=new THREE.DirectionalLight(0xffffff,1);
  if(hdr){const K=R3.prepSky(hdr,az),gain=1.7/K.E;sunDir.copy(K.dir);scene.add(R3.skyDome(K.tex,gain));scene.environment=K.tex;scene.environmentIntensity=gain;renderer.toneMappingExposure=.92;
    sunCol.setRGB(1,.9,.74);sunL.intensity=5;scene.add(new THREE.HemisphereLight(0xfff4e6,0xe8d6bd,S.city?1.15:.6)); // 길·벽에서 되튀는 빛
    haze=new THREE.Color(...K.hz).multiplyScalar(gain);const hl=(haze.r+haze.g+haze.b)/3;haze.lerp(new THREE.Color(hl*.86,hl*.98,hl*1.18),.45).multiplyScalar(.82);fogM=new THREE.FogExp2(haze.clone(),.00007);if(!POST)scene.fog=fogM}
  else{const el=THREE.MathUtils.degToRad(Math.max(24,S.sun*2));sunDir.set(Math.cos(el)*Math.cos(az),Math.sin(el),Math.cos(el)*Math.sin(az));const sky=new Sky();sky.scale.setScalar(45000);const su=sky.material.uniforms;su.turbidity.value=2.2;su.rayleigh.value=1.4;su.mieCoefficient.value=.004;su.mieDirectionalG.value=.82;su.sunPosition.value.copy(sunDir);scene.add(sky);
    pm=new THREE.PMREMGenerator(renderer);const ss=new THREE.Scene(),s2=new Sky();s2.scale.setScalar(1000);for(const k of['turbidity','rayleigh','mieCoefficient','mieDirectionalG'])s2.material.uniforms[k].value=su[k].value;s2.material.uniforms.sunPosition.value.copy(sunDir);ss.add(s2);envRT=pm.fromScene(ss);scene.environment=envRT.texture;scene.environmentIntensity=1;renderer.toneMappingExposure=.85;
    scene.fog=new THREE.FogExp2(S.haze,hasDem?.00006:.00014);sunCol.setRGB(1,.9,.76);sunL.intensity=3.6}
  sunL.color.copy(sunCol);sunL.castShadow=true;const SMAP=pk(1536,2048,4096),SR=pk(50,60,80);sunL.shadow.mapSize.set(SMAP,SMAP);{const c=sunL.shadow.camera;c.left=-SR;c.right=SR;c.top=SR;c.bottom=-SR;c.near=1;c.far=700}sunL.shadow.bias=-.0005;sunL.shadow.normalBias=.16;sunL.shadow.radius=2;scene.add(sunL,sunL.target);
  /* 그림자 격자를 한 칸 단위로만 옮겨 가장자리가 떨리지 않게 */
  const shX=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),sunDir).normalize(),shY=new THREE.Vector3().crossVectors(sunDir,shX),shP=new THREE.Vector3(),TXL=SR*2/SMAP;
  const aimSun=(x,y,z)=>{shP.set(x,y,z);const a=shP.dot(shX),b=shP.dot(shY);shP.addScaledVector(shX,Math.round(a/TXL)*TXL-a).addScaledVector(shY,Math.round(b/TXL)*TXL-b);sunL.target.position.copy(shP);sunL.position.copy(shP).addScaledVector(sunDir,350)};
  /* 지형 */
  const G=await A.gnd,sat=await withTimeout(A.sat,15000).catch(()=>null),tint=(h,k)=>col(h).multiplyScalar(k);
  const TINT=[tint(S.ground,.42).lerp(new THREE.Color(.085,.105,.035),.4),tint('#a58d5c',.62),tint('#7f7a72',.75),tint(S.sand,.7),tint('#8a857a',.62),tint('#54452f',.8),tint('#f2f5f8',.92),tint('#908c86',.62)];
  const groundMat=R3.groundMaterial(G,TINT,sat,new THREE.Vector4(fx0,fz0,fw,fw));
  /* 땅 재질 비율: 풀·마른풀·바위·모래·자갈·숲바닥·눈·포장 */
  const W8=new Float32Array(8),mixW=(k,t)=>{if(t<=0)return;t=Math.min(1,t);for(let i=0;i<8;i++)W8[i]*=1-t;W8[k]+=t};
  const weigh=(h,ny,d,x,z)=>{W8.fill(0);const v=fbm(x/60,z/60),dry=clamp(S.dry*1.1+(v-.5)*.9,0,1);W8[0]=1-dry;W8[1]=dry;
    const wd=mask&&mask.at(x,z,1)>100,pk=mask&&mask.at(x,z,2)>100;if(wd)mixW(5,.8);else if(S.city&&!pk&&d>HW)mixW(7,.85);
    if(refL!=null&&h<refL+1.9)mixW(3,sstep((refL+1.9-h)/1.2));const sl=1-ny;mixW(2,sstep((sl-.2)/.2));mixW(6,sstep((h-S.snow+150)/250)*(ny>.55?1:.3));if(d<HW+2.2)mixW(4,.22);return W8};
  const setW=(g,dd)=>{const p=g.attributes.position,n=g.attributes.normal,a=new Float32Array(p.count*4),b=new Float32Array(p.count*4);for(let i=0;i<p.count;i++){const q=weigh(p.getY(i),n.getY(i),dd?dd[i]:99,p.getX(i),p.getZ(i));for(let k=0;k<4;k++){a[i*4+k]=q[k];b[i*4+k]=q[k+4]}}g.setAttribute('aW0',new THREE.BufferAttribute(a,4));g.setAttribute('aW1',new THREE.BufferAttribute(b,4));g.deleteAttribute('uv')};
  /* 실제로 그려진 땅의 높이(삼각형 보간) → 풀·나무가 뜨거나 묻히지 않게 */
  const HG=new Map(),meshH=(x,z)=>{const cx=Math.floor(x/200),cz=Math.floor(z/200),a=HG.get(cx+','+cz);if(!a)return groundH(x,z);const fx=(x/200-cx)*RES,fz=(z/200-cz)*RES,i=Math.min(RES-1,Math.floor(fx)),j=Math.min(RES-1,Math.floor(fz)),u=fx-i,v=fz-j,n=RES+1,A0=a[j*n+i],D0=a[j*n+i+1],B0=a[(j+1)*n+i],C0=a[(j+1)*n+i+1];return u+v<=1?A0+(D0-A0)*u+(B0-A0)*v:C0+(B0-C0)*(1-u)+(D0-C0)*(1-v)};
  {const CH=200,chunks=new Set();for(let i=0;i<N;i+=12){const cx=Math.floor(P.xs[i]/CH),cz=Math.floor(P.zs[i]/CH);for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){if(Math.hypot((cx+a+.5)*CH-P.xs[i],(cz+b+.5)*CH-P.zs[i])<460)chunks.add((cx+a)+','+(cz+b))}}
    const geos=[],ret={},GC=new Map(),n1=RES+1;
    for(const key of chunks){const [cx,cz]=key.split(',').map(Number),h=new Float32Array(n1*n1),dd=new Float32Array(n1*n1);for(let j=0;j<n1;j++)for(let i=0;i<n1;i++){h[j*n1+i]=groundH((cx+i/RES)*CH,(cz+j/RES)*CH,ret);dd[j*n1+i]=ret.d}HG.set(key,h);GC.set(key,dd)}
    /* 급커브·경사에서 땅 삼각형이 도로 위로 올라오면 그 칸을 눌러 내린다 */
    const push=(gi,gj,v)=>{const cx=Math.floor(gi/RES),cz=Math.floor(gj/RES),i=gi-cx*RES,j=gj-cz*RES;for(const[a,ii]of i===0?[[cx,0],[cx-1,RES]]:[[cx,i]])for(const[b,jj]of j===0?[[cz,0],[cz-1,RES]]:[[cz,j]]){const h=HG.get(a+','+b);if(h)h[jj*n1+ii]-=v}};
    for(let pass=0;pass<3;pass++)for(let k=0;k<(N-1)*3;k++){const i=Math.floor(k/3),t=k%3/3,j=i+1;if(bridge[i]||tun[i]||tun[j])continue;const y=lerp(rh[i],rh[j],t)-.05;for(let o=-HW-1;o<=HW+1.01;o+=(W+2)/7){const x=lerp(P.xs[i]-P.dz[i]*o,P.xs[j]-P.dz[j]*o,t),z=lerp(P.zs[i]+P.dx[i]*o,P.zs[j]+P.dx[j]*o,t),e=meshH(x,z)-y;if(e>0){const gi=Math.floor(x/CH*RES),gj=Math.floor(z/CH*RES);push(gi,gj,e);push(gi+1,gj,e);push(gi,gj+1,e);push(gi+1,gj+1,e)}}}
    for(const key of chunks){const [cx,cz]=key.split(',').map(Number),g=new THREE.PlaneGeometry(CH,CH,RES,RES),h=HG.get(key);g.rotateX(-Math.PI/2);g.translate((cx+.5)*CH,0,(cz+.5)*CH);
      const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,h[i]);g.computeVertexNormals();setW(g,GC.get(key));geos.push(g)}
    const m=new THREE.Mesh(mergeGeometries(geos),groundMat);m.receiveShadow=true;scene.add(m);
    const FR=pk(150,200,300),fg=new THREE.PlaneGeometry(fw,fw,FR,FR);fg.rotateX(-Math.PI/2);fg.translate((mnx+mxx)/2,0,(mnz+mxz)/2);
    const fp=fg.attributes.position;for(let i=0;i<fp.count;i++){const x=fp.getX(i),z=fp.getZ(i),q=coarse.near(x,z,1100);let h=farH(x,z);const w=mask?waterAt(x,z):null;if(w!=null)h=Math.min(h,w-2);if(q&&q.d<1000){h-=9*sstep((900-q.d)/300);if(q.d<330)h=Math.min(h,rh[Math.min(N-1,q.i*10)]-30)-10}fp.setY(i,h)}
    fg.computeVertexNormals();setW(fg);scene.add(new THREE.Mesh(fg,groundMat))}
  /* 물 표면 */
  const waters=[];let wNear=true;const wn=R3.waterNormals();
  const mkWater=(geo,y,colr,reflect)=>{let m;if(reflect&&POST){m=new Water(geo,{textureWidth:touch?256:512,textureHeight:touch?256:512,waterNormals:wn,sunDirection:sunDir.clone(),sunColor:sunCol,waterColor:colr,distortionScale:2.6,fog:!!scene.fog});m.material.uniforms.size.value=1.6;
      {const f=m.onBeforeRender;let k=0;m.onBeforeRender=(...a)=>{if(k++%(wNear?2:10)===0)f(...a)}} // 반사는 격 프레임으로, 물이 멀면 더 드물게
      /* 실제 물처럼: 내려다보면 물빛, 비스듬히 보면 하늘이 비치게 */
      m.material.fragmentShader=m.material.fragmentShader.replace('float rf0 = 0.3;','float rf0 = 0.03;').replace('vec3( 0.1 ) + reflectionSample * 0.9','reflectionSample * 0.7').replace('pow( ( 1.0 - theta ), 5.0 );','min( 0.78, pow( ( 1.0 - theta ), 5.0 ) );').replace('max( 0.0, dot( surfaceNormal, eyeDirection ) ) * waterColor','( 0.35 + 0.65 * max( 0.0, dot( surfaceNormal, eyeDirection ) ) ) * waterColor')}
    else m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:colr,roughness:.12,metalness:0,envMapIntensity:.5}));m.rotation.x=-Math.PI/2;m.position.y=y;scene.add(m);waters.push(m)};
  if(seaL!=null){const g=new THREE.PlaneGeometry(80000,80000);g.translate((mnx+mxx)/2,-(mnz+mxz)/2,0);mkWater(g,seaL,0x0a4a60,true)}
  if(lakeL!=null){if(lakePolys.length){const shapes=[];for(const pg of lakePolys){const sh=new THREE.Shape(pg[0].map(v=>new THREE.Vector2(v[0],-v[1])));for(const h of pg.slice(1))sh.holes.push(new THREE.Path(h.map(v=>new THREE.Vector2(v[0],-v[1]))));shapes.push(sh)}
      try{mkWater(new THREE.ShapeGeometry(shapes),lakeL,0x0f3436,seaL==null)}catch(e){console.log(e)}}
    else{const g=new THREE.PlaneGeometry(80000,80000);g.translate((mnx+mxx)/2,-(mnz+mxz)/2,0);mkWater(g,lakeL,0x0f3436,seaL==null)}}
  /* 주변 도로망 (실제 도로) */
  const [asph,asphN,gravI]=await Promise.all([A.asph,A.asphN,A.grav]),pick=s=>({map:s.map,normalMap:s.nor}),nMap=(rx,ry)=>{const t=R3.photoTex(asphN,false,rx,ry);if(t)t.anisotropy=maxA;return t};
  if(MD&&MD.roads.length){const WD={motorway:12,trunk:11,primary:10,secondary:9,tertiary:8,minor:6,service:4,busway:6,raceway:8,track:3,path:2},nb=new Buf(),pb=new Buf(),cw=col('#ffffff');
    for(const r of MD.roads){if(r.brunnel==='tunnel')continue;const w=(WD[r.c]||5)/2,isP=r.c==='path'||r.c==='track',B=isP?pb:nb;
      for(let k=0;k<r.l.length-1;k++){const a=r.l[k],b=r.l[k+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.5)continue;const qa=fine.near(a[0],a[1],260),qb=fine.near(b[0],b[1],260);if(!qa&&!qb)continue;
        if(qa&&qb&&qa.d<HW+2&&qb.d<HW+2)continue; // 주행 도로와 겹치는 구간
        const n=Math.max(1,Math.ceil(L/8)),ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L,nx=-uz*w,nz=ux*w;
        for(let s=0;s<n;s++){const t0=s/n,t1=(s+1)/n,x0=lerp(a[0],b[0],t0),z0=lerp(a[1],b[1],t0),x1=lerp(a[0],b[0],t1),z1=lerp(a[1],b[1],t1);
          if(waterAt(x0,z0)!=null||waterAt(x1,z1)!=null)continue;const y0=groundH(x0,z0)+.05,y1=groundH(x1,z1)+.05,v0=t0*L/24,v1=t1*L/24;
          B.quad([x0-nx,y0,z0-nz],[x0+nx,y0,z0+nz],[x1+nx,y1,z1+nz],[x1-nx,y1,z1-nz],cw,[[0,v0],[1,v0],[1,v1],[0,v1]],new THREE.Vector3(0,1,0))}}}
    const mk=(B,mat)=>{if(!B.p.length)return;const m=new THREE.Mesh(B.geo(),mat);m.receiveShadow=true;scene.add(m)};
    mk(nb,new THREE.MeshStandardMaterial({map:R3.roadTexture(asph,'',false,6,false),normalMap:nMap(2,8),vertexColors:true,roughness:.88,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
    mk(pb,new THREE.MeshStandardMaterial({...pick(R3.tintSet(gravI,{rx:1.2,ry:12,target:178,size:512})),color:S.city?0x8d8980:0x8a7a62,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}))}
  /* 주행 도로 */
  const wkM=S.city?pick(R3.tintSet(await A.walk,{rx:3.2,target:138,str:4})):null,stM=S.wall?pick(R3.tintSet(await A.stone,{rx:1.1,ry:.45,target:60,neutral:.7,str:6})):null;
  {const road=new Buf(),C=col('#ffffff');let v=0;
    for(let i=0;i<N-1;i++){const L=(i,o)=>[P.xs[i]-P.dz[i]*o,rh[i]+.08,P.zs[i]+P.dx[i]*o],v2=v+STEP/24;road.quad(L(i,-HW),L(i,HW),L(i+1,HW),L(i+1,-HW),C,[[0,v],[1,v],[1,v2],[0,v2]],new THREE.Vector3(0,1,0));v=v2}
    const m=new THREE.Mesh(road.geo(),new THREE.MeshStandardMaterial({map:R3.roadTexture(asph,S.center,true,W,HQ),normalMap:nMap(W/3,8),roughness:.8,metalness:0,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));m.receiveShadow=true;scene.add(m);
    if(!S.city){const sb=new Buf(),cw=col('#ffffff');for(const sd of[-1,1])for(let i=0;i<N-1;i++){if(bridge[i]||tun[i])continue;const L=(i,o,y)=>[P.xs[i]-P.dz[i]*o*sd,rh[i]+y,P.zs[i]+P.dx[i]*o*sd],v0=i*STEP/4,v1=v0+STEP/4;sb.quad(L(i,HW-.12,.075),L(i,HW+1.7,-.09),L(i+1,HW+1.7,-.09),L(i+1,HW-.12,.075),cw,[[0,v0],[1,v0],[1,v1],[0,v1]],new THREE.Vector3(0,1,0))}
      const sm=new THREE.Mesh(sb.geo(),new THREE.MeshStandardMaterial({map:R3.shoulderTex(gravI),transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}));sm.receiveShadow=true;sm.renderOrder=1;scene.add(sm)}
    if(S.city){const wb=new Buf(),cw=col('#ffffff'),ck=col('#e6e2da');let u=0;for(const sd of[-1,1])for(let i=0;i<N-1;i++){if(bridge[i])continue;const L=(i,o,y)=>[P.xs[i]-P.dz[i]*o*sd,rh[i]+y,P.zs[i]+P.dx[i]*o*sd];const u2=u+STEP/8;
      wb.quad(L(i,HW,.18),L(i,HW+3.5,.18),L(i+1,HW+3.5,.18),L(i+1,HW,.18),cw,[[0,u],[.44,u],[.44,u2],[0,u2]]);wb.quad(L(i,HW,0),L(i,HW,.18),L(i+1,HW,.18),L(i+1,HW,0),ck,[[.1,u],[.14,u],[.14,u2],[.1,u2]]);u=u2}
      const wm=new THREE.Mesh(wb.geo(),new THREE.MeshStandardMaterial({...wkM,vertexColors:true,roughness:.9,side:THREE.DoubleSide}));wm.receiveShadow=true;scene.add(wm)}
    const rail=new Buf(),stone=new Buf(),cr=col('#aab0b5'),cp=col('#84898d'),cs=col('#ffffff');
    for(const sd of[-1,1])for(let i=0;i<N-1;i++){if(tun[i]||tun[i+1])continue;const o4=(i,off)=>[P.xs[i]-P.dz[i]*off*sd,P.zs[i]+P.dx[i]*off*sd];
      const side12=o4(i,12),drop=rh[i]-Math.min(rawH(...side12),waterAt(...side12)??1e9)>2.5;
      if(bridge[i]||(S.rail&&drop)){const[a,b2]=o4(i,HW+.4),[c,d]=o4(i+1,HW+.4);/* W자 가드레일 + 지주 */
        const pf=[[.46,.0],[.5,.05],[.56,.05],[.6,.0],[.65,.0],[.69,.05],[.75,.05],[.79,.0]],pq=(i,y,f)=>{const q=o4(i,HW+.48-f);return[q[0],rh[i]+y,q[1]]};for(let k=0;k<7;k++)rail.quad(pq(i,...pf[k]),pq(i+1,...pf[k]),pq(i+1,...pf[k+1]),pq(i,...pf[k+1]),cr);
        {const e=[HW+.5,HW+.6],w=.06,X=(o,s,y)=>{const q=o4(i,o);return[q[0]+P.dx[i]*s*w,rh[i]+y,q[1]+P.dz[i]*s*w]};for(const o of e)rail.quad(X(o,-1,-.5),X(o,1,-.5),X(o,1,.84),X(o,-1,.84),cp);for(const s of[-1,1])rail.quad(X(e[0],s,-.5),X(e[1],s,-.5),X(e[1],s,.84),X(e[0],s,.84),cp);rail.quad(X(e[0],-1,.84),X(e[0],1,.84),X(e[1],1,.84),X(e[1],-1,.84),cp)}
        if(bridge[i]&&S.bridgeH>9||S.city)for(const y of[1.1])rail.quad([a,rh[i]+y,b2],[c,rh[i+1]+y,d],[c,rh[i+1]+y+.06,d],[a,rh[i]+y+.06,b2],cp)}
      else if(S.wall==='basalt'&&!drop&&(i%90)<70){const off=HW+4,[a,b2]=o4(i,off),[c,d]=o4(i+1,off),ga=groundH(a,b2),gc=groundH(c,d),u=i*STEP/2.5;
        stone.quad([a,ga-.2,b2],[c,gc-.2,d],[c,gc+1.05,d],[a,ga+1.05,b2],cs,[[u,0],[u+STEP/2.5,0],[u+STEP/2.5,1],[u,1]]);stone.quad([a,ga+1.05,b2],[c,gc+1.05,d],[c-P.dz[i]*.5*sd,gc+1.05,d+P.dx[i]*.5*sd],[a-P.dz[i]*.5*sd,ga+1.05,b2+P.dx[i]*.5*sd],cs,[[u,0],[u+1,0],[u+1,.3],[u,.3]])}}
    if(rail.p.length){const m2=new THREE.Mesh(rail.geo(),new THREE.MeshStandardMaterial({vertexColors:true,metalness:.55,roughness:.5,side:THREE.DoubleSide}));m2.castShadow=true;scene.add(m2)}
    if(stone.p.length){const m3=new THREE.Mesh(stone.geo(),new THREE.MeshStandardMaterial({...stM,vertexColors:true,roughness:1,side:THREE.DoubleSide}));m3.castShadow=m3.receiveShadow=true;scene.add(m3)}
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
  const bIdxX=[],bIdxZ=[],bPolys=[];let bSrc='none',facSet=null;
  {let list=MD?MD.b:[];if(list.length)bSrc='osm';
    if(!list.length&&S.bldN>0){list=await withTimeout(overpassBuildings(P,S),9000).catch(()=>[]);if(list.length)bSrc='overpass'}
    if(list.length<25&&S.bldN>0){bSrc='style';const every=Math.max(30,1000/S.bldN);for(let s=rand()*every;s<P.len;s+=every*(.6+rand()*.8)){const i=Math.floor(s/STEP);if(bridge[i])continue;
      for(const sd of[-1,1]){if(rand()<.25)continue;const off=(S.city?HW+6:HW+9)+rand()*(S.city?4:22),w=S.city?14+rand()*14:7+rand()*7,d=S.city?12+rand()*10:7+rand()*5,cx=P.xs[i]-P.dz[i]*(off+d/2)*sd,cz=P.zs[i]+P.dx[i]*(off+d/2)*sd;
        if(waterAt(cx,cz)!=null)continue;const ux=P.dx[i],uz=P.dz[i],vx=-uz,vz=ux;
        list.push({p:[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([a,b])=>[cx+ux*a+vx*b,cz+uz*a+vz*b]),h:0})}}}
    const wall=new Buf(),roof=new Buf(),flat=new Buf(),trim=new Buf(),shop=new Buf(),WC=S.walls.map(h=>{const c=col(h),l=c.r*.3+c.g*.6+c.b*.1;c.lerp(new THREE.Color(l*1.04,l,l*.94),.3);return l<.2?c.multiplyScalar(Math.pow(.2/l,.6)):c}),RC=S.roofs.map(h=>{const c=col(h),l=c.r*.3+c.g*.6+c.b*.1;return c.lerp(new THREE.Color(l*1.06,l,l*.92),.4)}),FC=col('#8d8a85');let cnt=0;
    if(list.length>3000)list=list.map(B=>{const v=B.p[0],q=fine.near(v[0],v[1],500);return[q?q.d:1e9,B]}).sort((a,b)=>a[0]-b[0]).map(a=>a[1]); // 가까운 건물부터
    for(const B of list){const p=B.p;if(p.length<3)continue;let A=0,cx=0,cz=0;for(let k=0;k<p.length;k++){const a=p[k],b=p[(k+1)%p.length];A+=a[0]*b[1]-b[0]*a[1];cx+=a[0];cz+=a[1]}A=Math.abs(A/2);cx/=p.length;cz/=p.length;
      if(A<14||A>30000||cnt>5000)continue;const q=fine.near(cx,cz,S.city?420:160);if(!q||q.d<HW+1.5)continue;if(waterAt(cx,cz)!=null||(bridge[q.i]&&q.d<45))continue;
      let gmin=1e9,gmax=-1e9;for(const v of p){const g=groundH(v[0],v[1]);gmin=Math.min(gmin,g);gmax=Math.max(gmax,g)}if(gmax-gmin>14)continue;
      const r1=hash2(cx*.13,cz*.07),lvls=Math.round(lerp(S.lv[0],S.lv[1],r1*r1)),h=B.h>2?B.h:(A<60?3.4:lvls*3.2+(A>400&&S.city?3:0)),base=gmin-1.2,top=gmax+h-1,wc=WC[Math.floor(r1*997)%WC.length].clone().multiplyScalar(.9+hash2(cz,cx)*.15),rc=RC[Math.floor(r1*331)%RC.length];
      const shopOn=S.city&&h>=7&&q.d<140,sy=gmax+4.2;
      let u=Math.floor(r1*97),us=Math.floor(r1*53);for(let k=0;k<p.length;k++){const a=p[k],b=p[(k+1)%p.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]),nC=L<1.7?0:Math.max(1,Math.round(L/4)),u2=u+(nC||.05);
        /* 지하차도 위 건물: 벽이 굴 안으로 내려오지 않게 */
        let bs=base;if(tSpans.length)for(let t=0;t<=L;t+=2){const e=fine.near(lerp(a[0],b[0],t/(L||1)),lerp(a[1],b[1],t/(L||1)),HW+2);if(e&&tun[e.i])bs=Math.max(bs,Math.min(gmax,rh[e.i]+6.7))}
        if(shopOn){const us2=us+Math.max(1,Math.round(L/7)),vb=clamp((bs-gmax)/4.2,0,.98),vt=Math.max(1,Math.round((top-sy)/3.2));
          shop.quad([a[0],bs,a[1]],[b[0],bs,b[1]],[b[0],sy,b[1]],[a[0],sy,a[1]],wc,[[us,vb],[us2,vb],[us2,1],[us,1]]);
          wall.quad([a[0],sy,a[1]],[b[0],sy,b[1]],[b[0],top,b[1]],[a[0],top,a[1]],wc,[[u,0],[u2,0],[u2,vt],[u,vt]]);us=us2}
        else{const vt=Math.max(1,Math.round((top-gmax)/3.2)),bc=wc.clone().multiplyScalar(.72);wall.quad([a[0],bs,a[1]],[b[0],bs,b[1]],[b[0],gmax,b[1]],[a[0],gmax,a[1]],bc,[[.01,.3],[.05,.3],[.05,.6],[.01,.6]]);wall.quad([a[0],gmax,a[1]],[b[0],gmax,b[1]],[b[0],top,b[1]],[a[0],top,a[1]],wc,[[u,0],[u2,0],[u2,vt],[u,vt]])}
        u=nC?u2:u}
      /* 처마 돌림띠(코니스): 지붕 가장자리를 살짝 내밀어 상자 느낌을 줄임 */
      if(h>6&&S.roof!=='gable'){const cc2=wc.clone().multiplyScalar(1.08),out=v=>{const dx=v[0]-cx,dz=v[1]-cz,l=Math.hypot(dx,dz)||1;return[v[0]+dx/l*.38,v[1]+dz/l*.38]};
        for(let k=0;k<p.length;k++){const a=p[k],b=p[(k+1)%p.length],oa=out(a),ob=out(b);trim.quad([a[0],top,a[1]],[b[0],top,b[1]],[ob[0],top,ob[1]],[oa[0],top,oa[1]],cc2);trim.quad([oa[0],top-.42,oa[1]],[ob[0],top-.42,ob[1]],[ob[0],top,ob[1]],[oa[0],top,oa[1]],cc2.clone().multiplyScalar(.92))}}
      /* 네모가 아닌 집도 감싸는 네모가 거의 맞으면 박공지붕을 얹는다 */
      let gp=p.length===4?p:null;if(!gp){let bl=0,ux=1,uz=0;for(let k=0;k<p.length;k++){const a=p[k],b=p[(k+1)%p.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>bl){bl=l;ux=(b[0]-a[0])/l;uz=(b[1]-a[1])/l}}
        let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const v of p){const a=v[0]*ux+v[1]*uz,b=-v[0]*uz+v[1]*ux;a0=Math.min(a0,a);a1=Math.max(a1,a);b0=Math.min(b0,b);b1=Math.max(b1,b)}
        if(A/((a1-a0)*(b1-b0))>.7)gp=[[a0,b0],[a1,b0],[a1,b1],[a0,b1]].map(([a,b])=>[a*ux-b*uz,a*uz+b*ux])}
      const gable=S.roof!=='mansard'&&gp&&A<(S.roof==='gable'?700:S.city?0:220)&&h<16,mans=S.roof==='mansard'&&A>80&&h>9;
      if(gable){let [a,b,c,d]=gp;if(Math.hypot(b[0]-a[0],b[1]-a[1])<Math.hypot(c[0]-b[0],c[1]-b[1]))[a,b,c,d]=[b,c,d,a];const rise=Math.min(5,Math.hypot(c[0]-b[0],c[1]-b[1])*.38),m1=[(b[0]+c[0])/2,top+rise,(b[1]+c[1])/2],m2=[(d[0]+a[0])/2,top+rise,(d[1]+a[1])/2],
        A3=[a[0],top,a[1]],B3=[b[0],top,b[1]],C3=[c[0],top,c[1]],D3=[d[0],top,d[1]];
          /* 처마를 벽 밖으로 내밀어 그늘이 지게 */
          {const e=(v,m)=>{const x=v[0]-m[0],z=v[2]-m[2],l=Math.hypot(x,z)||1,f=(l+.55)/l;return[m[0]+x*f,m[1]+(v[1]-m[1])*f,m[2]+z*f]},rx=m2[0]-m1[0],rz=m2[2]-m1[2],rl=Math.hypot(rx,rz)||1,ox=rx/rl*.35,oz=rz/rl*.35,M1=[m1[0]-ox,m1[1]+.05,m1[2]-oz],M2=[m2[0]+ox,m2[1]+.05,m2[2]+oz],s1=v=>[v[0]-ox,v[1]+.05,v[2]-oz],s2=v=>[v[0]+ox,v[1]+.05,v[2]+oz];roof.quad(s2(e(A3,m2)),s1(e(B3,m1)),M1,M2,rc);roof.quad(s1(e(C3,m1)),s2(e(D3,m2)),M2,M1,rc)}trim.tri(B3,C3,m1,wc);trim.tri(D3,A3,m2,wc)}
      else{let rp=p,rt=top;
        if(mans){const ins=1.6,mh=3.4,ip=p.map(v=>[v[0]+(cx-v[0])*Math.min(.3,ins/Math.max(4,Math.hypot(cx-v[0],cz-v[1]))),v[1]+(cz-v[1])*Math.min(.3,ins/Math.max(4,Math.hypot(cx-v[0],cz-v[1])))]);
          for(let k=0;k<p.length;k++){const a=p[k],b=p[(k+1)%p.length],ia=ip[k],ib=ip[(k+1)%p.length];roof.quad([a[0],top,a[1]],[b[0],top,b[1]],[ib[0],top+mh,ib[1]],[ia[0],top+mh,ia[1]],rc);
            if(k%2===0&&Math.hypot(b[0]-a[0],b[1]-a[1])>5){const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,ox=(ia[0]+ib[0])/2,oz=(ia[1]+ib[1])/2;trim.quad([lerp(mx,ox,.3)-.6,top+.6,lerp(mz,oz,.3)],[lerp(mx,ox,.3)+.6,top+.6,lerp(mz,oz,.3)],[lerp(mx,ox,.3)+.6,top+2.2,lerp(mz,oz,.3)],[lerp(mx,ox,.3)-.6,top+2.2,lerp(mz,oz,.3)],col('#e9e2d2'))}}
          rp=ip;rt=top+mh}
        const tri=THREE.ShapeUtils.triangulateShape(rp.map(v=>new THREE.Vector2(v[0],v[1])),[]),up=new THREE.Vector3(0,1,0);for(const t of tri)flat.tri([rp[t[0]][0],rt,rp[t[0]][1]],[rp[t[1]][0],rt,rp[t[1]][1]],[rp[t[2]][0],rt,rp[t[2]][1]],mans?rc:FC,undefined,undefined,undefined,up);
        if(!mans&&A>120)for(let k=0;k<p.length;k++){const a=p[k],b=p[(k+1)%p.length];trim.quad([a[0],top,a[1]],[b[0],top,b[1]],[b[0],top+.8,b[1]],[a[0],top+.8,a[1]],wc)}}
      bIdxX.push(cx);bIdxZ.push(cz);bPolys.push(p);cnt++}
    if(cnt){const[wi,ri]=await Promise.all([A.wall,A.roof]),F=R3.facadeSet(facK,wi,HQ,o.id.length+2),add=(B,m)=>{if(!B.p.length)return;const g=B===wall||B===shop?B.geo():slopeUV(B.geo(),1),q=new THREE.Mesh(g,m);q.castShadow=q.receiveShadow=true;scene.add(q)},MS=(s,x)=>new THREE.MeshStandardMaterial({map:s.map,normalMap:s.nor,...(s.rm?{roughnessMap:s.rm,metalnessMap:s.rm,metalness:1,roughness:1}:{roughness:.86}),vertexColors:true,side:THREE.DoubleSide,...x});
      facSet=F;add(wall,MS(F));if(shop.p.length)add(shop,MS(R3.shopSet(HQ)));
      add(roof,MS(R3.tintSet(ri,{rx:1/2.4,target:176,neutral:.7,str:5})));add(flat,MS(R3.tintSet(gravI,{rx:1/2,target:170,size:512})));add(trim,MS(R3.tintSet(facK==='brick'?null:wi,{rx:1/3,target:206,size:512})))}
  }
  /* 도시 원경: 멀리 보이는 스카이라인 블록 */
  if(S.city){const L=[];const cx0=(mnx+mxx)/2,cz0=(mnz+mxz)/2,R0=Math.max(mxx-mnx,mxz-mnz)/2+2500;
    for(let t=0;t<9000&&L.length<2200;t++){const x=cx0+(rand()*2-1)*R0,z=cz0+(rand()*2-1)*R0,q=coarse.near(x,z,600);if(q&&q.d<430)continue;
      if(mask&&(mask.at(x,z,0)>=60||mask.at(x,z,1)>100||mask.at(x,z,2)>100))continue;if(!mask&&waterAt(x,z)!=null)continue;
      const r=rand(),h=(lerp(S.lv[0],S.lv[1],r*r)*3.2+3)*(S.lv[1]>10?1:1)*(.8+rand()*.5);L.push([x,groundH(x,z)-24,z,18+rand()*30,h+22,14+rand()*26,rand()*Math.PI])}
    if(L.length){const g=new THREE.BoxGeometry(1,1,1);g.translate(0,.5,0);const im=new THREE.InstancedMesh(g,(()=>{const F=facSet||R3.facadeSet(facK,null,false);return new THREE.MeshStandardMaterial({map:F.map,roughnessMap:F.rm,metalnessMap:F.rm,roughness:1,metalness:1})})(),L.length),m=new THREE.Matrix4(),qq=new THREE.Quaternion(),cc=new THREE.Color(),WC=S.walls.map(col);
      {const u=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<u.count;i++)Math.abs(n.getY(i))>.5?u.setXY(i,.02,.02):u.setXY(i,u.getX(i)*7,u.getY(i)*8)}
      L.forEach((b,k)=>{qq.setFromAxisAngle(new THREE.Vector3(0,1,0),b[6]);m.compose(new THREE.Vector3(b[0],b[1],b[2]),qq,new THREE.Vector3(b[3],b[4]+2,b[5]));im.setMatrixAt(k,m);im.setColorAt(k,cc.copy(WC[k%WC.length]).multiplyScalar(.85))});
      im.receiveShadow=true;scene.add(im)}}
  const bIdx=new Idx(Float32Array.from(bIdxX),Float32Array.from(bIdxZ),60);
  const pip=(x,z,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
  bIdx.inside=(x,z,pad=3)=>{const c=60,cx=Math.floor(x/c),cz=Math.floor(z/c);for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const a=bIdx.m.get(bIdx.k(cx+i,cz+j));if(a)for(const q of a){const p=bPolys[q];if(pip(x,z,p)||pip(x+pad,z,p)||pip(x-pad,z,p)||pip(x,z+pad,p)||pip(x,z-pad,p))return true}}return false};
  /* 나무: 숲·공원 지도에 맞춰 심는다. 가까운 나무는 가지·잎이 있는 모델, 먼 나무는 그 모델을 찍어 둔 그림 */
  msg('3D 월드 만드는 중 · 나무와 풀 심는 중…');await sleep(0);
  const atl=await A.leaf,barkT=R3.photoTex(await A.bark,true,1,1)||R3.tintSet(null,{size:256}).map,T_=[],tX=[],tZ=[],near={value:0},tEye={value:new THREE.Vector3(1e9,0,0)};let treeN=0;
  const wood=(x,z)=>mask&&mask.at(x,z,1)>100,park=(x,z)=>mask&&mask.at(x,z,2)>100;
  {const total=Math.min(pk(4500,9000,16000),Math.round(S.treeN*P.len/1000*(mask?3.2:1.4))),per={bush:[]};let acc=0;const ret={},hit=(x,z,p)=>bSrc==='style'?bIdx.near(x,z,12):bIdx.inside(x,z,p);for(const [k] of S.trees)per[tk(k)]=[];
    for(let t=0;t<total*4&&acc<total;t++){const i=Math.floor(rand()*N),sd=rand()<.5?-1:1,off=SHO+2.5+Math.pow(rand(),1.4)*380,x=P.xs[i]-P.dz[i]*off*sd+(rand()-.5)*8,z=P.zs[i]+P.dx[i]*off*sd+(rand()-.5)*8;
      if(mask){const pr=wood(x,z)?1:park(x,z)?.4:(S.city?.03:.16+.3*sstep((fbm(x/90,z/90)-.5)*5));if(rand()>pr)continue}
      groundH(x,z,ret);if(ret.d<SHO+2.2||ret.w!=null)continue;const y=meshH(x,z);if(refL!=null&&y<refL+1)continue;if(y>Math.min(S.snow-100,2100))continue;if(hit(x,z,3))continue;
      let r=rand(),kind=S.trees[0][0];for(const [k,w] of S.trees){if(r<w){kind=k;break}r-=w}per[tk(kind)].push([x,y,z]);acc++}
    if(S.city){for(let i=0;i<N;i+=Math.round(12/STEP))if(!bridge[i]&&!tun[i])for(const sd of[-1,1]){const off=HW+2.4,x=P.xs[i]-P.dz[i]*off*sd,z=P.zs[i]+P.dx[i]*off*sd;if(bIdx.inside(x,z,1.5))continue;(per.broad||(per.broad=[])).push([x,rh[i]+.18,z])}}
    else for(let t=0,n=Math.min(pk(1200,2500,5000),Math.round(P.len*.45));t<n;t++){const i=Math.floor(rand()*N),sd=rand()<.5?-1:1,off=HW+2.6+Math.pow(rand(),2)*45,x=P.xs[i]-P.dz[i]*off*sd,z=P.zs[i]+P.dx[i]*off*sd;if(bridge[i]||tun[i]||fbm(x/22,z/22)<.47)continue;groundH(x,z,ret);if(ret.d<HW+2.3||ret.w!=null)continue;const y=meshH(x,z);if(refL!=null&&y<refL+1.4)continue;if(y>S.snow-300||hit(x,z,1.5))continue;per.bush.push([x,y,z])}
    const e=new THREE.Euler(),q=new THREE.Quaternion(),lm={},bTint=(await A.bark)?new THREE.Color(1,1,1):col('#7a6a58'),bm=new THREE.MeshStandardMaterial({map:barkT,color:bTint,roughness:.95}),I0=new THREE.Matrix4();
    for(const kind in per){const L=per[kind];if(!L.length)continue;const at=atl[kind==='bush'?'broad':kind],nv=TQ===2&&kind!=='bush'?3:2;lm[kind]=lm[kind]||R3.leafMaterial(at,kind==='bush'?.6:1,{a2c:HQ});
      for(let v=0;v<nv;v++){const it=L.filter((_,k)=>k%nv===v);if(!it.length)continue;const T=R3.buildTree(kind,v+1+o.id.length,pk(.45,.7,1)),im=R3.bakeImpostor(renderer,T,at,T.bark?barkT:null,bTint,HQ),pg=new THREE.PlaneGeometry(im.w,im.h);pg.translate(0,im.h/2-.4,0);
        const far=new THREE.InstancedMesh(pg,R3.impostorMaterial(im,near,{eye:tEye,a2c:HQ}),it.length);far.frustumCulled=false;far.receiveShadow=false;scene.add(far);
        const V_={far,items:[],leaf:new THREE.InstancedMesh(T.leaf,lm[kind],pk(40,80,160)),bark:T.bark?new THREE.InstancedMesh(T.bark,bm,pk(40,80,160)):null,rt:im.rt};for(const m of[V_.leaf,V_.bark])if(m){m.count=0;m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(m)}V_.leaf.setColorAt(0,new THREE.Color());
        it.forEach((p,k)=>{const s=(kind==='bush'?.6:.72)+rand()*.62;q.setFromEuler(e.set((rand()-.5)*.05,rand()*6.28,(rand()-.5)*.05));const m=new THREE.Matrix4().compose(new THREE.Vector3(p[0],p[1]-.05,p[2]),q,new THREE.Vector3(s,s,s)),b=.62+rand()*.32,c=new THREE.Color(b*(.76+rand()*.22),b,b*(.78+rand()*.25));far.setMatrixAt(k,m);far.setColorAt(k,c);V_.items.push([m,c]);tX.push(p[0]);tZ.push(p[2]);T_.push([V_,k]);treeN++});}}}
  const tIdx=new Idx(Float32Array.from(tX),Float32Array.from(tZ),40),tCap=pk(40,70,120),tR=pk(38,55,80);
  const pickTrees=(x,z)=>{if(Math.hypot(x-tEye.value.x,z-tEye.value.z)<4)return;const L=[];tIdx.each(x,z,tR,(q,d)=>L.push([d,q]));L.sort((a,b)=>a[0]-b[0]);near.value=L.length>tCap?L[tCap][0]:tR;tEye.value.set(x,0,z);const S_=new Set();for(const t of T_)if(!S_.has(t[0])){S_.add(t[0]);t[0].n=0}
    for(let k=0;k<Math.min(tCap,L.length);k++){const[V_,i]=T_[L[k][1]],[m,c]=V_.items[i];V_.leaf.setMatrixAt(V_.n,m);V_.leaf.setColorAt(V_.n,c);V_.bark&&V_.bark.setMatrixAt(V_.n,m);V_.n++}
    for(const V_ of S_){V_.leaf.count=V_.n;V_.leaf.instanceMatrix.needsUpdate=V_.leaf.instanceColor.needsUpdate=true;if(V_.bark){V_.bark.count=V_.n;V_.bark.instanceMatrix.needsUpdate=true}}};
  /* 풀: 카메라 둘레에 빽빽하게 */
  const gRet={},grass=R3.grassField(TQ,TINT[0].clone().multiplyScalar(1.5),TINT[1].clone().multiplyScalar(1.15),(x,z)=>{const q=fine.near(x,z,90),d=q?q.d:99;if(d<HW+.75||(q&&(bridge[q.i]||tun[q.i])))return null;const pk=park(x,z),wd=wood(x,z);if(S.city&&!pk&&!wd)return null;const w=waterAt(x,z);if(w!=null)return null;const y=meshH(x,z);if(refL!=null&&y<refL+2.2)return null;if(y>S.snow-150||bIdx.inside(x,z,.6))return null;
    const v=fbm(x/60,z/60);return{y,k:(wd?.35:1)*clamp((d-HW-.6)/1.1,.2,1)*(.55+.45*sstep((vnoise(x/5,z/5)-.2)*2.2)),s:(d<HW+2.4?.5:.8)*(pk?.6:1)*(.55+.75*vnoise(x/9+5,z/9)),dry:clamp(S.dry*1.1+(v-.5)*.9,0,1)}});grass.mesh.layers.set(1);camera.layers.enable(1);scene.add(grass.mesh); // 풀은 물 반사에서 뺀다
  /* 가로등 */
  {const L=[];for(let i=0;i<N;i+=Math.round(36/STEP))if(S.city||bridge[i])for(const sd of[-1,1]){const off=HW+(S.city?3.2:1.2);L.push([P.xs[i]-P.dz[i]*off*sd,rh[i]+(S.city?.18:0),P.zs[i]+P.dx[i]*off*sd,Math.atan2(P.dz[i]*sd,-P.dx[i]*sd)])}
    if(L.length){const im=new THREE.InstancedMesh(lampGeo(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.6}),L.length),m=new THREE.Matrix4();
      L.forEach((p,k)=>{m.makeRotationY(p[3]);m.setPosition(p[0],p[1],p[2]);im.setMatrixAt(k,m)});im.castShadow=true;scene.add(im)}}
  /* 차량 */
  const CARS=S.cars,cars=[],carM=R3.carParts().map(([g,m,p])=>{const im=new THREE.InstancedMesh(g,m,CARS);im.frustumCulled=false;im.castShadow=true;im.userData.p=p;scene.add(im);return im});
  {const pal=['#c9ccce','#0d0f11','#5c0f10','#12304f','#e8e8e6','#3a3f45','#1d2023','#23402f'],cc=new THREE.Color();for(let k=0;k<CARS;k++){cars.push({s:rand()*P.len,v:(9+rand()*7)*(k%2?1:-1),lane:k%2?1:-1});for(const m of carM)if(m.userData.p)m.setColorAt(k,cc.set(pal[k%pal.length]))}}
  /* 자료 출처 */
  const cred=document.createElement('div');cred.textContent=['© OpenStreetMap',sat&&'Sentinel-2 cloudless – s2maps.eu by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016), CC BY 4.0',hdr&&'Poly Haven (CC0)'].filter(Boolean).join(' · ');cred.className='w3cred';cred.style.cssText='position:absolute;left:8px;bottom:3px;font-size:9px;line-height:1.2;color:#fff;opacity:.55;text-shadow:0 0 3px #000;pointer-events:none;max-width:60%';if(MD||sat||hdr)box.appendChild(cred);
  const side=S.left?-1:1;
  let composer=null;
  /* 영화 같은 색감: 대비·채도 살짝, 밝은 곳은 따뜻하게·어두운 곳은 푸르게, 가장자리 비네팅 */
  const GRADE={uniforms:{tDiffuse:{value:null},sat:{value:1.06},con:{value:1.04},vig:{value:.34}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform sampler2D tDiffuse;uniform float sat,con,vig;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);vec3 x=c.rgb;float l=dot(x,vec3(.2126,.7152,.0722));x=mix(vec3(l),x,sat);x=(x-.5)*con+.5;x+=vec3(.012,.005,-.01)*smoothstep(.4,1.,l)+vec3(-.008,.001,.01)*(1.-smoothstep(0.,.4,l));vec2 d=vUv-.5;x*=1.-dot(d,d)*vig;gl_FragColor=vec4(clamp(x,0.,1.),c.a);}'};
  if(POST){composer=new EffectComposer(renderer);composer.addPass(new R3.ScenePass(scene,camera,{sunDir,haze:haze||new THREE.Color(0,0,0),sunColor:sunCol,dens:haze?.000045:0}));composer.addPass(new UnrealBloomPass(new THREE.Vector2(box.clientWidth,box.clientHeight),.09,.5,1.6));composer.addPass(new OutputPass());composer.addPass(new ShaderPass(GRADE))}
  /* 나 · 다른 라이더 · 고스트 */
  const me=R3.makeRider(o.color||'#ff5a36');scene.add(me.g);me.g.rotation.order='YXZ';
  const npcPal=['#2f80ff','#ffd166','#22c55e','#e11d74','#f4f4f4','#ff7a2f','#8b5cf6'],NPC=pk(2,4,6),npcs=[];
  for(let k=0;k<NPC;k++){const c=R3.makeRider(npcPal[k%npcPal.length]);c.g.rotation.order='YXZ';scene.add(c.g);npcs.push({...c,s:0,v:(6+rand()*3.2)*(k%3===2?-1:1),ph:rand()*6,init:false})}
  const ghosts=[];
  let view=o.view==='first'?'first':'third',camPos=new THREE.Vector3(),camInit=false;const CAM={back:3.9,up:1.8,ahead:7,lookY:1.15};
  const placeRider=(c,s,lat,lean)=>{const p=poseAt(s),p2=poseAt(s+1.5),yaw=Math.atan2(p.dx,p.dz),pitch=-Math.atan2(p2.y-p.y,1.5);c.g.position.set(p.x-p.dz*lat,p.y+.08,p.z+p.dx*lat);c.g.rotation.set(pitch,yaw,lean||0);return p};
  /* ---------- 주행 ---------- */
  const poseAt=s=>{s=clamp(s,0,P.len-.01);const f=s/STEP,i=Math.floor(f),t=f-i,j=Math.min(N-1,i+1);return{x:lerp(P.xs[i],P.xs[j],t),z:lerp(P.zs[i],P.zs[j],t),y:lerp(rh[i],rh[j],t),dx:lerp(P.dx[i],P.dx[j],t),dz:lerp(P.dz[i],P.dz[j],t),i}};
  let dd=null,last=0,raf=0,dead=false,warm=1,wTick=0,phase=0,roll=0,first=true;const camQ=new THREE.Quaternion(),tmpM=new THREE.Matrix4(),up=new THREE.Vector3(0,1,0),eye=new THREE.Vector3(),look=new THREE.Vector3(),cm=new THREE.Matrix4(),cq=new THREE.Quaternion(),zAx=new THREE.Vector3(0,0,1),rq=new THREE.Quaternion();
  function frame(ts){if(dead)return;raf=requestAnimationFrame(frame);const st=o.getState();if(!st){api.dispose();return}
    const rd=(ts-(last||ts))/1000,dt=Math.min(.1,rd);last=ts;if(dd==null)dd=st.dist;dd+=(st.paused?0:st.spd)/3600*dt;dd+=(st.dist-dd)*(Math.abs(st.dist-dd)>.3?1:.04);
    const km=o.km,fr=(((dd%km)+km)%km/km+api.gl.off)%1,s=fr*P.len,p=poseAt(s),q=poseAt(s+22),lat=(HW-1.3)*side;
    phase+=(st.paused?0:(st.cad||0))/60*Math.PI*2*dt;
    const turn=Math.atan2(p.dx*q.dz-p.dz*q.dx,p.dx*q.dx+p.dz*q.dz);roll=lerp(roll,clamp(-turn*(st.spd||0)*.02,-.12,.12),1-Math.exp(-dt*3));
    /* 내 자전거와 다리 */
    placeRider(me,s,lat,-roll*1.6);me.update(phase,(st.paused?0:st.spd||0)/3.6*dt/.342);me.g.visible=view==='third';
    if(view==='third'){ // 3인칭: 라이더 뒤·위에서 따라가는 추적 카메라 (도로를 따라 휘어짐)
      const b=poseAt(s-CAM.back);eye.set(b.x-b.dz*lat*.8,Math.max(b.y,p.y-1)+CAM.up,b.z+b.dx*lat*.8);look.set(p.x-p.dz*lat+p.dx*CAM.ahead,p.y+CAM.lookY,p.z+p.dx*lat+p.dz*CAM.ahead);
      if(!camInit||camPos.distanceTo(eye)>40){camPos.copy(eye);camInit=true;first=true}else camPos.lerp(eye,1-Math.exp(-dt*6));eye.copy(camPos)}
    else{eye.set(p.x-p.dz*lat+Math.sin(phase)*.025,p.y+1.55+Math.abs(Math.sin(phase))*.025,p.z+p.dx*lat);look.set(q.x-q.dz*lat,q.y+1.25,q.z+q.dx*lat);camInit=false}
    if(o.inset){if(insN++%25===0)insT=o.inset()||0;if(Math.abs(insT-ins)>.5){ins=lerp(ins,insT,1-Math.exp(-dt*6));const c=renderer.domElement,w=c.clientWidth||innerWidth,h=c.clientHeight||innerHeight;camera.setViewOffset(w,h,0,ins,w,h)}else if(insT===0&&camera.view&&camera.view.enabled)camera.clearViewOffset()}
    camera.position.copy(eye);cm.lookAt(eye,look,up);cq.setFromRotationMatrix(cm);cq.multiply(rq.setFromAxisAngle(zAx,view==='third'?roll*.4:roll));
    if(first){camQ.copy(cq);first=false}else camQ.slerp(cq,1-Math.exp(-dt*5));camera.quaternion.copy(camQ);    
    aimSun(eye.x+p.dx*SR*.6,p.y,eye.z+p.dz*SR*.6);R3.wind.value+=dt;pickTrees(eye.x,eye.z);if(++wTick>=40&&waters.length){wTick=0;wNear=false;for(let r=40;r<=640&&!wNear;r*=2)for(let k=0;k<10;k++)if(waterAt(eye.x+Math.cos(k*.63)*r,eye.z+Math.sin(k*.63)*r)!=null){wNear=true;break}}grass.update(eye.x+p.dx*pk(12,16,22),eye.z+p.dz*pk(12,16,22),warm-->0?400:6);
    /* 다른 라이더: 같은 방향은 바깥 차선, 반대 방향은 맞은편 */
    for(const c of npcs){if(!c.init||Math.abs(c.s-s)>520||c.s<2||c.s>P.len-2){c.s=clamp(s+(c.v>0?1:-1)*(c.init?1:.4)*(rand()<.5?-1:1)*(140+rand()*300),3,P.len-3);c.init=true}
      c.s+=c.v*dt;c.ph+=Math.abs(c.v)/2.1*dt*1.6;const pl=(c.v>0?1:-1)*Math.max(HW-.6,1.6)*side;
      const cp=placeRider(c,c.s,pl,0);if(c.v<0)c.g.rotation.y+=Math.PI;c.update(c.ph,Math.abs(c.v)*dt/.342)}
    /* 고스트 레이스 상대: 기록된 거리 위치에 반투명 라이더 */
    const gs=st.ghosts||[];while(ghosts.length<gs.length){const c=R3.makeRider('#fff',gs[ghosts.length].color||'#9fd3ff');c.g.rotation.order='YXZ';scene.add(c.g);ghosts.push(c)}
    ghosts.forEach((c,k)=>{const gd=gs[k];if(!gd||gd.d==null){c.g.visible=false;return}const gsS=((gd.d%km)+km)%km/km*P.len;c.g.visible=Math.abs(gsS-s)<400;if(c.g.visible){placeRider(c,gsS,lat-.9*side,0);c.update(phase+k)}});
    for(const w of waters)if(w.material.uniforms&&w.material.uniforms.time)w.material.uniforms.time.value+=dt*.6;
    for(let k=0;k<CARS;k++){const c=cars[k];let vv=c.v;for(const q of cars)if(q!==c&&q.lane===c.lane){const g=(q.s-c.s)*c.lane;if(g>0&&g<16)vv=Math.sign(c.v)*Math.min(Math.abs(vv),Math.abs(q.v)*(g<11?.3:1))}c.s+=vv*dt;if(Math.abs(c.s-s)>900||c.s<0||c.s>P.len){c.s=clamp(s+(c.v<0?1:-1)*(300+rand()*500),5,P.len-5)}
      const cp=poseAt(c.s),lo=(c.lane>0?Math.max(.2,HW/2-.9):-HW/2)*side,yaw=Math.atan2(cp.dx*(c.v>0?1:-1),cp.dz*(c.v>0?1:-1));tmpM.makeRotationY(yaw);tmpM.setPosition(cp.x-cp.dz*lo,cp.y+.08,cp.z+cp.dx*lo);for(const m of carM)m.setMatrixAt(k,tmpM)}
    for(const m of carM)m.instanceMatrix.needsUpdate=true;
    /* 느린 기기에서는 그림자·해상도·풀을 단계적으로 줄여 부드러움을 지킨다 */
    if(rd>.004&&rd<.35){fAvg=lerp(fAvg,rd,.04);fT+=rd;if(fT>5&&fAvg>.037&&lod<EASE.length){EASE[lod++]();fT=-1;fAvg=.02}}
    if(half&&(fShadow=!fShadow))sunL.shadow.needsUpdate=true;
    composer?composer.render(dt):renderer.render(scene,camera)}
  let ins=0,insT=0,insN=0,fAvg=.016,fT=-4,lod=0,fShadow=false,half=false;
  const pr=v=>{renderer.setPixelRatio(Math.min(v,devicePixelRatio||1));onResize()};
  const EASE=[...(touch&&POST?[()=>{composer.dispose();composer=null;api.gl.composer=null;scene.fog=fogM}]:[]),...(renderer.getPixelRatio()>1?[()=>pr(1)]:[]),()=>{grass.mesh.count=Math.floor(grass.mesh.count*.5);sunL.shadow.autoUpdate=false;half=true},()=>pr(.75)];
  renderer.domElement.addEventListener('webglcontextlost',()=>{if(!dead&&o.onLost)o.onLost()});
  const onResize=()=>{const w=box.clientWidth||innerWidth,h=box.clientHeight||innerHeight;renderer.setSize(w,h);camera.aspect=w/h;insN=0;ins=1e-3;camera.clearViewOffset();camera.updateProjectionMatrix();if(composer){composer.setPixelRatio(renderer.getPixelRatio());composer.setSize(w,h)}};
  addEventListener('resize',onResize);
  const gH=smooth(rh,8); // 경사 계산용으로 한 번 더 고른 도로 높이
  const api={
    info:{tq:TQ,post:POST,len:Math.round(P.len),dem:hasDem,map:!!MD,buildings:bIdxX.length,trees:treeN,photo:!!hdr,sat:!!sat,bSrc,sea:seaL,lake:lakeL==null?null:Math.round(lakeL*10)/10,bridges:bridge.reduce((a,b)=>a+b,0)*STEP,tunnels:tSpans.map(([a,b])=>[+(a/N).toFixed(3),+(b/N).toFixed(3)])},
    // 실제 도로 경사(%): 앞뒤 40m씩, 다리 진입로·DEM 잡음을 줄여 −12~15%로 제한
    gradeAt:fr=>{const i=Math.round(clamp(fr,0,1)*(N-1)),a=Math.max(0,i-10),b=Math.min(N-1,i+10);return b>a?clamp((gH[b]-gH[a])/((b-a)*STEP)*100,-12,15):0},
    // 고도 그래프용: 경로를 n등분한 지점의 높이(m)
    profile:n=>Array.from({length:n+1},(_,k)=>Math.round(gH[Math.round(k/n*(N-1))]*10)/10),
    gl:{renderer,scene,camera,composer,off:0,get lod(){return lod}}, // 개발 확인용
    // 시점: 'third'(내 라이더 뒤에서) · 'first'(라이더 눈높이)
    get view(){return view},setView(v){view=v==='first'?'first':'third'},
    dispose(){if(dead)return;dead=true;cancelAnimationFrame(raf);removeEventListener('resize',onResize);scene.traverse(x=>{x.geometry&&x.geometry.dispose();if(x.material){for(const m of[].concat(x.material)){for(const k in m)if(m[k]&&m[k].isTexture)m[k].dispose();m.dispose()}}});envRT&&envRT.dispose();pm&&pm.dispose();for(const t of new Set(T_.map(t=>t[0])))t.rt.forEach(x=>x.dispose());composer&&composer.dispose();renderer.dispose();renderer.domElement.remove();cred.remove()}
  };
  raf=requestAnimationFrame(frame);if(location.hostname==='localhost')window.__w=api;
  return api;
}
