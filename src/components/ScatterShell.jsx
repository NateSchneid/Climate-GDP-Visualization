import { useEffect, useRef, useState } from "react";
import NavBar from "./NavBar";
import { renderScatter } from "../utils/scatterUtils";
import styles from "../styles/ScatterPage.module.css";

export default function ScatterShell({ title, subtitle, points, xLog, yLog, xLabel, yLabel, tooltipHTML, minYear, maxYear, year, onYearChange, loading, error }) {
  const svgRef     = useRef(null);
  const tooltipRef = useRef(null);
  const [highlighted, setHighlighted] = useState(null);

  useEffect(() => {
    const container = svgRef.current?.parentElement;
    if (!container || !tooltipRef.current) return;

    let rafId;
    const draw = () => {
      const svgEl = svgRef.current;
      if (!svgEl?.parentElement || !tooltipRef.current || !points?.length) return;
      renderScatter({ svgEl, tooltipEl: tooltipRef.current, points, xLog, yLog, xLabel, yLabel, tooltipHTML, highlighted, setHighlighted });
    };

    draw();
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(draw);
    });
    ro.observe(container);
    return () => { cancelAnimationFrame(rafId); ro.disconnect(); };
  }, [points, highlighted, xLog, yLog, xLabel, yLabel, tooltipHTML]);

  if (loading) return <><NavBar /><div className={styles.state}>Loading...</div></>;
  if (error)   return <><NavBar /><div className={styles.state}>Error loading data.</div></>;

  return (
    <div className={styles.page}>
      <NavBar />
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <h2 className={styles.title}>{title}</h2>
          <p className={styles.subtitle}>{subtitle} — {year}</p>
        </div>
        <div className={styles.yearControl}>
          <label htmlFor="scatter-year">Year: <strong>{year}</strong></label>
          <input
            id="scatter-year" type="range"
            min={minYear} max={maxYear} step={1}
            value={year} onChange={(e) => onYearChange(+e.target.value)}
            className={styles.slider}
          />
        </div>
      </div>
      <div className={styles.chartArea}>
        <svg ref={svgRef} />
        <div ref={tooltipRef} className={styles.tooltip} />
      </div>
    </div>
  );
}
