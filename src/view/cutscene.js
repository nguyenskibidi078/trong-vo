import { REELS as CANH } from './canh.js';
import { buildLong } from './phim-long.js';
import { buildNguyet } from './phim-nguyet.js';
import { buildDiep } from './phim-diep.js';
import { buildSam } from './phim-sam.js';
import { buildQuy } from './phim-quy.js';
import { buildBach } from './phim-bach.js';
import { buildNham } from './phim-nham.js';
import { buildNga, buildGoiNgua } from './phim-nga.js';
import { goc } from './trangphuc.js';
import * as THREE from 'three';
import { NOISE, OPT, U, shared } from './glsl.js';
import { beast } from './beasts.js';
import { LIT, lit } from './light.js';
import { pose } from './moves.js';
import { FLAKE, FLOOD, V, buildBurst, lin, ss } from './cutkit.js';
import { buildBrush } from './cut-brush.js';
import { buildHorizon } from './cut-horizon.js';
import { buildSoar } from './cut-sky.js';
import { buildRide } from './cut-ride.js';
import { buildRise } from './cut-mount.js';
import { buildInk } from './phim-hoa.js';
import { buildVoid } from './phim-ho.js';
import { buildKindle, buildSun } from './phim-giong.js';
import { buildGiant } from './phim-son.js';
import { buildSky9 } from './phim-loi.js';
import { buildSpiral } from './phim-cao.js';
import { buildLake } from './phim-ly.js';
import { buildTide } from './phim-thuy.js';

// ---------- Bức tường nước ----------
function buildWave() {
  const A = [[-44, 0], [-26, 4], [-14, 10], [-5, 17], [1, 21], [4, 21.5], [2.5, 19], [0, 13], [0, 5], [5, 0]];
  const B = [[-44, 0], [-26, 7], [-12, 15], [0, 21.5], [11, 22.5], [18.5, 15], [13, 17.6], [6, 15], [2, 7], [6, 0]];
  const NX = 220, NV = 150, W = 150;
  const curve = (P) => new THREE.CatmullRomCurve3(P.map(([x, y]) => V(x, y, 0)), false, 'centripetal');
  const cA = curve(A), cB = curve(B);
  const pA = [], pB = [], nA = [], nB = [], uv = [], idx = [];
  const nrm = (c, t) => { const g = c.getTangent(t); return [g.y * -1, g.x]; };
  for (let j = 0; j <= NV; j++) {
    const t = j / NV, a = cA.getPoint(t), b = cB.getPoint(t), na = nrm(cA, t), nb = nrm(cB, t);
    for (let i = 0; i <= NX; i++) { pA.push(a.x, a.y, (i / NX - 0.5) * W); pB.push(b.x, b.y); nA.push(...na); nB.push(...nb); uv.push(i / NX, t); }
  }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NX; i++) { const k = j * (NX + 1) + i; idx.push(k, k + 1, k + NX + 1, k + 1, k + NX + 2, k + NX + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pA, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(pB, 2));
  g.setAttribute('aNA', new THREE.Float32BufferAttribute(nA, 2)); g.setAttribute('aNB', new THREE.Float32BufferAttribute(nB, 2));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const uniforms = shared({ uCurl: { value: 0 }, uRise: { value: 0 }, uPx: { value: 1000 } });
  const DEF = NOISE + /* glsl */`
    uniform float uTime,uCurl,uRise;
    float crest(float z){ return .80+.42*vn(vec2(z*.055,3.))+.10*vn(vec2(z*.22,uTime*1.2)); }
    float curlAt(float z){ return clamp(uCurl*1.35-.35*vn(vec2(z*.04,8.)),0.,1.); }`;
  const wave = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms,
    vertexShader: DEF + /* glsl */`
      attribute vec2 aB,aNA,aNB; varying vec2 vT; varying vec3 vW,vN; varying float vZ;
      void main(){ float z=position.z,k=curlAt(z); vec2 p=mix(position.xy,aB,k); float h=crest(z);
        p.y*=h*uRise; p.x+=(vn(vec2(z*.05,1.))-.5)*9.-abs(z)*.10; vec2 n=normalize(mix(aNA,aNB,k));
        p+=n*(vn(vec2(z*.5,uv.y*26.-uTime*4.))-.5)*.9; vT=uv; vZ=z;
        vec3 N=normalize(vec3(n.x,n.y,(vn(vec2(z*.22+1.,uv.y*9.))-.5)*.8)); vN=normalize(mat3(modelMatrix)*N);
        vec4 w=modelMatrix*vec4(p,z,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: NOISE + /* glsl */`
      uniform float uTime; uniform vec3 uL; varying vec2 vT; varying vec3 vW,vN; varying float vZ;
      void main(){ vec3 N=normalize(vN),Vv=normalize(cameraPosition-vW); if(dot(N,Vv)<0.)N=-N;
        float v=vT.y, up=v-uTime*.10; float tip=5./9.;
        float w=fbm(vec2(vZ*.10,up*5.))*1.4+fbm3(vec2(vZ*.35,up*14.))*.35;
        // gân sóng khắc vàng chạy dọc thân, dồn dày về ngọn
        float s=vZ*.62+w*7.; float ln=abs(fract(s)-.5)*2.; float aw=fwidth(s)*2.2;
        float body=smoothstep(.02,.34,v)*smoothstep(1.,.80,v);
        float thick=mix(.10,.30,smoothstep(.2,tip,v)*smoothstep(.95,tip,v));
        float gold=smoothstep(thick+aw,thick,1.-ln)*body*(.35+.65*vn(vec2(vZ*.8,up*22.)));
        float fine=smoothstep(.16+aw*3.,.16,1.-abs(fract(s*3.)-.5)*2.)*body*.35;
        float thin=smoothstep(.20,.0,abs(v-tip)); float dep=smoothstep(0.,16.,vW.y);
        float fr=pow(clamp(1.-dot(N,Vv),0.,1.),3.), sp=pow(max(dot(reflect(-Vv,N),uL),0.),40.);
        vec3 c=mix(vec3(.002,.018,.022),vec3(.010,.17,.165),dep*.75+w*.12);
        c+=vec3(.03,.55,.48)*thin*.55+vec3(.02,.30,.28)*fr;
        c+=vec3(1.05,.58,.17)*(gold*.95+fine*.5)*(.45+.9*dep);
        // bọt khảm vỏ trứng ở đầu ngọn sóng
        vec3 e=voro(vec2(vZ*1.15,v*62.-uTime*3.)); float fo=smoothstep(.095,.0,abs(v-tip+.01)-.05*vn(vec2(vZ*.45,uTime*1.5)))*step(.30,fbm3(vec2(vZ*.5,v*24.-uTime*2.)));
        c=mix(c,vec3(1.05,.93,.70)*(.55+.55*e.z),fo*smoothstep(.03,.10,e.y));
        vec3 e2=voro(vec2(vZ*1.5,vW.y*2.2-uTime*6.)); float base=smoothstep(.0,.35,1.9*vn(vec2(vZ*.35,uTime*2.))+.5-vW.y)*step(.35,e2.z)*smoothstep(.03,.10,e2.y); c=mix(c,mix(vec3(.62,.54,.38),vec3(.85,.48,.14),step(.75,e2.z)),base*.9);
        c+=vec3(1.3,1.1,.75)*sp;
        gl_FragColor=vec4(c,1.); }` }));
  wave.frustumCulled = false;

  // bụi nước và vụn vàng bắn khỏi ngọn sóng
  const N = 5200, r = new Float32Array(N * 4); for (let i = 0; i < r.length; i++) r[i] = Math.random();
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); sg.setAttribute('aR', new THREE.BufferAttribute(r, 4));
  const spray = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms,
    vertexShader: DEF + /* glsl */`
      uniform float uPx; attribute vec4 aR; varying vec4 vR; varying float vA;
      void main(){ float z=(aR.x-.5)*140.,k=curlAt(z),h=crest(z); float a=fract(aR.y+uTime*(.7+aR.z)); vec2 p=mix(vec2(4.,21.5),vec2(18.5,15.),k);
        p.y*=h*uRise; p.x+=(vn(vec2(z*.05,1.))-.5)*9.-abs(z)*.10; p+=vec2((aR.w*13.-2.)*a,(4.+aR.z*7.)*a-13.*a*a); z+=(aR.w-.5)*5.*a;
        vR=aR; vA=(1.-a)*uRise; vec4 mv=modelViewMatrix*vec4(p,z,1.); gl_Position=projectionMatrix*mv; gl_PointSize=min((.10+.34*aR.w*aR.w)*uPx/-mv.z,60.); }`,
    fragmentShader: FLAKE }));
  spray.frustumCulled = false;
  const grp = new THREE.Group(); grp.add(wave, spray); grp.visible = false;
  return { grp, uniforms, wave };
}

// ---------- Dưới nước ----------
function buildDeep() {
  const deep = new THREE.Scene();
  const uniforms = shared({ uOpen: { value: 0 }, uSlit: { value: 1 }, uMouth: { value: 0 }, uPx: { value: 1000 } });
  const bg = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms,
    vertexShader: `varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); }`,
    fragmentShader: NOISE + /* glsl */`
      uniform float uTime,uMouth; varying vec3 vD;
      void main(){ vec3 d=normalize(vD); vec3 c=mix(vec3(.0004,.004,.006),vec3(.012,.115,.120),smoothstep(-.35,.95,d.y));
        vec2 s=d.xz/(d.y+1.15); float ray=vn(vec2(atan(s.x,s.y+2.2)*26.,uTime*.5))*vn(vec2(atan(s.x,s.y+2.2)*61.+3.,uTime*.8)); c+=vec3(.05,.34,.32)*ray*smoothstep(-.25,.9,d.y)*.7;
        float m=max(dot(d,vec3(0.,.10,.995)),0.); c+=uMouth*(vec3(.10,.95,.85)*pow(m,16.)+vec3(.5,1.5,1.25)*pow(m,120.))*(.75+.5*ray);
        gl_FragColor=vec4(c,1.); }` }));
  bg.renderOrder = -10; bg.frustumCulled = false; deep.add(bg);

  const eye = new THREE.Mesh(new THREE.PlaneGeometry(130, 84), new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false,
    vertexShader: `varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: NOISE + /* glsl */`
      uniform float uTime,uOpen,uSlit; varying vec2 vP;
      void main(){ vec2 p=vP; p=mat2(.985,-.174,.174,.985)*p; float W=17.5; float k=1.-pow(abs(p.x)/W,1.9);
        float yu=uOpen*9.6*max(k,0.)+(k<0.?k*2.:0.), yl=-uOpen*7.2*max(k,0.); float ins=min(yu-p.y,p.y-yl); if(k<0.) ins=-length(vec2(abs(p.x)-W,p.y));
        // vảy sơn đen viền vàng, sáng lên theo ánh mắt
        vec2 q=vec2(p.x*.34+sin(p.y*.12)*.5,p.y*.40+p.x*p.x*.0016); float row=floor(q.y); q.x+=.5*mod(row,2.); vec2 f=vec2(fract(q.x)-.5,fract(q.y)); float sd=length(vec2(f.x*1.25,f.y-.98)); 
        float rim=smoothstep(.10,.02,abs(sd-.80)); float lit=exp(-max(length(p*vec2(.62,1.))-9.,0.)*.10)*uOpen;
        vec3 sc=mix(vec3(.004,.004,.005),mix(vec3(.10,.016,.008),vec3(.02,.05,.045),h21(vec2(floor(q.x),row))),smoothstep(.85,.0,sd)*(.6+.6*vn(p*3.)))+vec3(1.05,.55,.15)*rim*(.35+.65*vn(p*1.7));
        vec3 c=sc*(.05+1.15*lit);
        float lid=smoothstep(2.4,.0,-ins)*step(ins,0.); c=mix(c,vec3(.95,.50,.13)*(.5+.6*vn(p*2.6))*(.12+uOpen),lid*smoothstep(.0,.5,-ins)*smoothstep(2.2,1.2,-ins));
        if(ins>0.&&uOpen>.01){ float r=length(p*vec2(1.,.97)), a=atan(p.y,p.x);
          vec3 v=voro(vec2(a*9.,r*1.5)); float fib=fbm(vec2(a*16.,r*.7)); 
          vec3 ir=mix(vec3(.85,.13,.015),vec3(2.0,1.12,.26),smoothstep(7.6,2.0,r+fib*2.6))*(.45+.75*fib)*(.72+.45*v.z)*smoothstep(.0,.07,v.y+.02);
          ir+=vec3(2.2,1.3,.4)*smoothstep(.22,.0,abs(fract(r*.8-uTime*.15)-.5)-.28)*.10;
          c=mix(vec3(.050,.016,.006)*(1.+fbm3(p*.8)),ir,smoothstep(8.6,8.2,r)); c*=1.-.92*smoothstep(1.1,.2,abs(r-8.4));
          float sl=mix(.95,3.4,uSlit)*sqrt(max(1.-p.y*p.y/62.,0.)); float pu=smoothstep(sl+.25,sl-.1,abs(p.x)); c*=1.-pu; c+=vec3(1.7,.8,.2)*smoothstep(.55,.0,abs(abs(p.x)-sl-.2))*step(r,8.2)*.55;
          c*=smoothstep(0.,2.6,ins)*.85+.15; c+=vec3(1.6,1.5,1.2)*smoothstep(1.15,.7,length(p-vec2(-3.4,4.0))); }
        float al=smoothstep(64.,30.,length(p*vec2(1.,1.35))); gl_FragColor=vec4(c,al*smoothstep(0.,.25,uOpen+.18*al)); }` }));
  eye.position.set(0, 1.4, -30); deep.add(eye);

  const N = 420, r = new Float32Array(N * 4); for (let i = 0; i < r.length; i++) r[i] = Math.random();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('aR', new THREE.BufferAttribute(r, 4));
  const bub = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms,
    vertexShader: `uniform float uTime,uPx; attribute vec4 aR; varying float vS; void main(){ float t=fract(aR.x+uTime*(.10+.22*aR.w)); float near=step(aR.z,.45); vec3 p=mix(vec3((aR.y-.5)*26.,-9.+18.*t,-14.+aR.z*22.),vec3((aR.y-.5)*1.5,-.6+t*6.,(aR.w-.5)*1.2),near); p.x+=sin(uTime*2.+aR.w*30.)*.12; vS=aR.w; vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=min((.03+.11*aR.w)*uPx/-mv.z,70.); }`,
    fragmentShader: `varying float vS; void main(){ vec2 p=gl_PointCoord-.5; float d=length(p)*2.; if(d>1.)discard; float ring=smoothstep(.55,.95,d)*smoothstep(1.,.92,d); float hi=smoothstep(.28,.0,length(p-vec2(-.17,-.17))); gl_FragColor=vec4(vec3(1.25,.80,.30)*(ring*.9+hi*1.8+.05),1.); }` }));
  bub.frustumCulled = false; deep.add(bub);

  // Hàm thuồng luồng nhìn từ trong họng ra
  const mouth = new THREE.Group(); mouth.visible = false; deep.add(mouth);
  // Răng ngà ướt, vòm miệng thịt đỏ có nếp
  const wet = (k) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: lit({ uK: { value: k } }), vertexShader: 'varying vec3 vN,vW,vP; void main(){ vP=position; vN=mat3(modelMatrix)*normal; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `precision highp float; uniform float uTime,uK; ${NOISE}${LIT} varying vec3 vN,vW,vP; void main(){ vec3 V=normalize(cameraPosition-vW),N=normalize(vN); if(dot(N,V)<0.) N=-N; float n=fbm3(vP.xy*3.+vP.z*2.),g=vn(vP.xz*vec2(3.,9.)); N=normalize(N+(vec3(n,g,vn(vP.zy*7.))-.5)*(uK>.5?.25:.8)); vec3 b=uK>.5?mix(vec3(.42,.27,.10),vec3(.86,.80,.62),smoothstep(-.2,1.6,vP.y)*(.7+.5*n)):mix(vec3(.16,.010,.012),vec3(.50,.055,.045),n); float back=max(dot(-V,N),0.),fr=pow(1.-clamp(dot(N,V),0.,1.),2.5);
      vec3 c=b*(.16+.55*max(dot(N,normalize(vec3(0.,.4,1.))),0.))+vec3(.10,.85,.80)*fr*(uK>.5?.55:.28)+vec3(.8,1.3,1.3)*pow(max(dot(reflect(-V,N),normalize(vec3(.1,.5,1.))),0.),24.)*(uK>.5?.5:.30); gl_FragColor=vec4(c,1.); }` });
  const red = wet(0), gold = wet(1), black = red;
  const jaw = (up) => {
    const piv = new THREE.Group(); piv.position.set(0, up * 0.6, -12); mouth.add(piv);
    const inn = new THREE.Group(); inn.position.set(0, -up * 0.6, 12); piv.add(inn);
    const dome = new THREE.SphereGeometry(1, 56, 28, 0, Math.PI * 2, 0, Math.PI / 2).scale(6.6, up * 4.4, 9.6);
    const dp = dome.attributes.position; for (let i = 0; i < dp.count; i++) { const z = dp.getZ(i), k = 1 - 0.07 * Math.pow(Math.abs(Math.sin(z * 1.5)), 3); dp.setXYZ(i, dp.getX(i) * k, dp.getY(i) * k, z); } dome.computeVertexNormals();
    const d = new THREE.Mesh(dome, red); d.position.z = -4; inn.add(d);
    for (let i = 0; i < 23; i++) {
      const a = lin(0, 22, i) * 3.7 - 1.85, fang = Math.abs(a) > 0.28 && Math.abs(a) < 0.55, len = (fang ? 3.3 : 1.35 + 0.5 * Math.abs(Math.sin(i * 2.3))) * (up > 0 ? 1 : 0.86);
      const tooth = new THREE.ConeGeometry(fang ? 0.52 : 0.40, len, 14, 6).translate(0, len / 2 - 0.25, 0);
      const tp = tooth.attributes.position; for (let j = 0; j < tp.count; j++) tp.setZ(j, tp.getZ(j) - Math.pow(Math.max(0, tp.getY(j)), 1.6) * 0.10); tooth.computeVertexNormals();
      const m = new THREE.Mesh(tooth, gold); m.position.set(Math.sin(a) * 6.1, 0, -4 + Math.cos(a) * 9); m.rotation.set(up > 0 ? Math.PI : 0, up > 0 ? -a + Math.PI : a, 0, 'YXZ'); inn.add(m);
    }
    const gum = new THREE.Mesh(new THREE.TorusGeometry(1, 0.075, 10, 64).rotateX(Math.PI / 2).scale(6.3, 6, 9.2), black); gum.position.set(0, up * 0.25, -4); inn.add(gum);
    if (up < 0) { const tg = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16).scale(1.9, 0.6, 6.5), red); tg.position.set(0, -2.6, -3.6); inn.add(tg); }
    return piv;
  };
  return { deep, uniforms, eye, mouth, up: jaw(1), low: jaw(-1) };
}

// Nạn nhân rơi xuống nước: độ cao sau q giây dưới nước. Vệt bọt trong shader dùng cùng công thức
const SURF = 4.4, sink = (q) => -0.72 + 5.6 * Math.exp(-3.6 * q) - 0.12 * q, SINK = `float sink(float q){ return -.72+5.6*exp(-3.6*q)-.12*q; }`;
// Mặt nước nhìn từ dưới lên, vệt bọt kéo theo nạn nhân và đàn cá xoáy quanh. uAge: giây kể từ lúc chìm
function buildSchool(deep) {
  const uniforms = shared({ uAge: { value: 0 }, uIn: { value: 0 }, uFlee: { value: 0 }, uDim: { value: 0 }, uPx: { value: 1000 } }), rnd4 = (n) => Float32Array.from({ length: n * 4 }, Math.random);
  const roof = new THREE.Mesh(new THREE.CircleGeometry(70, 48).rotateX(Math.PI / 2), new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: NOISE + /* glsl */`
      uniform float uTime,uAge,uDim; varying vec3 vW;
      void main(){ vec2 p=vW.xz; float r=length(p-vec2(.32,0.)), d=length(vW-cameraPosition); p+=normalize(p+.001)*.5*sin(r*2.6-uAge*15.)*exp(-abs(r-uAge*8.)*.55);
        float a=fbm3(p*.42+uTime*.25), web=smoothstep(.16,.0,abs(vn(p*.85+a*2.6+uTime*.35)-.5)), hole=exp(-r*r*.05);
        vec3 c=vec3(.03,.34,.33)*(.35+1.1*a)+vec3(.35,1.05,.92)*web*(.30+1.3*hole)+vec3(.55,1.5,1.3)*hole*.8;
        float ring=smoothstep(.75,.0,abs(r-uAge*6.5-.3))*exp(-uAge*2.4); vec3 e=voro(p*3.2); c=mix(c,vec3(1.25,1.1,.8)*(.6+.7*e.z),clamp(ring*1.4+exp(-r*1.5-uAge*2.2)*1.6,0.,1.)*smoothstep(.02,.09,e.y));
        gl_FragColor=vec4(c,exp(-d*.055)*(1.-uDim)); }` }));
  roof.position.y = SURF; roof.renderOrder = -5; deep.add(roof);

  const N = 900, bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); bg.setAttribute('aR', new THREE.BufferAttribute(rnd4(N), 4));
  const plume = new THREE.Points(bg, new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: SINK + /* glsl */`
      uniform float uAge,uPx; attribute vec4 aR; varying float vA;
      void main(){ float b=aR.x*aR.x*.75, q=max(uAge-b,0.), a=aR.y*6.2832; vec3 p=vec3(.32,sink(b)+.5,0.)+vec3(cos(a),aR.z*1.4-.7,sin(a))*(.12+.45*aR.w)*(1.+q*1.5); p.y=min(p.y+(1.1+2.4*aR.z)*q,${SURF.toFixed(1)}); p.x+=sin(uAge*5.+aR.w*30.)*.08;
        vA=step(b,uAge)*smoothstep(1.7,.4,q); vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=vA>0.?min((.05+.20*aR.w*aR.w)*uPx/-mv.z,80.):0.; }`,
    fragmentShader: `varying float vA; void main(){ vec2 p=gl_PointCoord-.5; float d=length(p)*2.; if(d>1.)discard; float ring=smoothstep(.5,.95,d)*smoothstep(1.,.92,d), hi=smoothstep(.28,.0,length(p-vec2(-.17,-.17))); gl_FragColor=vec4(vec3(.75,1.1,.95)*(ring*.6+hi*1.4+.06)*vA,1.); }` }));
  plume.frustumCulled = false; deep.add(plume);

  // Một con cá: thân hình thoi dẹt, đuôi chẻ; cả đàn vẽ một lượt
  const P = [], I = [], R = [[0.5, 0, 0], [0.3, 0.05, 0.1], [0.05, 0.07, 0.16], [-0.2, 0.045, 0.11], [-0.4, 0.012, 0.03]], M = 6; for (const [z, w, h] of R) for (let i = 0; i < M; i++) { const a = (i / M) * Math.PI * 2; P.push(Math.cos(a) * w, Math.sin(a) * h, z); }
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < M; i++) { const a = j * M + i, b = j * M + ((i + 1) % M); I.push(a, a + M, b, b, a + M, b + M); }
  const n0 = P.length / 3; P.push(0, 0, -0.36, 0, 0.19, -0.66, 0, 0, -0.52, 0, -0.19, -0.66, 0, 0.14, 0.12, 0, 0.27, -0.08, 0, 0.11, -0.14); I.push(n0, n0 + 1, n0 + 2, n0, n0 + 2, n0 + 3, n0 + 4, n0 + 5, n0 + 6);
  const NF = 340, fg = new THREE.InstancedBufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); fg.setIndex(I); fg.computeVertexNormals(); fg.setAttribute('aS', new THREE.InstancedBufferAttribute(rnd4(NF), 4)); fg.instanceCount = NF;
  const fish = new THREE.Mesh(fg, new THREE.ShaderMaterial({ uniforms, side: THREE.DoubleSide,
    vertexShader: SINK + /* glsl */`
      uniform float uTime,uAge,uIn,uFlee; attribute vec4 aS; varying vec3 vN,vP,vW; varying float vK;
      void main(){ float ph=(aS.z-.5)*2.5, r=mix(17.,2.8+2.8*aS.y,uIn)+uFlee*uFlee*26.*(.55+aS.w), a=aS.x*6.2832+(uAge*(2.5+.7*aS.w))*(1.-.3*aS.y)+(1.-uIn)*2.2, c=cos(ph), y=sin(ph)*mix(1.,.62,uIn)*r+.25*sin(uTime*3.+aS.w*20.);
        vec3 o=vec3(cos(a)*c*r,y,sin(a)*c*r), out1=normalize(o), T=normalize(mix(vec3(-sin(a),.18*sin(uTime*2.+aS.w*9.),cos(a))-out1*(1.-uIn)*.8,out1,min(uFlee*3.,1.))), X=normalize(cross(vec3(0.,1.,0.),T)), Y=cross(T,X);
        vec3 ey=normalize(cameraPosition-vec3(.2,sink(uAge)+.7,0.)), la=o-ey*dot(o,ey); o+=normalize(la+.001)*max(0.,2.3-length(la))*smoothstep(0.,1.2,dot(o,ey))*uIn; // dạt ra để người xem luôn thấy nạn nhân ở giữa đàn
        vec3 p=position; float sz=.55+.5*aS.w; p.x+=sin(p.z*6.-uTime*(20.+uFlee*20.)+aS.x*40.)*.09*smoothstep(.35,-.6,p.z); vP=p; vK=aS.y; vN=X*normal.x+Y*normal.y+T*normal.z;
        vec4 w=modelMatrix*vec4(o+vec3(.2,sink(uAge)+.7,0.)+(X*p.x+Y*p.y+T*p.z)*sz,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: NOISE + /* glsl */`
      uniform float uDim; uniform vec3 uL; varying vec3 vN,vP,vW; varying float vK;
      void main(){ float d=distance(vW,cameraPosition); if(d<1.1) discard; vec3 V=normalize(cameraPosition-vW),N=normalize(vN); if(dot(N,V)<0.) N=-N; float top=smoothstep(-.03,.05,vP.y), fr=pow(1.-abs(dot(N,V)),2.5), sp=pow(max(dot(reflect(-V,N),normalize(vec3(.2,1.,.3))),0.),12.);
        vec3 back=vK>.8?vec3(.30,.10,.06):vec3(.012,.10,.13); float sc=vn(vec2(vP.z*34.,vP.y*34.)),eye=smoothstep(.030,.018,length(vP.zy-vec2(.36,.02))); vec3 c=mix(vec3(.50,.62,.62)*(.75+.5*sc),back,top)*(.25+.75*max(N.y,0.)); c+=vec3(.55,.80,.80)*smoothstep(.035,.0,abs(vP.y-.012))*(1.-top*.5)*.5*(.4+sc); c+=vec3(.9,1.3,1.25)*sp*(.8+sc)+vec3(.04,.42,.44)*fr; c=mix(c,vec3(.004),eye);
        c=mix(vec3(.004,.07,.075),c,exp(-max(d-5.,0.)*.09)); gl_FragColor=vec4(c*(1.-.72*uDim),1.); }` }));
  fish.frustumCulled = false; deep.add(fish);
  return { uniforms, roof, plume, fish };
}

// Dâng Nước
// Đàn thủy quái phóng ra từ mặt tường sóng: [loài, chỗ dọc ngọn sóng, cao, to, giây bắt đầu]
const POD = [['whale', -15, 10, 2.5, 0.74], ['shark', 9, 7, 3.4, 0.66], ['shark', 25, 12, 4, 0.84], ['shark', -36, 6, 4, 0.7], ['sword', -3, 5, 3.6, 0.62], ['sword', 1, 14, 4, 0.88], ['sword', 17, 4, 3.6, 0.78], ['sword', 36, 5, 4, 0.66], ['sword', -26, 15, 4, 0.92]];
function buildFlood(scene) {
  const wave = buildWave(), burst = buildBurst(FLAKE), D = buildDeep(), S = buildSchool(D.deep), F = FLOOD;
  const add = (o, home, s) => { o.rotation.order = 'YXZ'; o.scale.setScalar(s); home.add(o); return o; };
  const pod = POD.map((q) => add(beast(q[0]), wave.grp, q[3])), ring = [0, 1, 2].map(() => add(beast('shark', { low: -99 }), D.deep, 1.3));
  scene.add(wave.grp, burst.m);
  let hero, enemy;
  const E = V(), H = V(), f = V(), r = V(), a = V(), b = V();
  const at = (out, x, side, y) => out.copy(E).addScaledVector(f, x).addScaledVector(r, side).setY(y);
  const bias0 = V(), hero0 = V();

  return {
    deep: D.deep,
    setPx(px) { wave.uniforms.uPx.value = burst.uniforms.uPx.value = D.uniforms.uPx.value = S.uniforms.uPx.value = px; },
    start(h, e) {
      hero = h; enemy = e; E.copy(enemy.root.position).setY(0); hero0.copy(hero.root.position); bias0.copy(U.uBias.value);
      f.copy(E).sub(hero0).setY(0); if (f.lengthSq() < 0.01) f.set(0, 0, -1); f.normalize(); r.set(-f.z, 0, f.x);
      at(H, -9, 0, 0);
      U.uMoon.value.copy(f).multiplyScalar(-1).addScaledVector(r, -0.36).setY(0.50).normalize(); // trăng nằm sau lưng Thủy Tinh ở cảnh mở
      wave.grp.rotation.y = Math.atan2(-f.z, f.x);
      burst.m.position.copy(E);
    },
    // Mọi thứ là hàm của t nên tua tới đâu cũng ra đúng hình đó.
    update(t, cam, post) {
      const T = U.uTime.value, under = t >= F.under && t < F.out, close = t >= F.near && t < F.under, back = t - F.out;
      const shake = (k) => (OPT.calm ? 0 : k * (Math.sin(t * 97) + Math.sin(t * 61 + 2)) * 0.5);
      U.uBias.value.lerpVectors(bias0, V(130, 0, 0), ss(0, 0.55, t));
      U.uDark.value = t < F.under ? 0.8 * ss(0, 0.6, t) : 0.55 * (1 - ss(0, 0.8, back));
      U.uRing.value.forEach((q, i) => { const g = t - i * 0.2; q.set(H.x, H.z, Math.max(0, g) * 30, g > 0 ? 2.6 * Math.exp(-g * 2.6) : 0); });

      hero.root.position.copy(H).setY(0.7 * ss(0.05, 0.6, t) * (1 - ss(0, 0.6, back))); hero.root.rotation.set(0, Math.atan2(f.x, f.z), 0); hero.root.visible = !close; // cảnh cận chỉ có nạn nhân trước con sóng
      hero.cloakU.uSpeed.value = 3; hero.cloakU.uLift.value = ss(0, 0.5, t) * (1 - ss(0.1, 0.7, back)); hero.jade.uniforms.uGlow.value = ss(0.1, 0.5, t) * 2;
      pose(hero, { raise: ss(0, 0.35, t) * (1 - ss(0.1, 0.6, back)), air: 0.35 * ss(0.05, 0.5, t) * (1 - ss(0.1, 0.6, back)) }, T);

      // Sóng: dựng lên ở cảnh xa, rồi ở cảnh cận trườn tới, chân sóng chạm nạn nhân đúng lúc F.hit
      const c = lin(F.near, F.under, t), wx = close ? -22 + 13 * lin(F.near, F.hit, t) ** 1.25 + 10 * lin(F.hit, F.under, t) : -58 + 30 * Math.pow(lin(0.55, F.near, t), 1.5); wave.grp.visible = t > 0.5 && t < F.under;
      at(wave.grp.position, wx, 0, -0.4); wave.uniforms.uRise.value = 0.12 + 0.98 * ss(0.5, 1.1, t); wave.uniforms.uCurl.value = close ? 0.35 + 0.65 * ss(0, 0.8, c) : 0.5 * ss(0.95, F.near, t);
      pod.forEach((o, i) => { const [kind, z, y, s, t0] = POD[i], u = close ? lin(F.near - 0.1 + 0.05 * (i % 4), F.under + 0.1, t) : lin(t0, t0 + 0.8, t); o.visible = u > 0; o.position.set((kind === 'whale' ? 8 * u - 3.4 : 4.6 * u - 1.4) * s, y + 4 * Math.sin(u * 2.4), z); o.rotation.set(1.25 * u - 0.75, Math.PI / 2, 0); });

      // Dưới nước: rơi xuống, đàn cá khép vòng, giật mình tan ra khi con mắt mở
      const q = Math.max(0, t - F.under), gather = ss(0.3, 0.85, q), flee = lin(F.flee, F.flee + 0.5, t), dim = ss(F.flee - 0.35, F.flee + 0.15, t);
      S.uniforms.uAge.value = q; S.uniforms.uIn.value = gather; S.uniforms.uFlee.value = flee; S.uniforms.uDim.value = dim; S.roof.visible = dim < 1; S.plume.visible = t < F.jaw; S.fish.visible = q > 0.25 && flee < 1;
      ring.forEach((o, i) => { const g = i * 2.09 + t * 2.3, R = 6.2 /* lượn phía sau, không che nạn nhân */ + 10 * (1 - ss(0.5, 1, q)) + 34 * flee * flee; o.visible = q > 0.45 && flee < 1; o.position.set(R * Math.sin(g), 1.9 * Math.sin(i * 2.4 + 0.6) + 0.3 * Math.sin(t * 3 + i), -5.5 + R * Math.cos(g) * 0.6); o.rotation.set(0, g + Math.PI / 2 - 1.2 * Math.min(1, flee * 4), -0.35); });
      const home = under ? D.deep : scene; if (enemy.root.parent !== home) home.add(enemy.root);
      D.mouth.visible = t >= F.jaw; D.eye.visible = t >= F.flee && t < F.jaw;
      if (t < F.under) { // sóng chạm người thì cuốn người lên mặt sóng, lộn nhào rồi mất hút vào trong
        const g = lin(F.hit, F.under, t); at(enemy.root.position, g && wx + 9.3 - 1.6 * g - 6 * ss(0.62, 0.92, g), 0, 1.2 * ss(0, 0.25, g) + 4.5 * g * g); enemy.root.rotation.set(-5.2 * g, Math.atan2(-f.x, -f.z) + 1.4 * g, 0, 'YXZ');
        pose(enemy, { hurt: 0.55 * ss(F.near, F.near + 0.25, t) * (1 - g), limp: ss(0, 0.25, g), raise: 0 }, T);
      } else if (under) {
        const k = 1 - Math.exp(-3 * q); enemy.root.position.set(0.32, sink(q), t < F.jaw ? 0 : -0.6); enemy.root.rotation.set(-2.7 + 2.2 * k - q * 0.12, -1.9 + 2.25 * k + q * 0.4, 0.22 + 0.5 * (1 - k), 'YXZ');
        pose(enemy, { limp: 1 }, T);
      } else {
        const u = lin(0, 0.45, back); enemy.root.position.copy(E).setY(3.4 * (1 - u * u) + 0.2 * u); enemy.root.rotation.set(-0.4 - 1.12 * u, Math.atan2(-f.x, -f.z), 0, 'YXZ');
        pose(enemy, { limp: 1 - 0.45 * u }, T);
      }
      burst.m.visible = back >= 0 || (close && t > F.hit); burst.uniforms.uAge.value = close ? Math.max(0, t - F.hit) : Math.max(0, back);
      D.uniforms.uOpen.value = ss(F.flee + 0.1, F.flee + 0.36, t); D.uniforms.uSlit.value = 1 - ss(F.flee + 0.38, F.flee + 0.52, t); D.uniforms.uMouth.value = t >= F.jaw ? 1 : 0;
      const jaw = 0.52 * (1 - Math.pow(lin(F.jaw + 0.06, F.slam, t), 2.6)) + 0.05 * Math.sin(t * 9) * (1 - lin(F.jaw, F.slam, t));
      D.up.rotation.x = -jaw; D.low.rotation.x = jaw * 0.8;

      cam.up.set(0, 1, 0);
      if (t < 0.6) {
        const k = ss(0, 0.6, t); at(cam.position, -9 + 3.9 - 0.7 * k, 1.7 - 0.5 * k, 0.30 + 0.10 * k); cam.lookAt(at(a, -9, 0, 1.32 + 0.75 * k)); cam.fov = 46;
      } else if (t < F.near) {
        const k = 1 - Math.pow(1 - lin(0.6, F.near + 0.1, t), 2.6); at(cam.position, 3.4 + 21 * k, 2.4 + 5 * k, 1.5 + 3.4 * k); at(a, -9, 0, 3 + 7.5 * k);
        a.x += shake(0.25 * ss(0.8, 1.2, t)); a.y += shake(0.3 * ss(0.8, 1.2, t)); cam.lookAt(a); cam.fov = 58 + 10 * k;
      } else if (close) {
        at(cam.position, 5.4 + 7 * c * c, 2.2 - 0.5 * c, 0.75 + 0.9 * c); at(a, -3 + 4 * c, -0.5, 3 + 0.9 * c); a.x += shake(0.1 + 0.25 * c); a.y += shake(0.1 + 0.3 * c); cam.lookAt(a); cam.fov = 68;
      } else if (t < F.jaw) { // một cú máy liền: chìm theo, lượn quanh rồi dừng trước con mắt
        const k = ss(0.15, F.flee - F.under, q), z = lin(F.flee, F.jaw, t), g = 0.95 * (1 - k), R = 8.6 - 0.4 * k - 2.6 * z; cam.position.set(0.4 * k * (1 - z) + Math.sin(g) * R, -1.7 + 1.3 * k + 0.5 * z, Math.cos(g) * R); cam.lookAt(b.set(0.2 * (1 - k), 0.15 + 2.1 * Math.exp(-3.2 * q), -3 * k)); cam.fov = 58 - 8 * k;
      } else if (t < F.out) {
        const k = lin(F.jaw, F.slam, t); cam.position.set(shake(0.06 * k), 0.1 + shake(0.08 * k), -11.2 - 0.7 * k); cam.lookAt(b.set(0, 0.1, 3)); cam.fov = 66;
      } else {
        const k = ss(F.out, F.end, t); at(cam.position, 6.4 + 0.8 * k, 4.2 + 0.6 * k, 1.1 + 1.6 * k); const j = OPT.calm ? 0 : Math.exp(-back * 7) * 0.35; at(a, -0.5, 0, 1.9 - 0.7 * k); a.y += Math.sin(t * 80) * j; cam.lookAt(a); cam.fov = 56;
      }
      cam.updateProjectionMatrix();

      post.uFlood.value = t < F.under ? 1.7 * Math.pow(lin(F.under - 0.14, F.under, t), 1.4) : back < 0 ? 0 : 1.15 * (1 - ss(0, 0.5, back));
      post.uClear.value = t < F.under ? 0 : 1; post.uUnder.value = under ? 1 : 0; post.uTeal.value = under ? 1 - lin(0, 0.14, q) : 0;
      post.uBlack.value = t >= F.slam && back < 0 ? 1 : 0; post.uBars.value = ss(0, 0.18, t) * (1 - ss(0.45, 0.8, back));
      return under ? D.deep : scene;
    },
    end() { hero.root.visible = true; burst.m.visible = false; wave.grp.visible = false; U.uDark.value = 0; U.uRing.value.forEach((q) => q.set(0, 0, 0, 0)); hero.jade.uniforms.uGlow.value = 0; hero.root.position.copy(hero0); if (enemy.root.parent !== scene) scene.add(enemy.root); },
    after(age) { burst.uniforms.uAge.value = age; burst.m.visible = age < 3.4; }, // vụn vàng rơi nốt
  };
}

// Phim bản mới dựng khi bộ hiệu ứng của tướng ấy đã tải xong; chưa xong thì chiếu bản cũ ở trên
const REELS = { thuy: { thuy: buildTide }, hoa: { hoa: buildInk }, ho: { ho: buildVoid }, giong: { giong: buildSun, mount: buildKindle }, son: { son: buildGiant }, loi: { loi: buildSky9 }, cao: { cao: buildSpiral }, ly: { ly: buildLake }, 'thuy-long': { 'thuy-long': buildLong }, 'son-lua': { 'son-lua': buildNham }, 'ho-nguyet': { 'ho-nguyet': buildNguyet }, 'hoa-diep': { 'hoa-diep': buildDiep }, 'loi-trong': { 'loi-trong': buildSam }, 'cao-quy': { 'cao-quy': buildQuy }, 'ly-bach': { 'ly-bach': buildBach }, 'giong-nga': { 'giong-nga': buildNga, 'giong-nga:mount': buildGoiNgua } }, NONE = [];
export function buildCutscenes({ scene, snap }) {
  const base = scene.children.filter((o) => o.isMesh && o.visible), all = { thuy: buildFlood(scene), hoa: buildBrush(scene, snap), ho: buildHorizon(scene), giong: buildSoar(scene), son: buildRise(scene), mount: buildRide(scene), loi: buildSky9({ scene, base, fx: { art: () => null } }), cao: buildSpiral({ scene, base, fx: { art: () => null } }), ly: buildLake({ scene, base, fx: { art: () => null } }) }, scenes = [all.thuy.deep], fresh = {}; let now = all.thuy;
  return {
    dress(fx, id) { const list = { ...REELS[id], ...CANH[id] }; for (const k in list) { fresh[k] ??= list[k]({ scene, base, fx, buildWave }); if (fresh[k].deep && !scenes.includes(fresh[k].deep)) scenes.push(fresh[k].deep); } },
    scenes, get lenses() { return now.lenses ?? NONE; }, has: (id) => !!fresh[id], setPx: (px) => { for (const q of [all, fresh]) for (const k in q) q[k].setPx(px); },
    // Trả về tên bản nhạc của đoạn phim. mine: người đánh là người đang cầm máy này
    start(hero, enemy, id = hero.name, mine = true, old = false) { now = (!old && (fresh[`${hero.bo}:${id}`] ?? fresh[id] ?? fresh[goc(id)])) || all[goc(id)]; now.start(hero, enemy, mine); return now.tune ?? id; },
    update: (t, cam, post) => now.update(t, cam, post), end: () => now.end(), fit: (cam) => now.props?.forEach((o) => o.visible && o.userData.fit?.(cam)), after: (age) => now.after(age),
  };
}
