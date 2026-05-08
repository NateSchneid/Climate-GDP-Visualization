import { useState, useMemo } from "react";
import * as d3 from "d3";
import useCoData from "../hooks/useCoData";
import ScatterShell from "../components/ScatterShell";
import { getRegion } from "../utils/scatterUtils";

export default function ScatterEnergyPage() {
  const { loading, error, rows, countryYearMap, energyCountryYearMap, countries, minYear, maxYear } = useCoData();
  const [year, setYear] = useState(2020);

  const points = useMemo(() => {
    if (!rows.length) return [];
    return countries.flatMap((country) => {
      const co2Row = countryYearMap.get(country)?.get(year);
      const energyRow = energyCountryYearMap?.get(country)?.get(year);
      if (!co2Row || !energyRow) return [];
      const gdp = co2Row.gdp_per_capita;
      const share = energyRow.low_carbon_share_energy;
      const perCap = energyRow.low_carbon_energy_per_capita ?? 0;
      const pop = co2Row.population;
      if (!gdp || share == null || gdp <= 0 || share <= 0) return [];
      return [{ country, x: gdp, y: share, lowCarbonPerCap: perCap, pop: pop ?? 1e6, region: getRegion(country) }];
    });
  }, [rows, countries, countryYearMap, energyCountryYearMap, year]);

  const tooltipHTML = (d) =>
    `GDP/cap: $${d3.format(",.0f")(d.x)}<br/>Low-carbon share: ${d3.format(".1f")(d.y)}%<br/>Low-carbon/cap: ${d3.format(".1f")(d.lowCarbonPerCap)} kWh<br/>Pop: ${d3.format(".2s")(d.pop)}`;

  return (
    <ScatterShell
      title="GDP vs Low-Carbon Energy Percentage"
      subtitle="Are wealthier nations decarbonizing their grids?"
      points={points}
      xLog={true} yLog={false}
      xLabel="GDP per Capita (int $, log scale)"
      yLabel="Low-Carbon Share of Energy (%)"
      tooltipHTML={tooltipHTML}
      minYear={minYear} maxYear={maxYear}
      year={year} onYearChange={setYear}
      loading={loading} error={error}
    />
  );
}
