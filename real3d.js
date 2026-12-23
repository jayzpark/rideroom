// 라이드룸 · 실사 재질 모음 (world3d.js 가 사용)
// 사진 스캔 재질·HDR 하늘: Poly Haven (CC0). 위성사진: Sentinel-2 cloudless 2016 by EOX (CC BY 4.0).
// 하나라도 못 받으면 null 을 돌려주고, 부르는 쪽이 그려서 만든 재질로 대신한다.
import * as THREE from 'three';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
import {Pass,FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const PH='https://dl.polyhaven.org/file/ph-assets/';
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),sstep=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
const mkRand=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const V=(x,y,z)=>new THREE.Vector3(x,y,z);

/* ---------- 이미지 ---------- */
const STORE='rideroom-assets-1';
/* 한 번 받은 사진 재질은 이 기기에 저장해 두고 다시 쓴다 (다음 주행부터 빠르고 데이터도 안 씀) */
async function stored(u){let c=null;try{c=await caches.open(STORE);const h=await c.match(u);if(h)return h.blob()}catch(e){c=null}const q=await fetch(u);if(!q.ok)throw new Error(q.status);if(c)c.put(u,q.clone()).catch(()=>{});return q.blob()}
const load=u=>new Promise(r=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>r(i);i.onerror=()=>r(null);i.src=u});
export const img=(u,ms=20000)=>Promise.race([u.startsWith(PH)?stored(u).then(async b=>{const o=URL.createObjectURL(b),i=await load(o);URL.revokeObjectURL(o);return i}).catch(()=>null):load(u),new Promise(r=>setTimeout(()=>r(null),ms))]);
export const photo=(n,map='diff',res='1k')=>img(`${PH}Textures/jpg/${res}/${n}/${n}_${map}_${res}.jpg`);
const modelImg=(m,part,map)=>img(`${PH}Models/jpg/1k/${m}/${m}_${part}_${map}_1k.jpg`);
export const cvs=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d',{willReadFrequently:true})]};
export const tex=(c,srgb=true,aniso=8)=>{const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=aniso;return t};
export function photoTex(im,srgb=true,rx=1,ry=1){if(!im)return null;const t=new THREE.Texture(im);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.repeat.set(rx,ry);t.needsUpdate=true;return t}
/* 평균 밝기를 맞춰 색을 입히기 좋은 재질로. neutral=1 이면 색조를 완전히 뺌 */
function normalise(d,neutral,target){let r=0,g=0,b=0,n=0;for(let i=0;i<d.length;i+=64){r+=d[i];g+=d[i+1];b+=d[i+2];n++}r/=n;g/=n;b/=n;const kr=target/lerp((r+g+b)/3,r,neutral),kg=target/lerp((r+g+b)/3,g,neutral),kb=target/lerp((r+g+b)/3,b,neutral);
  for(let i=0;i<d.length;i+=4){d[i]=Math.min(255,d[i]*kr);d[i+1]=Math.min(255,d[i+1]*kg);d[i+2]=Math.min(255,d[i+2]*kb)}}
/* 밝기를 높이로 보고 법선맵(RG) 만들기 */
function normalsOf(d,N,M,str,out,off=0,step=4){const H=new Float32Array(N*M);for(let i=0;i<N*M;i++)H[i]=(d[i*4]+d[i*4+1]+d[i*4+2])/765;
  for(let y=0;y<M;y++)for(let x=0;x<N;x++){const xl=y*N+(x+N-1)%N,xr=y*N+(x+1)%N,yu=((y+M-1)%M)*N+x,yd=((y+1)%M)*N+x,nx=(H[xl]-H[xr])*str,ny=(H[yd]-H[yu])*str,l=1/Math.hypot(nx,ny,1),o=off+(y*N+x)*step;out[o]=(nx*l*.5+.5)*255;out[o+1]=(ny*l*.5+.5)*255;out[o+2]=(l*.5+.5)*255;out[o+3]=255}}
export function normalTex(c,str){const g=c.getContext('2d'),w=c.width,h=c.height,d=g.getImageData(0,0,w,h).data,im=new ImageData(w,h);normalsOf(d,w,h,str,im.data);const[c2,g2]=cvs(w,h);g2.putImageData(im,0,0);return tex(c2,false)}

/* 색을 입혀 쓰는 재질: 평균을 맞춘 사진 + 사진에서 뽑은 법선 */
export function tintSet(im,o={}){const N=o.size||1024,[c,g]=cvs(N),R=mkRand(9);g.fillStyle='#ccc';g.fillRect(0,0,N,N);if(im)g.drawImage(im,0,0,N,N);else for(let i=0;i<30000;i++){const v=150+R()*90;g.fillStyle=`rgba(${v},${v},${v},.5)`;g.fillRect(R()*N,R()*N,3,3)}
  const d=g.getImageData(0,0,N,N);normalise(d.data,o.neutral??.8,o.target??200);g.putImageData(d,0,0);const map=tex(c),nor=normalTex(c,o.str??3);for(const t of[map,nor])t.repeat.set(o.rx||1,o.ry||o.rx||1);return{map,nor}}
/* 도심 1층 상점 4칸 */
export function shopSet(HQ){const H=HQ?512:256,k=H/512,[c,g]=cvs(H*4,H),[hc,h]=cvs(H*4,H),[rc,r]=cvs(H*4,H),R=mkRand(303);g.fillStyle='#cfcac2';g.fillRect(0,0,H*4,H);h.fillStyle='#909090';h.fillRect(0,0,H*4,H);r.fillStyle='rgb(0,200,0)';r.fillRect(0,0,H*4,H);
  const pal=['#27352f','#4a2320','#23303f','#2a2927'],awn=['#7d2f2a','#2f4a3c','#c9bfa8','#33455c'];
  for(let i=0;i<4;i++){const X=i*H,q=v=>v*k,b=(x,y,w,hh,col,ht,rm)=>{g.fillStyle=col;g.fillRect(X+q(x),q(y),q(w),q(hh));if(ht!=null){h.fillStyle=`rgb(${ht},${ht},${ht})`;h.fillRect(X+q(x),q(y),q(w),q(hh))}if(rm){r.fillStyle=rm;r.fillRect(X+q(x),q(y),q(w),q(hh))}};
    b(14,30,484,482,pal[i],170,'rgb(0,110,20)');b(22,40,468,58,pal[i],200);for(let a=0;a<7+i;a++)b(150+a*22,58,12+R()*6,24,'#d9cfae',215,'rgb(0,90,120)');
    const win=(x,w)=>{b(x,116,w,300,'#0f1214',60,'rgb(0,18,40)');const gr=g.createRadialGradient(X+q(x+w/2),q(210),0,X+q(x+w/2),q(260),q(w*.75));gr.addColorStop(0,'rgba(255,214,150,.62)');gr.addColorStop(1,'rgba(60,42,26,.12)');g.fillStyle=gr;g.fillRect(X+q(x),q(116),q(w),q(300));
      g.filter=`blur(${Math.max(1,q(9))}px)`;for(let a=0;a<9;a++){const hh=30+R()*110,t=60+R()*120;g.fillStyle=`rgba(${t*1.1},${t*(.7+R()*.35)},${t*(.5+R()*.4)},.75)`;g.fillRect(X+q(x+4+R()*(w-34)),q(416-hh),q(14+R()*22),q(hh))}g.filter='none';for(let a=0;a<3;a++){g.fillStyle='rgba(255,236,196,.95)';g.beginPath();g.arc(X+q(x+w*(.2+a*.3)),q(136),q(5),0,7);g.fill()}
      const s=g.createLinearGradient(X+q(x),0,X+q(x+w),q(300));s.addColorStop(0,'rgba(190,210,225,.2)');s.addColorStop(.35,'rgba(190,210,225,.03)');s.addColorStop(.5,'rgba(190,210,225,.16)');s.addColorStop(1,'rgba(190,210,225,.02)');g.fillStyle=s;g.fillRect(X+q(x),q(116),q(w),q(300))};
    win(34,190);win(236,120);b(372,116,106,390,'#191b1c',120,'rgb(0,110,60)');win(384,82);b(462,300,6,60,'#c8b88a',230,'rgb(0,60,200)');
    if(i%2===0){for(let a=0;a<26;a++){g.fillStyle=a%2?awn[i]:'#e4dfd2';g.fillRect(X+q(20+a*18.2),q(98),q(18.4),q(44));h.fillStyle='rgb(235,235,235)';h.fillRect(X+q(20+a*18.2),q(98),q(18.4),q(44))}r.fillStyle='rgb(0,220,0)';r.fillRect(X+q(20),q(98),q(473),q(44));g.fillStyle='rgba(0,0,0,.4)';g.fillRect(X+q(20),q(142),q(473),q(16))}}
  const map=tex(c),nor=normalTex(hc,2),rm=tex(rc,false);for(const t of[map,nor,rm])t.repeat.set(.25,1);return{map,nor,rm}}
/* 길가 자갈 띠: 바깥쪽으로 불규칙하게 사라지는 투명도 */
export function shoulderTex(im){const N=512,[c,g]=cvs(N),R=mkRand(17);if(im)for(const x of[0,1])for(const y of[0,1])g.drawImage(im,x*N/2,y*N/2,N/2,N/2);else{g.fillStyle='#8a857a';g.fillRect(0,0,N,N)}const d=g.getImageData(0,0,N,N),p=d.data;normalise(p,.7,112);const e=new Float32Array(N);for(let y=0;y<N;y++)e[y]=.5+.16*Math.sin(y/N*6.283*3+1)+.1*Math.sin(y/N*6.283*7+2)+.08*Math.sin(y/N*6.283*17);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4,u=x/N;p[i+3]=255*clamp((e[y]+(p[i]-112)/300+(R()-.5)*.22-u)*4,0,1)*sstep(0,.03,u);p[i]*=1.02;p[i+2]*=.9}g.putImageData(d,0,0);const t=tex(c);t.wrapS=THREE.ClampToEdgeWrapping;return t}

/* ---------- HDR 하늘 ---------- */
export async function loadSky(name,res='2k',ms=25000){
  try{const t=await Promise.race([stored(`${PH}HDRIs/hdr/${res}/${name}_${res}.hdr`).then(b=>b.arrayBuffer()).then(b=>{const d=new RGBELoader().setDataType(THREE.HalfFloatType).parse(b),t=new THREE.DataTexture(d.data,d.width,d.height,THREE.RGBAFormat,d.type);t.flipY=true;t.colorSpace=THREE.LinearSRGBColorSpace;return t}),new Promise((_,j)=>setTimeout(()=>j(new Error('timeout')),ms))]);return t}catch(e){return null}}
/* 해가 원하는 방위(az, x축 기준 라디안)에 오도록 가로로 돌리고, 해의 세기와 하늘빛을 측정 */
export function prepSky(t,az){
  const W=t.image.width,H=t.image.height,src=t.image.data,f=THREE.DataUtils.fromHalfFloat,th=THREE.DataUtils.toHalfFloat;let best=-1,bx=0,by=0;
  for(let y=0;y<H/2;y+=2)for(let x=0;x<W;x+=2){const i=(y*W+x)*4,l=f(src[i])+f(src[i+1])+f(src[i+2]);if(l>best){best=l;bx=x;by=y}}
  const el=(.5-(by+.5)/H)*Math.PI,want=((az/(Math.PI*2)+.5)%1+1)%1,shift=Math.round(want*W)-bx,out=new Uint16Array(src.length),CAP=24;
  const E=[0,0,0],hz=[0,0,0];let hn=0;
  for(let y=0;y<H;y++){const e=(.5-(y+.5)/H)*Math.PI,ce=Math.cos(e),se=Math.sin(e),dO=(Math.PI/H)*(2*Math.PI/W)*ce;
    for(let x=0;x<W;x++){const i=(y*W+x)*4,o=(y*W+((x+shift)%W+W)%W)*4;let r=f(src[i]),g=f(src[i+1]),b=f(src[i+2]);const m=Math.max(r,g,b);if(m>CAP){const k=CAP/m;r*=k;g*=k;b*=k}
      const near=Math.abs(x-bx)<W*.02&&Math.abs(y-by)<H*.04;
      if(se>0&&!near){E[0]+=r*se*dO;E[1]+=g*se*dO;E[2]+=b*se*dO}
      if(e>.02&&e<.12){hz[0]+=r;hz[1]+=g;hz[2]+=b;hn++}
      out[o]=th(r);out[o+1]=th(g);out[o+2]=th(b);out[o+3]=th(1)}}
  const hzn=hz.map(v=>v/hn);
  /* 지평선 아래는 땅에서 반사된 빛 */
  const gr=[E[0]*.13,E[1]*.13,E[2]*.09];for(let y=Math.floor(H*.5);y<H;y++){const k=sstep(.5,.56,y/H);for(let x=0;x<W;x++){const o=(y*W+x)*4;for(let c=0;c<3;c++)out[o+c]=th(lerp(Math.min(f(out[o+c]),hzn[c]*1.6),gr[c],k))}}
  t.image={data:out,width:W,height:H};t.mapping=THREE.EquirectangularReflectionMapping;t.wrapS=THREE.RepeatWrapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;
  return{tex:t,dir:V(Math.cos(el)*Math.cos(az),Math.sin(el),Math.cos(el)*Math.sin(az)),E:(E[0]+E[1]+E[2])/3,hz:hzn,el}}
export function skyDome(t,gain=1){const m=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false,uniforms:{t:{value:t},g:{value:gain}},
    vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);gl_Position=p.xyww;}',
    // 확대해도 계단이 안 보이게 쌍삼차 보간
    fragmentShader:`uniform sampler2D t;uniform float g;varying vec3 d;
     vec4 cub(float v){vec4 n=vec4(1.,2.,3.,4.)-v,s=n*n*n;float x=s.x,y=s.y-4.*s.x,z=s.z-4.*s.y+6.*s.x;return vec4(x,y,z,6.-x-y-z)/6.;}
     void main(){vec3 v=normalize(d);vec2 sz=vec2(textureSize(t,0)),uv=vec2(atan(v.z,v.x)/6.2831853+.5,asin(clamp(v.y,-1.,1.))/3.14159265+.5);vec2 q=uv*sz-.5,f=fract(q);q-=f;vec4 xc=cub(f.x),yc=cub(f.y),c=q.xxyy+vec2(-.5,1.5).xyxy,s=vec4(xc.xz+xc.yw,yc.xz+yc.yw),o=(c+vec4(xc.yw,yc.yw)/s)/sz.xxyy;
      float a=s.x/(s.x+s.y),b=s.z/(s.z+s.w);vec3 r=mix(mix(textureLod(t,o.yw,0.).rgb,textureLod(t,o.xw,0.).rgb,a),mix(textureLod(t,o.yz,0.).rgb,textureLod(t,o.xz,0.).rgb,a),b);gl_FragColor=vec4(r*g,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`}));
  m.frustumCulled=false;m.renderOrder=-1000;return m}

/* ---------- 위성사진 (먼 산·들·도시의 실제 색) ---------- */
export async function loadSat(P,x0,z0,x1,z1,size){
  const lonX=(lon,z)=>(lon+180)/360*2**z,latY=(lat,z)=>{const r=lat*Math.PI/180;return(1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*2**z},yLat=(Y,z)=>Math.atan(Math.sinh(Math.PI*(1-2*Y/2**z)))*180/Math.PI;
  const a=P.toLL(x0,z1),b=P.toLL(x1,z0);let z=13,X0,X1,Y0,Y1;for(;z>6;z--){X0=Math.floor(lonX(a[1],z));X1=Math.floor(lonX(b[1],z));Y0=Math.floor(latY(b[0],z));Y1=Math.floor(latY(a[0],z));if((X1-X0+1)*(Y1-Y0+1)<=110)break}
  const[c,g]=cvs(size),J=[];let ok=0;g.fillStyle='#4d5a3a';g.fillRect(0,0,size,size);
  for(let X=X0;X<=X1;X++)for(let Y=Y0;Y<=Y1;Y++)J.push(img(`https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/${z}/${Y}/${X}.jpg`,12000).then(i=>{if(!i)return;ok++;const n=2**z,p=P.toXZ(yLat(Y,z),X/n*360-180),q=P.toXZ(yLat(Y+1,z),(X+1)/n*360-180),k=size/(x1-x0),k2=size/(z1-z0);g.drawImage(i,(p[0]-x0)*k,(p[1]-z0)*k2,(q[0]-p[0])*k+1,(q[1]-p[1])*k2+1)}));
  await Promise.all(J);if(ok<J.length*.5)return null;const t=new THREE.CanvasTexture(c);t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}

/* ---------- 땅: 8가지 사진 재질을 섞는 셰이더 ---------- */
export const LAYERS=['leafy_grass','withered_grass','rock_face_04','coast_sand_01','gravel_floor_02','forest_leaves_03','snow_02','concrete_pavement'];
export async function loadGround(size){
  const ims=await Promise.all(LAYERS.map(n=>photo(n))),R=mkRand(5);
  const A=new Uint8Array(size*size*4*8),B=new Uint8Array(size*size*4*8),[c,g]=cvs(size),str=[3,3,6,3,5,5,2,3];
  for(let k=0;k<8;k++){g.fillStyle='#888';g.fillRect(0,0,size,size);if(ims[k])g.drawImage(ims[k],0,0,size,size);else for(let i=0;i<size*30;i++){const v=70+R()*130,s=(k===2||k===4||k===5?2+R()*7:1+R()*2)*size/1024,a=R()*6.3;g.fillStyle=`rgba(${v},${v},${v},.5)`;g.save();g.translate(R()*size,R()*size);g.rotate(a);g.fillRect(0,0,s,k<2?s*5:s);g.restore()}const im=g.getImageData(0,0,size,size),d=im.data;normalise(d,k===5?.6:.85,140);
    normalsOf(d,size,size,str[k]*size/1024,B,k*size*size*4);for(let i=0;i<size*size;i++)d[i*4+3]=clamp((d[i*4]+d[i*4+1]+d[i*4+2])/3,1,255);A.set(d,k*size*size*4);await new Promise(r=>setTimeout(r))}
  const mk=(D,srgb)=>{const t=new THREE.DataArrayTexture(D,size,size,8);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t};
  return{a:mk(A,true),n:mk(B,false)}}
export function groundMaterial(G,tints,sat,rect){
  const m=new THREE.MeshStandardMaterial({roughness:.96,metalness:0,envMapIntensity:1});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uGA:{value:G.a},uGN:{value:G.n},uTint:{value:tints},uSat:{value:sat},uRect:{value:rect},uSatOn:{value:sat?1:0}});
    s.vertexShader='attribute vec4 aW0,aW1;varying vec4 vW0,vW1;varying vec3 vWP,vWN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW0=aW0;vW1=aW1;vWP=(modelMatrix*vec4(position,1.)).xyz;vWN=normal;');
    s.fragmentShader=`precision highp sampler2DArray;varying vec4 vW0,vW1;varying vec3 vWP,vWN;uniform sampler2DArray uGA,uGN;uniform sampler2D uSat;uniform vec3 uTint[8];uniform vec4 uRect;uniform float uSatOn;vec3 gN;
     float h21(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
     float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
    `+s.fragmentShader.replace('#include <map_fragment>',`{
      vec2 p=vWP.xz;float W[8];W[0]=vW0.x;W[1]=vW0.y;W[2]=vW0.z;W[3]=vW0.w;W[4]=vW1.x;W[5]=vW1.y;W[6]=vW1.z;W[7]=vW1.w;
      float SC[8];SC[0]=.36;SC[1]=.36;SC[2]=.12;SC[3]=.3;SC[4]=.5;SC[5]=.4;SC[6]=.2;SC[7]=.25;
      float dist=length(vWP-cameraPosition),m1=vn(p*.021),m2=vn(p*.11+7.),m3=vn(p*.9);
      float g0=W[0];W[0]=g0*(1.-smoothstep(.55,.85,m1*.6+m2*.4)*.55);W[1]+=g0-W[0];
      vec3 acc=vec3(0.),ref=vec3(0.),nA=vec3(0.);float ws=0.;vec2 px=dFdx(p),py=dFdy(p);vec3 wx=dFdx(vWP),wy=dFdy(vWP);vec3 aN=abs(vWN);
      for(int i=0;i<8;i++){if(W[i]<.02)continue;float k=SC[i];vec2 u=p*k,ux=px*k,uy=py*k;
        if(i==2&&aN.y<.8){if(aN.x>aN.z){u=vWP.zy*k;ux=wx.zy*k;uy=wy.zy*k;}else{u=vWP.xy*k;ux=wx.xy*k;uy=wy.xy*k;}}
        vec2 u2=mat2(.8,.6,-.6,.8)*u*.27+.37;mat2 R=mat2(.8,.6,-.6,.8);
        vec4 a=textureGrad(uGA,vec3(u,float(i)),ux,uy),b=textureGrad(uGA,vec3(u2,float(i)),R*ux*.27,R*uy*.27);
        float far=smoothstep(8.,60.,dist);vec3 c=mix(a.rgb,b.rgb,.35+.35*far)/.262;float hh=mix(a.a,b.a,.35);
        float w=W[i]*mix(.25+hh*1.5,1.,far);
        vec3 nn=textureGrad(uGN,vec3(u,float(i)),ux,uy).xyz*2.-1.;
        acc+=c*uTint[i]*w;ref+=uTint[i]*w;nA+=nn*w;ws+=w;}
      ws=max(ws,.001);acc/=ws;ref/=ws;nA/=ws;
      acc*=.78+.44*mix(m2,m1,.5);acc*=.9+.2*m3;
      if(uSatOn>.5){vec2 su=(p-uRect.xy)/uRect.zw;if(su.x>0.&&su.x<1.&&su.y>0.&&su.y<1.){vec3 s=texture2D(uSat,su).rgb;float l=dot(s,vec3(.3,.6,.1));s=mix(vec3(l),s,.96)*vec3(1.86,1.75,1.6)+.004;
         float det=dot(acc,vec3(.3,.6,.1))/max(.01,dot(ref,vec3(.3,.6,.1)));float k=mix(.1,.9,smoothstep(20.,450.,dist))*(1.-clamp(vW1.x*1.4,0.,1.))*(1.-.75*vW1.z);/* 먼 산: 위성사진 해상도보다 잔 나무·바위 결을 더한다 */
         float ff=smoothstep(250.,900.,dist)*(1.-smoothstep(5000.,14000.,dist)),q1=vn(p*.045),q2=vn(p*.13+3.1),q3=vn(p*.31+9.),gr=clamp((s.g-max(s.r,s.b)*.92)*14.,0.,1.);
         s*=mix(vec3(1.),vec3(1.22,1.,.6),gr);s*=mix(1.,mix(.72+.5*q1*q2*2.,.42+1.25*q2*q3*1.6+.25*q1,gr),ff);
         acc=mix(acc,s*mix(1.,det,.8),k);}}
      gN=normalize(vWN+vec3(nA.x,0.,-nA.y)*1.1*(1.-smoothstep(30.,160.,dist)));
      {float ff=smoothstep(250.,800.,dist)*(1.-smoothstep(4000.,12000.,dist))*(1.-vW1.z*.5);if(ff>.01){float e=3.,a=vn(p*.05)+vn(p*.13+3.1)*.6,b=vn((p+vec2(e,0.))*.05)+vn((p+vec2(e,0.))*.13+3.1)*.6,c=vn((p+vec2(0.,e))*.05)+vn((p+vec2(0.,e))*.13+3.1)*.6;gN=normalize(gN+vec3(a-b,0.,a-c)*1.7*ff);}}
      diffuseColor.rgb=acc;}`)
      .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(gN,0.)).xyz);')};
  return m}

/* ---------- 도로 ---------- */
export function roadTexture(im,center,mark,W,HQ){
  const w=HQ?2048:1024,h=HQ?4096:2048,LEN=24,[c,g]=cvs(w,h),R=mkRand(77),sx=w/W,sy=h/LEN; // 가로 W미터 × 세로 24미터
  if(im){const T=3;for(let x=0;x<W+T;x+=T)for(let y=0;y<LEN;y+=T)g.drawImage(im,x*sx,y*sy,T*sx+1,T*sy+1);g.globalCompositeOperation='multiply';g.fillStyle='#8d8a83';g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over'}
  else{g.fillStyle='#4a4b4d';g.fillRect(0,0,w,h);for(let i=0;i<60000;i++){const v=40+R()*90;g.fillStyle=`rgba(${v},${v},${v},.5)`;g.fillRect(R()*w,R()*h,2,2)}}
  /* 바퀴 자국: 살짝 밝고 매끈하게, 차선 가운데는 기름때 */
  for(const u of[.13,.37,.63,.87]){const q=g.createLinearGradient((u-.07)*w,0,(u+.07)*w,0);q.addColorStop(0,'rgba(190,188,184,0)');q.addColorStop(.5,'rgba(190,188,184,.13)');q.addColorStop(1,'rgba(190,188,184,0)');g.fillStyle=q;g.fillRect((u-.07)*w,0,.14*w,h)}
  for(const u of[.25,.75]){const q=g.createLinearGradient((u-.05)*w,0,(u+.05)*w,0);q.addColorStop(0,'rgba(20,20,22,0)');q.addColorStop(.5,'rgba(20,20,22,.2)');q.addColorStop(1,'rgba(20,20,22,0)');g.fillStyle=q;g.fillRect((u-.05)*w,0,.1*w,h)}
  /* 넓은 얼룩, 보수 흔적, 금 */
  for(let i=0;i<70;i++){const x=R()*w,y=R()*h,r=(.3+R()*1.1)*sx,q=g.createRadialGradient(x,y,0,x,y,r),d=R()<.5;q.addColorStop(0,d?'rgba(15,15,17,.1)':'rgba(180,176,168,.08)');q.addColorStop(1,'rgba(90,90,90,0)');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)}
  if(mark){g.fillStyle='rgba(28,28,30,.2)';g.fillRect(w*.6,h*.31,w*.19,h*.05)}
  for(let k=0;k<(mark?9:5);k++){let x=R()*w,y=R()*h,a=R()*6.3;g.strokeStyle=R()<.35?'rgba(14,14,15,.8)':'rgba(16,16,18,.5)';g.lineWidth=(R()<.35?.03:.008)*sx;g.beginPath();g.moveTo(x,y);for(let i=0;i<40;i++){a+=(R()-.5)*.9;x+=Math.cos(a)*.1*sx;y+=Math.sin(a)*.1*sy;g.lineTo(x,y)}g.stroke()}
  if(mark){const[c2,g2]=cvs(w,h),lw=.12*sx;g2.fillStyle='#d9d8d0';g2.fillRect(w*.045,0,lw,h);g2.fillRect(w*.955-lw,0,lw,h);const yel=center!=='#f2f2ea';g2.fillStyle=yel?'#cf9f24':'#d9d8d0';if(yel){g2.fillRect(w*.5-lw*1.4,0,lw,h);g2.fillRect(w*.5+lw*.4,0,lw,h)}else for(let k=0;k<3;k++)g2.fillRect(w*.5-lw/2,h*(k/3),lw,h/3*.5);
    g2.globalCompositeOperation='destination-out';for(let i=0;i<(HQ?60000:20000);i++){g2.fillStyle=`rgba(0,0,0,${R()*.75})`;const s=1+R()*R()*(HQ?9:5);g2.fillRect(R()*w,R()*h,s,s*(.5+R()))}g.globalAlpha=.9;g.drawImage(c2,0,0);g.globalAlpha=1}
  /* 가장자리 흙먼지 */
  for(const s of[0,1])for(let i=0;i<(HQ?9000:3000);i++){const t=R()**2.4*.075,x=(s?1-t:t)*w;g.fillStyle=`rgba(${120+R()*50},${106+R()*42},${80+R()*34},${.16+R()*.3})`;const r=1+R()*(HQ?6:3);g.fillRect(x-r/2,R()*h,r,r)}
  return tex(c,true,16)}

/* ---------- 건물 외벽: 4×4칸(칸마다 4m×3.2m) 색·법선·거칠기 ---------- */
export function facadeSet(kind,im,HQ,seed=5){
  const N=HQ?2048:1024,C=N/4,k=C/512,R=mkRand(seed*7919+13),[c,g]=cvs(N),[hc,h]=cvs(N),[rc,r]=cvs(N);
  g.fillStyle='#d8d8d8';g.fillRect(0,0,N,N);const glassy=kind==='glass';
  if(im){const T=N/(kind==='brick'?7:4);const[t,tg]=cvs(512);tg.drawImage(im,0,0,512,512);const d=tg.getImageData(0,0,512,512);normalise(d.data,.95,kind==='brick'?204:210);tg.putImageData(d,0,0);for(let x=0;x<N;x+=T)for(let y=0;y<N;y+=T)g.drawImage(t,x,y,T+1,T+1)}
  h.fillStyle='#909090';h.fillRect(0,0,N,N);h.globalAlpha=kind==='brick'?.5:.22;h.filter='grayscale(1)';h.drawImage(c,0,0);h.filter='none';h.globalAlpha=1;
  r.fillStyle='rgb(0,222,0)';r.fillRect(0,0,N,N);
  const box=(x,y,w,hh,col,ht,rm)=>{g.fillStyle=col;g.fillRect(x,y,w,hh);if(ht!=null){h.fillStyle=`rgb(${ht},${ht},${ht})`;h.fillRect(x,y,w,hh)}if(rm){r.fillStyle=rm;r.fillRect(x,y,w,hh)}};
  const GL='rgb(0,26,60)';
  const pane=(x,y,w,hh)=>{const q=g.createLinearGradient(0,y,0,y+hh),t=R();q.addColorStop(0,t<.5?'#28323b':'#1b2228');q.addColorStop(1,t<.5?'#12171b':'#0c0f12');g.fillStyle=q;g.fillRect(x,y,w,hh);
    if(R()<.62&&!glassy){const cw=w*(.14+R()*.28),v=150+R()*70;for(const s of[0,1]){const x0=s?x+w-cw:x;for(let i=0;i<cw;i+=3*k){const f=v*(.55+.45*Math.sin(i/(7*k)));g.fillStyle=`rgba(${f},${f*.96},${f*.88},.62)`;g.fillRect(x0+i,y,3*k+1,hh)}}}
    else if(R()<.4&&!glassy){const b=hh*(.2+R()*.6);g.fillStyle='rgba(196,190,176,.7)';g.fillRect(x,y,w,b)}
    if(R()<.07){g.fillStyle='rgba(255,206,130,.4)';g.fillRect(x,y,w,hh)}
    h.fillStyle='rgb(58,58,58)';h.fillRect(x,y,w,hh);r.fillStyle=GL;r.fillRect(x,y,w,hh)};
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){const X=i*C,Y=j*C,q=v=>v*k;
    if(glassy){box(X,Y,C,C,'#5d666d',120,'rgb(0,90,150)');for(let a=0;a<3;a++)pane(X+q(8+a*168),Y+q(10),q(160),q(372));box(X,Y+q(392),C,q(112),'#39444c',100,'rgb(0,70,120)');continue}
    if(kind==='apt'){box(X+q(36),Y+q(60),q(440),q(330),'#c9ccce',70);pane(X+q(48),Y+q(74),q(204),q(300));pane(X+q(262),Y+q(74),q(204),q(300));box(X+q(24),Y+q(330),q(464),q(78),'#e2e3e2',215,'rgb(0,170,0)');for(let a=0;a<22;a++)box(X+q(34+a*21),Y+q(270),q(5),q(62),'#8d9296',200,'rgb(0,110,160)');box(X+q(24),Y+q(262),q(464),q(9),'#9a9fa3',210,'rgb(0,110,160)');box(X,Y+q(492),C,q(20),'#b9bbba',175);continue}
    const wx=q(158),wy=q(92),ww=q(196),wh=q(298);
    if(kind==='stone'){for(const y of[0,128,256,384]){g.fillStyle='rgba(0,0,0,.18)';g.fillRect(X,Y+q(y),C,q(3));h.fillStyle='rgb(92,92,92)';h.fillRect(X,Y+q(y),C,q(5))}}
    /* 창틀 둘레, 인방, 창턱 */
    box(wx+X-q(20),wy+Y-q(22),ww+q(40),wh+q(36),kind==='brick'?'#c8c2b6':'#ececec',176);box(X+wx-q(30),Y+wy-q(40),ww+q(60),q(22),kind==='brick'?'#bdb6a9':'#f4f4f4',225);
    box(X+wx-q(3),Y+wy-q(3),ww+q(6),wh+q(6),'#3a3a38',70);box(X+wx,Y+wy,ww,wh,R()<.85?'#efeeea':'#4a5650',104,'rgb(0,120,0)');
    const m=q(11),mid=q(9),top=q(92);for(const a of[0,1]){const px=X+wx+m+a*((ww-m*2+mid)/2),pw=(ww-m*2-mid)/2;pane(px,Y+wy+m,pw,top-m);pane(px,Y+wy+top+mid,pw,wh-top-mid-m)}
    box(X+wx-q(30),Y+wy+wh+q(2),ww+q(60),q(20),kind==='brick'?'#c9c3b7':'#f2f2f2',235);g.fillStyle='rgba(0,0,0,.32)';g.fillRect(X+wx-q(26),Y+wy+wh+q(22),ww+q(52),q(9));
    const st=g.createLinearGradient(0,Y+wy+wh+q(30),0,Y+C);st.addColorStop(0,'rgba(50,46,40,.2)');st.addColorStop(1,'rgba(50,46,40,0)');g.fillStyle=st;for(const a of[.06,.9])g.fillRect(X+wx-q(26)+ww*a,Y+wy+wh+q(30),q(18),q(80));
    if(kind==='shutter'){const sc=['#5b6f62','#6c7f88','#7a5f4a','#8d9490'][Math.floor(seed)%4];for(const s of[0,1]){const x=s?X+wx+ww+q(8):X+wx-q(98);box(x,Y+wy-q(4),q(90),wh+q(8),sc,190,'rgb(0,170,0)');for(let y=q(8);y<wh-q(4);y+=q(12)){g.fillStyle='rgba(0,0,0,.28)';g.fillRect(x+q(8),Y+wy+y,q(74),q(4));h.fillStyle='rgb(150,150,150)';h.fillRect(x+q(8),Y+wy+y,q(74),q(5))}}}
    if(kind==='iron'){for(let a=0;a<=20;a++)box(X+wx-q(14)+a*q(11),Y+wy+wh-q(84),q(4),q(84),'#1d1f21',240,'rgb(0,120,120)');box(X+wx-q(18),Y+wy+wh-q(90),ww+q(36),q(8),'#1d1f21',245,'rgb(0,120,120)')}
    if(j%2===0){box(X,Y+q(498),C,q(14),kind==='brick'?'#c4bdb0':'#efefef',200)}}
  const map=tex(c),nor=normalTex(hc,HQ?3.2:1.8),rm=tex(rc,false);for(const t of[map,nor,rm])t.repeat.set(.25,.25);return{map,nor,rm}}

/* ---------- 나무 ---------- */
const cutout=(d,a,x,y,w,h)=>{const[c,g]=cvs(w,h);g.drawImage(d,x,y,w,h,0,0,w,h);const p=g.getImageData(0,0,w,h),[,g2]=cvs(w,h);g2.drawImage(a,x,y,w,h,0,0,w,h);const q=g2.getImageData(0,0,w,h).data;for(let i=0;i<p.data.length;i+=4)p.data[i+3]=q[i];g.putImageData(p,0,0);return c};
/* 사진 잎을 모아 잔가지 뭉치 4종(2×2)을 만든다 */
export async function leafAtlases(kinds){
  const out={},R=mkRand(4242),S=1024,H=512;
  const spray=(g,cx,cy,rot,L,put,n)=>{g.save();g.translate(cx,cy);g.rotate(rot);put(g,L,n);g.restore()};
  const put=(g,im,x,y,s,rot,dark)=>{g.save();g.translate(x,y);g.rotate(rot);g.filter=`brightness(${dark})`;const k=s/im.height;g.drawImage(im,-im.width*k/2,-s,im.width*k,s);g.restore()};
  const fin=(c)=>{const t=tex(c);t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;return t};
  /* 투명한 곳의 색을 잎색으로 채워 가장자리 검은 테두리를 없앤다 */
  const bleed=(c,g,col)=>{const d=g.getImageData(0,0,S,S),p=d.data;for(let i=0;i<p.length;i+=4){const a=p[i+3]/255;if(a<.99){p[i]=lerp(col[0],p[i],a>.02?1:0);p[i+1]=lerp(col[1],p[i+1],a>.02?1:0);p[i+2]=lerp(col[2],p[i+2],a>.02?1:0)}}
    const tx=new THREE.DataTexture(new Uint8Array(p.buffer.slice(0)),S,S);tx.colorSpace=THREE.SRGBColorSpace;tx.generateMipmaps=true;tx.minFilter=THREE.LinearMipmapLinearFilter;tx.magFilter=THREE.LinearFilter;tx.anisotropy=4;tx.needsUpdate=true;return tx};
  const J=[];
  if(kinds.has('broad'))J.push((async()=>{const[d,a]=await Promise.all([modelImg('island_tree_01','leaves','diff'),modelImg('island_tree_01','leaves','alpha')]),[c,g]=cvs(S);let L=[];
    if(d&&a)L=[[20,20,130,392],[168,20,180,382],[372,32,124,340],[530,48,136,322],[712,20,126,402],[18,642,170,350],[222,590,144,430],[434,614,140,406]].map(q=>cutout(d,a,...q));
    else for(let i=0;i<4;i++){const[t,q]=cvs(60,140);q.fillStyle=['#5d7a35','#6b8a3c','#4f6e30','#7a8f45'][i];q.beginPath();q.ellipse(30,70,26,68,0,0,7);q.fill();L.push(t)}
    for(let q=0;q<4;q++){const ox=(q%2)*H,oy=(q>>1)*H;g.save();g.beginPath();g.rect(ox,oy,H,H);g.clip();const tw=[];for(let b=0;b<9;b++){const an=(b-4)*.33+(R()-.5)*.2,len=H*(.62+R()*.26)*(1-Math.abs(b-4)*.055);let x=ox+H/2,y=oy+H*.97,aa=an*.55;g.strokeStyle='#4b3f2c';g.lineWidth=5;g.beginPath();g.moveTo(x,y);for(let s=0;s<12;s++){aa+=(an-aa)*.2+(R()-.5)*.16;x+=Math.sin(aa)*len/12;y-=Math.cos(aa)*len/12;g.lineTo(x,y);if(s>1)tw.push([x,y,aa,s])}g.stroke()}
      for(let pass=0;pass<3;pass++)for(const[x,y,aa]of tw)for(let s=0;s<2;s++)put(g,L[Math.floor(R()*L.length)],x+(R()-.5)*24,y+(R()-.5)*24,50+R()*34,aa+(R()<.5?-1:1)*(.5+R()*1.1),[.62,.92,1.2][pass]*(.85+R()*.3));g.restore()}
    out.broad=bleed(c,g,[74,92,44])})());
  if(kinds.has('fir')||kinds.has('cypress'))J.push((async()=>{const[d,a]=await Promise.all([modelImg('fir_tree_01','twig','diff'),modelImg('fir_tree_01','twig','alpha')]),[c,g]=cvs(S);let T=[];
    if(d&&a)T=[[316,400,354,400],[640,440,346,420],[660,10,362,420],[194,40,250,280]].map(q=>cutout(d,a,...q));else{const[t,q]=cvs(300,400);q.strokeStyle='#3d5a32';q.lineWidth=3;for(let i=0;i<260;i++){const y=R()*380,s=R()<.5?-1:1,l=(400-y)*.36*(y/400+.3);q.beginPath();q.moveTo(150,400-y);q.lineTo(150+s*l*R(),400-y-30);q.stroke()}T=[t]}
    for(let q=0;q<4;q++){const ox=(q%2)*H,oy=(q>>1)*H;g.save();g.beginPath();g.rect(ox,oy,H,H);g.clip();for(let b=0;b<16;b++){const t=b/16,s=b%2?1:-1;put(g,T[Math.floor(R()*T.length)],ox+H/2+s*6,oy+H*(.99-t*.62),H*(.52-.2*t),s*(1.15-.55*t)+(R()-.5)*.2,.62+R()*.35)}for(let b=0;b<7;b++)put(g,T[b%T.length],ox+H/2+(R()-.5)*30,oy+H*(.99-b*.1),H*.46,(R()-.5)*.7,.85+R()*.4);g.restore()}
    out.fir=out.cypress=bleed(c,g,[58,72,42])})());
  if(kinds.has('pine')||kinds.has('umbrella'))J.push((async()=>{const[d,a]=await Promise.all([modelImg('pine_tree_01','twig','diff'),modelImg('pine_tree_01','twig','alpha')]),[c,g]=cvs(S);let T;
    if(d&&a)T=[cutout(d,a,36,40,190,415)];else{const[t,q]=cvs(190,415);q.strokeStyle='#4d6a38';q.lineWidth=2;for(let i=0;i<300;i++){const y=60+R()*300,s=(R()-.5)*170;q.beginPath();q.moveTo(95,415-y+30);q.lineTo(95+s,415-y-50);q.stroke()}T=[t]}
    for(let q=0;q<4;q++){const ox=(q%2)*H,oy=(q>>1)*H;g.save();g.beginPath();g.rect(ox,oy,H,H);g.clip();for(let p=0;p<2;p++)for(let b=0;b<17;b++){const an=(b-8)*.21+(R()-.5)*.25,t=R()*.5;put(g,T[0],ox+H/2+Math.sin(an)*H*t,oy+H*.98-Math.cos(an)*H*t*.95,H*(.42+R()*.1),an+(R()-.5)*.7,(p?1:.62)*(.85+R()*.35))}g.restore()}
    out.pine=out.umbrella=bleed(c,g,[66,80,48])})());
  if(kinds.has('palm')){const[c,g]=cvs(S);for(let q=0;q<2;q++){const oy=q*H;const cy=oy+H/2;for(let p=0;p<2;p++)for(let i=0;i<150;i++){const t=i/150,x=30+t*960,s=i%2?1:-1,l=(H*.46)*Math.sin(Math.PI*Math.min(1,t*.86+.14))**.6*(.85+R()*.2),b=[70+R()*46,96+R()*50,40+R()*24].map(v=>v*(p?1:.62));g.strokeStyle=`rgb(${b})`;g.lineWidth=5+R()*3.5;g.lineCap='round';g.beginPath();g.moveTo(x,cy);g.quadraticCurveTo(x+l*.35,cy+s*l*.55,x+l*(.62+R()*.16),cy+s*l*.98);g.stroke()}g.fillStyle='#8a8450';g.fillRect(20,cy-4,980,8)}out.palm=bleed(c,g,[80,104,48])}
  await Promise.all(J);return out}

/* 줄기·가지(원통)와 잎 카드로 나무 한 그루. 반환 {bark,leaf,h,r} */
export function buildTree(kind,seed,cards=1){
  const R=mkRand(seed*2654435+97),bp=[],bn=[],bu=[],bi=[],lp=[],ln=[],lu=[],lc=[],li=[],tips=[];
  const tube=(pts,rad,seg)=>{let base=bp.length/3,vv=0;const n=pts.length;for(let i=0;i<n;i++){const d=V().subVectors(pts[Math.min(n-1,i+1)],pts[Math.max(0,i-1)]).normalize(),a=Math.abs(d.y)<.95?V(0,1,0).cross(d).normalize():V(1,0,0).cross(d).normalize(),b=d.clone().cross(a);if(i)vv+=pts[i].distanceTo(pts[i-1]);
      for(let s=0;s<=seg;s++){const t=s/seg*Math.PI*2,x=Math.cos(t),y=Math.sin(t),nx=a.x*x+b.x*y,ny=a.y*x+b.y*y,nz=a.z*x+b.z*y;bp.push(pts[i].x+nx*rad[i],pts[i].y+ny*rad[i],pts[i].z+nz*rad[i]);bn.push(nx,ny,nz);bu.push(s/seg*Math.max(1,Math.round(rad[0]*7)),vv*.7)}
      if(i)for(let s=0;s<seg;s++){const p=base+(i-1)*(seg+1)+s,q=p+seg+1;bi.push(p,q,p+1,p+1,q,q+1)}}};
  const card=(p,dir,size,up,ctr,rad,q=Math.floor(R()*4),asp=1)=>{const z=dir.clone().normalize(),x=V().crossVectors(z,V(R()-.5,R()-.5,R()-.5).normalize()).normalize(),u0=(q%2)*.5,v0=(q>>1)*.5,b=lp.length/3;
    for(const[a,c]of[[-.5,0],[.5,0],[.5,1],[-.5,1]]){const P=p.clone().addScaledVector(x,a*size*asp).addScaledVector(z,(c-.12)*size);P.y-=c*c*size*up;lp.push(P.x,P.y,P.z);const N=V().subVectors(P,ctr);const dd=clamp(N.length()/rad,0,1);N.normalize().multiplyScalar(.75).add(V(0,.35,0)).addScaledVector(V().crossVectors(x,z).normalize(),.18).normalize();ln.push(N.x,N.y,N.z);
      lu.push(u0+(a+.5)*.5,v0+(1-c)*.5);const hh=clamp((P.y-ctr.y)/rad*.5+.5,0,1),k=(.42+.58*dd*dd)*(.72+.34*hh);lc.push(k,k,k)}li.push(b,b+1,b+2,b,b+2,b+3)};
  let H=8,RAD=3;
  const branch=(p,d,len,r,lv,max,droop,spread)=>{const n=lv?5:9,pts=[p.clone()],rad=[r],dir=d.clone(),q=p.clone();for(let i=1;i<=n;i++){dir.add(V((R()-.5)*(lv?.34:.13),(lv?droop:.02)+(R()-.5)*.12,(R()-.5)*(lv?.34:.13))).normalize();q.addScaledVector(dir,len/n);pts.push(q.clone());rad.push(r*(1-(i/n)*(lv?.8:.62)))}
    tube(pts,rad,lv?Math.max(3,6-lv):9);if(lv>=max){for(let i=1;i<=n;i++)tips.push([pts[i],V().subVectors(pts[i],pts[i-1]).normalize()]);return}
    const k=lv?4+Math.floor(R()*2):8+Math.floor(R()*3);for(let i=0;i<k;i++){const t=lv?.3+.7*(i+R()*.6)/k:.36+.64*(i+R()*.5)/k,f=Math.min(n-.01,t*n),j=Math.floor(f),bpnt=pts[j].clone().lerp(pts[j+1],f-j),an=i*2.4+R(),ax=V(Math.cos(an),0,Math.sin(an)),nd=dir.clone().multiplyScalar(1-spread).add(ax.multiplyScalar(spread)).add(V(0,.12,0)).normalize();branch(bpnt,nd,len*(lv?.55:.46)*(1.12-.45*t+R()*.2),rad[j]*.58,lv+1,max,droop,spread)}};
  if(kind==='broad'){H=8.5+R()*2.5;branch(V(0,-.3,0),V((R()-.5)*.1,1,(R()-.5)*.1),H*.8,.2+R()*.07,0,2,.03,.72);const ctr=V(0,H*.66,0);RAD=H*.42;for(const[p,d]of tips)for(let i=0;i<Math.ceil(2.2*cards);i++)card(p,d.clone().multiplyScalar(.6).add(V(R()-.5,R()-.35,R()-.5)),(1.15+R()*.65)/Math.sqrt(cards),.12,ctr,RAD,undefined,1.05)}
  else if(kind==='bush'){H=1.5+R()*.8;const ctr=V(0,H*.35,0);RAD=H*.75;for(let i=0;i<70*cards;i++){const a=R()*6.28,e=R()*1.45,r=RAD*(.35+.5*R());const d=V(Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e));card(ctr.clone().addScaledVector(d,r*.55).add(V(0,-.1,0)),d.clone().add(V((R()-.5)*.6,.35,(R()-.5)*.6)),.75+R()*.4,.1,ctr,RAD)}}
  else if(kind==='fir'){H=13+R()*5;const pts=[],rad=[];for(let i=0;i<=8;i++){pts.push(V((R()-.5)*.08,H*i/8-.3,(R()-.5)*.08));rad.push(.23*(1-i/8.4))}tube(pts,rad,8);RAD=H*.24;for(let y=H*.09;y<H*.985;y+=.42/Math.sqrt(cards)){const t=y/H,L=RAD*Math.pow(1-t,.8)*(.85+R()*.3)+.22,n=Math.round((5+L*2.2)*cards);for(let i=0;i<n;i++){const a=R()*6.28,d=V(Math.cos(a),-.2-.3*(1-t),Math.sin(a)),c0=V(0,y,0);if(L>1.5&&R()<.55)card(c0.clone().addScaledVector(d,L*.08),d,L*.72,.02,c0.clone().add(V(0,-L*.35,0)),L,undefined,.8);card(c0.clone().addScaledVector(d,L*(L>1.5?.42:.05)),d,L*(L>1.5?.62:.98),.05,c0.clone().add(V(0,-L*.35,0)),L,undefined,.85)}}}
  else if(kind==='cypress'){H=10+R()*4;tube([V(0,-.3,0),V(0,H*.9,0)],[.17,.03],7);RAD=H*.085;for(let i=0;i<520*cards;i++){const t=Math.pow(R(),.85),y=H*(.05+.93*t),L=RAD*Math.pow(Math.sin(Math.PI*Math.min(1,t*.72+.22)),.7)*1.25,a=R()*6.28,d=V(Math.cos(a)*.5,1.1,Math.sin(a)*.5),c0=V(0,y,0);card(c0.clone().add(V(Math.cos(a)*L*.6,-.3,Math.sin(a)*L*.6)),d,1.05+R()*.4,0,V(0,y-.4,0),L*1.2)}}
  else if(kind==='pine'){H=9+R()*4;branch(V(0,-.3,0),V((R()-.5)*.35,1,(R()-.5)*.35),H*.88,.2,0,1,.05,.85);const ctr=V(0,H*.68,0);RAD=H*.4;for(const[p,d]of tips)for(let i=0;i<Math.ceil(5*cards);i++)card(p.clone().add(V((R()-.5)*.7,(R()-.5)*.3,(R()-.5)*.7)),d.clone().multiplyScalar(.5).add(V((R()-.5)*1.5,.5+R()*.5,(R()-.5)*1.5)),1.05+R()*.5,.06,p.clone().add(V(0,-.7,0)),1.5)}
  else if(kind==='umbrella'){H=11+R()*3;const pts=[],rad=[];const lx=(R()-.5)*1.4;for(let i=0;i<=7;i++){const t=i/7;pts.push(V(lx*t*t,H*.8*t-.3,(R()-.5)*.1));rad.push(.26*(1-t*.5))}tube(pts,rad,9);const top=pts[7];RAD=3.8;for(let i=0;i<9;i++){const a=i*.7+R()*.3,d=V(Math.cos(a),.55,Math.sin(a)).normalize(),e=top.clone().addScaledVector(d,2.9);tube([top.clone().add(V(0,-.5,0)),top.clone().addScaledVector(d,1.3).add(V(0,-.12,0)),e],[.1,.07,.03],5)}
    for(let i=0;i<420*cards;i++){const a=R()*6.28,r=RAD*Math.sqrt(R()),dm=Math.sqrt(1-(r/RAD)**2*.9);card(top.clone().add(V(Math.cos(a)*r,.9+dm*1.35*(.35+R()*.65),Math.sin(a)*r)),V(Math.cos(a)*.6*(r/RAD),.8,Math.sin(a)*.6*(r/RAD)),1.05+R()*.4,.04,top.clone().add(V(0,-.6,0)),RAD*.95)}}
  else if(kind==='palm'){H=7.5+R()*3;const pts=[],rad=[],lx=(R()-.5)*2.2;for(let i=0;i<=14;i++){const t=i/14;pts.push(V(lx*t*t,H*t-.3,0));rad.push((.2-.07*t)*(i%2?1.05:.96)+(t<.08?.07:0))}tube(pts,rad,9);const top=pts[14];RAD=3.3;const nF=Math.round(26*Math.min(1.5,cards));
    for(let f=0;f<nF;f++){const a=f*2.4,el=lerp(1.25,-.55,f/nF)+(R()-.5)*.15,L=2.7+R()*.7,w=.62,side=V(-Math.sin(a),0,Math.cos(a)),b=lp.length/3;let q=top.clone(),e=el;const S2=9,qv=f%2;for(let i=0;i<=S2;i++){const t=i/S2,dir=V(Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e)),nr=V().crossVectors(side,dir).normalize();if(nr.y<0)nr.negate();
        for(const s of[-1,0,1]){const P=q.clone().addScaledVector(side,s*w);P.y-=Math.abs(s)*w*.42;lp.push(P.x,P.y,P.z);const N=nr.clone().addScaledVector(side,s*.45).add(V(0,.3,0)).normalize();ln.push(N.x,N.y,N.z);lu.push(t,qv*.5+(s*.5+.5)*.5);const k=(.5+.5*t)*(f>nF*.75?.72:1);lc.push(k,k,k)}
        if(i<S2)for(const s of[0,1]){const p0=b+i*3+s;li.push(p0,p0+3,p0+1,p0+1,p0+3,p0+4)}q=q.clone().addScaledVector(dir,L/S2);e-=.1+t*.13}}}
  const G=(p,n,u,i,c)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));if(c)g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(i);return g};
  const leaf=G(lp,ln,lu,li,lc),bark=bp.length?G(bp,bn,bu,bi):null;leaf.computeBoundingBox();if(bark)bark.computeBoundingBox();const bb=leaf.boundingBox.clone();if(bark)bb.union(bark.boundingBox);return{leaf,bark,h:bb.max.y,r:Math.max(-bb.min.x,bb.max.x,-bb.min.z,bb.max.z)}}

const MIPFIX=`{vec2 mu=vMapUv*vec2(textureSize(map,0)),mx=dFdx(mu),my=dFdy(mu);float md=.5*log2(max(1.,max(dot(mx,mx),dot(my,my))));diffuseColor.a*=1.+md*.28;}`;
export const wind={value:0};
/* 잎 재질: 뒤에서 햇빛이 비치면 잎이 투과되어 밝아짐 + 바람 */
export function leafMaterial(map,sway=1,o={}){const m=new THREE.MeshStandardMaterial({map,color:new THREE.Color(.95,.95,.95),vertexColors:true,roughness:.92,metalness:0,side:THREE.DoubleSide,alphaTest:.42,alphaToCoverage:!!o.a2c,envMapIntensity:1.35});
  m.onBeforeCompile=s=>{s.uniforms.uT=wind;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      #ifdef USE_INSTANCING
      {float ph=instanceMatrix[3].x*.35+instanceMatrix[3].z*.27,hh=clamp(position.y*.12,0.,1.6)*${sway.toFixed(2)};transformed.x+=(sin(uT*1.1+ph)*.045+sin(uT*3.7+ph*3.+position.y*2.+position.x*3.)*.018)*hh;transformed.z+=(cos(uT*.9+ph)*.035+sin(uT*4.3+position.z*3.+position.x)*.016)*hh;}
      #endif`);
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+MIPFIX).replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
     .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      reflectedLight.directSpecular*=.06;reflectedLight.indirectSpecular*=.35;
      #if NUM_DIR_LIGHTS>0
      {vec3 L=directionalLights[0].direction;float bk=pow(clamp(dot(normalize(vViewPosition),-L)*.5+.5,0.,1.),3.)*.55+clamp(dot(-normal,L),0.,1.)*.22;reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*vec3(1.15,1.25,.55)*bk*.3183*.55;}
      #endif`)};return m}
/* 먼 나무: 가까운 나무를 미리 찍어 둔 그림(색+법선)을 카메라 쪽으로 세운다 */
export function bakeImpostor(renderer,T,leafTex,barkTex,barkTint,HQ){
  const h=T.h+.4,w=T.r*2.06,sz=HQ?512:256,mk=()=>new THREE.WebGLRenderTarget(sz,sz*2>1024?1024:sz*2,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,samples:4}),cam=new THREE.OrthographicCamera(-w/2,w/2,h-.4,-.4,.1,100);cam.position.set(0,0,50);
  const vs='varying vec2 vU;varying vec3 vN,vC;void main(){vU=uv*uR;vN=normal;vC=COL;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  const mat=(t,leaf,mode)=>new THREE.ShaderMaterial({side:THREE.DoubleSide,toneMapped:false,uniforms:{t:{value:t},c:{value:leaf?new THREE.Color(1,1,1):barkTint}},defines:leaf?{LEAF:1}:{},vertexShader:(leaf?'attribute vec3 color;\n':'')+'varying vec2 vU;varying vec3 vN,vC;void main(){vU=uv;vN=normal;'+(leaf?'vC=color;':'vC=vec3(1.);')+'gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D t;uniform vec3 c;varying vec2 vU;varying vec3 vN,vC;void main(){vec4 q=texture2D(t,vU);\n#ifdef LEAF\nif(q.a<.42)discard;\n#endif\n${mode?'gl_FragColor=vec4(normalize(vN)*.5+.5,1.);':'gl_FragColor=vec4(q.rgb*vC*c,1.);'}}`});
  const sc=new THREE.Scene(),lm=new THREE.Mesh(T.leaf),bm=T.bark&&barkTex?new THREE.Mesh(T.bark):null;sc.add(lm);if(bm)sc.add(bm);
  const old=renderer.getRenderTarget(),oc=new THREE.Color(),oa=renderer.getClearAlpha();renderer.getClearColor(oc);const res=[];
  for(const mode of[0,1]){const rt=mk();lm.material=mat(leafTex,true,mode);if(bm)bm.material=mat(barkTex,false,mode);renderer.setRenderTarget(rt);mode?renderer.setClearColor(new THREE.Color().setRGB(.5,.6,1,THREE.LinearSRGBColorSpace),0):renderer.setClearColor(new THREE.Color('#4a5a2e'),0);renderer.clear();renderer.render(sc,cam);lm.material.dispose();if(bm)bm.material.dispose();res.push(rt)}
  renderer.setRenderTarget(old);renderer.setClearColor(oc,oa);return{rt:res,w,h}}
export function impostorMaterial(I,near,o={}){const m=new THREE.MeshStandardMaterial({map:I.rt[0].texture,normalMap:I.rt[1].texture,color:new THREE.Color(.95,.95,.95),roughness:.95,alphaTest:.4,alphaToCoverage:!!o.a2c,envMapIntensity:1.35});
  m.onBeforeCompile=s=>{s.uniforms.uNear=near;s.uniforms.uEye=o.eye;s.vertexShader='uniform float uNear;uniform vec3 uEye;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',`vec3 ip=instanceMatrix[3].xyz;float iS=length(instanceMatrix[0].xyz);vec2 fd=normalize((isOrthographic?vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]):cameraPosition-ip).xz+vec2(1e-4));vec3 bx=vec3(fd.y,0.,-fd.x);vec3 objectNormal=vec3(fd.x,0.,fd.y);`)
      .replace('#include <defaultnormal_vertex>','vec3 transformedNormal=normalMatrix*objectNormal;').replace('#include <begin_vertex>','vec3 transformed=bx*position.x+vec3(0.,position.y,0.);if(distance(ip.xz,uEye.xz)<uNear)transformed=vec3(0.);')
      .replace('#include <project_vertex>','vec4 mvPosition=viewMatrix*vec4(ip+transformed*iS,1.);gl_Position=projectionMatrix*mvPosition;').replace('#include <worldpos_vertex>','#if defined(USE_SHADOWMAP)||defined(USE_ENVMAP)\nvec4 worldPosition=vec4(ip+transformed*iS,1.);\n#endif');
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb/=max(sampledDiffuseColor.a,.04);\n'+MIPFIX)
      .replace('#include <normal_fragment_maps>',THREE.ShaderChunk.normal_fragment_maps.replaceAll('texture2D( normalMap, vNormalMapUv ).xyz','(texture2D( normalMap, vNormalMapUv ).xyz/max(texture2D( normalMap, vNormalMapUv ).a,.04))')).replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directSpecular*=.06;reflectedLight.indirectSpecular*=.35;')};return m}

/* ---------- 풀: 카메라 둘레에만 빽빽하게 심고, 움직이면 칸 단위로 옮겨 심는다 ---------- */
export function grassField(q3,color,dryC,place){
  const R=mkRand(991),p=[],c=[],n=[],ix=[],bl=8+q3;for(let b=0;b<bl;b++){const a=R()*6.28,r=Math.sqrt(R())*.3,x=Math.cos(a)*r,z=Math.sin(a)*r,h=.55+R()*.75,w=.0095+R()*.009,ln=.12+R()*.4,ta=R()*6.28,sx=Math.cos(ta+1.57)*w,sz=Math.sin(ta+1.57)*w,k0=p.length/3;for(let s=0;s<3;s++){const t=s/3,f=1-t*.35;for(const q of[-1,1]){p.push(x+Math.cos(ta)*ln*t*t+sx*q*f,h*t,z+Math.sin(ta)*ln*t*t+sz*q*f);n.push(Math.cos(ta)*.25,1,Math.sin(ta)*.25);const v=.38+.62*t;c.push(v,v,v*.9)}}p.push(x+Math.cos(ta)*ln,h*.96,z+Math.sin(ta)*ln);n.push(0,1,0);c.push(1.15,1.12,.9);for(const s of[0,2])ix.push(k0+s,k0+s+1,k0+s+2,k0+s+1,k0+s+3,k0+s+2);ix.push(k0+4,k0+5,k0+6)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);
  const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7,side:THREE.DoubleSide,envMapIntensity:.9});m.onBeforeCompile=s=>{s.uniforms.uT=wind;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{float ph=instanceMatrix[3].x*.8+instanceMatrix[3].z*.6,k=position.y*position.y*.14;transformed.x+=sin(uT*1.7+ph)*k+sin(uT*5.+ph*4.)*k*.3;transformed.z+=cos(uT*1.4+ph)*k*.7;}');s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directSpecular*=.2;reflectedLight.indirectSpecular*=.4;')};
  const CELL=5,RC=[4,5,7][q3],PER=[70,130,200][q3],D=RC*2+1,im=new THREE.InstancedMesh(g,m,D*D*PER),M=new THREE.Matrix4(),q=new THREE.Quaternion(),s=V(),pos=V(),Y=V(0,1,0),cc=new THREE.Color(),have=new Map(),free=[];for(let i=0;i<D*D;i++)free.push(i);
  M.makeScale(0,0,0);for(let i=0;i<im.count;i++){im.setMatrixAt(i,M);im.setColorAt(i,cc)}im.frustumCulled=false;im.receiveShadow=true;
  const fill=(slot,cx,cz)=>{const r=mkRand((Math.abs(cx*73856093^cz*19349663)%2147483000)+11);for(let k=0;k<PER;k++){const x=(cx+r())*CELL,z=(cz+r())*CELL,o=place(x,z),i=slot*PER+k;if(!o||r()>o.k){M.makeScale(0,0,0);im.setMatrixAt(i,M);continue}const sc=(.34+r()*.42)*o.s;q.setFromAxisAngle(Y,r()*6.28);s.set(.75+r()*.6,sc,.75+r()*.6);M.compose(pos.set(x,o.y-.02,z),q,s);im.setMatrixAt(i,M);cc.copy(color).lerp(dryC,clamp(o.dry+(r()-.5)*.5,0,1)).multiplyScalar(.75+r()*.5);im.setColorAt(i,cc)}};
  return{mesh:im,update(x,z,budget=5){const cx=Math.floor(x/CELL),cz=Math.floor(z/CELL);for(const[k,v]of have)if(Math.abs(v.x-cx)>RC||Math.abs(v.z-cz)>RC){free.push(v.i);have.delete(k)}
    let n=0;for(let r=0;r<=RC&&n<budget;r++)for(let i=-r;i<=r&&n<budget;i++)for(let j=-r;j<=r&&n<budget;j++){if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;const k=(cx+i)+','+(cz+j);if(have.has(k)||!free.length)continue;const slot=free.pop();fill(slot,cx+i,cz+j);have.set(k,{i:slot,x:cx+i,z:cz+j});im.instanceMatrix.addUpdateRange(slot*PER*16,PER*16);im.instanceColor.addUpdateRange(slot*PER*3,PER*3);n++}
    if(n){im.instanceMatrix.needsUpdate=true;im.instanceColor.needsUpdate=true}},after(){im.instanceMatrix.clearUpdateRanges();im.instanceColor.clearUpdateRanges()}}}

/* ---------- 거리함수(SDF)를 매끈한 표면으로 ---------- */
export function sdfMesh(f,lo,hi,s,colorAt){
  const nx=Math.ceil((hi[0]-lo[0])/s)+1,ny=Math.ceil((hi[1]-lo[1])/s)+1,nz=Math.ceil((hi[2]-lo[2])/s)+1,D=new Float32Array(nx*ny*nz),id=(x,y,z)=>x+nx*(y+ny*z),VI=new Int32Array(nx*ny*nz).fill(-1),p=[],n=[],c=[],ix=[];
  for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)D[id(x,y,z)]=f(lo[0]+x*s,lo[1]+y*s,lo[2]+z*s);
  for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){let m=0,sx=0,sy=0,sz=0,k=0;const v=[];for(let i=0;i<8;i++){v[i]=D[id(x+(i&1),y+(i>>1&1),z+(i>>2))];if(v[i]<0)m|=1<<i}if(m===0||m===255)continue;
    for(let a=0;a<8;a++)for(const b of[1,2,4]){if(a&b)continue;const e=a|b;if((v[a]<0)===(v[e]<0))continue;const t=v[a]/(v[a]-v[e]);sx+=(a&1)+(b===1?t:0);sy+=(a>>1&1)+(b===2?t:0);sz+=(a>>2)+(b===4?t:0);k++}
    let X=lo[0]+(x+sx/k)*s,Y=lo[1]+(y+sy/k)*s,Z=lo[2]+(z+sz/k)*s;const e=s*.5;let gx=f(X+e,Y,Z)-f(X-e,Y,Z),gy=f(X,Y+e,Z)-f(X,Y-e,Z),gz=f(X,Y,Z+e)-f(X,Y,Z-e);const l=Math.hypot(gx,gy,gz)||1;gx/=l;gy/=l;gz/=l;const dd=clamp(f(X,Y,Z),-s*.5,s*.5);X-=gx*dd;Y-=gy*dd;Z-=gz*dd;
    VI[id(x,y,z)]=p.length/3;p.push(X,Y,Z);n.push(gx,gy,gz);const C=colorAt?colorAt(X,Y,Z,gx,gy,gz):[1,1,1];c.push(C[0],C[1],C[2])}
  for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){const a=D[id(x,y,z)]<0;for(const[ax,b,q]of[[0,[0,1,0],[0,0,1]],[1,[0,0,1],[1,0,0]],[2,[1,0,0],[0,1,0]]]){const o=D[id(x+(ax===0),y+(ax===1),z+(ax===2))]<0;if(a===o)continue;
      const v0=VI[id(x,y,z)],v1=VI[id(x-b[0],y-b[1],z-b[2])],v2=VI[id(x-b[0]-q[0],y-b[1]-q[1],z-b[2]-q[2])],v3=VI[id(x-q[0],y-q[1],z-q[2])];if(v0<0||v1<0||v2<0||v3<0)continue;a?ix.push(v0,v1,v2,v0,v2,v3):ix.push(v0,v2,v1,v0,v3,v2)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);return g}
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25},smax=(a,b,k)=>-smin(-a,-b,k);
const cone=(x,y,z,a,b,r1,r2,sx=1)=>{const bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],px=(x-a[0])/sx,py=y-a[1],pz=z-a[2],t=clamp((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz),0,1);return(Math.hypot(px-bx*t,py-by*t,pz-bz*t)-lerp(r1,r2,t))};
const ell=(x,y,z,c,r)=>{const a=(x-c[0])/r[0],b=(y-c[1])/r[1],d=(z-c[2])/r[2],k=Math.hypot(a,b,d);return(k-1)*Math.min(r[0],r[1],r[2])};
const lin=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b]};

/* ---------- 라이더 ---------- */
let BODY=null,HELM=null,SHOE=null;const JERSEY=[9,9,9];
function bodyGeo(){if(BODY)return;const skin=lin('#c98f6d'),dark=lin('#15161a'),hair=lin('#2a1d15'),white=lin('#e9e9e9');
  const arm=(X,y,z)=>Math.min(cone(X,y,z,[.17,1.375,.165],[.232,1.13,.315],.056,.041),cone(X,y,z,[.232,1.13,.315],[.205,.972,.475],.04,.027));
  const f=(x,y,z)=>{const X=Math.abs(x);let d=ell(x,y,z,[0,.985,-.215],[.165,.125,.15]);d=smin(d,cone(x,y,z,[0,1.03,-.18],[0,1.2,-.03],.118,.125,1.22),.09);d=smin(d,cone(x,y,z,[0,1.2,-.03],[0,1.325,.115],.128,.125,1.3),.08);d=smin(d,cone(X,y,z,[.05,1.365,.135],[.17,1.375,.165],.07,.06),.07);d=smin(d,cone(X,y,z,[.085,.97,-.2],[.1,.95,-.12],.09,.085),.05);
    d=smin(d,arm(X,y,z),.045);d=smin(d,cone(x,y,z,[0,1.39,.17],[0,1.5,.255],.056,.05),.04);d=smin(d,ell(x,y,z,[0,1.565,.305],[.077,.108,.098]),.03);d=smin(d,ell(x,y,z,[0,1.525,.375],[.035,.05,.035]),.03);d=smin(d,cone(X,y,z,[.205,.972,.475],[.2,.95,.535],.03,.024),.02);
    /* 옷 주름: 허리·겨드랑이·팔꿈치 쪽에 잡히는 얕은 골 */
    if(d<.03&&d>-.03&&y>1.03&&y<1.41&&z<.4){const k=sstep(1.03,1.09,y)*sstep(1.41,1.34,y),u=y*.9+z*.55,q=Math.sin(u*74+Math.sin(X*31+z*17)*1.5+X*22)*.5+Math.sin(u*41-X*37+z*23)*.6;d+=q*.0021*k*(.45+.9*sstep(.03,.15,X))}
    if(z<-.02&&y>1.07&&y<1.19)d-=.004*sstep(1.07,1.075,y)*sstep(1.19,1.183,y)*sstep(.115,.108,X)*(Math.abs(X-.037)<.0035?0:1);
    return d};
  BODY=sdfMesh(f,[-.32,.8,-.42],[.32,1.72,.62],.0092,(x,y,z)=>{const X=Math.abs(x);if(y>1.6&&z<.35)return hair;if((y-1.425)+(z-.19)*.77>0)return skin;
    if(X>.12&&z>.12&&y<1.36){const t=(1.375-y)/.41;if(t>.93)return dark;if(t>.42)return skin;if(t>.385)return white;return JERSEY}
    if(y+(z+.2)*-.25<1.035)return dark;if(X<.006&&z>.1)return dark;if(X>.118+.02*Math.sin(y*9)&&X<.17&&z<.1&&y<1.3)return dark;if(z<-.02&&Math.abs(y-1.185)<.006&&X<.11)return dark;if(Math.abs(y-(1.235+X*.28))<.011&&z<.06)return white;return JERSEY});
  HELM=sdfMesh((x,y,z)=>{const c=Math.cos(.25),s=Math.sin(.25),Y=(y-1.6)*c+(z-.29)*s,Z=(z-.29)*c-(y-1.6)*s;let d=ell(x,Y,Z,[0,0,-.005],[.096,.1,.142]);d=smax(d,-(Y+.012+Math.abs(Z)*.12),.02);d=smax(d,-ell(x,Y,Z,[0,-.02,0],[.08,.092,.122]),.006);for(const q of[0,.036,.068])d=smax(d,-cone(Math.abs(x),Y,Z,[q,.1-q*.5,.09],[q*.9,.105-q*.55,-.1],.0095,.0095),.008);return d},[-.12,1.5,.1],[.12,1.74,.47],.008);
  SHOE=sdfMesh((x,y,z)=>{let d=cone(x,y,z,[0,.02,-.075],[0,0,.1],.036,.03);d=smin(d,cone(x,y,z,[0,.02,-.06],[0,.075,-.07],.035,.034),.03);return Math.max(d,-(y+.024))},[-.07,-.05,-.14],[.07,.13,.16],.01,(x,y)=>y<-.008?lin('#111'):y>.07?lin('#f2f2f2'):lin('#e8e8ea'))}
const lathe=(r,seg=14)=>{const g=new THREE.LatheGeometry(r.map(([y,q])=>new THREE.Vector2(q,y)),seg);g.computeVertexNormals();return g};
export function makeRider(jersey,ghost){bodyGeo();
  const g=new THREE.Group(),Y=V(0,1,0),tv=V(),jc=lin(jersey),spin=[];
  const gm=ghost&&new THREE.MeshStandardMaterial({color:ghost,emissive:ghost,emissiveIntensity:.35,transparent:true,opacity:.42,depthWrite:false,roughness:.5});
  const mats={fab:{roughness:.72},skin:{roughness:.55},gloss:{roughness:.22,metalness:.1,cc:1},carbon:{color:'#121316',roughness:.32,metalness:.2,cc:.6},rub:{color:'#101112',roughness:.85},alu:{color:'#9da3a8',roughness:.28,metalness:.95},shoe:{roughness:.35}},MM={};
  const M=(k,color)=>{if(gm)return gm;const id=k+(color||'');if(MM[id])return MM[id];const{cc,...o}=mats[k];const m=cc?new THREE.MeshPhysicalMaterial({...o,clearcoat:cc,clearcoatRoughness:.08}):new THREE.MeshStandardMaterial(o);if(color)m.color.set(color);return MM[id]=m};
  const mesh=(geo,mat,par=g)=>{const m=new THREE.Mesh(geo,mat);m.castShadow=!ghost;m.receiveShadow=!ghost;par.add(m);return m};
  const between=(geo,a,b)=>{tv.subVectors(b,a);const L=tv.length()||1;geo.scale(1,L,1);geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y,tv.clone().divideScalar(L)));geo.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);return geo};
  const tubeG=(a,b,r,r2=r)=>between(new THREE.CylinderGeometry(r2,r,1,10),a,b),strip=q=>{q=q.index?q.toNonIndexed():q;for(const k of Object.keys(q.attributes))if(!['position','normal'].includes(k))q.deleteAttribute(k);return q},merge=L=>mergeGeometries(L.map(strip));
  /* 몸통·머리·팔 */
  const bg=BODY.clone(),ca=bg.attributes.color.array.slice();for(let i=0;i<ca.length;i+=3)if(ca[i]>5){ca[i]=jc[0];ca[i+1]=jc[1];ca[i+2]=jc[2]}bg.setAttribute('color',new THREE.BufferAttribute(ca,3));
  const bm=gm||new THREE.MeshStandardMaterial({vertexColors:true,roughness:.68});mesh(bg,bm);mesh(HELM,M('gloss','#e9eaec'));
  const gl=new THREE.TorusGeometry(.078,.017,6,16,Math.PI*.95);gl.rotateX(Math.PI/2);gl.rotateY(Math.PI*1.02);gl.scale(1,1.1,1.12);gl.translate(0,1.572,.318);mesh(gl,M('gloss','#121417'));
  /* 바퀴 */
  for(const z of[-.5,.5]){const w=new THREE.Group();w.position.set(0,.342,z);g.add(w);spin.push(w);const t=new THREE.TorusGeometry(.327,.0135,10,56);t.rotateY(Math.PI/2);mesh(t,M('rub'),w);
    const rim=new THREE.LatheGeometry([[.27,.004],[.283,.0105],[.312,.0115],[.316,.008],[.316,-.008],[.312,-.0115],[.283,-.0105],[.27,-.004]].map(q=>new THREE.Vector2(q[0],q[1])),56);rim.rotateZ(Math.PI/2);mesh(rim,M('carbon'),w);const L=[];
    for(let k=0;k<20;k++){const a=k/20*Math.PI*2,s=k%2?1:-1;L.push(tubeG(V(s*.026,Math.cos(a+.25)*.02,Math.sin(a+.25)*.02),V(0,Math.cos(a)*.275,Math.sin(a)*.275),.0013))}const hub=new THREE.CylinderGeometry(.016,.016,.075,10);hub.rotateZ(Math.PI/2);L.push(hub);const dsc=new THREE.CylinderGeometry(.075,.075,.002,24);dsc.rotateZ(Math.PI/2);dsc.translate(-.036,0,0);L.push(dsc);mesh(merge(L),M('alu'),w);
    if(z<0){const cs=new THREE.CylinderGeometry(.032,.05,.036,18);cs.rotateZ(Math.PI/2);cs.translate(.036,0,0);mesh(cs,M('alu'),w)}}
  /* 프레임 */
  const RA=V(0,.342,-.5),FA=V(0,.342,.5),BB=V(0,.285,-.05),ST=V(0,.8,-.205),HT=V(0,.86,.345),HB=V(0,.72,.392),F=[tubeG(BB,V(0,.72,-.18),.017),tubeG(ST,HT,.0155,.018),tubeG(BB,HB,.026,.024),tubeG(HB,HT,.024)];
  for(const s of[-1,1]){F.push(tubeG(V(.022*s,.3,-.07),V(.058*s,.342,-.5),.0115,.008),tubeG(V(.014*s,.7,-.175),V(.058*s,.342,-.5),.0085,.007),tubeG(V(.03*s,.7,.4),V(.05*s,.342,.5),.0155,.009))}mesh(merge(F),M('gloss',jersey));
  const K=[tubeG(ST,V(0,.905,-.235),.0136),tubeG(V(0,.86,.345),V(0,.885,.34),.017),tubeG(V(0,.885,.34),V(0,.9,.435),.0145)];const bar=new THREE.CatmullRomCurve3([V(-.2,.77,.47),V(-.205,.765,.52),V(-.205,.82,.56),V(-.2,.893,.53),V(-.195,.9,.45),V(-.12,.905,.435),V(0,.905,.435),V(.12,.905,.435),V(.195,.9,.45),V(.2,.893,.53),V(.205,.82,.56),V(.205,.765,.52),V(.2,.77,.47)]);K.push(new THREE.TubeGeometry(bar,60,.0145,8));for(const s of[-1,1])K.push(tubeG(V(.2*s,.9,.51),V(.2*s,.945,.565),.018,.014),tubeG(V(.2*s,.925,.57),V(.205*s,.83,.585),.005));
  const sad=new THREE.SphereGeometry(1,16,10);sad.scale(.07,.024,.135);{const p=sad.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i);p.setX(i,p.getX(i)*(z>0?.45+.55*Math.max(0,1-z/.135)**1.2:1))}}sad.translate(0,.918,-.235);K.push(sad);mesh(merge(K),M('carbon'));
  const bot=lathe([[0,0],[0,.036],[.12,.036],[.14,.028],[.165,.02],[.172,.02],[.172,0]],16);bot.rotateX(-.95);bot.translate(0,.43,.09);bot.rotateX(0);mesh(bot,M('gloss','#d9dde1'));
  const chain=[];const cr=new THREE.TorusGeometry(.098,.004,6,40);cr.rotateY(Math.PI/2);cr.translate(.045,BB.y,BB.z);chain.push(cr);chain.push(tubeG(V(.044,BB.y+.098,BB.z),V(.04,RA.y+.045,RA.z),.0035),tubeG(V(.044,BB.y-.098,BB.z),V(.04,RA.y-.075,RA.z+.04),.0035));mesh(merge(chain),M('alu'));
  const crankG=()=>{const q=new THREE.BoxGeometry(.016,.17,.026);return q},crank=[0,1].map(()=>mesh(crankG(),M('carbon'))),pedal=[0,1].map(()=>mesh(new THREE.BoxGeometry(.07,.014,.06),M('rub')));
  /* 다리 */
  const th=lathe([[-.5,.072],[-.42,.079],[-.25,.079],[-.02,.071],[.2,.061],[.38,.053],[.5,.05]]),sh=lathe([[-.5,.048],[-.42,.05],[-.3,.056],[-.17,.057],[.05,.046],[.25,.034],[.4,.03],[.5,.03]]);
  const pc=(q,fn)=>{const p=q.attributes.position,a=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)a.set(fn(p.getY(i)),i*3);q.setAttribute('color',new THREE.BufferAttribute(a,3));return q};const sk=lin('#c98f6d'),dk=lin('#15161a'),wh=lin('#efefef');pc(th,y=>y<.24?dk:sk);pc(sh,y=>y>.26?wh:sk);
  const leg=[0,1].map(()=>({th:mesh(th,bm),sh:mesh(sh,bm),kn:mesh(new THREE.SphereGeometry(.0515,14,10),M('skin','#c98f6d')),ft:mesh(SHOE,gm||new THREE.MeshStandardMaterial({vertexColors:true,roughness:.35}))}));
  const L1=.43,L2=.435,A=V(),T=V(),Kn=V(),u=V(),seg=(m,a,b)=>{tv.subVectors(b,a);const L=tv.length()||1;m.position.addVectors(a,b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(Y,tv.divideScalar(L));m.scale.set(1,L,1)};
  const update=(ph,roll=0)=>{for(let s=0;s<2;s++){const a=ph+s*Math.PI,x=s?-.092:.092,py=BB.y-.17*Math.cos(a),pz=BB.z+.17*Math.sin(a);crank[s].position.set(x*.72,(BB.y+py)/2,(BB.z+pz)/2);crank[s].rotation.x=-a;pedal[s].position.set(x*1.05,py,pz);
      const ank=.12+.22*Math.sin(a+.6);A.set(x,.96,-.175);T.set(x*1.05,py+.115,pz-.085);u.subVectors(T,A);const d=Math.min(u.length(),L1+L2-.002);u.normalize();const aa=(L1*L1-L2*L2+d*d)/(2*d),hh=Math.sqrt(Math.max(0,L1*L1-aa*aa));Kn.copy(A).addScaledVector(u,aa);Kn.y+=u.z*hh;Kn.z+=-u.y*hh;
      seg(leg[s].th,A,Kn);seg(leg[s].sh,Kn,T);leg[s].kn.position.copy(Kn);leg[s].ft.position.set(x*1.05,py+.042,pz-.01);leg[s].ft.rotation.x=ank*.6}
    if(roll)for(const w of spin)w.rotation.x+=roll};
  update(0);return{g,update,dispose(){}}}

/* ---------- 자동차 ---------- */
export function carParts(){
  const side=[[-2.13,.42],[-2.16,.78],[-2.05,.98],[-1.55,1.05],[-.95,1.38],[-.35,1.455],[.3,1.42],[.72,1.22],[1.08,1.0],[1.75,.9],[2.08,.76],[2.16,.5],[2.1,.27],[-2.02,.27]];
  const poly=(z,y)=>{let d=1e9,s=1;for(let i=0,j=side.length-1;i<side.length;j=i++){const a=side[i],b=side[j],ex=b[0]-a[0],ey=b[1]-a[1],wx=z-a[0],wy=y-a[1],t=clamp((wx*ex+wy*ey)/(ex*ex+ey*ey),0,1);d=Math.min(d,(wx-ex*t)**2+(wy-ey*t)**2);const c1=y>=a[1],c2=y<b[1],c3=ex*wy>ey*wx;if((c1&&c2&&c3)||(!c1&&!c2&&!c3))s=-s}return s*Math.sqrt(d)};
  const half=(y,z)=>.905-.05*sstep(.8,.2,y)-.3*sstep(.93,1.5,y)-.17*Math.pow(Math.abs(z)/2.16,5)-(y>.78&&y<.86?.006:0);
  const f=(x,y,z)=>{const X=Math.abs(x);let d=smax(poly(z,y),X-half(y,z),.16);for(const w of[-1.34,1.36])d=smax(d,-Math.max(Math.hypot(z-w,y-.335)-.385,.56-X),.02);return d};
  const body=sdfMesh(f,[-1.02,.15,-2.3],[1.02,1.6,2.3],.042);body.deleteAttribute('color');
  /* 유리·전조등·문틈을 화소 단위로 나눠 칠한다 (경계가 매끈하게) */
  const bm=new THREE.MeshPhysicalMaterial({roughness:.4,metalness:.3,clearcoat:1,clearcoatRoughness:.05});
  bm.onBeforeCompile=s=>{s.vertexShader='varying vec3 vCP,vCN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCP=position;vCN=normal;');
    s.fragmentShader=`varying vec3 vCP,vCN;float cG,cD,cH,cT,cP;float st(float e,float v){float w=max(fwidth(v),.0015);return smoothstep(e-w,e+w,v);}float bx(float a,float b,float v){return st(a,v)*(1.-st(b,v));}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {float X=abs(vCP.x),y=vCP.y,z=vCP.z,sd=st(.55,abs(vCN.x));
       float side=sd*bx(.985,1.385-.26*max(0.,z-.35)-.2*max(0.,-z-.95),y)*bx(-1.5,.98,z)*(1.-bx(-.355,-.275,z))*(1.-bx(-1.19,-1.13,z));
       float fr=(1.-sd)*(st(.4,z)*st(1.03,y)+(1.-st(-.93,z))*st(1.06,y))*(1.-st(.735,X))*(1.-st(1.4,y));cG=clamp(side+fr,0.,1.);
       cD=1.-st(.29,y);cD=max(cD,sd*bx(.4,.985,y)*max(max(bx(-.306,-.298,z),bx(.812,.82,z)),bx(-1.144,-1.136,z)));cD=max(cD,st(2.,z)*bx(.34,.52,y)*(1.-st(.6,X)));cD=max(cD,(1.-cG)*sd*bx(.955,1.41-.26*max(0.,z-.35)-.2*max(0.,-z-.95),y)*bx(-1.53,1.02,z));
       cP=(1.-st(-2.05,z))*bx(.5,.62,y)*(1.-st(.26,X));cH=st(1.86,z)*bx(.64,.77,y)*bx(.46,.86,X);cT=(1.-st(-1.96,z))*bx(.74,.86,y)*st(.34,X);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.014,.016),max(cG,cD));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.7),max(cP,cH));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.28,.008,.006),cT);}`)
     .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.05,max(cG,max(cH,cT)));roughnessFactor=mix(roughnessFactor,.6,cD);')
     .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-clamp(cG+cD+cP+cT,0.,1.);')
     .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=cH*vec3(1.1,1.02,.85)*.7+cT*vec3(.7,.02,.01)*.5;')};
  const G={};
  const strip=q=>{q=q.index?q.toNonIndexed():q;q.deleteAttribute('uv');return q},ty=[],ri=[];for(const z of[-1.34,1.36])for(const s of[-1,1]){const t=new THREE.TorusGeometry(.27,.075,10,28);t.scale(1,1,1.35);t.rotateY(Math.PI/2);t.translate(s*.79,.335,z);ty.push(strip(t));const d=new THREE.CylinderGeometry(.215,.215,.05,24);d.rotateZ(Math.PI/2);d.translate(s*.79,.335,z);ty.push(strip(d));for(let k=0;k<10;k++){const b=new THREE.BoxGeometry(.03,.2,.035);b.translate(0,.11,0);b.rotateX(k/10*Math.PI*2);b.translate(s*.825,.335,z);ri.push(strip(b))}const r=new THREE.TorusGeometry(.213,.014,6,28);r.rotateY(Math.PI/2);r.translate(s*.832,.335,z);ri.push(strip(r))}
  for(const s of[-1,1]){const m=new THREE.SphereGeometry(1,10,8);m.scale(.1,.07,.06);m.translate(s*.98,1.02,.72);G['m'+s]=strip(m)}
  return[[body,bm,true],[mergeGeometries([G['m-1'],G.m1]),new THREE.MeshPhysicalMaterial({roughness:.4,metalness:.3,clearcoat:1,clearcoatRoughness:.05}),true],[mergeGeometries(ty),new THREE.MeshStandardMaterial({color:'#121315',roughness:.8})],[mergeGeometries(ri),new THREE.MeshStandardMaterial({color:'#b5babf',roughness:.25,metalness:.95})]]}

/* ---------- 물결 ---------- */
export function waterNormals(N=512){const R=mkRand(31),W=[];for(let i=0;i<46;i++){const k=1+Math.floor(Math.pow(R(),1.7)*26),a=R()*6.28,x=Math.round(Math.cos(a)*k),y=Math.round(Math.sin(a)*k),m=Math.hypot(x,y);if(m<1)continue;W.push([x,y,R()*6.28,1/Math.pow(m,1.15)])}
  const im=new ImageData(N,N),P2=Math.PI*2/N;for(let y=0;y<N;y++)for(let x=0;x<N;x++){let dx=0,dy=0;for(const w of W){const c=Math.cos((x*w[0]+y*w[1])*P2+w[2])*w[3];dx+=c*w[0];dy+=c*w[1]}dx*=.055;dy*=.055;const l=1/Math.hypot(dx,dy,1),i=(y*N+x)*4;im.data[i]=(dx*l*.5+.5)*255;im.data[i+1]=(dy*l*.5+.5)*255;im.data[i+2]=(l*.5+.5)*255;im.data[i+3]=255}
  const[c,g]=cvs(N);g.putImageData(im,0,0);return tex(c,false)}

/* ---------- 화면 합성: 구석 그늘(AO) + 공기 원근감 ---------- */
export class ScenePass extends Pass{
  constructor(scene,camera,o){super();this.scene=scene;this.camera=camera;this.o=o;this.needsSwap=true;const D=()=>{const d=new THREE.DepthTexture(4,4);d.type=THREE.UnsignedIntType;return d};
    this.rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4,depthTexture:D()});this.ao=new THREE.WebGLRenderTarget(4,4,{type:THREE.UnsignedByteType,depthBuffer:false});
    const vs='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';const L='uniform sampler2D tD;uniform mat4 iP;uniform vec2 nf;varying vec2 vUv;float vz(float d){return nf.x*nf.y/((nf.y-nf.x)*d-nf.y);}vec3 vp(vec2 u){float d=texture2D(tD,u).x;vec4 c=iP*vec4(u*2.-1.,1.,1.);vec3 r=c.xyz/c.w;return r/r.z*vz(d);}';
    this.u={tD:{value:this.rt.depthTexture},iP:{value:new THREE.Matrix4()},nf:{value:new THREE.Vector2()},res:{value:new THREE.Vector2()},pk:{value:1}};
    this.qa=new FullScreenQuad(new THREE.ShaderMaterial({uniforms:this.u,vertexShader:vs,fragmentShader:L+`uniform vec2 res;uniform float pk;
      void main(){float d0=texture2D(tD,vUv).x;if(d0>=.99999){gl_FragColor=vec4(1.);return;}vec3 p=vp(vUv);if(-p.z>140.){gl_FragColor=vec4(1.);return;}
       vec2 e=1./res;vec3 r=vp(vUv+vec2(e.x,0.))-p,l=p-vp(vUv-vec2(e.x,0.)),t=vp(vUv+vec2(0.,e.y))-p,b=p-vp(vUv-vec2(0.,e.y));vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
       float a0=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853,s=0.;
       for(int i=0;i<14;i++){float f=(float(i)+.5)/14.,R=mix(.25,1.6,f*f);float a=a0+float(i)*2.4;vec2 o=vec2(cos(a),sin(a))*R*f*pk/-p.z;o=clamp(o,-.12,.12);vec3 v=vp(vUv+o)-p;float vv=dot(v,v),vn=dot(v,n);s+=max(0.,vn/sqrt(vv+1e-4)-.12)*smoothstep(R*R*2.2,0.,vv);}
       gl_FragColor=vec4(vec3(clamp(1.-s/14.*2.1,0.,1.)),1.);}`}));
    this.c={...this.u,tC:{value:this.rt.texture},tA:{value:this.ao.texture},iV:{value:new THREE.Matrix4()},eye:{value:new THREE.Vector3()},sun:{value:o.sunDir},hz:{value:o.haze},sc:{value:o.sunColor},dens:{value:o.dens}};
    this.qc=new FullScreenQuad(new THREE.ShaderMaterial({uniforms:this.c,vertexShader:vs,fragmentShader:L+`uniform sampler2D tC,tA;uniform mat4 iV;uniform vec3 eye,sun,hz,sc;uniform float dens;uniform vec2 res;
      void main(){vec4 c=texture2D(tC,vUv);float d=texture2D(tD,vUv).x;vec3 p=vp(vUv);vec3 w=(iV*vec4(p,1.)).xyz,v=w-eye;float L0=length(v);vec3 dir=v/L0;float mu=max(dot(dir,sun),0.);
       if(d<.99999){float a=0.,ws=0.;vec2 e=1./res;for(int i=-2;i<=1;i++)for(int j=-2;j<=1;j++){vec2 u=vUv+(vec2(float(i),float(j))+.5)*e;float z=vz(texture2D(tD,u).x);float q=1./(.02+abs(z-p.z)/(-p.z)*20.);a+=texture2D(tA,u).x*q;ws+=q;}a/=ws;c.rgb*=mix(1.,a,.9);
        float hs=1400.,dy=dir.y*L0/hs,k=abs(dy)<1e-3?1.:(1.-exp(-dy))/dy;float tau=L0*dens*exp(-max(eye.y-0.,0.)/hs*.5)*k;vec3 T=exp(-tau*vec3(.75,1.,1.42));vec3 ins=hz*(.8+.25*mu)+sc*(pow(mu,10.)*.07+pow(mu,3.)*.02);c.rgb=c.rgb*T+ins*(1.-T);}
       gl_FragColor=vec4(max(c.rgb,0.),1.);}`}))}
  setSize(w,h){this.rt.setSize(w,h);this.ao.setSize(w,h);this.u.res.value.set(w,h)}
  render(r,write){const c=this.camera;this.u.iP.value.copy(c.projectionMatrixInverse);this.u.nf.value.set(c.near,c.far);this.u.pk.value=c.projectionMatrix.elements[5]*.5;this.c.iV.value.copy(c.matrixWorld);this.c.eye.value.setFromMatrixPosition(c.matrixWorld);
    r.setRenderTarget(this.rt);r.clear();r.render(this.scene,c);r.setRenderTarget(this.ao);this.qa.render(r);r.setRenderTarget(this.renderToScreen?null:write);this.qc.render(r)}
  dispose(){this.rt.dispose();this.ao.dispose();this.qa.dispose();this.qc.dispose()}
}
