export const STORAGE_KEYS = {
  expenses: "expense_tracker_expenses",
  theme: "expense_tracker_theme",
  profile: "expense_tracker_user_profile",
  sampleSession: "expense_tracker_sample_session",
};

function isStorageAvailable() {
  try {
    const testKey = "-expense_tracker_storage_test-";
    window.localStorage.setItem(testKey, "1");
    window.localStorage.removeItem(testKey);
    return true;
  } catch (error) {
    return false;
  }
}

export const storageAvailable = isStorageAvailable();

// Migrate saved data on the same origin without overwriting newer entries.
if (storageAvailable) {
  const store = window.localStorage;
  for (const [field, key] of Object.entries(STORAGE_KEYS)) {
    if (store.getItem(key) !== null) continue;
    const suffix = key.slice("expense_tracker_".length);
    const previousKey = ["spendmint_", "cashew_"]
      .map((prefix) => prefix + suffix)
      .find((candidate) => store.getItem(candidate) !== null);
    if (!previousKey) continue;
    const saved = store.getItem(previousKey);
    try {
      store.setItem(key, saved);
      store.removeItem(previousKey);
    } catch {
      // If there is no space for a copy, keep using the original record.
      if (store.getItem(key) === null) STORAGE_KEYS[field] = previousKey;
    }
  }
}

function readJSON(key, fallback) {
  if (!storageAvailable) return fallback;
  const raw = window.localStorage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch (error) {
    console.warn(
      `Expense Tracker: stored value for "${key}" was corrupted; ignoring it.`,
      error,
    );
    return fallback;
  }
}

function writeJSON(key, value) {
  if (!storageAvailable) return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`Expense Tracker: failed to save "${key}".`, error);
    return false;
  }
}

/* ---------------------------------------------------------------------- */
/*                                Expenses                                */
/* ---------------------------------------------------------------------- */

function isValidExpenseShape(expense) {
  return (
    expense &&
    typeof expense === "object" &&
    typeof expense.id === "string" &&
    typeof expense.name === "string" &&
    typeof expense.amount === "number" &&
    Number.isFinite(expense.amount) &&
    typeof expense.category === "string" &&
    typeof expense.date === "string" &&
    (expense.isSample === undefined || typeof expense.isSample === "boolean")
  );
}

export function getExpenses() {
  const parsed = readJSON(STORAGE_KEYS.expenses, []);
  if (!Array.isArray(parsed)) return [];
  return parsed
    .filter(isValidExpenseShape)
    .map((expense) => ({ isSample: false, ...expense }));
}

export function saveExpenses(expenses) {
  return writeJSON(STORAGE_KEYS.expenses, expenses);
}

export function clearExpenses() {
  if (!storageAvailable) return false;
  window.localStorage.removeItem(STORAGE_KEYS.expenses);
  return true;
}

/* ---------------------------------------------------------------------- */
/*                                Theme                                   */
/* ---------------------------------------------------------------------- */

export function getTheme() {
  if (!storageAvailable) return null;
  const value = window.localStorage.getItem(STORAGE_KEYS.theme);
  return value === "light" || value === "dark" ? value : null;
}

export function saveTheme(theme) {
  if (!storageAvailable) return false;
  if (theme !== "light" && theme !== "dark") return false;
  window.localStorage.setItem(STORAGE_KEYS.theme, theme);
  return true;
}

/* ---------------------------------------------------------------------- */
/*                                User profile                            */
/* ---------------------------------------------------------------------- */

function isValidProfileShape(profile) {
  return (
    profile &&
    typeof profile === "object" &&
    typeof profile.name === "string" &&
    profile.name.trim().length > 0 &&
    typeof profile.currency === "string" &&
    typeof profile.onboardingComplete === "boolean"
  );
}

export function getProfile() {
  const parsed = readJSON(STORAGE_KEYS.profile, null);
  return isValidProfileShape(parsed) ? parsed : null;
}

const DEFAULT_PROFILE_SHAPE = {
  name: "",
  gender: "Prefer not to say",
  age: null,
  currency: "PKR",
  monthlyBudget: null,
  onboardingComplete: false,
};

export function saveProfile(updates) {
  const current = getProfile() || DEFAULT_PROFILE_SHAPE;
  const next = { ...current, ...updates };
  writeJSON(STORAGE_KEYS.profile, next);
  return next;
}

export function hasCompletedOnboarding() {
  const profile = getProfile();
  return Boolean(profile && profile.onboardingComplete);
}

/* ---------------------------------------------------------------------- */
/*                                Sample-data session                     */
/* ---------------------------------------------------------------------- */

function isValidSessionShape(session) {
  return (
    session &&
    typeof session === "object" &&
    typeof session.active === "boolean" &&
    typeof session.startedAt === "number" &&
    typeof session.expiresAt === "number"
  );
}

export function getSampleSession() {
  const parsed = readJSON(STORAGE_KEYS.sampleSession, null);
  return isValidSessionShape(parsed) ? parsed : null;
}

export function saveSampleSession(session) {
  return writeJSON(STORAGE_KEYS.sampleSession, session);
}

export function clearSampleSession() {
  if (!storageAvailable) return false;
  window.localStorage.removeItem(STORAGE_KEYS.sampleSession);
  return true;
}
