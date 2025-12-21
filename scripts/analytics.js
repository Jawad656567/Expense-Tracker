import { formatMoney } from "./currency.js";

const CHART_VAR_NAMES = [
  "--chart-1",
  "--chart-2",
  "--chart-3",
  "--chart-4",
  "--chart-5",
  "--chart-6",
  "--chart-7",
  "--chart-8",
];

function readCssVar(name) {
  return getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
}

function chartPalette() {
  return CHART_VAR_NAMES.map(readCssVar);
}

function themeColors() {
  return {
    text: readCssVar("--color-text-secondary"),
    grid: readCssVar("--chart-grid"),
    font: readCssVar("--font-body"),
  };
}

/** Aggregates total spend per category, sorted highest first. */
export function calculateCategoryTotals(expenses) {
  const totals = new Map();
  for (const expense of expenses) {
    totals.set(
      expense.category,
      (totals.get(expense.category) || 0) + expense.amount,
    );
  }
  return [...totals.entries()]
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);
}

/** Aggregates total spend per calendar date, sorted chronologically. */
export function calculateDateTotals(expenses) {
  const totals = new Map();
  for (const expense of expenses) {
    totals.set(expense.date, (totals.get(expense.date) || 0) + expense.amount);
  }
  return [...totals.entries()]
    .map(([date, total]) => ({ date, total }))
    .sort((a, b) => new Date(a.date) - new Date(b.date));
}

/** Creates the (initially empty) category doughnut and time line charts. */
export function initCharts(categoryCanvas, timeCanvas) {
  if (typeof window.Chart === "undefined") {
    return { categoryChart: null, timeChart: null };
  }

  const colors = themeColors();

  const categoryChart = new window.Chart(categoryCanvas, {
    type: "doughnut",
    data: {
      labels: [],
      datasets: [{ data: [], backgroundColor: [], borderWidth: 0 }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "62%",
      plugins: {
        legend: {
          position: "bottom",
          labels: {
            color: colors.text,
            font: { family: colors.font, size: 11 },
            boxWidth: 10,
            padding: 12,
          },
        },
        tooltip: {
          callbacks: {
            label: (context) =>
              ` ${context.label}: ${formatMoney(context.parsed)}`,
          },
        },
      },
    },
  });

  const timeChart = new window.Chart(timeCanvas, {
    type: "line",
    data: {
      labels: [],
      datasets: [
        {
          label: "Spending",
          data: [],
          borderColor: readCssVar("--color-primary"),
          backgroundColor: readCssVar("--color-primary-soft"),
          fill: true,
          tension: 0.35,
          pointRadius: 3,
          pointBackgroundColor: readCssVar("--color-primary"),
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (context) => ` ${formatMoney(context.parsed.y)}`,
          },
        },
      },
      scales: {
        x: {
          ticks: {
            color: colors.text,
            font: { family: colors.font, size: 10 },
          },
          grid: { display: false },
        },
        y: {
          ticks: {
            color: colors.text,
            font: { family: colors.font, size: 10 },
            callback: (value) => formatMoney(value),
          },
          grid: { color: colors.grid },
        },
      },
    },
  });

  return { categoryChart, timeChart };
}

/** Pushes fresh data into existing chart instances and re-renders them. */
export function updateCharts({ categoryChart, timeChart }, expenses) {
  if (!categoryChart || !timeChart) return;

  const palette = chartPalette();
  const categoryTotals = calculateCategoryTotals(expenses);
  categoryChart.data.labels = categoryTotals.map((entry) => entry.category);
  categoryChart.data.datasets[0].data = categoryTotals.map(
    (entry) => Math.round(entry.total * 100) / 100,
  );
  categoryChart.data.datasets[0].backgroundColor = categoryTotals.map(
    (_, index) => palette[index % palette.length],
  );
  categoryChart.options.plugins.legend.labels.color = readCssVar(
    "--color-text-secondary",
  );
  categoryChart.update();

  const dateTotals = calculateDateTotals(expenses);
  timeChart.data.labels = dateTotals.map((entry) =>
    new Date(entry.date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    }),
  );
  timeChart.data.datasets[0].data = dateTotals.map(
    (entry) => Math.round(entry.total * 100) / 100,
  );
  timeChart.data.datasets[0].borderColor = readCssVar("--color-primary");
  timeChart.data.datasets[0].backgroundColor = readCssVar(
    "--color-primary-soft",
  );
  timeChart.data.datasets[0].pointBackgroundColor =
    readCssVar("--color-primary");
  timeChart.options.scales.x.ticks.color = readCssVar("--color-text-secondary");
  timeChart.options.scales.y.ticks.color = readCssVar("--color-text-secondary");
  timeChart.options.scales.y.grid.color = readCssVar("--chart-grid");
  timeChart.update();
}
