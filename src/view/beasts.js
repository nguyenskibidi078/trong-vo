import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NOISE, shared } from './glsl.js';

// Thủy quái của Thủy Tinh, dựng bằng code. Mũi hướng +z, lưng +y, đơn vị là mét
const BODY = 0, FIN = 1, GOLD = 2, RED = 3, EYE = 4, TOOTH = 5, EDGE = 6;
const TAU = Math.PI * 2, { sin, cos, max, min, hypot } = Math;

// Lưới từ một hàm at(u, v). wrap: khép kín theo u, phải san pháp tuyến ở đường nối để lưng không có nếp gấp
export function sew(nu, nv, part, at, wrap = true) {
  const p = [], t = [], idx = [], w = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { p.push(...at(i / nu, j / nv)); t.push(i / nu, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * w + i; idx.push(k, k + 1, k + w, k + 1, k + w + 1, k + w); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setAttribute('aM', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3).fill(part), 1)); g.setIndex(idx); g.computeVertexNormals();
  if (wrap) { const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * w, b = a + nu, q = [n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)], l = hypot(...q) || 1; for (const k of [a, b]) n.setXYZ(k, q[0] / l, q[1] / l, q[2] / l); } }
  return g;
}
export const spline = (st) => (v) => { const x = v * (st.length - 1), i = min(st.length - 2, Math.floor(x)), k = x - i, a = st[max(0, i - 1)], b = st[i], c = st[i + 1], d = st[min(st.length - 1, i + 2)]; return b.map((q, j) => q + 0.5 * k * (c[j] - a[j] + k * (2 * a[j] - 5 * q + 4 * c[j] - d[j] + k * (3 * (q - c[j]) + d[j] - a[j])))); };
// Thân thuôn, từ mũi tới đuôi. Mỗi hàng: [z, y, nửa bề ngang, cao phía lưng, cao phía bụng]
export const hull = (st, part = BODY, nu = 28, nv = 44) => { const S = spline(st); return sew(nu, nv, part, (u, v) => { const [z, y, w, up, dn] = S(v), c = cos(u * TAU); return [max(0, w) * sin(u * TAU), y + max(0, c > 0 ? up : dn) * c, z]; }); };
// Vây, từ gốc ra chóp. Mỗi hàng: [x, y, z, bề rộng dọc thân, bề dày]
export const foil = (st, part = FIN) => { const S = spline(st); return sew(12, 14, part, (u, v) => { const [x, y, z, w, d] = S(v), a = S(max(0, v - 0.02)), b = S(min(1, v + 0.02)), l = hypot(b[0] - a[0], b[1] - a[1]) || 1, h = max(0, d) * 0.5 * sin(u * TAU); return [x + ((b[1] - a[1]) / l) * h, y - ((b[0] - a[0]) / l) * h, z + cos(u * TAU) * max(0, w) * 0.5]; }); };
export const both = (st, part) => [1, -1].map((s) => foil(st.map(([x, ...q]) => [x * s, ...q]), part));
export const ball = (x, y, z, r, part = EYE) => [1, -1].map((s) => sew(12, 8, part, (u, v) => [s * x + r * sin(v * Math.PI) * cos(u * TAU), y + r * cos(v * Math.PI), z + r * sin(v * Math.PI) * sin(u * TAU)]));
// Hàm răng: n chiếc xếp theo vòng cung, dir -1 là chĩa xuống
const teeth = (n, w, z0, d, y, len, dir) => Array.from({ length: n }, (_, i) => { const a = (i / (n - 1) - 0.5) * 2.5, x = w * sin(a), z = z0 + d * cos(a), l = len * (i % 2 ? 0.72 : 1); return sew(6, 2, TOOTH, (u, v) => [x + (1 - v) * len * 0.3 * cos(u * TAU), y + dir * l * v, z + (1 - v) * len * 0.3 * sin(u * TAU)]); });

const MAKE = {
  // Cá kiếm có vây buồm: mỏ là lưỡi kiếm phát sáng, dài hơn thân
  sword: () => [
    hull([[0.84, 0, 0, 0, 0], [0.74, 0, 0.055, 0.06, 0.05], [0.5, 0.01, 0.125, 0.16, 0.13], [0.12, 0.02, 0.17, 0.23, 0.2], [-0.35, 0.02, 0.13, 0.18, 0.15], [-0.78, 0.01, 0.06, 0.08, 0.07], [-1.02, 0, 0.03, 0.035, 0.035], [-1.08, 0, 0, 0, 0]]),
    hull([[1.95, 0, 0, 0, 0], [1.75, 0, 0.022, 0.008, 0.008], [1.3, 0, 0.042, 0.016, 0.016], [0.85, 0, 0.056, 0.034, 0.03], [0.6, 0, 0.06, 0.05, 0.05]], EDGE, 12, 16),
    foil([[0, 0.12, 0, 0.94, 0.024], [0, 0.4, -0.03, 1.04, 0.018], [0, 0.66, -0.1, 0.94, 0.012], [0, 0.86, -0.2, 0.56, 0.008], [0, 0.92, -0.27, 0, 0]]),
    ...[1, -1].map((s) => foil([[0, 0, -0.98, 0.16, 0.035], [0, 0.26 * s, -1.14, 0.17, 0.022], [0, 0.52 * s, -1.36, 0.1, 0.012], [0, 0.68 * s, -1.56, 0, 0]])),
    ...both([[0.12, -0.08, 0.36, 0.18, 0.024], [0.38, -0.2, 0.16, 0.12, 0.014], [0.64, -0.3, -0.08, 0, 0]]), ...ball(0.108, 0.055, 0.56, 0.042),
  ],
  shark: () => [
    hull([[2.36, 0.12, 0, 0, 0], [2.28, 0.12, 0.13, 0.08, 0.06], [2.02, 0.11, 0.29, 0.19, 0.09], [1.6, 0.08, 0.44, 0.33, 0.13], [1.1, 0.03, 0.54, 0.45, 0.34], [0.45, 0, 0.58, 0.52, 0.48], [-0.3, 0, 0.5, 0.46, 0.4], [-1.05, 0.02, 0.31, 0.32, 0.26], [-1.75, 0.05, 0.14, 0.17, 0.13], [-2.12, 0.08, 0.07, 0.09, 0.07], [-2.2, 0.08, 0, 0, 0]]),
    hull([[2.0, -0.44, 0, 0, 0], [1.92, -0.44, 0.14, 0.03, 0.05], [1.6, -0.4, 0.32, 0.04, 0.12], [1.2, -0.32, 0.45, 0.06, 0.18], [0.8, -0.2, 0.45, 0.1, 0.26], [0.4, -0.12, 0.2, 0.1, 0.2]], BODY, 24, 20),
    hull([[1.86, -0.12, 0, 0, 0], [1.72, -0.16, 0.25, 0.12, 0.18], [1.3, -0.16, 0.42, 0.14, 0.17], [0.9, -0.14, 0.4, 0.1, 0.12], [0.6, -0.1, 0, 0, 0]], RED, 20, 14),
    ...teeth(17, 0.36, 1.36, 0.62, 0.0, 0.17, -1), ...teeth(15, 0.33, 1.34, 0.56, -0.4, 0.16, 1),
    foil([[0, 0.38, 0.05, 1.0, 0.13], [0, 0.78, -0.2, 0.7, 0.08], [0, 1.16, -0.47, 0.34, 0.04], [0, 1.36, -0.68, 0, 0]]), foil([[0, 0.18, -1.35, 0.3, 0.05], [0, 0.34, -1.48, 0.16, 0.03], [0, 0.4, -1.56, 0, 0]]),
    ...both([[0.4, -0.16, 0.7, 0.78, 0.13], [0.98, -0.4, 0.34, 0.54, 0.08], [1.5, -0.62, -0.1, 0.26, 0.04], [1.78, -0.74, -0.4, 0, 0]]),
    foil([[0, 0.06, -1.98, 0.42, 0.09], [0, 0.6, -2.36, 0.4, 0.05], [0, 1.1, -2.8, 0.2, 0.03], [0, 1.32, -3.06, 0, 0]]), foil([[0, 0.04, -1.98, 0.36, 0.08], [0, -0.4, -2.22, 0.28, 0.04], [0, -0.74, -2.5, 0, 0]]), ...ball(0.425, 0.17, 1.58, 0.05),
  ],
  // Cá voi lưng gù: vây ngực dài, bụng xếp nếp
  whale: () => [
    hull([[5.1, -0.1, 0, 0, 0], [5.0, -0.1, 0.42, 0.18, 0.3], [4.55, -0.05, 0.85, 0.38, 0.78], [3.6, 0, 1.25, 0.68, 1.3], [2.2, 0, 1.5, 1.05, 1.55], [0.6, 0, 1.46, 1.25, 1.4], [-1.1, 0.05, 1.08, 1.06, 0.98], [-2.7, 0.1, 0.6, 0.68, 0.56], [-3.9, 0.1, 0.3, 0.36, 0.3], [-4.6, 0.1, 0.15, 0.14, 0.14], [-4.8, 0.1, 0, 0, 0]], BODY, 48, 64),
    ...both([[0.02, 0.1, -4.45, 0.9, 0.2], [0.8, 0.1, -4.72, 1.0, 0.13], [1.7, 0.12, -5.12, 0.72, 0.07], [2.5, 0.2, -5.62, 0, 0]]), ...both([[1.2, -0.55, 2.1, 1.05, 0.26], [2.2, -0.85, 1.75, 0.98, 0.18], [3.3, -1.15, 1.05, 0.78, 0.12], [4.3, -1.4, 0.2, 0, 0]]),
    foil([[0, 0.95, -1.2, 1.1, 0.16], [0, 1.36, -1.55, 0.5, 0.08], [0, 1.52, -1.9, 0, 0]]), ...ball(1.27, -0.18, 3.1, 0.13),
  ],
  // Tám vòi bạch tuộc trong một lưới: x là vòng quanh vòi, y chạy dọc vòi, z là số thứ tự. Đường cong tính trong shader
  arms: () => Array.from({ length: 8 }, (_, i) => sew(12, 40, BODY, (u, v) => [u, v, i], false)),
};
const GEO = {}, geo = (k) => (GEO[k] ??= mergeGeometries(MAKE[k]())), KIND = { sword: 0, shark: 1, whale: 2, arms: 3 };
export const beastGeo = geo;

const VERT = NOISE + /* glsl */`
uniform float uTime,uT,uQ,uR,uSeed; uniform int uK; attribute float aM; varying vec3 vW,vN,vP; varying vec2 vT; varying float vM;
// Vòi: th là góc nghiêng so với phương đứng, dương là ngả vào tâm. uQ 0 tới 1: trồi lên; 1 tới 2: gập vào siết
float lean(float s,float i){ float g=clamp(uQ-1.,0.,1.); return mix(-.55+1.35*s+2.3*s*s*s*s+.55*sin(s*4.6-uT*9.+i*2.4)*s,-.15+2.05*smoothstep(.0,.42,s)+.9*s*s*s*s,g); }
void main(){ vec3 p=position,n=normal; vM=aM; vT=uv; vP=position;
  if(uK==0){ float k=smoothstep(.6,-1.4,p.z); p.x+=sin(p.z*2.2+uTime*24.+uSeed)*.20*k*k; }
  else if(uK==1){ float k=smoothstep(1.4,-2.8,p.z); p.x+=sin(p.z*1.1+uTime*13.+uSeed)*.42*k*k; }
  else if(uK==2){ float c=.045*uQ; p.y-=c*p.z*p.z; n=normalize(n+vec3(0.,0.,2.*c*p.z*n.y)); float w=max(abs(p.x)-1.3,0.)*step(.5,aM)*step(0.,p.z); p.y+=w*.42*sin(uT*7.); }
  else { float s=position.y,i=position.z,sd=h21(vec2(i+.5,floor(uSeed*50.))),up=clamp(uQ,0.,1.),L=uR*(1.42+.34*sd)*up,a=i*.7854+.35*sd+uT*2.6,ds=s/12.; vec2 q=vec2(0.);
    for(int k=0;k<12;k++){ float th=lean((float(k)+.5)*ds,i); q+=vec2(sin(th),cos(th))*L*ds; }
    float th=lean(s,i),r=uR*.125*(1.-.88*s)*(.75+.25*up)*(1.+.05*sin(s*120.)),b=(position.x-.25)*6.2832; vec3 in3=vec3(-cos(a),0.,-sin(a)),si=vec3(-sin(a),0.,cos(a)),nm=in3*cos(th)-vec3(0.,sin(th),0.); // nm: mặt trong của vòi, nơi có giác hút
    n=nm*sin(b)+si*cos(b); p=-in3*uR*.84+in3*q.x+vec3(0.,q.y-.25,0.)+si*s*s*L*.30+n*r; vP=vec3(s*L,float(i),0.); }
  vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vN=mat3(modelMatrix)*n; gl_Position=projectionMatrix*viewMatrix*w; }`;
const FRAG = NOISE + /* glsl */`
uniform float uTime,uFoe,uFade,uSeed,uLow; uniform vec3 uL; uniform int uK; varying vec3 vW,vN,vP; varying vec2 vT; varying float vM;
const vec3 GOLD=vec3(1.45,.84,.26),JADE=vec3(.06,.80,.72);
vec3 egg(vec2 q){ vec3 e=voro(q); return vec3(.80,.71,.54)*(.62+.45*e.z)*smoothstep(-.02,.07,e.y); } // khảm vỏ trứng
float line(float x,float w){ float d=abs(fract(x)-.5)*2.,a=fwidth(x)*2.; return smoothstep(w+a,w,1.-d); }
void main(){
  if(vW.y<uLow||h21(floor(gl_FragCoord.xy))>smoothstep(uK==3?2.6:.9,uK==3?4.8:3.,distance(vW,cameraPosition))) discard; // sát ống kính thì tan ra, không che màn hình. Vòi quây quanh người nên phải tan từ xa hơn
  float n1=fbm3(vP.zx*(uK==2?1.1:2.6)+vP.y*1.7+uSeed),left=uFade-n1*1.1; if(left<0.) discard;
  vec3 V=normalize(cameraPosition-vW),N=normalize(vN); if(dot(N,V)<0.) N=-N; float nl=max(dot(N,uL),0.),nv=clamp(dot(N,V),0.,1.),fr=pow(1.-nv,3.); vec3 R=reflect(-V,N),c; float sp=pow(max(dot(R,uL),0.),36.),lit=.42+.95*nl;
  vec3 sky=mix(vec3(.01,.02,.022),vec3(.75,.36,.12),exp(-abs(R.y-.08)*5.))*.5+vec3(.02,.14,.14)*max(R.y,0.);
  int m=int(vM+.5); float be=1.-abs(vT.x*2.-1.); // 0 ở sống lưng, 1 ở giữa bụng
  if(uK==3){ // vòi: lưng sơn son, mặt trong khảm vỏ trứng, hai hàng giác hút viền vàng
    float s=vT.y,x=abs(vT.x-.5),in1=smoothstep(.235,.205,x); c=mix(vec3(.14,.006,.006),vec3(.60,.034,.016),fbm3(vec2(vT.x*5.,vP.x*2.)+vP.y))*lit; c+=GOLD*line(vP.x*2.2+.35*sin(vT.x*12.566),.10)*.42*(1.-in1);
    vec2 q=vec2((vT.x-.5)*8.,s*26.); q.y+=step(0.,q.x)*.5; q.x=abs(q.x)-.72; float d=length(vec2(q.x*1.15,fract(q.y)-.5)); vec3 u=vec3(.86,.62,.44)*lit; u=mix(u,GOLD*(.5+.8*nl),smoothstep(.07,.03,abs(d-.36))); u=mix(u,vec3(.16,.012,.010),smoothstep(.27,.22,d)); c=mix(c,u,in1); c=mix(c,GOLD*(.4+nl),smoothstep(.02,.008,abs(x-.222)));
  } else if(m==${BODY}){
    float cutl=uK==2?.50+.10*smoothstep(1.,4.6,vP.z):uK==1?.56:.52,wob=.05*(vn(vP.zz*vec2(2.,1.)+vP.y)-.5),k=smoothstep(cutl-.012,cutl+.012,be+wob); vec3 top=mix(vec3(.003,.014,.018),vec3(.008,.12,.13),n1*(.35+.9*be))*lit, bot=egg(vec2(vP.x+vP.y,vP.z)*(uK==2?3.4:9.))*lit;
    if(uK==0) top+=GOLD*line(vP.z*4.6,.16)*smoothstep(.10,.22,be)*.55+vec3(.0,.12,.16)*nl;
    else if(uK==1){ top+=GOLD*line(vP.z*1.5+.22*sin(be*26.),.09)*smoothstep(.0,.12,be)*.42; float g=step(.62,vP.z)*step(vP.z,1.12); float sl=line((vP.z-.62)*10.+be*1.4,.34)*g*smoothstep(.34,.38,be)*smoothstep(.72,.68,be); top=mix(top,vec3(1.1,.07,.03),sl); bot=mix(bot,vec3(1.1,.07,.03),sl); }
    else { vec2 q=vec2(vP.z*1.15,be*7.); vec2 i=floor(q),f=fract(q)-.5; float d=length(f*vec2(1.,1.25)),on=step(.42,h21(i+3.)); top+=GOLD*(smoothstep(.05,.02,abs(d-.34))+smoothstep(.05,.02,abs(d-.19))+smoothstep(.08,.05,d))*on*.40*smoothstep(.05,.2,be); // vòng tròn đồng tâm như hoa văn mặt trống
      vec3 e=voro(vP.zx*3.2+vP.y*2.); top=mix(top,vec3(.80,.71,.54)*lit*(.5+.6*e.z),step(e.x,.34)*step(.62-.12*smoothstep(3.4,4.8,vP.z)+.5*smoothstep(3.,2.,vP.z),vn(vP.zx*.9+4.))*.9); // hà bám trên đầu
      float pl=smoothstep(-1.4,-.2,vP.z)*smoothstep(4.95,4.7,vP.z); float fo=line(vT.x*62.,.30)*pl; bot=mix(bot,vec3(.30,.030,.016)*lit,fo*.92); bot+=GOLD*line(vT.x*62.+.28,.10)*pl*(.25+.7*nl); }
    c=mix(top,bot,k); c=mix(c,GOLD*(.35+.9*nl+sp),smoothstep(uK==2?.016:.030,.006,abs(be+wob-cutl)));
  } else if(m==${FIN}){ float e=min(vT.y*1.0,1.),ray=line(vT.x*(uK==2?1.:uK==0?22.:12.),.14); if(uK==0){ c=mix(vec3(.004,.10,.13),vec3(.05,.72,.70),vT.y*.8+.2*n1)*(.45+.6*nl)+(uFoe>.5?vec3(.16,.04,.09):JADE*.15); c+=GOLD*ray*(.25+.8*nl); }
    else { c=mix(vec3(.005,.022,.028),vec3(.012,.15,.15),e*.7+.4*n1)*lit; if(uK==2) c=mix(c,egg(vP.xz*3.4)*lit,smoothstep(.30,.75,vn(vP.xz*1.3+7.)+.35*(vT.y-.4))*step(0.,vP.z)); else c+=GOLD*ray*.35*(.3+nl); }
    c+=GOLD*smoothstep(.90,.97,vT.y)*.4; }
  else if(m==${RED}) c=vec3(.62,.030,.018)*lit+vec3(.5,.05,.02)*fr;
  else if(m==${EYE}) c=mix(vec3(3.2,1.25,.22),vec3(.02),smoothstep(.75,.9,nv));
  else if(m==${TOOTH}) c=vec3(1.0,.90,.70)*(.55+.7*nl);
  else { float ed=smoothstep(.62,.95,abs(sin(vT.x*6.2832))); c=mix(GOLD*(.30+.8*nl),uFoe>.5?vec3(2.3,.5,1.1):vec3(.55,2.5,2.2),ed); }
  if(m<4){ c+=sky*(.05+.7*fr)+vec3(1.4,1.2,.85)*sp*.9; c+=(uFoe>.5?vec3(1.75,.30,.78):JADE)*fr*(uFoe>.5?(m==1?.45:1.):.75); }
  c=mix(uFoe>.5?vec3(2.,.5,1.1):vec3(.5,1.9,1.7),c,smoothstep(0.,.09,left+step(1.,uFade))); // mép tan thành nước
  gl_FragColor=vec4(c,1.); }`;

export function beast(kind, { foe = false, r = 1, low = -0.6 } = {}) {
  const m = new THREE.Mesh(geo(kind), new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: VERT, fragmentShader: FRAG,
    uniforms: shared({ uK: { value: KIND[kind] }, uT: { value: 0 }, uQ: { value: 0 }, uR: { value: r }, uLow: { value: low }, uFoe: { value: foe ? 1 : 0 }, uFade: { value: 1 }, uSeed: { value: Math.random() * 9 } }) }));
  m.frustumCulled = false; return m;
}
