import { useEffect, useRef } from "react";
import * as d3 from "d3";
import { metricConfig } from "../utils/colorScales";
import { formatMetricValue } from "../utils/formatters";
import { normalizeCountryName, resolveCountryLookupName } from "../utils/countryNameMap";
import styles from "../styles/WorldMap.module.css";

const WIDTH = 980;
const HEIGHT = 620;
const NO_DATA_COLOR = "#ccc";

export default function WorldMap({
  activeMetric,
  year,
  countryYearMap,
  energyCountryYearMap,
  selectedCountry,
  onCountrySelect,
}) {
  const svgRef = useRef(null);
  const countriesGroupRef = useRef(null);
  const tooltipRef = useRef(null);
  const activeMetricRef = useRef(activeMetric);
  const yearRef = useRef(year);

  // pick the right dataset based on metric source
  const getRow = (name, yr, metric) => {
    const normalized = resolveCountryLookupName(name);
    const cfg = metricConfig[metric];
    const map = cfg?.source === "energy" ? energyCountryYearMap : countryYearMap;
    return map?.get(normalized)?.get(yr);
  };

  const getValue = (name, yr, metric) => {
    const row = getRow(name, yr, metric);
    const v = row?.[metric];
    return v === null || v === undefined || Number.isNaN(v) ? null : +v;
  };

  useEffect(() => {
    activeMetricRef.current = activeMetric;
    yearRef.current = year;
  }, [activeMetric, year]);

  useEffect(() => {
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();
    svg.attr("viewBox", `0 0 ${WIDTH} ${HEIGHT}`);

    const container = svg.append("g");
    const countriesGroup = container.append("g").attr("class", "countries-layer");
    countriesGroupRef.current = countriesGroup;

    const projection = d3.geoNaturalEarth1().fitSize([WIDTH, HEIGHT], { type: "Sphere" });
    const path = d3.geoPath(projection);

    const tooltip = d3.select(tooltipRef.current);
    const zoom = d3.zoom().scaleExtent([1, 8]).on("zoom", (event) => {
      container.attr("transform", event.transform);
    });
    svg.call(zoom);
    svg.on("click", () => onCountrySelect(null));

    d3.json("/data/world.geojson").then((world) => {
      const countries = world.features ?? [];
      countriesGroup
        .selectAll("path")
        .data(countries)
        .join("path")
        .attr("d", path)
        .attr("class", styles.country)
        .attr("fill", (d) => {
          const name = normalizeCountryName(d.properties.name);
          const v = getValue(name, yearRef.current, activeMetricRef.current);
          return v === null ? NO_DATA_COLOR : metricConfig[activeMetricRef.current].scale(v);
        })
        .attr("stroke", "#999")
        .attr("stroke-width", 0.5)
        .on("mousemove", function (event, d) {
          const name = normalizeCountryName(d.properties.name);
          const v = getValue(name, yearRef.current, activeMetricRef.current);
          const cfg = metricConfig[activeMetricRef.current];
          tooltip
            .style("opacity", 1)
            .style("left", `${event.clientX + 14}px`)
            .style("top", `${event.clientY + 14}px`)
            .html(
              `<strong>${name}</strong><br/>` +
              (v === null ? "No data" : `${formatMetricValue(activeMetricRef.current, v)} ${cfg.unit}`)
            );
        })
        .on("mouseleave", () => tooltip.style("opacity", 0))
        .on("click", (event, d) => {
          event.stopPropagation();
          const name = normalizeCountryName(d.properties.name);
          onCountrySelect(resolveCountryLookupName(name));
        });
    });
  }, [countryYearMap, energyCountryYearMap, onCountrySelect]);

  // re-color on metric / year / selection change
  useEffect(() => {
    if (!countriesGroupRef.current) return;
    const scale = metricConfig[activeMetric].scale;

    countriesGroupRef.current
      .selectAll("path")
      .transition()
      .duration(300)
      .attr("fill", (d) => {
        const name = normalizeCountryName(d.properties.name);
        const v = getValue(name, year, activeMetric);
        return v === null ? NO_DATA_COLOR : scale(v);
      })
      .attr("stroke", (d) =>
        resolveCountryLookupName(normalizeCountryName(d.properties.name)) === selectedCountry
          ? "#000" : "#999"
      )
      .attr("stroke-width", (d) =>
        resolveCountryLookupName(normalizeCountryName(d.properties.name)) === selectedCountry
          ? 1.5 : 0.5
      );
  }, [activeMetric, year, selectedCountry, countryYearMap, energyCountryYearMap]);

  return (
    <div className={styles.wrapper}>
      <svg ref={svgRef} className={styles.mapSvg} />
      <div ref={tooltipRef} className={styles.tooltip} />
    </div>
  );
}
