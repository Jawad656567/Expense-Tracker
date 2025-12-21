import { formatDate, iconForCategory, CATEGORIES } from "./utils.js";
import { formatMoney, CURRENCIES, currencyLabel } from "./currency.js";
import { BUDGET_STATUS, budgetStatusMessage } from "./dashboard.js";

const dom = {
  // Header / dashboard
  greetingText: document.getElementById("greetingText"),
  periodLabel: document.getElementById("periodLabel"),
  currencyIndicatorValue: document.getElementById("currencyIndicatorValue"),

  // Summary
  totalExpensesValue: document.getElementById("totalExpensesValue"),
  totalExpensesMeta: document.getElementById("totalExpensesMeta"),
  averageExpenseValue: document.getElementById("averageExpenseValue"),
  expenseCountValue: document.getElementById("expenseCountValue"),
  topCategoryValue: document.getElementById("topCategoryValue"),

  // Budget
  budgetCard: document.getElementById("budgetCard"),
  budgetRemainingValue: document.getElementById("budgetRemainingValue"),
  budgetStatusLabel: document.getElementById("budgetStatusLabel"),
  budgetProgressBar: document.getElementById("budgetProgressBar"),
  budgetProgressCaption: document.getElementById("budgetProgressCaption"),

  // Toolbar
  categoryFilter: document.getElementById("categoryFilter"),
  expenseCategorySelect: document.getElementById("expenseCategory"),

  // Table
  tableBody: document.getElementById("expenseTableBody"),
  table: document.getElementById("expenseTable"),
  emptyState: document.getElementById("emptyState"),
  visibleCountBadge: document.getElementById("visibleCountBadge"),

  // Analytics
  insightsList: document.getElementById("insightsList"),
  recentExpensesBlock: document.getElementById("recentExpensesBlock"),
  recentExpensesList: document.getElementById("recentExpensesList"),

  // Add-expense drawer
  drawer: document.getElementById("expenseDrawer"),
  drawerOverlay: document.getElementById("drawerOverlay"),
  expenseForm: document.getElementById("expenseForm"),
  submitExpenseBtn: document.getElementById("submitExpenseBtn"),
  expenseAmountSymbol: document.getElementById("expenseAmountSymbol"),

  // Settings drawer
  settingsDrawer: document.getElementById("settingsDrawer"),
  settingsDrawerOverlay: document.getElementById("settingsDrawerOverlay"),
  settingsForm: document.getElementById("settingsForm"),
  settingsCurrencySelect: document.getElementById("settingsCurrency"),
  settingsBudgetSymbol: document.getElementById("settingsBudgetSymbol"),

  // Delete confirm
  confirmOverlay: document.getElementById("confirmOverlay"),
  confirmDialog: document.getElementById("confirmDialog"),
  confirmMessage: document.getElementById("confirmMessage"),
  confirmDeleteBtn: document.getElementById("confirmDeleteBtn"),

  // Sample-data confirm
  sampleConfirmOverlay: document.getElementById("sampleConfirmOverlay"),
  sampleConfirmDialog: document.getElementById("sampleConfirmDialog"),
  sampleConfirmLoadBtn: document.getElementById("sampleConfirmLoadBtn"),

  // Sample-data banner
  sampleBanner: document.getElementById("sampleBanner"),
  sampleBannerText: document.getElementById("sampleBannerText"),
  loadSampleBtn: document.getElementById("loadSampleBtn"),
  loadSampleBtnLabel: document.getElementById("loadSampleBtnLabel"),

  // Toasts
  toastRegion: document.getElementById("toastRegion"),

  // Onboarding
  onboarding: document.getElementById("onboarding"),
  onboardingForm: document.getElementById("onboardingForm"),
  onboardingProgress: document.getElementById("onboardingProgress"),
  onboardingCurrencySelect: document.getElementById("onboardingCurrency"),
  onboardingBudgetSymbol: document.getElementById("onboardingBudgetSymbol"),
};

export { dom };

/* ---------------------------------------------------------------------- */
/*                     Category + currency selects                        */
/* ---------------------------------------------------------------------- */

/** Fills the filter dropdown and the expense-form dropdown with categories. */
export function populateCategorySelects() {
  for (const category of CATEGORIES) {
    const filterOption = document.createElement("option");
    filterOption.value = category.name;
    filterOption.textContent = category.name;
    dom.categoryFilter.appendChild(filterOption);

    const formOption = document.createElement("option");
    formOption.value = category.name;
    formOption.textContent = category.name;
    dom.expenseCategorySelect.appendChild(formOption);
  }
}

/** Fills a currency <select> with all supported currencies as "CODE — Name" options. */
export function populateCurrencySelect(selectEl) {
  for (const currency of CURRENCIES) {
    const option = document.createElement("option");
    option.value = currency.code;
    option.textContent = currencyLabel(currency.code);
    selectEl.appendChild(option);
  }
}

export function populateAllCurrencySelects() {
  populateCurrencySelect(dom.onboardingCurrencySelect);
  populateCurrencySelect(dom.settingsCurrencySelect);
}

/** Updates every place a currency symbol appears as a static form affix. */
export function syncCurrencySymbols(currencyCode) {
  const currency =
    CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];
  dom.expenseAmountSymbol.textContent = currency.symbol;
  dom.settingsBudgetSymbol.textContent = currency.symbol;
  dom.onboardingBudgetSymbol.textContent = currency.symbol;
}

/* ---------------------------------------------------------------------- */
/*                         Dashboard header                               */
/* ---------------------------------------------------------------------- */

export function renderDashboardHeader({ greeting, periodLabel, currencyCode }) {
  dom.greetingText.textContent = greeting;
  dom.periodLabel.textContent = periodLabel;
  dom.currencyIndicatorValue.textContent = currencyLabel(currencyCode);
}

/* ---------------------------------------------------------------------- */
/*                             Summary cards                              */
/* ---------------------------------------------------------------------- */

function animateNumber(element, from, to, formatter) {
  if (
    window.anime &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    window.anime({
      targets: { value: from },
      value: to,
      round: 100,
      easing: "easeOutCubic",
      duration: 500,
      update(anim) {
        element.textContent = formatter(anim.animatables[0].target.value);
      },
    });
  } else {
    element.textContent = formatter(to);
  }
}

const previousSummaryValues = { total: 0, average: 0 };

export function renderSummary({
  total,
  average,
  count,
  topCategoryName,
  isFiltered,
  currencyCode,
}) {
  const formatter = (value) => formatMoney(value, currencyCode);
  animateNumber(
    dom.totalExpensesValue,
    previousSummaryValues.total,
    total,
    formatter,
  );
  animateNumber(
    dom.averageExpenseValue,
    previousSummaryValues.average,
    average,
    formatter,
  );
  previousSummaryValues.total = total;
  previousSummaryValues.average = average;

  dom.expenseCountValue.textContent = String(count);
  dom.topCategoryValue.textContent = topCategoryName || "—";

  dom.totalExpensesMeta.textContent = isFiltered
    ? `Across ${count} matching ${count === 1 ? "expense" : "expenses"}`
    : `Across ${count} ${count === 1 ? "expense" : "expenses"}`;
}

/* ---------------------------------------------------------------------- */
/*                              Budget card                               */
/* ---------------------------------------------------------------------- */

export function renderBudgetCard(budget, currencyCode) {
  if (!budget || budget.status === BUDGET_STATUS.NONE) {
    dom.budgetCard.hidden = true;
    return;
  }

  dom.budgetCard.hidden = false;
  dom.budgetCard.dataset.status = budget.status;

  const remainingLabel =
    budget.remaining >= 0
      ? `${formatMoney(budget.remaining, currencyCode)} remaining`
      : `${formatMoney(Math.abs(budget.remaining), currencyCode)} over budget`;

  dom.budgetRemainingValue.textContent = formatMoney(
    Math.max(budget.remaining, 0),
    currencyCode,
  );
  dom.budgetStatusLabel.textContent = budgetStatusMessage(budget.status);
  dom.budgetProgressBar.style.width = `${Math.min(budget.usagePercent, 100)}%`;
  dom.budgetProgressCaption.textContent = `${budget.usagePercent.toFixed(1)}% of budget used \u2014 ${remainingLabel}`;
}

/* ---------------------------------------------------------------------- */
/*                            Table rendering                             */
/* ---------------------------------------------------------------------- */

function buildExpenseRow(expense, currencyCode) {
  const row = document.createElement("tr");
  row.dataset.id = expense.id;
  row.className = "is-row-entering";

  const nameCell = document.createElement("td");
  nameCell.dataset.label = "Expense";
  nameCell.className = "expense-table-name";
  nameCell.textContent = expense.name;
  if (expense.isSample) {
    const badge = document.createElement("span");
    badge.className = "category-chip category-chip--sample";
    badge.textContent = "Sample";
    nameCell.appendChild(badge);
  }
  row.appendChild(nameCell);

  const categoryCell = document.createElement("td");
  categoryCell.dataset.label = "Category";
  const chip = document.createElement("span");
  chip.className = "category-chip";
  const icon = document.createElement("i");
  icon.className = `fa-solid ${iconForCategory(expense.category)}`;
  icon.setAttribute("aria-hidden", "true");
  chip.appendChild(icon);
  chip.appendChild(document.createTextNode(expense.category));
  categoryCell.appendChild(chip);
  row.appendChild(categoryCell);

  const dateCell = document.createElement("td");
  dateCell.dataset.label = "Date";
  dateCell.className = "expense-table-date";
  dateCell.textContent = formatDate(expense.date);
  row.appendChild(dateCell);

  const amountCell = document.createElement("td");
  amountCell.dataset.label = "Amount";
  amountCell.className = "expense-table-amount";
  amountCell.textContent = formatMoney(expense.amount, currencyCode);
  row.appendChild(amountCell);

  const actionsCell = document.createElement("td");
  actionsCell.dataset.label = "Actions";
  actionsCell.className = "expense-table-actions";
  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "row-delete-btn";
  deleteBtn.dataset.action = "delete";
  deleteBtn.dataset.id = expense.id;
  deleteBtn.setAttribute("aria-label", `Delete ${expense.name}`);
  const trashIcon = document.createElement("i");
  trashIcon.className = "fa-solid fa-trash";
  trashIcon.setAttribute("aria-hidden", "true");
  deleteBtn.appendChild(trashIcon);
  actionsCell.appendChild(deleteBtn);
  row.appendChild(actionsCell);

  return row;
}

const EMPTY_STATES = {
  "no-expenses": {
    icon: "fa-receipt",
    title: "No expenses yet",
    body: "Add your first expense, or load sample data to see Expense Tracker in action.",
    cls: "",
  },
  "no-search-results": {
    icon: "fa-magnifying-glass",
    title: "No matching expenses",
    body: "Try a different search term, or clear the search to see everything.",
    cls: "",
  },
  "no-category-results": {
    icon: "fa-tags",
    title: "No expenses in this category",
    body: "Try a different category filter, or switch back to All Categories.",
    cls: "",
  },
  error: {
    icon: "fa-triangle-exclamation",
    title: "Couldn't load sample data",
    body: "Something went wrong fetching the sample expenses. Please try again.",
    cls: "empty-state--error",
  },
};

function setEmptyState(mode) {
  const state = EMPTY_STATES[mode] || EMPTY_STATES["no-expenses"];
  dom.emptyState.className = `empty-state ${state.cls}`.trim();
  dom.emptyState.innerHTML = "";

  const iconWrap = document.createElement("div");
  iconWrap.className = "empty-state-icon";
  const icon = document.createElement("i");
  icon.className = `fa-solid ${state.icon}`;
  icon.setAttribute("aria-hidden", "true");
  iconWrap.appendChild(icon);

  const title = document.createElement("p");
  title.className = "empty-state-title";
  title.textContent = state.title;

  const body = document.createElement("p");
  body.className = "empty-state-body";
  body.textContent = state.body;

  dom.emptyState.append(iconWrap, title, body);
}

export function renderExpenseTable(
  visibleExpenses,
  { totalStoredCount, search, category, currencyCode },
) {
  dom.tableBody.innerHTML = "";

  if (visibleExpenses.length === 0) {
    dom.table.hidden = true;
    dom.emptyState.hidden = false;

    if (totalStoredCount === 0) {
      setEmptyState("no-expenses");
    } else if (search && search.trim()) {
      setEmptyState("no-search-results");
    } else if (category && category !== "all") {
      setEmptyState("no-category-results");
    } else {
      setEmptyState("no-search-results");
    }
  } else {
    dom.table.hidden = false;
    dom.emptyState.hidden = true;
    const fragment = document.createDocumentFragment();
    for (const expense of visibleExpenses) {
      fragment.appendChild(buildExpenseRow(expense, currencyCode));
    }
    dom.tableBody.appendChild(fragment);
  }

  dom.visibleCountBadge.textContent = `${visibleExpenses.length} shown`;
}

export function showFetchErrorState() {
  dom.table.hidden = true;
  dom.emptyState.hidden = false;
  setEmptyState("error");
}

/** Removes a single row with a short leave animation, then calls onDone. */
export function removeRowAnimated(id, onDone) {
  const row = dom.tableBody.querySelector(`tr[data-id="${CSS.escape(id)}"]`);
  if (!row) {
    onDone();
    return;
  }
  row.classList.add("is-row-leaving");
  const finish = () => onDone();
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    finish();
  } else {
    row.addEventListener("transitionend", finish, { once: true });
    setTimeout(finish, 400); // safety net in case transitionend doesn't fire
  }
}

/* ---------------------------------------------------------------------- */
/*               Recent expenses (compact dashboard preview)              */
/* ---------------------------------------------------------------------- */

export function renderRecentExpenses(recentExpenses, currencyCode) {
  dom.recentExpensesList.innerHTML = "";

  if (recentExpenses.length === 0) {
    dom.recentExpensesBlock.hidden = true;
    return;
  }

  dom.recentExpensesBlock.hidden = false;

  for (const expense of recentExpenses) {
    const item = document.createElement("li");
    item.className = "recent-expenses-item";

    const main = document.createElement("div");
    main.className = "recent-expenses-item-main";

    const iconWrap = document.createElement("span");
    iconWrap.className = "recent-expenses-icon";
    const icon = document.createElement("i");
    icon.className = `fa-solid ${iconForCategory(expense.category)}`;
    icon.setAttribute("aria-hidden", "true");
    iconWrap.appendChild(icon);

    const text = document.createElement("span");
    text.className = "recent-expenses-text";
    const name = document.createElement("span");
    name.className = "recent-expenses-name";
    name.textContent = expense.name;
    const meta = document.createElement("span");
    meta.className = "recent-expenses-meta";
    meta.textContent = `${expense.category} \u00b7 ${formatDate(expense.date)}`;
    text.append(name, document.createElement("br"), meta);

    main.append(iconWrap, text);

    const amount = document.createElement("span");
    amount.className = "recent-expenses-amount";
    amount.textContent = formatMoney(expense.amount, currencyCode);

    item.append(main, amount);
    dom.recentExpensesList.appendChild(item);
  }
}

/* ---------------------------------------------------------------------- */
/*                               Insights                                 */
/* ---------------------------------------------------------------------- */

export function renderInsights(items) {
  dom.insightsList.innerHTML = "";
  if (items.length === 0) {
    const empty = document.createElement("p");
    empty.className = "insight-item-label";
    empty.textContent = "Add a few expenses to see insights here.";
    dom.insightsList.appendChild(empty);
    return;
  }

  for (const item of items) {
    const row = document.createElement("div");
    row.className = "insight-item";

    const iconWrap = document.createElement("span");
    iconWrap.className = "insight-item-icon";
    const icon = document.createElement("i");
    icon.className = `fa-solid ${item.icon}`;
    icon.setAttribute("aria-hidden", "true");
    iconWrap.appendChild(icon);

    const text = document.createElement("span");
    text.className = "insight-item-text";
    text.textContent = item.text;

    row.append(iconWrap, text);
    dom.insightsList.appendChild(row);
  }
}

/* ---------------------------------------------------------------------- */
/*                        Generic drawer helpers                          */
/* ---------------------------------------------------------------------- */

let lastFocusedElement = null;

export function openDrawer(drawerEl, overlayEl, focusTargetId) {
  lastFocusedElement = document.activeElement;
  overlayEl.hidden = false;
  requestAnimationFrame(() => {
    overlayEl.classList.add("is-visible");
    drawerEl.classList.add("is-open");
  });
  drawerEl.setAttribute("aria-hidden", "false");
  const focusTarget = focusTargetId
    ? document.getElementById(focusTargetId)
    : null;
  if (focusTarget) focusTarget.focus();
  document.body.style.overflow = "hidden";
}

export function closeDrawer(drawerEl, overlayEl) {
  drawerEl.classList.remove("is-open");
  overlayEl.classList.remove("is-visible");
  drawerEl.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  setTimeout(() => {
    overlayEl.hidden = true;
  }, 260);
  if (lastFocusedElement) lastFocusedElement.focus();
}

/** Generic field-error helper: works for the "expense", "settings", and "onboarding" form prefixes. */
export function showFieldError(prefix, field, message) {
  const capitalized = field.charAt(0).toUpperCase() + field.slice(1);
  const wrapper = document.getElementById(`${prefix}${capitalized}Field`);
  const errorEl = document.getElementById(`${prefix}${capitalized}Error`);
  if (wrapper) wrapper.classList.toggle("has-error", Boolean(message));
  if (errorEl) errorEl.textContent = message || "";
}

export function clearFieldErrors(prefix, fields) {
  for (const field of fields) {
    showFieldError(prefix, field, "");
  }
}

export function setSubmitLoading(
  button,
  isLoading,
  loadingLabel,
  defaultLabel,
  defaultIcon,
) {
  button.disabled = isLoading;
  button.innerHTML = "";
  const icon = document.createElement("i");
  icon.className = isLoading
    ? "fa-solid fa-spinner"
    : `fa-solid ${defaultIcon}`;
  icon.setAttribute("aria-hidden", "true");
  const label = document.createElement("span");
  label.textContent = isLoading ? loadingLabel : defaultLabel;
  button.append(icon, label);
}

/* ---------------------------------------------------------------------- */
/*              Confirm dialogs (delete + sample data)                    */
/* ---------------------------------------------------------------------- */

function makeConfirmDialogController(overlayEl, dialogEl, defaultFocusEl) {
  let resolver = null;

  function request() {
    overlayEl.hidden = false;
    requestAnimationFrame(() => {
      overlayEl.classList.add("is-visible");
      dialogEl.classList.add("is-open");
    });
    dialogEl.setAttribute("aria-hidden", "false");
    defaultFocusEl.focus();
    return new Promise((resolve) => {
      resolver = resolve;
    });
  }

  function resolveWith(result) {
    dialogEl.classList.remove("is-open");
    overlayEl.classList.remove("is-visible");
    dialogEl.setAttribute("aria-hidden", "true");
    setTimeout(() => {
      overlayEl.hidden = true;
    }, 200);
    if (resolver) {
      resolver(result);
      resolver = null;
    }
  }

  return {
    request,
    resolveWith,
    get isOpen() {
      return dialogEl.classList.contains("is-open");
    },
  };
}

const deleteConfirmController = makeConfirmDialogController(
  dom.confirmOverlay,
  dom.confirmDialog,
  dom.confirmDeleteBtn,
);
const sampleConfirmController = makeConfirmDialogController(
  dom.sampleConfirmOverlay,
  dom.sampleConfirmDialog,
  dom.sampleConfirmLoadBtn,
);

export function requestDeleteConfirmation(expenseName) {
  dom.confirmMessage.textContent = `"${expenseName}" will be permanently removed. This can't be undone.`;
  return deleteConfirmController.request();
}
export function resolveConfirmation(result) {
  deleteConfirmController.resolveWith(result);
}
export function isDeleteConfirmOpen() {
  return deleteConfirmController.isOpen;
}

export function requestSampleConfirmation() {
  return sampleConfirmController.request();
}
export function resolveSampleConfirmation(result) {
  sampleConfirmController.resolveWith(result);
}
export function isSampleConfirmOpen() {
  return sampleConfirmController.isOpen;
}

/* ---------------------------------------------------------------------- */
/*                 Sample-data banner + button states                     */
/* ---------------------------------------------------------------------- */

export function showSampleBanner(remainingLabel) {
  dom.sampleBanner.hidden = false;
  dom.sampleBannerText.textContent = `Sample data active \u2014 automatically removing in ${remainingLabel}`;
}

export function updateSampleBannerCountdown(remainingLabel) {
  dom.sampleBannerText.textContent = `Sample data active \u2014 automatically removing in ${remainingLabel}`;
}

export function hideSampleBanner() {
  dom.sampleBanner.hidden = true;
}

const SAMPLE_BUTTON_STATES = {
  default: {
    icon: "fa-cloud-arrow-down",
    label: "Load Sample Data",
    disabled: false,
  },
  loading: {
    icon: "fa-spinner",
    label: "Loading Sample Data\u2026",
    disabled: true,
  },
  active: { icon: "fa-flask", label: "Sample Data Active", disabled: true },
  error: {
    icon: "fa-triangle-exclamation",
    label: "Retry Sample Data",
    disabled: false,
  },
};

export function setSampleButtonState(stateName) {
  const state = SAMPLE_BUTTON_STATES[stateName] || SAMPLE_BUTTON_STATES.default;
  dom.loadSampleBtn.disabled = state.disabled;
  dom.loadSampleBtn.classList.toggle("btn--loading", stateName === "loading");
  const icon = dom.loadSampleBtn.querySelector("i");
  if (icon) icon.className = `fa-solid ${state.icon}`;
  dom.loadSampleBtnLabel.textContent = state.label;
}

/* ---------------------------------------------------------------------- */
/*                                Toasts                                  */
/* ---------------------------------------------------------------------- */

const TOAST_ICONS = {
  success: "fa-circle-check",
  error: "fa-triangle-exclamation",
  warning: "fa-circle-exclamation",
  info: "fa-circle-info",
};

export function showToast(message, type = "info", duration = 4000) {
  const toast = document.createElement("div");
  toast.className = `toast toast--${type}`;
  toast.setAttribute("role", "status");

  const icon = document.createElement("i");
  icon.className = `fa-solid ${TOAST_ICONS[type] || TOAST_ICONS.info} toast-icon`;
  icon.setAttribute("aria-hidden", "true");

  const text = document.createElement("span");
  text.textContent = message;

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "toast-close";
  closeBtn.setAttribute("aria-label", "Dismiss notification");
  const closeIcon = document.createElement("i");
  closeIcon.className = "fa-solid fa-xmark";
  closeIcon.setAttribute("aria-hidden", "true");
  closeBtn.appendChild(closeIcon);

  toast.append(icon, text, closeBtn);
  dom.toastRegion.appendChild(toast);

  const remove = () => {
    toast.style.transition = "opacity 160ms ease, transform 160ms ease";
    toast.style.opacity = "0";
    toast.style.transform = "translateX(24px)";
    setTimeout(() => toast.remove(), 180);
  };

  closeBtn.addEventListener("click", remove);
  const timerId = setTimeout(remove, duration);
  toast.addEventListener("mouseenter", () => clearTimeout(timerId));
}

/* ---------------------------------------------------------------------- */
/*                        Onboarding wizard                               */
/* ---------------------------------------------------------------------- */

const ONBOARDING_STEP_COUNT = 3;
let currentOnboardingStep = 0;

export function showOnboarding() {
  dom.onboarding.hidden = false;
  dom.onboarding.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  goToOnboardingStep(0);
}

export function hideOnboarding() {
  dom.onboarding.hidden = true;
  dom.onboarding.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

export function goToOnboardingStep(stepIndex) {
  currentOnboardingStep = Math.max(
    0,
    Math.min(ONBOARDING_STEP_COUNT - 1, stepIndex),
  );

  const steps = dom.onboardingForm.querySelectorAll(".onboarding-step");
  steps.forEach((step) => {
    const isActive = Number(step.dataset.step) === currentOnboardingStep;
    step.hidden = !isActive;
    step.classList.toggle("is-active", isActive);
  });

  const dots = dom.onboardingProgress.querySelectorAll(".onboarding-dot");
  dots.forEach((dot) => {
    const dotStep = Number(dot.dataset.step);
    dot.classList.toggle("is-active", dotStep === currentOnboardingStep);
    dot.classList.toggle("is-complete", dotStep < currentOnboardingStep);
  });

  const activeStep = dom.onboardingForm.querySelector(
    `.onboarding-step[data-step="${currentOnboardingStep}"]`,
  );
  const firstField = activeStep?.querySelector("input, .dd-trigger, select");
  if (firstField) firstField.focus();
}

export function getCurrentOnboardingStep() {
  return currentOnboardingStep;
}

/* ---------------------------------------------------------------------- */
/*                        Settings drawer field population                */
/* ---------------------------------------------------------------------- */

export function fillSettingsForm(profile) {
  dom.settingsForm.elements.name.value = profile.name || "";
  dom.settingsForm.elements.currency.value = profile.currency || "PKR";
  dom.settingsForm.elements.gender.value =
    profile.gender || "Prefer not to say";
  dom.settingsForm.elements.age.value = profile.age ?? "";
  dom.settingsForm.elements.monthlyBudget.value = profile.monthlyBudget ?? "";
}
