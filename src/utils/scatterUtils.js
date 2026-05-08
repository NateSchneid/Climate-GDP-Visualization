import * as d3 from "d3";

const Regions = {
  "North America": ["United States", "Canada", "Mexico", "Cuba"],
  "Europe": ["Serbia", "Bosnia and Herzegovina", "Luxembourg", "Estonia", "Belarus", "Germany", "France", "United Kingdom", "Italy", "Spain", "Poland", "Netherlands", "Belgium", "Sweden", "Norway", "Denmark", "Finland", "Switzerland", "Austria", "Portugal", "Czechia", "Romania", "Hungary", "Greece", "Ireland", "Ukraine", "Slovakia", "Slovenia", "North Macedonia", "Lithuania", "Albania", "Croatia", "Bulgaria", "Iceland"],
  "Asia": ["Cambodia", "Laos", "Syria", "North Korea", "South Korea", "Mongolia", "Myanmar", "Singapore", "Azerbaijan", "Armenia", "Georgia", "Sri Lanka", "Kazakhstan", "Uzbekistan", "Kyrgyzstan", "Turkmenistan", "Turkey", "China", "Japan", "India", "Indonesia", "Taiwan", "Thailand", "Vietnam", "Malaysia", "Philippines", "Pakistan", "Bangladesh", "Nepal", "Brunei"],
  "Middle East": ["Tajikistan", "Afghanistan", "Jordan", "Palestine", "Israel", "Saudi Arabia", "United Arab Emirates", "Iran", "Iraq", "Kuwait", "Qatar", "Oman", "Bahrain"],
  "Africa": ["Liberia", "Angola", "Djibouti", "Cameroon", "Zambia", "Democratic Republic of Congo", "Burundi", "Central African Republic", "Congo", "Uganda", "Rwanda", "Madagascar", "Yemen", "Burkina Faso", "Mozambique", "Malawi", "South Africa", "Nigeria", "Egypt", "Ethiopia", "Kenya", "Ghana", "Morocco", "Algeria", "Tanzania", "Guinea", "Namibia", "Zimbabwe", "Senegal", "Sierra Leone", "Togo", "Mali", "Chad", "Niger", "Benin", "Tunisia", "Cote d'Ivoire"],
  "South America": ["Brazil", "Argentina", "Colombia", "Chile", "Peru", "Suriname", "Guyana", "Paraguay", "Bolivia", "Venezuela", "Ecuador", "Trinidad and Tobago", "Uruguay", "Costa Rica"],
  "Oceania": ["Australia", "New Zealand"],
};

export function getRegion(country) {
  for (const [region, countries] of Object.entries(Regions)) {
    if (countries.includes(country)) return region;
  }
  return "Other";
}

export const RegionColors = {
  "North America": "#e15759",
  "Europe":        "#f28e2b",
  "Asia":          "#4e79a7",
  "Middle East":   "#59a14f",
  "Africa":        "#b07aa1",
  "South America": "#76b7b2",
  "Oceania":       "#ff9da7",
  "Other":         "#aaa",
};

const LabeledCountries = ["United States", "China", "Germany", "Australia", "India", "Saudi Arabia", "Brazil", "Japan", "France", "Norway", "Canada", "South Africa"];

// Format population using B for billions, M for millions — no "G"
function formatPop(n) {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1).replace(/\.0$/, "")}B`;
  if (n >= 1e6) return `${Math.round(n / 1e6)}M`;
  return `${Math.round(n / 1e3)}K`;
}

export function renderScatter({ svgEl, tooltipEl, points, xLog, yLog, xLabel, yLabel, tooltipHTML, highlighted, setHighlighted }) {
  const container = svgEl.parentElement;
  const W = container.clientWidth  || 900;
  const H = container.clientHeight || 600;
  const m = { top: 30, right: 170, bottom: 56, left: 68 };

  const svg = d3.select(svgEl);
  svg.selectAll("*").remove();
  svg.attr("viewBox", `0 0 ${W} ${H}`).attr("width", W).attr("height", H);
  svg.style("background", "#fff");

  const xScale = (xLog ? d3.scaleLog() : d3.scaleLinear())
    .domain(d3.extent(points, (d) => d.x)).nice().range([m.left, W - m.right]);
  const yScale = (yLog
    ? d3.scaleLog().domain(d3.extent(points, (d) => d.y)).nice()
    : d3.scaleLinear().domain([0, d3.max(points, (d) => d.y) * 1.05]).nice()
  ).range([H - m.bottom, m.top]);

  const r = d3.scaleSqrt().domain([0, d3.max(points, (d) => d.pop)]).range([3, 30]);

  // light gridlines
  svg.append("g").attr("transform", `translate(0,${H - m.bottom})`)
    .call(d3.axisBottom(xScale).ticks(8).tickSize(-(H - m.top - m.bottom)).tickFormat(""))
    .call((g) => { g.selectAll("line").attr("stroke", "#e5e5e5"); g.select(".domain").remove(); });
  svg.append("g").attr("transform", `translate(${m.left},0)`)
    .call(d3.axisLeft(yScale).ticks(6).tickSize(-(W - m.left - m.right)).tickFormat(""))
    .call((g) => { g.selectAll("line").attr("stroke", "#e5e5e5"); g.select(".domain").remove(); });

  // axes
  svg.append("g").attr("transform", `translate(0,${H - m.bottom})`)
    .call(xLog ? d3.axisBottom(xScale).ticks(8, "~s") : d3.axisBottom(xScale).ticks(8))
    .call((g) => { g.selectAll("text").attr("fill", "#444").attr("font-size", 11).attr("font-family", "Arial, sans-serif"); g.selectAll("line,path").attr("stroke", "#aaa"); });
  svg.append("g").attr("transform", `translate(${m.left},0)`)
    .call(yLog ? d3.axisLeft(yScale).ticks(6, ".1f") : d3.axisLeft(yScale).ticks(6))
    .call((g) => { g.selectAll("text").attr("fill", "#444").attr("font-size", 11).attr("font-family", "Arial, sans-serif"); g.selectAll("line,path").attr("stroke", "#aaa"); });

  // axis labels
  svg.append("text").attr("x", (W - m.left - m.right) / 2 + m.left).attr("y", H - 10)
    .attr("text-anchor", "middle").attr("fill", "#333").attr("font-size", 12)
    .attr("font-family", "Arial, sans-serif").text(xLabel);
  svg.append("text").attr("transform", "rotate(-90)")
    .attr("x", -(H - m.top - m.bottom) / 2 - m.top).attr("y", 14)
    .attr("text-anchor", "middle").attr("fill", "#333").attr("font-size", 12)
    .attr("font-family", "Arial, sans-serif").text(yLabel);

  // OLS trend line
  const logX = (v) => Math.log(v);
  const logY = yLog ? (v) => Math.log(v) : (v) => v;
  const validTrend = points.filter((d) => d.x > 0 && (yLog ? d.y > 0 : true));
  if (validTrend.length > 2) {
    const meanX = d3.mean(validTrend, (d) => logX(d.x));
    const meanY = d3.mean(validTrend, (d) => logY(d.y));
    const slope = d3.sum(validTrend, (d) => (logX(d.x) - meanX) * (logY(d.y) - meanY)) /
                  d3.sum(validTrend, (d) => (logX(d.x) - meanX) ** 2);
    const intercept = meanY - slope * meanX;
    const [x0, x1] = xScale.domain();
    const ty0 = yLog ? Math.exp(intercept + slope * logX(x0)) : intercept + slope * logX(x0);
    const ty1 = yLog ? Math.exp(intercept + slope * logX(x1)) : intercept + slope * logX(x1);
    svg.append("line")
      .attr("x1", xScale(x0)).attr("y1", yScale(ty0))
      .attr("x2", xScale(x1)).attr("y2", yScale(ty1))
      .attr("stroke", "#999").attr("stroke-width", 1.5).attr("stroke-dasharray", "5,4");
  }

  // bubbles
  const tooltip = d3.select(tooltipEl);
  svg.selectAll("circle.bubble").data(points, (d) => d.country)
    .join("circle").attr("class", "bubble")
    .attr("cx", (d) => xScale(d.x)).attr("cy", (d) => yScale(d.y)).attr("r", (d) => r(d.pop))
    .attr("fill", (d) => RegionColors[d.region])
    .attr("opacity", (d) => highlighted ? (d.country === highlighted ? 0.9 : 0.12) : 0.65)
    .attr("stroke", (d) => d.country === highlighted ? "#333" : "#ccc")
    .attr("stroke-width", (d) => d.country === highlighted ? 1.5 : 0.5)
    .style("cursor", "pointer")
    .on("mouseover", (event, d) => {
      setHighlighted(d.country);
      tooltip.style("opacity", 1).html(`<strong>${d.country}</strong><br/>${tooltipHTML(d)}`);
    })
    .on("mousemove", (event) => {
      const [mx, my] = d3.pointer(event, svgEl.parentElement);
      tooltip.style("left", (mx + 14) + "px").style("top", (my - 10) + "px");
    })
    .on("mouseleave", () => { setHighlighted(null); tooltip.style("opacity", 0); });

  // country labels
  const labeled = points.filter((d) => d.pop > 80e6 || LabeledCountries.includes(d.country));
  svg.selectAll("text.clabel").data(labeled, (d) => d.country)
    .join("text").attr("class", "clabel")
    .attr("x", (d) => xScale(d.x) + r(d.pop) + 3)
    .attr("y", (d) => yScale(d.y) + 4)
    .attr("fill", "#444").attr("font-size", 10)
    .attr("font-family", "Arial, sans-serif")
    .text((d) => d.country);

  // region legend
  const leg = svg.append("g").attr("transform", `translate(${W - m.right + 12}, ${m.top})`);
  leg.append("text").attr("y", -8).attr("fill", "#222").attr("font-size", 11)
    .attr("font-family", "Arial, sans-serif").attr("font-weight", "bold").text("Region");
  Object.entries(RegionColors).filter(([rg]) => rg !== "Other").forEach(([region, color], i) => {
    const g = leg.append("g").attr("transform", `translate(0,${i * 19})`);
    g.append("rect").attr("width", 10).attr("height", 10).attr("fill", color).attr("opacity", 0.8);
    g.append("text").attr("x", 14).attr("y", 9).attr("fill", "#444").attr("font-size", 10)
      .attr("font-family", "Arial, sans-serif").text(region);
  });

  // population size legend — spaced so circles don't overlap, labels use B not G
  const popSizes = [1e8, 5e8, 1.4e9];
  const sizeLeg = svg.append("g").attr("transform", `translate(${W - m.right + 12}, ${m.top + 168})`);
  sizeLeg.append("text").attr("y", -8).attr("fill", "#222").attr("font-size", 11)
    .attr("font-family", "Arial, sans-serif").attr("font-weight", "bold").text("Population");

  let yOffset = 10;
  popSizes.forEach((pop) => {
    const radius = r(pop);
    yOffset += radius; // top of circle
    const g = sizeLeg.append("g").attr("transform", `translate(0, ${yOffset})`);
    g.append("circle")
      .attr("r", radius).attr("cx", 20)
      .attr("fill", "none").attr("stroke", "#aaa").attr("stroke-width", 1);
    g.append("text")
      .attr("x", 20 + radius + 5).attr("y", 4)
      .attr("fill", "#666").attr("font-size", 10)
      .attr("font-family", "Arial, sans-serif")
      .text(formatPop(pop));
    yOffset += radius + 6; // bottom of circle + gap
  });
}
