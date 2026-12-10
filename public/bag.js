"use strict";
(() => {
  const sizes = ["S", "M", "L", "XL"];
  const money = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  });
  const get = (key, fallback) => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  };
  const bag = () => {
    const raw = get("form-demo-bag", {});
    if (Array.isArray(raw))
      return Object.fromEntries(
        sizes.map((s) => [s, raw.filter((x) => x === s).length]),
      );
    return Object.fromEntries(
      sizes.map((s) => [
        s,
        Number.isSafeInteger(raw?.[s]) ? Math.max(0, Math.min(20, raw[s])) : 0,
      ]),
    );
  };
  const count = document.querySelector("#bag-count"),
    list = document.querySelector("#bag-items"),
    total = document.querySelector("#bag-total"),
    empty = document.querySelector("#bag-empty"),
    clear = document.querySelector("#clear-bag");
  const render = () => {
    const b = bag(),
      n = sizes.reduce((a, s) => a + b[s], 0);
    if (count) count.textContent = String(n);
    if (empty) empty.hidden = n > 0;
    if (clear) clear.disabled = n === 0;
    if (list) {
      list.replaceChildren();
      sizes
        .filter((s) => b[s])
        .forEach((s) => {
          const li = document.createElement("li");
          li.className = "bag-line-item";
          const d = document.createElement("div");
          [
            "Size: " + s,
            "Quantity: " + b[s],
            "Bag total: " + money.format(b[s] * 28),
          ].forEach((t) => {
            const x = document.createElement("span");
            x.textContent = t;
            d.append(x);
          });
          li.append(d);
          list.append(li);
        });
    }
    if (total) total.textContent = money.format(n * 28);
    const hist = document.querySelector("#order-history");
    if (hist) {
      hist.replaceChildren();
      get("form-demo-orders", []).forEach((o) => {
        const li = document.createElement("li");
        li.textContent = o.reference + " — " + money.format(o.total);
        hist.append(li);
      });
    }
  };
  clear?.addEventListener("click", () => {
    try {
      localStorage.setItem("form-demo-bag", "{}");
    } catch {
      /* Storage may be unavailable in private browsing. */
    }
    render();
  });
  window.addEventListener("storage", render);
  render();
})();
