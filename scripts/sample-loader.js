/**
 * sample-loader.js
 * The project's one real network call: fetching a bundled sample-data
 * JSON file. Demonstrates the Fetch API with async/await, explicit
 * response-status checking, and structured error handling - nothing here
 * assumes the request succeeded.
 */

import { validateExpense } from "./validation.js";
import { createExpense } from "./expenses.js";

const SAMPLE_DATA_URL = "assets/data/expense-tracker-sample-expenses.json";

/**
 * Fetches and normalizes the bundled sample expenses.
 * @returns {Promise<{success: true, expenses: object[]} | {success: false, error: string}>}
 */
export async function loadSampleExpenses() {
  let response;
  try {
    response = await fetch(SAMPLE_DATA_URL);
  } catch (networkError) {
    return {
      success: false,
      error:
        "Couldn't reach the sample data file. Check your connection and try again.",
    };
  }

  if (!response.ok) {
    return {
      success: false,
      error: `Sample data request failed (HTTP ${response.status}).`,
    };
  }

  let payload;
  try {
    payload = await response.json();
  } catch (parseError) {
    return { success: false, error: "Sample data file is not valid JSON." };
  }

  const rawExpenses = Array.isArray(payload?.expenses)
    ? payload.expenses
    : null;
  if (!rawExpenses) {
    return {
      success: false,
      error: 'Sample data is missing an "expenses" array.',
    };
  }

  if (rawExpenses.length === 0) {
    return { success: false, error: "The sample data file is empty." };
  }

  const validExpenses = [];
  for (const candidate of rawExpenses) {
    const { valid } = validateExpense({
      name: candidate?.name,
      amount: candidate?.amount,
      category: candidate?.category,
      date: candidate?.date,
    });
    if (valid) {
      validExpenses.push(
        createExpense({
          name: candidate.name,
          amount: candidate.amount,
          category: candidate.category,
          date: candidate.date,
          isSample: true,
        }),
      );
    }
  }

  if (validExpenses.length === 0) {
    return { success: false, error: "None of the sample entries were valid." };
  }

  return { success: true, expenses: validExpenses };
}
