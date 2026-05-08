import { useState, useMemo } from "react";
import * as d3 from "d3";
import useCoData from "../hooks/useCoData";
import ScatterShell from "../components/ScatterShell";
import { getRegion } from "../utils/scatterUtils";

export default function ScatterCo2Page() {
  const { loading, error, rows, countryYearMap, countries, minYear, maxYear } = useCoData();
  const [year, setYear] = useState(2020);

  const points = useMemo(() => {
    if (!rows.length) return [];
    return countries.flatMap((country) => {
      const d = countryYearMap.get(country)?.get(year);
      if (!d) return [];
      const { gdp_per_capita: gdp, co2_per_capita: co2, population: pop } = d;
      if (!gdp || !co2 || gdp <= 0 || co2 <= 0) return [];
      return [{ country, x: gdp, y: co2, pop: pop ?? 1e6, region: getRegion(country) }];
    });
  }, [rows, countries, countryYearMap, year]);

  const tooltipHTML = (d) =>
    `GDP/cap: $${d3.format(",.0f")(d.x)}<br/>CO2/cap: ${d3.format(".2f")(d.y)} tons<br/>Pop: ${d3.format(".2s")(d.pop)}`;

  return (
    <ScatterShell
      title="GDP vs CO2 per Capita"
      subtitle="Do richer countries emit more? Bubble = population, log-log scale"
      points={points}
      xLog={true} yLog={true}
      xLabel="GDP per Capita (int $, log scale)"
      yLabel="CO2 per Capita (tons, log scale)"
      tooltipHTML={tooltipHTML}
      minYear={minYear} maxYear={maxYear}
      year={year} onYearChange={setYear}
      loading={loading} error={error}
    />
  );
}
