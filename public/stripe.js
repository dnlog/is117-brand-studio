"use strict";
(() => {
  const button = document.querySelector("#stripe-test-checkout");
  const note = document.querySelector("#stripe-note");
  if (!button) return;
  fetch("/api/stripe/status.json")
    .then((response) => response.json())
    .then((status) => {
      button.hidden = !status.enabled;
      if (note)
        note.textContent = status.enabled
          ? "Optional Stripe test mode is active on this local server. Use Stripe test card details only."
          : "Stripe is disabled on GitHub Pages. Use the fake demo order for the class check.";
    })
    .catch(() => {
      button.hidden = true;
      if (note) note.textContent = "Stripe test checkout is unavailable here.";
    });
  button.addEventListener("click", async () => {
    button.disabled = true;
    try {
      const raw = JSON.parse(localStorage.getItem("form-demo-bag") || "{}");
      const items = Array.isArray(raw)
        ? raw.reduce((result, size) => {
            result[size] = (result[size] || 0) + 1;
            return result;
          }, {})
        : raw;
      const response = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });
      const result = await response.json();
      if (response.ok && result.url) location.assign(result.url);
      else if (note)
        note.textContent = result.error || "Test checkout could not start.";
    } catch {
      if (note)
        note.textContent =
          "Checkout could not connect. Your demo bag is unchanged.";
    } finally {
      button.disabled = false;
    }
  });
})();
