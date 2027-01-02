// Dấu vết trận đấu. Trên người: vết chém, giáp nứt, vạt áo rách, tô thẳng lên lưới bằng shader nên thay lưới mới vẫn dùng được. Trên sân: mọi vết gộp vào một ảnh phủ cả mặt trống, vẽ thêm nét nào thì chỉ tốn đúng nét ấy.
// Cả hai nằm lại tới hết trận
import * as THREE from 'three';
import { KITS, RULES } from '../sim/data.js';
import { NOISE, U, shared } from './glsl.js';
import { TOUCH } from './device.js';

const N = 8, PI = Math.PI, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, V = (...a) => new THREE.Vector3(...a);
export const VET = { value: null }; // ảnh vết trên sân, drum.js đọc

// ---------- Trên người ----------
const DAU = /* glsl */`uniform vec4 uVet[${N}],uThuong; uniform vec3 uXe[${N}],uMau; uniform vec4 uCat,uHut,uGoc; uniform vec2 uPhai; varying vec3 vR0,vR1; varying vec4 vXe;
`;
const TO = /* glsl */`float nongVet=0.; if(uCat.w<90.){ float z=dot(vR0,uCat.xyz)+.10*(vn(vR0.xy*vec2(23.,9.))-.5)+.05*(vn(vR0.xy*61.)-.5)-uCat.w; if(z>0.) discard; base*=mix(.05,1.,smoothstep(0.,-.10,z)); } if(uThuong.z>0.&&vXe.x>0.){ vec2 q=vec2(vR0.x+vR0.z,vR0.y); float z=vXe.x+.42*(vn(vec2(q.x*26.,q.y*5.))-.5)+.20*(vn(q*48.)-.5),het=1.42-uThuong.z*.95; if(z>het) discard; base*=mix(1.,.30,smoothstep(het-.14,het,z)); m.y=mix(m.y,.95,smoothstep(het-.14,het,z)); }
        if(uThuong.x>0.){ vec3 n0=normalize(vR1); vec2 q=abs(n0.z)>abs(n0.x)?vR0.xy:vR0.zy; float w=0.,xe=0.,via=0.,gay=vn(q*70.)*.6+vn(q*170.)*.4;
          for(int i=0;i<${N};i++){ float r=uVet[i].w; if(r<=0.) continue; vec3 o=vR0-uVet[i].xyz; float d=length(o); if(d>r*1.7) continue; float s=dot(o,uXe[i])/(r*1.15),l=abs(dot(o,cross(uXe[i],n0)))+.010*(gay-.5),k=.0035+.012*max(0.,1.-s*s)*min(1.,r*7.); w=max(w,smoothstep(r*1.45,r*.25,d+.05*(gay-.5))); if(abs(s)<1.&&d<r*1.2){ xe=max(xe,smoothstep(k,k*.45,l)); via=max(via,smoothstep(k*2.6,k*1.1,l)); } }
          if(w>0.){ float cung=smoothstep(.10,.34,m.z)*(1.-.9*vXe.y),mem=1.-cung; w*=1.-.6*vXe.y; vec3 o=voro(q*15.); float be=.018+.095*w,nut=smoothstep(be,be*.35,o.y)*smoothstep(.10,.30,w)*cung,me=step(o.z,(w-.42)*.95)*cung*(1.-vXe.y);
            base=mix(base,mix(vec3(.030,.020,.016),base*.25,.5)*(.6+.8*gay),me*.9); m.z=mix(m.z,.15,me); m.y=mix(m.y,.92,max(me,.45*w*mem)); b*=1.-me*.7; b+=(vec2(gay,vn(q*70.+9.))-.5)*me*1.2;
            base=mix(base,mix(vec3(.60,.57,.52),base*1.35,mem),via*(1.-xe)*.75); base*=1.-.42*w*smoothstep(.35,.75,vn(q*22.+3.)); float toi=max(nut,xe); base*=1.-.94*toi; n3.z*=1.-toi; m.y=mix(m.y,.95,toi); m.x*=1.-.6*toi; b*=1.-toi; nongVet=max(nut,xe*cung)*uThuong.y; } }
`;
// Hút cả thân vào điểm uHut.xyz, uHut.w từ 0 tới 1: chân đi trước, đầu đi sau nên người dài ra. Thân nằm dọc từ gót uGoc.xyz theo hướng uDoc; uGoc.w: chỗ xoắn đã lan từ chân lên tới đâu.
// Lớp giáp xoay quanh trục thân như vắt khăn và giữ gần đủ bề dày, tới sát vành mới mảnh đi. uTruc: trục và số radian quấn quanh cái đầu
export const HUT = /* glsl */`uniform vec4 uHut,uTruc,uGoc; uniform vec3 uDoc; vec3 hutN;
float hutE(float s){ return clamp(uHut.w*2.2-s,0.,1.); }
vec3 hutP(float s){ float e=hutE(s),v=smoothstep(.40,.72,e),a=uTruc.w*max(e-.40,0.)/.60,c=cos(a),q=sin(a); vec3 k=uTruc.xyz,d=uGoc.xyz+uDoc*s*1.9-uHut.xyz; d-=k*dot(k,d)*v*.9; d=d*c+cross(k,d)*q+k*dot(k,d)*(1.-c); return uHut.xyz+d*mix(pow(1.-e,1.25),.26*(1.-smoothstep(.80,1.,e)),v); }
vec3 hutQ(vec3 o,vec3 t){ vec3 x=cross(uDoc,t); float c=dot(uDoc,t); return o*c+cross(x,o)+x*dot(x,o)/max(1.+c,.08); }
vec3 hut(vec3 p,vec3 n){ float s=dot(p-uGoc.xyz,uDoc)/1.9,z=clamp(s,0.,1.2),e=hutE(z),a=6.2*max(uGoc.w-z,0.),c=cos(a),q=sin(a); vec3 o=p-uGoc.xyz-uDoc*z*1.9,k=uDoc;
  o=o*c+cross(k,o)*q+k*dot(k,o)*(1.-c); n=n*c+cross(k,n)*q+k*dot(k,n)*(1.-c); vec3 t=hutP(z+.02)-hutP(z-.02); t=length(t)>1e-5?normalize(t):k; hutN=hutQ(n,t); return hutP(z)+hutQ(o,t)*mix(1.,.34,smoothstep(.12,.62,e))*(1.-smoothstep(.90,1.,e)); }
`;
// uPhai.x: rút hết màu khỏi người, tay chân bạc trước, ngực sau cùng. uPhai.y: chín đuôi cáo lần lượt sáng lên từ gốc tới ngọn
const PHAI = /* glsl */`if(uHut.w>0.||uGoc.w>0.){ float g=distance(vW,uHut.xyz); c+=vec3(1.5,.62,.16)*rim*.8*smoothstep(.9,.2,g); if(g<.13) c=vec3(1.7,.76,.24); else c=mix(c,vec3(1.7,.76,.24),.55*smoothstep(.40,.13,g)); } // vẫn giữ màu giáp, chỉ hực lên khi đã sát vành
        if(uPhai.x>0.){ float k=smoothstep(0.,.3,uPhai.x*1.3-1.+min(length(vR0-vec3(0.,1.35,.1))/1.2,1.)); c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(.56,.60,.64)+.012,k*.94); }
        if(uPhai.y>0.&&vXe.z>0.){ float f=uPhai.y*10.-vXe.w*9.,k=smoothstep(0.,.3,f-vXe.z*.9),l=smoothstep(.30,.0,abs(f-vXe.z*.9-.15)); c+=(base*1.1+.06)*vec3(.12,1.25,1.20)*k*(.55+.55*vn(vec2(vR0.x*9.+vR0.z*9.,vR0.y*7.-uTime*1.6)))+vec3(.5,1.6,1.5)*l*.7*step(f,1.6); }
        `;
// Khoác thêm lớp vết thương lên một mô hình. Thiếu mốc trong shader (bản hình tạm, hoặc lưới mới tô kiểu khác) thì bỏ qua
const MOC = [['vT=uv;', 'vT=uv; vR0=position; vR1=normal; vXe=aXe;'], ['void main()', 'varying vec3 vR0,vR1; varying vec4 vXe; attribute vec4 aXe; ' + HUT + 'void main()'], ['vec4 w=modelMatrix*vec4(transformed,1.);', 'vec4 w=modelMatrix*vec4(transformed,1.); if(uHut.w>0.||uGoc.w>0.) w.xyz=hut(w.xyz,mat3(modelMatrix)*objectNormal);'], ['vN=normalize(mat3(modelMatrix)*objectNormal+vec3(0.,1e-5,0.));', 'vN=normalize(mat3(modelMatrix)*objectNormal+vec3(0.,1e-5,0.)); if(uHut.w>0.||uGoc.w>0.) vN=normalize(hutN);']], MOC_F = [['vec2 b=n3.xy*2.-1.;', 'vec2 b=n3.xy*2.-1.; ' + TO], ['c+=base*n3.z*(1.7', 'c+=uMau*nongVet*(.62+.30*sin(uTime*5.+vR0.y*9.)); c+=base*n3.z*(1.7'], ['void main(){', DAU + 'void main(){'], ['c=mix(c*(1.-.35*uDark)', PHAI + 'c=mix(c*(1.-.35*uDark)']];
const TOC = /^(hair|hs|rib|st[AB]|tuf|top|plume|plm|brd|tk|du\d|tt)/; // tóc, râu, lông, đuôi cáo thì không rách
export const vaDuoc = (F) => !!F.jade && MOC.every(([a]) => F.jade.vertexShader.includes(a)) && MOC_F.every(([a]) => F.jade.fragmentShader.includes(a));
function xeDuoc(F, geo) { // mỗi đỉnh: nằm ở đâu dọc vạt áo (0 gốc, 1 gấu), có thuộc cái đầu không, nằm ở đâu dọc đuôi cáo, và là đuôi thứ mấy
  if (geo.attributes.aXe) return; const pos = geo.attributes.position, J = geo.attributes.skinIndex, W = geo.attributes.skinWeight, names = Object.keys(F.rig.B), R = F.rig.R, hip = F.size.hip, out = new Uint8Array(pos.count * 4), dai = {};
  for (const n of names) { const goc = n.replace(/([A-C])([LR]?)$/, (_, a, s) => 'A' + s); if (/^(hips|spine|chest|neck|head|clav|arm|fore|hand|fi|th|shin|foot|toe|hold|bam|knee|pau|tas)/.test(n) || TOC.test(n) || !R[n]) continue; const o = (dai[goc] ??= { top: -9, bot: 9 }); o.top = Math.max(o.top, R[n].a.y + hip); o.bot = Math.min(o.bot, R[n].b.y + hip); dai[n] = o; }
  for (let i = 0; i < pos.count; i++) { let k = 0, h = 0; for (let c = 0; c < 4; c++) { const n = names[J.getComponent(i, c)], w = W.getComponent(i, c); if (n === 'head') h += w; const o = dai[n]; if (o) k += w * clamp((o.top - pos.getY(i)) / Math.max(0.05, o.top - o.bot)); const d = /^du[AB](\d)$/.exec(n); if (d && w > 0.3 && !out[i * 4 + 2]) { const a = R['duA' + d[1]].a, b = R['duB' + d[1]].b, x = b.x - a.x, y = b.y - a.y, z = b.z - a.z; out[i * 4 + 2] = Math.round((0.06 + 0.94 * clamp(((pos.getX(i) - a.x) * x + (pos.getY(i) - hip - a.y) * y + (pos.getZ(i) - a.z) * z) / (x * x + y * y + z * z))) * 255); out[i * 4 + 3] = Math.round((d[1] / 9) * 255); } } out[i * 4] = Math.round(clamp(k) * 255); out[i * 4 + 1] = Math.round(clamp(h) * 255); }
  geo.setAttribute('aXe', new THREE.BufferAttribute(out, 4, true));
}
// Màu sáng lọt qua kẽ giáp lúc sắp gục
const MAU = { thuy: [0.35, 2.1, 1.9], hoa: [1.5, 0.12, 0.05], ho: [2.2, 0.8, 0.25], giong: [2.3, 0.75, 0.12], son: [1.0, 1.9, 0.4], loi: [0.5, 1.2, 2.6], cao: [2.2, 0.8, 0.2], ly: [0.6, 1.8, 1.9], lac: [2.6, 0.55, 0.06] };
export function khoac(F, id) {
  if (F.vet || !F.live || !vaDuoc(F)) return F; const m = F.jade; for (const [a, b] of MOC) m.vertexShader = m.vertexShader.replace(a, () => b); for (const [a, b] of MOC_F) m.fragmentShader = m.fragmentShader.replace(a, () => b); xeDuoc(F, F.mesh.geometry); 
  F.vet = { uVet: { value: Array.from({ length: N }, () => new THREE.Vector4()) }, uXe: { value: Array.from({ length: N }, () => V(0, 1, 0)) }, uThuong: { value: new THREE.Vector4() }, uCat: { value: new THREE.Vector4(0, 1, 0, 99) }, uHut: { value: new THREE.Vector4(0, 0, 0, 0) }, uTruc: { value: new THREE.Vector4(0, 1, 0, 0) }, uGoc: { value: new THREE.Vector4(0, 0, 0, 0) }, uDoc: { value: V(0, 1, 0) }, uPhai: { value: new THREE.Vector2() }, uMau: { value: V(...(MAU[id] ?? [1, 1, 1])) } }; Object.assign(m.uniforms, F.vet); F.vet.n = 0; if (F.cloakU?.uRach) F.vet.ao = F.cloakU.uRach;
  F.root.traverse((o) => { const c = o.material; if (!F.cloakU || c?.uniforms !== F.cloakU) return; const v = c.vertexShader.replace(/vec4 (\w)=modelMatrix\*vec4\(p,1\.\);/, (a, w) => `${a} if(uHut.w>0.||uGoc.w>0.) ${w}.xyz=hut(${w}.xyz,vec3(0.,1.,0.));`); if (v === c.vertexShader) return; c.vertexShader = v.replace('void main()', () => HUT + 'void main()'); c.fragmentShader = c.fragmentShader.replace('void main()', 'uniform vec2 uPhai; uniform vec4 uHut; void main()').replace(/gl_FragColor=vec4\(([^;]*)\);(?=[^;]*}\s*$)/, (a) => `${a} gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(dot(gl_FragColor.rgb,vec3(.3,.5,.2)))*vec3(.56,.60,.64),uPhai.x*.94); if(uHut.w>0.){ float g=distance(vW,uHut.xyz); if(g<.16) gl_FragColor.rgb=vec3(1.7,.76,.24); }`); for (const k of ['uHut', 'uTruc', 'uGoc', 'uDoc', 'uPhai']) F.cloakU[k] = F.vet[k]; }); // áo choàng là tấm riêng, phải đi theo thân
  return F;
}
export const lanh = (F) => { if (!F.vet) return; F.vet.n = 0; F.vet.uVet.value.forEach((q) => q.set(0, 0, 0, 0)); F.vet.uThuong.value.set(0, 0, 0, 0); if (F.vet.ao) F.vet.ao.value = 0; };
export const giong = (A, B) => { if (!A.vet || !B.vet) return; for (const k of ['uVet', 'uXe', 'uThuong']) A.jade.uniforms[k] = B.vet[k]; }; // hình nhân phải mang đúng vết của người thật, không thì địch nhìn ra
// Chỉ vẽ phần thân nằm dưới mặt phẳng dot(p, xyz) < w, tính trên dáng đứng gốc, mép lem như mực. Dùng cho người được vẽ ra hay bị cuộn vào tranh; không truyền gì là hiện lại đủ
export const cat = (F, x = 0, y = 1, z = 0, w = 99) => F.vet?.uCat.value.set(x, y, z, w);
// Hút người vào điểm p (thế giới), k 0 tới 1. goc, doc: gót và hướng dọc thân lúc này; xoan: chỗ xoắn lan tới đâu. Không truyền gì là trả người về như cũ. Trả về false nếu lưới này chưa có lớp vết thì phim tự thu nhỏ người lại
export const hut = (F, p, k = 0, { truc, vong = 0, goc, doc, xoan = 0 } = {}) => { if (F.mesh) F.mesh.userData.noShade = k > 0 || xoan > 0; const D = F.vet; if (!D) return false; D.uHut.value.set(p?.x ?? 0, p?.y ?? 0, p?.z ?? 0, k); D.uGoc.value.set(goc?.x ?? 0, goc?.y ?? 0, goc?.z ?? 0, xoan); if (truc) { D.uTruc.value.set(truc.x, truc.y, truc.z, vong); D.uDoc.value.copy(doc); } return true; };
export const phai = (F, mau = 0, duoi = 0) => F.vet?.uPhai.value.set(mau, duoi);
// goc: hướng đòn tới so với mặt người trúng (0 là trước mặt). Vết nằm ở phía ấy, nên bị chém sau lưng thì nứt sau lưng
export function dinh(F, goc, dmg, nghieng = Math.random() * PI) {
  const D = F.vet; if (!D) return; const R = F.rig.R, hip = F.size.hip, sx = Math.sin(goc), cz = Math.cos(goc), cho = ['chest', 'chest', 'spine', sx > 0 ? 'armL' : 'armR', sx > 0 ? 'pauL' : 'pauR', sx > 0 ? 'thighL' : 'thighR', 'thighL', 'thighR'].filter((n) => R[n]), b = R[cho[Math.floor(Math.random() * cho.length)]], t = Math.random();
  const p = V().lerpVectors(b.a, b.b, t), day = Math.abs(p.x) < 0.16 ? [0.17, 0.14] : [0.07, 0.07], r = clamp(0.07 + dmg / 900, 0.09, 0.26); p.x += sx * day[0]; p.z += cz * day[1]; p.y += hip;
  let i = D.n < N ? D.n++ : 0, at = D.uVet.value; if (D.n >= N && at[N - 1].w > 0) { let best = 9; at.forEach((q, k) => { const d = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z); if (d < best) { best = d; i = k; } }); p.lerp(V(at[i].x, at[i].y, at[i].z), 0.6); } // hết chỗ thì vết cũ gần nhất toác rộng ra
  at[i].set(p.x, p.y, p.z, clamp(Math.hypot(at[i].w * 0.95, r), 0, 0.34)); D.uXe.value[i].set(cz * Math.cos(nghieng), Math.sin(nghieng), -sx * Math.cos(nghieng)).normalize(); D.uThuong.value.x = 1;
}
// Máu càng thấp thì kẽ nứt càng hừng, vạt áo càng cụt. Áo đã rách thì không lành lại ở hiệp sau
export function yeu(F, hp, dt) { const D = F.vet; if (!D) return; const q = D.uThuong.value, k = 1 - Math.exp(-dt * 3); q.y += (ss(0.42, 0.12, hp) - q.y) * k; q.z = Math.max(q.z, q.z + (ss(0.72, 0.08, hp) - q.z) * k); if (D.ao) D.ao.value = q.z; }

// ---------- Trên sân ----------
const NET_V = 'uniform vec4 uCho; uniform vec2 uXoay; varying vec2 vP; void main(){ vP=position.xy; vec2 p=position.xy*uCho.zw; p=vec2(p.x*uXoay.x-p.y*uXoay.y,p.x*uXoay.y+p.y*uXoay.x)+uCho.xy; gl_Position=vec4(p/30.,0.,1.); }';
// Kênh đỏ: rãnh sâu. Kênh lục: chỗ bị giã nát, xây xát
const NET_F = `precision highp float; ${NOISE} uniform vec4 uCho; uniform float uLoai,uSeed,uDam; varying vec2 vP;
void main(){ vec2 p=vP*uCho.zw; float r=length(vP),R=0.,G=0.;
  if(uLoai<.5){ float x=vP.x,s=x*.5+.5,h=vn(vec2(x*3.+uSeed,uSeed)),tho=min(1.,3.2*sqrt(s)*(1.-s)*(.55+.9*h)),cong=uCho.z*(.05*sin(x*2.+uSeed)-.05*x*x*sign(sin(uSeed*7.))); // vào ngọt, ra kéo đuôi dài: nét thuôn hai đầu, sâu nông theo từng quãng
    float w=uCho.w*tho+.004,d=abs(p.y+cong+.012*(vn(vec2(p.x*9.,uSeed))-.5)); R=smoothstep(w,0.,d)*mix(.45,1.,tho)*smoothstep(1.,.93,abs(x));
    float lech=uCho.w*(1.5+1.2*fract(uSeed*3.)),d2=abs(p.y+cong+lech+.05*x),s2=smoothstep(-.7,-.2,x)*smoothstep(.75,.1,x)*step(.38,vn(vec2(p.x*5.,uSeed+4.))); R=max(R,.42*s2*smoothstep(uCho.w*.42,0.,d2)); G=.16*smoothstep(uCho.w*3.5,0.,abs(p.y+cong))*tho; } // xước mảnh chạy kèm
  else { float a=atan(vP.y,vP.x),bo=.62+.42*(vn(vec2(a*1.6+9.,uSeed))-.5)+.22*(vn(vec2(a*5.+3.,uSeed))-.5); vec2 g=p+.34*(vec2(vn(p*1.9+uSeed),vn(p*1.9+uSeed+31.))-.5)+.12*(vec2(vn(p*5.5+uSeed),vn(p*5.5+17.))-.5); vec3 o=voro(g*mix(1.75,.95,r)+uSeed); float be=(mix(.19,.075,smoothstep(0.,bo,r))*(.25+1.3*vn(p*1.7+uSeed)))*smoothstep(.12,.40,vn(p*1.1+uSeed*2.)+.40*(1.-r)); // kẽ chỗ toác chỗ khép, có đoạn đứt hẳn R=smoothstep(be,be*.2,o.y)*min(1.,be*26.)*smoothstep(bo,bo*.8,r); // vỡ thành mảng, càng sát tâm kẽ càng rộng
    float n=5.+floor(3.*fract(uSeed)),i=a/6.2832*n,k=floor(i),h=h21(vec2(mod(k,n),uSeed)); float lech=(fract(i)-.5-.5*(h-.5)-.30*(vn(vec2(r*4.,h*30.))-.5)-.10*(vn(vec2(r*13.,h*50.))-.5))*6.2832/n*r*uCho.z,dai=.60+.40*h; R=max(R,smoothstep(.11*(1.-r/dai)*(.5+vn(vec2(r*6.,h*9.)))+.008,.0,abs(lech))*step(r,dai)*smoothstep(.15,.3,r));
    G=smoothstep(bo*.95,bo*.25,r+.22*(vn(vP*5.+uSeed)-.5))*(.15+.85*step(.55,o.z)); }
  gl_FragColor=vec4(R*uDam,G*uDam,0.,1.); }`;
// Đoạn mặt sân đọc ảnh vết, chép vào drum.js. trước surface(): đổi hướng mặt; sau: đổi màu theo từng miền
export const SAN = {
  dau: 'uniform sampler2D uVetSan;\n',
  truoc: /* glsl */`vec2 uw=vW.xz/60.+.5,ho=textureLod(uVetSan,uw,0.).rg; float ranh=0.,nat=0.,gai=0.,mieng=0.; if(ho.r+ho.g>.01){ gai=vn(vW.xz*13.)*.55+vn(vW.xz*37.)*.45; mieng=smoothstep(.36,.62,vn(vW.xz*3.1+5.)); ranh=smoothstep(.30,.74,ho.r+.22*(gai-.5)); nat=clamp(ho.g*1.15+.7*(gai-.5)*ho.g,0.,1.); vec2 o=vec2(1.6/${TOUCH ? 1024 : 2048}.,0.); vec2 g=vec2(textureLod(uVetSan,uw+o.xy,0.).r-textureLod(uVetSan,uw-o.xy,0.).r,textureLod(uVetSan,uw+o.yx,0.).r-textureLod(uVetSan,uw-o.yx,0.).r); N=normalize(N+vec3(g.x,0.,g.y)*1.5+vec3(vn(vW.xz*21.)-.5,0.,vn(vW.xz*21.+7.)-.5)*nat*.9); }
`,
  sau: /* glsl */`if(ranh+nat>.01){ float mep=smoothstep(.12,.30,ho.r+.24*(gai-.5))*(1.-ranh),nl=.45+.75*max(dot(N,uL),0.);
            if(t.x<.5){ col=mix(col,(vec3(.115,.060,.038)+vec3(.05,.03,.02)*gai)*nl,nat*.62); col=mix(col,vec3(.86,.47,.17)*nl*(.55+.9*gai),mep*(.34+.56*mieng)); col=mix(col,vec3(.034,.015,.009)*(.4+nl),ranh*.86); } // sơn tróc lộ cốt gỗ, mép còn dính vàng
            else if(t.x<1.5){ col=mix(col,vec3(.40,.37,.33)*nl,nat*.42); col=mix(col,vec3(.96,.93,.87),mep*(.2+.5*mieng)); col=mix(col,vec3(.085,.085,.095),ranh*.80); } // giấy xước tưa xơ trắng, mực ngấm vào rãnh
            else { col=mix(col,vec3(.020,.012,.045)*nl,nat*.7); col+=vec3(.62,.24,.08)*mep*.45; col=mix(col,mix(vec3(.05,.02,.03),vec3(1.55,.62,.16),mieng*(.55+.45*vn(vW.xz*3.+uTime*.6))),ranh*.88); } } // đêm sao nứt ra, bên dưới còn than hồng
`,
};
const NANG = { dagger: 0, soul: 0, fold: 0, doll: 0.5, zap: 0.55, crumble: 0.55, tower: 0.5, gulp: 0.6 };
export function createVet(renderer) {
  const S = TOUCH ? 1024 : 2048, rt = new THREE.WebGLRenderTarget(S, S, { depthBuffer: false, generateMipmaps: false }); rt.texture.colorSpace = THREE.NoColorSpace; VET.value = rt.texture;
  const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: shared({ uCho: { value: new THREE.Vector4() }, uXoay: { value: new THREE.Vector2(1, 0) }, uLoai: { value: 0 }, uSeed: { value: 0 }, uDam: { value: 1 } }), vertexShader: NET_V, fragmentShader: NET_F });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; const scene = new THREE.Scene(); scene.add(quad); const cam = new THREE.Camera(), cho = []; let ban = true;
  const da = []; // chỗ nào đã có hai nhát thì thôi, không để vết chồng thành đống che mất hoa văn
  const net = (loai, x, z, a, b, goc, dam = 1) => { if (loai === 0) { if (da.filter((q) => Math.hypot(q[0] - x, q[1] - z) < 1.4).length > 1) return; da.push([x, z]); dam *= 0.62 + 0.38 * Math.random(); } if (cho.length < 40) cho.push([loai, x, z, a, b, goc, dam, Math.random() * 50]); };
  return {
    rt, scene, cam, net,
    xoa() { cho.length = da.length = 0; ban = true; },
    // Ghi các vết mới vào ảnh, gọi mỗi khung hình
    ghi() {
      if (!ban && !cho.length) return; const cu = renderer.getRenderTarget(), auto = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(rt); if (ban) { const c = new THREE.Color(), k = renderer.getClearAlpha(); renderer.getClearColor(c); renderer.setClearColor(0, 1); renderer.clear(true, false, false); renderer.setClearColor(c, k); ban = false; }
      for (const [loai, x, z, a, b, goc, dam, seed] of cho.splice(0, 6)) { const u = mat.uniforms; u.uLoai.value = loai; u.uCho.value.set(x, z, a, b); u.uXoay.value.set(Math.cos(goc), Math.sin(goc)); u.uDam.value = dam; u.uSeed.value = seed; renderer.render(scene, cam); }
      renderer.setRenderTarget(cu); renderer.autoClear = auto;
    },
    // Việc trong trận để lại vết gì
    on(e, m) {
      const f = e.by != null && m.f[e.by];
      if (e.t === 'slash' && e.y < 0.5 && f.id !== 'cao') { const yaw = f.yaw + PI, dx = Math.sin(yaw), dz = Math.cos(yaw), q = e.n === 3 ? 2.1 : 1.9, a = Math.atan2(dz, dx); if (e.n === 3) net(0, e.x + dx * q, e.z + dz * q, 1.5 + 0.5 * Math.random(), 0.092, a + (Math.random() - 0.5) * 0.3, 1); else if (Math.random() < 0.4) net(0, e.x + dx * q, e.z + dz * q, 1.0 + 0.5 * Math.random(), 0.066, a + PI / 2 + (Math.random() - 0.5), 0.85); }
      else if (e.t === 'land' && (e.y ?? 0) < 0.6) { const k = NANG[e.kind] ?? 0.85, r = Math.min(4.6, (e.r ?? 2) * 0.95); if (k) net(1, e.x, e.z, r, r, Math.random() * 6, k); }
      else if (e.t === 'fire' && 'zxcvf'.includes(e.key) && e.y < 0.5 && f.id !== 'cao' && Math.random() < 0.6) { const yaw = f.yaw + PI, dx = Math.sin(yaw), dz = Math.cos(yaw); net(0, e.x + dx * 2.2, e.z + dz * 2.2, 1.7, 0.08, Math.atan2(dz, dx) + (Math.random() - 0.5) * 0.7, 0.9); }
      else if (e.t === 'hit' && e.capped) { const d = m.f[e.to ?? 1 - e.by], v = Math.hypot(d.vx, d.vz) || 1; net(0, e.x + (d.vx / v) * 2.6, e.z + (d.vz / v) * 2.6, 2.4, 0.13, Math.atan2(d.vz, d.vx), 0.8); } // văng xa thì cày một vệt dài
      else if (e.t === 'cut' && e.id !== 'mount') { const d = m.f[1 - e.by]; net(1, d.x, d.z, 4.4, 4.4, 0, 1); }
    },
  };
}
