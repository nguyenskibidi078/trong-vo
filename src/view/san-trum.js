// Những thứ trùm vẽ lên mặt trống: vệt báo đòn, miệng hang trăn, vũng độc, vòng chấn động, vòng cứu đồng đội.
// Vàng đồng là đòn đỡ được, đỏ là phải né. Hình nào cũng lấy thẳng số của luật (marks trong sim/trum.js) nên vệt tới đâu thì trúng tới đó
import * as THREE from 'three';
import { HEAD, PRE, QUAD, mesh } from './chung.js';
import { BOSS, marks } from '../sim/trum.js';

const TAU = Math.PI * 2, KIND = { disc: 0, lane: 1, arc: 2, ring: 3, spin: 4, pool: 5, hang: 6, wave: 7, save: 8, bong: 9 }, MOST = 12, DT = 1 / 60;
const BAO_V = `varying vec2 vP; varying vec3 vW; uniform vec2 uCo; void main(){ vP=position.xz*uCo; vec4 w=modelMatrix*vec4(position.x*uCo.x,0.,position.z*uCo.y,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
// vP: mét tính từ tâm, +y là hướng đánh. d: khoảng cách tới mép, âm là ở trong. a: quãng đường chạy dọc mép, để răng cưa đều nhau. f: 0 ở gốc đòn, 1 ở chỗ xa nhất
const BAO_F = HEAD + /* glsl */`uniform int uK; uniform vec4 uR; uniform float uDo; varying vec2 vP; varying vec3 vW;
void main(){ if(dot(vW.xz,vW.xz)>903.) discard; vec2 p=vP; float l=length(p),an=atan(p.x,p.y),d=1e3,a=0.,f=l/max(uR.x,.01); vec3 hot=mix(vec3(2.5,1.35,.30),vec3(3.0,.20,.07),uDo); vec3 c=vec3(0.); float al=0.;
  if(uK==5){ float n=fbm3(vW.xz*1.6+vec2(0.,uTime*.25)),r=uR.x*(.80+.34*n); d=l-r; if(d>0.) discard; float b=voro(vW.xz*1.7+.4*vec2(sin(uTime*.9),cos(uTime*.7))).x,bong=smoothstep(.30,.22,abs(b-.28-.08*sin(uTime*3.+vW.x))),mep=smoothstep(-.55,-.02,d); c=mix(vec3(.018,.040,.008),vec3(.10,.22,.02),n)+vec3(.55,1.25,.10)*(mep*.75+bong*.30*(1.-mep)); al=.90; c*=uFade; gl_FragColor=vec4(c,al*uFade); return; }
  if(uK==6){ float n=voro(vW.xz*.85).z,e=voro(vW.xz*.85).y,r=uR.x*(.74+.40*n); if(l>uR.x*1.9) discard; float mo=smoothstep(r,r-.10,l); vec3 sau=vec3(.004,.006,.005)+vec3(.10,.16,.03)*smoothstep(.55,.0,abs(sin(l*3.2-uTime*1.3+an))-.15)*.25*smoothstep(0.,r,l); float nut=smoothstep(.055,.0,e)*smoothstep(uR.x*1.9,uR.x*.9,l); c=sau*mo+(1.-mo)*nut*(vec3(.005)+vec3(1.5,.62,.12)*smoothstep(uR.x*1.5,uR.x*.8,l)*(.45+.2*sin(uTime*2.+l*3.))); al=max(mo,nut*.92); gl_FragColor=vec4(c*uFade,al*uFade); return; }
  if(uK==7){ float R=uR.x,w=l-R,n=vn(vec2(an*26.,l*1.3)); if(w>.5||w<-2.6) discard; float k=smoothstep(.45,.0,w)*smoothstep(-2.4,-.05,w); k*=.45+.75*n; c=mix(vec3(.16,.10,.05),hot*.9,smoothstep(-.5,.1,w))*k; al=k*.7; gl_FragColor=vec4(c*uFade,al*uFade); return; }
  if(uK==8){ float r=uR.x; d=abs(l-r)-.06; float pie=step(fract(an/6.2832+1.),uQ),line=smoothstep(.05,.0,d); c=mix(vec3(.10,.26,.24),vec3(.55,2.1,1.7),pie)*line+vec3(.16,.70,.55)*pie*step(l,r)*.22*(.7+.3*sin(l*9.-uTime*5.)); al=line*.8+step(l,r)*.16; gl_FragColor=vec4(c*uFade,al*uFade); return; }
  if(uK==9){ al=.62*smoothstep(uR.x,uR.x*.15,l); gl_FragColor=vec4(0.,0.,0.,al*uFade); return; }
  if(uK==0){ d=l-uR.x; a=an*uR.x; }
  else if(uK==1){ vec2 q=abs(vec2(p.x,p.y-uR.x*.5))-vec2(uR.y,uR.x*.5); d=max(q.x,q.y); a=q.x>q.y?p.y:p.x; f=p.y/uR.x; }
  else if(uK==2){ float h=acos(clamp(uR.y,-1.,1.)),e=(abs(an)-h)*l; d=max(l-uR.x,e); a=l-uR.x>e?an*uR.x:l; }
  else if(uK==3){ d=abs(l-uR.x)-1.15; a=an*uR.x; f=uQ+.001; }
  if(uK==4){ float tia=smoothstep(.10,.0,abs(fract(an*uR.z/.3927+l*.10+uTime*.9)-.5)-.10); // các tia xoáy cho biết đuôi sẽ quét chiều nào
    if(l>uR.x||l<1.6) discard; float ria=smoothstep(.10,.0,abs(l-uR.x+.1)); c=hot*(tia*.34*smoothstep(1.6,4.,l)+ria)*(.35+.65*uQ); al=tia*.20+ria*.7; gl_FragColor=vec4(c*uFade,al*uFade); return; }
  if(d>.14) discard; float in_=smoothstep(.02,-.02,d),nhip=.5+.5*sin(uTime*mix(7.,26.,smoothstep(.55,1.,uQ)));
  float vien=smoothstep(.10,.03,abs(d+.02)),sau=-d; float rang=step(abs(fract(a/.62)-.5)*2.,1.-(sau-.16)/.62)*step(.16,sau)*step(sau,.78)*in_,vach=smoothstep(.05,.0,abs(sau-.90)); // răng cưa quanh mép như vành trống đồng
  float den=smoothstep(uQ+.01,uQ-.01,f)*in_,dau_=smoothstep(.07,.0,abs(f-uQ))*in_*step(uQ,.985),n=fbm3(vW.xz*1.3+uTime*.2),nut=smoothstep(.06,.01,voro(vW.xz*.7).y)*in_;
  c=hot*(vien*(.9+.7*nhip*uQ)+rang*(.16+.30*uQ)+vach*.35+dau_*.85)+hot*den*(.13+.16*n+.30*nut*uQ); c+=vec3(3.,2.2,1.2)*smoothstep(.90,1.,uQ)*in_*.22; al=max(vien,max(rang*.55,max(in_*.30,den*.46)));
  gl_FragColor=vec4(c*uFade,al*uFade); }`;

export function createMarks(scene) {
  const make = () => { const m = mesh(QUAD, BAO_V, BAO_F, { ...PRE, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, { uK: { value: 0 }, uR: { value: new THREE.Vector4() }, uDo: { value: 0 }, uCo: { value: new THREE.Vector2(1, 1) } }, 4); m.visible = false; return m; };
  const pool = Array.from({ length: MOST * 2 }, make); scene.add(...pool); let used = 0;
  // size: nửa cạnh tấm vẽ, phải trùm hết hình
  const put = (kind, x, z, th, R, size, q, { red = false, fade = 1, y = 0.075 } = {}) => { const m = pool[used++]; if (!m) return; const u = m.material.uniforms; m.visible = true; m.position.set(x, y + used * 0.0015, z); m.rotation.y = th; u.uK.value = KIND[kind]; u.uR.value.set(...R, 0, 0, 0).setW(0); u.uCo.value.set(size, size); u.uQ.value = q; u.uDo.value = red ? 1 : 0; u.uFade.value = fade; };
  let hole = null, fade = 0;
  return {
    warm: () => [make()], clear() { pool.forEach((m) => { m.visible = false; }); hole = null; fade = 0; },
    // back: phần nhịp còn thiếu, tính bằng nhịp
    // plain: máy tắt bóng đổ thật, lúc ấy trùm cũng chỉ có bóng tròn
    draw(m, back, dt, me = 0, plain = false) {
      used = 0; const b = m.f[m.big], live = m.phase === 'fight';
      // miệng hang: trăn ở đâu thì mặt trống vỡ ở đó
      const at = b.snake && !b.away && !(b.act?.key === 'siet' && b.act.t > 33) ? b : null; if (at && (!hole || Math.hypot(hole.x - at.x, hole.z - at.z) > 0.5)) { hole = { x: at.x, z: at.z }; fade = 0; } fade += ((at ? 1 : 0) - fade) * (1 - Math.exp(-dt * (at ? 14 : 3))); if (hole && fade > 0.02) put('hang', hole.x, hole.z, 0, [2.15], 4.2, 0, { fade, y: 0.05 });
      m.f.forEach((f, i) => { if (i < m.big ? i !== me && !f.left : plain && !b.away) { const k = 1 / (1 + f.y * 0.35); put('bong', f.x, f.z, 0, [(i < m.big ? 0.95 : b.snake ? 3 : 2.9) * (2 - k)], 6, 0, { fade: k, y: 0.045 }); } }); // ô bóng thật chỉ đủ cho mình và trùm
      if (live) for (const q of marks(m)) {
        const u = Math.min(1, Math.max(0, q.u - back * (1 / Math.max(1, q.left + 20)))), o = { red: q.red, fade: Math.min(1, q.u * 9 + 0.15) }, th = Math.atan2(q.dx ?? 0, q.dz ?? 1);
        if (q.lane) put('lane', q.x, q.z, th, [q.lane[0], q.lane[1]], q.lane[0] + 0.6, u, o); else if (q.arc) put('arc', q.x, q.z, th, [q.arc[0], q.arc[1]], q.arc[0] + 0.5, u, o); else if (q.disc) put('disc', q.x, q.z, 0, [q.disc], q.disc + 0.5, u, o); else if (q.ring) put('ring', q.x, q.z, 0, [q.ring], q.ring + 2, u, o); else if (q.spin) put('spin', q.x, q.z, 0, [q.spin, 1, q.way], q.spin + 0.5, u, o);
      }
      for (const q of m.haz) if (q.kind === 'pool') put('pool', q.x, q.z, 0, [BOSS.pool.r * Math.min(1, (q.t + 4) / 22)], BOSS.pool.r * 1.25, 0, { fade: Math.min(1, (BOSS.pool.life - q.t) / 40), y: 0.06 }); else if (q.kind === 'wave') { const R = q.speed * (q.t - back) * DT; put('wave', q.x, q.z, 0, [R], R + 1, 0, { fade: Math.min(1, (q.reach - R) / 2.5), red: false }); }
      if (live) m.f.forEach((f, i) => { if (i < m.big && f.down && !f.left) put('save', f.x, f.z, 0, [BOSS.save.near], BOSS.save.near + 0.4, f.save / (BOSS.save.time * (1 + BOSS.save.slow * (f.falls - 1)))); });
      for (let i = used; i < pool.length; i++) pool[i].visible = false;
    },
  };
}
