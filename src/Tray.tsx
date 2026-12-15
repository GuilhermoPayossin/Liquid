import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { gsap } from "gsap";
import { profile } from "./Viewer";
import { drinks } from "./store";
const pitchX = 2.32,
  pitchY = 5.56,
  theta = 0.48;
const cos = Math.cos(theta),
  sin = Math.sin(theta);
export const dimensions = (n: number) => ({
  width: n === 6 ? 8.45 : 15.5,
  height: 11.95,
});
export function slotPosition(n: number, k: number) {
  const x = ((k % (n / 2)) - n / 4 + 0.5) * pitchX,
    y = k < n / 2 ? pitchY / 2 : -pitchY / 2;
  return { x, y };
}
export function hotspot(n: number, k: number) {
  const { x, y } = slotPosition(n, k),
    { width, height } = dimensions(n);
  return {
    left: (0.5 + x / width) * 100 + "%",
    top: (0.5 - (y * cos) / height) * 100 + "%",
    width: ((pitchX - 0.12) / width) * 100 + "%",
    height: (((pitchY - 0.22) * cos) / height) * 100 + "%",
  };
}
function makeTray(el: HTMLCanvasElement, n: number) {
  const gl = el.getContext("webgl2", { antialias: true, alpha: true });
  if (!gl) return;
  const { width, height } = dimensions(n);
  const renderer = new T.WebGLRenderer({
    canvas: el,
    context: gl,
    alpha: true,
    antialias: true,
  });
  renderer.setSize(Math.round(width * 86), Math.round(height * 86), false);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(
      -width / 2,
      width / 2,
      height / 2,
      -height / 2,
      0.1,
      100,
    );
  camera.position.set(0, 30 * sin, 30 * cos);
  camera.lookAt(0, 0, 0);
  let alive = true,
    pending = 0;
  function draw() {
    if (!pending && alive)
      pending = requestAnimationFrame(() => {
        pending = 0;
        renderer.render(scene, camera);
      });
  }
  const light = new T.DirectionalLight(0xfff5e5, 2.4);
  light.position.set(-6, 8, 9);
  scene.add(light, new T.HemisphereLight(0xfff9ee, 0xcab4aa, 1.8));
  const wood = new T.MeshStandardMaterial({ color: 0xd3a774 }),
    divider = new T.MeshStandardMaterial({ color: 0xcca06e }),
    floor = new T.MeshStandardMaterial({ color: 0x88613f });
  const unit = new T.BoxGeometry();
  function board(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    mat = wood,
  ) {
    const m = new T.Mesh(unit, mat);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    scene.add(m);
  }
  const W = (pitchX * n) / 2,
    H = pitchY * 2;
  board(0, 0, -1.13, W + 0.32, H + 0.32, 0.14, floor);
  for (let s of [-1, 1]) {
    board(s * (W / 2 + 0.08), 0, -0.18, 0.16, H + 0.32, 1.9);
    board(0, s * (H / 2 + 0.08), -0.18, W, 0.16, 1.9);
  }
  for (let k = 1; k < n / 2; k++)
    board(k * pitchX - W / 2, 0, -0.37, 0.084, H, 1.42, divider);
  board(0, 0, -0.37, W, 0.085, 1.42, divider);
  const print = document.createElement("canvas");
  print.width = 1024;
  print.height = 128;
  const ink = print.getContext("2d")!;
  ink.fillStyle = "#15130e";
  ink.font = "italic 950 94px Arial";
  ink.fillText("LIQUID", 36, 98, 380);
  ink.font = "bold 44px monospace";
  ink.textAlign = "right";
  ink.fillText("MIXED   /   " + n + " × 330 ML", 984, 82);
  const band = new T.CanvasTexture(print);
  const decal = new T.Mesh(
    new T.PlaneGeometry(W, 1.5),
    new T.MeshBasicMaterial({ map: band, transparent: true }),
  );
  decal.position.set(0, H / 2 + 0.162, -0.14);
  decal.rotation.x = -Math.PI / 2;
  scene.add(decal);
  const side = new T.LatheGeometry(
    profile.map(([x, y]) => new T.Vector2(x, y)),
    56,
  );
  const pos = side.attributes.position,
    uv = side.attributes.uv;
  for (let i = 0; i < pos.count; i++)
    uv.setXY(i, uv.getX(i) + 0.5, pos.getY(i) / 5.22 + 0.5);

  const mats = drinks.map((d) => {
    const image = new Image(),
      texture = new T.Texture(image);
    image.onload = () => {
      if (alive) {
        texture.needsUpdate = true;
        draw();
      }
    };
    const src = "label" + d.id + ".webp";
    image.src = src;
    texture.wrapS = T.RepeatWrapping;
    texture.colorSpace = T.SRGBColorSpace;
    return new T.ShaderMaterial({
      uniforms: { labelMap: { value: texture } },
      vertexShader: `
 varying vec3 N; varying vec2 st;
 void main(){st=uv;N=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 N;varying vec2 st;uniform sampler2D labelMap;
 void main(){vec3 n=normalize(N);float s=n.x;
 bool metal=st.y<.024||st.y>.98;
 float edge=smoothstep(.7,1.,abs(s));float lamp=exp(-pow(abs((s+.48)*5.),2.))+.55*exp(-pow(abs((s-.54)*7.),2.));
 vec3 ink=metal?vec3(.39,.37,.36):texture2D(labelMap,st).rgb;
 vec3 color=ink*(.52+.66*n.z+.29*lamp-.36*edge)+lamp*(metal?.75:.105);
 if(metal)color+=.32*cos(st.y*350.);
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
 }`,
    });
  });
  const slots = Array.from({ length: n }, (_, k) => {
    const { x, y } = slotPosition(n, k);
    const body = new T.Mesh(side, mats[0]);
    body.position.set(x, y, 0);
    body.visible = false;
    scene.add(body);
    const shadow = new T.Mesh(
      new T.PlaneGeometry(2.2, 5.4),
      new T.MeshBasicMaterial({
        color: 0x25180e,
        transparent: true,
        opacity: 0.5,
      }),
    );
    shadow.position.set(x + 0.03, y, -1.05);
    scene.add(shadow);
    shadow.visible = false;
    return { body, shadow, id: -1, progress: { t: 0 } };
  });
  draw();
  return {
    update(ids: number[]) {
      slots.forEach((s, k) => {
        if (s.id === ids[k]) return;
        const { body, progress, shadow } = s,
          adding = ids[k] >= 0;
        gsap.killTweensOf(progress);
        s.id = ids[k];
        if (adding) {
          body.material = mats[ids[k]];
          body.visible = shadow.visible = true;
          progress.t = 0;
        }
        function place() {
          body.position.z = (1 - progress.t) * 2.15;
          body.rotation.y = (1 - progress.t) * -0.62;
          body.scale.setScalar(0.76 + 0.24 * progress.t);
          shadow.material.opacity = progress.t * 0.55;
          if (!adding && progress.t === 0)
            body.visible = shadow.visible = false;
          draw();
        }
        gsap.to(progress, {
          t: adding ? 1 : 0,
          duration: matchMedia("(prefers-reduced-motion:reduce)").matches
            ? 0
            : adding
              ? 0.39
              : 0.2,
          ease: adding ? "back.out(1.5)" : "power2.in",
          onUpdate: place,
          onComplete: place,
        });
        place();
      });
    },
    dispose() {
      alive = false;
      cancelAnimationFrame(pending);
      slots.forEach((s) => {
        gsap.killTweensOf(s.progress);
        s.shadow.geometry.dispose();
        s.shadow.material.dispose();
      });
      mats.forEach((m) => {
        m.uniforms.labelMap.value.dispose();
        m.dispose();
      });
      for (const x of [
        wood,
        divider,
        floor,
        unit,
        side,
        band,
        decal.geometry,
        decal.material,
      ])
        x.dispose();
      renderer.dispose();
    },
  };
}
export function Tray({ ids }: { ids: number[] }) {
  const ref = useRef<HTMLCanvasElement>(null),
    scene = useRef<ReturnType<typeof makeTray>>(undefined),
    [flat, F] = useState(false);
  useEffect(() => {
    scene.current = makeTray(ref.current!, ids.length);
    F(!scene.current);
    return () => scene.current?.dispose();
  }, [ids.length]);
  useEffect(() => scene.current?.update(ids), [ids]);
  return (
    <>
      <canvas ref={ref} aria-hidden />
      {flat && (
        <div className="paperTray">
          {ids.map((id, k) => (
            <div key={k} style={hotspot(ids.length, k)}>
              {id >= 0 && <img src={drinks[id].image} alt="" />}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
