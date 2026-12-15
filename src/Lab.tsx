import { useEffect, useRef, useState, useLayoutEffect } from "react";
import { drinks, get, save } from "./store";
import { style, useStore, Modal } from "./ui";
import {
  initial,
  sanitize,
  base,
  blend,
  paint,
  formats,
  opts,
  exportArt,
} from "./art";
import type { Design } from "./art";
import Viewer from "./Viewer";
const sections = ["Color", "Print", "Sticker", "Studio"];
export default function Lab() {
  const [stack, H] = useState<Design[]>(() => [initial()]),
    [at, setAt] = useState(0),
    [tab, T] = useState(0),
    [angle, A] = useState(0),
    [pose, P] = useState(0),
    [modal, M] = useState(""),
    [stash, S] = useState<Design[]>(() =>
      get<Design[]>("designs", []).map(sanitize),
    ),
    [format, F] = useState<keyof typeof formats>("Poster"),
    [ready, R] = useState(false);
  const [canvas] = useState(() => document.createElement("canvas")),
    preview = useRef<HTMLDivElement>(null);
  const d = stack[at],
    { notice } = useStore(),
    group = useRef("");
  function change(patch: Partial<Design>, field = "") {
    const next = { ...d, ...patch };
    const replace = field && field === group.current && at > 0;
    const list = [...stack.slice(0, replace ? at : at + 1), next].slice(-64);
    H(list);
    setAt(list.length - 1);
    group.current = field;
  }
  function move(i: number) {
    group.current = "";
    setAt(i);
  }
  useLayoutEffect(() => {
    paint(canvas, d);
  }, [canvas, d, ready]);
  useEffect(() => {
    Promise.all([
      document.fonts.load("120px Anton"),
      document.fonts.load('24px "Maple Mono"'),
      document.fonts.load('900 60px "Mona Sans Variable"'),
    ]).then(() => R(true));
  }, []);
  function select(key: keyof typeof opts) {
    return (
      <div className="tabs">
        {opts[key].map((val) => (
          <button
            key={val}
            aria-pressed={d[key] === val}
            onClick={() => change({ [key]: val })}
          >
            {val}
          </button>
        ))}
      </div>
    );
  }
  function color(key: "color" | "mix" | "ink", title: string) {
    return (
      <label className="row">
        {title}
        <span>
          {d[key].toUpperCase()}{" "}
          <input
            type="color"
            value={d[key]}
            onChange={(e) => change({ [key]: e.target.value }, key)}
          />
        </span>
      </label>
    );
  }
  function slider(
    key: "ratio" | "x" | "y" | "size" | "tilt",
    label: string,
    min = 0,
    max = 100,
  ) {
    return (
      <label className="slider">
        {label}{" "}
        <input
          type="range"
          min={min}
          max={max}
          value={d[key]}
          onChange={(e) => change({ [key]: +e.target.value }, key)}
          onPointerUp={() => (group.current = "")}
        />
        {d[key]}
      </label>
    );
  }
  function random() {
    const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)];
    change({
      color: pick(drinks.map((v) => v.color)),
      ink: Math.random() > 0.55 ? "#fff7e0" : "#151515",
      pattern: pick(opts.pattern),
      finish: pick(opts.finish),
      mark: pick(opts.mark),
      tilt: Math.round(Math.random() * 70 - 35),
      ratio: 0,
    });
  }
  function store(list: Design[]) {
    if (!save("designs", list)) {
      notice("Storage unavailable");
      return;
    }
    S(list);
    M("My designs");
  }
  const url =
    location.href.split("#")[0] +
    "#/lab?can=" +
    encodeURIComponent(JSON.stringify(d));
  return (
    <>
      <section className="lab">
        <div
          className="bench grain"
          ref={preview}
          style={style({ "--c": blend(d) })}
        >
          <div className="row">
            <span className="micro">LAB / 001</span>
            <button className="tag" onClick={random}>
              Shuffle ↗
            </button>
          </div>
          <Viewer
            src={canvas}
            version={JSON.stringify(d) + ready}
            angle={angle === Math.PI * 1.5 ? 0 : angle}
            top={angle === Math.PI * 1.5}
            pose={pose}
            finish={d.finish}
            lighting={d.light}
          />
          <div className="views">
            <span className="micro">Drag to rotate</span>
            {["Front", "Side", "Back", "Top"].map((s, i) => (
              <button
                key={s}
                onClick={() => {
                  A((i * Math.PI) / 2);
                  P(pose + 1);
                }}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
        <div className="controls">
          <div className="row">
            <h1>The lab</h1>
            <button className="under" onClick={() => M("My designs")}>
              My designs ({stash.length})
            </button>
          </div>
          <div className="row actions">
            <button disabled={!at} onClick={() => move(at - 1)}>
              ↶ Undo
            </button>
            <button
              disabled={at >= stack.length - 1}
              onClick={() => move(at + 1)}
            >
              ↷ Redo
            </button>
            <button
              onClick={() => {
                change(base);
                A(0);
                P(pose + 1);
              }}
            >
              Reset
            </button>
          </div>
          <div className="row labnav">
            {sections.map((s, i) => (
              <button key={s} aria-pressed={i === tab} onClick={() => T(i)}>
                {s}
              </button>
            ))}
          </div>
          <div className="fields">
            {tab === 0 && (
              <>
                {color("color", "Can")}
                {color("ink", "Ink")}
                {color("mix", "Second color")}
                {slider("ratio", "Blend")}
                {select("mode")}
                <small>
                  Paint simulates pigments. RGB blends the screen colors.
                </small>
              </>
            )}
            {tab === 1 && (
              <>
                <label>
                  Label text
                  <input
                    maxLength={13}
                    value={d.name}
                    placeholder="LIQUID"
                    onBlur={() => (group.current = "")}
                    onChange={(e) => change({ name: e.target.value }, "name")}
                  />
                </label>
                {select("font")}
                <b>Pattern</b>
                {select("pattern")}
              </>
            )}
            {tab === 2 && (
              <>
                {select("mark")}
                {d.mark !== "None" && (
                  <>
                    {slider("x", "Across")}
                    {slider("y", "Height")}
                    {slider("size", "Scale", 30, 180)}
                    {slider("tilt", "Angle", -180, 180)}
                  </>
                )}
              </>
            )}
            {tab === 3 && (
              <>
                <b>Finish</b>
                {select("finish")}
                <b>Light</b>
                {select("light")}
              </>
            )}
          </div>
          <div className="row labbuttons">
            <button
              className="tag"
              onClick={() =>
                store([
                  d,
                  ...stash.filter(
                    (s) => JSON.stringify(s) !== JSON.stringify(d),
                  ),
                ])
              }
            >
              Save
            </button>
            <button className="tag" onClick={() => M("Share")}>
              Share
            </button>
            <button
              className="btn"
              disabled={!ready}
              onClick={() => M("Export")}
            >
              Export ↗
            </button>
          </div>
        </div>
      </section>
      {modal && (
        <Modal title={modal} close={() => M("")}>
          {modal === "My designs" && (
            <>
              <p>
                {stash.length
                  ? "Saved in this browser."
                  : "No designs yet. Hit Save to keep a copy here."}
              </p>
              {stash.map((s, i) => (
                <div className="row line" key={i}>
                  <button
                    className="saved"
                    style={{ background: s.color, color: s.ink }}
                    onClick={() => {
                      change(s);
                      M("");
                      A(0);
                      P(pose + 1);
                    }}
                  >
                    {s.name || "LIQUID"}
                  </button>
                  <button
                    className="under"
                    onClick={() => store(stash.filter((_, k) => k !== i))}
                  >
                    Delete
                  </button>
                </div>
              ))}
            </>
          )}
          {modal === "Export" && (
            <>
              {Object.entries(formats).map(([key, [w, h]]) => (
                <button
                  className="choose"
                  key={key}
                  onClick={() => F(key as keyof typeof formats)}
                >
                  {format === key ? "●" : "○"} {key}
                  <small>
                    {w} × {h}
                  </small>
                </button>
              ))}
              <button
                className="btn full"
                onClick={() => {
                  const src = preview.current?.querySelector("canvas");
                  if (src && ready) {
                    exportArt(src, d, format);
                    M("");
                  }
                }}
              >
                Download PNG ↓
              </button>
            </>
          )}
          {modal === "Share" && (
            <>
              <p>
                The link includes the name on your can.{" "}
                {location.protocol === "file:"
                  ? "This file link only works here. Use Export to send a picture."
                  : ""}
              </p>
              <input
                readOnly
                value={url}
                onClick={(e) => e.currentTarget.select()}
              />
              <button
                className="btn full"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(url);
                    M("");
                    notice("Link copied");
                  } catch {
                    document
                      .querySelector<HTMLInputElement>("dialog input")
                      ?.focus();
                    (
                      document.querySelector("dialog input") as HTMLInputElement
                    )?.select();
                  }
                }}
              >
                Copy link
              </button>
            </>
          )}
        </Modal>
      )}
    </>
  );
}
