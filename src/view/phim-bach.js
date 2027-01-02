// Bầy Bạch Hồ, phim chiêu cuối của Hồ Ly Tinh mặc Bạch Hồ: đúng đòn phản và đúng nhịp của phim thường (phim-ly.js), nhưng đầm sương thành hồ băng đêm tuyết rơi dưới cực quang, chín phân thân là chín cáo tuyết, cú bổ cuối dựng cả một rừng gai băng
import { buildLake } from './phim-ly.js';
import { V } from './phim.js';

// Từng đoạn màu trong shader của phim thường và đoạn thay. Đoạn nào không còn trong phim thường thì báo ngay lúc dựng phim
const CANH = [
  ['vec3(.018,.105,.130),vec3(.006,.012,.040)', 'vec3(.050,.105,.215),vec3(.006,.010,.045)'],
  ['c+=vec3(.050,.170,.180)*exp(-abs(y-.05)*7.)', '{ vec2 h=vec2(cos(az),sin(az)); float m2=smoothstep(.42,.80,vn(h*2.6+.8*vn(h*4.+uTime*.16)+uTime*.05))*smoothstep(.02,.16,y)*exp(-max(y-.16,0.)*4.2),tia=.55+.45*vn(h*26.+uTime*.3); c+=mix(vec3(.04,.62,.50),vec3(.30,.20,.85),smoothstep(.12,.55,y))*m2*tia*.75; } c+=vec3(.070,.150,.300)*exp(-abs(y-.05)*7.)'], // cực quang
  ['vec3(.98,.50,.17),vec3(.74,.24,.07)', 'vec3(.78,.92,1.12),vec3(.40,.58,.90)'], ['vec3(.42,.17,.07)', 'vec3(.13,.26,.50)'], ['vec3(.003,.012,.020)', 'vec3(.020,.035,.080)'],
  ['c=mix(c,vec3(.035,.150,.170),smoothstep(6.,60.,D)*.5);', 'c=mix(c,vec3(.07,.15,.30),smoothstep(6.,60.,D)*.5); { float nu=smoothstep(.045,.0,voro(g*.30).y)+.5*smoothstep(.05,.0,voro(g*.83+7.).y); c+=vec3(.22,.48,.90)*nu*exp(-D*.07)*.55; c=mix(c,vec3(.22,.32,.52)*(.6+.6*a),smoothstep(.50,.72,fbm3(g*.17+3.))*.75); }'], // mặt băng nứt, chỗ phủ tuyết
  ['vec3(.25,.55,.60)*gl', 'vec3(.30,.55,.90)*gl'], ['vec3(.14,.55,.58)', 'vec3(.16,.45,.95)'], ['vec3(.12,.46,.52)', 'vec3(.16,.42,.85)'], ['vec3(.80,.52,.24),vec3(.030,.008,.050)', 'vec3(.78,.90,1.02),vec3(.018,.035,.120)'],
  ['  return vec4(c,1.); }', '  if(uVa<.5) for(int i=0;i<3;i++){ float f=float(i),k=11.-2.6*f; vec2 q=vec2(az*k,d.y*k+uTime*(1.1+.5*f))+vec2(.25*sin(uTime*.9+f*2.),0.),j=floor(q); float h=h21(j+f*17.); c+=vec3(.55,.72,.95)*smoothstep(.075,.02,length(fract(q)-.5-.34*(vec2(h,h21(j+9.))-.5)))*step(.58,h)*.6; }\n  return vec4(c,1.); }'], // tuyết rơi
];
const MA = [['vec3(.35,1.9,1.8)', 'vec3(.45,1.35,2.3)'], ['vec3(.12,.80,.78)', 'vec3(.14,.50,1.10)']];
const doi = (s) => { for (const [a, b] of s.startsWith('uniform vec3 uCamP') ? CANH : MA) { if (!s.includes(a)) throw new Error('phim thường đã đổi: ' + a.slice(0, 40)); s = s.replace(a, () => b); } return s; };

export const buildBach = (o) => buildLake(o, { bo: 'ly-bach', doi, loe: [0.28, 0.75, 1.5], nut: [0.22, 0.75, 1.8], suong: [0.24, 0.34, 0.52], them(C, { HIT }) {
  const k = C.fx.kit('ly-bach'), e = () => ({ x: C.E.x, y: 0, z: C.E.z }), a = V();
  C.cue(HIT, () => { const p = e(), sau = C.mine ? 1 : -1, xa = (L) => L.filter((q) => a.set(q.x - p.x, 0, q.z - p.z).dot(C.r) * sau > 0.5); k.bong(false, p, 8.5, { life: 2.2, nhanh: 0.5 }); k.gai(false, xa([...k.vong(p, 9, 2.7, 1.9, { nga: 0.8, rr: 0.11 }), ...k.vong(p, 13, 4.2, 1.6, { t: 0.05, lech: 0.3, nga: 0.9 }), ...k.vong(p, 15, 5.9, 1.1, { t: 0.10, nga: 1 })]), { life: 1.15 }); k.vo(false, [p.x, 0.8, p.z], 20, { cao: [3, 9], out: [3, 9], r: [0.05, 0.15] }); k.tuyet(70, [p.x, 1, p.z], { v: [0, 7, 0], speed: [2, 10], life: [0.8, 1.6] }); });
} });
