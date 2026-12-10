"use strict";
(() => {
  const price = 28;
  const sizes = ["S", "M", "L", "XL"];
  const money = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  });
  const safeRead = (key, fallback) => {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value ?? fallback;
    } catch {
      return fallback;
    }
  };
  const readBag = () => {
    const raw = safeRead("form-demo-bag", {});
    if (Array.isArray(raw))
      return Object.fromEntries(
        sizes.map((s) => [s, raw.filter((v) => v === s).length]),
      );
    return Object.fromEntries(
      sizes.map((s) => [
        s,
        Number.isSafeInteger(raw?.[s]) && raw[s] > 0 ? Math.min(raw[s], 20) : 0,
      ]),
    );
  };
  const write = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  };
  const form = document.querySelector("#product-form");
  const error = document.querySelector("#size-error");
  const status = document.querySelector("#bag-status");
  let fadeTimer;
  let hideTimer;
  const announce = (message) => {
    if (!status) return;
    clearTimeout(fadeTimer);
    clearTimeout(hideTimer);
    status.classList.remove("is-fading");
    status.hidden = false;
    status.textContent = message;
    void status.offsetWidth;
    fadeTimer = setTimeout(() => {
      status.classList.add("is-fading");
      hideTimer = setTimeout(() => {
        status.hidden = true;
        status.classList.remove("is-fading");
      }, 700);
    }, 4500);
  };
  const items = document.querySelector("#bag-items");
  const summary = document.querySelector("#bag-summary");
  const count = document.querySelector("#bag-count");
  const clear = document.querySelector("#clear-bag");
  const render = () => {
    const bag = readBag();
    const qty = sizes.reduce((sum, s) => sum + bag[s], 0);
    if (count) count.textContent = String(qty);
    if (summary)
      summary.textContent = qty
        ? "Your demo bag has " + qty + (qty === 1 ? " shirt." : " shirts.")
        : "Your demo bag is empty. Choose a size to try it.";
    if (clear) clear.disabled = qty === 0;
    if (!items) return;
    items.replaceChildren();
    sizes
      .filter((s) => bag[s])
      .forEach((size) => {
        const li = document.createElement("li");
        li.className = "bag-line-item";
        const detail = document.createElement("div");
        [
          "Size: " + size,
          "Quantity: " + bag[size],
          "Bag total: " + money.format(bag[size] * price),
        ].forEach((text) => {
          const line = document.createElement("span");
          line.textContent = text;
          detail.append(line);
        });
        const controls = document.createElement("div");
        controls.className = "bag-quantity-controls";
        const minus = document.createElement("button");
        minus.type = "button";
        minus.textContent = "−";
        minus.setAttribute("aria-label", "Remove one size " + size + " shirt");
        minus.disabled = bag[size] <= 1;
        const plus = document.createElement("button");
        plus.type = "button";
        plus.textContent = "+";
        plus.setAttribute("aria-label", "Add one size " + size + " shirt");
        plus.disabled = bag[size] >= 20;
        const setQty = (n) => {
          bag[size] = n;
          write("form-demo-bag", bag);
          render();
        };
        minus.addEventListener("click", () => setQty(bag[size] - 1));
        plus.addEventListener("click", () => setQty(bag[size] + 1));
        controls.append(minus, plus);
        li.append(detail, controls);
        items.append(li);
      });
    const total = document.querySelector("#bag-total");
    if (total) total.textContent = money.format(qty * price);
  };
  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const selected = form.querySelector('input[name="size"]:checked');
    if (!selected || !sizes.includes(selected.value)) {
      if (error) error.hidden = false;
      form.querySelector('input[name="size"]')?.focus();
      return;
    }
    const bag = readBag();
    if (bag[selected.value] >= 20) {
      announce("The demo limit is 20 shirts per size.");
      return;
    }
    bag[selected.value]++;
    const saved = write("form-demo-bag", bag);
    render();
    announce(
      saved
        ? "Added size " +
            selected.value +
            ". Your bag is saved in this browser."
        : "Storage is unavailable in this browser, so your bag could not be saved.",
    );
  });
  clear?.addEventListener("click", () => {
    write("form-demo-bag", {});
    render();
  });
  form?.addEventListener("change", () => {
    if (error) error.hidden = true;
  });
  document.querySelector("#demo-order")?.addEventListener("click", () => {
    const bag = readBag();
    const qty = sizes.reduce((sum, s) => sum + bag[s], 0);
    if (!qty) return;
    const reference =
      "FORM-" + Math.random().toString(36).slice(2, 8).toUpperCase();
    const orders = safeRead("form-demo-orders", []);
    orders.unshift({
      reference,
      total: qty * price,
      createdAt: new Date().toISOString(),
    });
    const saved = write("form-demo-orders", orders.slice(0, 20));
    announce(
      saved
        ? "Demo order " +
            reference +
            " saved. Total: " +
            money.format(qty * price) +
            ". Find it in Order history below."
        : "Your browser could not save the demo receipt.",
    );
    if (saved) {
      write("form-demo-bag", {});
      render();
      showOrders();
    }
  });
  const showOrders = () => {
    const target = document.querySelector("#order-history");
    if (!target) return;
    target.replaceChildren();
    safeRead("form-demo-orders", []).forEach((order) => {
      const li = document.createElement("li");
      li.textContent = order.reference + " — " + money.format(order.total);
      target.append(li);
    });
  };
  render();
  showOrders();
})();
