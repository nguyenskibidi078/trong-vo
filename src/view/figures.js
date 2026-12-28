import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NOISE, shared } from './glsl.js';

const KIND = { black: 0, gold: 1, red: 2, jade: 3, robe: 4, ink: 5, seal: 6, night: 7, dusk: 8 };
const V2 = (x, y) => new THREE.Vector2(x, y);

const VERT = /* glsl */`
varying vec3 vW,vN,vO; varying vec2 vT;
void main(){ vO=position; vT=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`;

// Trời sao đứng yên ở vô cùng: nhìn vào thân như nhìn qua ô cửa, người đi mà sao không đi theo
const STARS = /* glsl */`
vec3 deep(vec3 w){ vec3 d=normalize(w-cameraPosition); vec2 p=vec2(atan(d.x,d.z),d.y*1.15); float n=fbm3(p*9.+3.); vec3 c=vec3(.004,.004,.013)+vec3(.13,.035,.27)*smoothstep(.38,.78,n)+vec3(.02,.07,.20)*smoothstep(.45,.8,fbm3(p*13.+9.));
  for(int i=0;i<2;i++){ vec2 q=p*(i==0?64.:112.),k=floor(q),r=h22(k+float(i)*7.); c+=mix(vec3(1.6,1.1,.75),vec3(.9,1.1,1.8),r.x)*step(.84,h21(k+3.))*smoothstep(.19,.0,length(fract(q)-.28-.44*r))*(.25+2.4*r.y*r.y*r.y); } return c; }
`;
export function mat(kind, side = THREE.DoubleSide) {
  return new THREE.ShaderMaterial({
    side, uniforms: shared({ uKind: { value: KIND[kind] }, uGlow: { value: 0 } }), vertexShader: VERT,
    fragmentShader: NOISE + STARS + /* glsl */`
      uniform vec3 uL; uniform float uTime,uDark,uGlow,uInk; uniform int uKind; varying vec3 vW,vN,vO; varying vec2 vT;
      vec3 env(vec3 r){ return mix(vec3(.012,.006,.006),vec3(1.1,.45,.13),exp(-abs(r.y-.08)*6.))*.55+vec3(5.,3.2,1.5)*pow(max(dot(r,uL),0.),60.)+vec3(.03,.10,.10)*max(r.y,0.); }
      void main(){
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
      uniform float uTime,uSpeed,uLift,uSway; varying vec2 vT; varying vec3 vW,vN;
      vec3 f(vec2 u){ float v=max(1.-u.y,0.), x=(u.x-.5); float wd=mix(.50,1.28,pow(v,.8)); float t=uTime;
        float bil=uSpeed*.10+uLift*.12; float wav=(sin(v*7.-t*(3.4+uSpeed*.5)+x*3.)*.055+sin(v*13.-t*5.+x*9.)*.022)*v*(1.+uSpeed*.14);
        float fold=sin(x*21.+sin(v*3.+t)*.8)*.040*smoothstep(.05,.5,v);
        return vec3(x*wd+uSway*v*v,-v*(1.42-uSpeed*.035-uLift*.35),-.10-(1.-pow(abs(x)*2.,2.))*.07-v*v*(.20+bil*1.1)-v*bil*.5+wav+fold); }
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
  cloak.renderOrder = 3; cloak.frustumCulled = false;
  return { ...J, drape: hipPlates(J, plates), cloakU, eyes, jade, grip: [-0.4, 0.62], name: 'thuy' }; // grip: đoạn cán tay trái nắm được, dương là về phía chuôi
}

export function hoaSu() {
  const root = new THREE.Group();
  const robe = mat('robe'), ink = mat('ink'), seal = mat('seal');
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
  return Object.assign(F, J, { drape, brush, grip: [-1.1, 0.6], name: 'hoa' });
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
  // Đầu: hố đen, sau lưng nó là mặt trời trống đồng đã bị nuốt, chỉ còn vành và các tia
  const hole = holeMesh(); hole.position.y = 0.24; hole.scale.setScalar(1.16); head.add(hole);
  const crown = joint(head, 0, 0.27, -0.13); crown.rotation.x = -0.16; const sun = joint(crown, 0, 0, 0);
  mesh(rays(14, 0.29, 0.56, 0.036), gold, sun); mesh(new THREE.TorusGeometry(0.285, 0.013, 6, 56), gold, sun); mesh(new THREE.TorusGeometry(0.262, 0.0065, 5, 56), ember, sun);
  mesh(lathe([[0.12, -0.06], [0.165, 0.03], [0.225, 0.13]], 9).scale(1, 1, 0.85), dusk, head, 0, 0.0, -0.015).rotation.x = -0.14; // cổ áo loe
  // Vành thiên thạch quanh hông, nghiêng như vành sao Thổ
  const belt = joint(hips, 0, -0.02, 0); belt.rotation.set(0.2, 0, -0.16); const rocks = joint(belt, 0, 0, 0);
  mesh(mergeGeometries(Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * Math.PI * 2 + 0.2 * Math.sin(i * 7), r = 0.52 + 0.1 * Math.sin(i * 12.9), k = 0.016 + 0.02 * Math.abs(Math.sin(i * 5.3)); return new THREE.IcosahedronGeometry(k, 0).scale(1.5, 0.75, 1).rotateY(i * 2.1).rotateX(i).translate(Math.cos(a) * r, 0.02 * Math.sin(i * 3.7), Math.sin(a) * r); })), dusk, rocks).frustumCulled = false;
  const ring = mesh(new THREE.RingGeometry(0.4, 0.68, 64, 1).rotateX(-Math.PI / 2), beltMat(), belt); ring.renderOrder = 4;
  // Đại kiếm Nhật Thực: lưỡi đen chẻ đôi, giữa là khe lửa, chắn tay là vầng trăng khuyết
  mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.52, 10), dusk, J.hold, 0, 0.1, 0); mesh(new THREE.OctahedronGeometry(0.052).scale(1, 1.4, 1), ember, J.hold, 0, 0.4, 0);
  mesh(crescent(0.2, 0.95, 0.075, 0.045), dusk, J.hold, 0, -0.1, 0); mesh(crescent(0.22, 0.95, 0.024, 0.01, false), ember, J.hold, 0, -0.1, 0);
  forge(J.hold, [[0.055, 0.24], [0.155, 0.36], [0.135, 0.8], [0.175, 1.25], [0.12, 1.6], [0.0, 1.86]], [[0.0, 1.86], [-0.075, 1.5], [-0.125, 1.2], [-0.085, 0.8], [-0.12, 0.36], [-0.055, 0.24]], dusk, gold, [3.4, 1.3, 0.35], 0.045);
  mesh(new THREE.OctahedronGeometry(1).scale(0.021, 0.62, 0.042), ember, J.hold, 0.015, -0.95, 0);
  // Áo choàng: một mảnh trời đêm cháy mép, giữa lưng là nhật thực
  const cloakU = shared({ uSpeed: { value: 0 }, uLift: { value: 0 }, uSway: { value: 0 } });
  const cloak = mesh(new THREE.PlaneGeometry(1, 1, 24, 30).translate(0, -0.5, 0), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: cloakU,
    vertexShader: NOISE + /* glsl */`
      uniform float uTime,uSpeed,uLift,uSway; varying vec2 vT; varying vec3 vW;
      void main(){ vT=uv; float v=1.-uv.y,x=uv.x-.5; float w=mix(.60,1.62,pow(v,.75));
        vec3 p=vec3(x*w+uSway*v*v,-v*(1.52-uSpeed*.03-uLift*.4),-.15-(1.-pow(abs(x)*2.,2.))*.08-v*v*(.20+uSpeed*.12)+(sin(v*6.-uTime*(2.4+uSpeed*.4)+x*4.)*.05+sin(x*15.+uTime)*.035)*v);
        vec4 q=modelMatrix*vec4(p,1.); vW=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }`,
    fragmentShader: NOISE + STARS + /* glsl */`
      uniform float uTime,uInk; varying vec2 vT; varying vec3 vW;
      void main(){ float v=max(1.-vT.y,0.),x=(vT.x-.5)*mix(.60,1.62,pow(v,.75)),n=fbm3(vec2(vT.x*9.,v*7.-uTime*.5)),up=smoothstep(.0,.45,v);
        float tail=.80+.20*vn(vec2(vT.x*9.,2.))-.24*vn(vec2(vT.x*23.,7.)); float e=min(tail-v,(min(vT.x,1.-vT.x)*1.3+.03)*mix(4.,1.,up))-.10*(n-.42); if(e<0.) discard; // vạt rách, mép cháy dần vào trong
        vec3 c=deep(vW)*1.25; vec2 q=vec2(x,(v-.36)*1.5); float r=length(q),a=atan(q.y,q.x);
        c*=smoothstep(.150,.156,r); c+=vec3(2.8,1.25,.42)*exp(-abs(r-.166)*75.)+vec3(1.3,.42,.12)*exp(-abs(r-.17)*13.)*(.35+.9*pow(abs(cos(a*7.+.2*sin(uTime))),5.))*step(.15,r); // nhật thực, tán lửa toả mười bốn tia
        c+=vec3(3.,1.15,.28)*smoothstep(.055,.0,e)+vec3(.55,.12,.30)*smoothstep(.20,.0,e); gl_FragColor=vec4(mix(c,vec3(.03),uInk),1.); }` }), torso, 0, 0.64, 0);
  cloak.frustumCulled = false;
  const sway = hipPlates(J, plates), drape = () => { sway(); const t = shared().uTime.value; sun.rotation.z = t * 0.22; rocks.rotation.y = -t * 0.9; };
  return { ...J, drape, cloakU, jade: night, grip: [0.13, 0.3], name: 'ho' };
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

export const FIGURES = { thuy: thuyTinh, hoa: hoaSu, ho: hoDen };
