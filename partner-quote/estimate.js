const LIST_FIELDS = new Set(["deliverables", "constraints", "assumptions", "openQuestions", "nextSteps"]);
const LABELS = {
  objective: ["objective", "goal", "project objective"],
  audience: ["audience", "target audience"],
  scope: ["scope"],
  deliverables: ["deliverables"],
  timeline: ["timeline"],
  budget: ["budget"],
  constraints: ["constraints", "requirements"],
  assumptions: ["assumptions"],
  openQuestions: ["open questions", "questions"],
  nextSteps: ["next steps"],
};
const clean = value => String(value ?? "").trim();
const lines = value => Array.isArray(value) ? value.map(clean).filter(Boolean) : String(value ?? "").split(/\r?\n|,/).map(clean).filter(Boolean);

export function briefFromUnknown(input) {
  if (input && typeof input === "object" && !Array.isArray(input)) return { ...input };
  const text = String(input || "").replace(/\r/g, "");
  try {
    const parsed = JSON.parse(text);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed.brief && typeof parsed.brief === "object" ? parsed.brief : parsed;
  } catch {}
  const out = {};
  let section = "";
  const fieldFor = raw => {
    const key = clean(raw).toLowerCase().replace(/[*_`#:：-]+/g, "").replace(/\s+/g, " ");
    for (const [field, names] of Object.entries(LABELS)) if (names.includes(key)) return field;
    return "";
  };
  for (const rawLine of text.split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;
    const title = line.match(/^#+\s+(.+)/) || line.match(/^\*\*Title:\*\*\s*(.+)/i) || line.match(/^Project:\s*(.+)/i);
    if (title && !out.title) { out.title = clean(title[1]); continue; }
    const client = line.match(/^\*\*Client:\*\*\s*(.+)/i) || line.match(/^Client:\s*(.+)/i);
    if (client) { out.client = clean(client[1]); continue; }
    const type = line.match(/^\*\*Project type:\*\*\s*(.+)/i) || line.match(/^Project type:\s*(.+)/i);
    if (type) { out.projectType = clean(type[1]); continue; }
    const label = line.match(/^#{1,4}\s*(.+?)\s*$/) || line.match(/^\*\*(.+?)\*\*:?\s*$/) || line.match(/^([A-Za-z][A-Za-z ]{2,30}):\s*(.*)$/);
    if (label) {
      const field = fieldFor(label[1]);
      if (field) {
        section = field;
        const rest = label[2] ? clean(label[2]) : "";
        if (rest) {
          if (LIST_FIELDS.has(field)) (out[field] ||= []).push(rest.replace(/^[-*•]\s*/, ""));
          else out[field] = [out[field], rest].filter(Boolean).join(" ");
        }
        continue;
      }
    }
    if (!section) continue;
    const value = line.replace(/^[-*•\d.)\s]+/, "").trim();
    if (!value) continue;
    if (LIST_FIELDS.has(section)) (out[section] ||= []).push(value);
    else out[section] = [out[section], value].filter(Boolean).join(" ");
  }
  if (!out.title) out.title = "Shared project brief";
  if (!out.objective && text.trim()) out.objective = text.trim().slice(0, 500);
  return out;
}

export function estimateBrief(input) {
  const brief = briefFromUnknown(input);
  const deliverables = lines(brief.deliverables);
  const text = [brief.projectType, brief.objective, brief.scope, deliverables.join(" ")].join(" ").toLowerCase();
  const software = /software|app|platform|saas|inventory|portal|dashboard|booking|donation|database|login/.test(text);
  const content = /content|copy|blog|social|podcast|campaign|marketing/.test(text);
  const brand = /brand|logo|identity/.test(text);
  const baseLow = software ? 1200 : content ? 500 : brand ? 650 : 800;
  const baseHigh = software ? 2600 : content ? 1200 : brand ? 1500 : 1800;
  const count = Math.max(1, deliverables.length || 2);
  const low = Math.round((baseLow + count * (software ? 350 : 180)) / 50) * 50;
  const high = Math.round((baseHigh + count * (software ? 650 : 300)) / 50) * 50;
  const minWeeks = software ? Math.max(3, Math.ceil(count / 2) + 2) : Math.max(1, Math.ceil(count / 3));
  const maxWeeks = minWeeks + (software ? 3 : 2);
  const skills = new Set();
  if (software) { skills.add("Product designer"); skills.add("Frontend developer"); skills.add("Backend developer"); skills.add("QA tester"); }
  else { skills.add("Web designer"); skills.add("Frontend developer"); }
  if (brand) skills.add("Brand designer");
  if (content) { skills.add("Copywriter"); skills.add("Content strategist"); }
  if (/\bseo\b|\bsearch\b/.test(text)) skills.add("SEO specialist");
  if (/\b(payment|payments|donation|donations|checkout|order|orders)\b/.test(text)) skills.add("Payments integrator");
  if (!skills.size) skills.add("Project designer");
  return {
    priceRange: `$${low.toLocaleString()}–$${high.toLocaleString()} USD`,
    timelineEstimate: `${minWeeks}–${maxWeeks} weeks after kickoff`,
    skillsNeeded: [...skills],
    assumptions: [
      "This is a rough, non-binding estimate only — not a quote, contract or offer.",
      "Final price and timing depend on scope, content readiness, revisions, integrations and the hired team.",
      "No supplier availability or market-rate verification has been performed.",
    ],
  };
}

export function formatEstimate(input) {
  const estimate = estimateBrief(input);
  return [
    "Estimate notice",
    "This is a rough, non-binding estimate only — not a quote, contract or offer.",
    "",
    "Price range",
    estimate.priceRange,
    "",
    "Timeline estimate",
    estimate.timelineEstimate,
    "",
    "Skills needed",
    ...estimate.skillsNeeded.map(skill => `- ${skill}`),
    "",
    "Assumptions",
    ...estimate.assumptions.slice(1).map(item => `- ${item}`),
  ].join("\n");
}
