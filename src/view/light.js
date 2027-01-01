// Ánh sáng dùng chung cho nhân vật mới và mặt trống: bóng đổ thật theo dáng người, ánh trời của từng miền
import * as THREE from 'three';
import { U, shared } from './glsl.js';

export const L = {
  uShade: { value: null }, uShadeM: { value: [new THREE.Matrix4(), new THREE.Matrix4()] }, uShadeOn: { value: 0 }, // hai ô bóng, mỗi người một ô
  uSkyC: { value: new THREE.Vector3(0.62, 0.40, 0.30) }, uMidC: { value: new THREE.Vector3(0.95, 0.48, 0.20) }, uLowC: { value: new THREE.Vector3(0.30, 0.13, 0.06) }, uKeyC: { value: new THREE.Vector3(3.1, 2.55, 1.95) }, uRimC: { value: new THREE.Vector3(0.55, 0.95, 1.15) },
};
export const lit = (extra) => shared({ ...L, ...extra });
// Trời, chân trời, đất, nắng, viền của ba miền: sơn mài, thủy mặc, thiên thể
const TONE = [
  { uSkyC: [0.36, 0.42, 0.52], uMidC: [0.78, 0.50, 0.34], uLowC: [0.34, 0.18, 0.11], uKeyC: [3.6, 3.15, 2.65], uRimC: [0.45, 1.00, 1.25] },
  { uSkyC: [0.62, 0.62, 0.60], uMidC: [0.95, 0.90, 0.80], uLowC: [0.50, 0.46, 0.40], uKeyC: [2.6, 2.45, 2.2], uRimC: [0.55, 0.75, 0.85] },
  { uSkyC: [0.16, 0.15, 0.32], uMidC: [0.85, 0.42, 0.40], uLowC: [0.12, 0.08, 0.16], uKeyC: [3.0, 2.5, 2.3], uRimC: [0.75, 0.70, 1.55] },
];
const NORM = [[0, 1], [-0.866, -0.5], [0.866, -0.5]], tmp = new THREE.Vector3();
// Người đứng ở miền nào thì nhận ánh sáng miền ấy; giáp ranh thì pha
export function tint(x, z) {
  const s = NORM.map(([a, b], i) => x * a + z * b + U.uBias.value.getComponent(i)), top = Math.max(...s), w = s.map((v) => Math.exp((v - top) * 0.7)), sum = w[0] + w[1] + w[2];
  for (const k in TONE[0]) { const v = L[k].value.set(0, 0, 0); TONE.forEach((t, i) => v.addScaledVector(tmp.set(...t[k]), w[i] / sum)); }
}

// ---------- Bóng đổ ----------
// Vẽ độ sâu của từng người nhìn từ phía nắng vào một ô riêng ôm sát người, nên bóng nét mà ô nhỏ
const SIZE = 512, HALF = 1.95;
export function createShade(renderer) {
  const rt = new THREE.WebGLRenderTarget(SIZE * 2, SIZE, { depthBuffer: true, depthTexture: new THREE.DepthTexture(SIZE * 2, SIZE, THREE.UnsignedIntType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }); rt.depthTexture.compareFunction = THREE.LessEqualCompare; rt.depthTexture.minFilter = rt.depthTexture.magFilter = THREE.LinearFilter;
  const cam = new THREE.OrthographicCamera(-HALF, HALF, HALF, -HALF, 0.1, 14), depth = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }), scene = new THREE.Scene(), at = new THREE.Vector3(), bias = new THREE.Matrix4(); scene.matrixWorldAutoUpdate = false; L.uShade.value = rt.depthTexture; scene.overrideMaterial = depth;
  return {
    rt,
    // null: không đổ bóng thật, mặt sân tự về bóng tròn dưới chân
    draw(roots) {
      if (!roots) { L.uShadeOn.value = 0; return; }
      const back = renderer.getRenderTarget(), auto = renderer.autoClear; renderer.setRenderTarget(rt); renderer.autoClear = false; rt.scissorTest = false; rt.viewport.set(0, 0, SIZE * 2, SIZE); renderer.setRenderTarget(rt); renderer.clear(false, true, false);
      roots.forEach((r, i) => {
        if (!r?.visible) { L.uShadeM.value[i].set(0, 0, 0, -9, 0, 0, 0, -9, 0, 0, 0, 0.5, 0, 0, 0, 1); return; }
        const q = r.userData.shade, h = q?.half ?? HALF; cam.left = cam.bottom = -h; cam.right = cam.top = h; cam.far = (14 * h) / HALF; // trùm to hơn người nên cần ô bóng rộng hơn
        r.updateWorldMatrix(true, true); if (q?.at) at.copy(q.at); else at.setFromMatrixPosition(r.matrixWorld); at.y += (0.95 * h) / HALF; cam.position.copy(at).addScaledVector(U.uL.value, (7 * h) / HALF); cam.up.set(0, 1, 0); cam.lookAt(at); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
        rt.viewport.set(i * SIZE, 0, SIZE, SIZE); rt.scissor.set(i * SIZE, 0, SIZE, SIZE); rt.scissorTest = true; renderer.setRenderTarget(rt);
        const hid = []; r.traverse((o) => { if (o.isMesh && (o.userData.noShade || o.material.transparent) && o.visible) { o.visible = false; hid.push(o); } }); const kids = scene.children; scene.children = [r]; scene.overrideMaterial = q?.swap ? null : depth; q?.swap?.(true); renderer.render(scene, cam); q?.swap?.(false); scene.children = kids; for (const o of hid) o.visible = true;
        bias.set(0.25, 0, 0, 0.25 + 0.5 * i, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1); L.uShadeM.value[i].copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      });
      rt.scissorTest = false; renderer.setRenderTarget(back); renderer.autoClear = auto; L.uShadeOn.value = 1;
    },
  };
}
// Đọc bóng: bốn điểm lệch nhau, card tự làm mềm từng điểm. at: điểm cần hỏi, e: nhích ra khỏi bề mặt
export const SHADE = /* glsl */`
uniform highp sampler2DShadow uShade; uniform mat4 uShadeM[2]; uniform float uShadeOn;
float shadeOf(vec3 w,float wide){ if(uShadeOn<.5) return 1.; float s=1.; for(int i=0;i<2;i++){ vec3 p=(uShadeM[i]*vec4(w,1.)).xyz; float x=(p.x-.5*float(i))*2.; if(x>.01&&x<.99&&p.y>.01&&p.y<.99&&p.z<1.){ vec2 o=vec2(.5,1.)*wide/${SIZE}.; float t=0.; t+=texture(uShade,vec3(p.xy+o*vec2(-.9,-.4),p.z)); t+=texture(uShade,vec3(p.xy+o*vec2(.4,-.9),p.z)); t+=texture(uShade,vec3(p.xy+o*vec2(.9,.4),p.z)); t+=texture(uShade,vec3(p.xy+o*vec2(-.4,.9),p.z)); vec2 e=min(vec2(x,p.y),1.-vec2(x,p.y)); s=min(s,mix(1.,t*.25,smoothstep(.0,.08,min(e.x,e.y)))); } } return s; }
`;

// ---------- Đèn chớp của chiêu ----------
// Đèn xếp mạnh trước, gặp đèn tắt là dừng nên lúc không có chiêu thì gần như không tốn gì. nen: phần hắt cả vào mặt khuất
export const HAT = /* glsl */`
uniform vec4 uLit[4]; uniform vec3 uLitC[4];
vec3 hat(vec3 w,vec3 base,float ro,float me,vec3 N,vec3 V,float nen){ vec3 s=vec3(0.); for(int i=0;i<4;i++){ if(uLit[i].w<=0.) break; vec3 d=uLit[i].xyz-w; float q=dot(d,d),r=uLit[i].w*uLit[i].w; if(q>=r) continue; float f=1.-q/r; f*=f/(1.+q*.22); d*=inversesqrt(q+1e-4); float nl=dot(N,d);
  s+=uLitC[i]*f*(base*(1.-me*.55)*max(nl*(1.-nen)+nen,0.)*1.5+(nl>0.?mix(vec3(.06),base,me)*pow(max(dot(N,normalize(d+V)),0.),mix(70.,7.,ro))*2.2:vec3(0.))); } return s; }
`;

// ---------- Tô sáng vật thể ----------
// Nắng có độ bóng theo độ nhám, ánh trời theo hướng mặt, hai mảng sáng mềm để kim loại có cái mà soi
export const LIT = SHADE + HAT + /* glsl */`
uniform vec3 uL,uSkyC,uMidC,uLowC,uKeyC,uRimC; uniform float uDark,uInk;
vec3 dome(vec3 d,float r){ float y=d.y; vec3 c=mix(uMidC*.85,uSkyC,smoothstep(.0,.75,y)); c=mix(c,uLowC,smoothstep(.12+.3*r,-.25-.3*r,y)); return c; }
vec3 soi(vec3 R,float r){ float w=mix(.10,.75,r); vec3 c=dome(R,r)*(.55+.45*smoothstep(-.2,.3,R.y)); c+=uKeyC*.55*smoothstep(1.-w,1.-w*.35,dot(R,normalize(uL+vec3(0.,.25,0.)))); c+=uMidC*1.1*exp(-abs(R.y-.10)*mix(11.,3.,r))*.6; c+=uRimC*.45*smoothstep(1.-w*1.1,1.,dot(R,normalize(vec3(-uL.x,.35,-uL.z)))); return c; }
vec3 shine(vec3 base,float ro,float me,float ao,vec3 N,vec3 V,float sh,float soft){
  float nl=dot(N,uL),nv=max(dot(N,V),.04); vec3 H=normalize(uL+V); float nh=max(dot(N,H),0.),vh=max(dot(V,H),0.),a=max(ro*ro,.02),a2=a*a,k=nh*nh*(a2-1.)+1.; vec3 f0=mix(vec3(.04),base,me),dif=base*(1.-me);
  float day=smoothstep(-soft,1.,nl)*smoothstep(-soft,.35,nl)*mix(1.,sh,smoothstep(-.2,.15,nl)*.82); vec3 F=f0+(1.-f0)*pow(1.-vh,5.); float vis=.25/mix(nv*max(nl,0.)+.001,1.,a+.15);
  vec3 c=dif*(uKeyC*.42*day+dome(N,.8)*.95*ao); c+=F*uKeyC*min(a2/(3.1416*k*k),12.)*vis*max(nl,0.)*sh;
  vec3 R=reflect(-V,N); float so=clamp(ao*1.3-.15,0.,1.); vec3 Fe=f0+(max(vec3(1.-ro),f0)-f0)*pow(1.-nv,5.); c+=soi(R,ro)*Fe*so*mix(.55,1.,me);
  return c; }
`;
