import { useEffect, useRef, useState } from "react";
import * as T from "three";
type Props = {
  src: string | HTMLCanvasElement;
  hero?: boolean;
  version?: string;
  finish?: string;
  angle?: number;
  top?: boolean;
  lighting?: string;
  pose?: number;
};
export const profile = [
  [0.001, -2.55],
  [0.78, -2.6],
  [0.84, -2.595],
  [0.85, -2.49],
  [0.98, -2.36],
  [1, -2.29],
  [1, 2.22],
  [0.98, 2.32],
  [0.855, 2.5],
  [0.88, 2.53],
  [0.88, 2.6],
  [0.81, 2.61],
  [0.79, 2.52],
  [0.001, 2.53],
];
function makeScene(el: HTMLCanvasElement, hero: boolean) {
  const gl = el.getContext("webgl2", {
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  if (!gl) return null;
  const renderer = new T.WebGLRenderer({
    canvas: el,
    context: gl,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  renderer.setSize(hero ? 540 : 900, hero ? 1320 : 1650, false);
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-1.6, 1.6, 2.94, -2.94, 0.1, 100);
  if (hero) {
    cam.left = -1.11;
    cam.right = 1.11;
    cam.top = 2.71;
    cam.bottom = -2.71;
    cam.updateProjectionMatrix();
  }
  cam.position.set(0, 1, 14);
  cam.lookAt(0, 0, 0);
  const geom = new T.LatheGeometry(
    profile.map(([x, y]) => new T.Vector2(x, y)),
    144,
  );
  const pos = geom.attributes.position,
    uv = geom.attributes.uv;
  for (let i = 0; i < pos.count; i++)
    uv.setXY(i, uv.getX(i) + 0.5, pos.getY(i) / 5.22 + 0.5);
  const mat = new T.ShaderMaterial({
    uniforms: {
      print: { value: null },
      wet: { value: hero ? 1 : 0 },
      finish: { value: 0 },
      light: { value: 0 },
    },
    vertexShader: `varying vec2 st; varying vec3 norm; varying float height;
void main(){norm=normalMatrix*normal;st=uv;height=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 st; varying vec3 norm; varying float height;
uniform sampler2D print;uniform float finish,light,wet;
// Screen-independent condensation. Drop centers live on the label, glints face the lights.
vec3 drop(vec2 coord){
 vec2 cell=floor(coord);
 vec3 h=fract(vec3(cell.xyx)*vec3(.1031,.103,.0973));
 h+=dot(h,h.yzx+33.33);
 vec3 rnd=fract((h.xxy+h.yzz)*h.zyx);
 vec2 v=(fract(coord)-.5+(rnd.xy-.5)*.36)/(.042+.22*pow(rnd.z,5.));
 float mask=1.-smoothstep(.65,1.,dot(v,v));
 return vec3(v*mask,mask);
}
float strip(float x,float c,float w){float d=(x-c)/w;return exp(-d*d);}
void main(){
vec3 n=normalize(norm);float x=n.x+light*.15;
float edge=pow(1.-abs(n.z),2.);
bool rim=height>2.51||height< -2.49;
vec3 ink=rim?vec3(.44,.45,.47):texture2D(print,st).rgb;
if(finish==3.&&!rim)ink=mix(ink,ink*(.8+.75*cos(vec3(1,3,5)+x*7.+height*2.)),.76);
float sheen=rim?1.:finish==1.?.02:finish==2.?.42:.16;
float key=strip(x,-.56,.2)+.63*strip(x,.43,.105)+.7*strip(abs(n.x),.94,.055);
vec3 lit=ink*(.48+.42*abs(n.z)+key*.32)+sheen*(key*key+.32*edge);
lit+=pow(abs(n.y),3.)*.12;
if(rim)lit*=.6+.38*sin(height*69.)+.2*cos(18.*x);
if(wet>0.){
 if(rim){
   lit=vec3(.92,.95,1.)*(.04+(.48+.36*cos(height*78.))*(.84+.4*sin(x*16.)+.12*cos(x*23.))+1.12*key);
 }else{
   lit=ink*(.58+.46*abs(n.z)+.58*key-.35*strip(x,.76,.14))+.13*key*key;
   lit+=.75*strip(abs(x),.96,.033)+.28*strip(x,-.48,.06)*abs(n.y);
   vec2 uv=fract(st)*vec2(6.28,5.22);
   vec3 a=drop(uv*vec2(8.,7.)),b=drop(uv*vec2(20.,19.));
   vec3 water=a.z>b.z?a:b;
   lit*=1.-.44*water.z+.26*water.y;
   lit+=(vec3(.85,.93,1.)*((1.-smoothstep(.03,.35,length(water.xy-vec2(-.32,.43))))+.55*(1.-smoothstep(.08,.42,length(water.xy-vec2(.22,-.6))))))*water.z;
 }
}
if(light==1.)lit*=vec3(1.24,.93,.76);
if(light==-1.)lit*=vec3(.76,.91,1.22);
gl_FragColor=vec4(lit,1.);
#include <colorspace_fragment>
}`,
  });
  const mesh = new T.Mesh(geom, mat);
  scene.add(mesh);
  const alloy = new T.MeshStandardMaterial({
    color: 0xc8c8c8,
    metalness: 0.45,
    roughness: 0.28,
  });
  const tab = new T.Mesh(new T.TorusGeometry(0.19, 0.048, 12, 52), alloy);
  tab.rotation.x = Math.PI / 2;
  tab.scale.set(1, 1.36, 0.55);
  tab.position.set(0, 2.57, -0.23);
  const rivet = new T.Mesh(
    new T.CylinderGeometry(0.088, 0.09, 0.04, 36),
    alloy,
  );
  rivet.position.set(0, 2.56, 0.02);
  const key = new T.DirectionalLight(0xffffff, 2.3);
  key.position.set(3, 6, 1);
  scene.add(key, new T.AmbientLight(0xffffff, 1.1));
  mesh.add(tab, rivet);
  let tex: T.Texture | undefined, source: HTMLCanvasElement | HTMLImageElement;
  return {
    draw(
      img: HTMLCanvasElement | HTMLImageElement,
      y: number,
      x: number,
      finish: string,
      l: string,
      refresh: boolean,
    ) {
      if (img !== source) {
        tex?.dispose();
        source = img;
        tex = new T.Texture(img);
        tex.wrapS = T.RepeatWrapping;
        tex.colorSpace = T.SRGBColorSpace;
        tex.anisotropy = 4;
        mat.uniforms.print.value = tex;
        refresh = true;
      }
      if (refresh) tex!.needsUpdate = true;
      mesh.rotation.set(x, y, 0, "XYZ");
      mesh.scale.setScalar(x > 1 ? 1.56 : 1);
      mat.uniforms.finish.value = ["Gloss", "Matte", "Metal", "Prism"].indexOf(
        finish,
      );
      mat.uniforms.light.value = l === "Sunset" ? 1 : l === "Ice" ? -1 : 0;
      renderer.render(scene, cam);
    },
    dispose() {
      tab.geometry.dispose();
      rivet.geometry.dispose();
      alloy.dispose();
      geom.dispose();
      mat.dispose();
      tex?.dispose();
      renderer.dispose();
    },
  };
}
function flat(
  c: HTMLCanvasElement,
  img: HTMLImageElement | HTMLCanvasElement,
  a: number,
  finish: string,
  l: string,
) {
  c.width = 900;
  c.height = 1650;
  const ctx = c.getContext("2d")!;
  ctx.translate(450, 825);
  ctx.beginPath();
  for (const [r, y] of profile) ctx.lineTo(r * 280, -y * 280);
  for (const [r, y] of [...profile].reverse()) ctx.lineTo(-r * 280, -y * 280);
  ctx.clip();
  for (let x = -280; x < 280; x++) {
    const s = (100.5 + (Math.asin(x / 280) - a) / (2 * Math.PI)) % 1;
    ctx.drawImage(img, s * img.width, 0, 2, img.height, x, -731, 1.5, 1462);
  }
  ctx.fillStyle = "#bbb";
  ctx.fillRect(-270, -740, 540, 37);
  ctx.fillRect(-270, 696, 540, 36);
  let grad = ctx.createLinearGradient(-280, 0, 280, 0);
  [
    "#0009",
    "#0002",
    "#fff6",
    "#0000",
    "#0002",
    "#fff2",
    "#0008",
    "#fff5",
  ].forEach((v, k) => grad.addColorStop(k / 7, v));
  ctx.globalAlpha = finish === "Matte" ? 0.55 : 1;
  ctx.fillStyle = grad;
  ctx.fillRect(-280, -740, 560, 1480);
  ctx.fillStyle =
    l === "Ice"
      ? "#0088ff26"
      : l === "Sunset"
        ? "#ff660026"
        : finish === "Prism"
          ? "#fd40ab26"
          : "transparent";
  ctx.fillRect(-280, -740, 560, 1480);
}
export default function Viewer({
  src,
  hero = false,
  finish = "Gloss",
  angle = 0,
  top = false,
  version,
  lighting = "Studio",
  pose = 0,
}: Props) {
  const el = useRef<HTMLCanvasElement>(null),
    scene = useRef<ReturnType<typeof makeScene>>(null),
    yaw = useRef(angle),
    start = useRef(0),
    [img, I] = useState<HTMLImageElement | HTMLCanvasElement>(),
    prev = useRef({ angle, pose });
  const idle = useRef(0),
    frame = useRef(0);
  const cancel = () => {
    clearTimeout(idle.current);
    cancelAnimationFrame(frame.current);
  };
  function settle() {
    if (!hero) return;
    cancel();
    idle.current = window.setTimeout(() => {
      const from = Math.atan2(Math.sin(yaw.current), Math.cos(yaw.current)),
        begin = performance.now();
      const duration = matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 0
        : 750;
      function step(now: number) {
        const t = duration
          ? Math.max(0, Math.min(1, (now - begin) / duration))
          : 1;
        yaw.current = from * (1 - t * t * (3 - 2 * t));
        draw();
        if (t < 1) frame.current = requestAnimationFrame(step);
      }
      frame.current = requestAnimationFrame(step);
    }, 1600);
  }
  function draw(refresh = false) {
    if (!img) return;
    el.current!.dataset.rotation = String(yaw.current);
    if (scene.current)
      scene.current.draw(
        img,
        yaw.current,
        top ? 1.5 : 0,
        finish,
        lighting,
        refresh,
      );
    else if (top) {
      const c = el.current!,
        ctx = c.getContext("2d")!;
      c.width = 900;
      c.height = 1650;
      ctx.translate(450, 825);
      ctx.rotate(yaw.current);
      let g = ctx.createLinearGradient(-380, 0, 380, 0);
      ["#888", "#fff", "#bfc0c0", "#9e9e9e", "#eee", "#737373"].forEach(
        (v, i) => g.addColorStop(i / 5, v),
      );
      ctx.fillStyle = g;
      ctx.strokeStyle = "#999";
      ctx.lineWidth = 12;
      for (const r of [386, 350]) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(0, -110, 85, 115, 0, 0, Math.PI * 2);
      ctx.strokeStyle = "#737373";
      ctx.lineWidth = 37;
      ctx.stroke();
    } else flat(el.current!, img, yaw.current, finish, lighting);
  }
  useEffect(() => {
    scene.current = makeScene(el.current!, hero);
    return () => scene.current?.dispose();
  }, []);
  useEffect(() => {
    if (hero) {
      cancel();
      yaw.current = 0;
      el.current!.dataset.ready = "false";
    }
    if (typeof src === "string") {
      const m = new Image();
      m.onload = () => I(m);
      m.src = src;
      return () => {
        m.onload = null;
      };
    } else I(src);
  }, [src]);
  useEffect(() => {
    if (prev.current.angle !== angle || prev.current.pose !== pose)
      yaw.current = angle;
    prev.current = { angle, pose };
    draw(true);
    if (img && hero) el.current!.dataset.ready = "true";
    return cancel;
  }, [img, version, finish, lighting, angle, pose, top]);
  return (
    <canvas
      className="viewer"
      ref={el}
      tabIndex={0}
      aria-label="Rotate can. Drag or use arrow keys."
      onLostPointerCapture={settle}
      onPointerDown={(e) => {
        cancel();
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        start.current = e.clientX;
      }}
      onPointerUp={(e) => e.stopPropagation()}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          yaw.current =
            (yaw.current + (e.clientX - start.current) * 0.018) % (Math.PI * 2);
          start.current = e.clientX;
          draw();
        }
      }}
      onKeyDown={(e) => {
        if (["ArrowRight", "ArrowLeft"].includes(e.key)) {
          e.preventDefault();
          e.stopPropagation();
          cancel();
          yaw.current += e.key === "ArrowRight" ? 0.25 : -0.25;
          draw();
          settle();
        }
      }}
    />
  );
}
