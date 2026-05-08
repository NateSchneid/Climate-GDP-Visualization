import { useMemo, useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import ControlPanel from "./components/ControlPanel";
import CountryPanel from "./components/CountryPanel";
import RankingsPanel from "./components/RankingsPanel";
import WorldMap from "./components/WorldMap";
import NavBar from "./components/NavBar";
import ScatterCo2Page from "./pages/ScatterCo2Page";
import ScatterEnergyPage from "./pages/ScatterEnergyPage";
import useCoData from "./hooks/useCoData";
import styles from "./styles/App.module.css";

function MainApp() {
  const {
    loading, error, rows,
    countryYearMap, energyCountryYearMap,
    countries, minYear, maxYear,
  } = useCoData();

  const [activeMetric, setActiveMetric] = useState("co2_per_capita");
  const [year, setYear] = useState(2022);
  const [selectedCountry, setSelectedCountry] = useState(null);

  const selectedCountryData = useMemo(() => {
    if (!selectedCountry) return null;
    return countryYearMap.get(selectedCountry) ?? null;
  }, [countryYearMap, selectedCountry]);

  const selectedEnergyData = useMemo(() => {
    if (!selectedCountry) return null;
    return energyCountryYearMap?.get(selectedCountry) ?? null;
  }, [energyCountryYearMap, selectedCountry]);

  if (loading) return <div className={styles.stateView}>Loading...</div>;
  if (error)   return <div className={styles.stateView}>Failed to load data.</div>;

  return (
    <>
      <NavBar />
      <main className={styles.appGrid}>
        <section className={styles.leftCol}>
          <ControlPanel
            activeMetric={activeMetric}
            onMetricChange={setActiveMetric}
            year={year}
            onYearChange={setYear}
            minYear={minYear}
            maxYear={maxYear}
          />
        </section>

        <section className={styles.centerCol}>
          <WorldMap
            activeMetric={activeMetric}
            year={year}
            countryYearMap={countryYearMap}
            energyCountryYearMap={energyCountryYearMap}
            selectedCountry={selectedCountry}
            onCountrySelect={setSelectedCountry}
          />
        </section>

        <section className={styles.rightCol}>
          <CountryPanel
            selectedCountry={selectedCountry}
            selectedCountryData={selectedCountryData}
            selectedEnergyData={selectedEnergyData}
            year={year}
            onClear={() => setSelectedCountry(null)}
          />
          <RankingsPanel
            countries={countries}
            countryYearMap={countryYearMap}
            energyCountryYearMap={energyCountryYearMap}
            activeMetric={activeMetric}
            year={year}
            selectedCountry={selectedCountry}
            onCountrySelect={setSelectedCountry}
          />
        </section>
      </main>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/"               element={<MainApp />} />
        <Route path="/scatter-co2"    element={<ScatterCo2Page />} />
        <Route path="/scatter-energy" element={<ScatterEnergyPage />} />
      </Routes>
    </BrowserRouter>
  );
}
