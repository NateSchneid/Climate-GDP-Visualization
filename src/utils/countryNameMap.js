export const countryNameMap = {
  "United States of America": "United States",
};

export const normalizeCountryName = (geoName) => countryNameMap[geoName] ?? geoName;

const countryAliases = {
  USA: "United States",
  US: "United States",
  "United States of America": "United States",
  "England": "United Kingdom",
  "Czechia": "Czech Republic",
};

export const resolveCountryLookupName = (name) => countryAliases[name] ?? normalizeCountryName(name);
