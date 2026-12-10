"use strict";

// Read shared CSS values instead of maintaining a second palette or spacing list.
(() => {
  const tokens = getComputedStyle(document.documentElement);
  document.querySelectorAll("[data-color-token]").forEach((label) => {
    label.textContent = tokens
      .getPropertyValue(label.dataset.colorToken)
      .trim();
  });
  document.querySelectorAll("[data-space-token]").forEach((label) => {
    label.textContent = tokens
      .getPropertyValue(label.dataset.spaceToken)
      .trim();
  });
})();

// The guide's style sample is interactive so visitors can compare both suggestions.
(() => {
  const group = document.querySelector("#guide-style-goal");
  const result = document.querySelector("#guide-style-result");
  const suggestions = {
    "low-key":
      "Keep the rest of the outfit simple with muted colors and an easy layer.",
    polished:
      "Try dark trousers and a simple belt for a slightly more polished look.",
  };
  group?.addEventListener("change", () => {
    const selected = group.querySelector(
      'input[name="sample-style-goal"]:checked',
    );
    if (selected && result) result.textContent = suggestions[selected.value];
  });
})();
