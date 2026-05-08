import { useMemo } from "react";
import { formatMetricCardValue } from "../utils/formatters";
import styles from "../styles/CountryPanel.module.css";

// source: "co2" reads from the CO2 dataset row, "energy" reads from the energy dataset row
const statDefs = [
  { key: "co2_per_capita",          label: "CO2 per capita",   unit: "tons",  source: "co2"    },
  { key: "renewables_share_energy", label: "Renewables share", unit: "%",     source: "energy" },
  { key: "gdp_per_capita",          label: "GDP per capita",   unit: "int $", source: "co2"    },
];

function formatPercent(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "—";
  return `${Number(value).toFixed(1)}%`;
}

function formatTwh(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "—";
  const n = Number(value);
  return n >= 100 ? `${Math.round(n).toLocaleString("en-US")} TWh` : `${n.toFixed(2)} TWh`;
}

const ENERGY_SUMMARY_ROWS = [
  { label: "Fossil share of energy",     key: "fossil_share_energy",        format: formatPercent },
  { label: "Low-carbon share of energy", key: "low_carbon_share_energy",    format: formatPercent },
  { label: "Total energy use",           key: "primary_energy_consumption", format: formatTwh    },
  { label: "Electricity generation",     key: "electricity_generation",     format: formatTwh    },
];

export default function CountryPanel({
  selectedCountry,
  selectedCountryData,
  selectedEnergyData,
  year,
  onClear,
}) {
  const yearRow   = useMemo(() => selectedCountryData?.get(year) ?? null, [selectedCountryData, year]);
  const energyRow = useMemo(() => selectedEnergyData?.get(year)  ?? null, [selectedEnergyData,  year]);

  if (!selectedCountry || !selectedCountryData) {
    return (
      <div className={styles.panel}>
        <p className={styles.placeholder}>Click a country on the map to see its data.</p>
      </div>
    );
  }

  const pop = yearRow?.population;
  const popLabel =
    pop != null && !Number.isNaN(Number(pop))
      ? `${Math.round(Number(pop)).toLocaleString("en-US")} people`
      : "—";

  return (
    <div className={styles.panel}>
      <button className={styles.closeButton} onClick={onClear} type="button">x</button>

      <h2 className={styles.countryTitle}>{selectedCountry}</h2>
      <p style={{ fontSize: 12, color: "#555", marginBottom: 10 }}>
        Year: <strong>{year}</strong> &nbsp;|&nbsp; Population: {popLabel}
      </p>

      <p className={styles.sectionLabel}>Key Indicators</p>
      <div className={styles.statsRow}>
        {statDefs.map((metric) => {
          const row = metric.source === "energy" ? energyRow : yearRow;
          return (
            <div key={metric.key} className={styles.statCard}>
              <p className={styles.statLabel}>{metric.label}</p>
              <p className={styles.statValue}>
                {formatMetricCardValue(metric.key, row?.[metric.key])}
              </p>
              <p className={styles.statUnit}>{metric.unit}</p>
            </div>
          );
        })}
      </div>

      <p className={styles.sectionLabel}>Energy Snapshot</p>
      {!selectedEnergyData || !energyRow ? (
        <p style={{ fontSize: 12, color: "#888" }}>No energy data for this year.</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
          <tbody>
            {ENERGY_SUMMARY_ROWS.map((row) => (
              <tr key={row.key} style={{ borderBottom: "1px solid #eee" }}>
                <td style={{ padding: "4px 0", color: "#555" }}>{row.label}</td>
                <td style={{ padding: "4px 0", textAlign: "right", fontWeight: "bold" }}>
                  {row.format(energyRow[row.key])}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
