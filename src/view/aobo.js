// Người mặc trang phục: mỗi bộ dùng nguyên khớp, cỡ người và chỗ nắm của tướng gốc, chỉ khác lưới, ảnh da và những thứ động gắn thêm (lửa, quầng sáng, áo choàng)
import * as THREE from 'three';
import { NOISE, shared } from './glsl.js';
import { cape, choangDem } from './figures.js';
import { figure, stroke } from './heroes.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const doiChu = (s, ...C) => C.reduce((q, [a, b]) => { if (!q.includes(a)) throw new Error('thiếu: ' + a.slice(0, 40)); return q.replace(a, b); }, s); // đổi vài câu trong shader có sẵn

// Gắn một vật vào khớp của lưới da: at tính theo tư thế đứng lúc nặn. Khớp đi đâu vật theo đó
function gan(F, bone, obj, x, y, z) {
  const b = F.rig.skel.bones[F.ten.indexOf(bone)], off = new THREE.Matrix4().makeTranslation(x, y, z), inv = F.rig.skel.boneInverses[F.ten.indexOf(bone)], was = F.drape; obj.matrixAutoUpdate = false; obj.userData.noShade = true; obj.frustumCulled = false; F.body.add(obj);
  F.drape = (P) => { was(P); obj.matrix.copy(b.matrix).multiply(inv).multiply(off); }; return obj;
}
// Ngọn lửa luôn quay mặt về máy quay, đứng thẳng dù người nghiêng. c: ba màu nguội, nóng, rất nóng
const LUA_V = 'uniform vec2 uC; varying vec2 vT; void main(){ vT=uv; vec3 o=(modelMatrix*vec4(0.,0.,0.,1.)).xyz; vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0])); gl_Position=projectionMatrix*viewMatrix*vec4(o+r*position.x*uC.x+vec3(0.,1.,0.)*(position.y+.5)*uC.y,1.); }';
const LUA_F = NOISE + 'uniform float uTime,uInk,uS; uniform vec3 uA,uB,uD; varying vec2 vT; void main(){ vec2 q=vec2((vT.x-.5)*2.,vT.y); q.x+=.22*sin(q.y*5.-uTime*6.+uS)*q.y; float n=fbm3(vec2(q.x*2.1+uS,q.y*1.9-uTime*1.9)),e=fbm3(vec2(q.x*5.+uS,q.y*3.6-uTime*3.4)); float k=(1.-abs(q.x)*(1.05+.9*q.y))*smoothstep(0.,.10,q.y)*1.25-q.y*1.05+1.05*(n-.5)+.55*(e-.5); if(k<.10) discard; vec3 c=mix(mix(uA,uB,smoothstep(.10,.42,k)),uD,smoothstep(.42,.95,k)); gl_FragColor=vec4(c*(1.-uInk),1.); }';
const lua = (w, h, [a, b, d] = [[0.55, 0.05, 0.01], [2.0, 0.42, 0.03], [3.0, 1.7, 0.4]]) => new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: shared({ uC: { value: new THREE.Vector2(w, h) }, uS: { value: Math.random() * 9 }, uA: { value: new THREE.Vector3(...a) }, uB: { value: new THREE.Vector3(...b) }, uD: { value: new THREE.Vector3(...d) } }), vertexShader: LUA_V, fragmentShader: LUA_F }));

// Sơn Tinh mặc Hỏa Diệm Sơn: dung nham chảy trong khe giáp, miệng núi lửa trên đầu và hai vai phun lửa, áo choàng là dung nham nguội dở
export function hoaDiemSon(body, map) {
  const F = figure({ hip: 1.0, neck: 0.68, shoulder: 0.285, shoulderY: 0.54, upper: 0.31, fore: 0.28, thigh: 0.47, shin: 0.46 }, body, map, { LAVA: 1 }); F.ten = body.bones; const cloakU = cape(F.torso, 0.6, 0.58, 1.50, 1.38, 4); F.torso.children.at(-1).userData.noShade = true;
  gan(F, 'head', lua(0.17, 0.36), 0, 2.085, 0); gan(F, 'pauL', lua(0.17, 0.30), 0.35, 1.745, -0.008); gan(F, 'pauR', lua(0.17, 0.30), -0.35, 1.745, -0.008); return Object.assign(F, { cloakU, grip: [-0.62, 0.42], name: 'son', bo: 'son-lua' });
}
// Thánh Gióng mặc Tre Ngà: mạch nhựa vàng chảy trong nan tre; lên ngựa thì tóc và lưng bùng lửa ngọc thay cho lửa đỏ
export function treNga(body, map) {
  const F = figure({ hip: 1.03, neck: 0.7, shoulder: 0.3, shoulderY: 0.56, upper: 0.32, fore: 0.28, thigh: 0.48, shin: 0.48 }, body, map, { TRE: 1 }); F.ten = body.bones; const cloakU = cape(F.torso, 0.6, 0.62, 1.25, 1.35, 5), lua = F.torso.children.at(-1); lua.userData.noShade = true;
  const form = (k, bare) => { F.rig.hide.hold = k >= 0.5 || !!bare; F.rig.hide.bam = k < 0.5 || !!bare; lua.visible = k >= 0.5; F.jade.uniforms.uGlow.value = k * 0.85; }; form(0); return Object.assign(F, { cloakU, form, grip: [-0.75, 0.62], name: 'giong', bo: 'giong-nga' });
}

// Quầng trăng máu sau đầu: luôn quay mặt về máy quay, nằm lùi sau viên trăng một chút
const QUANG_V = 'uniform float uC; varying vec2 vT; void main(){ vT=position.xy*2.; vec4 p=viewMatrix*vec4((modelMatrix*vec4(0.,0.,0.,1.)).xyz,1.); p.xy+=position.xy*uC; p.z-=.10; gl_Position=projectionMatrix*p; }';
const QUANG_F = NOISE + 'uniform float uTime,uInk; varying vec2 vT; void main(){ float r=length(vT),a=atan(vT.y,vT.x); if(r>1.) discard; float s=vn(vec2(a*3.,r*3.-uTime*.7))*.6+vn(vec2(a*9.+4.,r*5.-uTime*1.3))*.4,k=exp(-max(r-.30,0.)*6.)*(.45+.75*s)+.20*exp(-abs(r-.62)*26.)*(.5+.6*s); k*=smoothstep(1.,.55,r); vec3 c=mix(vec3(.50,.006,.020),vec3(1.9,.34,.20),smoothstep(.2,.9,k))*k; gl_FragColor=vec4(c*(1.-uInk),k*.55); }';
// Tám vầng trăng nhỏ quanh hông, mỗi vầng một tuần trăng; aP: tuần trăng 0..1
const TUAN_V = 'attribute float aP; attribute vec3 aC; varying vec3 vO,vW; varying float vP; void main(){ vO=normalize(position-aC); vP=aP; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
const TUAN_F = NOISE + 'uniform float uTime,uInk; varying vec3 vO,vW; varying float vP; void main(){ vec3 V=normalize(cameraPosition-vW),n=normalize(cross(dFdx(vW),dFdy(vW))); n=normalize(mix(n,vO,.0)); vec3 R=normalize(cross(vec3(0.,1.,0.),V)); float f=vP*6.2832,l=dot(n,R)*sin(f)-dot(n,V)*cos(f),m=vn(vO.xy*5.+vP*40.)*.6+vn(vO.zy*11.)*.4,d=smoothstep(-.05,.25,l); vec3 c=mix(vec3(.16,.004,.010),vec3(1.05,.98,1.02)*(.45+.75*m),d)+vec3(1.1,.10,.06)*pow(1.-max(dot(n,V),0.),2.5)*(1.-d); gl_FragColor=vec4(c*(1.-uInk),1.); }';
const VANH_F = NOISE + 'uniform float uTime,uInk; varying vec2 vT; void main(){ float r=length(vT),a=atan(vT.y,vT.x),k=exp(-abs(r-.56)*130.)+.35*exp(-abs(r-.56)*22.)*vn(vec2(a*6.-uTime*1.4,r*20.)); if(k<.02) discard; gl_FragColor=vec4(vec3(1.5,.12,.10)*k*(1.-uInk),k*.5); }';
// Hố Đen mặc Trăng Máu: đầu là vầng trăng đang bị nuốt, thân nhìn ra trời đỏ, tám tuần trăng bay quanh hông
export function nguyetMau(body, map) {
  const F = figure({ hip: 0.98, neck: 0.7, shoulder: 0.29, shoulderY: 0.55, upper: 0.32, fore: 0.3, thigh: 0.46, shin: 0.45 }, body, map, { NIGHT: 1, MAU: 1 }), pose = F.drape, M = (v, f, o, u = {}) => new THREE.ShaderMaterial({ ...o, uniforms: shared(u), vertexShader: v, fragmentShader: f }), troi = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const them = (p, geo, m, y) => { const o = new THREE.Mesh(geo, m); o.position.y = y; o.frustumCulled = false; o.userData.noShade = true; p.add(o); return o; };
  const quang = them(F.head, new THREE.PlaneGeometry(1, 1), M(QUANG_V, QUANG_F, troi, { uC: { value: 1.25 } }), 0.25); quang.renderOrder = 3;
  const dai = new THREE.Group(), tuan = new THREE.Group(); dai.position.y = -0.02; dai.rotation.set(0.2, 0, -0.16); dai.add(tuan); F.hips.add(dai);
  const g = mergeGeometries(Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4, c = [Math.cos(a) * 0.56, 0.015 * Math.sin(i * 3.7), Math.sin(a) * 0.56], q = new THREE.IcosahedronGeometry(0.046, 3).translate(...c), n = q.attributes.position.count; q.setAttribute('aP', new THREE.Float32BufferAttribute(new Float32Array(n).fill((i + 0.5) / 8), 1)); q.setAttribute('aC', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => c).flat(), 3)); return q; }));
  them(tuan, g, M(TUAN_V, TUAN_F, {}), 0); them(dai, new THREE.RingGeometry(0.44, 0.68, 64, 1).rotateX(-Math.PI / 2), M('varying vec2 vT; void main(){ vT=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', VANH_F, troi), 0).renderOrder = 4;
  const [cloak, cloakU] = choangDem(F.torso, (s) => doiChu(s, ['vec3 c=deep(vW)*1.25;', 'vec3 c=(vec3(1.5,.10,.14)*dot(deep(vW),vec3(.5,.4,.4))+vec3(.040,.001,.006)*(1.+1.5*n))*mix(.30,1.,up);'],
    ['c*=smoothstep(.150,.156,r); c+=vec3(2.8,1.25,.42)*exp(-abs(r-.166)*75.)+vec3(1.3,.42,.12)*exp(-abs(r-.17)*13.)*(.35+.9*pow(abs(cos(a*7.+.2*sin(uTime))),5.))*step(.15,r);', 'float tr=smoothstep(.205,.198,r),mr=fbm3(q*9.+3.),th=smoothstep(-.06,.07,length(q-vec2(.075,.060))-.185); c=mix(c,mix(vec3(.30,.008,.014),vec3(.95,.90,.94),th)*(.35+.95*mr),tr); c+=vec3(1.5,.13,.10)*exp(-max(r-.20,0.)*11.)*(1.-tr)*.55;'],
    ['c+=vec3(3.,1.15,.28)*smoothstep(.055,.0,e)+vec3(.55,.12,.30)*smoothstep(.20,.0,e);', 'c+=vec3(2.6,.95,.80)*smoothstep(.045,.0,e)+vec3(.75,.03,.05)*smoothstep(.22,.0,e);'])); cloak.userData.noShade = true;
  return Object.assign(F, { drape: (P) => { pose(P); tuan.rotation.y = -shared().uTime.value * 0.7; }, cloakU, grip: [0.13, 0.3], name: 'ho', bo: 'ho-nguyet' });
}
// Họa Sư mặc Tranh Đông Hồ: người như vừa in ra khỏi ván, mảng màu phẳng, viền nét than
export function tranhDongHo(body, map) {
  const F = figure({ hip: 0.92, neck: 0.6, shoulder: 0.2, shoulderY: 0.5, upper: 0.29, fore: 0.25, thigh: 0.44, shin: 0.42 }, body, map, { DIEP: 1, GHOST: 1 }, { uGhost: { value: 0 } });
  const line = new THREE.SkinnedMesh(body.geo, stroke(0.0085)); line.frustumCulled = false; line.userData.noShade = true; F.mesh.parent.add(line); line.bind(F.mesh.skeleton, new THREE.Matrix4());
  return Object.assign(F, { breeze: 0, brush: F.hold, ghost: (v) => { F.jade.uniforms.uGhost.value = v; line.visible = v < 0.01; }, grip: [-1.1, 0.6], name: 'hoa', bo: 'hoa-diep' });
}
// Thiên Lôi mặc Trống Sấm: vành trống sau lưng thay cho áo choàng (cloakU để trống cho phim của bản thường gọi vào không vỡ); các mặt trống sáng dồn lần lượt từ trống này sang trống kia
export const trongSam = (body, map) => Object.assign(figure({ hip: 0.98, neck: 0.66, shoulder: 0.30, shoulderY: 0.54, upper: 0.31, fore: 0.28, thigh: 0.46, shin: 0.45 }, body, map, { SAM: 1 }), { cloakU: { uSpeed: { value: 0 }, uLift: { value: 0 }, uSway: { value: 0 } }, charged: true, grip: [-0.55, 0.5], name: 'loi', bo: 'loi-trong' });
// Cao Lỗ mặc Rùa Vàng: khe ngọc trên mai sáng lan từ sống lưng ra mép
export const ruaVang = (body, map) => Object.assign(figure({ hip: 0.99, neck: 0.67, shoulder: 0.27, shoulderY: 0.53, upper: 0.305, fore: 0.275, thigh: 0.465, shin: 0.455 }, body, map, { QUY: 1 }), { grip: [-0.56, 0.18], name: 'cao', bo: 'cao-quy' });
// Hồ Ly Tinh mặc Bạch Hồ: ngọn đuôi cháy lửa băng. double: bầy phân thân trong phim cũng mặc bộ này
export const bachHo = (body, map) => Object.assign(figure({ hip: 0.95, neck: 0.62, shoulder: 0.205, shoulderY: 0.50, upper: 0.285, fore: 0.25, thigh: 0.455, shin: 0.435 }, body, map, { BACH: 1 }), { grip: [-0.05, 0.05], claw: true, name: 'ly', bo: 'ly-bach', double: () => bachHo(body, map) });
