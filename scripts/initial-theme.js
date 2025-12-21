// Apply the saved theme before the first paint, including on the legal pages.
(() => {
  let theme;
  try {
    theme =
      localStorage.getItem("expense_tracker_theme") ??
      localStorage.getItem("spendmint_theme") ??
      localStorage.getItem("cashew_theme");
  } catch {
    // Private browsing may block storage.
  }
  if (theme !== "dark" && theme !== "light") {
    theme = window.matchMedia?.("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }
  document.documentElement.dataset.theme = theme;
})();
