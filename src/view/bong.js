// Bóng để lại: chụp đúng dáng của người tại một khoảnh khắc rồi cho tan dần thành ánh sáng. Dùng lại lưới của tướng, chỉ chép bộ xương nên nhẹ
import * as THREE from 'three';
import { NOISE, shared } from './glsl.js';

const VERT = `#include <common>
#include <skinning_pars_vertex>
varying vec3 vW,vN; void main(){
#include <skinbase_vertex>
#include <beginnormal_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
vec4 w=modelMatrix*vec4(transformed,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*objectNormal); gl_Position=projectionMatrix*viewMatrix*w; }`;
const FRAG = NOISE + /* glsl */`uniform float uTime,uQ; uniform vec3 uHot,uRim; varying vec3 vW,vN;
void main(){ float n=fbm3(vW.xy*3.5+vW.z*2.1+floor(uTime*18.)*3.7); if(n<uQ*1.05-.12) discard; vec3 V=normalize(cameraPosition-vW); float nv=abs(dot(normalize(vN),V)),r=pow(1.-nv,1.8),e=smoothstep(.10,.0,n-uQ*1.05+.12)*step(.02,uQ),k=(1.-uQ)*smoothstep(1.2,3.6,distance(vW,cameraPosition)); vec3 c=mix(uRim*.35,uHot,r)*(r*1.2+.10)*k+uHot*e*.9*k; gl_FragColor=vec4(c,(.30+.45*r)*k); }`;
// hot: màu mép, rim: màu thân. Trả về vật thể, uQ chạy 0 tới 1 là tan hết
export function bong(M, hot = [0.5, 1.2, 3], rim = [0.28, 0.12, 1.1]) {
  const src = M?.fig?.mesh; if (!src?.isSkinnedMesh) return null; const from = src.skeleton; src.updateWorldMatrix(true, false); from.update();
  const skel = new THREE.Skeleton(from.bones, from.boneInverses); skel.boneMatrices = Float32Array.from(from.boneMatrices); skel.update = () => {}; // xương đứng yên từ lúc chụp
  const m = new THREE.SkinnedMesh(src.geometry, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: VERT, fragmentShader: FRAG, uniforms: shared({ uQ: { value: 0 }, uSeed: { value: 0 }, uHot: { value: new THREE.Vector3(...hot) }, uRim: { value: new THREE.Vector3(...rim) } }) }));
  m.skeleton = skel; m.bindMode = src.bindMode; m.bindMatrix.copy(src.bindMatrix); m.bindMatrixInverse.copy(src.bindMatrixInverse); m.matrixAutoUpdate = false; m.matrix.copy(src.matrixWorld); m.matrixWorld.copy(src.matrixWorld); m.frustumCulled = false; m.renderOrder = 4; m.userData.noShade = true; m.material.addEventListener('dispose', () => skel.dispose()); return m;
}
