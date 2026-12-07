/**
 * Electronics Lab - Electronics Projects Lab Controller
 * Displays all 20 projects, category/difficulty filters, and complete 14-section detail view.
 */
(function (global) {
  const FILTERS = [
    "All Projects",
    "Beginner",
    "Intermediate",
    "Advanced",
    "LED Projects",
    "Sensor Projects",
    "Motor Projects",
    "Electromagnet Projects"
  ];

  let allProjects = [];
  let activeFilter = "All Projects";

  function difficultyBadgeClass(diff) {
    if (diff === "Beginner") return "badge-green";
    if (diff === "Intermediate") return "badge-blue";
    return "badge-amber";
  }

  function renderFilters() {
    const bar = document.getElementById("project-filter-pills");
    if (!bar) return;
    bar.innerHTML = FILTERS.map((f) => `
      <button type="button"
              class="filter-pill ${f === activeFilter ? "active" : ""}"
              data-filter="${f}">
        ${f}
      </button>`).join("");
  }

  function getFilteredProjects() {
    if (activeFilter === "All Projects") return allProjects;
    return allProjects.filter((p) =>
      p.difficulty === activeFilter || (p.categories && p.categories.includes(activeFilter))
    );
  }

  function renderGrid() {
    const grid = document.getElementById("projects-grid");
    const countEl = document.getElementById("projects-count");
    const detailEl = document.getElementById("project-detail-view");
    const toolbar = document.getElementById("projects-toolbar");
    if (!grid) return;

    detailEl.style.display = "none";
    grid.style.display = "grid";
    if (toolbar) toolbar.style.display = "flex";

    const list = getFilteredProjects();
    if (countEl) {
      countEl.textContent = `Showing ${list.length} of ${allProjects.length} projects`;
    }

    const esc = global.ElectronicsApp.escapeHTML;
    grid.innerHTML = list.map((p) => {
      const hasExtra = p.additionalComponents && p.additionalComponents.length &&
        !p.additionalComponents[0].startsWith("None");
      const previewTags = p.requiredComponents.slice(0, 4).map((rc) =>
        `<span class="mini-tag">${esc(rc)}</span>`
      ).join("") + (p.requiredComponents.length > 4
        ? `<span class="mini-tag">+${p.requiredComponents.length - 4} more</span>` : "") +
        (hasExtra ? `<span class="mini-tag extra">Extra parts noted</span>` : "");

      return `
        <article class="project-card fade-in">
          <div class="project-card-visual">
            ${global.ElectronicsSVG.getProjectIllustrationSVG(p.imageType)}
          </div>
          <div class="project-card-body">
            <div class="project-meta-row">
              <span class="badge ${difficultyBadgeClass(p.difficulty)}">${esc(p.difficulty)}</span>
              <span class="project-time">⏱ ${esc(p.estimatedTime)}</span>
            </div>
            <h3>Project ${p.number}: ${esc(p.title)}</h3>
            <p>${esc(p.shortDescription)}</p>
            <div class="project-components-preview">${previewTags}</div>
            <button type="button" class="btn btn-primary btn-sm view-project-btn" data-proj-id="${p.id}">
              View Project →
            </button>
          </div>
        </article>`;
    }).join("");
  }

  function renderProjectDetail(id) {
    const p = allProjects.find((item) => item.id === id);
    const detailEl = document.getElementById("project-detail-view");
    const grid = document.getElementById("projects-grid");
    const toolbar = document.getElementById("projects-toolbar");
    if (!p || !detailEl) return;

    const url = new URL(window.location.href);
    url.searchParams.set("id", id);
    window.history.replaceState({}, "", url.toString());

    grid.style.display = "none";
    if (toolbar) toolbar.style.display = "none";
    detailEl.style.display = "block";

    const esc = global.ElectronicsApp.escapeHTML;
    const hl = global.ElectronicsApp.highlightTerms;

    const hasAdditional = p.additionalComponents && p.additionalComponents.length &&
      !p.additionalComponents[0].startsWith("None");

    detailEl.innerHTML = `
      <div class="project-detail-shell fade-in">
        <div class="project-detail-top">
          <button type="button" id="back-to-projects-btn" class="btn btn-secondary btn-sm">
            ← Back to All 20 Projects
          </button>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <span class="badge ${difficultyBadgeClass(p.difficulty)}">14. Difficulty: ${esc(p.difficulty)}</span>
            <span class="badge badge-blue">⏱ ${esc(p.estimatedTime)}</span>
          </div>
        </div>

        <!-- 1 & 2: Project Title & Project Image -->
        <div class="project-detail-header">
          <div>
            <span class="detail-category-pill">Project ${p.number} of 20</span>
            <h2>${esc(p.title)}</h2>
            <!-- 3. Project Overview -->
            <p style="font-size:1.03rem;"><strong>Overview:</strong> ${hl(p.overview)}</p>
            <!-- 4. Objective -->
            <p style="margin-top:10px;"><strong>Objective:</strong> ${hl(p.objective)}</p>
          </div>
          <div class="detail-visual-box">
            ${global.ElectronicsSVG.getProjectIllustrationSVG(p.imageType)}
            <div class="detail-visual-caption">Project ${p.number}: ${esc(p.title)}</div>
          </div>
        </div>

        <div class="project-detail-grid">
          <!-- 5. Required Components -->
          <div class="detail-card soft-blue">
            <h3><span class="section-num">5</span> Required Kit Components</h3>
            <ul>${p.requiredComponents.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
          </div>

          <!-- 6. Additional Components Required -->
          <div class="detail-card ${hasAdditional ? "safety-card" : ""}">
            <h3><span class="section-num">6</span> Additional Components Required (If Any)</h3>
            <ul>${p.additionalComponents.map((a) => `<li>${hl(a)}</li>`).join("")}</ul>
          </div>

          <!-- 7. Circuit Diagram -->
          <div class="detail-card full-width soft-blue">
            <h3><span class="section-num">7</span> Circuit Diagram</h3>
            <div class="diagram-container">
              ${global.ElectronicsSVG.getCircuitDiagramSVG(p.diagramType)}
            </div>
          </div>

          <!-- 8. Component Connection Explanation -->
          <div class="detail-card full-width">
            <h3><span class="section-num">8</span> Component Connection Explanation</h3>
            <p>${hl(p.connectionExplanation)}</p>
          </div>

          <!-- 9. Step-by-Step Construction Guide -->
          <div class="detail-card full-width">
            <h3><span class="section-num">9</span> Step-by-Step Construction Guide</h3>
            <ol>${p.steps.map((s) => `<li>${hl(s)}</li>`).join("")}</ol>
          </div>

          <!-- 10. Working Principle -->
          <div class="detail-card">
            <h3><span class="section-num">10</span> Working Principle</h3>
            <p>${hl(p.workingPrinciple)}</p>
          </div>

          <!-- 11. Expected Output -->
          <div class="detail-card soft-blue">
            <h3><span class="section-num">11</span> Expected Output</h3>
            <p>${esc(p.expectedOutput)}</p>
          </div>

          <!-- 12. Common Mistakes -->
          <div class="detail-card">
            <h3><span class="section-num">12</span> Common Mistakes</h3>
            <ul>${p.commonMistakes.map((m) => `<li>${hl(m)}</li>`).join("")}</ul>
          </div>

          <!-- 13. Safety Precautions -->
          <div class="detail-card safety-card">
            <h3><span class="section-num">13</span> Safety Precautions</h3>
            <ul>${p.safetyPrecautions.map((s) => `<li>${hl(s)}</li>`).join("")}</ul>
          </div>
        </div>

        <div style="margin-top:24px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;">
          <a href="circuit-builder.html" class="btn btn-primary">Experiment in Virtual Circuit Builder →</a>
          <button type="button" id="back-to-projects-btn-bottom" class="btn btn-secondary">← Browse More Projects</button>
        </div>
      </div>`;

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function init() {
    const data = await global.ElectronicsData.loadProjectsData();
    allProjects = data.projects || [];
    renderFilters();

    const params = new URLSearchParams(window.location.search);
    const requestedId = params.get("id");
    if (requestedId && allProjects.some((p) => p.id === requestedId)) {
      renderProjectDetail(requestedId);
    } else {
      renderGrid();
    }

    document.getElementById("project-filter-pills")?.addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-pill");
      if (!btn) return;
      activeFilter = btn.dataset.filter;
      renderFilters();
      renderGrid();
    });

    document.getElementById("projects-grid")?.addEventListener("click", (e) => {
      const btn = e.target.closest(".view-project-btn");
      if (!btn) return;
      renderProjectDetail(btn.dataset.projId);
    });

    document.getElementById("project-detail-view")?.addEventListener("click", (e) => {
      if (e.target.closest("#back-to-projects-btn") || e.target.closest("#back-to-projects-btn-bottom")) {
        const url = new URL(window.location.href);
        url.searchParams.delete("id");
        window.history.replaceState({}, "", url.toString());
        renderGrid();
      }
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})(window);

