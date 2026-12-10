(() => {
  const form = document.querySelector("#demo-order-form");
  if (!form) return;

  const price = 28;
  const historyKey = "form-demo-order-history-v1";
  const bagKey = "form-demo-build-bag-v1";
  const validSizes = ["S", "M", "L", "XL"];
  const size = document.querySelector("#size");
  const quantity = document.querySelector("#quantity");
  const name = document.querySelector("#full-name");
  const email = document.querySelector("#email");
  const total = document.querySelector("#order-total");
  const error = document.querySelector("#form-error");
  const confirmation = document.querySelector("#order-confirmation");
  const history = document.querySelector("#order-history");
  const bagSummary = document.querySelector("#demo-bag-summary");
  const addToBag = document.querySelector("#add-to-demo-bag");
  const clearBag = document.querySelector("#clear-demo-bag");
  const money = (amount) => "$" + amount.toFixed(2);
  let recentOrderTotal = null;

  const readOrders = () => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(historyKey) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  };

  const readBag = () => {
    try {
      let saved = JSON.parse(window.localStorage.getItem(bagKey) || "[]");
      if (!Array.isArray(saved)) saved = saved ? [saved] : [];

      const quantities = new Map();
      saved.forEach((item) => {
        if (
          item &&
          validSizes.includes(item.size) &&
          Number.isSafeInteger(item.quantity) &&
          item.quantity > 0
        ) {
          quantities.set(
            item.size,
            (quantities.get(item.size) || 0) + item.quantity,
          );
        }
      });

      return validSizes
        .map((itemSize) => ({
          size: itemSize,
          quantity: quantities.get(itemSize) || 0,
        }))
        .filter((item) => item.quantity > 0);
    } catch {
      return [];
    }
  };

  const validQuantity = () => {
    const amount = Number(quantity.value);
    return Number.isInteger(amount) && amount >= 1 && amount <= 10;
  };

  const bagQuantity = (bag) =>
    bag.reduce((sum, item) => sum + item.quantity, 0);

  const bagTotal = (bag) => price * bagQuantity(bag);

  const updateTotal = () => {
    const bag = readBag();
    const amount = bag.length
      ? bagTotal(bag)
      : recentOrderTotal !== null
        ? recentOrderTotal
        : Number.isInteger(Number(quantity.value)) &&
            Number(quantity.value) > 0 &&
            Number(quantity.value) <= 10
          ? price * Number(quantity.value)
          : null;
    total.textContent = amount === null ? "-" : money(amount);
  };

  const renderBag = () => {
    if (!bagSummary) return;
    const bag = readBag();
    if (!bag.length) {
      bagSummary.textContent =
        "Your demo bag is empty. Choose a size and quantity, then add the shirts here.";
      updateTotal();
      return;
    }

    bagSummary.replaceChildren();
    bag.forEach((item) => {
      const line = document.createElement("dl");
      line.className = "bag-count-line";
      [
        ["Size", item.size],
        ["Quantity", String(item.quantity)],
        ["Line total", money(price * item.quantity)],
      ].forEach(([label, value]) => {
        const term = document.createElement("dt");
        term.textContent = label;
        const detail = document.createElement("dd");
        detail.textContent = value;
        line.append(term, detail);
      });
      bagSummary.append(line);
    });

    const grandTotal = document.createElement("p");
    grandTotal.className = "bag-grand-total";
    const totalLabel = document.createElement("span");
    totalLabel.textContent = "Bag total";
    const totalValue = document.createElement("strong");
    totalValue.textContent = money(bagTotal(bag));
    grandTotal.append(totalLabel, totalValue);
    bagSummary.append(grandTotal);
    updateTotal();
  };

  const renderHistory = () => {
    const orders = readOrders();
    history.replaceChildren();
    if (!orders.length) {
      const item = document.createElement("li");
      item.className = "empty-history";
      item.textContent = "No demo orders yet.";
      history.append(item);
      return;
    }

    orders
      .slice()
      .reverse()
      .forEach((order) => {
        const item = document.createElement("li");
        const orderItems = Array.isArray(order.items) ? order.items : null;
        const details = orderItems
          ? orderItems
              .map(
                (line) =>
                  `Size ${line.size} - ${line.quantity} white tee${line.quantity === 1 ? "" : "s"}`,
              )
              .join("; ")
          : `${order.size ? `Size ${order.size} - ` : ""}${order.quantity} white tee${order.quantity === 1 ? "" : "s"}`;
        item.textContent = `${order.reference} - ${details} - Total ${order.total}`;
        history.append(item);
      });
  };

  const showError = (message, field) => {
    error.textContent = message;
    error.hidden = false;
    field.setAttribute("aria-invalid", "true");
    field.focus();
  };

  [size, quantity, name, email].forEach((field) => {
    field.addEventListener("input", () =>
      field.removeAttribute("aria-invalid"),
    );
    field.addEventListener("change", () =>
      field.removeAttribute("aria-invalid"),
    );
  });
  quantity.addEventListener("input", () => {
    recentOrderTotal = null;
    updateTotal();
  });
  size.addEventListener("change", () => {
    recentOrderTotal = null;
    updateTotal();
  });

  addToBag?.addEventListener("click", () => {
    if (!size.value) {
      return showError("Choose a shirt size before adding it to your demo bag.", size);
    }
    if (!validQuantity()) {
      return showError("Enter a whole-number quantity from 1 to 10.", quantity);
    }

    error.hidden = true;
    recentOrderTotal = null;
    [size, quantity].forEach((field) => field.removeAttribute("aria-invalid"));
    const bag = readBag();
    const existing = bag.find((item) => item.size === size.value);
    if (existing) {
      existing.quantity += Number(quantity.value);
    } else {
      bag.push({ size: size.value, quantity: Number(quantity.value) });
    }
    window.localStorage.setItem(bagKey, JSON.stringify(bag));
    renderBag();
  });

  clearBag?.addEventListener("click", () => {
    recentOrderTotal = null;
    window.localStorage.removeItem(bagKey);
    renderBag();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    error.hidden = true;
    confirmation.hidden = true;
    [size, quantity, name, email].forEach((field) =>
      field.removeAttribute("aria-invalid"),
    );

    if (!size.value)
      return showError(
        "Choose a shirt size before placing the demo order.",
        size,
      );
    if (!validQuantity())
      return showError("Enter a whole-number quantity from 1 to 10.", quantity);
    if (!name.value.trim())
      return showError("Enter a fake demo name, such as Taylor Example.", name);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
      return showError(
        "Enter a demo email in a valid format, such as demo@example.test.",
        email,
      );
    }

    const bag = readBag();
    const orderItems = bag.length
      ? bag
      : [{ size: size.value, quantity: Number(quantity.value) }];
    const orderQuantity = bagQuantity(orderItems);
    const totalValue = (price * orderQuantity).toFixed(2);
    const reference = `FORM-DEMO-${Date.now().toString(36).toUpperCase()}`;
    const orders = readOrders();
    orders.push({
      reference,
      quantity: orderQuantity,
      size: orderItems.length === 1 ? orderItems[0].size : "Mixed",
      items: orderItems,
      total: `$${totalValue}`,
      placedAt: new Date().toISOString(),
    });
    window.localStorage.setItem(historyKey, JSON.stringify(orders));
    recentOrderTotal = Number(totalValue);
    confirmation.textContent = `Demo order saved. Reference: ${reference}. Total: $${totalValue}. This is not a real purchase.`;
    confirmation.hidden = false;
    name.value = "";
    email.value = "";
    window.localStorage.removeItem(bagKey);
    renderBag();
    renderHistory();
  });

  updateTotal();
  renderHistory();
  renderBag();
})();
