import { metricConfig, metricOrder } from "../utils/colorScales";
import styles from "../styles/ControlPanel.module.css";

export default function ControlPanel({
  activeMetric,
  onMetricChange,
  year,
  onYearChange,
  minYear,
  maxYear
}) {
  const metric = metricConfig[activeMetric];
  const [domainStart, domainEnd] = metric.domain;
  const gradientStyle = {
    background: `linear-gradient(90deg, ${metric.scale(domainStart)}, ${metric.scale(
      (domainStart + domainEnd) / 2
    )}, ${metric.scale(domainEnd)})`
  };

  return (
    <div className={styles.panel}>
      <h1 className={styles.title}>Global Energy & CO2 Map</h1>

      <div className={styles.section}>
        <p className={styles.sectionLabel}>Metric</p>
        <div className={styles.metricButtons}>
          {metricOrder.map((metricKey) => (
            <button
              key={metricKey}
              className={`${styles.metricButton} ${metricKey === activeMetric ? styles.metricButtonActive : ""}`}
              onClick={() => onMetricChange(metricKey)}
              type="button"
            >
              {metricConfig[metricKey].displayLabel}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.section}>
        <p className={styles.sectionLabel}>Year</p>
        <p className={styles.yearValue}>{year}</p>
        <input
          type="range"
          min={minYear}
          max={maxYear}
          step="1"
          value={year}
          className={styles.slider}
          onChange={(event) => onYearChange(Number(event.target.value))}
        />
      </div>

      <div className={styles.section}>
        <p className={styles.sectionLabel}>Legend</p>
        <div className={styles.legendGradient} style={gradientStyle} />
        <div className={styles.legendLabels}>
          <span>{domainStart}</span>
          <span>{domainEnd}</span>
        </div>
        <p className={styles.legendUnit}>Unit: {metric.unit}</p>
      </div>

      <div className={styles.section}>
        <p className={styles.sectionLabel}>About</p>
        <p className={styles.metricDescription}>{metric.description}</p>
      </div>
    </div>
  );
}
