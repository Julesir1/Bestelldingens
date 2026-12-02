import { createHash, timingSafeEqual } from "node:crypto";
import { getProducts, saveProducts, resetProducts, cleanProducts } from "../lib/catalog.mjs";

export const config = { path: "/api/products" };

const json = (o, s = 200) =>
  new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const sha = (s) => createHash("sha256").update(String(s)).digest();

// null = kein Passwort gesendet, "nopw" = Server nicht konfiguriert, true/false = Ergebnis
function auth(req) {
  const given = req.headers.get("x-admin-password");
  if (given === null) return null;
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return "nopw";
  return timingSafeEqual(sha(pw), sha(given));
}

export default async (req) => {
  try {
    const a = auth(req);
    if (a === "nopw") return json({ error: "ADMIN_PASSWORD ist auf dem Server nicht gesetzt." }, 503);
    if (a === false) return json({ error: "Falsches Passwort." }, 401);

    if (req.method === "GET") {
      const list = await getProducts();
      return json(a === true ? list : list.filter((p) => p.available));
    }
    if (a !== true) return json({ error: "Nicht autorisiert." }, 401);

    if (req.method === "PUT") {
      const clean = cleanProducts(await req.json());
      await saveProducts(clean);
      return json(clean);
    }
    if (req.method === "DELETE") {
      await resetProducts();
      return json(await getProducts());
    }
    return json({ error: "Methode nicht erlaubt." }, 405);
  } catch (e) {
    return json({ error: e.message || "Serverfehler." }, 400);
  }
};
