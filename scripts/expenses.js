import { generateId } from "./utils.js";

export function createExpense({
  name,
  amount,
  category,
  date,
  isSample = false,
}) {
  return {
    id: generateId(),
    name: name.trim(),
    amount: Math.round(parseFloat(amount) * 100) / 100,
    category,
    date,
    createdAt: new Date().toISOString(),
    isSample,
  };
}

export function deleteExpense(expenses, id) {
  return expenses.filter((expense) => expense.id !== id);
}

export function calculateTotal(expenses) {
  return expenses.reduce((sum, expense) => {
    const amount = Number.isFinite(expense.amount) ? expense.amount : 0;
    return sum + amount;
  }, 0);
}

export function calculateAverage(expenses) {
  if (expenses.length === 0) return 0;
  return calculateTotal(expenses) / expenses.length;
}

export function searchExpenses(expenses, query) {
  const normalizedQuery = (query || "").trim().toLowerCase();
  if (!normalizedQuery) return expenses;

  return expenses.filter((expense) => {
    const haystack = `${expense.name} ${expense.category}`.toLowerCase();
    return haystack.includes(normalizedQuery);
  });
}

export function filterExpenses(expenses, category) {
  if (!category || category === "all") return expenses;
  return expenses.filter((expense) => expense.category === category);
}

const SORTERS = {
  newest: (a, b) =>
    new Date(b.date) - new Date(a.date) ||
    b.createdAt.localeCompare(a.createdAt),
  oldest: (a, b) =>
    new Date(a.date) - new Date(b.date) ||
    a.createdAt.localeCompare(b.createdAt),
  highest: (a, b) => b.amount - a.amount,
  lowest: (a, b) => a.amount - b.amount,
};

export function sortExpenses(expenses, sortKey = "newest") {
  const sorter = SORTERS[sortKey] || SORTERS.newest;
  return [...expenses].sort(sorter);
}

export function getVisibleExpenses(
  expenses,
  { search = "", category = "all", sort = "newest" } = {},
) {
  const searched = searchExpenses(expenses, search);
  const filtered = filterExpenses(searched, category);
  return sortExpenses(filtered, sort);
}

export function topCategory(expenses) {
  if (expenses.length === 0) return null;

  const totalsByCategory = new Map();
  for (const expense of expenses) {
    const current = totalsByCategory.get(expense.category) || 0;
    totalsByCategory.set(expense.category, current + expense.amount);
  }

  let winner = null;
  let winnerTotal = -Infinity;
  for (const [category, total] of totalsByCategory) {
    if (total > winnerTotal) {
      winner = category;
      winnerTotal = total;
    }
  }
  return winner;
}

export function largestExpense(expenses) {
  if (expenses.length === 0) return null;
  return expenses.reduce((largest, expense) =>
    expense.amount > largest.amount ? expense : largest,
  );
}

export function getSampleExpenses(expenses) {
  return expenses.filter((expense) => expense.isSample === true);
}

export function getRealExpenses(expenses) {
  return expenses.filter((expense) => expense.isSample !== true);
}

export function removeSampleExpenses(expenses) {
  return getRealExpenses(expenses);
}
