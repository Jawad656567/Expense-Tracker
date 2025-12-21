import { getTheme, saveTheme } from "./storage.js";

const root = document.documentElement;

function systemPrefersDark() {
  return (
    window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  );
}

export function applyTheme(theme, toggleButton) {
  root.dataset.theme = theme;

  if (toggleButton) {
    const isDark = theme === "dark";
    toggleButton.setAttribute("aria-pressed", String(isDark));
    toggleButton.setAttribute(
      "aria-label",
      isDark ? "Switch to light mode" : "Switch to dark mode",
    );
    const icon = toggleButton.querySelector("i");
    if (icon) {
      icon.className = isDark ? "fa-solid fa-sun" : "fa-solid fa-moon";
    }
  }
}

export function initializeTheme(toggleButton) {
  const savedTheme = getTheme();
  const theme = savedTheme || (systemPrefersDark() ? "dark" : "light");
  applyTheme(theme, toggleButton);
  return theme;
}

export function toggleTheme(toggleButton) {
  const nextTheme = root.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(nextTheme, toggleButton);
  saveTheme(nextTheme);
  return nextTheme;
}
