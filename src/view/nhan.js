// Màn nhận trang phục sau khi hạ trùm: mặt trống dưới sân gõ dồn, mỗi tiếng đổi màu lên một cấp cho tới cấp của món vừa rơi, rồi người mặc bộ ấy bật ra khỏi cột sáng.
// Hóa Thần thì thêm một tiếng nữa và chiếu luôn màn ra sân của chính bộ ấy
import * as THREE from 'three';
import { KITS } from '../sim/data.js';
import { CANH } from './canh.js';
import { DUST } from './chung.js';
import { OPT, U, shared } from './glsl.js';
import { pose } from './moves.js';
import { BO, CAP, tu } from './trangphuc.js';

const PI = Math.PI, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
const MAU = [null, [0.35, 0.95, 2.6], [2.5, 0.75, 0.35], [2.9, 1.7, 0.45], [1.1, 2.5, 2.9]], GO = [0.55, 1.1, 1.65, 2.3]; // màu sáng của từng cấp, giây của từng tiếng trống
// Mặt trống đồng sáng lên từ giữa ra: sao mười bốn cánh, vành vạch, vành chấm, vành răng cưa
const TRONG = /* glsl */`uniform vec3 uMau; uniform float uMo,uNhip; varying vec2 vP;
void main(){ float r=length(vP),a=atan(vP.y,vP.x),n=0.; float k=abs(fract(a*14./6.28318)-.5)*2.; n+=smoothstep(.02,.0,r-mix(.10,.27,k*k)); n+=smoothstep(.006,.002,abs(r-.30))+smoothstep(.006,.002,abs(r-.40))+smoothstep(.006,.002,abs(r-.54))+smoothstep(.006,.002,abs(r-.70))+smoothstep(.010,.004,abs(r-.94));
  n+=step(.31,r)*step(r,.39)*smoothstep(.35,.15,abs(fract(a*72./6.28318)-.5)); vec2 q=vec2((fract(a*36./6.28318)-.5)*r*.1745,r-.47); n+=smoothstep(.006,.002,abs(length(q)-.024))+smoothstep(.010,.005,length(q)); float z=abs(fract(a*48./6.28318)-.5)*2.; n+=step(.56,r)*step(r,.68)*smoothstep(.02,.0,abs((r-.56)/.12-z)*.12-.008); n+=step(.72,r)*step(r,.92)*.35*smoothstep(.3,.1,abs(fract(a*120./6.28318+r*6.)-.5));
  float mo=smoothstep(uMo,uMo-.12,r),vien=exp(-abs(r-uMo)*18.)*step(r,1.); vec3 c=uMau*(min(n,1.)*mo*(.55+.9*uNhip)+vien*1.2*(1.-smoothstep(.9,1.05,uMo))+exp(-r*5.)*uNhip*.8); gl_FragColor=vec4(c*smoothstep(1.,.97,r),1.); }`;
const COT = /* glsl */`uniform vec3 uMau; uniform float uTime,uQ; varying vec2 vUv; varying vec3 vN,vV; void main(){ float m=pow(abs(dot(normalize(vN),normalize(vV))),1.6),g=.6+.4*sin(vUv.x*60.+uTime*5.)*sin(vUv.x*23.-uTime*3.); gl_FragColor=vec4(uMau*m*g*pow(1.-vUv.y,1.4)*uQ,1.); }`;
const them = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };

// make(id): người mặc bộ ấy, dich: một người đứng thế chỗ địch lúc chiếu phim
export function createNhan({ stage, cuts, fx, shade, sound, make, dich, xa }) {
  const { scene, cam, post } = stage, box = document.createElement('div'); box.id = 'nhan'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); document.body.append(box);
  const san = new THREE.Mesh(new THREE.PlaneGeometry(9, 9).rotateX(-PI / 2), new THREE.ShaderMaterial({ ...them, uniforms: { uMau: { value: new THREE.Vector3() }, uMo: { value: 0 }, uNhip: { value: 0 } }, vertexShader: 'varying vec2 vP; void main(){ vP=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: TRONG }));
  const cot = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.15, 11, 40, 1, true).translate(0, 5.5, 0), new THREE.ShaderMaterial({ ...them, uniforms: shared({ uMau: { value: new THREE.Vector3() }, uQ: { value: 0 } }), vertexShader: 'varying vec2 vUv; varying vec3 vN,vV; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vN=mat3(modelMatrix)*normal; vV=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: COT }));
  san.position.y = 0.045; for (const o of [san, cot]) { o.visible = false; o.renderOrder = 30; o.frustumCulled = false; scene.add(o); }
  let id = null, cap = 0, t = 0, mo = 0, lan = 0, no = false, phim = 0, F = null, E = null, xong = null, nhip = 0, rung = 0, wait = 0, from = 0; // mo: giây bật người ra, lan: đã gõ mấy tiếng, phim: giây bắt đầu chiếu phim, from: giây bắt đầu xoay quanh
  const bias = new THREE.Vector3(), nang = new THREE.Vector3(), nen = new THREE.Vector3(), nhin = new THREE.Vector3(), so = () => (cap === 4 ? 4 : 3);
  function tat() { if (!id) return; U.uBias.value.copy(bias); U.uL.value.copy(nang); if (phim > 0) cuts.end(); phim = 0; san.visible = cot.visible = false; cam.clearViewOffset(); stage.clearPost(); U.uDark.value = 0; if (F) F.root.visible = false; if (E) E.root.visible = false; box.hidden = true; id = null; }
  const dong = () => { const f = xong; xong = null; tat(); fx.clear(); f?.(); };
  function bang() { // đủ rồi thì hiện tên, đặc quyền và hai nút
    const B = BO[id], quyen = [...CAP[B.cap].quyen, ...(B.cap > 1 ? ['Cùng mọi đặc quyền của cấp dưới'] : [])]; box.className = 'mo'; box.dataset.cap = B.cap; from = t;
    box.innerHTML = `<div class="the"><small>${CAP[B.cap].ten}</small><h2>${B.luoi ? B.ten.slice(CAP[B.cap].ten.length + 1) : B.ten}</h2><p class="ai">Trang phục của ${KITS[B.cua].name}</p><p>${B.ke}</p><ul>${quyen.map((q) => `<li>${q}</li>`).join('')}</ul><div class="row"><button type="button" class="go">Mặc luôn</button><button type="button">Để sau</button></div></div>`;
    const [a, b] = box.querySelectorAll('button'); a.onclick = () => { tu.mac(B.cua, id); dong(); }; b.onclick = dong; a.focus();
  }
  function batRa() { no = true; const m = MAU[cap], art = fx.art(); rung = 1; if (!OPT.calm) post.uFlash.value = 0.5; fx.ring(0, 0, 2.2); art?.loe(0, 1.2, 0, 2.6, m, 0.3); art?.blast({ x: 0, y: 0, z: 0 }, 2.4, DUST, { ringN: 12 }); fx.emit(90 + 50 * cap, fx.KIND.GOLD, { at: [0, 1.1, 0], box: 0.5, v: [0, 5, 0], speed: [2, 9], life: [0.9, 2.2], size: [0.05, 0.2], g: 7 }); sound.play('nhan', 1, 0, [1, 0.94, 1, 1.06, 1.12][cap]); sound.play('heavy_' + BO[id].cua, 0.5); }
  return {
    get on() { return !!id; }, dong: tat,
    bat(k, done) { tat(); bias.copy(U.uBias.value); nang.copy(U.uL.value); id = k; cap = BO[k].cap; xong = done; t = mo = lan = nhip = rung = wait = from = 0; no = false; F = null; E = dich(); box.hidden = false; box.className = 'cho'; box.innerHTML = '<p>Chằn Tinh để lại một món…</p>'; fx.clear(); stage.clearPost(); cam.clearViewOffset(); },
    qua() { if (!id || box.className === 'mo') return false; if (phim > 0) { cuts.end(); E.root.visible = false; sound.still(); stage.clearPost(); phim = -1; bang(); } else if (F && lan < so()) { lan = so(); t = GO[so() - 1] + 0.5; } return true; }, // bấm lúc đang chờ thì đi thẳng tới lúc mở
    chay(dt, now, W = innerWidth, H = innerHeight) {
      if (!F) F = make(id); const thieu = !F || (cap === 4 && !phim && !no && !cuts.has(`${id}:vao`) && wait < 8); if (thieu) { wait += dt; if (!F && wait > 15) return dong(); } // mạng quá chậm thì thôi màn diễn, đồ đã nằm trong tủ; phim ra sân thì chỉ chờ tám giây
      const giu = thieu && t > GO[so() - 1] - 0.1; if (giu) nhip = Math.max(nhip, 0.45 * Math.sin(wait * 2.6) ** 8); /* còn chờ thì mặt trống đập khẽ */ if (!giu) t += dt; U.uBias.value.setScalar(-999).setComponent(phim > 0 ? KITS[BO[id].cua].world : 2, 0); /* luôn mở đồ dưới trời sao cho tối nền, ánh trống mới nổi */ U.uL.value.set(-0.42, 0.6, 0.68).normalize();
      if (phim > 0) { const s = t - phim, len = CANH[id].vao; if (s < len) { stage.main.scene = cuts.update(s, cam, post); shade.draw([F.root]); cuts.setPx(stage.px()); fx.setPx(stage.px()); fx.sync({ shots: [], zones: [], f: [], phase: 'menu' }, 0, 0, dt); stage.lens(cuts.lenses); stage.render(); return; } cuts.end(); E.root.visible = false; stage.clearPost(); phim = -1; bang(); fx.ring(0, 0, 1.2); fx.emit(140, fx.KIND.GOLD, { at: [0, 1.1, 0], box: 0.5, v: [0, 5, 0], speed: [2, 8], life: [0.9, 2], size: [0.05, 0.18], g: 7 }); }
      stage.main.scene = scene; xa(); nhip *= Math.exp(-dt * 5); rung *= Math.exp(-dt * 5); const n = so(), bat = GO[n - 1] + 0.5;
      while (lan < n && t >= GO[lan]) { lan++; const c = MAU[Math.min(lan, cap)], art = fx.art(); nhip = 1; rung = 0.25 + 0.12 * lan; san.material.uniforms.uMau.value.set(...c); mo = Math.min(1.1, 0.34 * lan); sound.play('trong', 1, 0, 0.86 + 0.08 * lan); fx.ring(0, 0, 0.5 + 0.3 * lan); art?.loe(0, 0.5, 0, 0.8 + 0.35 * lan, c, 0.2); fx.emit(14 * lan, fx.KIND.GOLD, { at: [0, 0.3, 0], box: 1.2, v: [0, 3, 0], speed: [0.5, 3], life: [0.5, 1.2], size: [0.04, 0.12], g: 6 }); }
      if (!no && t >= bat && F) { if (cap === 4 && cuts.has(`${id}:vao`) && F.rig && E) { no = true; phim = t; box.className = 'phim'; san.visible = cot.visible = false; E.root.visible = true; E.root.position.set(0, 0, -6); F.root.position.set(0, 0, 0); F.root.scale.setScalar(1); F.root.visible = true; stage.clearPost(); sound.cut(cuts.start(F, E, `${id}:vao`, true), `${id}:vao`); return; } batRa(); bang(); }
      const sau = no ? t - (from || t) : 0, hien = no; san.visible = true; cot.visible = hien && sau < 3; san.material.uniforms.uMo.value += (mo - san.material.uniforms.uMo.value) * (1 - Math.exp(-dt * 9)); san.material.uniforms.uNhip.value = hien ? 0.35 * Math.exp(-sau) : nhip; if (hien) san.material.uniforms.uMau.value.set(...MAU[cap]).multiplyScalar(mix(0.34, 1, Math.exp(-sau * 1.2)));
      cot.material.uniforms.uMau.value.set(...MAU[cap]); cot.material.uniforms.uQ.value = Math.exp(-sau * 1.6) * (phim ? 0 : 1); cot.scale.set(1 - 0.5 * ss(0, 1.4, sau), 1, 1 - 0.5 * ss(0, 1.4, sau));
      if (!OPT.calm) post.uFlash.value *= Math.exp(-dt * 7); post.uBlack.value = 1 - ss(0, 0.45, t); U.uDark.value = hien ? mix(0.75, 0.22, ss(0, 0.9, sau)) : 0.8;
      if (F) { F.root.visible = hien; F.form?.(0); F.root.position.set(0, phim ? 0 : 0.5 * (1 - ss(0, 0.6, sau)), 0); F.root.rotation.set(0, 0, 0); if (F.cloakU) { F.cloakU.uSpeed.value = 1.5 + 5 * Math.exp(-sau * 2); F.cloakU.uLift.value = phim ? 0 : 0.8 * Math.exp(-sau * 2); F.cloakU.uSway.value = 0; } if (hien) pose(F, { rest: 1 }, now); }
      if (hien && dt > 0) fx.emit(0.5 + cap * 0.35, fx.KIND.GOLD, { at: [0, 0.2, 0], box: 1.6, v: [0, 1.2, 0], speed: [0, 0.5], life: [1.2, 2.4], size: [0.03, 0.08], g: -0.6 });
      // Máy quay: lúc gõ trống thì nhìn chéo từ trên xuống mặt trống, bật ra thì hạ xuống trước mặt rồi đung đưa chậm quanh người
      const doc = W < H, k = hien ? 1 - Math.exp(-sau * 3.2) : 0, go = (hien ? 0.5 * Math.sin(sau * 0.45) : -0.5 + 0.12 * t), d = mix(7.2 - 0.5 * t, doc ? 5.4 : 4.5, k), y = mix(4.2, 1.5, k); nen.set(Math.sin(go) * d, y, Math.cos(go) * d); nhin.set(0, mix(0.4, 1.12, k), 0); const s = OPT.calm ? 0 : rung * 0.09;
      cam.up.set(0, 1, 0); cam.position.copy(nen).add({ x: Math.sin(now * 91) * s, y: Math.sin(now * 77 + 1) * s, z: 0 }); cam.lookAt(nhin); cam.fov = 46; cam.setViewOffset(W, H, doc ? 0 : W * 0.2 * k, doc ? H * 0.22 * k : 0, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      U.uFeet.value.forEach((v) => v.set(99, 0, 0)); if (hien) U.uFeet.value[0].copy(F.root.position); fx.sync({ shots: [], zones: [], f: [], phase: 'menu' }, 0, 0, dt); stage.lens([]); shade.draw(hien ? [F.root] : []); fx.setPx(stage.px()); stage.render();
    },
  };
}
