import { Disclosure } from "./ui";
import { lazy, Suspense, useState } from "react";
import {
  get,
  save,
  products,
  drinks,
  money,
  price,
  total,
  productLine,
  route,
} from "./store";
import type { Item, Line } from "./store";
import { Arrow, Link, Modal, useStore } from "./ui";
const Viewer = lazy(() => import("./Viewer"));
function Step({ q, on }: { q: number; on: (x: number) => void }) {
  return (
    <div className="step">
      <button
        aria-label="Decrease quantity"
        disabled={q <= 1}
        onClick={() => on(q - 1)}
      >
        −
      </button>
      {q}
      <button
        aria-label="Increase quantity"
        disabled={q >= 99}
        onClick={() => on(q + 1)}
      >
        +
      </button>
    </div>
  );
}
export function Product({ p }: { p: Item }) {
  const [v, V] = useState(p.variants[0]),
    [q, Q] = useState(1),
    [spin, view] = useState(false);
  const { add } = useStore(),
    unit = price(p, v);
  const drink = "id" in p ? p : null;
  const next = drink
    ? drinks[(drink.id + 1) % 5]
    : products[(products.indexOf(p) + 1) % products.length];
  return (
    <>
      <section className="split detail">
        <div className="frame grain" style={{ backgroundColor: drink?.color }}>
          {spin && drink ? (
            <Suspense fallback={<img src={p.image} alt="" />}>
              <Viewer src={"label" + drink.id + ".webp"} />
            </Suspense>
          ) : (
            <img src={p.image} alt={p.name} className={drink ? "" : "cover"} />
          )}
          {drink && (
            <button className="tag" onClick={() => view(!spin)}>
              {spin ? "Back to photo" : "↻  Rotate 360°"}
            </button>
          )}
        </div>
        <div className="details">
          <a className="micro" href={drink ? "#/drinks" : "#/shop"}>
            ← All {drink ? "drinks" : "gear"}
          </a>
          <h1>{p.name}</h1>
          {drink && <b className="micro">{drink.note} / 330 ml</b>}
          <p>{p.desc}</p>
          <div className="tabs">
            {p.variants.map((s) => (
              <button key={s} aria-pressed={v === s} onClick={() => V(s)}>
                {s}
              </button>
            ))}
          </div>
          <div className="buy">
            <Step q={q} on={Q} />
            <button className="btn" onClick={() => add(productLine(p, v, q))}>
              Add to bag <span>{money(q * unit)}</span>
            </button>
          </div>
          {drink && (
            <Disclosure initial title="Inside the can">
              <p>{drink.finish}</p>
              <p className="micro">{drink.notes.join(" / ")}</p>
            </Disclosure>
          )}
          <Disclosure title="Shipping & returns">
            <p>
              This is a portfolio store. You can try the checkout, but we won't
              charge you or ship anything.
            </p>
          </Disclosure>
          <a href={"#/" + route(next)} className="next">
            Next up · {next.name} <Arrow />
          </a>
        </div>
      </section>
      {drink && (
        <section className="ingredients" style={{ background: drink.color }}>
          <img
            src={"fruit" + drink.id + ".webp"}
            alt={drink.note}
            loading="lazy"
          />
          <div>
            <span className="micro">Tasting notes</span>
            {drink.notes.map((n) => (
              <h2 key={n}>{n}</h2>
            ))}
            <Link href="box">Mix a case</Link>
          </div>
        </section>
      )}
    </>
  );
}
type CartProps = {
  bag: Line[];
  update: (bag: Line[]) => void;
  close: () => void;
};
export function Cart({ bag, update, close }: CartProps) {
  const [last, L] = useState<Line>();
  return (
    <Modal title="Your bag" close={close}>
      {last && (
        <p>
          Removed {last.name}.{" "}
          <button
            className="under"
            onClick={() => {
              update([...bag, last]);
              L(undefined);
            }}
          >
            Undo
          </button>
        </p>
      )}
      {bag.length === 0 ? (
        <>
          <p>Nothing in here yet.</p>
          <div onClick={close}>
            <Link href="shop">Shop all</Link>
          </div>
        </>
      ) : (
        <>
          {bag.map((l) => (
            <div key={l.key} className="line">
              <img src={l.image} alt="" />
              <div>
                <div className="row">
                  <strong>{l.name}</strong>
                  {money(l.qty * l.price)}
                </div>
                <p>{l.variant}</p>
                <div className="row">
                  <Step
                    q={l.qty}
                    on={(n) =>
                      update(bag.map((b) => (b === l ? { ...l, qty: n } : b)))
                    }
                  />
                  <button
                    className="under"
                    onClick={() => {
                      L(l);
                      update(bag.filter((b) => b !== l));
                    }}
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
          <div className="row subtotal">
            Subtotal <span>{money(total(bag))}</span>
          </div>
          <a className="btn full" href="#/checkout" onClick={close}>
            Demo checkout
            <Arrow />
          </a>
          <button className="under" onClick={close}>
            Keep browsing
          </button>
        </>
      )}
    </Modal>
  );
}
export function Checkout({ bag, update }: Omit<CartProps, "close">) {
  const [receipt, finish] = useState<Line[]>([]),
    [promo, code] = useState(() => (get("reward", false) ? "ICE10" : "")),
    [applied, apply] = useState(!!promo),
    [error, fail] = useState(false),
    [shipping, ship] = useState(0);
  const done = receipt.length > 0,
    items = done ? receipt : bag,
    subtotal = total(items),
    discount = applied ? Math.round(subtotal * 0.1) : 0;
  return (
    <section className="section pay">
      <div className="payTitle">
        <h1>{done ? "Demo complete" : "Checkout"}</h1>
        <p>
          {done
            ? "Thanks for giving the shop a spin. No payment was taken."
            : "Demo store. No payment or shipment."}
        </p>
      </div>
      {!items.length ? (
        <Link href="shop">Shop now</Link>
      ) : (
        <div className="payGrid">
          <div className="delivery">
            <h3>Delivery</h3>
            <div className="destination">
              <span className="micro">Sample address</span>
              <strong>Alex Cruz</strong>100 Sample Street
              <br />
              Portland, OR 97205
            </div>
            {done ? (
              <p>{shipping ? "Express" : "Standard"} delivery</p>
            ) : (
              <fieldset>
                <legend>Shipping method</legend>
                {[0, 800].map((value, i) => (
                  <label key={i} className={shipping === value ? "picked" : ""}>
                    <input
                      type="radio"
                      name="rate"
                      checked={shipping === value}
                      onChange={() => ship(value)}
                    />
                    <span>
                      <b>{i ? "Express" : "Standard"}</b>
                      <small>
                        {i ? "1–2 business days" : "3–5 business days"}
                      </small>
                    </span>
                    <b>{i ? money(value) : "Free"}</b>
                  </label>
                ))}
              </fieldset>
            )}
          </div>
          <div className="summary">
            <h3>Order summary</h3>
            {items.map((l) => (
              <div className="reviewLine" key={l.key}>
                <img src={l.image} alt="" />
                <div>
                  <strong>
                    {l.name} × {l.qty}
                  </strong>
                  <small>{l.variant}</small>
                </div>
                <b>{money(l.qty * l.price)}</b>
              </div>
            ))}
            {!done && (
              <form
                className="promoForm"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (applied) {
                    apply(false);
                    code("");
                    save("reward", false);
                    return;
                  }
                  const valid = promo.trim().toUpperCase() === "ICE10";
                  fail(!valid);
                  apply(valid);
                }}
              >
                <label htmlFor="promo">Discount code</label>
                <div>
                  <input
                    id="promo"
                    placeholder="Enter code"
                    disabled={applied}
                    value={promo}
                    onChange={(e) => {
                      code(e.target.value);
                      fail(false);
                    }}
                  />
                  <button className="btn" disabled={!promo.trim()}>
                    {applied ? "Remove" : "Apply"}
                  </button>
                </div>
                {error && (
                  <small role="alert">
                    That code didn’t work. Check the spelling.
                  </small>
                )}
                {applied && (
                  <small role="status">10% off your items. Nice find.</small>
                )}
              </form>
            )}
            <div className="totals">
              <div className="row">
                Subtotal<span>{money(subtotal)}</span>
              </div>
              <div className="row">
                Shipping<span>{shipping ? money(shipping) : "Free"}</span>
              </div>
              {discount > 0 && (
                <div className="row">
                  Discount<span>−{money(discount)}</span>
                </div>
              )}
              <div className="row finalPrice">
                Total <span>{money(subtotal + shipping - discount)}</span>
              </div>
            </div>
            {done ? (
              <Link href="">Back home</Link>
            ) : (
              <button
                className="btn full"
                onClick={() => {
                  finish(items);
                  update([]);
                  save("reward", false);
                  scrollTo(0, 0);
                }}
              >
                Place demo order <Arrow />
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
