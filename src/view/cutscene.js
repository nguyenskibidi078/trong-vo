import * as THREE from 'three';
import { NOISE, OPT, U, shared } from './glsl.js';
import { mat } from './figures.js';
import { pose } from './moves.js';
import { CUT, FLAKE, V, buildBurst, lin, ss } from './cutkit.js';
import { buildBrush } from './cut-brush.js';
import { buildHorizon } from './cut-horizon.js';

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
  return { grp, uniforms };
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
  const red = mat('red'), gold = mat('gold'), black = mat('black');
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

// Dâng Nước
function buildFlood(scene) {
  const wave = buildWave(), burst = buildBurst(FLAKE), D = buildDeep();
  scene.add(wave.grp, burst.m);
  let hero, enemy;
  const E = V(), H = V(), f = V(), r = V(), a = V(), b = V();
  const at = (out, x, side, y) => out.copy(E).addScaledVector(f, x).addScaledVector(r, side).setY(y);
  const bias0 = V(), hero0 = V();

  return {
    deep: D.deep,
    setPx(px) { wave.uniforms.uPx.value = burst.uniforms.uPx.value = D.uniforms.uPx.value = px; },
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
      const T = U.uTime.value, under = t >= CUT.under && t < CUT.out;
      const shake = (k) => (OPT.calm ? 0 : k * (Math.sin(t * 97) + Math.sin(t * 61 + 2)) * 0.5);
      U.uBias.value.lerpVectors(bias0, V(130, 0, 0), ss(0, 0.55, t));
      U.uDark.value = t < CUT.under ? 0.8 * ss(0, 0.6, t) : 0.55 * (1 - ss(CUT.out, 3.4, t));
      U.uRing.value.forEach((q, i) => { const g = t - i * 0.2; q.set(H.x, H.z, Math.max(0, g) * 30, g > 0 ? 2.6 * Math.exp(-g * 2.6) : 0); });

      hero.root.position.copy(H).setY(0.7 * ss(0.05, 0.6, t) * (1 - ss(CUT.out, 3.2, t))); hero.root.rotation.set(0, Math.atan2(f.x, f.z), 0);
      hero.cloakU.uSpeed.value = 3; hero.cloakU.uLift.value = ss(0, 0.5, t) * (1 - ss(2.7, 3.3, t)); hero.jade.uniforms.uGlow.value = ss(0.1, 0.5, t) * 2;
      pose(hero, { raise: ss(0, 0.35, t) * (1 - ss(2.7, 3.2, t)), air: 0.35 * ss(0.05, 0.5, t) * (1 - ss(2.7, 3.2, t)) }, T);

      const x = lin(0.55, 1.5, t); wave.grp.visible = t > 0.5 && t < CUT.under;
      at(wave.grp.position, -58 + 66 * Math.pow(x, 1.7), 0, -0.4);
      wave.uniforms.uRise.value = 0.12 + 0.98 * ss(0.5, 1.1, t); wave.uniforms.uCurl.value = ss(1.0, 1.45, t);

      const home = under ? D.deep : scene; if (enemy.root.parent !== home) home.add(enemy.root);
      D.mouth.visible = t >= CUT.jaw; D.eye.visible = t < CUT.jaw;
      if (t < CUT.under) {
        enemy.root.position.copy(E); enemy.root.rotation.set(0, Math.atan2(-f.x, -f.z), 0);
        pose(enemy, { limp: 0.35 * ss(1.1, 1.4, t), raise: 0 }, T);
      } else if (under) {
        const u = t - CUT.under; enemy.root.position.set(0.32, -0.72 - u * 0.35, t < CUT.jaw ? 0 : -0.6); enemy.root.rotation.set(-0.35 - u * 0.2, 0.35 + u * 0.5, 0.22, 'YXZ');
        pose(enemy, { limp: 1 }, T);
      } else {
        const u = lin(CUT.out, 3.05, t); enemy.root.position.copy(E).setY(3.4 * (1 - u * u) + 0.2 * u); enemy.root.rotation.set(-0.4 - 1.12 * u, Math.atan2(-f.x, -f.z), 0, 'YXZ');
        pose(enemy, { limp: 1 - 0.45 * u }, T);
      }
      burst.m.visible = t >= CUT.out; burst.uniforms.uAge.value = Math.max(0, t - CUT.out);
      D.uniforms.uOpen.value = ss(1.66, 1.92, t); D.uniforms.uSlit.value = 1 - ss(1.93, 2.06, t); D.uniforms.uMouth.value = t >= CUT.jaw ? 1 : 0;
      const jaw = 0.52 * (1 - Math.pow(lin(CUT.jaw + 0.06, CUT.slam, t), 2.6)) + 0.05 * Math.sin(t * 9) * (1 - lin(CUT.jaw, CUT.slam, t));
      D.up.rotation.x = -jaw; D.low.rotation.x = jaw * 0.8;

      cam.up.set(0, 1, 0);
      if (t < 0.6) {
        const k = ss(0, 0.6, t); at(cam.position, -9 + 3.9 - 0.7 * k, 1.7 - 0.5 * k, 0.30 + 0.10 * k); cam.lookAt(at(a, -9, 0, 1.32 + 0.75 * k)); cam.fov = 46;
      } else if (t < CUT.under) {
        const k = 1 - Math.pow(1 - lin(0.6, 1.45, t), 2.6); at(cam.position, 3.4 + 21 * k, 2.4 + 5 * k, 1.5 + 3.4 * k); at(a, -9, 0, 3 + 7.5 * k);
        a.x += shake(0.25 * ss(0.8, 1.4, t)); a.y += shake(0.3 * ss(0.8, 1.4, t)); cam.lookAt(a); cam.fov = 58 + 10 * k;
      } else if (t < CUT.jaw) {
        const k = lin(CUT.under, CUT.jaw, t); cam.position.set(0.5 - 0.5 * k, -0.4 + 0.5 * k, 8.2 - 2.6 * k); cam.lookAt(b.set(0, 0.15, -3)); cam.fov = 50;
      } else if (t < CUT.out) {
        const k = lin(CUT.jaw, CUT.slam, t); cam.position.set(shake(0.06 * k), 0.1 + shake(0.08 * k), -11.2 - 0.7 * k); cam.lookAt(b.set(0, 0.1, 3)); cam.fov = 66;
      } else {
        const k = ss(CUT.out, CUT.end, t); at(cam.position, 6.4 + 0.8 * k, 4.2 + 0.6 * k, 1.1 + 1.6 * k); const q = OPT.calm ? 0 : Math.exp(-(t - CUT.out) * 7) * 0.35; at(a, -0.5, 0, 1.9 - 0.7 * k); a.y += Math.sin(t * 80) * q; cam.lookAt(a); cam.fov = 56;
      }
      cam.updateProjectionMatrix();

      post.uFlood.value = t < CUT.under ? 1.7 * Math.pow(lin(CUT.flood, CUT.under, t), 1.4) : t < CUT.out ? 0 : 1.15 * (1 - ss(CUT.out, 3.1, t));
      post.uClear.value = t < CUT.under ? 0 : 1; post.uUnder.value = under ? 1 : 0; post.uTeal.value = under ? 1 - lin(CUT.under, CUT.under + 0.14, t) : 0;
      post.uBlack.value = t >= CUT.slam && t < CUT.out ? 1 : 0; post.uBars.value = ss(0, 0.18, t) * (1 - ss(3.05, CUT.end, t));
      return under ? D.deep : scene;
    },
    end() { burst.m.visible = false; wave.grp.visible = false; U.uDark.value = 0; U.uRing.value.forEach((q) => q.set(0, 0, 0, 0)); hero.jade.uniforms.uGlow.value = 0; hero.root.position.copy(hero0); if (enemy.root.parent !== scene) scene.add(enemy.root); },
    after(age) { burst.uniforms.uAge.value = age; burst.m.visible = age < 3.4; }, // vụn vàng rơi nốt
  };
}

export function buildCutscenes({ scene, snap }) {
  const all = { thuy: buildFlood(scene), hoa: buildBrush(scene, snap), ho: buildHorizon(scene) }; let now = all.thuy;
  return {
    scenes: [all.thuy.deep], setPx: (px) => { for (const k in all) all[k].setPx(px); },
    start(hero, enemy) { now = all[hero.name]; now.start(hero, enemy); },
    update: (t, cam, post) => now.update(t, cam, post), end: () => now.end(), after: (age) => now.after(age),
  };
}
