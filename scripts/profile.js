export const GENDER_OPTIONS = [
  "Male",
  "Female",
  "Non-binary",
  "Prefer not to say",
];

const VALID_GENDERS = new Set(GENDER_OPTIONS);

export function validateProfile({
  name,
  gender,
  age,
  currency,
  monthlyBudget,
}) {
  const errors = {};

  const trimmedName = typeof name === "string" ? name.trim() : "";
  if (!trimmedName) {
    errors.name = "Enter your name.";
  } else if (trimmedName.length > 60) {
    errors.name = "Keep your name under 60 characters.";
  }

  if (gender && !VALID_GENDERS.has(gender)) {
    errors.gender = "Choose a valid option.";
  }

  if (age !== null && age !== undefined && age !== "") {
    const numericAge = typeof age === "number" ? age : parseInt(age, 10);
    if (!Number.isFinite(numericAge) || numericAge < 13 || numericAge > 120) {
      errors.age = "Enter an age between 13 and 120, or leave this blank.";
    }
  }

  if (!currency) {
    errors.currency = "Choose a currency.";
  }

  if (
    monthlyBudget !== null &&
    monthlyBudget !== undefined &&
    monthlyBudget !== ""
  ) {
    const numericBudget =
      typeof monthlyBudget === "number"
        ? monthlyBudget
        : parseFloat(monthlyBudget);
    if (!Number.isFinite(numericBudget) || numericBudget < 0) {
      errors.monthlyBudget =
        "Enter a budget of 0 or more, or leave this blank.";
    }
  }

  return { valid: Object.keys(errors).length === 0, errors };
}
