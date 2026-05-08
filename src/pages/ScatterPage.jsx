import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import { Link } from "react-router-dom";
import * as d3 from "d3";
import useCoData from "../hooks/useCoData";
import styles from "../styles/ScatterPage.module.css";

// ── Region config ─────────────────────────────────────────────────────────────
const REGIONS = {
  "North America": ["United States", "Canada", "Mexico"],
  "Europe": ["Germany", "France", "United Kingdom", "Italy", "Spain", "Poland", "Netherlands", "Belgium", "Sweden", "Norway", "Denmark", "Finland", "Switzerland", "Austria", "Portugal", "Czechia", "Romania", "Hungary", "Greece"],
  "Asia": ["China", "Japan", "India", "South Korea", "Indonesia", "Taiwan", "Thailand", "Vietnam", "Malaysia", "Philippines", "Pakistan", "Bangladesh"],
  "Middle East": ["Saudi Arabia", "United Arab Emirates", "Iran", "Iraq", "Kuwait", "Qatar", "Oman", "Bahrain"],
  "Africa": ["South Africa", "Nigeria", "Egypt", "Ethiopia", "Kenya", "Ghana", "Morocco", "Algeria", "Tanzania"],
  "South America": ["Brazil", "Argentina", "Colombia", "Chile", "Peru", "Venezuela", "Ecuador"],
  "Oceania": ["Australia", "New Zealand"],
};

function getRegion(country) {
  for (const [region, countries] of Object.entries(REGIONS)) {
    if (countries.includes(country)) return region;
  }
  return "Other";
}

const REGION_COLORS = {
  "North America": "#E74C3C",
  "Europe": "#F39C12",
  "Asia": "#F1C40F",
  "Middle East": "#2ECC71",
  "Africa": "#9B59B6",
  "South America": "#3498DB",
  "Oceania": "#1ABC9C",
  "Other": "#7A8097",
};

// ── Tab definitions ───────────────────────────────────────────────────────────
const TABS = [
  {
    id: "co2",
    label: "GDP vs CO₂ per Capita",
    subtitle: "Do richer countries emit more? Bubble = population · log-log scale",
    xLabel: "GDP per Capita (int'l $, log scale)",
    yLabel: "CO₂ per Capita (t CO₂, log scale)",
    xLog: true,
    yLog: true,
    tooltipLines: (d) => [
      `GDP/cap: $${d3.format(",.0f")(d.x)}`,
      `CO₂/cap: ${d3.format(".2f")(d.y)} t`,
      `Pop: ${d3.format(".2s")(d.pop)}`,
    ],
  },
  {
    id: "lowcarbon",
    label: "GDP vs Low-Carbon Energy",
    subtitle: "Are wealthier countries decarbonizing? Bubble = population · x-axis log scale",
    xLabel: "GDP per Capita (int'l $, log scale)",
    yLabel: "Low-Carbon Share of Energy (%)",
    xLog: true,
    yLog: false,
    tooltipLines: (d) => [
      `GDP/cap: $${d3.format(",.0f")(d.x)}`,
      `Low-carbon share: ${d3.format(".1f")(d.y)}%`,
      `Low-carbon/cap: ${d3.format(".1f")(d.lowCarbonPerCap)} kWh`,
      `Pop: ${d3.format(".2s")(d.pop)}`,
    ],
  },
];

// ── Shared scatter renderer ───────────────────────────────────────────────────
function renderScatter({ svgEl, tooltipEl, points, tab, highlighted, setHighlighted }) {
  const container = svgEl.parentElement;
  const W = container.clientWidth  || 900;
  const H = container.clientHeight || 600;
  const m = { top: 40, right: 190, bottom: 60, left: 72 };

  const svg = d3.select(svgEl);
  svg.selectAll("*").remove();
  svg.attr("viewBox", `0 0 ${W} ${H}`).attr("width", W).attr("height", H);

  const xScale = tab.xLog
    ? d3.scaleLog().domain(d3.extent(points, (d) => d.x)).nice().range([m.left, W - m.right])
    : d3.scaleLinear().domain(d3.extent(points, (d) => d.x)).nice().range([m.left, W - m.right]);

  const yScale = tab.yLog
    ? d3.scaleLog().domain(d3.extent(points, (d) => d.y)).nice().range([H - m.bottom, m.top])
    : d3.scaleLinear().domain([0, d3.max(points, (d) => d.y) * 1.05]).nice().range([H - m.bottom, m.top]);

  const r = d3.scaleSqrt().domain([0, d3.max(points, (d) => d.pop)]).range([3, 36]);

  // gridlines
  svg.append("g").attr("transform", `translate(0,${H - m.bottom})`)
    .call((tab.xLog ? d3.axisBottom(xScale).ticks(8) : d3.axisBottom(xScale).ticks(8)).tickSize(-(H - m.top - m.bottom)).tickFormat(""))
    .call((g) => { g.selectAll("line")
      .attr("stroke", "rgba(255,255,255,0.05)");
      g.select(".domain").remove(); 
    });

  svg.append("g")
    .attr("transform", `translate(${m.left},0)`)
    .call(d3.axisLeft(yScale).ticks(6).tickSize(-(W - m.left - m.right)).tickFormat(""))
    .call((g) => { 
      g.selectAll("line")
      .attr("stroke", "rgba(255,255,255,0.05)");
      g.select(".domain").remove();
    });

  // axes
  svg.append("g").attr("transform", `translate(0,${H - m.bottom})`)
    .call(tab.xLog ? d3.axisBottom(xScale).ticks(8, "~s") : d3.axisBottom(xScale).ticks(8))
    .call((g) => { 
      g.selectAll("text")
      .attr("fill", "#7a8097")
      .attr("font-size", 11);
      g.selectAll("line,path")
    .attr("stroke", "rgba(255,255,255,0.2)");
  });

  svg.append("g").attr("transform", `translate(${m.left},0)`)
    .call(tab.yLog ? d3.axisLeft(yScale).ticks(6, ".1f") : d3.axisLeft(yScale).ticks(6))
    .call((g) => { 
      g.selectAll("text")
      .attr("fill", "#7a8097")
      .attr("font-size", 11); 
      g.selectAll("line,path")
      .attr("stroke", "rgba(255,255,255,0.2)"); 
    });

  // labels
  svg.append("text")
  .attr("x", (W - m.left - m.right) / 2 + m.left)
  .attr("y", H - 14)
    .attr("text-anchor", "middle")
    .attr("fill", "#9ba3c0").attr("font-size", 12)
    .text(tab.xLabel);

  svg.append("text")
    .attr("transform", "rotate(-90)")
    .attr("x", -(H - m.top - m.bottom) / 2 - m.top)
    .attr("y", 18)
    .attr("text-anchor", "middle").attr("fill", "#9ba3c0")
    .attr("font-size", 12)
    .text(tab.yLabel);

  // OLS trend line (log-x always; log-y only if yLog)
  const logX = (v) => Math.log(v);
  const logY = tab.yLog ? (v) => Math.log(v) : (v) => v;
  const validTrend = points.filter((d) => d.x > 0 && (tab.yLog ? d.y > 0 : true));
  if (validTrend.length > 2) {
    const meanX = d3.mean(validTrend, (d) => logX(d.x));
    const meanY = d3.mean(validTrend, (d) => logY(d.y));
    const slope = d3.sum(validTrend, (d) => (logX(d.x) - meanX) * (logY(d.y) - meanY)) /
                  d3.sum(validTrend, (d) => (logX(d.x) - meanX) ** 2);
    const intercept = meanY - slope * meanX;
    const [x0, x1] = xScale.domain();
    const y0 = tab.yLog ? Math.exp(intercept + slope * logX(x0)) : intercept + slope * logX(x0);
    const y1 = tab.yLog ? Math.exp(intercept + slope * logX(x1)) : intercept + slope * logX(x1);
    svg.append("line")
      .attr("x1", xScale(x0)).attr("y1", yScale(y0))
      .attr("x2", xScale(x1)).attr("y2", yScale(y1))
      .attr("stroke", "rgba(255,255,255,0.25)").attr("stroke-width", 1.5).attr("stroke-dasharray", "6,4");
  }

  // bubbles
  const tooltip = d3.select(tooltipEl);

  svg.selectAll("circle.bubble").data(points, (d) => d.country)
    .join("circle").attr("class", "bubble")
    .attr("cx", (d) => xScale(d.x))
    .attr("cy", (d) => yScale(d.y))
    .attr("r",  (d) => r(d.pop))
    .attr("fill", (d) => REGION_COLORS[d.region])
    .attr("opacity", (d) => highlighted ? (d.country === highlighted ? 0.95 : 0.15) : 0.72)
    .attr("stroke", (d) => d.country === highlighted ? "#fff" : "rgba(255,255,255,0.2)")
    .attr("stroke-width", (d) => d.country === highlighted ? 2 : 0.5)
    .style("cursor", "pointer")
    .on("mouseover", (event, d) => {
      setHighlighted(d.country);
      tooltip.style("opacity", 1).html(
        `<strong>${d.country}</strong><br/>${tab.tooltipLines(d).join("<br/>")}`
      );
    })
    .on("mousemove", (event) => {
      const [mx, my] = d3.pointer(event, svgEl.parentElement);
      tooltip.style("left", (mx + 14) + "px").style("top", (my - 10) + "px");
    })
    .on("mouseleave", () => {
      setHighlighted(null);
      tooltip.style("opacity", 0);
    });

  // country labels
  const labeled = points.filter((d) =>
    d.pop > 80e6 ||
    ["United States","China","Germany","Australia","India","Saudi Arabia","Brazil","Japan","France","Norway","Sweden"].includes(d.country)
  );
  svg.selectAll("text.clabel").data(labeled, (d) => d.country)
    .join("text").attr("class", "clabel")
    .attr("x", (d) => xScale(d.x) + r(d.pop) + 3)
    .attr("y", (d) => yScale(d.y) + 4)
    .attr("fill", "#9ba3c0").attr("font-size", 10).text((d) => d.country);

  // region legend
  const leg = svg.append("g").attr("transform", `translate(${W - m.right + 14}, ${m.top})`);
  leg.append("text").attr("y", -8).attr("fill", "#e8eaf0").attr("font-size", 11).attr("font-weight", "bold").text("Region");
  Object.entries(REGION_COLORS).filter(([r]) => r !== "Other").forEach(([region, color], i) => {
    const g = leg.append("g").attr("transform", `translate(0, ${i * 20})`);
    g.append("circle")
    .attr("r", 6)
    .attr("fill", color)
    .attr("opacity", 0.85);
    g.append("text")
    .attr("x", 12)
    .attr("y", 4)
    .attr("fill", "#9ba3c0")
    .attr("font-size", 10)
    .text(region);
  });

  // population size legend
  const sizeLeg = svg.append("g")
  .attr("transform", `translate(${W - m.right + 14}, ${m.top + 178})`);
  sizeLeg.append("text")
  .attr("y", -8)
  .attr("fill", "#e8eaf0")
  .attr("font-size", 11)
  .attr("font-weight", "bold")
  .text("Population");
  [1e8, 5e8, 1.4e9].forEach((pop, i) => {
    const g = sizeLeg.append("g")
    .attr("transform", `translate(0, ${i * 38 + 18})`);
    const rv = r(pop);
    g.append("circle")
    .attr("r", rv)
    .attr("cx", 20)
    .attr("fill", "none")
    .attr("stroke", "#7a8097")
    .attr("stroke-width", 1);
    g.append("text")
    .attr("x", 42)
    .attr("y", 4)
    .attr("fill", "#7a8097")
    .attr("font-size", 10)
    .text(d3.format(".2s")(pop));
  });
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function ScatterPage() {
  const { loading, error, rows, countryYearMap, energyCountryYearMap, countries, minYear, maxYear } = useCoData();
  const svgRef     = useRef(null);
  const tooltipRef = useRef(null);
  const [year, setYear]             = useState(2020);
  const [activeTab, setActiveTab]   = useState("co2");
  const [highlighted, setHighlighted] = useState(null);

  const tab = TABS.find((t) => t.id === activeTab);

  // ── Points for GDP vs CO₂ ──
  const co2Points = useMemo(() => {
    if (!rows.length) return [];
    return countries.flatMap((country) => {
      const d = countryYearMap.get(country)?.get(year);
      if (!d) return [];
      const { gdp_per_capita: gdp, co2_per_capita: co2, population: pop } = d;
      if (!gdp || !co2 || gdp <= 0 || co2 <= 0) return [];
      return [{ country, x: gdp, y: co2, pop: pop ?? 1e6, region: getRegion(country) }];
    });
  }, [rows, countries, countryYearMap, year]);

  // ── Points for GDP vs Low-Carbon Share ──
  const lowCarbonPoints = useMemo(() => {
    if (!rows.length) return [];
    return countries.flatMap((country) => {
      const co2Row    = countryYearMap.get(country)?.get(year);
      const energyRow = energyCountryYearMap?.get(country)?.get(year);
      if (!co2Row || !energyRow) return [];
      const gdp   = co2Row.gdp_per_capita;
      const share = energyRow.low_carbon_share_energy;
      const perCap = energyRow.low_carbon_energy_per_capita ?? 0;
      const pop   = co2Row.population;
      if (!gdp || share == null || gdp <= 0 || share <= 0) return [];
      return [{ country, x: gdp, y: share, lowCarbonPerCap: perCap, pop: pop ?? 1e6, region: getRegion(country) }];
    });
  }, [rows, countries, countryYearMap, energyCountryYearMap, year]);

  const points = activeTab === "co2" ? co2Points : lowCarbonPoints;

  useEffect(() => {
    if (!svgRef.current || !points.length) return;
    renderScatter({ svgEl: svgRef.current, tooltipEl: tooltipRef.current, points, tab, highlighted, setHighlighted });
  }, [points, tab, highlighted]);

  if (loading) return <div className={styles.state}>Loading data...</div>;
  if (error)   return <div className={styles.state}>Failed to load data.</div>;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <Link to="/" className={styles.back}>← Back to Map</Link>
          <div className={styles.tabs}>
            {TABS.map((t) => (
              <button
                key={t.id}
                className={`${styles.tab} ${activeTab === t.id ? styles.tabActive : ""}`}
                onClick={() => { setActiveTab(t.id); setHighlighted(null); }}
              >
                {t.label}
              </button>
            ))}
          </div>
          <p className={styles.subtitle}>{tab.subtitle} &nbsp;·&nbsp; {year}</p>
        </div>
        <div className={styles.yearControl}>
          <label htmlFor="scatter-year">Year: <strong>{year}</strong></label>
          <input
            id="scatter-year"
            type="range"
            min={minYear} max={maxYear} step={1}
            value={year}
            onChange={(e) => setYear(+e.target.value)}
            className={styles.slider}
          />
        </div>
      </header>
      <div className={styles.chartArea}>
        <svg ref={svgRef} />
        <div ref={tooltipRef} className={styles.tooltip} />
      </div>
    </div>
  );
}
