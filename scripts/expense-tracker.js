import {
  getExpenses,
  saveExpenses,
  getProfile,
  saveProfile,
  hasCompletedOnboarding,
  getSampleSession,
  saveSampleSession,
  clearSampleSession,
} from "./storage.js";
import {
  createExpense,
  deleteExpense,
  getVisibleExpenses,
  calculateTotal,
  calculateAverage,
  topCategory,
  getRealExpenses,
  removeSampleExpenses,
} from "./expenses.js";
import { validateExpense } from "./validation.js";
import { validateProfile } from "./profile.js";
import { loadSampleExpenses } from "./sample-loader.js";
import { initializeTheme, toggleTheme } from "./theme.js";
import { initCharts, updateCharts } from "./analytics.js";
import { formatMoney, getActiveCurrencyCode } from "./currency.js";
import {
  buildGreeting,
  getCurrentPeriodLabel,
  getCurrentPeriodExpenses,
  calculateBudgetStatus,
  buildDashboardInsights,
} from "./dashboard.js";
import {
  createSampleSession,
  getRemainingMs,
  isSessionExpired,
  formatCountdown,
} from "./sample-session.js";
import { enhanceSelect } from "./dropdown.js";
import { debounce, todayIso } from "./utils.js";
import {
  dom,
  populateCategorySelects,
  populateAllCurrencySelects,
  syncCurrencySymbols,
  renderDashboardHeader,
  renderSummary,
  renderBudgetCard,
  renderExpenseTable,
  renderRecentExpenses,
  renderInsights,
  showFetchErrorState,
  openDrawer,
  closeDrawer,
  showFieldError,
  clearFieldErrors,
  setSubmitLoading,
  requestDeleteConfirmation,
  resolveConfirmation,
  isDeleteConfirmOpen,
  requestSampleConfirmation,
  resolveSampleConfirmation,
  isSampleConfirmOpen,
  showToast,
  removeRowAnimated,
  showOnboarding,
  hideOnboarding,
  goToOnboardingStep,
  getCurrentOnboardingStep,
  fillSettingsForm,
  showSampleBanner,
  updateSampleBannerCountdown,
  hideSampleBanner,
  setSampleButtonState,
} from "./ui.js";

const state = {
  expenses: getExpenses(),
  filters: { search: "", category: "all", sort: "newest" },
};

let charts = { categoryChart: null, timeChart: null };
let settingsCurrencyDropdown = null;
let settingsGenderDropdown = null;
let expenseCategoryDropdown = null;
let sampleCountdownIntervalId = null;

/* ---------------------------------------------------------------------- */
/*                             Rendering pipeline                         */
/* ---------------------------------------------------------------------- */

function render() {
  const visible = getVisibleExpenses(state.expenses, state.filters);
  const isFiltered =
    state.filters.search.trim() !== "" || state.filters.category !== "all";

  renderExpenseTable(visible, {
    totalStoredCount: state.expenses.length,
    search: state.filters.search,
    category: state.filters.category,
  });

  renderSummary({
    total: calculateTotal(visible),
    average: calculateAverage(visible),
    count: visible.length,
    topCategoryName: topCategory(visible),
    isFiltered,
  });

  updateCharts(charts, visible);

  const profile = getProfile();
  const realExpenses = getRealExpenses(state.expenses);
  const periodRealExpenses = getCurrentPeriodExpenses(realExpenses);
  const budget = calculateBudgetStatus(
    calculateTotal(periodRealExpenses),
    profile?.monthlyBudget,
  );
  renderBudgetCard(budget);

  const recent = [...state.expenses]
    .sort(
      (a, b) =>
        new Date(b.date) - new Date(a.date) ||
        b.createdAt.localeCompare(a.createdAt),
    )
    .slice(0, 3);
  renderRecentExpenses(recent);

  renderInsights(
    buildDashboardInsights(visible, { monthlyBudget: profile?.monthlyBudget }),
  );
}

function renderDashboardChrome() {
  const profile = getProfile();
  if (!profile) return;
  renderDashboardHeader({
    greeting: buildGreeting(profile.name),
    periodLabel: getCurrentPeriodLabel(),
    currencyCode: profile.currency,
  });
}

function persistAndRender() {
  saveExpenses(state.expenses);
  render();
}

/* ---------------------------------------------------------------------- */
/*                             Add expense                                */
/* ---------------------------------------------------------------------- */

function resetForm() {
  dom.expenseForm.reset();
  document.getElementById("expenseDate").value = todayIso();
  clearFieldErrors("expense", ["name", "amount", "category", "date"]);
  expenseCategoryDropdown?.refresh();
}

function handleOpenDrawer() {
  resetForm();
  openDrawer(dom.drawer, dom.drawerOverlay, "expenseName");
}

function handleFormSubmit(event) {
  event.preventDefault();
  clearFieldErrors("expense", ["name", "amount", "category", "date"]);

  const formData = new FormData(dom.expenseForm);
  const input = {
    name: formData.get("name"),
    amount: formData.get("amount"),
    category: formData.get("category"),
    date: formData.get("date"),
  };

  const { valid, errors } = validateExpense(input);
  if (!valid) {
    for (const [field, message] of Object.entries(errors)) {
      showFieldError("expense", field, message);
    }
    return;
  }

  setSubmitLoading(
    dom.submitExpenseBtn,
    true,
    "Adding…",
    "Add Expense",
    "fa-plus",
  );

  setTimeout(() => {
    const expense = createExpense(input);
    state.expenses = [expense, ...state.expenses];
    persistAndRender();
    setSubmitLoading(
      dom.submitExpenseBtn,
      false,
      "Adding…",
      "Add Expense",
      "fa-plus",
    );
    closeDrawer(dom.drawer, dom.drawerOverlay);
    showToast(
      `Added "${expense.name}" for ${formatMoney(expense.amount)}.`,
      "success",
    );
  }, 220);
}

function restrictAmountInput(event) {
  const input = event.target;
  const sanitized = input.value.replace(/[^0-9.]/g, "");
  const firstDot = sanitized.indexOf(".");
  input.value =
    firstDot === -1
      ? sanitized
      : sanitized.slice(0, firstDot + 1) +
        sanitized.slice(firstDot + 1).replace(/\./g, "");
}

/* ---------------------------------------------------------------------- */
/*                             Delete expense                             */
/* ---------------------------------------------------------------------- */

async function handleTableClick(event) {
  const deleteBtn = event.target.closest('[data-action="delete"]');
  if (!deleteBtn) return;

  const id = deleteBtn.dataset.id;
  const expense = state.expenses.find((item) => item.id === id);
  if (!expense) return;

  const confirmed = await requestDeleteConfirmation(expense.name);
  if (!confirmed) return;

  removeRowAnimated(id, () => {
    state.expenses = deleteExpense(state.expenses, id);
    persistAndRender();
    showToast(`Deleted "${expense.name}".`, "success");
  });
}

/* ---------------------------------------------------------------------- */
/*                             Search / filter / sort                     */
/* ---------------------------------------------------------------------- */

const debouncedSearch = debounce((value) => {
  state.filters.search = value;
  render();
}, 220);

function handleSearchInput(event) {
  const value = event.target.value;
  document.getElementById("clearSearchBtn").hidden = value.length === 0;
  debouncedSearch(value);
}

function handleClearSearch() {
  const searchInput = document.getElementById("searchInput");
  searchInput.value = "";
  document.getElementById("clearSearchBtn").hidden = true;
  state.filters.search = "";
  render();
  searchInput.focus();
}

function handleCategoryFilterChange(event) {
  state.filters.category = event.target.value;
  render();
}

function handleSortChange(event) {
  state.filters.sort = event.target.value;
  render();
}

/* ---------------------------------------------------------------------- */
/*   Sample data: confirmation -> fetch -> timed, self-cleaning session   */
/* ---------------------------------------------------------------------- */

function clearSampleCountdownTimer() {
  if (sampleCountdownIntervalId !== null) {
    clearInterval(sampleCountdownIntervalId);
    sampleCountdownIntervalId = null;
  }
}

function updateCountdownDisplay(session) {
  const label = formatCountdown(getRemainingMs(session));
  if (dom.sampleBanner.hidden) {
    showSampleBanner(label);
  } else {
    updateSampleBannerCountdown(label);
  }
}

function startSampleCountdown(session) {
  clearSampleCountdownTimer();
  setSampleButtonState("active");
  updateCountdownDisplay(session);

  sampleCountdownIntervalId = setInterval(() => {
    if (isSessionExpired(session)) {
      expireSampleSession();
    } else {
      updateCountdownDisplay(session);
    }
  }, 1000);
}

function expireSampleSession() {
  clearSampleCountdownTimer();
  const hadSamples = state.expenses.some((expense) => expense.isSample);
  state.expenses = removeSampleExpenses(state.expenses);
  saveExpenses(state.expenses);
  clearSampleSession();
  hideSampleBanner();
  setSampleButtonState("default");
  render();
  if (hadSamples) {
    showToast("Temporary sample data has been removed.", "info");
  }
}

function initializeSampleSessionOnLoad() {
  const session = getSampleSession();
  if (!session) return;

  if (isSessionExpired(session)) {
    state.expenses = removeSampleExpenses(state.expenses);
    saveExpenses(state.expenses);
    clearSampleSession();
    return;
  }

  startSampleCountdown(session);
}

async function performSampleDataLoad() {
  setSampleButtonState("loading");
  const result = await loadSampleExpenses();

  if (!result.success) {
    setSampleButtonState("error");

    if (state.expenses.length === 0) {
      showFetchErrorState();
    }
    showToast(result.error, "error");
    return;
  }

  state.expenses = [...result.expenses, ...state.expenses];
  saveExpenses(state.expenses);

  const session = createSampleSession();
  saveSampleSession(session);
  startSampleCountdown(session);

  render();
  showToast(
    `Loaded ${result.expenses.length} sample expenses - they'll be removed automatically in 10 seconds.`,
    "success",
  );
}

async function handleLoadSampleDataClick() {
  const confirmed = await requestSampleConfirmation();
  if (!confirmed) return;
  await performSampleDataLoad();
}

/* ---------------------------------------------------------------------- */
/*                             Onboarding                                 */
/* ---------------------------------------------------------------------- */

function handleOnboardingNext() {
  const step = getCurrentOnboardingStep();

  if (step === 0) {
    goToOnboardingStep(1);
    return;
  }

  if (step === 1) {
    clearFieldErrors("onboarding", ["name", "currency"]);
    const name = document.getElementById("onboardingName").value;
    const currency = document.getElementById("onboardingCurrency").value;
    const { errors } = validateProfile({
      name,
      currency,
      gender: null,
      age: null,
      monthlyBudget: null,
    });

    if (errors.name) showFieldError("onboarding", "name", errors.name);
    if (errors.currency)
      showFieldError("onboarding", "currency", errors.currency);
    if (errors.name || errors.currency) return;

    goToOnboardingStep(2);
  }
}

function handleOnboardingFinish(event) {
  event.preventDefault();
  clearFieldErrors("onboarding", ["name", "currency", "age", "monthlyBudget"]);

  const formData = new FormData(dom.onboardingForm);
  const input = {
    name: formData.get("name"),
    currency: formData.get("currency"),
    gender: formData.get("gender"),
    age: formData.get("age"),
    monthlyBudget: formData.get("monthlyBudget"),
  };

  const { valid, errors } = validateProfile(input);
  if (!valid) {
    for (const [field, message] of Object.entries(errors)) {
      showFieldError("onboarding", field, message);
    }
    if (errors.name || errors.currency) goToOnboardingStep(1);
    return;
  }

  const profile = saveProfile({
    name: input.name.trim(),
    currency: input.currency,
    gender: input.gender || "Prefer not to say",
    age: input.age ? parseInt(input.age, 10) : null,
    monthlyBudget:
      input.monthlyBudget !== ""
        ? Math.round(parseFloat(input.monthlyBudget) * 100) / 100
        : null,
    onboardingComplete: true,
  });

  hideOnboarding();
  syncCurrencySymbols(getActiveCurrencyCode());
  renderDashboardChrome();
  render();
  showToast(`Welcome to Expense Tracker, ${profile.name}!`, "success");
}

/* ---------------------------------------------------------------------- */
/*                             Profile & settings                         */
/* ---------------------------------------------------------------------- */

function handleCloseSettings() {
  closeDrawer(dom.settingsDrawer, dom.settingsDrawerOverlay);
  syncCurrencySymbols(getActiveCurrencyCode());
}

function handleOpenSettings() {
  const profile = getProfile() || {};
  fillSettingsForm(profile);
  clearFieldErrors("settings", [
    "name",
    "currency",
    "gender",
    "age",
    "monthlyBudget",
  ]);
  settingsCurrencyDropdown?.refresh();
  settingsGenderDropdown?.refresh();
  openDrawer(dom.settingsDrawer, dom.settingsDrawerOverlay, "settingsName");
}

function handleSettingsSubmit(event) {
  event.preventDefault();
  clearFieldErrors("settings", [
    "name",
    "currency",
    "gender",
    "age",
    "monthlyBudget",
  ]);

  const formData = new FormData(dom.settingsForm);
  const input = {
    name: formData.get("name"),
    currency: formData.get("currency"),
    gender: formData.get("gender"),
    age: formData.get("age"),
    monthlyBudget: formData.get("monthlyBudget"),
  };

  const { valid, errors } = validateProfile(input);
  if (!valid) {
    for (const [field, message] of Object.entries(errors)) {
      showFieldError("settings", field, message);
    }
    return;
  }

  saveProfile({
    name: input.name.trim(),
    currency: input.currency,
    gender: input.gender,
    age: input.age ? parseInt(input.age, 10) : null,
    monthlyBudget:
      input.monthlyBudget !== ""
        ? Math.round(parseFloat(input.monthlyBudget) * 100) / 100
        : null,
  });

  closeDrawer(dom.settingsDrawer, dom.settingsDrawerOverlay);
  syncCurrencySymbols(getActiveCurrencyCode());
  renderDashboardChrome();
  render();
  showToast("Profile updated.", "success");
}

/* ---------------------------------------------------------------------- */
/*                             Drawer + dialog chrome                     */
/* ---------------------------------------------------------------------- */

function trapFocus(container, event) {
  const focusable = container.querySelectorAll(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
  );
  if (focusable.length === 0) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function handleGlobalKeydown(event) {
  if (event.key === "Escape") {
    if (dom.drawer.classList.contains("is-open"))
      closeDrawer(dom.drawer, dom.drawerOverlay);
    if (dom.settingsDrawer.classList.contains("is-open")) handleCloseSettings();
    if (isDeleteConfirmOpen()) resolveConfirmation(false);
    if (isSampleConfirmOpen()) resolveSampleConfirmation(false);
  }
  if (event.key === "Tab") {
    if (dom.drawer.classList.contains("is-open")) trapFocus(dom.drawer, event);
    if (dom.settingsDrawer.classList.contains("is-open"))
      trapFocus(dom.settingsDrawer, event);
    if (isDeleteConfirmOpen()) trapFocus(dom.confirmDialog, event);
    if (isSampleConfirmOpen()) trapFocus(dom.sampleConfirmDialog, event);
    if (!dom.onboarding.hidden)
      trapFocus(document.querySelector(".onboarding-panel"), event);
  }
}

/* ---------------------------------------------------------------------- */
/*                                 Init                                   */
/* ---------------------------------------------------------------------- */

function wireEvents() {
  document
    .getElementById("addExpenseBtn")
    .addEventListener("click", handleOpenDrawer);
  document
    .getElementById("closeDrawerBtn")
    .addEventListener("click", () =>
      closeDrawer(dom.drawer, dom.drawerOverlay),
    );
  document
    .getElementById("cancelExpenseBtn")
    .addEventListener("click", () =>
      closeDrawer(dom.drawer, dom.drawerOverlay),
    );
  dom.drawerOverlay.addEventListener("click", () =>
    closeDrawer(dom.drawer, dom.drawerOverlay),
  );
  dom.expenseForm.addEventListener("submit", handleFormSubmit);
  document
    .getElementById("expenseAmount")
    .addEventListener("input", restrictAmountInput);

  dom.tableBody.addEventListener("click", handleTableClick);

  document
    .getElementById("searchInput")
    .addEventListener("input", handleSearchInput);
  document
    .getElementById("clearSearchBtn")
    .addEventListener("click", handleClearSearch);
  dom.categoryFilter.addEventListener("change", handleCategoryFilterChange);
  document
    .getElementById("sortSelect")
    .addEventListener("change", handleSortChange);

  dom.loadSampleBtn.addEventListener("click", handleLoadSampleDataClick);
  document
    .getElementById("sampleConfirmCancelBtn")
    .addEventListener("click", () => resolveSampleConfirmation(false));
  dom.sampleConfirmLoadBtn.addEventListener("click", () =>
    resolveSampleConfirmation(true),
  );
  dom.sampleConfirmOverlay.addEventListener("click", () =>
    resolveSampleConfirmation(false),
  );

  const themeToggle = document.getElementById("themeToggle");
  themeToggle.addEventListener("click", () => toggleTheme(themeToggle));

  document
    .getElementById("confirmCancelBtn")
    .addEventListener("click", () => resolveConfirmation(false));
  document
    .getElementById("confirmDeleteBtn")
    .addEventListener("click", () => resolveConfirmation(true));
  dom.confirmOverlay.addEventListener("click", () =>
    resolveConfirmation(false),
  );

  document
    .getElementById("settingsBtn")
    .addEventListener("click", handleOpenSettings);
  document
    .getElementById("closeSettingsBtn")
    .addEventListener("click", handleCloseSettings);
  document
    .getElementById("cancelSettingsBtn")
    .addEventListener("click", handleCloseSettings);
  dom.settingsDrawerOverlay.addEventListener("click", handleCloseSettings);
  dom.settingsForm.addEventListener("submit", handleSettingsSubmit);
  document
    .getElementById("settingsBudget")
    .addEventListener("input", restrictAmountInput);
  dom.settingsCurrencySelect.addEventListener("change", (event) =>
    syncCurrencySymbols(event.target.value),
  );

  dom.onboardingForm.addEventListener("click", (event) => {
    if (event.target.closest("[data-next]")) {
      event.preventDefault();
      handleOnboardingNext();
    } else if (event.target.closest("[data-back]")) {
      event.preventDefault();
      goToOnboardingStep(getCurrentOnboardingStep() - 1);
    }
  });
  dom.onboardingForm.addEventListener("submit", handleOnboardingFinish);
  document
    .getElementById("onboardingBudget")
    .addEventListener("input", restrictAmountInput);
  dom.onboardingCurrencySelect.addEventListener("change", (event) =>
    syncCurrencySymbols(event.target.value),
  );

  document.addEventListener("keydown", handleGlobalKeydown);
}

function enhanceAllDropdowns() {
  enhanceSelect(dom.categoryFilter, { icon: "fa-filter" });
  enhanceSelect(document.getElementById("sortSelect"), {
    icon: "fa-arrow-down-wide-short",
  });
  expenseCategoryDropdown = enhanceSelect(dom.expenseCategorySelect, {
    icon: "fa-tags",
  });
  enhanceSelect(dom.onboardingCurrencySelect, {
    icon: "fa-coins",
    searchable: true,
    searchPlaceholder: "Search currencies…",
  });
  enhanceSelect(document.getElementById("onboardingGender"), {
    icon: "fa-user",
  });
  settingsCurrencyDropdown = enhanceSelect(dom.settingsCurrencySelect, {
    icon: "fa-coins",
    searchable: true,
    searchPlaceholder: "Search currencies…",
  });
  settingsGenderDropdown = enhanceSelect(
    document.getElementById("settingsGender"),
    { icon: "fa-user" },
  );
}

function init() {
  populateCategorySelects();
  populateAllCurrencySelects();

  initializeTheme(document.getElementById("themeToggle"));
  enhanceAllDropdowns();

  document.getElementById("expenseDate").value = todayIso();
  charts = initCharts(
    document.getElementById("categoryChart"),
    document.getElementById("timeChart"),
  );

  wireEvents();
  syncCurrencySymbols(getActiveCurrencyCode());
  initializeSampleSessionOnLoad();

  if (hasCompletedOnboarding()) {
    renderDashboardChrome();
  } else {
    showOnboarding();
  }

  render();
}

document.addEventListener("DOMContentLoaded", init);
