"use strict";
(() => {
  const banner = document.querySelector("#storage-notice");
  if (!banner) return;
  let accepted = false;
  try {
    accepted = localStorage.getItem("form-storage-notice-dismissed") === "yes";
  } catch {
    /* Storage may be unavailable in private browsing. */
  }
  banner.hidden = accepted;
  banner.querySelector("button")?.addEventListener("click", () => {
    try {
      localStorage.setItem("form-storage-notice-dismissed", "yes");
    } catch {
      /* Storage may be unavailable in private browsing. */
    }
    banner.hidden = true;
  });
})();
