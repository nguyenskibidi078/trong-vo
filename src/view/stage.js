import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { NOISE, U } from './glsl.js';
import { buildDrum } from './drum.js';
import { buildSky } from './sky.js';
import { bakeNoise, bakeSkies } from './bake.js';
import { TOUCH } from './device.js';
import { LITE } from './prefs.js';
import { BUILT } from './assets.js';
import { step as luc } from './luc.js';

const FINAL = NOISE + /* glsl */`
uniform sampler2D tDiffuse,uPage,uGlow; uniform float uTime,uFlood,uClear,uUnder,uTeal,uBlack,uBars,uAsp,uDrain,uFlash,uStroke,uNeg,uTear; uniform float uBlot; uniform vec2 uCut; uniform vec4 uLens[3],uSong[3],uHit; varying vec2 vT;
#ifdef CUT
// ---------- Trang giấy của Nhất Bút ----------
float cutY(float x){ return uCut.x+uCut.y*x+.016*sin(x*6.+1.); } // đường chém: cao độ theo x trên trang
vec3 penned(vec2 p,vec3 c){ // nét chém, p là toạ độ trang
  float s=(p.y-cutY(p.x))/length(vec2(1.,uCut.y/uAsp)), head=smoothstep(uStroke*1.2,uStroke*1.2-.05,p.x+.06*vn(vec2(s*60.,2.)));
  if(uStroke>.001){ float w=.112*(.34+.66*smoothstep(-.05,.40,p.x))*(1.-.30*smoothstep(.70,1.1,p.x))+.014*(vn(vec2(p.x*9.,1.))-.5)+.009*(vn(vec2(p.x*46.,sign(s)*7.))-.5), d=w-abs(s);
    float dry=smoothstep(.20,.40,fbm3(vec2(p.x*2.6,s*62.+3.))+.62*(1.-smoothstep(.22,.92,p.x))-.10*smoothstep(.75,1.,p.x)); // cuối nét khô mực, lộ thớ giấy
    vec2 g=vec2(p.x*uAsp,p.y)*15.,i=floor(g),h=h22(i); float drop=step(.50,h21(i+4.))*smoothstep(.0,.05,.34*h.x*exp(-max(abs(s)-w,0.)*13.)-length(fract(g)-.35-.3*h));
    float s2=s+w*.92,d2=w*.42-abs(s2); c=mix(c,vec3(.80,.034,.016),smoothstep(0.,.006,d2)*smoothstep(.30,.48,fbm3(vec2(p.x*3.1+5.,s*70.))+.40*(1.-smoothstep(.1,.8,p.x)))*head); // vệt son kéo theo dưới nét mực
    c=mix(c,vec3(.010,.011,.016),max(smoothstep(0.,.005,d)*dry,drop)*head); }
  return c; }
#endif
void main(){ vec2 uv=vT,q=vec2(vT.x*uAsp,vT.y);
  // không gian méo quanh hố đen: xy là tâm trên màn hình, z bán kính, w độ mạnh
  for(int i=0;i<3;i++){ if(uLens[i].w>0.){ vec2 d=(uv-uLens[i].xy)*vec2(uAsp,1.); float r=length(d)/uLens[i].z; if(r<1.){ float k=uLens[i].w*(1.-r)*(1.-r)/(r+.18); uv-=d/vec2(uAsp,1.)*k; } } }
  for(int i=0;i<3;i++){ if(uSong[i].w>0.){ vec2 d=(uv-uSong[i].xy)*vec2(uAsp,1.); float r=length(d),x=(r-uSong[i].z)/(.05+.22*uSong[i].z); if(abs(x)<1.) uv+=d/max(r,.001)/vec2(uAsp,1.)*uSong[i].w*(1.-x*x)*(1.-x*x); } } // sóng ép của cú nện: một vành không khí bị đẩy ra
#ifdef CUT
  uv+=uUnder*vec2(sin(uv.y*17.+uTime*2.6),cos(uv.x*13.+uTime*2.1))*.0035;
  float line=uFlood*1.3-.12+.035*sin(q.x*5.+uTime*7.)+.09*(fbm3(vec2(q.x*3.+uTime,uTime*2.))-.5), dep=line-uv.y;
  if(uFlood>.001&&dep>0.) uv+=vec2(vn(q*7.+uTime*3.)-.5,vn(q*7.+9.-uTime*3.)-.5)*.05*smoothstep(0.,.1,dep);
#endif
  vec3 c;
  if(uHit.z>.002){ // nhoè toả ra từ điểm va, ba màu lệch nhau
    vec2 d=uv-uHit.xy; c=vec3(0.); float w=0.,j=h21(vT*vec2(1733.,1301.)); for(int i=0;i<7;i++){ float f=(float(i)+j)/7.,k=1.-.6*f; vec2 p=uv-d*uHit.z*f,o=d*uHit.z*.30; c+=k*vec3(texture2D(tDiffuse,p-o).r,texture2D(tDiffuse,p).g,texture2D(tDiffuse,p+o).b); w+=k; } c/=w;
  } else c=texture2D(tDiffuse,uv).rgb;
  ${LITE ? 'c+=texture2D(uGlow,uv).rgb;' : ''}
  if(uHit.w>.001){ // khung hình nhấn: nền đen, chỉ còn đường viền và tia chém màu giấy. Nền trắng sẽ loé cả màn hình, hại mắt
    vec2 d=(vT-uHit.xy)*vec2(uAsp,1.); float l=dot(texture2D(tDiffuse,vT).rgb,vec3(.3,.55,.15)),r=length(d),ray=smoothstep(.70,.76,vn(vec2(atan(d.y,d.x)*24.,3.)))*smoothstep(.14,.5,r); vec2 o=vec2(.0022/uAsp,.0022); float g=abs(l-dot(texture2D(tDiffuse,vT+o).rgb,vec3(.3,.55,.15)))+abs(l-dot(texture2D(tDiffuse,vT+vec2(o.x,-o.y)).rgb,vec3(.3,.55,.15))); c=mix(c,mix(vec3(.010,.008,.012),vec3(.86,.80,.70),max(smoothstep(.25,.6,g),ray)),uHit.w); }
  if(uBlot>0.){ // mực của hình nhân bắn vào mắt: mấy vệt loang rồi chảy xuống. uBlot là số nhịp còn lại
    float m=0.,g=144.-uBlot; for(int i=0;i<7;i++){ vec2 h=h22(vec2(float(i)*3.7+1.,5.3)),d=q-vec2((float(i)+.5)/7.*uAsp+(h.x-.5)*.2,.24+.58*h.y); float r=(.12+.10*h.y)*(.5+.5*min(1.,g/5.)),e=length(d)+.07*(vn(d*20.+h*9.)-.5)+.02*(vn(d*66.)-.5),w=.009+.010*h.x;
      m=max(m,max(smoothstep(r,r-.012,e),smoothstep(w,w-.005,abs(d.x-(h.y-.5)*r))*step(-r*.6-(.05+.24*h.x)*min(1.,g/70.),d.y)*step(d.y,0.))); }
    c=mix(c,vec3(.006,.007,.010),m*.97*smoothstep(0.,40.,uBlot)); }
#ifdef CUT
  c=mix(c,c*vec3(.62,.88,.86)+vec3(0.,.004,.006),uUnder*.7);
  if(uFlood>.001){ float body=smoothstep(0.,mix(.42,1.6,uClear),dep); vec3 w=mix(vec3(.008,.13,.125),vec3(.001,.022,.026),smoothstep(0.,.8,dep));
    if(dep>0.) c=mix(c*mix(vec3(.35,.85,.80),vec3(.86,.97,.95),uClear),w,body*mix(1.,.32,uClear));
    float b1=fbm3(q*13.+vec2(0.,uTime*2.)),b2=fbm3(q*31.-uTime*2.),fo=smoothstep(.045,.0,abs(dep-.014)-.06*b1)*smoothstep(.34,.66,b1*.6+b2*.5); c=mix(c,vec3(.74,.96,1.)*(.65+.45*b2),fo*min(1.,uFlood*6.)); }
  c=mix(c,vec3(.001,.022,.026),uTeal);
  float giu=uDrain>1.5?smoothstep(.10,.26,(min(c.g,c.b)-c.r)/max(c.b,.01))*smoothstep(.02,.10,c.b):0.; c=mix(c,dot(c,vec3(.3,.55,.15))*vec3(1.055,1.,.89),min(uDrain,1.)*(1.-giu)); // rút hết màu, còn sắc giấy ngà; uDrain 2: chừa lại lửa hồ đang cháy
  if(uTear>0.){ // trang giấy chụp lại, rách đôi theo nét bút, sau lưng là sân đấu thật
    float L=length(vec2(1.,uCut.y/uAsp)),G=.95*pow(uTear,1.6),sh=0.,got=0.; vec2 n=vec2(-uCut.y/uAsp,1.)/L,mid=vec2(.5,cutY(.5)),z=mid+(vT-mid)/(1.+1.9*uTear*uTear); vec3 pg=vec3(0.);
    for(int k=0;k<2;k++){ float s=k==0?1.:-1.,g=G*smoothstep(0.,.8,uTear*4.2-z.x); vec2 q=vec2(z.x*uAsp,z.y)-s*(n*g-vec2(n.y,-n.x)*.11*smoothstep(0.,.16,uTear)),p=vec2(q.x/uAsp,q.y);
      float jag=.022*(vn(vec2(p.x*7.,1.))-.5)+.011*(vn(vec2(p.x*37.,5.))-.5)+.005*(vn(vec2(p.x*150.,9.))-.5), e=s*((p.y-cutY(p.x))/L-jag);
      if(e>0.&&got<.5){ got=1.; pg=penned(p,texture2D(uPage,p).rgb); float open=smoothstep(0.,.03,g);
        pg=mix(pg,vec3(.90,.865,.78)*(.86+.2*vn(p*vec2(260.,90.))),open*smoothstep(.004,.0,e-.015*vn(vec2(p.x*80.,s*3.))));  // xơ giấy trắng ở mép rách
        pg*=1.-.40*open*exp(-e*13.); }                                                                                       // mép cong lên nên tối
      else sh=max(sh,exp(-max(-e,0.)*13.)); }
    c=mix(c*(1.-.65*sh*(1.-uTear))+vec3(2.2,.16,.05)*sh*pow(1.-uTear,3.),pg,got); // ánh son hắt ra từ vết rách
  } else if(uStroke>.001) c=penned(vT,c);
  if(uNeg>0.) c=mix(vec3(.92,.875,.78)*smoothstep(.34,.05,dot(c,vec3(.3,.55,.15))),vec3(1.1,.05,.02),smoothstep(.12,.34,c.r-c.g)); // âm bản, giữ nguyên màu son
  c=c*(1.+7.*uFlash)+uFlash*uFlash*vec3(1.6,1.5,1.36); // loé như máy ảnh dư sáng, tan nhanh và không để lại sương
  c*=1.-uBlack;
#endif
  c*=1.-.34*dot(vT-.5,vT-.5)*1.7;
  c=mix(c,.80+.22*(1.-exp(-(c-.80)/.42)),step(.80,c));                       // cuộn vùng sáng
  c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));  // sang sRGB
  c=mix(c,c*c*(3.-2.*c),.42);
  c+=(h21(vT*vec2(1931.,1097.)+fract(uTime))-.5)*.012;
#ifdef CUT
  float bar=uBars*.105; if(vT.y<bar||vT.y>1.-bar) c=vec3(0.);
#endif
  gl_FragColor=vec4(c,1.); }`;

const TOP = TOUCH ? 1.25 : 1.5, AA = LITE ? 2 : 4; // điện thoại vẽ thưa hơn, màn hình nhỏ nên khó nhận ra
const MOST = TOUCH ? 1.75 : 2, SHARP = { low: TOUCH ? 0.4 : 0.6, mid: TOUCH ? 0.65 : 0.8, high: 1 }; // độ nét người chơi tự chọn, tính theo mức cao nhất của máy
export function buildStage() {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.debug.checkShaderErrors = !BUILT; // hỏi lỗi là bắt máy đứng chờ card đồ họa, bản đưa lên mạng thì khỏi
  renderer.setClearColor(0x000000); document.body.prepend(renderer.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, 0.08, 1000);
  bakeNoise(renderer); buildSky(scene); buildDrum(renderer, scene, TOUCH ? [512, 288] : [1024, 576], TOUCH ? 2048 : 4096); // hoa văn 4096 ngốn khoảng 85 MB bộ nhớ, nhiều điện thoại không kham nổi
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: AA, resolveDepthBuffer: false, storeMultisampledDepthBuffer: false, storeMultisampledColorBuffer: !LITE }));
  const main = new RenderPass(scene, cam); composer.addPass(main);
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.26, 0.5, 1.05);
  bloom.materialHighPassFilter.fragmentShader = bloom.materialHighPassFilter.fragmentShader.replace('65504.0', '32.0'); // một điểm hỏng sáng vô hạn thì cùng lắm thành một đốm, không loé trắng cả màn hình
  // Cảnh nhẹ: quầng sáng làm ở một phần tư số điểm, và FINAL cộng nó vào. Cộng thẳng vào khung cảnh như máy tính thì khung khử răng cưa phải nạp lại rồi gộp thêm một lần, GPU điện thoại rất sợ việc đó
  if (LITE) { bloom._basic.visible = bloom.blendMaterial.visible = false; const f = bloom.materialHighPassFilter; f.fragmentShader = f.fragmentShader.replace('texture2D( tDiffuse, vUv )', '(texture2D(tDiffuse,vUv+o)+texture2D(tDiffuse,vUv-o)+texture2D(tDiffuse,vUv+vec2(o.x,-o.y))+texture2D(tDiffuse,vUv-vec2(o.x,-o.y)))*.25').replace('main() {', 'main() { vec2 o=1./vec2(textureSize(tDiffuse,0));'); } // lấy đủ 16 điểm, không thì tia sáng mảnh nhấp nháy
  const halo = !LITE ? bloom : { enabled: true, needsSwap: false, setSize: (w, h) => bloom.setSize(w / 2, h / 2), render: (r, to, from) => { bloom.renderToScreen = true; bloom.render(r, to, from); } }; composer.addPass(halo);
  const ev = Object.fromEntries(['uFlood', 'uClear', 'uUnder', 'uTeal', 'uBlack', 'uBars', 'uDrain', 'uFlash', 'uStroke', 'uNeg', 'uTear'].map((k) => [k, { value: 0 }]));
  const final = new ShaderPass(new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, uTime: U.uTime, uNz: U.uNz, uVz: U.uVz, uAsp: { value: 1 }, uLens: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, uSong: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, uHit: { value: new THREE.Vector4(0.5, 0.5, 0, 0) }, uBlot: { value: 0 }, uPage: { value: null }, uGlow: { value: bloom.renderTargetsHorizontal[0].texture }, uCut: { value: new THREE.Vector2() }, ...ev }, vertexShader: 'varying vec2 vT; void main(){ vT=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: FINAL }));
  composer.addPass(final); const post = final.uniforms, lean = final.material, full = new THREE.ShaderMaterial({ defines: { CUT: 1 }, uniforms: post, vertexShader: lean.vertexShader, fragmentShader: FINAL }); // lúc đánh nhau dùng bản gọn, bỏ hẳn phần của cutscene

  let top = Math.min(devicePixelRatio, TOP), scale = top, aa = AA, least = 0.6, plain = false;
  const tiny = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: AA }), tried = new WeakSet();
  function size(w = innerWidth, h = innerHeight, s = scale) {
    renderer.setPixelRatio(s); renderer.setSize(w, h, s === scale); composer.setPixelRatio(s); composer.setSize(w, h);
    cam.aspect = w / h; post.uAsp.value = w / h; cam.updateProjectionMatrix();
  }
  addEventListener('resize', () => size()); size();
  renderer.domElement.addEventListener('webglcontextrestored', () => { bakeNoise(renderer); if (LITE) bakeSkies(renderer); }); // rời sang app khác rồi quay lại, điện thoại có thể đã xoá bộ nhớ card; three tự nạp lại mọi thứ trừ ảnh tính sẵn
  const p = new THREE.Vector3(); let page = null;
  return {
    renderer, scene, cam, main, post, size,
    // px mỗi mét ở khoảng cách 1 m, để hạt giữ đúng cỡ khi đổi độ phân giải
    px: () => (innerHeight * scale) / (2 * Math.tan((cam.fov * Math.PI) / 360)),
    quality(k) { scale = Math.min(top, Math.max(least, scale * k)); size(); return scale; },
    // Theo cài đặt đồ họa. Trả về đúng mức đầu, việc tự hạ độ nét bắt đầu lại từ đó
    look({ sharp, smooth, glow }) {
      scale = top = sharp === 'auto' ? Math.min(devicePixelRatio, TOP) : Math.max(0.6, Math.min(devicePixelRatio, MOST) * SHARP[sharp]); aa = smooth === 'on' ? AA : 0; plain = LITE && sharp === 'low'; least = sharp === 'low' ? 0.45 : 0.6;
      for (const rt of [composer.renderTarget1, composer.renderTarget2, tiny]) if (rt.samples !== aa) { rt.samples = aa; rt.dispose(); }
      halo.enabled = glow === 'on'; post.uGlow.value = halo.enabled ? bloom.renderTargetsHorizontal[0].texture : null; size();
    },
    get scale() { return scale; }, get least() { return least; },
    get plain() { return plain; }, // cảnh nhẹ mà độ nét còn để thấp: máy rất yếu, bỏ bóng đổ thật, chỉ còn bóng tròn dưới chân
    // Biên dịch đúng cho khung vẽ có hậu kỳ. Không đặt đích thì three biên dịch bản vẽ thẳng ra màn hình, game không dùng tới, và lần vẽ đầu phải biên dịch lại
    pack: (list) => { const g = new THREE.Group(); g.add(...list); return g; },
    compile(s) { renderer.setRenderTarget(composer.renderTarget1); const p = renderer.compileAsync(s, cam); renderer.setRenderTarget(null); return p; },
    // Vẽ nháp mỗi shader một lần vào khung tí hon, mỗi nhịp một cái. Dịch xong thôi chưa đủ: lần vẽ đầu card vẫn bắt máy chờ, tung chiêu nào lần đầu là khựng ở chiêu ấy
    async taste(root) {
      const list = []; root.traverse((o) => { if (o.material && !o.material.length && o.onBeforeRender === THREE.Object3D.prototype.onBeforeRender) list.push(o); });
      for (const o of list) {
        const key = renderer.properties.get(o.material).currentProgram; if (!key || tried.has(key)) continue; tried.add(key);
        const was = [o.visible, o.frustumCulled, o.layers.mask]; o.visible = true; o.frustumCulled = false; o.layers.mask = cam.layers.mask;
        renderer.setRenderTarget(tiny); renderer.render(o, cam); renderer.setRenderTarget(null); [o.visible, o.frustumCulled, o.layers.mask] = was; await new Promise((ok) => setTimeout(ok, 16));
      }
    },
    // Hai bản hậu kỳ vẽ thẳng ra màn hình nên phải dịch đúng cho màn hình
    compilePost() { const g = new THREE.Group(), q = new THREE.PlaneGeometry(2, 2); g.add(new THREE.Mesh(q, lean), new THREE.Mesh(q, full)); return renderer.compileAsync(g, cam); },
    bake: (step) => (LITE ? bakeSkies(renderer, step) : step(1)),
    // chụp cảnh đang dựng thành trang giấy để xé
    snap() {
      const q = renderer.getDrawingBufferSize(new THREE.Vector2()); page ??= new THREE.WebGLRenderTarget(q.x, q.y, { type: THREE.HalfFloatType, samples: aa });
      renderer.setRenderTarget(page); renderer.render(scene, cam); renderer.setRenderTarget(null); post.uPage.value = page.texture;
    },
    clearPost() { for (const k in ev) ev[k].value = 0; post.uHit.value.set(0.5, 0.5, 0, 0); post.uBlot.value = 0; post.uPage.value = null; page?.dispose(); page = null; main.scene = scene; },
    lens(list) {
      post.uLens.value.forEach((q, i) => {
        q.w = 0; if (!list[i]) return; const [at, r] = list[i], d = p.copy(at).sub(cam.position).length(); p.copy(at).project(cam); if (p.z > 1 || d < 1) return;
        q.set(p.x / 2 + 0.5, p.y / 2 + 0.5, Math.min(0.75, r / (2 * d * Math.tan((cam.fov * Math.PI) / 360))), 0.30);
      });
    },
    render() { final.material = Object.values(ev).some((u) => u.value) ? full : lean; const was = U.uDark.value; U.uDark.value = Math.max(was, luc(main.camera, post)); composer.render(); U.uDark.value = was; },
  };
}
