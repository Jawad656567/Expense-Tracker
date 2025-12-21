import { getProfile } from "./storage.js";

export const CURRENCIES = [
  { code: "PKR", name: "Pakistani Rupee", symbol: "Rs" },
  { code: "USD", name: "US Dollar", symbol: "$" },
  { code: "EUR", name: "Euro", symbol: "€" },
  { code: "GBP", name: "British Pound", symbol: "£" },
  { code: "AED", name: "UAE Dirham", symbol: "AED" },
  { code: "SAR", name: "Saudi Riyal", symbol: "SAR" },
  { code: "QAR", name: "Qatari Riyal", symbol: "QAR" },
  { code: "KWD", name: "Kuwaiti Dinar", symbol: "KWD" },
  { code: "BHD", name: "Bahraini Dinar", symbol: "BHD" },
  { code: "OMR", name: "Omani Rial", symbol: "OMR" },
  { code: "INR", name: "Indian Rupee", symbol: "₹" },
  { code: "CNY", name: "Chinese Yuan", symbol: "¥" },
  { code: "JPY", name: "Japanese Yen", symbol: "¥" },
  { code: "KRW", name: "South Korean Won", symbol: "₩" },
  { code: "CAD", name: "Canadian Dollar", symbol: "$" },
  { code: "AUD", name: "Australian Dollar", symbol: "$" },
  { code: "CHF", name: "Swiss Franc", symbol: "CHF" },
  { code: "SGD", name: "Singapore Dollar", symbol: "$" },
  { code: "HKD", name: "Hong Kong Dollar", symbol: "$" },
  { code: "NZD", name: "New Zealand Dollar", symbol: "$" },
  { code: "MYR", name: "Malaysian Ringgit", symbol: "RM" },
  { code: "THB", name: "Thai Baht", symbol: "฿" },
  { code: "TRY", name: "Turkish Lira", symbol: "₺" },
  { code: "ZAR", name: "South African Rand", symbol: "R" },
  { code: "BRL", name: "Brazilian Real", symbol: "R$" },
];

export const DEFAULT_CURRENCY_CODE = "PKR";

const CURRENCY_MAP = new Map(
  CURRENCIES.map((currency) => [currency.code, currency]),
);

const NON_INTL_FRIENDLY = new Set(["PKR"]);

export function getCurrency(code) {
  return CURRENCY_MAP.get(code) || CURRENCY_MAP.get(DEFAULT_CURRENCY_CODE);
}

export function getActiveCurrencyCode() {
  const profile = getProfile();
  return profile?.currency && CURRENCY_MAP.has(profile.currency)
    ? profile.currency
    : DEFAULT_CURRENCY_CODE;
}

export function formatMoney(amount, currencyCode) {
  const code = currencyCode || getActiveCurrencyCode();
  const currency = getCurrency(code);
  const value = Number.isFinite(amount) ? amount : 0;

  if (NON_INTL_FRIENDLY.has(code)) {
    const grouped = new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
    return `${currency.symbol} ${grouped}`;
  }

  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
      currencyDisplay: "symbol",
    }).format(value);
  } catch (error) {
    const grouped = new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
    return `${currency.symbol} ${grouped}`;
  }
}

export function currencyLabel(code) {
  const currency = getCurrency(code);
  return `${currency.code} - ${currency.name}`;
}
