import { useEffect, useRef, useState } from "react";
import M from "matter-js";
import { drinks, save } from "./store";
type Phase = "invite" | "playing" | "won" | "free";
export default function Pile() {
  const ref = useRef<HTMLCanvasElement>(null),
    [phase, set] = useState<Phase>("invite"),
    [round, restart] = useState(0),
    [hint, show] = useState(false);
  const active = phase === "playing" || phase === "free";
  useEffect(() => {
    if (!hint) return;
    const id = setTimeout(() => show(false), 4300);
    return () => clearTimeout(id);
  }, [hint]);
  useEffect(() => {
    if (!active) return;
    const c = ref.current!,
      p = c.getContext("2d")!,
      reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;
    const images = drinks.map((d) => {
      const img = new Image();
      img.src = d.image;
      return img;
    });
    let stop = () => {},
      visible = true,
      wake = () => {};
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
    });
    io.observe(c);
    function setup() {
      stop();
      const w = c.parentElement!.clientWidth,
        h = c.parentElement!.clientHeight,
        ratio = Math.min(2, devicePixelRatio);
      c.width = w * ratio;
      c.height = h * ratio;
      p.scale(ratio, ratio);
      const H = Math.min(h * 0.39, w * 0.29),
        W = H * 0.38;
      const engine = M.Engine.create({ enableSleeping: true }),
        world = engine.world;
      const cans: M.Body[] = [];
      for (const [x, y, a, b] of [
        [w / 2, h + 30, w + 140, 60],
        [-30, h / 2, 60, h * 4],
        [w + 30, h / 2, 60, h * 4],
        [w / 2, -h - 30, w + 100, 60],
      ]) {
        M.Composite.add(
          world,
          M.Bodies.rectangle(x, y, a, b, { isStatic: true }),
        );
      }
      const count = Math.floor(w / (W * 1.22)),
        lucky = Math.floor(Math.random() * count);
      function drop(x: number, y = -H * 0.6) {
        if (cans.length >= Math.max(26, count * 2)) return;
        const can = M.Bodies.rectangle(
          Math.min(w - W * 0.55, Math.max(W * 0.55, x)),
          y,
          W,
          H,
          {
            angle: (Math.random() - 0.5) * 0.85,
            chamfer: { radius: 6 },
            restitution: 0.48,
            friction: 0.5,
          },
        );
        cans.push(can);
        M.Composite.add(world, can);
      }
      for (let i = 0; i < count; i++)
        drop(
          (w * (i + 0.5)) / count,
          reduce ? h - H * 0.6 : -H * (0.6 + Math.random() * 1.5),
        );
      let held: M.Body | undefined,
        down = 0,
        raf = 0,
        prev = 0,
        keyboard = -1,
        owner = -1;
      let mouse = { x: 0, y: 0 };
      const release = () => {
        held = undefined;
        owner = -1;
        down = 0;
      };
      function grab(body: M.Body, now: number) {
        held = body;
        down = now;
        M.Sleeping.set(body, false);
      }
      function draw(now: number) {
        raf = 0;
        if (!visible) return;
        const step = Math.min(32, now - (prev || now - 16));
        prev = now;
        if (held) {
          M.Sleeping.set(held, false);
          M.Body.setVelocity(held, {
            x: Math.max(-21, Math.min(21, (mouse.x - held.position.x) * 0.32)),
            y: Math.max(-21, Math.min(21, (mouse.y - held.position.y) * 0.32)),
          });
        }
        for (let j = 0; j < Math.ceil(step / 16.66); j++)
          M.Engine.update(engine, step / Math.ceil(step / 16.66));
        p.clearRect(0, 0, w, h);
        cans.forEach((can, j) => {
          const gold = j === lucky,
            selected = gold && held === can && phase === "playing",
            image = images[gold ? 0 : j % 5];
          if (!image.naturalWidth) return;
          p.save();
          p.translate(can.position.x, can.position.y);
          p.rotate(can.angle);
          if (gold) {
            p.filter = "hue-rotate(-34deg) saturate(1.6)";
            if (selected) {
              p.shadowBlur = 14;
              p.shadowColor = "#ffa300";
            }
          }
          if (selected && !reduce) p.rotate(0.044 * Math.sin(now * 0.09));
          p.drawImage(image, -W * 0.55, -H * 0.52, W * 1.1, H * 1.04);
          p.restore();
          if (keyboard === j) {
            p.save();
            p.strokeStyle = "#fff";
            p.lineWidth = 3;
            p.strokeRect(
              can.bounds.min.x,
              can.bounds.min.y,
              can.bounds.max.x - can.bounds.min.x,
              can.bounds.max.y - can.bounds.min.y,
            );
            p.restore();
          }
        });
        if (held && held === cans[lucky] && phase === "playing") {
          const t = Math.min((now - down) / 1000, 1);
          for (const [color, arc] of [
            ["#171712", 1],
            ["#ffcb14", t],
          ] as const) {
            p.beginPath();
            p.arc(
              held.position.x,
              Math.max(35, held.position.y - H * 0.68),
              24,
              -Math.PI / 2,
              Math.PI * (2 * arc - 0.5),
            );
            p.lineWidth = color === "#171712" ? 9 : 5;
            p.strokeStyle = color;
            p.stroke();
          }
          if (t >= 1) {
            release();
            save("reward", true);
            show(false);
            set("won");
            return;
          }
        }
        if (
          held ||
          cans.some((can) => !can.isSleeping) ||
          images.some((im) => !im.complete)
        )
          wake();
      }
      wake = () => {
        if (!raf && visible) raf = requestAnimationFrame(draw);
      };
      c.onpointerdown = (e) => {
        if (owner !== -1 || e.button !== 0) return;
        keyboard = -1;
        mouse = { x: e.offsetX, y: e.offsetY };
        const hit = M.Query.point(cans, mouse).at(-1);
        if (hit) {
          owner = e.pointerId;
          c.setPointerCapture(owner);
          grab(hit, performance.now());
        } else drop(mouse.x);
        wake();
      };
      c.onpointermove = (e) => {
        if (e.pointerId === owner) mouse = { x: e.offsetX, y: e.offsetY };
      };
      c.onpointerup =
        c.onpointercancel =
        c.onlostpointercapture =
          (e) => {
            if (e.pointerId === owner) release();
          };
      c.onkeydown = (e) => {
        if (e.repeat || owner !== -1) return;
        if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
          e.preventDefault();
          release();
          keyboard =
            (keyboard + (e.key === "ArrowRight" ? 1 : -1) + cans.length) %
            cans.length;
          wake();
        }
        if (e.code === "Space") {
          e.preventDefault();
          keyboard = Math.max(0, keyboard);
          mouse = { ...cans[keyboard].position };
          grab(cans[keyboard], performance.now());
          wake();
        }
      };
      c.onkeyup = (e) => {
        if (e.code === "Space") release();
      };
      c.onblur = windowBlur;
      function windowBlur() {
        release();
        keyboard = -1;
        wake();
      }
      window.addEventListener("blur", windowBlur);
      wake();
      stop = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("blur", windowBlur);
        M.Composite.clear(world, false);
        M.Engine.clear(engine);
        c.onpointerdown =
          c.onpointermove =
          c.onpointerup =
          c.onpointercancel =
          c.onlostpointercapture =
          c.onkeydown =
          c.onkeyup =
          c.onblur =
            null;
      };
    }
    const observer = new ResizeObserver(setup);
    observer.observe(c.parentElement!);
    return () => {
      io.disconnect();
      observer.disconnect();
      stop();
    };
  }, [phase, round]);
  return (
    <>
      <h2>Bottoms up.</h2>
      <canvas
        className="hunt"
        ref={ref}
        tabIndex={active ? 0 : -1}
        aria-label="Find the gold can. Hold for one second. Use left and right to select a can and hold Space, or grab it with the pointer."
      />
      {active && (
        <button
          className="tag reset"
          onClick={() => {
            set("playing");
            show(true);
            restart(round + 1);
          }}
        >
          Reset ↺
        </button>
      )}
      {active && hint && (
        <div className="hint" role="status">
          <b>Find the gold can.</b>Hold it for a second. Tap empty space to drop
          another can.
        </div>
      )}
      {!active && (
        <div className="huntLayer">
          <div className="huntCard" aria-live="polite">
            {phase === "invite" ? (
              <>
                <h3>Want a free coupon?</h3>
                <button
                  className="btn light"
                  onClick={() => {
                    show(true);
                    set("playing");
                  }}
                >
                  Of course ↗
                </button>
              </>
            ) : (
              <>
                <h3>You struck gold!</h3>
                <p>
                  Use <strong>ICE10</strong> for 10% off at checkout.
                  <br />
                  We’ve added it to your next order.
                </p>
                <button className="btn light" onClick={() => set("free")}>
                  Got it ✓
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
