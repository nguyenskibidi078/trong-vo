import * as THREE from 'three';
import { MOON, SKY, SKY_HOLE, WORLD, shared } from './glsl.js';
import { LITE } from './prefs.js';

const HEAD = /* glsl */`
      varying vec3 vD; uniform vec4 uHole; uniform float uHoleR;
`, EARTH = /* glsl */`
      // ---------- Sơn mài: trăng vàng, mây ánh kim, sóng cổ ----------
      vec3 skyLac(vec3 d){
        float el=d.y, az=atan(d.x,d.z)+3.14159;
        vec2 dr=normalize(d.xz+1e-5);
        vec3 col=mix(vec3(.15,.012,.006),vec3(.006,.003,.004),smoothstep(-.02,.34,el));
        float a; col=moonOf(d,col,a);
        // mây: đường đồng mức vàng trên nền son then
        vec2 q=dr*2.4+vec2(el*8.5+uTime*.006,-el*5.); float f=fbm(q+fbm3(q*1.1)*.9);
        float mask=smoothstep(.47,.54,f)*smoothstep(-.02,.06,el)*smoothstep(.62,.22,el)*smoothstep(.165,.21,a+.05*vn(q*3.));
        float iso=abs(fract(f*11.)-.5); float w=fwidth(f*11.)*1.4;
        col=mix(col,vec3(.11,.008,.005)*(.6+f),mask*.9);
        col+=vec3(.62,.31,.085)*smoothstep(.040+w,.030,.5-iso)*mask*(.25+.65*vn(d.xz*60.+d.y*40.))*smoothstep(.60,.16,el);
        // sóng vảy nhiều lớp
        // vảy sóng xếp lớp: hàng trước che hàng sau, mỗi vảy một chất liệu
        if(el<.09){ for(int k=13;k>=0;k--){ float fk=float(k), hr=.0105*pow(1.29,fk);
          float top=.030-.0105*(pow(1.29,fk)-1.)/.29*.62+sin(uTime*.5+fk*1.7)*hr*.10;
          float n=floor(6.2832/(hr*2.3)); float x=az*n/6.2832+fk*.5+uTime*.02*(mod(fk,2.)<.5?1.:-1.); float id=floor(x);
          id=mod(id,n); float cy=top-hr+hr*.10*sin(id*2.4+uTime*.8); float r=length(vec2((fract(x)-.5)*2.12,(el-cy)/hr));
          if(r<1.){ float h=h21(vec2(id,fk)); float g=abs(fract(r*3.5+.02)-.5)*2., gw=fwidth(r*3.5)*2.2; float ln=smoothstep(.70-gw,.70+gw,g);
            vec3 fill=h<.10?vec3(.16,.010,.006):mix(vec3(.001,.014,.016),vec3(.004,.060,.054),r*r*(.5+h));
            vec3 au=vec3(.62,.34,.10)*(.30+.65*vn(vec2(x*7.,el*260.+fk))); float dim=mix(.35,1.,smoothstep(0.,5.,fk));
            vec3 c=mix(fill,au,ln*.85*dim); if(h>.93) c=mix(au*.9,fill,ln*.8);
            col=mix(c*(.55+.45*r),c*.25,smoothstep(.02,-.35,el)*.4); break; } } }
        return col;
      }

      // ---------- Thủy mặc: mặt trời son, núi mực nhiều lớp, sương ----------
      vec3 skyInk(vec3 d){
        float el=d.y; vec2 az=normalize(d.xz+1e-5);
        vec3 col=PAPER*(.985+.05*(fbm3(d.xz*9.)-.5));
        col=mix(col,inkOn(.33),smoothstep(.35,.85,fbm(vec2(az.x*2.+el*2.,az.y*2.)+4.))*smoothstep(.12,.8,el)*.8);
        vec3 S=normalize(vec3(-.52,.33,-.80)); float a=acos(clamp(dot(d,S),-1.,1.));
        col=mix(col,vec3(.62,.045,.025)*(.85+.3*fbm3(d.xy*40.)),smoothstep(.0785,.075,a+.004*vn(d.xy*50.)));
        for(int k=0;k<5;k++){ float fk=float(k);
          float fr=2.1+fk*.75; vec2 s=az*fr+vec2(fk*7.3,fk*3.1);
          float peaks=pow(fbm(s),1.7)*(1.05-fk*.13);
          float ridge=-.030-fk*.034+peaks*(.50+.16*vn(s*.6+3.))*(1.-fk*.10)+ (vn(az*70.+fk)-.5)*.010;
          float dep=ridge-el;
          if(dep>-.004){
            float fade=exp(-max(dep,0.)*(8.5+fk*2.2));                 // đậm ở đỉnh, tan vào sương
            float rough=.55+.75*fbm3(vec2(dot(az,vec2(7.,5.))*7.+dep*22.,dep*34.)+fk);
            float ink=(.24+fk*.33)*fade*(rough+.12)+smoothstep(.005,.0,abs(dep))*(.05+fk*.10);
            col=mix(col,PAPER*1.02,smoothstep(-.002,.002,dep)*.94);    // che núi phía sau
            col*=mix(vec3(1.),inkOn(clamp(ink*1.15,0.,.97))/PAPER,smoothstep(-.002,.002,dep)); } }
        float mist=smoothstep(.12,-.16,el); col=mix(col,PAPER*1.03,mist*.9*(.6+.5*fbm3(vec2(az.x*4.+uTime*.02,el*12.))));
        return col;
      }
`, SPACE = /* glsl */`
      // ---------- Thiên thể: ngân hà và hố đen dò tia thật ----------
      vec3 starf(vec3 d){ vec3 c=vec3(0.);
        for(int k=0;k<3;k++){ float s=42.+38.*float(k); vec3 p=d*s,i=floor(p); vec3 r=h33(i+float(k)*17.); vec3 o=fract(p)-.25-.5*r;
          float b=step(.90-.02*float(k),r.x); float g=smoothstep(.11,.0,length(o)); 
          c+=mix(vec3(1.,.72,.5),vec3(.65,.8,1.),r.y)*b*g*g*(.5+3.*r.z*r.z)*(.8+.2*sin(uTime*(1.+3.*r.y)+r.z*40.)); } return c; }
      vec3 deepSky(vec3 d){
        vec3 ax=normalize(vec3(.45,.8,.35)); float b=dot(d,ax); vec3 t1=normalize(cross(ax,vec3(0,0,1))),t2=cross(ax,t1); vec2 g=vec2(dot(d,t1),dot(d,t2));
        float band=exp(-b*b*11.); float n=fbm(g*3.+b*2.), n2=fbm(g*6.+vec2(b*9.,3.));
        vec3 c=vec3(.004,.003,.011)+band*(vec3(.13,.035,.23)*n*n*1.4+vec3(.34,.12,.06)*pow(n2,3.)*1.5);
        c*=1.-.75*band*smoothstep(.48,.62,fbm(g*5.+11.));
        c+=vec3(.008,.024,.07)*smoothstep(.4,.8,fbm3(d.xy*2.4+d.z));
        return c+starf(d)*(.8+band*1.3);
      }
      vec3 disk(vec3 p,vec3 rd){ float r=length(p); float a=uTime*.35+5.5/r; float c=cos(a),s=sin(a); vec2 q=mat2(c,-s,s,c)*p.xz;
        float st=fbm(q*.9)*.6+vn(vec2(r*7.,1.))*.5+vn(vec2(r*19.,4.))*.25;
        float den=smoothstep(2.55,3.1,r)*smoothstep(uHoleR,uHoleR*.535,r)*(.25+st);
        vec3 vel=normalize(vec3(-p.z,0.,p.x)); float dop=pow(1.+.52*dot(vel,-rd),2.6);
        vec3 hot=mix(vec3(1.,.20,.03),vec3(1.,.78,.50),smoothstep(6.5,2.8,r));
        return hot*den*dop*(.35+1.5*st*st); }
      vec3 skyCos(vec3 d){
        float D=uHole.w; vec3 B=normalize(uHole.xyz); float cb=dot(d,B); float b=D*sqrt(max(1.-cb*cb,0.));
        if(cb<0.||b>24.) return deepSky(d);
        vec3 tow=normalize(B-d*cb+1e-5);
        if(b>11.) return deepSky(normalize(d-tow*(-2./b)*pow(smoothstep(24.,11.,b),1.5)));
        // hệ trục của đĩa bồi tụ, nghiêng nhẹ so với mắt
        vec3 up=normalize(vec3(.18,1.,.10)-B*dot(vec3(.18,1.,.10),B)); vec3 rt=cross(up,B);
        float ti=.15; vec3 ny=up*cos(ti)-B*sin(ti), nz=B*cos(ti)+up*sin(ti);
        mat3 T=transpose(mat3(rt,ny,nz));
        vec3 pos=T*(d*max(D*cb-sqrt(max(122.-b*b,0.)),0.)-B*D), v=T*d; vec3 hv=cross(pos,v); float h2=dot(hv,hv);
        vec3 acc=vec3(0.); float tr=1.; bool fell=false;
        for(int i=0;i<STEPS;i++){ float r2=dot(pos,pos), r=sqrt(r2);
          if(r<1.){fell=true;break;} if(r>12.) break;
          float dt=max(.045,(r-.9)*.13)*STRIDE; v+=-1.5*h2*pos/(r2*r2*r)*dt; vec3 np=pos+v*dt;
          if(pos.y*np.y<0.){ vec3 hp=mix(pos,np,pos.y/(pos.y-np.y)); float hr=length(hp); if(hr>2.5&&hr<8.7){ vec3 e=disk(hp,normalize(v)); acc+=e*tr; tr*=1.-clamp(dot(e,vec3(.42)),0.,.9); } }
          acc+=vec3(1.,.5,.2)*tr*dt*.006*smoothstep(3.4,1.5,r);
          pos=np; }
        vec3 bg=fell?vec3(0.):deepSky(normalize(transpose(T)*v));
        return acc+bg*tr;
      }
`;
// Cả ba bầu trời tính đủ, để vẽ thẳng trên máy tính và để tính sẵn cho cảnh nhẹ
export const SKIES = HEAD + MOON + '#define STEPS 110\n#define STRIDE 1.\n' + EARTH + SPACE;
export const SKY_FN = ['skyLac', 'skyInk', 'skyCos'];
export const SKY_VERT = `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }`;

// Máy tính: mỗi thế giới một vòm, chỉ tô phần trời của mình. Gộp cả ba vào một shader thì riêng nó đã phải dịch gần sáu giây, tách ra thì dịch song song và bỏ được các nhánh rẽ
export function buildSky(scene) {
  const dome = new THREE.SphereGeometry(400, 48, 32);
  for (const w of LITE ? [0] : [0, 1, 2]) {
    const m = new THREE.Mesh(dome, new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: shared(), vertexShader: SKY_VERT,
      fragmentShader: WORLD + (LITE ? HEAD + '#define STEPS 56\n#define STRIDE 1.9\n' + SKY + SPACE : SKIES) + /* glsl */`
        void main(){
          vec3 d=normalize(vD);
          vec2 xz=d.xz*42./(abs(d.y)*1.1+.55); vec2 t=terr(xz); vec3 col;
          ${LITE ? `if(t.x<1.5||uHole.w==${SKY_HOLE[3].toFixed(1)}) col=skyOf(t.x,d); else col=skyCos(d); // hố đen chỉ tính thẳng lúc nó lao tới trong cutscene` : `if(t.x!=${w}.) discard; t.x=${w}.; col=${SKY_FN[w]}(d);`}
          float e=t.y;
          if(t.x<.5) col+=vec3(1.4,.75,.2)*smoothstep(.9,.0,e)*step(.35,vn(d.xy*110.));
          else if(t.x<1.5) col*=mix(vec3(.05),vec3(1.),smoothstep(0.,4.,e+3.*(fbm3(d.xy*14.+d.z*9.)-.4)));
          else col+=vec3(2.0,.75,.22)*exp(-e*2.6)+vec3(.10,.025,.17)*exp(-e*.4);
          gl_FragColor=vec4(col*(1.-.72*uDark),1.);
        }`,
    }));
    m.renderOrder = 1; m.frustumCulled = false; // vẽ sau cùng, chỉ tô chỗ chưa bị che
    scene.add(m);
  }
}
