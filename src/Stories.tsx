import { useEffect, useRef, useState } from "react";
import { Arrow, Disclosure, Link, style } from "./ui";
import { posts, type Post } from "./issue";
import "./culture.css";

function Cut({ post }: { post: Post }) {
  return (
    <span className={"cut object" + post.index} aria-hidden>
      <img src={post.object} alt="" draggable={false} loading="lazy" />
    </span>
  );
}
const url = (p: Post) => "#/culture/" + p.slug;

export function Stories() {
  return (
    <section id="culture" tabIndex={-1} className="section culture">
      <div className="pressHead">
        <h2>Culture</h2>
        <span className="issueLabel">VOL. 01</span>
        <p className="micro">Fiction & studio notes</p>
      </div>
      <div className="covers">
        {posts.map((p) => (
          <a
            className="coverLink"
            key={p.slug}
            href={url(p)}
            style={style({ "--spot": p.color })}
          >
            <div className="coverPic">
              <div className="print">
                <img src={p.img} loading="lazy" alt="" />
              </div>
              <span className="micro indexTag">
                {p.number} / {p.cat}
              </span>
              <Cut post={p} />
            </div>
            <div className="headline">
              <h3>{p.name}</h3>
              <span>
                <Arrow deg={-45} size={26} />
              </span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}

function Spread({ p }: { p: Post }) {
  const [page, flip] = useState(1);
  const start = useRef<number | null>(null);
  const toggle = () => flip(1 - page);
  return (
    <figure className="spread">
      <button
        className="lightbox"
        onPointerDown={(e) => {
          start.current = e.clientX;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerUp={(e) => {
          if (
            start.current !== null &&
            Math.abs(start.current - e.clientX) > 38
          ) {
            start.current = null;
            toggle();
          }
        }}
        onPointerCancel={() => {
          start.current = null;
        }}
        onClick={(e) => {
          if (!e.detail || start.current !== null) toggle();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            toggle();
          }
        }}
        aria-label={"Show photo " + (page === 1 ? "1" : "2") + " of 2"}
      >
        <img
          className={page === 0 ? "show" : ""}
          src={p.img}
          alt={page ? "" : p.photos[0]}
        />
        <img
          className={page === 1 ? "show" : ""}
          src={p.second}
          alt={page ? p.photos[1] : ""}
          loading="lazy"
        />
        <span className="micro">
          0{page + 1} / 02 <Arrow size={20} />
        </span>
      </button>
      <figcaption aria-live="polite">
        <span>{p.captions[page]}</span>
        <div>
          {[0, 1].map((i) => (
            <button
              type="button"
              key={i}
              aria-label={"Photo " + (i + 1)}
              aria-pressed={page === i}
              onClick={() => flip(i)}
            />
          ))}
        </div>
      </figcaption>
    </figure>
  );
}

export function Article({ index }: { index: number }) {
  const p = posts[index],
    next = posts[(index + 1) % posts.length],
    prev = posts[(index + posts.length - 1) % posts.length];
  const stage = useRef<HTMLElement>(null);
  const deck = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = stage.current!,
      hero = deck.current!,
      motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    function paint() {
      frame = 0;
      const end = el.offsetHeight - innerHeight;
      el.style.setProperty(
        "--read",
        String(
          Math.max(0, Math.min(1, (scrollY - el.offsetTop) / Math.max(1, end))),
        ),
      );
      if (!motion.matches)
        hero.style.setProperty("--dy", String(Math.min(scrollY, innerHeight)));
    }
    function tick() {
      if (!frame) frame = requestAnimationFrame(paint);
    }
    paint();
    window.addEventListener("scroll", tick, { passive: true });
    window.addEventListener("resize", tick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", tick);
      window.removeEventListener("resize", tick);
    };
  }, []);
  function tilt(e: React.PointerEvent<HTMLDivElement>) {
    if (
      e.pointerType === "mouse" &&
      !matchMedia("(prefers-reduced-motion:reduce)").matches
    ) {
      const r = e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty(
        "--mx",
        String((e.clientX - r.left) / r.width - 0.5),
      );
      e.currentTarget.style.setProperty(
        "--my",
        String((e.clientY - r.top) / r.height - 0.5),
      );
    }
  }
  return (
    <article
      className={"feature issue" + index}
      ref={stage}
      style={style({ "--spot": p.color })}
    >
      <div className="readerBar">
        <a href="#/culture" className="micro">
          <Arrow size={19} deg={180} /> Culture
        </a>
        <span className="micro issueMeta">Vol. 01 / {p.cat}</span>
        <div className="readerPages">
          <a href={url(prev)} aria-label={"Previous story: " + prev.name}>
            <Arrow deg={180} size={19} />
          </a>
          <span className="micro">{p.number} / 06</span>
          <a href={url(next)} aria-label={"Next story: " + next.name}>
            <Arrow size={19} />
          </a>
        </div>
      </div>
      <div ref={deck} className="spreadHero" onPointerMove={tilt}>
        <div className="leadType">
          <span className="micro pressSlug">
            № {p.number} &nbsp;/&nbsp; {p.cat}
          </span>
          <h1 aria-label={p.name}>
            {p.title.split("/").map((word, i) => (
              <span key={i}>{word.trim()}</span>
            ))}
          </h1>
          <p>{p.dek}</p>
        </div>
        <div className="fullBleed">
          <img src={p.img} alt={p.photos[0]} fetchPriority="high" />
        </div>
        <Cut post={p} />
      </div>
      <div className="introCopy">
        <aside className="credit">
          <span className="micro">
            Liquid Culture &nbsp; / &nbsp; {p.number}
          </span>
          <span>
            {index === 5 ? "Studio notes" : "Short fiction"}
            <br />
            AI imagery
          </span>
        </aside>
        <div className="prose">
          {p.lead.map((s) => (
            <p key={s}>{s}</p>
          ))}
        </div>
      </div>
      <blockquote className="quoteBand grain">
        <div>“{p.quote}”</div>
      </blockquote>
      <section className="lastSpread">
        <Spread p={p} />
        <div className="prose">
          {p.end.map((s) => (
            <p key={s}>{s}</p>
          ))}
          {index === 5 && <Link href="">Spin the can</Link>}
        </div>
      </section>
      <a
        className="turnPage"
        href={url(next)}
        style={style({ "--spot": next.color })}
      >
        <div>
          <span className="micro">Up next &nbsp; / &nbsp; {next.number}</span>
          <h2>{next.name}</h2>
        </div>
        <Cut post={next} />
        <Arrow size={72} deg={-45} />
      </a>
    </article>
  );
}
export function Info() {
  return (
    <section className="section info">
      <h1>About Liquid</h1>
      <p>
        LIQUID is a fictional drinks label by Guilhermo. It started with a
        question. How far could we take one lime-green can?
      </p>
      <p>
        Turn it around, put your name on it, or go hunting for the gold can.
        Everything here runs in your browser.
      </p>
      <Disclosure initial title="Where can I buy a pack?">
        <p>
          The store is a working demo. The drinks and gear aren’t for sale and
          no orders are sent.
        </p>
      </Disclosure>
      <Disclosure title="Where do my designs go?">
        <p>
          They stay in this browser on this device. Export a picture or copy the
          link to take one with you. The link includes the text you put on the
          can.
        </p>
      </Disclosure>
      <Disclosure title="Project credits">
        <p>
          Creative project by Guilhermo, built with Codex. Studio renders in
          Blender. Generated fruit, merchandise and editorial imagery. Stories
          are fictional except for the studio notes.
        </p>
        <p>
          React, Three.js, GSAP, Spectral.js and Matter.js. Set in Anton, Mona
          Sans and Maple Mono. Workflow informed by Ponytail.
        </p>
        <a href="./credits.txt" className="under">
          Third-party notices
        </a>
      </Disclosure>
      <Link href="lab">Make a can</Link>
    </section>
  );
}
