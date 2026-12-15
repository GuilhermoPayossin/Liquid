import { createContext, useState, useContext, useEffect, useRef } from "react";
import type { CSSProperties, ReactNode } from "react";
import type { Line } from "./store";
export const Store = createContext({
  add: (_line: Line) => {},
  notice: (_s: string) => {},
});
export const useStore = () => useContext(Store);
export function Arrow({ deg = 0, size = 24 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      style={{ transform: "rotate(" + deg + "deg)" }}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      aria-hidden
    >
      <path d="M2 16h27M16 3l13 13-13 13" />
    </svg>
  );
}
export function Bolt() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 32 32"
      width="22"
      height="22"
      fill="currentColor"
    >
      <path d="M15 1h14L17 13h11L5 32l8-15H3Z" />
    </svg>
  );
}
export function Stamp({ text }: { text: string }) {
  return (
    <svg viewBox="0 0 120 120" className="stamp" aria-hidden>
      <circle cx="60" cy="60" r="59" fill="#fffef2" />
      <circle
        cx="60"
        cy="60"
        r="54"
        fill="none"
        stroke="black"
        strokeWidth="1.5"
      />
      {Array.from((text + " ✦ ").repeat(text.length > 8 ? 2 : 3)).map(
        (glyph, j, arr) => (
          <text
            key={j}
            textAnchor="middle"
            x={60}
            y={18}
            fontFamily="Maple Mono, monospace"
            fontSize={arr.length > 32 ? 10 : 12}
            stroke="black"
            strokeWidth=".8"
            transform={"rotate(" + (360 * j) / arr.length + " 60 60)"}
          >
            {glyph}
          </text>
        ),
      )}
      <g transform="rotate(-15 60 60)">
        <circle cx="60" cy="60" r="33" />
        <path
          fill="#fffef2"
          d="M48 39h11l-8 10h7L43 64l5-12h-6zm19 0h11l-8 10h7L62 64l5-12h-6z"
        />
        <path
          d="M38 68Q64 92 82 62"
          stroke="#fffef2"
          strokeWidth="4"
          fill="none"
        />
      </g>
    </svg>
  );
}
export function Logo() {
  return (
    <a aria-label="Liquid home" className="logo" href="#/">
      LIQUID<sup>®</sup>
    </a>
  );
}
export const style = (obj: Record<string, string | number>) =>
  obj as CSSProperties;
export function Link({
  href,
  children,
  cls = "",
}: {
  href: string;
  children: ReactNode;
  cls?: string;
}) {
  return (
    <a className={"btn " + cls} href={"#/" + href}>
      {children}
      <Arrow deg={-38} size={21} />
    </a>
  );
}
export function Modal({
  children,
  close,
  title,
}: {
  children: ReactNode;
  close: () => void;
  title: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      d.close();
      document.body.style.overflow = "";
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="sheet">
        <div className="row">
          <h2>{title}</h2>
          <button className="circle" aria-label="Close" onClick={close}>
            ×
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Disclosure({
  title,
  initial = false,
  children,
}: {
  title: string;
  initial?: boolean;
  children: ReactNode;
}) {
  const [open, toggle] = useState(initial);
  return (
    <div className="disclosure">
      <button
        aria-expanded={open}
        className="row"
        onClick={() => toggle(!open)}
      >
        {title}
        <span aria-hidden>+</span>
      </button>
      <div className="fold" inert={!open}>
        <div>{children}</div>
      </div>
    </div>
  );
}
