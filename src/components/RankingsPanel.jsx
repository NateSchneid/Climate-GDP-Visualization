import { useMemo } from "react";
import { formatMetricValue } from "../utils/formatters";
import { metricConfig } from "../utils/colorScales";
import styles from "../styles/RankingsPanel.module.css";

export default function RankingsPanel({
  countries,
  countryYearMap,
  energyCountryYearMap,
  activeMetric,
  year,
  selectedCountry,
  onCountrySelect
}) {
  const ranking = useMemo(() => {
    const cfg = metricConfig[activeMetric];
    const map = cfg?.source === "energy" ? energyCountryYearMap : countryYearMap;
    if (!map) return [];

    const entries = countries
      .map((country) => {
        const value = map.get(country)?.get(year)?.[activeMetric];
        return { country, value };
      })
      .filter((d) => d.value !== null && d.value !== undefined && !Number.isNaN(d.value))
      .sort((a, b) => b.value - a.value);

    return entries.map((entry, idx) => ({ ...entry, rank: idx + 1 }));
  }, [countries, countryYearMap, energyCountryYearMap, activeMetric, year]);

  const maxValue = ranking[0]?.value ?? 1;

  return (
    <div className={styles.panel}>
      <div className={styles.headerRow}>
        <h3 className={styles.title}>Rankings</h3>
        <span className={styles.subtitle}>
          {metricConfig[activeMetric].displayLabel} ({year})
        </span>
      </div>

      <div className={styles.rows}>
        {ranking.map((entry) => (
          <button
            key={entry.country}
            type="button"
            onClick={() => onCountrySelect(entry.country)}
            className={`${styles.row} ${selectedCountry === entry.country ? styles.rowSelected : ""}`}
          >
            <span className={styles.rank}>#{entry.rank}</span>
            <span className={styles.country}>{entry.country}</span>
            <span className={styles.value}>{formatMetricValue(activeMetric, entry.value)}</span>
            <div className={styles.barTrack}>
              <div className={styles.barFill} style={{ width: `${(entry.value / maxValue) * 100}%` }} />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
