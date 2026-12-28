import * as THREE from 'three';
import { CELLS, NZ, U, VZ, WORLD_FULL, shared } from './glsl.js';
import { LITE } from './prefs.js';
import { SKIES, SKY_FN, SKY_VERT } from './sky.js';

const table = { value: null }; // bảng nhiễu của các hàm FULL: r g b a là bốn góc của ô
// Tính sẵn những thứ đắt nhất thành ảnh. Vẽ bằng card đồ hoạ nên nhanh hơn tính bằng JavaScript nhiều
export function bakeNoise(renderer) {
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), cam = new THREE.Camera(); quad.frustumCulled = false;
  const draw = (size, frag, more) => {
    const rt = new THREE.WebGLRenderTarget(size, size, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false, ...more });
    quad.material = new THREE.ShaderMaterial({ depthTest: false, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: frag });
    renderer.setRenderTarget(rt); renderer.render(quad, cam); renderer.setRenderTarget(null); quad.material.dispose(); return rt.texture;
  };
  const wrap = (n) => `(mod((v)+${n / 2}.,${n}.)-${n / 2}.)`; // ô âm giữ đúng số cũ, nên ranh giới ba thế giới giống bản máy tính
  table.value = draw(NZ, `#define CELL(v) ${wrap(NZ)}\n${CELLS} void main(){ vec2 i=floor(gl_FragCoord.xy); gl_FragColor=vec4(h21(CELL(i)),h21(CELL(i+vec2(1,0))),h21(CELL(i+vec2(0,1))),h21(CELL(i+1.))); }`, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  if (!LITE) { U.uNz.value = table.value; quad.geometry.dispose(); return; }
  U.uNz.value = draw(NZ, `#define CELL(v) ${wrap(NZ)}\n${CELLS} void main(){ gl_FragColor=vec4(vec3(h21(CELL(floor(gl_FragCoord.xy)))),1.); }`);
  U.uVz.value = draw(512, `#define CELL(v) ${wrap(VZ)}\n${CELLS} void main(){ gl_FragColor=vec4(voro(gl_FragCoord.xy*${VZ}./512.)/vec3(1.5,1.,1.),1.); }`);
  quad.geometry.dispose();
}

// Mỗi thế giới một hộp ảnh sáu mặt. Nghỉ giữa các mặt để máy yếu không bị trình duyệt cắt vì vẽ quá lâu
export async function bakeSkies(renderer, step = () => {}, size = 640) {
  const eyes = new THREE.CubeCamera(1, 1000, new THREE.WebGLCubeRenderTarget(1)); eyes.coordinateSystem = renderer.coordinateSystem; eyes.updateCoordinateSystem(); eyes.updateMatrixWorld();
  const dome = new THREE.SphereGeometry(400, 48, 32), all = new THREE.Group(), rts = SKY_FN.map(() => new THREE.WebGLCubeRenderTarget(size, { depthBuffer: false }));
  for (const fn of SKY_FN) { // mỗi trời một shader để dịch song song
    const ball = new THREE.Mesh(dome, new THREE.ShaderMaterial({ side: THREE.BackSide, depthTest: false, uniforms: shared({ uNz: table, uMoon: { value: new THREE.Vector3(0, -1, 0) } }), vertexShader: SKY_VERT,
      fragmentShader: `${WORLD_FULL + SKIES} void main(){ vec3 c=${fn}(normalize(vD)); gl_FragColor=vec4(sqrt(clamp(c,0.,4.)*.25)+(h21(gl_FragCoord.xy)-.5)/255.,1.); }` })); ball.frustumCulled = false; all.add(ball);
  }
  renderer.setRenderTarget(rts[0], 0); const ready = renderer.compileAsync(all, eyes.children[0]); renderer.setRenderTarget(null); await ready;
  for (let w = 0; w < 3; w++) {
    for (let f = 0; f < 6; f++) { renderer.setRenderTarget(rts[w], f); renderer.render(all.children[w], eyes.children[f]); renderer.setRenderTarget(null); renderer.getContext().flush(); step((w * 6 + f + 1) / 18); await new Promise((ok) => setTimeout(ok)); }
    U[`uSky${w}`].value = rts[w].texture;
  }
  dome.dispose(); for (const b of all.children) b.material.dispose();
}
