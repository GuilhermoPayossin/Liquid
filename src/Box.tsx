import { useRef, useState } from "react";
import type { PointerEvent } from "react";
import { boxLine, drinks } from "./store";
import { useStore } from "./ui";
import { dimensions, hotspot, Tray } from "./Tray";
type Drag = {
  slot: number;
  id: number;
  x: number;
  y: number;
  pointer: number;
  moved: boolean;
};
export default function Box() {
  const [ids, update] = useState<number[]>(() => Array(6).fill(-1)),
    [selected, select] = useState(-1),
    [hover, target] = useState(-1);
  const drag = useRef<Drag | null>(null),
    ghost = useRef<HTMLImageElement>(null),
    root = useRef<HTMLDivElement>(null);
  const { add, notice } = useStore();
  const size = ids.length,
    count = ids.filter((x) => x >= 0).length,
    full = count === size;
  const { width, height } = dimensions(size);
  function change(next: number[]) {
    update(next);
    select(-1);
  }
  function resize(n: number) {
    if (n === size) return;
    if (n < count) {
      notice("Remove " + (count - n) + " cans first.");
      return;
    }
    change([...ids.filter((x) => x >= 0), ...Array(n - count).fill(-1)]);
  }
  function fill(id: number, slot = selected) {
    const index = slot >= 0 ? slot : ids.indexOf(-1);
    if (index >= 0) change(ids.with(index, id));
  }
  function swap(first: number, last: number) {
    if (first === last) {
      select(-1);
      return;
    }
    const copy = ids.slice();
    [copy[first], copy[last]] = [ids[last], ids[first]];
    change(copy);
  }
  function pick(k: number) {
    if (k === selected) select(-1);
    else if (selected >= 0 && ids[selected] >= 0) swap(selected, k);
    else if (selected >= 0 && ids[k] >= 0) swap(k, selected);
    else select(k);
  }
  function begin(e: PointerEvent<HTMLButtonElement>, slot: number, id: number) {
    if (e.button !== 0 || !e.isPrimary || id < 0) return;
    drag.current = {
      slot,
      id,
      x: e.clientX,
      y: e.clientY,
      pointer: e.pointerId,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function under(e: PointerEvent) {
    const el = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest<HTMLElement>("[data-slot]");
    return el ? Number(el.dataset.slot) : -1;
  }
  function move(e: PointerEvent) {
    const d = drag.current;
    if (!d || e.pointerId !== d.pointer) return;
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
    const img = ghost.current!;
    if (!d.moved) {
      d.moved = true;
      const original = root.current!.querySelector<HTMLImageElement>(
        '[data-flavor="' + d.id + '"] img',
      )!;
      img.src = original.src;
      img.hidden = false;
    }
    img.style.transform =
      "translate3d(" +
      e.clientX +
      "px," +
      e.clientY +
      "px,0) translate(-50%,-50%) rotate(8deg)";
    target(under(e));
  }
  function end(e: PointerEvent) {
    const d = drag.current;
    if (!d || e.pointerId !== d.pointer) return;
    const dest = under(e);
    if (d.moved) {
      ghost.current!.hidden = true;
      target(-1);
      if (dest >= 0 && e.type === "pointerup") {
        if (d.slot >= 0) swap(d.slot, dest);
        else fill(d.id, dest);
      }
    }
    if (!d.moved) drag.current = null;
  }
  function tap(fn: () => void) {
    if (!drag.current?.moved) fn();
    drag.current = null;
  }
  return (
    <section
      className="pack"
      ref={root}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onPointerDownCapture={() => {
        drag.current = null;
      }}
    >
      <div className="row packhead">
        <h1>Build a box</h1>
        <div className="tabs">
          {[6, 12].map((n) => (
            <button key={n} onClick={() => resize(n)} aria-pressed={size === n}>
              {n}-pack
            </button>
          ))}
        </div>
      </div>
      <div className="packCols">
        <div className="trayPanel">
          <div className="row">
            <span aria-live="polite" className="micro">
              {count} / {size} cans
            </span>
            <button
              className="under"
              disabled={!count}
              onClick={() => change(Array(size).fill(-1))}
            >
              Clear box
            </button>
          </div>
          <div
            className="crate"
            style={
              {
                aspectRatio: width + "/" + height,
                maxWidth: "96%",
                "--ratio": width / height,
              } as React.CSSProperties
            }
          >
            <Tray ids={ids} />
            {ids.map((id, k) => (
              <button
                key={k}
                style={hotspot(size, k)}
                className={"slot" + (hover === k ? " hot" : "")}
                data-slot={k}
                aria-pressed={selected === k}
                aria-label={
                  "Slot " +
                  (k + 1) +
                  " · " +
                  (id >= 0 ? drinks[id].name : "empty")
                }
                onPointerDown={(e) => begin(e, k, id)}
                onClick={() => tap(() => pick(k))}
              >
                {id < 0 ? "+" : ""}
              </button>
            ))}
          </div>
          <div className="tipBox">
            {selected < 0 ? (
              "Drag cans to arrange them, or tap two slots to swap."
            ) : ids[selected] < 0 ? (
              "Pick a flavor for slot " + (selected + 1) + "."
            ) : (
              <>
                Choose a slot or a new flavor.{" "}
                <button className="under" onClick={() => fill(-1)}>
                  Remove can
                </button>
              </>
            )}
          </div>
        </div>
        <div className="flavorPanel">
          <div className="row">
            <h3>Pick your mix</h3>
            <span className="micro">330 ml each</span>
          </div>
          {drinks.map((d) => {
            const quantity = ids.filter((x) => x === d.id).length;
            const disabled =
              full && (selected === -1 || ids[selected] === d.id);
            return (
              <div
                className="flavorRow"
                key={d.id}
                data-flavor={d.id}
                style={{ backgroundColor: d.color }}
              >
                <button
                  className="pickFlavor"
                  aria-label={"Pick " + d.name}
                  onPointerDown={(e) => begin(e, -1, d.id)}
                  onClick={() => tap(() => fill(d.id))}
                >
                  <img src={d.image} alt="" draggable={false} />
                  <span>{d.name}</span>
                </button>
                <div className="quant">
                  <button
                    disabled={!quantity}
                    aria-label={"Remove " + d.name}
                    onClick={() =>
                      fill(
                        -1,
                        ids[selected] === d.id
                          ? selected
                          : ids.lastIndexOf(d.id),
                      )
                    }
                  >
                    −
                  </button>
                  <output>{quantity}</output>
                  <button
                    aria-label={"Add " + d.name}
                    disabled={disabled}
                    onClick={() => fill(d.id)}
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
          <button
            className="btn full"
            onClick={() => add(boxLine(ids, size))}
            disabled={!full}
          >
            Add box to bag <span>{size === 6 ? "$18.00" : "$33.00"}</span>
          </button>
        </div>
      </div>
      <img hidden ref={ghost} className="ghost" alt="" />
    </section>
  );
}
