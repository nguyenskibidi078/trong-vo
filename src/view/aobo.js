// Người mặc trang phục: mỗi bộ dùng nguyên khớp, cỡ người và chỗ nắm của tướng gốc, chỉ khác lưới, ảnh da và những thứ động gắn thêm (lửa, quầng sáng, áo choàng)
import * as THREE from 'three';
import { NOISE, shared } from './glsl.js';
import { cape } from './figures.js';
import { figure } from './heroes.js';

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
