const intFormatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const oneDecimalFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1
});

export const formatMetricValue = (metricKey, value) => {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "No data";
  }

  if (metricKey === "gdp_per_capita") {
    return intFormatter.format(value);
  }

  return oneDecimalFormatter.format(value);
};

export const formatMetricCardValue = (metricKey, value) => {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—";
  }

  return formatMetricValue(metricKey, value);
};
