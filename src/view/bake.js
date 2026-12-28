import * as THREE from 'three';
import { FULL, NZ, U, VZ, WORLD_FULL, shared } from './glsl.js';
import { SKIES, SKY_VERT } from './sky.js';

// Tính sẵn những thứ đắt nhất thành ảnh, chỉ dùng cho cảnh nhẹ. Vẽ bằng card đồ hoạ nên nhanh hơn tính bằng JavaScript nhiều
export function bakeNoise(renderer) {
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), cam = new THREE.Camera(); quad.frustumCulled = false;
  const draw = (size, frag) => {
    const rt = new THREE.WebGLRenderTarget(size, size, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false });
    quad.material = new THREE.ShaderMaterial({ depthTest: false, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: frag });
    renderer.setRenderTarget(rt); renderer.render(quad, cam); renderer.setRenderTarget(null); quad.material.dispose(); return rt.texture;
  };
  const wrap = (n) => `(mod((v)+${n / 2}.,${n}.)-${n / 2}.)`; // ô âm giữ đúng số cũ, nên ranh giới ba thế giới giống bản máy tính
  U.uNz.value = draw(NZ, `#define CELL(v) ${wrap(NZ)}\n${FULL} void main(){ gl_FragColor=vec4(vec3(h21(CELL(floor(gl_FragCoord.xy)))),1.); }`);
  U.uVz.value = draw(512, `#define CELL(v) ${wrap(VZ)}\n${FULL} void main(){ gl_FragColor=vec4(voro(gl_FragCoord.xy*${VZ}./512.)/vec3(1.5,1.,1.),1.); }`);
  quad.geometry.dispose();
}

// Mỗi thế giới một hộp ảnh sáu mặt. Nghỉ giữa các mặt để máy yếu không bị trình duyệt cắt vì vẽ quá lâu
export async function bakeSkies(renderer, size = 640) {
  const who = { value: 0 }, eyes = new THREE.CubeCamera(1, 1000, new THREE.WebGLCubeRenderTarget(1)); eyes.coordinateSystem = renderer.coordinateSystem; eyes.updateCoordinateSystem(); eyes.updateMatrixWorld();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthTest: false, uniforms: shared({ uWho: who, uMoon: { value: new THREE.Vector3(0, -1, 0) } }), vertexShader: SKY_VERT,
    fragmentShader: `${WORLD_FULL + SKIES} uniform int uWho; void main(){ vec3 d=normalize(vD),c=uWho==0?skyLac(d):uWho==1?skyInk(d):skyCos(d); gl_FragColor=vec4(sqrt(clamp(c,0.,4.)*.25)+(h21(gl_FragCoord.xy)-.5)/255.,1.); }` })); ball.frustumCulled = false;
  for (who.value = 0; who.value < 3; who.value++) {
    const rt = new THREE.WebGLCubeRenderTarget(size, { depthBuffer: false });
    for (let f = 0; f < 6; f++) { renderer.setRenderTarget(rt, f); renderer.render(ball, eyes.children[f]); renderer.setRenderTarget(null); renderer.getContext().flush(); await new Promise((ok) => setTimeout(ok)); }
    U[`uSky${who.value}`].value = rt.texture;
  }
  ball.geometry.dispose(); ball.material.dispose();
}
