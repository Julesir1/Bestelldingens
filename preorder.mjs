import { getProducts } from "../lib/catalog.mjs";

export const config = { path: "/api/preorder" };

const json = (o, s = 200) =>
  new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const eur = (cents) => new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(cents / 100);

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Nur POST erlaubt." }, 405);

  let b;
  try { b = await req.json(); } catch { return json({ error: "Ungültige Anfrage." }, 400); }
  if (b.website) return json({ ok: true, orderId: "SR-000000", items: [], total: "0,00 €" }); // Honeypot (Bots)

  const name = String(b.name ?? "").replace(/\s+/g, " ").trim();
  const email = String(b.email ?? "").trim();
  const comment = String(b.comment ?? "").trim();
  if (name.length < 2 || name.length > 100) return json({ error: "Bitte geben Sie Ihren Namen an." }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 200) return json({ error: "Bitte geben Sie eine gültige E-Mail-Adresse an." }, 400);
  if (comment.length > 1000) return json({ error: "Der Kommentar darf höchstens 1000 Zeichen lang sein." }, 400);
  if (!Array.isArray(b.items) || !b.items.length || b.items.length > 50) return json({ error: "Der Warenkorb ist leer." }, 400);

  const key = process.env.RESEND_API_KEY;
  if (!key) return json({ error: "Der E-Mail-Versand ist nicht eingerichtet (RESEND_API_KEY fehlt). Die Vorbestellung wurde nicht gesendet." }, 500);

  // Preise kommen ausschließlich vom Server – nie vom Browser.
  const catalog = await getProducts();
  const lines = [];
  for (const it of b.items) {
    const p = catalog.find((x) => x.id === it.id && x.available);
    const qty = Number(it.qty);
    if (!p) return json({ error: "Ein Produkt in Ihrem Warenkorb ist nicht mehr verfügbar. Bitte laden Sie die Seite neu." }, 400);
    if (!Number.isInteger(qty) || qty < 1 || qty > 99) return json({ error: `Ungültige Menge bei „${p.name}“.` }, 400);
    const unit = Math.round(p.price * 100);
    lines.push({ name: p.name, qty, unit, sum: unit * qty });
  }
  const total = lines.reduce((s, l) => s + l.sum, 0);
  const orderId = "SR-" + Date.now().toString(36).toUpperCase().slice(-6);

  const text = [
    `Neue Vorbestellung ${orderId}`, "",
    `Name: ${name}`, `E-Mail: ${email}`, "",
    ...lines.map((l) => `${l.qty} × ${l.name} – ${eur(l.unit)} = ${eur(l.sum)}`), "",
    `Gesamtpreis: ${eur(total)}`, "",
    `Kommentar: ${comment || "–"}`,
  ].join("\n");

  const html = `<div style="font-family:Georgia,serif;color:#2a1015;max-width:560px">
<h2 style="color:#5b1020;border-bottom:2px solid #c8a04a;padding-bottom:8px">Neue Vorbestellung ${esc(orderId)}</h2>
<p><b>Name:</b> ${esc(name)}<br><b>E-Mail:</b> <a href="mailto:${esc(email)}">${esc(email)}</a></p>
<table style="width:100%;border-collapse:collapse">
<tr style="background:#fbf4e4"><th align="left" style="padding:6px">Produkt</th><th style="padding:6px">Menge</th><th align="right" style="padding:6px">Einzelpreis</th><th align="right" style="padding:6px">Summe</th></tr>
${lines.map((l) => `<tr><td style="padding:6px;border-bottom:1px solid #eee">${esc(l.name)}</td><td align="center" style="padding:6px;border-bottom:1px solid #eee">${l.qty}</td><td align="right" style="padding:6px;border-bottom:1px solid #eee">${eur(l.unit)}</td><td align="right" style="padding:6px;border-bottom:1px solid #eee">${eur(l.sum)}</td></tr>`).join("")}
</table>
<p style="font-size:18px"><b>Gesamtpreis: ${eur(total)}</b></p>
<p><b>Kommentar:</b><br>${comment ? esc(comment).replace(/\n/g, "<br>") : "–"}</p>
<p style="color:#888;font-size:12px">Vorbestellung ohne Bezahlung. Antworten Sie direkt auf diese E-Mail, um den Kunden zu erreichen.</p></div>`;

  let res;
  try {
    res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.RESEND_FROM || "Sweet Royal <onboarding@resend.dev>",
        to: [process.env.ORDER_TO_EMAIL || "julian.kuehn@humboldtschule-berlin.eu"],
        reply_to: email,
        subject: `Neue Vorbestellung ${orderId} – ${name}`,
        html, text,
      }),
    });
  } catch {
    return json({ error: "Der E-Mail-Dienst ist nicht erreichbar. Die Vorbestellung wurde nicht gesendet. Bitte versuchen Sie es erneut." }, 502);
  }
  if (!res.ok) {
    let detail = "";
    try { detail = (await res.json()).message || ""; } catch {}
    console.error("Resend-Fehler", res.status, detail);
    return json({ error: `Die Vorbestellung konnte nicht gesendet werden (E-Mail-Dienst: ${detail || "Status " + res.status}). Bitte versuchen Sie es erneut.` }, 502);
  }

  return json({ ok: true, orderId, items: lines.map((l) => ({ name: l.name, qty: l.qty, sum: eur(l.sum) })), total: eur(total) });
};
