import { CATEGORIES } from "./utils.js";

const VALID_CATEGORY_NAMES = new Set(
  CATEGORIES.map((category) => category.name),
);
const MAX_AMOUNT = 1_000_000;

/**
 * Validates a raw expense form payload.
 * @param {{name: string, amount: string|number, category: string, date: string}} input
 * @returns {{valid: boolean, errors: {name?: string, amount?: string, category?: string, date?: string}}}
 */
export function validateExpense(input) {
  const errors = {};
  const { name, amount, category, date } = input;

  const trimmedName = typeof name === "string" ? name.trim() : "";
  if (!trimmedName) {
    errors.name = "Enter a name for this expense.";
  } else if (trimmedName.length > 80) {
    errors.name = "Keep the name under 80 characters.";
  }

  const numericAmount =
    typeof amount === "number" ? amount : parseFloat(amount);
  if (
    amount === "" ||
    amount === null ||
    amount === undefined ||
    Number.isNaN(numericAmount)
  ) {
    errors.amount = "Enter a valid amount.";
  } else if (numericAmount <= 0) {
    errors.amount = "Amount must be greater than zero.";
  } else if (numericAmount > MAX_AMOUNT) {
    errors.amount = "That amount looks too large.";
  }

  if (!category || !VALID_CATEGORY_NAMES.has(category)) {
    errors.category = "Choose a category.";
  }

  if (!date) {
    errors.date = "Choose a date.";
  } else {
    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) {
      errors.date = "That date isn't valid.";
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
