"use strict";
(() => {
  const sizes = ["S", "M", "L", "XL"];
  const price = 28;
  const count = document.querySelector("#bag-count");
  const list = document.querySelector("#bag-items");
  const total = document.querySelector("#bag-total");
  const empty = document.querySelector("#bag-empty");
  const clear = document.querySelector("#clear-bag");
  const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
  const readBag = () => { try { const v = JSON.parse(localStorage.getItem("form-demo-bag") || "[]"); return Array.isArray(v) ? v.filter((s) => sizes.includes(s)) : []; } catch { return []; } };
  const render = () => {
    const bag = readBag(); count.textContent = String(bag.length); list.replaceChildren(); empty.hidden = bag.length > 0; clear.disabled = bag.length === 0;
    sizes.forEach((size) => { const qty = bag.filter((s) => s === size).length; if (!qty) return;
      const row = document.createElement("li"); row.className = "bag-line-item";
      const detail = document.createElement("div"); const name = document.createElement("strong"); name.textContent = "Form everyday tee";
      const meta = document.createElement("span"); meta.textContent = "White · Size " + size + " · Quantity " + qty; detail.append(name, meta);
      const subtotal = document.createElement("strong"); subtotal.textContent = money.format(qty * price); row.append(detail, subtotal); list.append(row);
    }); total.textContent = money.format(bag.length * price);
  };
  clear.addEventListener("click", () => { localStorage.setItem("form-demo-bag", "[]"); render(); });
  window.addEventListener("storage", render); render();
})();