import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NOISE, shared } from './glsl.js';
import { ball, both, foil, hull, sew, spline } from './beasts.js';

// Tranh sống dậy của Họa Sư: hổ theo tranh Hàng Trống, trúc, hạc, rồng cuộn. Đầu hướng +z, lưng +y, đơn vị là mét
const BODY = 0, FLAME = 1, BONE = 2, RED = 3, EYE = 4, WING = 5, LEAF = 6, DARK = 7, KIND = { tiger: 0, crane: 1, bamboo: 2, dragon: 3, head: 4, serpent: 5 };
export const BENDS = 40; // số điểm nhiều nhất trên thân rồng bay: 2,4 giây, bốn nhịp một điểm
const TAU = Math.PI * 2, { sin, cos, max, min, hypot } = Math, STALKS = 12, TWIST = TAU * 1.55, THIN = 0.42;

// Ống chạy theo các điểm [x, y, z, bán kính]. side: ống vươn ngang (sừng, râu) thì lấy trục khác làm mốc để khỏi xoắn
export const tube = (st, part = BODY, side = false, nu = 10, nv = 26) => { const P = spline(st); return sew(nu, nv, part, (u, v) => {
  const [x, y, z, r] = P(v), a = P(max(0, v - 0.02)), b = P(min(1, v + 0.02)), l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, T = [0, 1, 2].map((i) => (b[i] - a[i]) / l), k = side ? T[1] : T[0];
  const B = (side ? [-k * T[0], 1 - k * T[1], -k * T[2]] : [1 - k * T[0], -k * T[1], -k * T[2]]), m = hypot(...B) || 1; B.forEach((_, i) => (B[i] /= m)); const N = [T[1] * B[2] - T[2] * B[1], T[2] * B[0] - T[0] * B[2], T[0] * B[1] - T[1] * B[0]], c = cos(u * TAU) * max(0, r), s = sin(u * TAU) * max(0, r);
  return [x + N[0] * c + B[0] * s, y + N[1] * c + B[1] * s, z + N[2] * c + B[2] * s]; }); };
export const pair = (st, part, side) => [1, -1].map((s) => tube(st.map(([x, ...q]) => [x * s, ...q]), part, side)), sheet = (part, at, nu = 10, nv = 18) => sew(nu, nv, part, at, false);

const grow = (list, k, [x, y, z]) => list.map((g) => g.translate(-x, -y, -z).scale(k, k, k).translate(x, y, z));

const MAKE = {
  // Đang vồ: hai chân trước vươn hết cỡ, chân sau đạp duỗi, đuôi cong
  tiger: () => [
    hull([[1.0, 0.3, 0.2, 0.2, 0.24], [0.8, 0.24, 0.31, 0.31, 0.36], [0.45, 0.12, 0.37, 0.36, 0.42], [0, 0.07, 0.31, 0.29, 0.33], [-0.5, 0.09, 0.27, 0.27, 0.24], [-0.95, 0.07, 0.31, 0.32, 0.30], [-1.28, 0.02, 0.17, 0.19, 0.18], [-1.4, 0, 0, 0, 0]]),
    ...grow([hull([[1.96, 0.38, 0, 0, 0], [1.92, 0.38, 0.14, 0.09, 0.06], [1.76, 0.41, 0.20, 0.13, 0.07], [1.54, 0.46, 0.31, 0.25, 0.11], [1.28, 0.46, 0.36, 0.33, 0.25], [1.02, 0.4, 0.33, 0.31, 0.3], [0.78, 0.32, 0.2, 0.2, 0.2]]),
    hull([[1.76, 0.06, 0, 0, 0], [1.7, 0.06, 0.12, 0.03, 0.06], [1.46, 0.13, 0.18, 0.04, 0.09], [1.18, 0.23, 0.22, 0.06, 0.13], [1.0, 0.3, 0, 0, 0]], BODY, 20, 14), hull([[1.74, 0.23, 0, 0, 0], [1.56, 0.24, 0.16, 0.1, 0.1], [1.22, 0.3, 0.2, 0.1, 0.1], [1.0, 0.34, 0, 0, 0]], RED, 16, 12),
    ...pair([[0.11, 0.36, 1.8, 0.035], [0.11, 0.25, 1.83, 0.022], [0.10, 0.15, 1.81, 0]], BONE), ...pair([[0.09, 0.08, 1.64, 0.03], [0.09, 0.18, 1.67, 0.018], [0.09, 0.25, 1.66, 0]], BONE), ...both([[0.22, 0.66, 1.16, 0.24, 0.12], [0.29, 0.8, 1.13, 0.2, 0.09], [0.33, 0.9, 1.1, 0, 0]], BODY), ...ball(0.2, 0.6, 1.62, 0.055)], 1.4, [0, 0.3, 0.95]),
    ...pair([[0.26, 0.05, 0.6, 0.2], [0.33, -0.2, 0.92, 0.16], [0.37, -0.18, 1.4, 0.105], [0.40, -0.04, 1.8, 0.095], [0.41, 0.02, 1.98, 0.14], [0.41, 0.0, 2.14, 0.11], [0.41, -0.02, 2.2, 0]]), ...[-0.08, 0, 0.08].flatMap((d) => pair([[0.41 + d, 0.03, 2.12, 0.03], [0.41 + d * 1.2, 0.0, 2.27, 0.02], [0.41 + d * 1.2, -0.1, 2.33, 0]], BONE)),
    ...pair([[0.2, 0.0, -0.85, 0.24], [0.3, -0.26, -1.12, 0.19], [0.31, -0.34, -1.55, 0.10], [0.31, -0.3, -1.95, 0.075], [0.31, -0.42, -2.18, 0.11], [0.31, -0.5, -2.34, 0.07], [0.31, -0.53, -2.4, 0]]),
    tube([[0, 0.1, -1.22, 0.1], [0, 0.24, -1.62, 0.085], [0.05, 0.56, -1.92, 0.08], [0.02, 0.88, -2.12, 0.08], [-0.08, 0.92, -2.4, 0.09], [-0.1, 0.76, -2.56, 0]]),
  ],
  // Hạc đỉnh son: cổ và mép cánh đen, thân trắng
  crane: () => [
    hull([[0.72, 0.1, 0, 0, 0], [0.62, 0.08, 0.1, 0.1, 0.1], [0.3, 0.02, 0.2, 0.17, 0.21], [-0.15, 0, 0.21, 0.17, 0.2], [-0.6, 0.03, 0.12, 0.1, 0.1], [-0.92, 0.05, 0, 0, 0]]),
    tube([[0, 0.06, 0.55, 0.12], [0, 0.22, 0.86, 0.075], [0, 0.24, 1.2, 0.055], [0, 0.3, 1.5, 0.055], [0, 0.31, 1.6, 0.05]], DARK), hull([[1.86, 0.31, 0, 0, 0], [1.8, 0.31, 0.045, 0.045, 0.04], [1.66, 0.33, 0.075, 0.075, 0.06], [1.5, 0.31, 0.05, 0.05, 0.05], [1.42, 0.29, 0, 0, 0]], BODY, 14, 14), hull([[1.8, 0.37, 0, 0, 0], [1.72, 0.39, 0.055, 0.035, 0.02], [1.6, 0.38, 0.05, 0.03, 0.02], [1.52, 0.36, 0, 0, 0]], RED, 12, 8), tube([[0, 0.31, 1.82, 0.03], [0, 0.29, 2.05, 0.02], [0, 0.25, 2.3, 0]], BONE), ...ball(0.068, 0.345, 1.72, 0.014),
    ...pair([[0.07, -0.1, -0.45, 0.035], [0.08, -0.1, -1.1, 0.022], [0.08, -0.16, -1.7, 0.022], [0.09, -0.22, -1.95, 0]], DARK), sheet(DARK, (u, v) => { const a = (u - 0.5) * 1.3; return [sin(a) * v * 0.55, 0.06 + 0.05 * cos(a * 2), -0.6 - cos(a) * v * 0.62]; }),
    ...[1, -1].map((s) => sheet(WING, (u, v) => { const lead = 0.22 + 0.34 * sin(v * 2.3) - 0.62 * v * v, chord = 0.72 * (1 - 0.22 * v) + 0.16 * sin(v * 3.14); return [s * (0.1 + v * 1.95), 0.1 + 0.07 * sin(u * 3.14), lead - u * chord]; }, 12, 28)),
  ],
  // Khóm trúc: x vòng quanh thân, y dọc thân, z là số thứ tự; lá thì phần lẻ của z là số lá. Dáng tính trong shader
  bamboo: () => Array.from({ length: STALKS }, (_, i) => [sew(7, 34, BODY, (u, v) => [u, v, i], false), ...Array.from({ length: 7 }, (_, j) => sheet(LEAF, (u, v) => [u, v, i + (j + 1) / 16], 2, 5))]).flat(),
  // Thân rồng: ống dài kèm dải vây lửa trên sống lưng, uốn theo coil() trong shader
  dragon: () => [sew(14, 220, BODY, (u, v) => [u, v, 0], false), sheet(FLAME, (u, v) => [u, v, 0], 3, 220)],
  head: () => [
    hull([[1.3, 0.1, 0, 0, 0], [1.24, 0.12, 0.15, 0.12, 0.05], [1.0, 0.08, 0.2, 0.13, 0.07], [0.68, 0.11, 0.23, 0.17, 0.08], [0.3, 0.18, 0.34, 0.31, 0.17], [-0.1, 0.12, 0.37, 0.32, 0.32], [-0.5, 0, 0.31, 0.3, 0.3], [-0.9, -0.06, 0.25, 0.25, 0.25]]),
    hull([[1.06, -0.3, 0, 0, 0], [0.98, -0.3, 0.12, 0.04, 0.06], [0.62, -0.22, 0.17, 0.05, 0.1], [0.2, -0.08, 0.23, 0.08, 0.16], [-0.1, 0, 0, 0, 0]], BODY, 20, 16), hull([[1.0, -0.1, 0, 0, 0], [0.75, -0.08, 0.15, 0.09, 0.1], [0.25, 0.02, 0.22, 0.1, 0.1], [0, 0.06, 0, 0, 0]], RED, 16, 12),
    foil([[0, 0.2, 1.08, 0.34, 0.09], [0, 0.46, 1.2, 0.28, 0.06], [0, 0.74, 1.1, 0.18, 0.04], [0, 0.94, 0.9, 0, 0]], FLAME), foil([[0, -0.32, 0.72, 0.3, 0.07], [0, -0.58, 0.6, 0.22, 0.04], [0, -0.82, 0.36, 0, 0]], FLAME), // mào lửa trên mũi kiểu rồng thời Lý, và chòm râu
    ...pair([[0.17, 0.42, 0.05, 0.06], [0.28, 0.72, -0.28, 0.05], [0.32, 0.9, -0.72, 0.035], [0.46, 1.12, -1.08, 0]], BONE), ...pair([[0.3, 0.76, -0.4, 0.03], [0.44, 0.96, -0.36, 0.02], [0.52, 1.12, -0.42, 0]], BONE),
    ...pair([[0.14, 0.12, 1.16, 0.03], [0.6, 0.3, 1.35, 0.024], [1.05, 0.16, 0.95, 0.018], [1.3, 0.3, 0.4, 0.01], [1.6, 0.18, 0.05, 0]], BONE, true), ...pair([[0.2, 0.02, 0.98, 0], [0.17, -0.06, 0.98, 0.028], [0.17, -0.2, 1.0, 0]], BONE),
    ...[[0.28, 0.32, 0.6], [0.4, 0.1, 0.75], [0.38, -0.14, 0.7], [0.2, -0.3, 0.55]].flatMap(([x, y, l]) => both([[x * 0.8, y, -0.2, 0.36, 0.07], [x * 1.45, y * 1.35, -0.2 - l * 0.6, 0.26, 0.05], [x * 1.55, y * 1.5 + 0.1, -0.3 - l * 1.3, 0.13, 0.03], [x * 1.8, y * 1.5 + 0.28, -0.3 - l * 1.8, 0, 0]], FLAME)), foil([[0, 0.38, -0.05, 0.5, 0.06], [0, 0.66, -0.4, 0.34, 0.04], [0, 0.86, -0.9, 0, 0]], FLAME), ...ball(0.225, 0.3, 0.52, 0.075),
  ],
};
const GEO = {}, geo = (k) => (k === 'serpent' ? geo('dragon') : GEO[k] ??= mergeGeometries(MAKE[k]())); // rồng bay dùng chung lưới với rồng cuộn, chỉ khác đường uốn

const VERT = NOISE + /* glsl */`
uniform float uTime,uT,uQ,uR,uH,uTurn,uSeed; uniform int uK; attribute float aM; varying vec3 vW,vN,vP; varying vec2 vT; varying float vM;
#ifdef PATH
uniform vec3 uPath[${BENDS}]; uniform float uN;
vec3 way(float s){ float x=clamp(s,0.,1.)*(uN-1.); int i=int(min(floor(x),uN-2.)),e=int(uN)-1; float f=x-float(i); vec3 a=uPath[max(i-1,0)],b=uPath[i],c=uPath[i+1],d=uPath[min(i+2,e)]; // thân đi đúng đường đầu rồng đã bay, uốn lượn thêm một chút
  vec3 p=.5*(2.*b+(c-a)*f+(2.*a-5.*b+4.*c-d)*f*f+(3.*b-a-3.*c+d)*f*f*f); float k=.16*smoothstep(0.,2.,x)*smoothstep(uN-1.,uN-4.,x); return p+vec3(sin(x*1.5-uT*7.),1.5*sin(x*1.15-uT*6.+1.),cos(x*1.7-uT*7.))*k; }
#endif
vec3 coil(float s){ float a=uTurn+s*${TWIST.toFixed(4)},l=min(uH,1.),r=uR*(1.-${THIN}*s)+.10*l*sin(s*22.-uT*9.); return vec3(cos(a)*r,.10+uH*s+l*.20*sin(s*15.-uT*8.),sin(a)*r); }
void main(){ vec3 p=position,n=normal; vM=aM; vT=uv; vP=position; int m=int(aM+.5);
  if(uK==0){ float c=.05*uQ; p.y-=c*p.z*p.z; n=normalize(n+vec3(0.,0.,2.*c*p.z*n.y)); p.x+=.10*sin(p.z*1.3+uT*9.)*smoothstep(.6,-2.6,p.z); }
  else if(uK==1){ if(m==${WING}){ float s=sign(p.x),d=abs(p.x)-.1,i=min(d,.8),o=max(d-.8,0.),a=.16+.78*sin(uT*17.),b=a+.62*sin(uT*17.-1.1); p.x=s*(.1+i*cos(a)+o*cos(b)); p.y+=i*sin(a)+o*sin(b); n=vec3(-s*sin(mix(a,b,step(.8,d))),cos(mix(a,b,step(.8,d))),.12); } else p.y+=.05*sin(uT*17.+2.8); }
  else if(uK==2){ float i=floor(position.z+.01),j=(position.z-i)*16.,h=h21(vec2(i+.5,floor(uSeed*50.))),k=h21(vec2(i+7.5,floor(uSeed*50.))),an=i*2.39996+uSeed,rr=uR*.84*sqrt((i+.4)/${STALKS}.),up=clamp(uQ*2.2-h*.55,0.,1.); up=up*(2.-up)*(1.+.12*sin(up*3.1416)); vec3 out3=vec3(cos(an),0.,sin(an));
    float H=(2.6+1.9*k)*uH*up,L=.11+.05*h; vec3 root=out3*rr; float s=m==${LEAF}?.38+.60*fract(j*.38+h):position.y; float sw=.06*sin(uTime*1.7+i*1.9); vec3 c=root+vec3(0.,H*s,0.)+out3*(.10+.34*k+sw)*H*s*s*.5; c.y-=.12;
    if(m==${LEAF}){ float la=an+j*2.4+h*6.,w=sin(3.1416*pow(position.y,.7))*.15*(.5+.5*uH),l=(.85+.4*k)*up*(.45+.55*uH); vec3 d=vec3(cos(la),0.,sin(la)),q=vec3(-d.z,0.,d.x); p=c+d*l*position.y+q*(position.x-.5)*2.*w+vec3(0.,.16*position.y-.44*position.y*position.y,0.)*l; n=normalize(vec3(0.,1.,0.)+d*.5+q*(position.x-.5)); }
    else { float a=position.x*6.2832,nd=fract(s*9.),r=L*(1.-.35*s)*(1.+.22*exp(-min(nd,1.-nd)*26.))*smoothstep(1.,.86,s); n=vec3(cos(a),0.,sin(a)); p=c+n*r; }
    vP=vec3(s*9.,i,h); }
  else if(uK==3){ float s=position.y; vec3 c=coil(s),T=normalize(coil(s+.004)-coil(s-.004)),B=normalize(cross(vec3(0.,1.,0.),T)),N=cross(T,B); float w=.56*smoothstep(0.,.34,s)*(1.-.26*smoothstep(.86,1.,s))+.015;
    if(m==${FLAME}){ float j=fract(s*46.); p=c+N*(w*.8+position.x*(.20+.56*(1.-j)*smoothstep(0.,.25,s)))-T*position.x*.24; n=B; } else { float a=position.x*6.2832; n=N*cos(a)+B*sin(a); p=c+n*w; } vP=vec3(s*46.,0.,0.); }
#ifdef PATH
  { float s=position.y,x=s*(uN-1.); vec3 c=way(s),T=normalize(way(s+.006)-way(s-.006)+vec3(1e-5,0.,0.)),B=normalize(cross(vec3(0.,1.,0.),T)+vec3(0.,0.,1e-5)),N=cross(T,B); float w=.44*smoothstep(-.3,7.,x)*(1.-.24*smoothstep(uN-5.,uN-1.,x))+.02;
    if(m==${FLAME}){ float j=fract(x*1.35); p=c+N*(w*.8+position.x*(.16+.44*(1.-j)*smoothstep(0.,6.,x)))-T*position.x*.22; n=B; } else { float a=position.x*6.2832; n=N*cos(a)+B*sin(a); p=c+n*w; } vP=vec3(x*1.35,0.,0.); }
#endif
  vec4 w4=modelMatrix*vec4(p,1.); vW=w4.xyz; vN=mat3(modelMatrix)*n; gl_Position=projectionMatrix*viewMatrix*w4; }`;
const FRAG = NOISE + /* glsl */`
uniform float uTime,uFoe,uFade,uSeed,uAlt,uEye,uDraw; uniform vec3 uL; uniform int uK; varying vec3 vW,vN,vP; varying vec2 vT; varying float vM;
const vec3 INK=vec3(.010,.012,.018),PAPER=vec3(1.02,.94,.78),SON=vec3(.86,.060,.026),FOE=vec3(1.75,.30,.78);
void main(){
  float near=uK==1||uK==2?smoothstep(3.,5.6,distance(vW,cameraPosition)):smoothstep(1.,3.2,distance(vW,cameraPosition)); if(h21(floor(gl_FragCoord.xy))>near) discard; // sát ống kính thì tan ra
  float n1=fbm3(vP.zx*2.3+vP.y*1.6+uSeed),left=uFade-n1*1.1; if(left<0.||(uK==3&&vT.y>uDraw)) discard;
  vec3 V=normalize(cameraPosition-vW),N=normalize(vN); if(dot(N,V)<0.) N=-N; float nv=clamp(dot(N,V),0.,1.),fr=pow(1.-nv,2.5),lam=clamp(.5+.5*dot(N,uL)+.30*(n1-.45),0.,1.); int m=int(vM+.5); float be=1.-abs(vT.x*2.-1.);
  vec3 paper=mix(vec3(.17,.18,.21),PAPER,smoothstep(.12,.72,lam)),ink=INK+vec3(.075,.085,.11)*lam*lam*(.6+.8*n1),c=paper; float dark=0.; // dark: 1 là mảng mực, 0 là mảng giấy
  if(m==${BODY}){
    if(uK==0){ float st=vP.z*2.5+.30*be+1.1*vn(vP.zx*vec2(1.3,1.8)+uSeed),i=floor(st),f=abs(abs(fract(st)-.5)-.13),w=.085*(1.-smoothstep(.35+.35*h21(vec2(i,3.)),1.,be))*(.55+.9*vn(vP.xz*4.+i*3.)); dark=smoothstep(w,w-.035,f)*step(.004,w); if(uAlt>.5) dark=1.-dark; else c=paper; }
    else if(uK==1) dark=0.;
    else if(uK==2){ float nd=fract(vP.x); c=mix(vec3(.010,.028,.016),vec3(.34,.52,.22),smoothstep(.25,.95,lam+.12*sin(vT.x*40.)))*(.8+.4*vP.z); c=mix(c,INK,smoothstep(.07,.03,min(nd,1.-nd))); c+=PAPER*smoothstep(.05,.02,abs(nd-.10))*.35; }
    else { vec2 q=uK==3||uK==5?vec2(vT.x*12.,vP.x*2.4):vec2(vT.x*12.,vP.z*7.); q.x+=step(1.,mod(q.y,2.))*.5; vec2 f=vec2(fract(q.x)-.5,fract(q.y)); float sc=smoothstep(.07,.0,abs(length(f*vec2(1.,.62))-.46)),bel=smoothstep(.60,.64,be); float bars=smoothstep(.16,.06,abs(fract(q.y*1.5)-.5)); dark=mix(.98-sc*.55,bars*.8,bel); }
    if(uK!=2){ c=mix(paper,ink,dark); }
  } else if(m==${FLAME}){ float e=uK==3||uK==5?vT.x:vT.y; c=mix(SON*.55,SON*1.5,lam)+vec3(1.3,.55,.12)*smoothstep(.55,1.,e)*.8; c=mix(c,INK,smoothstep(.35,.0,e)*.45); }
  else if(m==${BONE}) c=mix(vec3(.30,.24,.16),vec3(1.1,.94,.66),lam);
  else if(m==${RED}) c=SON*(.45+.8*lam);
  else if(m==${EYE}){ c=uK==1?INK:mix(PAPER,vec3(4.2,.42,.10),uEye); if(uK==0) c=vec3(3.,1.15,.12)*(1.-.9*smoothstep(.86,.93,nv)); }
  else if(m==${WING}){ float f=vT.y*15.,g=abs(fract(f)-.5),tip=.78+.22*smoothstep(.5,.0,g); if(vT.x>tip) discard; dark=smoothstep(.50,.60,vT.x+.35*vT.y*vT.y+.06*sin(f)); c=mix(paper,ink,dark); c=mix(c,INK*2.+.12,smoothstep(.42,.5,g)*step(.28,vT.x)*(1.-dark)*.7); c+=PAPER*smoothstep(.44,.5,g)*dark*.22; }
  else if(m==${LEAF}){ c=mix(vec3(.008,.022,.012),vec3(.16,.32,.11),lam)*(.7+.6*vP.z); c+=vec3(.5,.6,.3)*smoothstep(.10,.02,abs(vT.x-.5))*.25; }
  else c=ink*1.4;
  if(m!=${EYE}&&uK!=2){ c=mix(c,INK,smoothstep(.36,.20,nv)*(1.-dark)*.85); c+=(uFoe>.5?FOE*.9:mix(PAPER,vec3(1.3,.5,.2),.25)*.75)*fr*mix(.30+uFoe,1.,dark); } // mảng giấy viền mực, mảng mực viền giấy, nên nền nào cũng nổi
  if(uK==2) c+=uFoe>.5?FOE*fr*.32:vec3(0.);
  if(uK==5) c=mix(c,vec3(3.2,.62,.12),uEye*smoothstep(.62,.30,n1+.25*sin(vP.x*2.+uTime*30.))); // điểm mắt xong, cả thân nung đỏ trước khi nổ
  c=mix(m==${WING}?PAPER:INK,c,smoothstep(0.,.10,left+step(1.,uFade)));
  if(uK==3&&uDraw<1.) c=mix(c,vec3(2.4,.5,.12),smoothstep(.035,.0,uDraw-vT.y)); // đầu bút đang vẽ tới đâu thì mực còn ướt tới đó
  gl_FragColor=vec4(c,1.); }`;

export function inked(kind, { foe = false, r = 1, alt = 0 } = {}) {
  const v = (value) => ({ value }), o = new THREE.Mesh(geo(kind), new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: VERT, fragmentShader: FRAG, defines: kind === 'serpent' ? { PATH: 1 } : {},
    uniforms: shared({ ...(kind === 'serpent' && { uPath: v(Array.from({ length: BENDS }, () => new THREE.Vector3())), uN: v(2) }), uK: v(KIND[kind]), uT: v(0), uQ: v(0), uR: v(r), uH: v(1), uTurn: v(0), uDraw: v(1), uAlt: v(alt), uEye: v(0), uFoe: v(foe ? 1 : 0), uFade: v(1), uSeed: v(Math.random() * 9) }) }));
  o.frustumCulled = false; return o;
}
