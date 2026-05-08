import * as d3 from "d3";

export const metricConfig = {
  co2_per_capita: {
    key: "co2_per_capita",
    label: "CO2 per Capita",
    displayLabel: "CO2 per Capita",
    unit: "tons",
    source: "co2",
    scale: d3.scaleSequential(d3.interpolateYlOrRd).domain([0, 20]),
    domain: [0, 20],
    description: "Annual CO2 emissions per person. Higher = more emissions per person.",
    decimals: 1
  },
  gdp_per_capita: {
    key: "gdp_per_capita",
    label: "GDP per Capita",
    displayLabel: "GDP per Capita",
    unit: "int $",
    source: "co2",
    scale: d3.scaleSequential(d3.interpolateYlGnBu).domain([0, 60000]),
    domain: [0, 60000],
    description: "Economic output per person adjusted for purchasing power.",
    decimals: 0
  },
  low_carbon_share_energy: {
    key: "low_carbon_share_energy",
    label: "Low-Carbon Energy Share",
    displayLabel: "Low-Carbon Energy Share",
    unit: "%",
    source: "energy",
    scale: d3.scaleSequential(d3.interpolateGreens).domain([0, 100]),
    domain: [0, 100],
    description: "Share of total energy from low-carbon sources (renewables + nuclear). Higher = cleaner energy mix.",
    decimals: 1
  }
};

export const metricOrder = Object.keys(metricConfig);
