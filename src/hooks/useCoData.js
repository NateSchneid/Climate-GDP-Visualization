import { useEffect, useMemo, useState } from "react";
import * as d3 from "d3";

const CO2_URL = "/data/owid-co2-data.csv";
const ENERGY_URL = "/data/owid-energy-data.csv";
const MIN_YEAR = 1990;
const MAX_YEAR = 2022; //no data for 2023/24 for some data :(

export default function useCoData() {
  const [co2Rows, setCo2Rows] = useState([]);
  const [energyRows, setEnergyRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const isValidIso = (iso) => typeof iso === "string" && /^[A-Z]{3}$/.test(iso);
    const inRange = (year) => year >= MIN_YEAR && year <= MAX_YEAR;

    Promise.all([
      d3.csv(CO2_URL, d3.autoType),
      d3.csv(ENERGY_URL, d3.autoType),
    ])
      .then(([co2Data, energyData]) => {
        if (!isMounted) return;
        setCo2Rows(
          co2Data
            .filter((r) => isValidIso(r.iso_code) && inRange(r.year))
            .map((r) => {
              const population = r.population;
              const gdp = r.gdp;
              const derivedGdpPerCapita =
                population && gdp != null && !Number.isNaN(population) && !Number.isNaN(gdp)
                  ? gdp / population
                  : null; //some rows missing stuffff

              return {
                ...r,
                gdp_per_capita: derivedGdpPerCapita,
              };
            })
        );
        setEnergyRows(energyData.filter((r) => isValidIso(r.iso_code) && inRange(r.year)));
      })
      .catch((err) => { if (isMounted) setError(err); })
      .finally(() => { if (isMounted) setLoading(false); });

    return () => { isMounted = false; };
  }, []);

  

  //country -> year -> co2 row --in nested map
  // Country: { Year: {co2... ... ...}}
  const countryYearMap = useMemo(() => {
    const nested = new Map();
    for (const row of co2Rows) {
      if (!nested.has(row.country)) nested.set(row.country, new Map());
      nested.get(row.country).set(row.year, row);
    }
    return nested;
  }, [co2Rows]);

  // country -> year -> energy row ---- in nested map
  const energyCountryYearMap = useMemo(() => {
    const nested = new Map();
    for (const row of energyRows) {
      if (!nested.has(row.country)) nested.set(row.country, new Map());
      nested.get(row.country).set(row.year, row);
    }
    return nested;
  }, [energyRows]);

  const countries = useMemo(() => Array.from(countryYearMap.keys()).sort(d3.ascending), [countryYearMap]);

  return {
    loading,
    error,
    rows: co2Rows,
    countryYearMap,
    energyCountryYearMap,
    countries,
    minYear: MIN_YEAR,
    maxYear: MAX_YEAR,
  };
}
