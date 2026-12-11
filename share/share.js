import { fetchSharedBrief } from "/proof-api.js";

const statusEl = document.querySelector("#share-status");
const fields = document.querySelector("#shared-fields");
const titleEl = document.querySelector("#share-title");
const listLabels = new Set(["deliverables", "constraints", "assumptions", "openQuestions", "nextSteps"]);
const labels = {
  client: "Client or organisation",
  projectType: "Project type",
  objective: "Main objective",
  audience: "Target audience",
  scope: "Scope",
  deliverables: "Deliverables",
  constraints: "Requirements",
  timeline: "Timeline",
  budget: "Budget",
  assumptions: "Assumptions",
  openQuestions: "Open questions",
  nextSteps: "Next steps",
};
function addField(name, value) {
  const empty = Array.isArray(value) ? !value.length : !value;
  if (empty) return;
  const dt = document.createElement("dt");
  dt.textContent = labels[name] || name;
  const dd = document.createElement("dd");
  if (listLabels.has(name) && Array.isArray(value)) {
    const ul = document.createElement("ul");
    for (const item of value) {
      const li = document.createElement("li");
      li.textContent = item;
      ul.append(li);
    }
    dd.append(ul);
  } else dd.textContent = value;
  fields.append(dt, dd);
}
async function load() {
  const id = decodeURIComponent(location.pathname.split("/").filter(Boolean)[1] || "");
  if (!id) {
    statusEl.textContent = "This shared brief link is incomplete.";
    return;
  }
  try {
    const shared = await fetchSharedBrief(id);
    titleEl.textContent = shared.brief.title || "Shared brief";
    document.title = `${shared.brief.title || "Shared brief"} — BriefBridge`;
    fields.replaceChildren();
    for (const key of Object.keys(labels)) addField(key, shared.brief[key]);
    fields.hidden = false;
    statusEl.textContent = "Shared read-only brief.";
    statusEl.className = "notice success";
  } catch (error) {
    statusEl.textContent = error.message || "This shared brief is unavailable.";
    fields.hidden = true;
  }
}
load();
