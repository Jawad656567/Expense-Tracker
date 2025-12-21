import { formatMoney } from "./currency.js";
import {
  calculateTotal,
  calculateAverage,
  topCategory,
  largestExpense,
} from "./expenses.js";

/** "Good morning, Ahmed" / falls back to "Welcome back" with no name. */
export function buildGreeting(name, now = new Date()) {
  const hour = now.getHours();
  const timeOfDay = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
  const trimmedName = typeof name === "string" ? name.trim() : "";
  return trimmedName ? `Good ${timeOfDay}, ${trimmedName}` : "Welcome back";
}

/** "August 2026" - dynamically derived from the current date, never hardcoded. */
export function getCurrentPeriodLabel(now = new Date()) {
  return now.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

/** True when `dateString` (YYYY-MM-DD) falls in the same month/year as `now`. */
function isInCurrentPeriod(dateString, now = new Date()) {
  const date = new Date(dateString);
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth()
  );
}

/** Expenses belonging to the current calendar month (used for budget + period stats). */
export function getCurrentPeriodExpenses(expenses, now = new Date()) {
  return expenses.filter((expense) => isInCurrentPeriod(expense.date, now));
}

const BUDGET_STATUS = {
  NONE: "none",
  HEALTHY: "healthy",
  APPROACHING: "approaching",
  OVER: "over",
};

export { BUDGET_STATUS };

export function calculateBudgetStatus(spent, monthlyBudget) {
  if (!Number.isFinite(monthlyBudget) || monthlyBudget <= 0) {
    return {
      status: BUDGET_STATUS.NONE,
      spent,
      budget: 0,
      remaining: 0,
      usagePercent: 0,
    };
  }

  const usagePercent = (spent / monthlyBudget) * 100;
  const remaining = monthlyBudget - spent;

  let status = BUDGET_STATUS.HEALTHY;
  if (spent > monthlyBudget) {
    status = BUDGET_STATUS.OVER;
  } else if (usagePercent >= 75) {
    status = BUDGET_STATUS.APPROACHING;
  }

  return {
    status,
    spent,
    budget: monthlyBudget,
    remaining,
    usagePercent: Math.min(usagePercent, 999),
  };
}

export function budgetStatusMessage(status) {
  switch (status) {
    case BUDGET_STATUS.OVER:
      return "You've exceeded your monthly budget.";
    case BUDGET_STATUS.APPROACHING:
      return "You're approaching your monthly budget.";
    case BUDGET_STATUS.HEALTHY:
      return "You're comfortably within your monthly budget.";
    default:
      return "Set a monthly budget to track your spending against it.";
  }
}

export function buildDashboardInsights(
  expenses,
  { monthlyBudget, currencyCode } = {},
) {
  if (expenses.length === 0) return [];

  const insights = [];

  const top = topCategory(expenses);
  if (top) {
    insights.push({
      icon: "fa-tags",
      text: `${top} is currently your largest spending category.`,
    });
  }

  const average = calculateAverage(expenses);
  insights.push({
    icon: "fa-scale-balanced",
    text: `Your average expense is ${formatMoney(average, currencyCode)}.`,
  });

  const biggest = largestExpense(expenses);
  if (biggest) {
    insights.push({
      icon: "fa-arrow-trend-up",
      text: `Your largest single expense is "${biggest.name}" at ${formatMoney(biggest.amount, currencyCode)}.`,
    });
  }

  if (Number.isFinite(monthlyBudget) && monthlyBudget > 0) {
    const spent = calculateTotal(expenses);
    const { usagePercent } = calculateBudgetStatus(spent, monthlyBudget);
    insights.push({
      icon: "fa-chart-pie",
      text: `You've used ${usagePercent.toFixed(1)}% of your monthly budget.`,
    });
  }

  return insights;
}
