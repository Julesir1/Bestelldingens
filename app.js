(() => {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const eur = (n) => new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(n);
  let products = [], cat = "Alle", q = "", cart = {};
  try { cart = JSON.parse(localStorage.getItem("sr-cart") || "{}"); } catch {}
  const persist = () => { try { localStorage.setItem("sr-cart", JSON.stringify(cart)); } catch {} };
  const byId = (id) => products.find((p) => p.id === id);
  const pic = (p) => p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" data-id="${esc(p.id)}">` : srArt(p);
  const fallbackImgs = (root) => root.querySelectorAll("img[data-id]").forEach((im) => {
    im.onerror = () => { const p = byId(im.dataset.id); if (p) im.replaceWith(new DOMParser().parseFromString(srArt(p), "image/svg+xml").documentElement); };
  });

  async function load() {
    $("#grid").innerHTML = '<p class="note">Kollektion wird geladen …</p>';
    try {
      const r = await fetch("/api/products");
      if (!r.ok) throw new Error();
      products = await r.json();
      Object.keys(cart).forEach((id) => { if (!byId(id)) delete cart[id]; });
      persist(); renderCats(); renderGrid(); renderCart();
    } catch {
      $("#grid").innerHTML = '<div class="note err" role="alert">Die Kollektion konnte nicht geladen werden. Bitte prüfen Sie Ihre Verbindung.<br><br><button class="btn ghost" id="retry" type="button">Erneut laden</button></div>';
      $("#retry").onclick = load;
    }
  }

  function renderCats() {
    const cats = ["Alle", ...new Set(products.map((p) => p.category))];
    if (!cats.includes(cat)) cat = "Alle";
    $("#cats").innerHTML = cats.map((c) => `<button class="chip" type="button" aria-pressed="${c === cat}" data-c="${esc(c)}">${esc(c)}</button>`).join("");
  }

  function renderGrid() {
    const t = q.trim().toLowerCase();
    const list = products.filter((p) => (cat === "Alle" || p.category === cat) && (!t || `${p.name} ${p.description} ${p.category}`.toLowerCase().includes(t)));
    $("#grid").innerHTML = list.length ? list.map((p) => `
      <article class="card">
        <div class="pic">${pic(p)}</div>
        <div class="body">
          <span class="cat">${esc(p.category)}</span>
          <h3>${esc(p.name)}</h3>
          <p>${esc(p.description)}</p>
          <div class="foot"><span class="price">${eur(p.price)}</span><button class="btn add" type="button" data-id="${esc(p.id)}">In den Warenkorb</button></div>
        </div>
      </article>`).join("") : '<p class="note">Keine Produkte gefunden. Versuchen Sie einen anderen Suchbegriff oder eine andere Kategorie.</p>';
    fallbackImgs($("#grid"));
  }

  const count = () => Object.values(cart).reduce((s, n) => s + n, 0);
  const total = () => Object.entries(cart).reduce((s, [id, n]) => s + (byId(id)?.price || 0) * n, 0);

  function renderCart() {
    const ids = Object.keys(cart);
    $("#cartCount").textContent = count();
    $("#lines").innerHTML = ids.map((id) => {
      const p = byId(id), n = cart[id];
      return `<li class="line"><div class="t">${pic(p)}</div>
        <div><b>${esc(p.name)}</b><div class="u">${eur(p.price)} pro Stück</div>
        <div class="qty"><button type="button" data-a="dec" data-id="${esc(id)}" aria-label="Menge verringern">−</button><span aria-live="polite">${n}</span><button type="button" data-a="inc" data-id="${esc(id)}" aria-label="Menge erhöhen">+</button></div>
        <div><button class="rm" type="button" data-a="rm" data-id="${esc(id)}">Entfernen</button></div></div>
        <div class="sum">${eur(p.price * n)}</div></li>`;
    }).join("");
    fallbackImgs($("#lines"));
    $("#cartEmpty").hidden = ids.length > 0;
    $("#cartFoot").hidden = ids.length === 0;
    $("#total").textContent = eur(total());
    $("#miniCount").textContent = `${count()} Artikel`;
    $("#miniTotal").textContent = eur(total());
    if (!ids.length && !$("#orderForm").hidden) showCart();
  }

  function setQty(id, n) {
    if (n < 1) delete cart[id]; else cart[id] = Math.min(99, n);
    persist(); renderCart();
  }

  /* Drawer */
  const drawer = $("#drawer");
  function open() {
    drawer.classList.add("on"); $("#scrim").classList.add("on");
    drawer.setAttribute("aria-hidden", "false"); $("#cartBtn").setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden"; $("#closeD").focus();
  }
  function close() {
    drawer.classList.remove("on"); $("#scrim").classList.remove("on");
    drawer.setAttribute("aria-hidden", "true"); $("#cartBtn").setAttribute("aria-expanded", "false");
    document.body.style.overflow = ""; $("#cartBtn").focus({ preventScroll: true });
  }
  function showCart() { $("#orderForm").hidden = true; $("#cartView").hidden = false; $("#dTitle").textContent = "Ihr Warenkorb"; }
  function showForm() { $("#cartView").hidden = true; $("#orderForm").hidden = false; $("#dTitle").textContent = "Vorbestellung"; $("#formErr").hidden = true; $("#fName").focus(); }

  /* Events */
  $("#cartBtn").onclick = open; $("#heroCart").onclick = open;
  $("#closeD").onclick = close; $("#scrim").onclick = close;
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && drawer.classList.contains("on")) close(); });
  $("#toForm").onclick = showForm; $("#back").onclick = showCart;
  $("#q").addEventListener("input", (e) => { q = e.target.value; renderGrid(); });
  $("#cats").addEventListener("click", (e) => { const b = e.target.closest(".chip"); if (!b) return; cat = b.dataset.c; renderCats(); renderGrid(); });
  $("#grid").addEventListener("click", (e) => {
    const b = e.target.closest(".add"); if (!b) return;
    setQty(b.dataset.id, (cart[b.dataset.id] || 0) + 1);
    b.textContent = "Hinzugefügt ✓"; setTimeout(() => { b.textContent = "In den Warenkorb"; }, 1200);
  });
  $("#lines").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-a]"); if (!b) return;
    const id = b.dataset.id, a = b.dataset.a;
    setQty(id, a === "inc" ? cart[id] + 1 : a === "dec" ? cart[id] - 1 : 0);
  });

  $("#orderForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target, err = $("#formErr"), btn = $("#send");
    err.hidden = true;
    const name = f.name.value.trim(), email = f.email.value.trim();
    f.name.setAttribute("aria-invalid", name.length < 2);
    f.email.setAttribute("aria-invalid", !f.email.checkValidity() || !email);
    if (name.length < 2) { err.textContent = "Bitte geben Sie Ihren Namen an."; err.hidden = false; f.name.focus(); return; }
    if (!email || !f.email.checkValidity()) { err.textContent = "Bitte geben Sie eine gültige E-Mail-Adresse an."; err.hidden = false; f.email.focus(); return; }
    btn.disabled = true; btn.textContent = "Wird gesendet …";
    try {
      const r = await fetch("/api/preorder", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, email, comment: f.comment.value, website: f.website.value, items: Object.entries(cart).map(([id, qty]) => ({ id, qty })) }),
      });
      let d = {}; try { d = await r.json(); } catch {}
      if (!r.ok || !d.ok) throw new Error(d.error || "Die Vorbestellung konnte nicht gesendet werden. Bitte versuchen Sie es erneut.");
      cart = {}; persist(); f.reset(); renderCart(); showCart(); close();
      $("#doneT").textContent = `Vielen Dank, ${name.split(" ")[0]}!`;
      $("#doneMsg").textContent = `Ihre Vorbestellung ist bei uns eingegangen. Es wurde nichts bezahlt – wir melden uns unter ${email}.`;
      $("#doneRef").textContent = `Referenz ${d.orderId}`;
      $("#doneList").innerHTML = d.items.map((i) => `<li><span>${i.qty} × ${esc(i.name)}</span><span>${esc(i.sum)}</span></li>`).join("");
      $("#doneTotal").textContent = d.total;
      $("#done").showModal();
    } catch (ex) {
      err.textContent = ex.message; err.hidden = false;
      err.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } finally { btn.disabled = false; btn.textContent = "Vorbestellung absenden"; }
  });
  $("#doneClose").onclick = () => { $("#done").close(); document.getElementById("shop").scrollIntoView(); };
  $("#yr").textContent = new Date().getFullYear();
  load();
})();
