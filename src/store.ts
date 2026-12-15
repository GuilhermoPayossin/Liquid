export const drinks = [
  [
    "Acid Lime",
    "#c6fa09",
    "Lime & grapefruit",
    "We tried making a subtle lime drink. That lasted about ten minutes.",
    "Fresh lime up front. A little pink grapefruit at the end, with just enough bitterness to make your mouth water.",
    "SOUR AS HELL",
    "Lime peel",
    "Pink grapefruit",
    "Extra fizz",
  ],
  [
    "Blood Orange",
    "#ff692b",
    "Orange & tangerine",
    "Remember the orange slices at half-time? We put them on ice.",
    "Blood orange gives it a deep, jammy middle. Mandarin brings back the sharp bite of the peel.",
    "EXTRA ZEST",
    "Blood orange",
    "Mandarin",
    "Orange peel",
  ],
  [
    "Black Cherry",
    "#ff5374",
    "Cherry & vanilla",
    "The best part of a cherry soda is the last mouthful of melting ice.",
    "We went heavy on the dark cherries and put a little vanilla in the finish. Try it over crushed ice.",
    "PIT CREW",
    "Dark cherry",
    "Vanilla",
    "Blackcurrant",
  ],
  [
    "Arctic Blue",
    "#88e2ff",
    "Blue raspberry & mint",
    "That blue ice pop you used to buy after school.",
    "A soft raspberry start, then a cold hit of spearmint. Keep a glass in the freezer for this one.",
    "ICE COLD",
    "Blue raspberry",
    "Spearmint",
    "Lemon",
  ],
  [
    "Ultraviolet",
    "#bb90ff",
    "Blackberry & yuzu",
    "Blackberries stain everything. Including our first five test labels.",
    "Deep purple berries, with a little yuzu zest to cut through the sweetness.",
    "BERRY LOUD",
    "Blackberry",
    "Yuzu",
    "Black grape",
  ],
].map(([name, color, note, desc, finish, stamp, ...notes], id) => ({
  id,
  name,
  color,
  note,
  desc,
  finish,
  stamp,
  notes,
  slug: name.toLowerCase().replace(" ", "-"),
  image: "can" + id + ".webp",
  price: 350,
  variants: ["Single", "6-pack", "12-pack"],
}));
export const goods = [
  [
    "Burnout tee",
    "Washed cotton. Dropped shoulders and a wide fit. The print runs right down the back.",
    3800,
    ["S", "M", "L", "XL"],
  ],
  [
    "Pit cap",
    "Six panels, stitched logo, adjustable strap. Comes pre-curved.",
    2600,
    ["One size"],
  ],
  [
    "Cold flask",
    "Brushed steel with a wide cap for ice cubes. Holds 650 ml.",
    3200,
    ["650 ml"],
  ],
  [
    "Sticker stash",
    "Eight die-cut vinyl stickers. Save one for the underside of your board.",
    800,
    ["8 pieces"],
  ],
].map(([n, d, p, v], id) => ({
  name: String(n),
  desc: String(d),
  price: Number(p),
  variants: v as string[],
  image: "merch" + id + ".webp",
  slug: String(n).toLowerCase().replace(" ", "-"),
}));
export const products: ((typeof drinks)[number] | (typeof goods)[number])[] = [
  ...drinks,
  ...goods,
];
export type Item = (typeof products)[number];
export const money = (n: number) => "$" + (n / 100).toFixed(2);
export function price(p: Item, v: string) {
  return v === "6-pack" ? 1800 : v === "12-pack" ? 3300 : p.price;
}
export type Line = {
  key: string;
  name: string;
  image: string;
  variant: string;
  price: number;
  qty: number;
};
export const route = (p: Item) => ("id" in p ? "drinks/" : "shop/") + p.slug;
export function productLine(p: Item, variant: string, qty = 1): Line {
  return {
    name: p.name,
    key: p.slug + variant,
    variant,
    qty,
    price: price(p, variant),
    image: p.image,
  };
}
export function addLine(bag: Line[], line: Line) {
  return bag.some((l) => l.key === line.key)
    ? bag.map((l) =>
        l.key === line.key ? { ...l, qty: Math.min(99, l.qty + line.qty) } : l,
      )
    : [...bag, line];
}
export function total(bag: Line[]) {
  return bag.reduce((s, l) => s + l.qty * l.price, 0);
}
export function boxLine(ids: number[], size: number): Line {
  if (
    ![6, 12].includes(size) ||
    ids.length !== size ||
    ids.some((i) => !Number.isInteger(i) || !drinks[i])
  )
    throw Error("Incomplete box");
  const desc = drinks
    .map((d) => [d.name, ids.filter((i) => i === d.id).length] as const)
    .filter(([, n]) => n)
    .map(([s, n]) => n + " × " + s)
    .join(", ");
  return {
    key: "box" + [...ids].sort().join(""),
    name: "Mixed " + size + "-pack",
    variant: desc,
    image: drinks[ids[0]].image,
    price: size === 6 ? 1800 : 3300,
    qty: 1,
  };
}
export function get<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem("liquid." + key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
export function save(key: string, v: unknown) {
  try {
    localStorage.setItem("liquid." + key, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
}
