import { useEffect, useRef, useState, lazy, Suspense } from "react";
import { gsap } from "gsap";
import { drinks } from "./store";
import { Arrow, Link, Bolt, style, Stamp } from "./ui";
import { Stories } from "./Stories";
import { Grid } from "./Catalog";
const Viewer = lazy(() => import("./Viewer"));
const Pile = lazy(() => import("./Pile"));
const pad = (i: number) => String(i + 1).padStart(2, "0");
function Hero({ i, set }: { i: number; set: (n: number) => void }) {
  const d = drinks[i],
    root = useRef<HTMLElement>(null),
    start = useRef(0),
    dir = useRef(1);
  function change(n: number) {
    dir.current = n;
    set((i + n + 5) % 5);
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLCanvasElement ||
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        document.querySelector("dialog") ||
        scrollY > innerHeight * 0.66
      )
        return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        change(e.key === "ArrowLeft" ? -1 : 1);
      }
    };
    window.addEventListener("keydown", key);
    if (!matchMedia("(prefers-reduced-motion:reduce)").matches) {
      const s = dir.current,
        ctx = gsap.context(() => {
          gsap.from(".bigtype", {
            yPercent: 12,
            opacity: 0,
            duration: 0.55,
            ease: "power3.out",
          });
          gsap.from(".bottle", {
            xPercent: 38 * s,
            rotation: 26 * s,
            scale: 0.82,
            opacity: 0,
            duration: 0.76,
            ease: "power3.out",
          });
          gsap.from(".slice", {
            scale: 0.45,
            opacity: 0,
            rotation: -45 * s,
            stagger: 0.055,
            duration: 0.72,
            ease: "power3.out",
          });
          gsap.from(".stamp", {
            rotation: 50 * s,
            scale: 0,
            delay: 0.27,
            duration: 0.48,
            ease: "back.out(1.8)",
          });
        }, root);
      return () => {
        ctx.revert();
        window.removeEventListener("keydown", key);
      };
    }
    return () => window.removeEventListener("keydown", key);
  }, [i]);
  useEffect(() => {
    const el = root.current!;
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    function move(e: PointerEvent) {
      if (e.pointerType !== "mouse") return;
      el.style.setProperty("--mx", String(e.clientX / innerWidth - 0.5));
      el.style.setProperty("--my", String(e.clientY / innerHeight - 0.5));
    }
    const scroll = () => {
      el.style.setProperty(
        "--travel",
        String(Math.min(scrollY / innerHeight, 1)),
      );
    };
    el.addEventListener("pointermove", move);
    window.addEventListener("scroll", scroll, { passive: true });
    scroll();
    return () => {
      el.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", scroll);
    };
  }, []);
  const words = i === 4 ? ["Ultra", "Violet"] : d.name.split(" ");
  return (
    <section
      className="hero grain"
      ref={root}
      aria-roledescription="carousel"
      aria-label="Flavors"
    >
      <div
        className="stage"
        onPointerDown={(e) => {
          start.current = e.clientX;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerUp={(e) => {
          const dx = e.clientX - start.current;
          if (Math.abs(dx) > 45) change(dx < 0 ? 1 : -1);
        }}
      >
        <h1 aria-live="polite">
          <span className="sr">{d.name}</span>
          <svg
            aria-hidden
            className="bigtype"
            viewBox="0 0 1000 320"
            preserveAspectRatio="none"
          >
            <text
              className="firstWord"
              x="0"
              y="292"
              textLength="434"
              lengthAdjust="spacingAndGlyphs"
            >
              {words[0].toUpperCase()}
            </text>
            <text
              className="secondWord"
              x="559"
              y="292"
              textLength="440"
              lengthAdjust="spacingAndGlyphs"
            >
              {words[1].toUpperCase()}
            </text>
          </svg>
        </h1>
        <div className="floaters">
          {[0, 1, 2].map((n) => (
            <div className={"fruit f" + n} key={n}>
              <img
                className="slice"
                src={"fruit" + i + ".webp"}
                alt=""
                draggable={false}
              />
            </div>
          ))}
        </div>
        <div className="spin">
          <div className="hovercan">
            <div className="bottle">
              <img
                src={d.image}
                alt={d.name + " energy drink"}
                draggable={false}
              />
              <Suspense>
                <Viewer hero src={"label" + i + ".webp"} />
              </Suspense>
            </div>
            <Stamp text={d.stamp} />
          </div>
        </div>
      </div>
      <div className="heroBar">
        <div className="offer">
          <p className="micro">
            <Bolt />
            {d.note} <b>/</b> 330 ML
          </p>
          <Link href={"drinks/" + d.slug}>Shop {d.name}</Link>
        </div>
        <a className="discover micro" href="#/drinks">
          <Arrow deg={90} size={17} /> All drinks
        </a>
        <div className="paging">
          <div className="count">
            <strong>{pad(i)}</strong> <span />
            <em>05</em>
          </div>
          <div className="arrows">
            {[-1, 1].map((n) => (
              <button
                className="circle"
                key={n}
                aria-label={n < 0 ? "Previous flavor" : "Next flavor"}
                onClick={() => change(n)}
              >
                <Arrow deg={n < 0 ? 180 : 0} size={32} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
function Lineup() {
  return (
    <section id="drinks" tabIndex={-1} className="section lineup">
      <div className="row">
        <h2>The lineup</h2>
        <Link href="box">Build a box</Link>
      </div>
      <div className="rack">
        {drinks.map((d) => (
          <a
            key={d.id}
            href={"#/drinks/" + d.slug}
            style={style({ "--c": d.color })}
          >
            <span className="micro">Nº {pad(d.id)}</span>
            <img loading="lazy" src={d.image} alt="" />
            <h3>{d.name}</h3>
            <span>{d.note}</span>
            <Arrow deg={-45} />
          </a>
        ))}
      </div>
    </section>
  );
}
function Inside({ i }: { i: number }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const clamp = (x: number) => Math.min(1, Math.max(0, x));
    let prev = -1;
    function update() {
      const r = el.getBoundingClientRect(),
        len = r.height - el.firstElementChild!.clientHeight;
      const p = len > 1 ? clamp(-r.top / len) : 1;
      if (prev === p) return;
      prev = p;
      el.style.setProperty("--z", String(1 + Math.pow(p, 2.55) * 10));
      el.style.setProperty("--p", String(p));
      el.style.setProperty("--show", String(clamp((p - 0.42) * 2.15)));
      el.style.setProperty("--fade", String(clamp((0.35 - p) * 3)));
      el.style.setProperty("--out", String(clamp((0.87 - p) * 5)));
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  const d = drinks[i];
  return (
    <section className="inside" ref={ref}>
      <div>
        <img
          className="lid"
          src="lid.webp"
          loading="lazy"
          alt=""
          style={{
            filter: "hue-rotate(" + [0, -65, -95, 114, 190][i] + "deg)",
          }}
        />
        <div className="pop" aria-hidden>
          <span>Crack</span>
          <span>it open.</span>
        </div>
        <div className="reveal">
          <p className="micro">Inside / {d.name}</p>
          <h2>
            {d.notes[0]}
            <br />
            {d.notes[1]}
            <br />
            {d.notes[2]}
          </h2>
          <img src={"fruit" + i + ".webp"} alt="" />
          <p>{d.finish}</p>
        </div>
      </div>
    </section>
  );
}
function LabTeaser() {
  const [i, set] = useState(1);
  return (
    <section
      className="split promo grain"
      style={style({ "--c": drinks[i].color })}
    >
      <div>
        <span className="micro">LIQUID / THE LAB</span>
        <h2>
          Make your
          <br />
          own can.
        </h2>
        <p>Try a new color. Give it a name. Stick it on your lock screen.</p>
        <div className="swatches">
          {drinks.map((d) => (
            <button
              aria-label={d.name}
              aria-pressed={i === d.id}
              style={{ background: d.color }}
              key={d.id}
              onClick={() => set(d.id)}
            />
          ))}
        </div>
        <Link href={"lab?color=" + drinks[i].color.slice(1)}>Open the lab</Link>
      </div>
      <img key={i} src={drinks[i].image} loading="lazy" alt={drinks[i].name} />
    </section>
  );
}
export default function Home({
  i,
  set,
}: {
  i: number;
  set: (i: number) => void;
}) {
  const [play, show] = useState(false),
    floor = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const io = new IntersectionObserver(
      ([x]) => x.isIntersecting && show(true),
      {
        rootMargin: "150px",
      },
    );
    io.observe(floor.current!);
    return () => io.disconnect();
  }, []);
  return (
    <>
      <Hero i={i} set={set} />
      <div className="tape" aria-hidden>
        <div>
          {Array.from({ length: 2 }, (_, k) => (
            <div key={k}>
              {Array.from({ length: 6 }, (_, j) => (
                <span key={j}>
                  LIQUID ENERGY <Bolt /> BEST SERVED ICE COLD <Bolt /> 330 ML{" "}
                  <Bolt />{" "}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
      <Lineup />
      <Inside i={i} />
      <LabTeaser />
      <Stories />
      <section className="section">
        <div className="row">
          <h2>Merch</h2>
          <Link href="shop">Shop all</Link>
        </div>
        <Grid filter="Gear" />
      </section>
      <div ref={floor} className="play">
        {play && (
          <Suspense>
            <Pile />
          </Suspense>
        )}
      </div>
    </>
  );
}
