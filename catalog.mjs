import { getStore } from "@netlify/blobs";

export const DEFAULTS = [
  { id: "noir-absolu-12", name: "Noir Absolu · 12 Pralinen", category: "Pralinen", price: 24.9, description: "Zwölf dunkle Ganache-Pralinen mit Blattgold, handgerollt in Kakaopulver.", image: "", available: true },
  { id: "champagner-truffel-9", name: "Champagner-Trüffel · 9 Stück", category: "Pralinen", price: 21.5, description: "Cremige Trüffel mit feiner Champagnernote und knackiger Zuckerkruste.", image: "", available: true },
  { id: "salzkaramell-herzen", name: "Salzkaramell-Herzen", category: "Pralinen", price: 16.9, description: "Vollmilchherzen mit flüssigem Karamellkern und einem Hauch Fleur de Sel.", image: "", available: true },
  { id: "grand-cru-72", name: "Grand Cru Zartbitter 72 %", category: "Schokolade", price: 8.9, description: "Kräftige Tafel mit tiefen Röstnoten und langem, samtigem Abgang.", image: "", available: true },
  { id: "ruby-himbeere", name: "Ruby Himbeere", category: "Schokolade", price: 9.5, description: "Rosa Rubinschokolade mit gefriergetrockneten Himbeerstückchen.", image: "", available: true },
  { id: "macarons-atelier-12", name: "Macarons Atelier · 12 Stück", category: "Macarons", price: 26.0, description: "Sechs Sorten in der Schatulle: Vanille, Pistazie, Himbeere, Schokolade, Salzkaramell, Rose.", image: "", available: true },
  { id: "macarons-rose-litschi-6", name: "Macarons Rose & Litschi · 6 Stück", category: "Macarons", price: 14.5, description: "Zart duftende Rosencreme mit saftiger Litschifüllung.", image: "", available: true },
  { id: "gold-gummis-rose", name: "Gold-Gummis Rosé-Champagner", category: "Fruchtgummi", price: 6.9, description: "Weiche Fruchtgummis in Krönchenform, fein überzogen mit essbarem Goldglanz.", image: "", available: true },
  { id: "royal-collection-36", name: "Royal Collection · 36 Stück", category: "Geschenkboxen", price: 79.0, description: "Unsere große Auswahl aus Pralinen, Trüffeln und Macarons in der burgunderroten Geschenkbox.", image: "", available: true },
  { id: "burgunder-schatulle-24", name: "Burgunder-Schatulle · 24 Pralinen", category: "Geschenkboxen", price: 49.0, description: "Vierundzwanzig ausgewählte Pralinen in einer Schatulle mit Goldprägung.", image: "", available: true }
];

const store = () => getStore("sweet-royal");

export async function getProducts() {
  const data = await store().get("products", { type: "json" });
  return Array.isArray(data) ? data : DEFAULTS;
}
export const saveProducts = (list) => store().setJSON("products", list);
export const resetProducts = () => store().delete("products");

const str = (v, max) => String(v ?? "").trim().slice(0, max);

export function cleanProducts(list) {
  if (!Array.isArray(list) || list.length > 200) throw new Error("Ungültige Produktliste.");
  const ids = new Set();
  return list.map((p, i) => {
    const name = str(p.name, 120);
    const category = str(p.category, 40);
    const price = Number(p.price);
    if (!name) throw new Error(`Produkt ${i + 1}: Name fehlt.`);
    if (!category) throw new Error(`„${name}“: Kategorie fehlt.`);
    if (!Number.isFinite(price) || price < 0 || price > 10000) throw new Error(`„${name}“: Ungültiger Preis.`);
    let id = str(p.id, 60).replace(/[^a-z0-9-]/gi, "");
    if (!id || ids.has(id)) throw new Error(`„${name}“: Ungültige oder doppelte ID.`);
    ids.add(id);
    const image = str(p.image, 500);
    if (image && !/^https:\/\//i.test(image)) throw new Error(`„${name}“: Bild-URL muss mit https:// beginnen.`);
    return { id, name, category, price: Math.round(price * 100) / 100, description: str(p.description, 400), image, available: p.available !== false };
  });
}
