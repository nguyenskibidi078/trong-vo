// Lấy khung hình của các con vật cũ (legend.js, ink.js) làm phôi cho Blender nặn tiếp: node art/fx/xuat.mjs <thư mục ra>. Mỗi mảnh rời một mục: phần, aL, đỉnh, uv, tam giác
import { writeFileSync } from 'node:fs'; import { fabled } from '../../src/view/legend.js'; import { inked } from '../../src/view/ink.js';
const out = process.argv[2], dump = (name, g) => {
  const n = g.attributes.position.count, p = g.attributes.position.array, t = g.attributes.uv.array, m = g.attributes.aM.array, l = g.attributes.aL?.array, I = g.index.array, up = Int32Array.from({ length: n }, (_, i) => i), root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < I.length; i += 3) { const a = root(I[i]); up[root(I[i + 1])] = a; up[root(I[i + 2])] = a; } const parts = new Map(), at = new Int32Array(n);
  for (let i = 0; i < n; i++) { const r = root(i); let q = parts.get(r); if (!q) parts.set(r, (q = { m: m[i], l: l ? [...l.slice(i * 4, i * 4 + 4)] : null, v: [], t: [], f: [] })); at[i] = q.v.length; q.v.push([0, 1, 2].map((k) => +p[i * 3 + k].toFixed(4))); q.t.push([+t[i * 2].toFixed(4), +t[i * 2 + 1].toFixed(4)]); }
  for (let i = 0; i < I.length; i += 3) parts.get(root(I[i])).f.push([at[I[i]], at[I[i + 1]], at[I[i + 2]]]); const L = [...parts.values()].filter((q) => q.f.length); writeFileSync(`${out}/phoi-${name}.json`, JSON.stringify(L)); console.log(name, L.length, 'mảnh', I.length / 3, 'tam giác', L.map((q) => q.m).join(' ').slice(0, 160));
};
for (const k of ['steed', 'iron', 'tusker', 'cock', 'clump']) dump(k, fabled(k).geometry); for (const k of ['tiger', 'crane', 'head']) dump(k, inked(k).geometry);
