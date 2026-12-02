/* Gezeichnete Produktillustrationen (Fallback, wenn keine Bild-URL hinterlegt ist) */
function srArt(p) {
  let h = 0; for (const c of String(p.id || p.name)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const P = [["#6e1426", "#c8a04a"], ["#3a1511", "#e8cf8f"], ["#8c2a3f", "#f3d9a4"], ["#4a0f1d", "#d8b25a"]][h % 4];
  const [a, b] = P, g = "g" + h;
  const defs = `<defs><radialGradient id="${g}" cx=".3" cy=".25" r=".95"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#ead8ad"/></radialGradient>
<linearGradient id="${g}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="#2a0a10"/></linearGradient>
<linearGradient id="${g}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6e3a3"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
<rect width="200" height="200" fill="url(#${g})"/><ellipse cx="100" cy="176" rx="70" ry="9" fill="#2a1015" opacity=".14"/>`;
  const gold = `url(#${g}b)`, wine = `url(#${g}a)`;
  const praline = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#3a1511"/><circle cx="${x}" cy="${y}" r="${r}" fill="${wine}" opacity=".55"/><path d="M${x - r * .6} ${y} q${r * .3} ${-r * .5} ${r * .6} 0 t${r * .6} 0" fill="none" stroke="${gold}" stroke-width="3" stroke-linecap="round"/><ellipse cx="${x - r * .35}" cy="${y - r * .45}" rx="${r * .25}" ry="${r * .13}" fill="#fff" opacity=".28" transform="rotate(-30 ${x} ${y})"/>`;
  let s;
  switch (p.category) {
    case "Pralinen": s = praline(68, 118, 34) + praline(134, 118, 34) + praline(101, 66, 34); break;
    case "Schokolade": {
      let sq = ""; for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) sq += `<rect x="${52 + c * 31}" y="${34 + r * 31}" width="27" height="27" rx="4" fill="#4a1a14"/><rect x="${54 + c * 31}" y="${36 + r * 31}" width="12" height="5" rx="2" fill="#fff" opacity=".18"/>`;
      s = `<g transform="rotate(-8 100 100)"><rect x="46" y="28" width="108" height="134" rx="9" fill="#2a0e0a"/>${sq}<rect x="46" y="118" width="108" height="46" rx="6" fill="${wine}"/><rect x="46" y="128" width="108" height="5" fill="${gold}"/><text x="100" y="153" text-anchor="middle" font-family="Georgia,serif" font-size="14" fill="#f6e3a3">SWEET ROYAL</text></g>`; break;
    }
    case "Macarons": {
      const m = (y, col) => `<ellipse cx="100" cy="${y}" rx="58" ry="21" fill="${col}"/><ellipse cx="100" cy="${y + 15}" rx="58" ry="8" fill="#fff" opacity=".35"/>`;
      s = m(128, a) + `<rect x="46" y="104" width="108" height="14" rx="7" fill="#fff6e2"/>` + m(94, a) + `<ellipse cx="82" cy="84" rx="18" ry="5" fill="#fff" opacity=".3"/><circle cx="100" cy="66" r="6" fill="${gold}"/>`; break;
    }
    case "Fruchtgummi": {
      const cols = ["#b3263f", "#e0829a", "#c8a04a", "#7a1f35", "#f0b8c4"];
      s = cols.map((c, i) => `<g transform="translate(${46 + (i % 3) * 52} ${58 + Math.floor(i / 3) * 60}) rotate(${i * 37 - 40})"><rect x="-20" y="-26" width="40" height="52" rx="18" fill="${c}"/><ellipse cx="-6" cy="-14" rx="6" ry="10" fill="#fff" opacity=".35"/><path d="M-9 -26 l4 -9 l5 6 l5 -6 l4 9z" fill="${gold}"/></g>`).join(""); break;
    }
    case "Geschenkboxen":
      s = `<rect x="38" y="84" width="124" height="80" rx="6" fill="${wine}"/><rect x="30" y="64" width="140" height="30" rx="6" fill="${a}"/><rect x="92" y="64" width="16" height="100" fill="${gold}"/><rect x="30" y="72" width="140" height="8" fill="${gold}" opacity=".9"/><path d="M100 62 C70 20 40 50 100 62 C160 50 130 20 100 62z" fill="none" stroke="${gold}" stroke-width="9" stroke-linejoin="round"/><circle cx="100" cy="62" r="8" fill="${gold}"/>`; break;
    default:
      s = `<path d="M100 40 L150 100 L100 160 L50 100z" fill="${wine}"/><path d="M100 40 L150 100 L100 160 L50 100z" fill="none" stroke="${gold}" stroke-width="5"/>`;
  }
  return `<svg viewBox="0 0 200 200" role="img" aria-label="${String(p.name).replace(/"/g, "")}" xmlns="http://www.w3.org/2000/svg">${defs}${s}</svg>`;
}
