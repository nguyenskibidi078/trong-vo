// Nhuộm hiệu ứng cho người mặc trang phục: giữ nguyên hình, chỗ đứng, nhịp của chiêu gốc, chỉ thêm một bước đổi màu ở cuối shader.
// Bộ của trang phục khai nhuom: thân hàm GLSL nhận c (màu đã tính), a (độ đậm), trả về màu mới. Vật nào đã tự có màu riêng thì đặt userData.nguyen = true
// lua: cả hàm fire() của bộ, thay cho lửa đỏ ở mọi shader có dùng nó
const cache = new Map(), LUA = /vec3 fire\(float h\)\{[^}]*\}/;
const pha = (f, g, foe) => { const k = g + (foe ? 1 : 0) + f; if (!cache.has(k)) { if (cache.size > 200) cache.clear(); cache.set(k, `${f.replace('void main()', 'void goc_()')}\nvec3 nhuom_(vec3 c,float a){ ${g} }\nvoid main(){ goc_(); gl_FragColor.rgb=${foe ? 'mix(nhuom_(gl_FragColor.rgb,gl_FragColor.a),gl_FragColor.rgb,.5)' : 'nhuom_(gl_FragColor.rgb,gl_FragColor.a)'}; }`); } return cache.get(k); };
export function nhuom(o, k, foe) { // địch mặc thì giữ nửa màu hồng báo nguy hiểm
  const g = k?.nhuom, lua = typeof k?.lua === 'string' && k.lua; if ((!g && !lua) || !o) return o;
  o.traverse((m) => { const q = m.material; if (!q?.isShaderMaterial || q.userData.nhuom || m.userData.nguyen || !q.fragmentShader.includes('void main()')) return; q.userData.nhuom = true; if (lua) q.fragmentShader = q.fragmentShader.replace(LUA, lua); if (g) q.fragmentShader = pha(q.fragmentShader, g, foe); q.needsUpdate = true; }); return o;
}
// Thay vài đoạn trong shader của một vật, báo lỗi ngay nếu đoạn gốc đã đổi
export function khac(o, ...swaps) {
  o.traverse((m) => { const q = m.material; if (!q?.isShaderMaterial) return; let f = q.fragmentShader, v = q.vertexShader; for (const [a, b] of swaps) { if (f.includes(a)) f = f.replaceAll(a, b); else if (v.includes(a)) v = v.replaceAll(a, b); else throw new Error('không thấy đoạn shader: ' + a.slice(0, 50)); } q.fragmentShader = f; q.vertexShader = v; }); o.userData.nguyen = true; return o;
}
// Biến một người thành chất khác trong phim: g là thân hàm GLSL nhận c (màu đã tính), vG (điểm trên thân), uHoa (0 tới 1). Về 0 thì trả lại da cũ
export function hoa(F, ten, k, g) {
  const m = F?.mesh; if (!m?.material) return; const K = (F.hoa ??= {}); if (k <= 0) { if (K.goc) { m.material = K.goc; K.goc = null; } return; }
  if (!K[ten]) { const a = K.goc ?? m.material, q = new a.constructor({ side: a.side, defines: { ...a.defines }, vertexShader: '', fragmentShader: '', uniforms: { ...a.uniforms, uHoa: { value: 0 } } }); q.vertexShader = a.vertexShader.replace('void main(){', 'varying vec3 vG; void main(){ vG=position;'); q.fragmentShader = `${a.fragmentShader.replace('void main()', 'void goc_()')}\nuniform float uHoa; varying vec3 vG; vec3 hoa_(vec3 c){ ${g} }\nvoid main(){ goc_(); gl_FragColor.rgb=hoa_(gl_FragColor.rgb); }`; K[ten] = q; }
  if (m.material !== K[ten]) { K.goc ??= m.material; m.material = K[ten]; } K[ten].uniforms.uHoa.value = k;
}
