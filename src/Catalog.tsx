import { useEffect, useRef, useState } from "react";
import {
  drinks,
  goods,
  products,
  money,
  price,
  productLine,
  route,
} from "./store";
import type { Item } from "./store";
import { Arrow, Stamp, style, useStore } from "./ui";
import "./catalog.css";

const editions = [
  { ink: "#ff835c", tilt: -8, detail: "Washed cotton / S – XL" },
  { ink: "#c9ff06", tilt: 9, detail: "Adjustable / One size" },
  { ink: "#94adff", tilt: 14, detail: "Stainless steel / 650 ml" },
  { ink: "#ff91be", tilt: -11, detail: "Vinyl / 8 pieces" },
];

function Card({ p, order }: { p: Item; order: number }) {
  const { add } = useStore();
  const menu = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const can = "id" in p ? p : null;
  const gear = goods.findIndex((g) => g === p);
  const { ink, tilt, detail } = can
    ? {
        ink: can.color,
        tilt: [11, -10, 12, -12, 10][can.id],
        detail: can.note + " / 330 ml",
      }
    : editions[gear];
  const photo = can ? p.image : "gear" + gear + ".webp";
  const number = (products.indexOf(p) + 1).toString().padStart(2, "0");
  const options = p.variants.length > 1;
  function buy(variant: string) {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
    add(productLine(p, variant));
  }
  useEffect(() => {
    if (!open) return;
    const dismiss = (e: PointerEvent) => {
      if (!menu.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);
  return (
    <div
      className={
        "productCard " +
        (can ? "drinkArt" : "gearArt gear" + gear) +
        (open ? " choosing" : "")
      }
      style={style({
        "--spot": ink,
        "--tilt": tilt + "deg",
        "--delay": order * 38 + "ms",
      })}
    >
      <a
        className="productLink"
        href={"#/" + route(p)}
        aria-label={p.name + ", " + money(p.price)}
      >
        <div className="poster" aria-hidden>
          <div className="posterPaper grain">
            <div className="posterWord">LIQUID</div>
            <span className="stockNo micro">N° {number}</span>
            <Arrow size={24} deg={-45} />
          </div>
          <img
            className="piece"
            loading="lazy"
            src={photo}
            alt=""
            draggable={false}
          />
          {can && (
            <img
              className="garnish"
              loading="lazy"
              src={"fruit" + can.id + ".webp"}
              alt=""
              draggable={false}
            />
          )}
          <span className="priceSlip">{money(p.price)}</span>
        </div>
        <div className="productInfo">
          <h3>{p.name}</h3>
          <span className="micro">{detail}</span>
        </div>
      </a>
      <div
        className="buyHere"
        ref={menu}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setOpen(false);
            trigger.current?.focus();
          }
        }}
      >
        <button
          className="quickTrigger"
          ref={trigger}
          aria-label={
            (options ? "Choose options for " : "Add to bag: ") + p.name
          }
          aria-expanded={options ? open : undefined}
          aria-controls={options ? "pick-" + p.slug : undefined}
          onClick={() => (options ? setOpen(!open) : buy(p.variants[0]))}
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden
            width="24"
            height="24"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M12 3v18M3 12h18" />
          </svg>
        </button>
        {options && (
          <div
            className="pickTray"
            id={"pick-" + p.slug}
            inert={!open}
            role="group"
            aria-label={"Add " + p.name + " to bag"}
          >
            <strong>Add to bag</strong>
            <div>
              {p.variants.map((v) => (
                <button key={v} onClick={() => buy(v)}>
                  {v}
                  {can && <span>{money(price(p, v))}</span>}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
export function Grid({ filter = "All", sort = "Featured" }) {
  const list = products.filter(
    (p) => filter === "All" || ("id" in p ? "Drinks" : "Gear") === filter,
  );
  if (sort !== "Featured")
    list.sort(
      (a, b) => (a.price - b.price) * (sort === "Low to high" ? 1 : -1),
    );
  return (
    <div
      className={"shelf" + (filter === "Gear" ? " onlyGear" : "")}
      key={filter + sort}
    >
      {list.map((p, i) => (
        <Card key={p.slug} p={p} order={i} />
      ))}
    </div>
  );
}
export function Shop() {
  const [filter, setFilter] = useState("All"),
    [sort, setSort] = useState("Featured");
  return (
    <section className="section shopPage">
      <div className="shopHeading">
        <div>
          <h1>Shop</h1>
          <Stamp text="LIQUID SUPPLY" />
        </div>
        <a className="boxLink" href="#/box">
          <span className="miniPack" aria-hidden>
            {[3, 2, 0].map((i) => (
              <img key={i} src={drinks[i].image} alt="" />
            ))}
          </span>
          <span className="btn">
            Build a box <Arrow deg={-38} />
          </span>
        </a>
      </div>
      <div className="shopTools">
        <div>
          {["All", "Drinks", "Gear"].map((k) => (
            <button
              key={k}
              aria-pressed={filter === k}
              onClick={() => setFilter(k)}
            >
              {k}
              <sup>
                {
                  (k === "All" ? products : k === "Drinks" ? drinks : goods)
                    .length
                }
              </sup>
            </button>
          ))}
        </div>
        <label>
          <svg
            viewBox="0 0 24 24"
            width="21"
            height="21"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden
          >
            <path d="M2 5h20M2 12h14M2 19h8" />
          </svg>
          <select
            value={sort}
            aria-label="Sort prices"
            onChange={(e) => setSort(e.target.value)}
          >
            <option>Featured</option>
            <option>Low to high</option>
            <option>High to low</option>
          </select>
        </label>
      </div>
      <Grid filter={filter} sort={sort} />
    </section>
  );
}
