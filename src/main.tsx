import { useEffect, useState, useRef, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/anton/latin-400.css";
import "@fontsource-variable/mona-sans";
import "@fontsource/maple-mono/latin-400.css";
import "./style.css";
import "./revision.css";
import { drinks, get, save, products, addLine } from "./store";
import type { Line } from "./store";
import { Store, Logo, Link, Modal, style } from "./ui";
import Home from "./Home";
import { Cart, Checkout, Product } from "./Shop";
import { Shop } from "./Catalog";
import { Info, Article } from "./Stories";
import { posts } from "./issue";
const Lab = lazy(() => import("./Lab")),
  Box = lazy(() => import("./Box"));
const links = ["Drinks", "Lab", "Culture", "Shop"];
const nav = () => location.hash.slice(2);
function jump(path: string) {
  const section = document.getElementById(path);
  const dest = section ?? document.querySelector<HTMLElement>("main");
  dest?.focus({ preventScroll: true });
  window.scrollTo({
    top: section ? window.scrollY + section.getBoundingClientRect().top : 0,
    behavior:
      section && !matchMedia("(prefers-reduced-motion:reduce)").matches
        ? "smooth"
        : "instant",
  });
}
function App() {
  const [address, pathSet] = useState(nav),
    [i, set] = useState(0),
    [bag, update] = useState<Line[]>(() => get("bag", [])),
    [open, O] = useState(""),
    [msg, M] = useState(""),
    timer = useRef(0);
  const path = address.split("?")[0];
  const home = ["", "drinks", "culture"].includes(path);
  const close = () => O("");
  const seg = path.split("/")[0],
    slug = path.split("/")[1],
    item = products.find((p) => p.slug === slug),
    article = posts.findIndex((p) => p.slug === slug);
  const notice = (text: string) => {
    clearTimeout(timer.current);
    M(text);
    timer.current = window.setTimeout(() => M(""), 2600);
  };
  const add = (line: Line) => {
    update((old) => addLine(old, line));
    O("bag");
  };
  useEffect(() => {
    save("bag", bag);
  }, [bag]);
  useEffect(() => {
    function go() {
      close();
      pathSet(nav());
    }
    window.history.scrollRestoration = "manual";
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, []);
  useEffect(() => {
    const frame = requestAnimationFrame(() => jump(path));
    return () => cancelAnimationFrame(frame);
  }, [address]);
  useEffect(() => {
    const title = item?.name || posts[article]?.name || seg || drinks[i].name;
    document.title = "LIQUID® — " + title[0].toUpperCase() + title.slice(1);
  }, [path, i]);
  const navlinks = links.map((name) => (
    <a
      key={name}
      aria-current={seg === name.toLowerCase() ? "page" : undefined}
      href={"#/" + name.toLowerCase()}
      onClick={() => {
        close();
      }}
    >
      {name}
    </a>
  ));
  function page() {
    if (home) return <Home i={i} set={set} />;
    if (item && ["drinks", "shop"].includes(seg)) return <Product p={item} />;
    if (seg === "culture" && article !== -1) return <Article index={article} />;
    switch (path) {
      case "shop":
        return <Shop />;
      case "box":
        return <Box />;
      case "checkout":
        return <Checkout bag={bag} update={update} />;
      case "about":
        return <Info />;
      case "lab":
        return <Lab />;
      default:
        return (
          <section className="section">
            <h1>Wrong aisle.</h1>
            <Link href="">Go home</Link>
          </section>
        );
    }
  }
  return (
    <Store.Provider value={{ add, notice }}>
      <div
        className={home ? "front" : "inner"}
        onClick={(e) => {
          const a = (e.target as Element).closest("a");
          if (a?.hash === "#/" + address)
            requestAnimationFrame(() => jump(path));
        }}
        style={style({ "--flavor": drinks[i].color })}
      >
        <a
          href="#main"
          className="skip"
          onClick={(e) => {
            e.preventDefault();
            document.querySelector("main")?.focus();
          }}
        >
          Skip to content
        </a>
        <header>
          <Logo />
          <nav>{navlinks}</nav>
          <div className="tools">
            <button
              className="bag"
              onClick={() => {
                O("bag");
              }}
            >
              <svg
                aria-hidden
                width="18"
                height="20"
                viewBox="0 0 20 22"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M2.5 7h15L19 20H1L2.5 7Z M6 10V5a4 4 0 0 1 8 0v5" />
              </svg>{" "}
              Bag ({bag.reduce((s, l) => s + l.qty, 0)})
            </button>
            <button
              className="hamb"
              aria-label="Menu"
              onClick={() => O("menu")}
            >
              <span />
              <span />
            </button>
          </div>
        </header>
        <main tabIndex={-1} key={home ? "home" : address}>
          <Suspense
            fallback={
              <div className="section">
                <h2>One sec…</h2>
              </div>
            }
          >
            {page()}
          </Suspense>
        </main>
        <footer>
          <div className="row">
            <Logo />
            <div>
              {navlinks}
              <a href="#/about">About & FAQ</a>
            </div>
          </div>
          <div className="row micro">
            <a href="#/about">A portfolio project by Guilhermo</a>
            <button
              onClick={() =>
                scrollTo({
                  top: 0,
                  behavior: matchMedia("(prefers-reduced-motion: reduce)")
                    .matches
                    ? "instant"
                    : "smooth",
                })
              }
            >
              Back to top ↑
            </button>
          </div>
        </footer>
        {open === "bag" && <Cart bag={bag} update={update} close={close} />}
        {open === "menu" && (
          <Modal title="Menu" close={close}>
            <div className="mobileNav">
              {navlinks}
              <a href="#/box" onClick={close}>
                Build a box
              </a>
              <a href="#/about" onClick={close}>
                About
              </a>
            </div>
          </Modal>
        )}
        {msg && (
          <div className="toast" role="status">
            {msg}
          </div>
        )}
      </div>
    </Store.Provider>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
