import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NOISE, shared } from './glsl.js';
import { HAT } from './light.js';
import { VAI, khoacVai } from './vai.js';

const KIND = { black: 0, gold: 1, red: 2, jade: 3, robe: 4, ink: 5, seal: 6, night: 7, dusk: 8, iron: 9, stone: 10, skin: 11, leaf: 12, plate: 13, scale: 14, cane: 15, lac: 16, frond: 17 };
const V2 = (x, y) => new THREE.Vector2(x, y);

const VERT = /* glsl */`
varying vec3 vW,vN,vO; varying vec2 vT;
void main(){ vO=position; vT=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`;

// Trời sao đứng yên ở vô cùng: nhìn vào thân như nhìn qua ô cửa, người đi mà sao không đi theo
export const STARS = /* glsl */`
vec3 deep(vec3 w){ vec3 d=normalize(w-cameraPosition); vec2 p=vec2(atan(d.x,d.z),d.y*1.15); float n=fbm3(p*9.+3.); vec3 c=vec3(.004,.004,.013)+vec3(.13,.035,.27)*smoothstep(.38,.78,n)+vec3(.02,.07,.20)*smoothstep(.45,.8,fbm3(p*13.+9.));
  for(int i=0;i<2;i++){ vec2 q=p*(i==0?64.:112.),k=floor(q),r=h22(k+float(i)*7.); c+=mix(vec3(1.6,1.1,.75),vec3(.9,1.1,1.8),r.x)*step(.84,h21(k+3.))*smoothstep(.19,.0,length(fract(q)-.28-.44*r))*(.25+2.4*r.y*r.y*r.y); } return c; }
`;
export function mat(kind, side = THREE.DoubleSide, ghost = false) { // ghost: tan lấm tấm được, cho Họa Sư lúc tàng hình
  return new THREE.ShaderMaterial({
    side, defines: ghost ? { GHOST: 1 } : {}, uniforms: shared({ uKind: { value: KIND[kind] }, uGlow: { value: 0 }, ...(ghost && { uGhost: { value: 0 } }) }), vertexShader: VERT,
    fragmentShader: NOISE + STARS + /* glsl */`
      uniform vec3 uL; uniform float uTime,uDark,uGlow,uInk; uniform int uKind; varying vec3 vW,vN,vO; varying vec2 vT;
      #ifdef GHOST
      uniform float uGhost;
      #endif
      vec3 env(vec3 r){ return mix(vec3(.012,.006,.006),vec3(1.1,.45,.13),exp(-abs(r.y-.08)*6.))*.55+vec3(5.,3.2,1.5)*pow(max(dot(r,uL),0.),60.)+vec3(.03,.10,.10)*max(r.y,0.); }
      void main(){
        #ifdef GHOST
        if(uGhost>0.&&h21(floor(gl_FragCoord.xy*.5))+.35*fbm3(vW.xy*3.+uTime)<uGhost) discard;
        #endif
        vec3 N=normalize(vN),V=normalize(cameraPosition-vW); if(dot(N,V)<0.) N=-N;
        float nv=clamp(dot(N,V),0.,1.), nl=max(dot(N,uL),0.); vec3 R=reflect(-V,N); float fr=pow(1.-nv,4.);
        vec2 q=vec2(vO.x+vO.z*.8,vO.y+vO.z*.35); vec3 c;
        if(uKind==1){ vec3 v=voro(q*26.); vec3 n=normalize(N+(h33(vec3(v.z*71.,v.z*13.,1.))-.5)*.45);
          c=mix(vec3(.50,.20,.035),vec3(1.0,.60,.18),v.z)*(.20+.75*max(dot(n,uL),0.))+vec3(1.7,1.05,.42)*pow(max(dot(reflect(-V,n),uL),0.),14.)+vec3(1.,.55,.16)*env(reflect(-V,n))*.55;
          c*=smoothstep(0.,.08,v.y+.035); }
        else if(uKind==0||uKind==2){ vec3 b=uKind==0?vec3(.012,.010,.012):vec3(.30,.018,.010); b*=.6+.8*fbm3(q*9.);
          c=b*(.35+.8*nl)+env(R)*(.045+.8*fr); }
        else if(uKind==3){ float f=fbm3(q*vec2(8.,5.)+vec2(0.,uTime*.9)); c=mix(vec3(.004,.10,.11),vec3(.10,.95,.82),smoothstep(.25,.75,f)*.75+fr+uGlow)*(1.+uGlow*2.)+vec3(1.3,1.6,1.4)*pow(max(dot(R,uL),0.),24.); }
        else if(uKind==7){ // thân là khoảng trời sao, chỉ có viền sáng giữ lại thành hình người
          vec3 rim=mix(vec3(.50,.20,1.25),vec3(2.7,1.05,.30),smoothstep(-.35,.55,dot(N,uL))); c=deep(vW)*(1.+uGlow*3.)+rim*(pow(1.-nv,4.)*(1.3+uGlow*2.)+.035*uGlow); }
        else if(uKind==8){ // giáp đen bóng, khắc vòng đồng tâm kiểu trống đồng, cạnh bắt ánh lửa
          float g=length(vO.xy),ln=smoothstep(.07,.0,abs(fract(g*17.)-.5))*step(.62,vn(vec2(floor(g*17.)*3.,1.))); vec3 e=mix(vec3(.10,.04,.24),vec3(1.5,.62,.22),smoothstep(-.3,.7,dot(R,uL)));
          c=vec3(.011,.008,.018)*(.6+1.1*nl)+e*(.012+.75*pow(1.-nv,3.6))+vec3(1.8,1.0,.5)*pow(max(dot(R,uL),0.),60.)+vec3(.50,.20,.05)*ln*(.15+.6*nl); }
        else if(uKind==9){ // sắt rèn: vệt búa dọc thân, loang gỉ, nung thì đỏ dần lên
          float w=fbm3(q*vec2(7.,21.)); c=mix(vec3(.020,.022,.029),vec3(.105,.112,.135),w)*(.40+1.35*nl)+env(R)*(.10+.9*fr)+vec3(1.9,1.6,1.3)*pow(max(dot(R,uL),0.),34.)*(.35+w); c=mix(c,vec3(.20,.062,.020)*(.35+nl),smoothstep(.60,.72,vn(q*vec2(15.,5.)+3.))*.6); c+=vec3(2.6,.62,.08)*uGlow*smoothstep(.36,.72,w); }
        else if(uKind==10){ // đá núi: mặt đẽo phẳng, thớ ngang, rêu bám chỗ ngửa lên
          vec3 F=normalize(cross(dFdx(vW),dFdy(vW))); if(dot(F,V)<0.) F=-F; float l=max(dot(F,uL),0.),st=fbm3(vec2(vO.y*17.,(vO.x+vO.z)*4.)); c=mix(vec3(.085,.090,.088),vec3(.44,.43,.37),st)*(.26+1.15*l); c=mix(c,vec3(.050,.150,.032)*(.45+1.3*l),smoothstep(.20,.75,F.y+.8*(fbm3(q*6.)-.42))); c+=vec3(.38,.44,.28)*fr*.6+vec3(.75,1.3,.25)*uGlow*smoothstep(.5,.8,st); }
        else if(uKind==11) c=vec3(.46,.185,.090)*(.24+.95*smoothstep(-.25,1.,dot(N,uL)))*(.85+.3*fbm3(q*12.))+vec3(1.1,.48,.20)*fr*.40+vec3(.9,.6,.4)*pow(max(dot(R,uL),0.),16.)*.16;
        else if(uKind==12){ // vải xanh lá rừng dệt ô trám chỉ vàng
          vec2 g=abs(fract(vec2(q.x+q.y,q.x-q.y)*8.)-.5); float ln=smoothstep(.43,.48,max(g.x,g.y))+smoothstep(.10,.05,length(g-.0)); c=vec3(.014,.085,.045)*(.45+1.5*nl)*(.7+.6*fbm3(q*8.))+vec3(.95,.62,.18)*ln*(.08+.55*nl)+vec3(.12,.30,.12)*fr; }
        else if(uKind==13){ // giáp chàm rèn phiến góc cạnh; uGlow là lửa cháy trong khe giáp
          vec3 F=normalize(cross(dFdx(vW),dFdy(vW))); if(dot(F,V)<0.) F=-F; F=normalize(mix(N,F,.7)); float w=fbm3(q*vec2(9.,17.)),l=max(dot(F,uL),0.); vec3 r=reflect(-V,F);
          c=mix(vec3(.008,.014,.034),vec3(.030,.052,.110),w)*(.45+1.8*l)+vec3(.55,.75,1.10)*pow(max(dot(r,uL),0.),18.)*(.25+w)+mix(vec3(.004,.007,.014),vec3(.10,.17,.31),smoothstep(-.1,.95,F.y))*.30+vec3(.14,.28,.60)*fr*.7; c=mix(c,c*vec3(1.5,.7,.5)+vec3(1.4,.20,.015)*smoothstep(.45,.8,w),min(uGlow,1.)); c+=vec3(2.4,.62,.08)*uGlow*(fr*.7+.8*smoothstep(.52,.70,fbm3(q*13.-vec2(0.,uTime*1.6)))); }
        else if(uKind==14){ // vảy sắt xanh nhạt trên vai
          vec2 s=vT*vec2(26.,9.); s.x+=.5*mod(floor(s.y),2.); vec2 k=fract(s)-vec2(.5,.95); float d=length(k*vec2(1.,.62)); c=mix(vec3(.12,.21,.34),vec3(.52,.72,.92),smoothstep(.62,.20,d))*(.35+1.1*nl)+vec3(.9,1.1,1.3)*pow(max(dot(R,uL),0.),14.)*.4; c*=smoothstep(.62,.50,d)*.75+.25; c+=vec3(.25,.42,.7)*fr*.5; c=mix(c,vec3(2.3,.62,.09)*(.35+smoothstep(.2,.6,d)),min(uGlow,1.)*.75); }
        else if(uKind==15){ // tre đằng ngà vàng óng, sọc xanh, đốt nâu; gốc cháy sém
          float a=vO.y*5.5+floor(vT.x*3.)*.0,f=fract(a),e=min(f,1.-f); c=mix(vec3(.42,.27,.05),vec3(1.10,.76,.18),.25+.75*nl)*(.8+.35*vn(vec2(vT.x*14.,floor(a)*3.))); c=mix(c,vec3(.10,.26,.05)*(.4+nl),step(.70,vn(vec2(vT.x*18.,floor(a)+3.)))*.8); c=mix(c,vec3(.10,.055,.015),smoothstep(.09,.03,e)); c+=vec3(1.1,.9,.45)*fr*.35; }
        else if(uKind==16) c=vec3(.95,.25,.02)*(.42+1.05*nl)+vec3(1.4,.9,.5)*pow(max(dot(R,uL),0.),26.)*.5+vec3(2.6,.9,.14)*uGlow;
        else if(uKind==17) c=mix(vec3(.030,.085,.014),vec3(.30,.52,.10),.2+.8*nl)+vec3(.30,.36,.10)*fr;
        else { // nét mực: sáng tối theo mảng, mép run
          float shade=nl*.75+.25*fbm3(q*7.)+.10*N.y; float a=uKind==4?.05:uKind==5?.80:.0;
          float d=a+(uKind==4?.80:.2)*smoothstep(.46,.30,shade)*(.5+.7*fbm3(q*vec2(16.,4.)))+.42*smoothstep(.20,.12,shade)+smoothstep(.42,.12,nv)*.55;
          d+=(vn(q*90.)-.5)*.08; vec3 paper=uKind==6?vec3(.62,.045,.025):vec3(.88,.84,.76); c=mix(paper,vec3(.028,.032,.042),clamp(d,0.,1.)); }
        c=mix(c*(1.-.35*uDark),mix(vec3(.010,.011,.016),vec3(.085,.083,.085),smoothstep(.52,.80,fbm3(q*vec2(26.,5.)))),uInk);
        gl_FragColor=vec4(c,1.);
      }`,
  });
}

// Viền nét bút: vỏ phình ra, chỉ vẽ mặt sau
function outlineMat(w) {
  return new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: shared(),
    vertexShader: NOISE + `void main(){ vec3 n=normalize(normal); float k=${w.toFixed(3)}*(.35+1.3*vn(position.xy*9.+position.z*5.)); gl_Position=projectionMatrix*modelViewMatrix*vec4(position+n*k,1.); }`,
    fragmentShader: `void main(){ gl_FragColor=vec4(.012,.013,.018,1.); }` });
}

const mesh = (g, m, p, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
const joint = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
const tube = (a, b, len) => new THREE.CylinderGeometry(a, b, len, 16, 3).translate(0, -len / 2, 0);
const lathe = (pts, n = 28) => new THREE.LatheGeometry(pts.map(([x, y]) => V2(x, y)), n);

// Vây rồng: gai xoè từ gốc, màng lõm giữa các gai. spines: [góc, dài]
function fin(spines, dip = 0.6) {
  const s = new THREE.Shape(), P = (a, r) => [Math.cos(a) * r, Math.sin(a) * r]; s.moveTo(0, 0);
  spines.forEach(([a, r], i) => {
    if (i) { const [pa, pr] = spines[i - 1]; s.quadraticCurveTo(...P((a + pa) / 2, Math.min(r, pr) * dip), ...P(a, r)); } else s.lineTo(...P(a, r));
  });
  s.lineTo(0, 0);
  const parts = [new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: false, curveSegments: 8 })];
  spines.forEach(([a, r]) => parts.push(new THREE.ConeGeometry(0.011, r * 1.06, 7).translate(0, r * 0.53, 0).rotateZ(a - Math.PI / 2).toNonIndexed()));
  return mergeGeometries(parts.map((g) => { const h = g.index ? g.toNonIndexed() : g; return h; }));
}
const fan = (n, a0, a1, len) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return [a0 + (a1 - a0) * t, len(t)]; });

function limbs(root, M, S) {
  const body = joint(root, 0, S.hip, 0), hips = joint(body, 0, 0, 0), torso = joint(hips, 0, 0, 0), head = joint(torso, 0, S.neck, 0);
  let hold; const arm = (sx) => {
    const sh = joint(torso, sx * S.shoulder, S.shoulderY, 0), el = joint(sh, 0, -S.upper, 0);
    mesh(new THREE.SphereGeometry(0.075, 16, 12), M.arm, sh); mesh(tube(0.066, 0.05, S.upper), M.arm, sh);
    mesh(new THREE.SphereGeometry(0.052, 14, 10), M.arm, el); mesh(tube(0.052, 0.036, S.fore), M.fore, el);
    mesh(new THREE.SphereGeometry(0.05, 14, 10).scale(0.8, 1.25, 0.9), M.hand, el, 0, -S.fore - 0.045, 0);
    if (sx < 0) hold = joint(el, 0, -S.fore - 0.06, 0);
    return [sh, el];
  };
  const leg = (sx) => {
    const th = joint(hips, sx * 0.105, -0.02, 0), kn = joint(th, 0, -S.thigh, 0);
    mesh(tube(0.098, 0.066, S.thigh), M.leg, th); mesh(new THREE.SphereGeometry(0.068, 14, 10), M.leg, kn);
    mesh(tube(0.066, 0.042, S.shin), M.shin, kn); const an = joint(kn, 0, -S.shin, 0); mesh(new THREE.BoxGeometry(0.09, 0.07, 0.25), M.shin, an, 0, -0.01, 0.05);
    return [th, kn, an];
  };
  const [aL, eL] = arm(1), [aR, eR] = arm(-1), [lL, kL, fL] = leg(1), [lR, kR, fR] = leg(-1);
  return { root, body, hips, torso, head, aL, eL, aR, eR, lL, kL, fL, lR, kR, fR, hold, hipY: S.hip, size: S };
}

// Sáu điểm dọc hai chân trong khung hông (đùi, gối, cổ chân), để áo và giáp né ra
const LEG = Array.from({ length: 6 }, () => new THREE.Vector3()), qk = new THREE.Quaternion();
function legLine(J) {
  [[J.lL, J.kL], [J.lR, J.kR]].forEach(([th, kn], i) => { const a = J.size.thigh, m = LEG[i * 3], k = LEG[i * 3 + 1], f = LEG[i * 3 + 2]; k.set(0, -a, 0).applyQuaternion(th.quaternion).add(th.position); m.copy(th.position).lerp(k, 0.6); f.set(0, -J.size.shin, 0).applyQuaternion(qk.copy(th.quaternion).multiply(kn.quaternion)).add(k); });
  return LEG;
}

// Phiến giáp hông bật lên theo đùi để chân không chọc thủng
const hipPlates = (J, plates) => () => { const L = legLine(J); for (const g of plates) { const a = g.rotation.y, sx = Math.sin(a), cz = Math.cos(a); let q = 0.24; for (const i of [1, 4]) { const k = L[i], side = Math.abs(k.x * cz - k.z * sx); q = Math.max(q, 1.25 * (k.x * sx + k.z * cz) * Math.max(0, 1 - side / 0.32) + 0.2); } g.rotation.x = -Math.min(1.35, q); } };

// Lưỡi vũ khí hướng ra xa tay (-y): thân đặc, sống bọc kim loại, mép lưỡi phát sáng. pts: mép lưỡi rồi quay về theo sống
function forge(hold, pts, back, body, spine, light, depth) {
  const cut = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, -y, 0))), rear = new THREE.CatmullRomCurve3(back.map(([x, y]) => new THREE.Vector3(x, -y, 0)));
  const s = new THREE.Shape([...cut.getPoints(24), ...rear.getPoints(16)].map((p) => V2(p.x, p.y)));
  mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.012, bevelSegments: 1, curveSegments: 6 }).translate(0, 0, -depth / 2), body, hold);
  mesh(new THREE.TubeGeometry(cut, 36, 0.0085, 6), lightMat(light), hold); mesh(new THREE.TubeGeometry(rear, 28, 0.017, 7), spine, hold);
}

// Mép lưỡi phát sáng, tắt khi nhân vật thành bóng mực
const lightMat = (c) => new THREE.ShaderMaterial({ uniforms: shared({ uC: { value: new THREE.Vector3(...c) } }), vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform vec3 uC; uniform float uInk; void main(){ gl_FragColor=vec4(mix(uC,vec3(.010,.011,.016),uInk),1.); }' });

export function thuyTinh() {
  const root = new THREE.Group();
  const black = mat('black'), gold = mat('gold'), red = mat('red'), jade = mat('jade');
  const J = limbs(root, { arm: black, fore: gold, hand: black, leg: black, shin: gold }, { hip: 1.0, neck: 0.63, shoulder: 0.235, shoulderY: 0.53, upper: 0.31, fore: 0.27, thigh: 0.47, shin: 0.46 });
  const { torso, head, hips } = J;
  mesh(lathe([[0.001, 0.0], [0.145, 0.0], [0.135, 0.12], [0.175, 0.3], [0.225, 0.47], [0.2, 0.55], [0.08, 0.61], [0.062, 0.7], [0.001, 0.7]]).scale(1, 1, 0.68), black, torso);
  // giáp ngực, đai son, vạt giáp
  mesh(lathe([[0.183, 0.3], [0.232, 0.47], [0.207, 0.552]], 28).scale(1.01, 1, 0.72), gold, torso);
  mesh(lathe([[0.16, -0.03], [0.17, 0.02], [0.15, 0.1]]).scale(1, 1, 0.76), red, torso);
  mesh(new THREE.TorusGeometry(0.158, 0.013, 8, 36).rotateX(Math.PI / 2).scale(1, 1, 0.76), gold, torso, 0, 0.1, 0);
  const plates = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + Math.PI / 7;
    const g = joint(hips, Math.sin(a) * 0.15, 0, Math.cos(a) * 0.115); g.rotation.set(-0.24, a, 0, 'YXZ'); plates.push(g);
    mesh(new THREE.CylinderGeometry(0.085, 0.115, 0.42, 6, 1, false, -0.9, 1.8).scale(1, 1, 0.3).translate(0, -0.2, -0.01), i % 2 ? red : black, g);
    mesh(new THREE.BoxGeometry(0.19, 0.022, 0.02), gold, g, 0, -0.41, 0.012);
  }
  for (const s of [1, -1]) {
    const p = joint(torso, s * 0.265, 0.555, 0);
    mesh(new THREE.SphereGeometry(0.115, 20, 12, 0, 7, 0, 1.7).scale(1, 0.75, 1), black, p);
    mesh(new THREE.TorusGeometry(0.113, 0.011, 8, 28).rotateX(Math.PI / 2), gold, p, 0, -0.01, 0);
    const f = mesh(fin(fan(4, 0.05, 1.15, (t) => 0.26 - 0.09 * t)), gold, p, s * 0.03, 0.03, -0.02); f.rotation.set(0, s > 0 ? 0.45 : Math.PI - 0.45, 0.1);
    const w = mesh(fin(fan(4, 0.35, 1.35, (t) => 0.22 - 0.08 * t)), gold, s > 0 ? J.eL : J.eR, s * 0.04, -0.14, -0.02); w.rotation.set(0, Math.PI / 2 + s * 0.3, 0);
  }
  // đầu và mũ vây rồng
  mesh(new THREE.SphereGeometry(0.118, 24, 18).scale(0.86, 1.12, 0.96), black, head, 0, 0.16, 0);
  mesh(lathe([[0.104, -0.02], [0.114, 0.02], [0.108, 0.055]]).scale(0.94, 1, 1.03), gold, head, 0, 0.2, 0);
  const crest = mesh(fin(fan(7, 1.75, 0.0, (t) => 0.30 + 0.16 * Math.sin(t * 2.6) - 0.10 * t), 0.66), gold, head, -0.002, 0.21, 0.02); crest.rotation.set(0, Math.PI / 2, 0);
  for (const s of [1, -1]) for (let k = 0; k < 2; k++) {
    const e = mesh(fin(fan(5 - k, 1.2 - k * 0.75, 0.25 - k * 0.7, (t) => 0.31 - 0.09 * k - 0.10 * t), 0.68), gold, head, s * 0.085, 0.2 - k * 0.05, -0.01);
    e.rotation.set(0, s > 0 ? 0.6 : Math.PI - 0.6, 0);
    if (!k) mesh(new THREE.ConeGeometry(0.017, 0.34, 8).translate(0, 0.17, 0), gold, head, s * 0.06, 0.25, 0.06).rotation.set(-0.75, 0, -s * 0.35);
  }
  const eyes = [1, -1].map((s) => mesh(new THREE.SphereGeometry(0.016, 10, 8).scale(1.7, 0.6, 0.6), jade, head, s * 0.042, 0.165, 0.105));

  // Siêu đao: cán sơn đen quấn son, lưỡi cong bằng ngọc nước
  mesh(new THREE.CylinderGeometry(0.021, 0.021, 1.15, 10), black, J.hold, 0, 0.12, 0); for (const y of [0.62, 0.3, -0.12, -0.3]) mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.05, 10), y > 0.5 ? gold : red, J.hold, 0, y, 0);
  mesh(fin(fan(5, 0.5, 2.64, (t) => 0.17 + 0.05 * Math.sin(t * 3.14))), gold, J.hold, 0, -0.52, 0).rotation.z = Math.PI;
  forge(J.hold, [[0.05, 0.46], [0.2, 0.62], [0.27, 0.95], [0.2, 1.3], [-0.04, 1.62]], [[-0.04, 1.62], [0.02, 1.25], [-0.02, 0.9], [-0.09, 0.78], [-0.04, 0.46]], mat('jade'), gold, [0.9, 2.6, 2.2], 0.014);

  // Áo choàng bằng nước
  const cg = new THREE.PlaneGeometry(1, 1, 22, 30).translate(0, -0.5, 0);
  const cloakU = shared({ uSpeed: { value: 0 }, uLift: { value: 0 }, uSway: { value: 0 } });
  const cloak = mesh(cg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: cloakU,
    vertexShader: NOISE + /* glsl */`
      uniform float uTime; varying vec2 vT; varying vec3 vW,vN; ${VAI}
      vec3 f(vec2 u){ float v=max(1.-u.y,0.), x=(u.x-.5); float wd=mix(.50,1.28,pow(v,.8)); float t=uTime;
        float bil=uBay.x*.10+uBay.y*.12; float wav=(sin(v*7.-t*3.4-uGio*.5+x*3.)*.055+sin(v*13.-t*5.+x*9.)*.022)*v*(1.+uBay.x*.14);
        float fold=sin(x*21.+sin(v*3.+t)*.8)*.040*smoothstep(.05,.5,v);
        return vai(v)+vec3(x*wd+uBay.z*v*v,-v*(1.42-uBay.x*.035-uBay.y*.35),-.10-(1.-pow(abs(x)*2.,2.))*.07-v*v*(.20+bil*1.1)-v*bil*.5+wav+fold); }
      void main(){ vT=uv; vec3 p=f(uv),a=f(uv+vec2(.012,0.))-p,b=p-f(uv-vec2(0.,.012)); vN=normalize(mat3(modelMatrix)*cross(a,b)); vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: NOISE + /* glsl */`
      uniform float uTime,uDark,uInk; uniform vec3 uL; varying vec2 vT; varying vec3 vW,vN;
      void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vW); if(dot(N,V)<0.)N=-N; float v=1.-vT.y;
        float flow=fbm(vec2(vT.x*7.+fbm3(vec2(vT.x*4.,v*3.-uTime*.7))*1.6,v*2.6-uTime*.95));
        float ln=abs(fract(flow*7.)-.5); float gold=smoothstep(.10,.0,.5-ln)*smoothstep(.1,.55,v);
        float edge=.90+.10*vn(vec2(vT.x*13.,uTime*1.4))-.14*vn(vec2(vT.x*31.,uTime*2.1)); float a=smoothstep(edge,edge-.05,v);
        float foam=smoothstep(edge-.13,edge-.01,v)*step(.42,vn(vec2(vT.x*46.,v*40.-uTime*5.)));
        float fr=pow(clamp(1.-dot(N,V),0.,1.),2.5), sp=pow(max(dot(reflect(-V,N),uL),0.),34.);
        float lit=.35+.9*max(dot(N,uL),0.); vec3 c=mix(vec3(.001,.022,.028),vec3(.02,.30,.28),smoothstep(.25,.8,flow)*lit+fr*.55);
        c+=vec3(1.05,.62,.2)*gold*.60+vec3(1.4,1.05,.6)*foam*.8+vec3(1.5,1.7,1.4)*sp;
        c=mix(c,vec3(1.1,.66,.22),smoothstep(.022,.008,min(min(vT.x,1.-vT.x),v*1.2)));
        c=mix(c*(1.-.3*uDark),vec3(.03),uInk); gl_FragColor=vec4(c,a*(.80+.2*fr)); }` }), torso, 0, 0.6, 0);
  cloak.renderOrder = 3; cloak.frustumCulled = false; khoacVai(cloak);
  return { ...J, drape: hipPlates(J, plates), cloakU, eyes, jade, grip: [-0.4, 0.62], name: 'thuy' }; // grip: đoạn cán tay trái nắm được, dương là về phía chuôi
}

export function hoaSu() {
  const root = new THREE.Group();
  const [robe, ink, seal] = ['robe', 'ink', 'seal'].map((k) => mat(k, undefined, true));
  const J = limbs(root, { arm: robe, fore: robe, hand: robe, leg: ink, shin: ink }, { hip: 0.92, neck: 0.6, shoulder: 0.2, shoulderY: 0.5, upper: 0.29, fore: 0.25, thigh: 0.44, shin: 0.42 });
  const { torso, head, hips } = J;
  mesh(lathe([[0.001, 0], [0.15, 0], [0.14, 0.12], [0.185, 0.34], [0.2, 0.47], [0.15, 0.55], [0.07, 0.6], [0.05, 0.68]]).scale(1, 1, 0.7), robe, torso);
  const skirt = lathe([[0.15, 0.04], [0.19, -0.12], [0.26, -0.42], [0.35, -0.72], [0.40, -0.82]], 40);
  const pos = skirt.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), a = Math.atan2(z, x), k = 1 + 0.09 * Math.sin(a * 9) * Math.min(1, -y * 1.4); pos.setXYZ(i, x * k, y + 0.03 * Math.sin(a * 5), z * k * 0.86); }
  skirt.computeVertexNormals(); mesh(skirt, robe, hips).frustumCulled = false;
  // Vạt áo dài phủ ra ngoài chân nên bước rộng chân không chọc thủng áo; chạy nhanh thì bay về sau
  const flat = pos.array.slice(), F = { breeze: 0 }, drape = () => {
    const L = legLine(J), T = shared().uTime.value;
    for (let i = 0; i < pos.count; i++) {
      const x = flat[i * 3], y = flat[i * 3 + 1], z = flat[i * 3 + 2], r0 = Math.hypot(x, z), ux = x / r0, uz = z / r0, low = Math.max(0, -y) / 0.82; let r = r0;
      for (const k of L) { const near = Math.max(0, 1 - Math.abs(k.y - y) / 0.3), side = Math.max(0, 1 - Math.abs(k.x * uz - k.z * ux) / 0.3); if (near && side) r = Math.max(r, r0 + (k.x * ux + k.z * uz + 0.11 - r0) * Math.min(1, near * 1.6) * Math.min(1, side * 1.6)); }
      const b = F.breeze * low * low; pos.setXYZ(i, ux * r + Math.sin(T * 11 + y * 7) * 0.03 * b, y + 0.1 * b * (uz < 0 ? 1 : 0.2), uz * r - b * (0.16 + 0.05 * Math.sin(T * 13 + ux * 4 + y * 6)));
    }
    pos.needsUpdate = true; skirt.computeVertexNormals();
  };
  mesh(lathe([[0.158, -0.02], [0.163, 0.05], [0.15, 0.1]]).scale(1, 1, 0.76), ink, torso);
  mesh(new THREE.BoxGeometry(0.07, 0.42, 0.012), seal, hips, 0.05, -0.2, 0.2).rotation.x = -0.2;
  for (const e of [J.eL, J.eR]) mesh(lathe([[0.05, 0.05], [0.075, -0.1], [0.15, -0.36], [0.13, -0.40]], 20).scale(0.62, 1, 1), robe, e);
  mesh(new THREE.SphereGeometry(0.108, 20, 16).scale(0.88, 1.1, 0.95), robe, head, 0, 0.13, 0);
  mesh(lathe([[0.30, 0.10], [0.15, 0.235], [0.012, 0.36], [0.001, 0.365]], 36), robe, head);
  mesh(lathe([[0.302, 0.098], [0.29, 0.092], [0.02, 0.33]], 36), ink, head);
  // Cây bút lớn hơn người, cầm như đao
  const brush = joint(J.hold, 0, -0.42, 0); brush.scale.setScalar(1.06);
  mesh(new THREE.CylinderGeometry(0.026, 0.03, 1.9, 12), seal, brush, 0, 0.1, 0);
  mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.12, 12), ink, brush, 0, -0.86, 0);
  mesh(lathe([[0.001, -0.62], [0.035, -0.46], [0.105, -0.24], [0.1, -0.08], [0.045, 0]], 18), ink, brush, 0, -0.9, 0);
  const hull = [];
  root.traverse((o) => { if (o.isMesh) hull.push(o); });
  const om = outlineMat(0.013); hull.forEach((o) => o.add(new THREE.Mesh(o.geometry, om)));
  const ghost = (v) => { for (const x of [robe, ink, seal]) x.uniforms.uGhost.value = v; om.visible = v < 0.01; }; // tàng hình: chính chủ vẫn thấy mình lấm tấm
  return Object.assign(F, J, { drape, brush, ghost, grip: [-1.1, 0.6], name: 'hoa' });
}

// Hố đen thu nhỏ, bán kính 0,155: quả cầu tối, đĩa bồi tụ, vành photon luôn quay về người nhìn
export function holeMesh(disk = true) {
  const g = new THREE.Group();
  mesh(new THREE.SphereGeometry(0.155, 32, 24), new THREE.MeshBasicMaterial({ color: 0x000000 }), g);
  if (disk) { const halo = mesh(new THREE.RingGeometry(0.17, 0.42, 72, 4).rotateX(-Math.PI / 2), haloMat(), g); halo.rotation.set(0.38, 0, 0.16); halo.renderOrder = 4; }
  mesh(new THREE.PlaneGeometry(0.62, 0.62), lensMat(), g).renderOrder = 4;
  return g;
}

// Hoa văn mặt trời trống đồng: n tia nhọn quanh một vòng rỗng, mỏng như lá kim loại
const rays = (n, r0, r1, wide, short = 0.62) => mergeGeometries(Array.from({ length: n }, (_, i) => { const l = (r1 - r0) * (i % 2 ? short : 1); return new THREE.ConeGeometry(wide, l, 4).scale(1, 1, 0.35).translate(0, r0 + l / 2, 0).rotateZ((i / n) * Math.PI * 2); }));
// Vầng trăng khuyết đặc: hai cung tròn lệch tâm, a là nửa góc mở của phần ruột
export function crescent(R, a, thick, depth, bevelEnabled = true) {
  const s = new THREE.Shape(), n = 26, P = (r, t, dy = 0) => V2(Math.sin(t) * r, -Math.cos(t) * r + dy), far = Math.PI - a, pts = []; for (let i = 0; i <= n; i++) pts.push(P(R, -far + (2 * far * i) / n));
  const tip = pts[n], d = R - thick, dy = (tip.x * tip.x + tip.y * tip.y - d * d) / (2 * (tip.y + d)), r = dy + d, t1 = Math.atan2(tip.x, dy - tip.y); for (let i = 1; i < n; i++) pts.push(P(r, t1 - (2 * t1 * i) / n, dy)); // cung trong đi qua hai mũi trăng và cách đáy trăng đúng bề dày
  s.setFromPoints(pts); return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled, bevelSize: 0.012, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 4 }).translate(0, 0, -depth / 2);
}

// Áo choàng: một mảnh trời đêm cháy mép, giữa lưng là nhật thực
export function choangDem(torso, doi = (s) => s) {
  const cloakU = shared({ uSpeed: { value: 0 }, uLift: { value: 0 }, uSway: { value: 0 }, uRach: { value: 0 } });
  const cloak = mesh(new THREE.PlaneGeometry(1, 1, 24, 30).translate(0, -0.5, 0), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: cloakU,
    vertexShader: NOISE + /* glsl */`
      uniform float uTime; varying vec2 vT; varying vec3 vW; ${VAI}
      void main(){ vT=uv; float v=1.-uv.y,x=uv.x-.5; float w=mix(.60,1.62,pow(v,.75));
        vec3 p=vai(v)+vec3(x*w+uBay.z*v*v,-v*(1.52-uBay.x*.03-uBay.y*.4),-.15-(1.-pow(abs(x)*2.,2.))*.08-v*v*(.20+uBay.x*.12)+(sin(v*6.-uTime*2.4-uGio*.4+x*4.)*.05+sin(x*15.+uTime)*.035)*v);
        vec4 q=modelMatrix*vec4(p,1.); vW=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }`,
    fragmentShader: doi(NOISE + STARS + /* glsl */`
      uniform float uTime,uInk,uRach; varying vec2 vT; varying vec3 vW;
      void main(){ float v=max(1.-vT.y,0.),x=(vT.x-.5)*mix(.60,1.62,pow(v,.75)),n=fbm3(vec2(vT.x*9.,v*7.-uTime*.5)),up=smoothstep(.0,.45,v);
        float tail=.80-uRach*(.06+.62*pow(vn(vec2(vT.x*8.+3.,2.)),1.6)+.15*vn(vec2(vT.x*41.,5.)))+.20*vn(vec2(vT.x*9.,2.))-.24*vn(vec2(vT.x*23.,7.)); float e=min(tail-v,(min(vT.x,1.-vT.x)*1.3+.03)*mix(4.,1.,up))-.10*(n-.42); if(e<0.) discard; // vạt rách, mép cháy dần vào trong
        vec3 c=deep(vW)*1.25; vec2 q=vec2(x,(v-.36)*1.5); float r=length(q),a=atan(q.y,q.x);
        c*=smoothstep(.150,.156,r); c+=vec3(2.8,1.25,.42)*exp(-abs(r-.166)*75.)+vec3(1.3,.42,.12)*exp(-abs(r-.17)*13.)*(.35+.9*pow(abs(cos(a*7.+.2*sin(uTime))),5.))*step(.15,r); // nhật thực, tán lửa toả mười bốn tia
        c+=vec3(3.,1.15,.28)*smoothstep(.055,.0,e)+vec3(.55,.12,.30)*smoothstep(.20,.0,e); gl_FragColor=vec4(mix(c,vec3(.03),uInk),1.); }`) }), torso, 0, 0.64, 0);
  cloak.frustumCulled = false; khoacVai(cloak); return [cloak, cloakU];
}

// Phần trời của Hố Đen: đầu là hố đen, vành tia sau gáy, vành thiên thạch quanh hông, áo choàng trời đêm
export function eclipse({ head, hips, torso }, { dusk = mat('dusk'), gold = mat('gold'), ember = lightMat([2.4, 0.62, 0.1]) } = {}) {
  // Đầu: hố đen, sau lưng nó là mặt trời trống đồng đã bị nuốt, chỉ còn vành và các tia
  const hole = holeMesh(); hole.position.y = 0.24; hole.scale.setScalar(1.16); head.add(hole);
  const crown = joint(head, 0, 0.27, -0.13); crown.rotation.x = -0.16; const sun = joint(crown, 0, 0, 0);
  mesh(rays(14, 0.29, 0.56, 0.036), gold, sun); mesh(new THREE.TorusGeometry(0.285, 0.013, 6, 56), gold, sun); mesh(new THREE.TorusGeometry(0.262, 0.0065, 5, 56), ember, sun);
  // Vành thiên thạch quanh hông, nghiêng như vành sao Thổ
  const belt = joint(hips, 0, -0.02, 0); belt.rotation.set(0.2, 0, -0.16); const rocks = joint(belt, 0, 0, 0);
  mesh(mergeGeometries(Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * Math.PI * 2 + 0.2 * Math.sin(i * 7), r = 0.52 + 0.1 * Math.sin(i * 12.9), k = 0.016 + 0.02 * Math.abs(Math.sin(i * 5.3)); return new THREE.IcosahedronGeometry(k, 0).scale(1.5, 0.75, 1).rotateY(i * 2.1).rotateX(i).translate(Math.cos(a) * r, 0.02 * Math.sin(i * 3.7), Math.sin(a) * r); })), dusk, rocks).frustumCulled = false;
  const ring = mesh(new THREE.RingGeometry(0.4, 0.68, 64, 1).rotateX(-Math.PI / 2), beltMat(), belt); ring.renderOrder = 4;
  const [cloak, cloakU] = choangDem(torso);
  return { cloakU, crown, cloak, hole, tick() { const t = shared().uTime.value; sun.rotation.z = t * 0.22; rocks.rotation.y = -t * 0.9; } };
}

// Vua nhật thực: nuốt mất mặt trời trống đồng nên mười bốn tia của nó thành vương miện, thân là khoảng trời sao nhìn xuyên qua được, giáp đen viền lửa
export function hoDen() {
  const root = new THREE.Group();
  const night = mat('night'), dusk = mat('dusk'), gold = mat('gold'), ember = lightMat([2.4, 0.62, 0.1]), coal = lightMat([1.2, 0.3, 0.05]);
  const J = limbs(root, { arm: night, fore: night, hand: dusk, leg: night, shin: dusk }, { hip: 0.98, neck: 0.7, shoulder: 0.29, shoulderY: 0.55, upper: 0.32, fore: 0.3, thigh: 0.46, shin: 0.45 });
  const { torso, head, hips } = J;
  mesh(lathe([[0.001, 0], [0.15, 0], [0.135, 0.1], [0.185, 0.3], [0.262, 0.48], [0.235, 0.58], [0.1, 0.65], [0.07, 0.72], [0.001, 0.72]]).scale(1, 1, 0.7), night, torso);
  // Giáp ngực hai mảnh, hở giữa thấy sao; lõi là một nhật thực nhỏ
  for (const s of [1, -1]) {
    mesh(new THREE.CylinderGeometry(0.262, 0.185, 0.27, 14, 3, false, s > 0 ? 0.2 : -1.75, 1.55).scale(1.05, 1, 0.8), dusk, torso, 0, 0.42, 0.012);
    const p = joint(torso, s * 0.33, 0.6, 0); p.rotation.set(0, s > 0 ? -0.12 : Math.PI + 0.12, 0);
    mesh(crescent(0.235, 0.72, 0.105, 0.075), dusk, p, 0.03, 0.09, 0).rotation.z = 0.62; mesh(crescent(0.255, 0.7, 0.03, 0.012, false), ember, p, 0.03, 0.09, 0).rotation.z = 0.62; // trăng khuyết ôm vai, mép ngoài cháy
    mesh(new THREE.SphereGeometry(0.118, 18, 12).scale(1, 0.92, 1), dusk, p);
    const e = s > 0 ? J.eL : J.eR; mesh(lathe([[0.05, -0.27], [0.078, -0.2], [0.07, -0.08], [0.095, 0.03], [0.06, 0.05]], 8), dusk, e); mesh(new THREE.TorusGeometry(0.081, 0.011, 6, 24).rotateX(Math.PI / 2), ember, e, 0, -0.2, 0);
    mesh(new THREE.ConeGeometry(0.034, 0.24, 5).scale(1, 1, 0.5).translate(0, 0.12, 0), dusk, e, s * 0.05, -0.03, -0.05).rotation.set(-0.5, 0, -s * 0.5); // gai khuỷu
    for (let k = 0; k < 4; k++) mesh(new THREE.ConeGeometry(0.0135, 0.115, 5).rotateX(Math.PI).translate(0, -0.05, 0), dusk, e, s * (k === 3 ? -0.03 : 0.022), -0.365, k === 3 ? 0.03 : -0.03 + k * 0.028).rotation.set(k === 3 ? 0.5 : -0.12 + k * 0.1, 0, s * 0.12);
    const n = s > 0 ? J.kL : J.kR; mesh(new THREE.OctahedronGeometry(0.1).scale(0.72, 1.35, 0.62), dusk, n, 0, 0.02, 0.045); mesh(new THREE.OctahedronGeometry(0.03).scale(0.8, 1.7, 0.6), ember, n, 0, 0.03, 0.105);
    mesh(new THREE.ConeGeometry(0.062, 0.3, 4).rotateY(Math.PI / 4).scale(1, 1, 0.75).rotateX(Math.PI / 2).translate(0, 0.0, 0.13), dusk, s > 0 ? J.fL : J.fR);
  }
  const core = joint(torso, 0, 0.42, 0.19); mesh(new THREE.TorusGeometry(0.062, 0.012, 8, 30), gold, core); const eye = holeMesh(false); eye.scale.setScalar(0.3); core.add(eye);
  // Đai và các phiến giáp hông nhọn như tia mặt trời chúc xuống
  mesh(lathe([[0.158, -0.03], [0.172, 0.015], [0.155, 0.075]]).scale(1, 1, 0.76), dusk, torso); mesh(new THREE.TorusGeometry(0.165, 0.013, 8, 36).rotateX(Math.PI / 2).scale(1, 1, 0.76), ember, torso, 0, 0.012, 0);
  const plates = Array.from({ length: 6 }, (_, i) => {
    const a = ((i + 0.5) / 6) * Math.PI * 2, g = joint(hips, Math.sin(a) * 0.15, 0, Math.cos(a) * 0.115), l = i === 0 || i === 5 ? 0.62 : 0.5; g.rotation.set(-0.24, a, 0, 'YXZ');
    mesh(new THREE.ConeGeometry(0.1, l, 4).rotateY(Math.PI / 4).scale(1, 1, 0.22).rotateX(Math.PI).translate(0, -l / 2, 0), dusk, g); mesh(new THREE.ConeGeometry(0.016, l * 0.8, 4).scale(1, 1, 0.7).rotateX(Math.PI).translate(0, -l * 0.42, 0.02), coal, g); return g;
  });
  const sky = eclipse(J, { dusk, gold, ember });
  mesh(lathe([[0.12, -0.06], [0.165, 0.03], [0.225, 0.13]], 9).scale(1, 1, 0.85), dusk, head, 0, 0.0, -0.015).rotation.x = -0.14; // cổ áo loe
  // Đại kiếm Nhật Thực: lưỡi đen chẻ đôi, giữa là khe lửa, chắn tay là vầng trăng khuyết
  mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.52, 10), dusk, J.hold, 0, 0.1, 0); mesh(new THREE.OctahedronGeometry(0.052).scale(1, 1.4, 1), ember, J.hold, 0, 0.4, 0);
  mesh(crescent(0.2, 0.95, 0.075, 0.045), dusk, J.hold, 0, -0.1, 0); mesh(crescent(0.22, 0.95, 0.024, 0.01, false), ember, J.hold, 0, -0.1, 0);
  forge(J.hold, [[0.055, 0.24], [0.155, 0.36], [0.135, 0.8], [0.175, 1.25], [0.12, 1.6], [0.0, 1.86]], [[0.0, 1.86], [-0.075, 1.5], [-0.125, 1.2], [-0.085, 0.8], [-0.12, 0.36], [-0.055, 0.24]], dusk, gold, [3.4, 1.3, 0.35], 0.045);
  mesh(new THREE.OctahedronGeometry(1).scale(0.021, 0.62, 0.042), ember, J.hold, 0.015, -0.95, 0);
  const sway = hipPlates(J, plates), drape = () => { sway(); sky.tick(); };
  return { ...J, drape, cloakU: sky.cloakU, jade: night, grip: [0.13, 0.3], name: 'ho' };
}
const beltMat = () => new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: shared(),
  vertexShader: `varying vec2 vP; void main(){ vP=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: NOISE + `uniform float uTime,uInk; varying vec2 vP; void main(){ float r=length(vP),a=atan(vP.y,vP.x)+uTime*1.1; float s=vn(vec2(r*70.,1.))*(.4+.9*vn(vec2(cos(a),sin(a))*4.+4.)); gl_FragColor=vec4(mix(vec3(1.3,.5,.14),vec3(.42,.16,.75),smoothstep(.45,.66,r))*s*smoothstep(.40,.45,r)*smoothstep(.68,.58,r)*(1.-uInk),1.); }` });
const haloMat = () => new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: shared(),
  vertexShader: `varying vec2 vP; void main(){ vP=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: NOISE + `uniform float uTime,uInk; varying vec2 vP; void main(){ float r=length(vP),a=atan(vP.y,vP.x)+uTime*2.2+.5/r; float s=.45+.8*vn(vec2(r*46.,1.))*vn(vec2(cos(a),sin(a))*3.+4.); vec3 c=mix(vec3(1.,.22,.03),vec3(1.,.82,.55),smoothstep(.36,.18,r)); gl_FragColor=vec4(c*s*1.9*smoothstep(.42,.30,r)*smoothstep(.165,.185,r)*(1.-uInk),1.); }` });
const lensMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: shared(),
  vertexShader: `varying vec2 vP; void main(){ vP=position.xy; vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.); gl_Position=projectionMatrix*(c+vec4(position.xy*length(modelMatrix[0].xyz),0.,0.)); }`,
  fragmentShader: `uniform float uInk; varying vec2 vP; void main(){ float r=length(vP); gl_FragColor=vec4((1.-uInk)*vec3(1.5,.92,.5)*(exp(-abs(r-.166)*120.)*1.6+exp(-abs(r-.17)*18.)*.22)*smoothstep(.150,.162,r)*smoothstep(.31,.24,r),1.); }` });

// Gộp các mảnh cùng khớp cùng chất liệu thành một, để mỗi khung hình đỡ hàng chục lượt vẽ
function fuse(J) {
  const at = new Map(); J.root.traverse((o) => { if (o.isMesh && !o.children.length) { const k = o.parent.uuid + o.material.uuid; at.set(k, [...(at.get(k) ?? []), o]); } });
  for (const list of at.values()) if (list.length > 1) { const [{ parent, material }] = list; mesh(mergeGeometries(list.map((o) => { o.updateMatrix(); parent.remove(o); return (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry).applyMatrix4(o.matrix); })), material, parent); }
  return J;
}

// Áo choàng. tone 0: vải son cháy sém, lửa liếm từ gấu lên; 1: vải xanh thêu núi chồng lên núi, nét vàng; 2: cả tấm là lửa
export function cape(torso, y, top, low, len, tone) {
  const cloakU = shared({ uSpeed: { value: 0 }, uLift: { value: 0 }, uSway: { value: 0 }, uRach: { value: 0 }, uGust: { value: new THREE.Vector2() }, uTone: { value: tone }, uW: { value: new THREE.Vector3(top, low, len) } });
  khoacVai(mesh(new THREE.PlaneGeometry(1, 1, 24, 30).translate(0, -0.5, 0), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: cloakU,
    vertexShader: NOISE + /* glsl */`
      uniform float uTime; uniform vec2 uGust; uniform vec3 uW; varying vec2 vT; varying vec3 vW; ${VAI}
      void main(){ vT=uv; float v=max(1.-uv.y,0.),x=uv.x-.5; vec3 p=vai(v)+vec3(x*mix(uW.x,uW.y,pow(v,.8))+uBay.z*v*v,-v*(uW.z-uBay.x*.03-uBay.y*.4),-.14-(1.-pow(abs(x)*2.,2.))*.08-v*v*(.17+uBay.x*.13)+(sin(v*6.-uTime*2.6-uGio*.5+x*4.)*.05+sin(x*17.+uTime)*.032)*v); p.x+=uGust.x*v*v*.60; p.z-=uGust.y*v*(.45+.22*sin(v*5.-uTime*13.+x*6.)); p.y+=uGust.y*v*v*.42; // thân vặn mạnh thì vải quất theo
        vec4 q=modelMatrix*vec4(p,1.); vW=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }`,
    fragmentShader: NOISE + HAT + /* glsl */`
      uniform float uTime,uInk,uDark,uTone,uRach; uniform vec3 uL; varying vec2 vT; varying vec3 vW;
      void main(){ vec3 N=normalize(cross(dFdx(vW),dFdy(vW))),V=normalize(cameraPosition-vW); if(dot(N,V)<0.) N=-N; float v=1.-vT.y,x=vT.x-.5,lit=.30+.95*max(dot(N,uL),0.),fr=pow(1.-max(dot(N,V),0.),3.),side=min(vT.x,1.-vT.x); vec3 c;
        float tail=.93-uRach*(.08+.60*pow(vn(vec2(vT.x*8.+3.,2.)),1.6)+.15*vn(vec2(vT.x*41.,5.)))+.07*vn(vec2(vT.x*11.,2.))-(uTone<.5?.26:.10)*vn(vec2(vT.x*27.,7.)),e=min(tail-v,side*1.4+.01-.02*vn(vec2(v*22.,3.))*v); if(e<0.) discard;
        if(uTone<.5){ float n=fbm3(vec2(x*9.,v*4.+uTime*.35)),f=v+.34*(n-.45)+.05*sin(x*40.); c=mix(vec3(.46,.026,.012),vec3(.13,.008,.008),fbm3(vec2(x*26.,v*3.)))*lit; for(int i=0;i<3;i++){ float h=.52+.14*float(i),d=abs(f-h-.10*pow(abs(sin(x*(17.-4.*float(i))+float(i)*2.)),.6)); c+=vec3(1.45,.80,.22)*smoothstep(.014,.004,d)*(.25+.7*lit); } // ngọn lửa thêu chỉ vàng
          c+=vec3(3.2,.95,.14)*smoothstep(.07,.0,e)*(.5+.6*n)+vec3(.8,.10,.02)*smoothstep(.26,.0,e)*.7; }
        else { c=mix(vec3(.60,.38,.12),vec3(.16,.20,.10),smoothstep(0.,.36,v))*.55*lit; float s=length(vec2(x*1.25,v-.20)); c=mix(c,vec3(1.35,.66,.18)*(.55+.6*lit),smoothstep(.095,.088,s)); // mặt trời lặn sau năm lớp núi, lớp gần thì sẫm
          for(int i=0;i<5;i++){ float k=float(i),h=.27+.125*k-.17*pow(vn(vec2(x*(7.5-k*.7)+k*5.3,k*3.1)),1.4)-.030*vn(vec2(x*34.+k*9.,k)),m=smoothstep(h-.004,h+.004,v); c=mix(c,mix(vec3(.17,.34,.22),vec3(.008,.050,.028),k*.25)*mix(1.35,.75,smoothstep(h,h+.16,v))*lit,m); c+=vec3(1.45,.90,.28)*smoothstep(.011,.004,abs(v-h))*(.30+.7*lit)*(1.-.12*k); }
          c+=vec3(1.2,.75,.22)*smoothstep(.022,.008,e)*lit; }
        if(uTone>4.5){ float n=fbm3(vec2(x*7.,v*3.-uTime*3.)),k=.98-v*.80-abs(x)*.75+1.7*(n-.5); if(k<.16) discard; float q=abs(fract(x*6.+.5*sin(v*5.-uTime*3.))-.5),g=smoothstep(.10,.0,q)*smoothstep(1.,.2,v); gl_FragColor=vec4((mix(mix(vec3(.01,.16,.05),vec3(.22,.85,.14),smoothstep(.18,.55,k)),vec3(2.1,1.55,.34),smoothstep(.62,1.2,k))+vec3(1.6,1.2,.3)*g*.7)*(1.-uInk)+.01,1.); return; } // tone 5: lửa ngọc, lõi vàng
        if(uTone>3.5){ float n=fbm3(vec2(x*5.,v*3.-uTime*.16)),m=fbm3(vec2(x*13.+4.*n,v*7.-uTime*.24)); vec3 q=voro(vec2(x*8.+.9*n,v*7.5-uTime*.06+.5*m)); float hot=smoothstep(.10,.01,q.y)*smoothstep(.10,.75,v*.7+.9*(n-.35)),gau=smoothstep(.16,.0,e+.14*(m-.5)); // tone 4: dung nham đã se vỏ, khe nứt còn chảy, gấu rực
          c=mix(vec3(.020,.015,.018),vec3(.095,.070,.070),m)*(.5+.9*lit)*(1.-.5*smoothstep(.2,.08,q.y)); float k=max(hot*(.25+.9*m),gau*(.35+.8*m)); c=mix(c,mix(mix(vec3(.40,.015,.004),vec3(1.5,.22,.02),smoothstep(.15,.6,k)),vec3(2.4,1.0,.18),smoothstep(.7,1.1,k)),smoothstep(.06,.34,k)); c+=vec3(.9,.12,.02)*fr*.5; c+=hat(vW,vec3(.1),.6,0.,N,V,.3); gl_FragColor=vec4(mix(c*(1.-.3*uDark),vec3(.03),uInk),1.); return; }
        if(uTone>2.5){ vec2 q=vec2(x*5.,v*3.2); float n=fbm3(q+vec2(0.,uTime*.22)+1.3*vn(q*1.4-uTime*.15)),k=1.02-v*.78-pow(abs(x)*2.,3.)*.55+1.5*(n-.52); if(k<.20) discard; // tone 3: mây giông cuộn, rìa bạc, trong lòng thỉnh thoảng loé sét
          float hi=smoothstep(.40,.72,n)*(.4+.6*max(N.y*.5+.5,0.)); c=mix(vec3(.010,.014,.045),vec3(.13,.17,.32),hi)*(.45+.75*lit)+vec3(.42,.55,.95)*smoothstep(.34,.20,k)*.55; float bl=step(.86,h21(vec2(floor(uTime*7.),3.)))*smoothstep(.45,.1,length(vec2(x-.5*(h21(vec2(floor(uTime*7.),9.))-.5),v-.3-.4*h21(vec2(floor(uTime*7.),5.))))); c+=vec3(.55,.85,1.9)*bl*(.35+n); c+=hat(vW,vec3(.16,.20,.34)*(.4+n),.7,0.,N,V,.3); gl_FragColor=vec4(mix(c*(1.-.35*uDark),vec3(.03),uInk),1.); return; }
        if(uTone>1.5){ float n=fbm3(vec2(x*7.,v*3.6-uTime*4.2)),k=.92-v*.85-abs(x)*.9+1.9*(n-.5); if(k<.16) discard; gl_FragColor=vec4(mix(mix(vec3(.55,.03,.01),vec3(1.7,.34,.03),smoothstep(.18,.62,k)),vec3(2.3,.95,.14),smoothstep(.8,1.3,k))*(1.-uInk)+.02,1.); return; } // tone 2: không phải vải mà là lửa
        c+=(uTone<.5?vec3(.7,.14,.05):vec3(.16,.30,.12))*fr*.6; c+=hat(vW,c*.8+.02,.7,0.,N,V,.3); gl_FragColor=vec4(mix(c*(1.-.35*uDark),vec3(.03),uInk),1.); }` }), torso, 0, y, 0)).frustumCulled = false;
  return cloakU;
}
// Chóp đá ghép thành cụm: [x, z, bán kính, cao, ngả]
const peaks = (list) => mergeGeometries(list.map(([x, z, r, h, lean = 0], i) => new THREE.ConeGeometry(r, h, 5, 2).translate(0, h / 2, 0).rotateY(i * 1.9).rotateZ(-lean).translate(x, 0, z)));

// Hồi văn vuông gấp khúc, đắp nổi trên giáp
const key = (w) => { const r = w / 7, g = []; let x = 0, y = 0; for (const [dx, dy, n] of [[1, 0, 6], [0, 1, 6], [-1, 0, 6], [0, -1, 4], [1, 0, 4], [0, 1, 2], [-1, 0, 2]]) { g.push(new THREE.BoxGeometry(r * (Math.abs(dx) * n + 1), r * (Math.abs(dy) * n + 1), 0.014).translate((x + (dx * n) / 2 - 3) * r, (y + (dy * n) / 2 - 3) * r, 0)); x += dx * n; y += dy * n; } return mergeGeometries(g); };

// Giáo sắt: cán đen dài hơn ba mét, mũi hình lá có sống nổi, khâu cam. Mũi ở y = -2,45
const LEAF_TIP = [[0, 0.05], [0.05, 0.02], [0.105, -0.12], [0.088, -0.3], [0, -0.66], [-0.088, -0.3], [-0.105, -0.12], [-0.05, 0.02]];
function pike(p, { wood, plate, lac, edge }) {
  mesh(new THREE.CylinderGeometry(0.022, 0.026, 2.75, 10), wood, p, 0, -0.32, 0); mesh(new THREE.ConeGeometry(0.03, 0.16, 6), plate, p, 0, 1.13, 0); for (const y of [0.95, 0.42, -0.5, -1.25, -1.62]) mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.05, 10), lac, p, 0, y, 0); mesh(new THREE.ConeGeometry(0.07, 0.2, 9, 1, true), lac, p, 0, -1.6, 0); mesh(new THREE.CylinderGeometry(0.045, 0.03, 0.16, 8), plate, p, 0, -1.72, 0);
  mesh(new THREE.ExtrudeGeometry(new THREE.Shape(LEAF_TIP.map(([x, y]) => V2(x, y))), { depth: 0.02, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.016, bevelSegments: 1 }).translate(0, -1.78, -0.01), plate, p); mesh(new THREE.OctahedronGeometry(0.03).scale(1, 9.5, 1.5), plate, p, 0, -2.06, 0); mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.052, -1.76], [0.111, -1.9], [0.094, -2.08], [0, -2.45], [-0.094, -2.08], [-0.111, -1.9], [-0.052, -1.76]].map(([x, y]) => new THREE.Vector3(x, y, 0))), 40, 0.006, 5), edge, p);
}
// Cây giáo ấy phóng to, mũi ở gốc toạ độ, chĩa xuống
export function lance(foe) { const root = new THREE.Group(), p = joint(root, 0, 2.45, 0); pike(p, { wood: mat('black'), plate: mat('plate'), lac: mat('lac'), edge: lightMat(foe ? [2.4, 0.4, 1.05] : [0.9, 1.6, 2.4]) }); fuse({ root }); return root; }

// Búi tóc bốc lửa của Thánh Gióng
function hairFire(head, lac = mat('lac'), ember = lightMat([2.9, 0.95, 0.15])) { const blaze = joint(head, 0, 0.42, -0.02); for (const [n, l, m] of [[6, 0.52, lac], [5, 0.34, ember]]) { const f = mesh(fin(fan(n, 1.45, 2.9, (t) => l * (0.7 + 0.4 * Math.sin(t * 2.7))), 0.5), m, blaze); f.rotation.y = -Math.PI / 2; } return blaze; }

// Thánh Gióng: tráng sĩ trẻ cởi trần tay và bụng, giáp chàm, vai vảy xanh nhạt, tóc búi cao, tay cầm ngọn giáo sắt dài. form(k): 0 là lúc đi bộ, 1 là lúc cháy: giáp đỏ rực, lưng khoác lửa, giáo đổi thành bó tre. bare: đang ôm cả bụi tre, hoặc giáo đã phóng đi, nên tay không cầm gì
export function thanhGiong() {
  const root = new THREE.Group(), plate = mat('plate'), scale = mat('scale'), lac = mat('lac'), skin = mat('skin'), hair = mat('black'), wood = mat('black'), cane = mat('cane'), frond = mat('frond'), ember = lightMat([2.9, 0.95, 0.15]), edge = lightMat([0.75, 1.35, 2.1]);
  const J = limbs(root, { arm: skin, fore: skin, hand: skin, leg: skin, shin: plate }, { hip: 1.03, neck: 0.7, shoulder: 0.3, shoulderY: 0.56, upper: 0.32, fore: 0.28, thigh: 0.48, shin: 0.48 }), { torso, head, hips } = J;
  // Thân trần: eo thon, bụng sáu múi; giáp ngực ngắn hai hoa hồi văn
  mesh(lathe([[0.001, 0], [0.168, 0], [0.15, 0.1], [0.178, 0.24], [0.262, 0.44], [0.24, 0.58], [0.1, 0.65], [0.078, 0.74], [0.001, 0.74]]).scale(1, 1, 0.72), skin, torso); for (const s of [1, -1]) for (let i = 0; i < 3; i++) mesh(new THREE.SphereGeometry(0.043, 12, 8).scale(1, 0.72, 0.55), skin, torso, s * 0.043, 0.115 + i * 0.066, 0.105 + i * 0.009);
  mesh(lathe([[0.222, 0.325], [0.236, 0.335], [0.285, 0.46], [0.264, 0.565], [0.165, 0.625]], 12).scale(1.02, 1, 0.77), plate, torso); mesh(new THREE.TorusGeometry(0.229, 0.012, 6, 30).rotateX(Math.PI / 2).scale(1.02, 1, 0.78), lac, torso, 0, 0.33, 0); mesh(lathe([[0.105, 0.6], [0.125, 0.64], [0.108, 0.7]], 10), plate, torso);
  for (const s of [1, -1]) {
    const f = mesh(key(0.135), lac, torso, s * 0.098, 0.465, 0.196); f.scale.x = s; f.rotation.set(-0.16, s * 0.42, 0);
    const p = joint(torso, s * 0.33, 0.6, 0), e = s > 0 ? J.eL : J.eR, sh = s > 0 ? J.aL : J.aR, th = s > 0 ? J.lL : J.lR, k = s > 0 ? J.kL : J.kR; p.rotation.z = -s * 0.26;
    for (let i = 0; i < 3; i++) mesh(new THREE.SphereGeometry(0.168 - i * 0.012, i ? 9 : 20, 9, 0, Math.PI * 2, 0, i ? 1.5 : 1.3).scale(1.12, 0.82, 1.02), i ? plate : scale, p, s * 0.03 * i, 0.045 - i * 0.075, 0); mesh(new THREE.TorusGeometry(0.146, 0.0105, 6, 30).rotateX(Math.PI / 2).scale(1.12, 1, 1), lac, p, s * 0.06, -0.1, 0); // vai vảy xanh úp trên phiến chàm
    mesh(new THREE.SphereGeometry(0.086, 14, 10).scale(1, 1.55, 1), skin, sh, 0, -0.13, 0.004); mesh(new THREE.SphereGeometry(0.062, 12, 8).scale(1, 1.6, 0.9), skin, sh, 0, -0.2, 0.022); mesh(new THREE.SphereGeometry(0.108, 14, 10).scale(1, 1.75, 1), skin, th, 0, -0.17, 0.006);
    mesh(lathe([[0.05, -0.28], [0.076, -0.265], [0.088, -0.1], [0.07, -0.07]], 7), plate, e); for (const y of [-0.262, -0.09]) mesh(new THREE.TorusGeometry(y < -0.2 ? 0.072 : 0.082, 0.0095, 6, 20).rotateX(Math.PI / 2), lac, e, 0, y, 0);
    mesh(lathe([[0.05, -0.46], [0.072, -0.4], [0.092, -0.12], [0.085, 0.03], [0.05, 0.06]], 7), plate, k); mesh(new THREE.OctahedronGeometry(0.095).scale(0.8, 1.35, 0.7), plate, k, 0, 0.03, 0.05); mesh(new THREE.OctahedronGeometry(0.032).scale(0.9, 1.5, 0.6), lac, k, 0, 0.035, 0.112); mesh(new THREE.TorusGeometry(0.084, 0.0095, 6, 20).rotateX(Math.PI / 2), lac, k, 0, -0.06, 0); mesh(new THREE.BoxGeometry(0.115, 0.085, 0.28), plate, s > 0 ? J.fL : J.fR, 0, -0.003, 0.05);
  }
  mesh(lathe([[0.18, -0.06], [0.195, 0.0], [0.172, 0.075]], 14).scale(1, 1, 0.78), plate, torso); mesh(new THREE.TorusGeometry(0.187, 0.015, 8, 36).rotateX(Math.PI / 2).scale(1, 1, 0.78), lac, torso, 0, 0.05, 0); mesh(new THREE.CylinderGeometry(0.066, 0.072, 0.03, 8).rotateX(Math.PI / 2), plate, torso, 0, 0.012, 0.152); mesh(new THREE.OctahedronGeometry(0.036).scale(1, 1.2, 0.6), lac, torso, 0, 0.012, 0.172);
  const plates = Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * Math.PI * 2, g = joint(hips, Math.sin(a) * 0.165, 0, Math.cos(a) * 0.125); g.rotation.set(-0.24, a, 0, 'YXZ'); for (let k = 0; k < 2; k++) mesh(new THREE.CylinderGeometry(0.092 + k * 0.014, 0.112 + k * 0.014, 0.17, 5, 1, false, -0.95, 1.9).scale(1, 1, 0.34), plate, g, 0, -0.085 - k * 0.14, k * 0.008); mesh(new THREE.BoxGeometry(0.2, 0.018, 0.018), lac, g, 0, -0.31, 0.04); if (i % 2 === 0) { const o = mesh(key(0.08), lac, g, 0, -0.225, 0.052); o.rotation.x = -0.05; } return g; });
  // Đầu: mặt trẻ, đai mũ sắt nạm ngọc cam, tóc búi cao dựng ngược buông dải ra sau
  mesh(new THREE.SphereGeometry(0.12, 22, 16).scale(0.88, 1.12, 0.95), skin, head, 0, 0.15, 0); mesh(new THREE.BoxGeometry(0.056, 0.03, 0.05), skin, head, 0, 0.052, 0.072); mesh(new THREE.BoxGeometry(0.026, 0.055, 0.04), skin, head, 0, 0.142, 0.113); for (const s of [1, -1]) { mesh(new THREE.SphereGeometry(0.016, 10, 8).scale(1.8, 0.62, 0.7), hair, head, s * 0.042, 0.168, 0.102); mesh(new THREE.BoxGeometry(0.056, 0.014, 0.026), hair, head, s * 0.045, 0.196, 0.104).rotation.z = s * 0.22; const g = mesh(new THREE.BoxGeometry(0.03, 0.15, 0.1), plate, head, s * 0.112, 0.125, 0.012); g.rotation.z = s * 0.08; }
  mesh(new THREE.SphereGeometry(0.127, 20, 12, 0, Math.PI * 2, 0, 1.7).scale(0.92, 1.1, 1), hair, head, 0, 0.17, -0.012); mesh(lathe([[0.118, -0.03], [0.137, -0.01], [0.142, 0.03], [0.124, 0.06]], 11).scale(0.93, 1, 1.02), plate, head, 0, 0.222, 0); mesh(new THREE.OctahedronGeometry(0.034).scale(0.9, 1.25, 0.6), lac, head, 0, 0.245, 0.142); mesh(new THREE.ConeGeometry(0.05, 0.12, 4).scale(1, 1, 0.45), plate, head, 0, 0.31, 0.118).rotation.x = -0.3;
  mesh(new THREE.CylinderGeometry(0.036, 0.05, 0.075, 9), lac, head, 0, 0.335, -0.02); mesh(new THREE.SphereGeometry(0.062, 14, 10).scale(1, 1.15, 1), hair, head, 0, 0.415, -0.02); for (const [l, a, r] of [[0.42, 1.65, 0.35], [0.5, 2.05, -0.2], [0.44, 2.4, 0.1]]) { const f = mesh(fin(fan(3, a, a + 0.5, (t) => l * (1 - 0.25 * t)), 0.62), hair, head, 0, 0.42, -0.03); f.rotation.set(0, -Math.PI / 2 + r, 0); }
  const blaze = hairFire(head, lac, ember);
  const spear = joint(J.hold, 0, 0, 0); pike(spear, { wood, plate, lac, edge });
  // Bó tre: bảy cây tre đằng ngà buộc chạc, ngọn xoè còn nguyên lá, đốm lửa ở gốc
  const bundle = joint(J.hold, 0, 0, 0); for (let i = 0; i < 7; i++) { const a = i * 1.05, r = i ? 0.058 : 0, s = i ? 0.17 : 0, at = (v) => [Math.cos(a) * (r + s * v * v), 0.62 - 3.35 * v, Math.sin(a) * (r + s * v * v)], c = new THREE.CatmullRomCurve3([0, 0.35, 0.7, 1].map((v) => new THREE.Vector3(...at(v)))); mesh(new THREE.TubeGeometry(c, 14, 0.033, 8), cane, bundle);
    mesh(mergeGeometries(Array.from({ length: 6 }, (_, j) => { const v = 0.52 + 0.085 * j, [x, y, z] = at(v), b = a + j * 2.3; return new THREE.ConeGeometry(0.05, 0.62, 4).scale(1, 1, 0.12).translate(0, -0.31, 0).rotateZ(0.75 + 0.25 * Math.sin(j * 5 + i)).rotateY(b).translate(x, y, z); })), frond, bundle); }
  for (const y of [0.3, -0.22, -0.95]) mesh(new THREE.TorusGeometry(y < -0.9 ? 0.118 : 0.1, 0.02, 6, 20).rotateX(Math.PI / 2), lac, bundle, 0, y, 0); mesh(new THREE.OctahedronGeometry(0.07).scale(1, 0.7, 1), ember, bundle, 0, 0.64, 0);
  const cloakU = cape(torso, 0.6, 0.62, 1.15, 1.15, 2), flame = torso.children.at(-1), hot = [plate, scale, lac];
  const form = (k, bare) => { spear.visible = k < 0.5 && !bare; bundle.visible = k >= 0.5 && !bare; flame.visible = blaze.visible = k >= 0.5; hot.forEach((m, i) => { m.uniforms.uGlow.value = k * [0.9, 0.8, 0.5][i]; }); };
  form(0); return { ...fuse(J), drape: hipPlates(J, plates), cloakU, form, jade: plate, grip: [-0.75, 0.62], name: 'giong' };
}

// Sơn Tinh: thần núi Tản Viên, vương miện và vai là các ngọn núi đá, râu bạc, rìu đá bổ được núi
export function sonTinh() {
  const root = new THREE.Group(), stone = mat('stone'), leaf = mat('leaf'), gold = mat('gold'), skin = mat('skin'), wood = mat('red'), white = mat('robe'), sap = lightMat([1.25, 1.95, 0.42]);
  const J = limbs(root, { arm: leaf, fore: stone, hand: skin, leg: leaf, shin: stone }, { hip: 1.0, neck: 0.68, shoulder: 0.285, shoulderY: 0.54, upper: 0.31, fore: 0.28, thigh: 0.47, shin: 0.46 }), { torso, head, hips } = J;
  mesh(lathe([[0.001, 0], [0.17, 0], [0.155, 0.12], [0.2, 0.32], [0.258, 0.48], [0.225, 0.57], [0.1, 0.63], [0.075, 0.72], [0.001, 0.72]]).scale(1, 1, 0.74), leaf, torso);
  mesh(lathe([[0.215, 0.33], [0.27, 0.47], [0.24, 0.58], [0.13, 0.63]], 9).scale(1.02, 1, 0.78), stone, torso); const disc = joint(torso, 0, 0.42, 0.205); disc.rotation.x = -0.15; mesh(new THREE.TorusGeometry(0.075, 0.014, 8, 28), gold, disc); mesh(new THREE.OctahedronGeometry(0.05).scale(1, 1.25, 0.6), sap, disc);
  for (const s of [1, -1]) {
    const p = joint(torso, s * 0.31, 0.56, 0), e = s > 0 ? J.eL : J.eR, k = s > 0 ? J.kL : J.kR; p.rotation.z = -s * 0.2;
    mesh(peaks([[0, 0, 0.17, 0.42, s * 0.2], [s * 0.1, 0.05, 0.12, 0.3, s * 0.45], [s * 0.05, -0.1, 0.12, 0.32, s * 0.3], [-s * 0.06, 0.08, 0.1, 0.24, 0], [s * 0.15, -0.03, 0.08, 0.2, s * 0.8]]), stone, p, 0, -0.03, 0); mesh(new THREE.DodecahedronGeometry(0.155).scale(1.1, 0.72, 1.05), stone, p, s * 0.02, -0.03, 0); mesh(new THREE.TorusGeometry(0.15, 0.013, 6, 26).rotateX(Math.PI / 2), gold, p, s * 0.02, -0.075, 0); // núi mọc trên vai
    mesh(lathe([[0.056, 0.06], [0.085, -0.06], [0.155, -0.27], [0.14, -0.3]], 18).scale(0.72, 1, 1), leaf, J[s > 0 ? 'aL' : 'aR'], 0, -0.1, 0); mesh(lathe([[0.055, -0.27], [0.085, -0.21], [0.072, -0.08], [0.09, 0.02]], 6), stone, e); mesh(new THREE.TorusGeometry(0.08, 0.011, 6, 22).rotateX(Math.PI / 2), gold, e, 0, -0.06, 0);
    mesh(new THREE.DodecahedronGeometry(0.095).scale(0.85, 1.1, 0.7), stone, k, 0, 0.02, 0.035); mesh(new THREE.DodecahedronGeometry(0.1).scale(0.75, 0.55, 1.45), stone, s > 0 ? J.fL : J.fR, 0, 0, 0.05);
  }
  mesh(lathe([[0.18, -0.05], [0.195, 0.02], [0.17, 0.11]]).scale(1, 1, 0.78), wood, torso); for (const y of [-0.02, 0.09]) mesh(new THREE.TorusGeometry(0.183, 0.012, 8, 36).rotateX(Math.PI / 2).scale(1, 1, 0.78), gold, torso, 0, y, 0);
  const plates = Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * Math.PI * 2, g = joint(hips, Math.sin(a) * 0.165, 0, Math.cos(a) * 0.125), l = i % 2 ? 0.52 : 0.64; g.rotation.set(-0.24, a, 0, 'YXZ'); mesh(new THREE.CylinderGeometry(0.09, 0.145, l, 6, 1, false, -0.95, 1.9).scale(1, 1, 0.3).translate(0, -l / 2, 0), leaf, g); mesh(new THREE.BoxGeometry(0.2, 0.022, 0.02), gold, g, 0, -l + 0.01, 0.036); if (i % 2) mesh(new THREE.DodecahedronGeometry(0.095).scale(0.95, 1.7, 0.35), stone, g, 0, -0.17, 0.028); return g; });
  // Đầu: mặt nâu, râu tóc bạc, vương miện bảy ngọn núi
  mesh(new THREE.SphereGeometry(0.12, 22, 16).scale(0.88, 1.12, 0.95), skin, head, 0, 0.15, 0); mesh(new THREE.BoxGeometry(0.03, 0.06, 0.04), skin, head, 0, 0.15, 0.115); for (const s of [1, -1]) { mesh(new THREE.SphereGeometry(0.016, 10, 8).scale(1.7, 0.6, 0.7), sap, head, s * 0.042, 0.175, 0.1); mesh(new THREE.BoxGeometry(0.06, 0.016, 0.03), white, head, s * 0.045, 0.205, 0.105).rotation.z = s * 0.35; mesh(new THREE.ConeGeometry(0.02, 0.2, 5).rotateX(Math.PI).scale(1, 1, 0.7), white, head, s * 0.05, 0.03, 0.115).rotation.set(-0.12, 0, s * 0.35); }
  mesh(lathe([[0.001, -0.46], [0.022, -0.38], [0.06, -0.2], [0.088, -0.03], [0.07, 0.04]], 9).scale(1, 1, 0.55), white, head, 0, 0.11, 0.075).rotation.x = -0.14; mesh(lathe([[0.03, -0.34], [0.1, -0.12], [0.122, 0.06], [0.1, 0.14]], 14).scale(1, 1, 0.8), white, head, 0, 0.14, -0.03);
  mesh(lathe([[0.125, -0.02], [0.138, 0.02], [0.128, 0.075]]).scale(0.94, 1, 1.02), gold, head, 0, 0.215, 0); mesh(peaks(Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * Math.PI * 2, f = Math.cos(a) * 0.5 + 0.5; return [Math.sin(a) * 0.1, Math.cos(a) * 0.105, 0.062, 0.15 + 0.17 * f, Math.sin(a) * 0.22]; }).concat([[0, -0.01, 0.1, 0.4, 0]])), stone, head, 0, 0.265, 0);
  // Rìu đá: cán gỗ sơn son, lưỡi là một phiến núi mài sắc
  mesh(new THREE.CylinderGeometry(0.024, 0.029, 1.95, 10), wood, J.hold, 0, -0.4, 0); mesh(peaks([[0, 0, 0.05, 0.16]]).rotateX(Math.PI), stone, J.hold, 0, -1.36, 0); for (const y of [0.55, 0.2, -0.3, -0.82, -1.34]) mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.045, 10), gold, J.hold, 0, y, 0);
  forge(J.hold, [[0.05, 0.9], [0.26, 0.76], [0.4, 0.86], [0.47, 1.08], [0.4, 1.32], [0.26, 1.42], [0.05, 1.28]], [[0.05, 1.28], [-0.12, 1.24], [-0.24, 1.14], [-0.24, 1.02], [-0.12, 0.94], [0.05, 0.9]], stone, gold, [1.35, 2.1, 0.5], 0.085);
  return { ...fuse(J), drape: hipPlates(J, plates), cloakU: cape(torso, 0.6, 0.58, 1.42, 1.36, 1), jade: stone, grip: [-0.62, 0.42], name: 'son' };
}

// Thiên Lôi: da xanh mây giông, tóc dựng, hai vai là hai chiếc trống đồng, búa một bên lưỡi gãy khúc một bên mặt trống
export function thienLoi() {
  const root = new THREE.Group(), skin = mat('plate'), gold = mat('gold'), dark = mat('black'), red = mat('red'), spark = lightMat([0.7, 1.35, 2.6]);
  const J = limbs(root, { arm: skin, fore: gold, hand: skin, leg: dark, shin: gold }, { hip: 0.98, neck: 0.66, shoulder: 0.30, shoulderY: 0.54, upper: 0.31, fore: 0.28, thigh: 0.46, shin: 0.45 }), { torso, head, hips } = J;
  mesh(lathe([[0.001, 0], [0.18, 0], [0.165, 0.12], [0.21, 0.32], [0.275, 0.48], [0.24, 0.57], [0.11, 0.63], [0.085, 0.7], [0.001, 0.7]]).scale(1, 1, 0.74), skin, torso); const disc = joint(torso, 0, 0.38, 0.2); mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.03, 24).rotateX(Math.PI / 2), gold, disc); mesh(new THREE.OctahedronGeometry(0.03), spark, disc, 0, 0, 0.02);
  for (const s of [1, -1]) { const p = joint(torso, s * 0.36, 0.62, 0); p.rotation.z = -s * 0.93; mesh(lathe([[0.001, 0.09], [0.15, 0.09], [0.16, 0.06], [0.15, 0], [0.11, -0.05], [0.14, -0.12]], 20), gold, p); mesh(new THREE.OctahedronGeometry(0.03), spark, p, 0, 0.1, 0); }
  mesh(lathe([[0.185, -0.05], [0.2, 0.02], [0.18, 0.1]]).scale(1, 1, 0.78), red, torso); mesh(new THREE.TorusGeometry(0.19, 0.016, 8, 32).rotateX(Math.PI / 2).scale(1, 1, 0.78), gold, torso, 0, 0.02, 0);
  const plates = Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * Math.PI * 2, g = joint(hips, Math.sin(a) * 0.165, 0, Math.cos(a) * 0.125); g.rotation.set(-0.24, a, 0, 'YXZ'); mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.46, 6, 1, false, -0.95, 1.9).scale(1, 1, 0.3).translate(0, -0.23, 0), dark, g); mesh(new THREE.BoxGeometry(0.2, 0.022, 0.02), gold, g, 0, -0.45, 0.034); return g; });
  mesh(new THREE.SphereGeometry(0.125, 22, 16).scale(0.92, 1.1, 0.95), skin, head, 0, 0.15, 0); mesh(lathe([[0.128, -0.02], [0.14, 0.02], [0.13, 0.05]]).scale(0.95, 1, 1.02), gold, head, 0, 0.21, 0); for (const s of [1, -1]) { mesh(new THREE.SphereGeometry(0.018, 10, 8).scale(1.7, 0.6, 0.7), spark, head, s * 0.045, 0.17, 0.104); mesh(new THREE.ConeGeometry(0.03, 0.34, 5).translate(0, 0.17, 0), gold, head, s * 0.1, 0.24, 0).rotation.z = -s * 0.5; }
  mesh(fin(fan(9, 0.5, 2.64, (t) => 0.36 + 0.1 * Math.sin(t * 9)), 0.45), dark, head, 0, 0.2, -0.02); mesh(lathe([[0.001, -0.2], [0.05, -0.1], [0.085, 0.0], [0.07, 0.05]], 8).scale(1, 1, 0.6), dark, head, 0, 0.09, 0.07);
  mesh(new THREE.CylinderGeometry(0.026, 0.029, 1.6, 10), dark, J.hold, 0, -0.24, 0); for (const y of [0.54, 0.2, -0.17, -0.62]) mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.045, 10), gold, J.hold, 0, y, 0); mesh(lathe([[0.001, 0.13], [0.15, 0.13], [0.16, 0.1], [0.15, 0.02], [0.11, -0.05], [0.12, -0.13]], 18).rotateZ(Math.PI / 2), gold, J.hold, -0.12, -1.01, 0);
  forge(J.hold, [[0.04, 0.8], [0.25, 0.62], [0.3, 0.8], [0.47, 0.8], [0.4, 0.97], [0.56, 1.09], [0.38, 1.16], [0.38, 1.4], [0.04, 1.22]], [[0.04, 1.22], [0.0, 1.0], [0.04, 0.8]], skin, gold, [0.8, 1.5, 2.8], 0.07);
  return { ...fuse(J), drape: hipPlates(J, plates), cloakU: cape(torso, 0.6, 0.62, 1.30, 1.18, 3), jade: skin, grip: [-0.55, 0.5], name: 'loi' };
}

// Cao Lỗ: giáp mai rùa, khăn cắm lông chim, ống tên sau lưng, tay ôm cây nỏ lớn
export function caoLo() {
  const root = new THREE.Group(), skin = mat('skin'), gold = mat('gold'), dark = mat('black'), red = mat('red'), shell = mat('scale'), amber = lightMat([2.4, 1.2, 0.3]);
  const J = limbs(root, { arm: skin, fore: red, hand: skin, leg: dark, shin: gold }, { hip: 0.99, neck: 0.67, shoulder: 0.27, shoulderY: 0.53, upper: 0.305, fore: 0.275, thigh: 0.465, shin: 0.455 }), { torso, head, hips } = J;
  mesh(lathe([[0.001, 0], [0.165, 0], [0.155, 0.12], [0.20, 0.32], [0.235, 0.47], [0.20, 0.56], [0.09, 0.62], [0.075, 0.7], [0.001, 0.7]]).scale(1, 1, 0.76), shell, torso); mesh(new THREE.SphereGeometry(0.25, 6, 8).scale(0.95, 1.15, 0.5), gold, torso, 0, 0.32, -0.13); mesh(new THREE.OctahedronGeometry(0.04), amber, torso, 0, 0.4, 0.16);
  const q = joint(torso, 0.16, 0.44, -0.24); q.rotation.z = -0.4; mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.52, 8), red, q); for (let i = 0; i < 5; i++) mesh(new THREE.ConeGeometry(0.03, 0.14, 4), gold, q, 0.05 * Math.sin(i * 1.26), 0.34, 0.05 * Math.cos(i * 1.26));
  mesh(lathe([[0.17, -0.05], [0.185, 0.02], [0.165, 0.1]]).scale(1, 1, 0.78), red, torso); mesh(new THREE.TorusGeometry(0.175, 0.016, 8, 32).rotateX(Math.PI / 2).scale(1, 1, 0.78), gold, torso, 0, 0.02, 0);
  const plates = Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * Math.PI * 2, g = joint(hips, Math.sin(a) * 0.155, 0, Math.cos(a) * 0.12); g.rotation.set(-0.2, a, 0, 'YXZ'); mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.42, 6, 1, false, -0.95, 1.9).scale(1, 1, 0.3).translate(0, -0.21, 0), i % 2 ? red : shell, g); mesh(new THREE.BoxGeometry(0.18, 0.02, 0.02), gold, g, 0, -0.41, 0.032); return g; });
  mesh(new THREE.SphereGeometry(0.118, 22, 16).scale(0.9, 1.1, 0.95), skin, head, 0, 0.15, 0); mesh(new THREE.SphereGeometry(0.128, 18, 10, 0, 7, 0, 1.35).scale(0.95, 1.05, 1), dark, head, 0, 0.17, -0.01); mesh(lathe([[0.122, -0.02], [0.132, 0.02], [0.124, 0.05]]).scale(0.95, 1, 1.02), red, head, 0, 0.21, 0); for (const s of [1, -1]) mesh(new THREE.SphereGeometry(0.013, 8, 6).scale(1.5, 0.6, 0.7), dark, head, s * 0.042, 0.165, 0.104);
  mesh(fin(fan(7, 0.5, 2.64, (t) => 0.42 + 0.06 * Math.sin(t * 7)), 0.5), gold, head, 0, 0.22, -0.05);
  mesh(new THREE.BoxGeometry(0.075, 1.25, 0.095), red, J.hold, 0, -0.18, 0); mesh(new THREE.BoxGeometry(0.03, 1.05, 0.03), gold, J.hold, 0, -0.28, 0.06); for (const s of [1, -1]) { const b = joint(J.hold, 0, -0.74, 0.02); b.rotation.z = s * 1.32; mesh(new THREE.CylinderGeometry(0.018, 0.042, 0.72, 8).translate(0, 0.36, 0), dark, b); mesh(new THREE.ConeGeometry(0.03, 0.12, 6).translate(0, 0.76, 0), gold, b); const c = joint(J.hold, s * 0.70, -0.57, 0.02); c.rotation.z = s * 1.12; mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.78, 4).translate(0, 0.39, 0), gold, c); } mesh(new THREE.SphereGeometry(0.07, 10, 8).scale(1, 1.4, 1), gold, J.hold, 0, -0.86, 0.02); mesh(new THREE.OctahedronGeometry(0.03), amber, J.hold, 0, -0.1, 0.08);
  return { ...fuse(J), drape: hipPlates(J, plates), jade: shell, grip: [-0.56, 0.18], name: 'cao' };
}

// Hồ Ly Tinh: áo tứ thân tía, yếm đào, mặt nạ cáo trên trán, chín đuôi trắng xòe quạt, vuốt đồng trên hai cẳng tay
export function hoLy() {
  const root = new THREE.Group(), skin = mat('skin'), gold = mat('gold'), dark = mat('black'), red = mat('red'), white = lightMat([0.62, 0.6, 0.62]), tia = lightMat([0.16, 0.035, 0.13]), leaf = lightMat([0.16, 0.3, 0.12]);
  const J = limbs(root, { arm: tia, fore: red, hand: skin, leg: dark, shin: dark }, { hip: 0.95, neck: 0.62, shoulder: 0.205, shoulderY: 0.5, upper: 0.285, fore: 0.25, thigh: 0.455, shin: 0.435 }), { torso, head, hips } = J;
  mesh(lathe([[0.001, 0], [0.135, 0], [0.125, 0.12], [0.165, 0.34], [0.175, 0.44], [0.14, 0.51], [0.07, 0.56], [0.06, 0.64], [0.001, 0.64]]).scale(1, 1, 0.74), tia, torso); mesh(lathe([[0.001, 0.02], [0.09, 0.02], [0.105, 0.3], [0.06, 0.44], [0.001, 0.46]]).scale(1, 1, 0.5), red, torso, 0, 0, 0.078); mesh(lathe([[0.145, -0.04], [0.155, 0.01], [0.14, 0.06]]).scale(1, 1, 0.78), leaf, torso);
  const plates = Array.from({ length: 6 }, (_, i) => { const a = ((i + 0.5) / 6) * Math.PI * 2, g = joint(hips, Math.sin(a) * 0.14, 0, Math.cos(a) * 0.11); g.rotation.set(-0.16, a, 0, 'YXZ'); mesh(new THREE.CylinderGeometry(0.08, 0.13, 0.6, 6, 1, false, -0.95, 1.9).scale(1, 1, 0.3).translate(0, -0.3, 0), tia, g); return g; });
  for (let i = 0; i < 9; i++) { const g = joint(hips, 0, 0.02, -0.12); g.rotation.set(-0.5, 0, (i - 4) * 0.44, 'ZXY'); mesh(new THREE.SphereGeometry(0.1, 7, 8).scale(0.8, 4.4, 0.7).translate(0, 0.5, 0), white, g); mesh(new THREE.ConeGeometry(0.05, 0.18, 6).translate(0, 0.94, 0), dark, g); }
  mesh(new THREE.SphereGeometry(0.11, 22, 16).scale(0.86, 1.1, 0.95), skin, head, 0, 0.14, 0); mesh(new THREE.SphereGeometry(0.12, 18, 10, 0, 7, 0, 1.4).scale(0.95, 1.05, 1), dark, head, 0, 0.155, -0.012); mesh(new THREE.TorusGeometry(0.112, 0.024, 8, 24).rotateX(Math.PI / 2 - 0.2), tia, head, 0, 0.2, -0.005); mesh(new THREE.SphereGeometry(0.07, 12, 8).scale(1.1, 0.8, 0.6), white, head, 0, 0.27, 0.06);
  for (const s of [1, -1]) { mesh(new THREE.ConeGeometry(0.035, 0.12, 4).rotateZ(-s * 0.3), white, head, s * 0.06, 0.35, 0.03); mesh(new THREE.SphereGeometry(0.013, 8, 6).scale(1.5, 0.6, 0.7), dark, head, s * 0.04, 0.155, 0.096); const e = s > 0 ? J.eL : J.eR; for (let k = -1; k <= 1; k++) mesh(new THREE.ConeGeometry(0.012, 0.26, 5).rotateX(Math.PI), gold, e, k * 0.03, -0.42, 0.04); }
  return { ...fuse(J), drape: hipPlates(J, plates), jade: white, grip: [-0.05, 0.05], claw: true, name: 'ly' };
}

// Lạc Long Quân: bản tạm lúc mạng chậm, giáp đồng trên áo đen, búi tóc cao, tay cầm kiếm sắt nung
export function lacLongQuan() {
  const root = new THREE.Group(), skin = mat('skin'), gold = mat('gold'), dark = mat('black'), red = mat('red'), hot = lightMat([2.6, 0.6, 0.08]);
  const J = limbs(root, { arm: skin, fore: gold, hand: skin, leg: dark, shin: gold }, { hip: 0.98, neck: 0.66, shoulder: 0.30, shoulderY: 0.54, upper: 0.31, fore: 0.28, thigh: 0.46, shin: 0.45 }), { torso, head, hips } = J;
  mesh(lathe([[0.001, 0], [0.17, 0], [0.16, 0.12], [0.205, 0.32], [0.262, 0.48], [0.23, 0.57], [0.10, 0.63], [0.08, 0.7], [0.001, 0.7]]).scale(1, 1, 0.74), dark, torso); mesh(new THREE.CylinderGeometry(0.10, 0.115, 0.04, 24).rotateX(Math.PI / 2), gold, torso, 0, 0.38, 0.19); mesh(new THREE.OctahedronGeometry(0.035), hot, torso, 0, 0.38, 0.22);
  for (const s of [1, -1]) { const p = joint(torso, s * 0.33, 0.58, 0); p.rotation.z = -s * 0.5; for (let i = 0; i < 3; i++) mesh(new THREE.SphereGeometry(0.145 - 0.02 * i, 14, 8, 0, 7, 0, 1.5).scale(1, 0.55, 1), gold, p, s * 0.03 * i, 0.03 - 0.05 * i, 0); }
  mesh(lathe([[0.18, -0.05], [0.195, 0.02], [0.175, 0.1]]).scale(1, 1, 0.78), red, torso); mesh(new THREE.TorusGeometry(0.185, 0.016, 8, 32).rotateX(Math.PI / 2).scale(1, 1, 0.78), gold, torso, 0, 0.02, 0);
  const plates = Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * Math.PI * 2, g = joint(hips, Math.sin(a) * 0.16, 0, Math.cos(a) * 0.12); g.rotation.set(-0.22, a, 0, 'YXZ'); mesh(new THREE.CylinderGeometry(0.085, 0.13, 0.5, 6, 1, false, -0.95, 1.9).scale(1, 1, 0.3).translate(0, -0.25, 0), i % 2 ? red : dark, g); mesh(new THREE.BoxGeometry(0.19, 0.02, 0.02), gold, g, 0, -0.49, 0.034); return g; });
  mesh(new THREE.SphereGeometry(0.12, 22, 16).scale(0.9, 1.1, 0.95), skin, head, 0, 0.15, 0); mesh(new THREE.SphereGeometry(0.13, 18, 10, 0, 7, 0, 1.35).scale(0.95, 1.05, 1), dark, head, 0, 0.17, -0.01); mesh(new THREE.SphereGeometry(0.06, 12, 8).scale(1, 1.3, 1), dark, head, 0, 0.33, -0.03); mesh(lathe([[0.124, -0.02], [0.134, 0.02], [0.126, 0.05]]).scale(0.95, 1, 1.02), gold, head, 0, 0.21, 0); for (const s of [1, -1]) mesh(new THREE.SphereGeometry(0.013, 8, 6).scale(1.5, 0.6, 0.7), hot, head, s * 0.042, 0.165, 0.104); mesh(lathe([[0.001, -0.2], [0.03, -0.1], [0.06, 0.0], [0.05, 0.04]], 8).scale(1, 1, 0.6), dark, head, 0, 0.09, 0.07);
  mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.34, 8), red, J.hold, 0, 0.02, 0); mesh(new THREE.BoxGeometry(0.2, 0.035, 0.05), gold, J.hold, 0, -0.17, 0); mesh(new THREE.BoxGeometry(0.07, 1.1, 0.014), hot, J.hold, 0, -0.74, 0); mesh(new THREE.ConeGeometry(0.036, 0.14, 4).rotateX(Math.PI).scale(1, 1, 0.3), hot, J.hold, 0, -1.36, 0);
  return { ...fuse(J), drape: hipPlates(J, plates), cloakU: cape(torso, 0.56, 0.56, 1.24, 1.1, 0), jade: gold, grip: [-0.1, 0.16], name: 'lac' };
}

export const FIGURES = { thuy: thuyTinh, hoa: hoaSu, ho: hoDen, giong: thanhGiong, son: sonTinh, loi: thienLoi, cao: caoLo, ly: hoLy, lac: lacLongQuan };
