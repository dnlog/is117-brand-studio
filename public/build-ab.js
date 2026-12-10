(() => {
  const form = document.querySelector("#demo-order-form");
  if (!form) return;

  const price = 28;
  const historyKey = "form-demo-order-history-v1";
  const bagKey = "form-demo-build-bag-v1";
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

  const readOrders = () => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(historyKey) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  };

  const validQuantity = () => {
    const amount = Number(quantity.value);
    return Number.isInteger(amount) && amount >= 1 && amount <= 10;
  };

  const updateTotal = () => {
    const amount = Number(quantity.value);
    total.textContent =
      Number.isInteger(amount) && amount > 0 && amount <= 10
        ? `$${(price * amount).toFixed(2)}`
        : "-";
  };

  const readBag = () => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(bagKey) || "null");
      if (
        saved &&
        ["S", "M", "L", "XL"].includes(saved.size) &&
        Number.isInteger(saved.quantity) &&
        saved.quantity >= 1 &&
        saved.quantity <= 10
      ) {
        return saved;
      }
      return null;
    } catch {
      return null;
    }
  };

  const renderBag = () => {
    if (!bagSummary) return;
    const item = readBag();
    bagSummary.textContent = item
      ? `White T-shirt · Size ${item.size} · Quantity ${item.quantity} · Total ${(price * item.quantity).toFixed(2)}`
      : "Your demo bag is empty. Choose a size and quantity, then add the shirt here.";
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
        const sizeLabel = order.size ? `Size ${order.size} · ` : "";
        item.textContent = `${order.reference} · ${sizeLabel}${order.quantity} × white tee · Total ${order.total}`;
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
  quantity.addEventListener("input", updateTotal);

  addToBag?.addEventListener("click", () => {
    if (!size.value) {
      return showError("Choose a shirt size before adding it to your demo bag.", size);
    }
    if (!validQuantity()) {
      return showError("Enter a whole-number quantity from 1 to 10.", quantity);
    }
    error.hidden = true;
    [size, quantity].forEach((field) => field.removeAttribute("aria-invalid"));
    window.localStorage.setItem(
      bagKey,
      JSON.stringify({ size: size.value, quantity: Number(quantity.value) }),
    );
    renderBag();
  });

  clearBag?.addEventListener("click", () => {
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
    const bagItem = readBag();
    if (
      !bagItem ||
      bagItem.size !== size.value ||
      bagItem.quantity !== Number(quantity.value)
    ) {
      error.textContent = "Add or update this size and quantity in your demo bag before placing the order.";
      error.hidden = false;
      addToBag?.focus();
      return;
    }
    if (!name.value.trim())
      return showError("Enter a fake demo name, such as Taylor Example.", name);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
      return showError(
        "Enter a demo email in a valid format, such as demo@example.test.",
        email,
      );
    }

    const totalValue = (price * Number(quantity.value)).toFixed(2);
    const reference = `FORM-DEMO-${Date.now().toString(36).toUpperCase()}`;
    const orders = readOrders();
    orders.push({
      reference,
      quantity: Number(quantity.value),
      size: size.value,
      total: `$${totalValue}`,
      placedAt: new Date().toISOString(),
    });
    window.localStorage.setItem(historyKey, JSON.stringify(orders));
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
