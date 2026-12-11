import { fetchProof } from "/proof-api.js";

const statusEl = document.querySelector("#proof-status");
const realList = document.querySelector("#real-briefs");
const teamList = document.querySelector("#team-briefs");

function briefCard(row, team = false) {
  const card = document.createElement("article");
  card.className = "proof-brief";
  const head = document.createElement("div");
  head.className = "proof-brief-head";
  const title = document.createElement("strong");
  title.textContent = row.title || row.brief?.title || "Untitled brief";
  const badge = document.createElement("span");
  badge.className = team ? "team-badge" : "real-badge";
  badge.textContent = team ? "Team test" : "Opted in";
  head.append(title, badge);
  const meta = document.createElement("p");
  meta.className = "proof-meta";
  const date = row.createdAt ? new Date(row.createdAt).toLocaleString() : "Date unavailable";
  const sourceLabel = row.source === "shopstart" ? " · From ShopStart" : "";
  meta.textContent = `${row.projectType || row.brief?.projectType || "Other"} · ${date}${sourceLabel}`;
  const objective = document.createElement("p");
  objective.textContent = row.brief?.objective || "";
  card.append(head, meta, objective);
  return card;
}
function renderList(target, rows, emptyText, team) {
  target.replaceChildren();
  if (!rows.length) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = emptyText;
    target.append(empty);
    return;
  }
  for (const row of rows) target.append(briefCard(row, team));
}
async function loadProof() {
  try {
    const proof = await fetchProof();
    document.querySelector("#real-made").textContent = String(proof.real.briefsMade);
    document.querySelector("#real-shared").textContent = String(proof.real.shared);
    document.querySelector("#real-partners").textContent = String(proof.real.sentToPartners);
    document.querySelector("#real-shopstart").textContent = String(proof.real.shopstartBriefs || 0);
    document.querySelector("#team-count").textContent = String(proof.teamTests.count);
    renderList(realList, proof.real.optedInBriefs, "No real visitor briefs have opted in yet.", false);
    renderList(teamList, proof.teamTests.briefs, "No team tests have been recorded yet.", true);
    statusEl.textContent = "Proof loaded.";
    statusEl.className = "notice success";
  } catch (error) {
    statusEl.textContent = error.message || "Proof could not be loaded.";
    statusEl.className = "notice";
    renderList(realList, [], "No real visitor briefs have opted in yet.", false);
    renderList(teamList, [], "No team tests have been recorded yet.", true);
  }
}
loadProof();
