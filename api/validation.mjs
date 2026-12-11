const scalarLimits = {
  title: 120,
  client: 120,
  projectType: 60,
  objective: 1600,
  audience: 800,
  scope: 1600,
  timeline: 240,
  budget: 160,
};
const listFields = ["deliverables", "constraints", "assumptions", "openQuestions", "nextSteps"];

const cleanText = (value, max) => String(value ?? "").trim().slice(0, max);
const cleanLines = value => {
  const items = Array.isArray(value) ? value : String(value ?? "").split(/\r?\n/);
  return items.map(item => cleanText(item, 220)).filter(Boolean).slice(0, 12);
};

export function normalizeBrief(input = {}) {
  const source = input && typeof input === "object" && !Array.isArray(input) ? input : {};
  return {
    title: cleanText(source.title, scalarLimits.title),
    client: cleanText(source.client, scalarLimits.client),
    projectType: cleanText(source.projectType || "Other", scalarLimits.projectType),
    objective: cleanText(source.objective, scalarLimits.objective),
    audience: cleanText(source.audience, scalarLimits.audience),
    scope: cleanText(source.scope, scalarLimits.scope),
    deliverables: cleanLines(source.deliverables),
    constraints: cleanLines(source.constraints),
    timeline: cleanText(source.timeline, scalarLimits.timeline),
    budget: cleanText(source.budget, scalarLimits.budget),
    assumptions: cleanLines(source.assumptions),
    openQuestions: cleanLines(source.openQuestions),
    nextSteps: cleanLines(source.nextSteps),
  };
}

export function validateBrief(input = {}) {
  const source = input && typeof input === "object" && !Array.isArray(input) ? input : {};
  for (const [field, max] of Object.entries(scalarLimits)) {
    if (source[field] != null && String(source[field]).length > max) {
      return { ok: false, reason: `${field} is too long` };
    }
  }
  for (const field of listFields) {
    const items = Array.isArray(source[field]) ? source[field] : String(source[field] ?? "").split(/\r?\n/);
    const nonEmpty = items.map(item => String(item ?? "").trim()).filter(Boolean);
    if (nonEmpty.length > 12 || nonEmpty.some(item => item.length > 220)) {
      return { ok: false, reason: `${field} is too long` };
    }
  }
  const brief = normalizeBrief(source);
  if (!brief.title || !brief.objective || !brief.audience || !brief.deliverables.length) {
    return { ok: false, brief, reason: "title, objective, audience and at least one deliverable are required" };
  }
  return { ok: true, brief };
}

export function publicBrief(row) {
  return {
    id: row.id,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.createdAt || row.created_at,
    title: row.title,
    projectType: row.project_type || row.projectType,
    source: row.source === "shopstart" ? "shopstart" : "briefbridge",
    brief: row.brief,
  };
}
