/**
 * Electronics Lab - Components Library Controller
 * Renders 7 numbered expandable/collapsible categories, 25 individual components,
 * and complete 15-section interactive detail pages.
 */
(function (global) {
  let categories = [];
  let componentMap = new Map();
  let activeId = null;

  function renderSidebar(filterText = "") {
    const container = document.getElementById("sidebar-categories");
    if (!container) return;
    const q = filterText.trim().toLowerCase();

    container.innerHTML = categories.map((cat) => {
      const visibleComps = cat.components.filter((c) =>
        !q || c.name.toLowerCase().includes(q) || cat.title.toLowerCase().includes(q)
      );
      if (q && visibleComps.length === 0) return "";

      const itemsHTML = visibleComps.map((c) => `
        <li>
          <button type="button"
                  class="component-nav-btn ${c.id === activeId ? "active" : ""}"
                  data-comp-id="${c.id}">
            <span>${global.ElectronicsApp.escapeHTML(c.name)}</span>
          </button>
        </li>`).join("");

      return `
        <div class="category-group" data-cat-id="${cat.id}">
          <button type="button" class="category-toggle" aria-expanded="true">
            <span>${global.ElectronicsApp.escapeHTML(cat.title)}</span>
            <svg class="category-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </button>
          <ul class="category-items">${itemsHTML}</ul>
        </div>`;
    }).join("");

    if (!container.innerHTML.trim()) {
      container.innerHTML = `<p style="padding:12px;color:#5a6a85;font-size:0.9rem;">No components match "${global.ElectronicsApp.escapeHTML(filterText)}".</p>`;
    }
  }

  function renderComponentDetail(id) {
    const panel = document.getElementById("component-detail-panel");
    const comp = componentMap.get(id);
    if (!panel || !comp) return;
    activeId = id;

    // Update URL query cleanly without page reload
    const url = new URL(window.location.href);
    url.searchParams.set("id", id);
    window.history.replaceState({}, "", url.toString());

    // Update active button highlight in sidebar
    document.querySelectorAll(".component-nav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.compId === id);
    });

    const esc = global.ElectronicsApp.escapeHTML;
    const hl = global.ElectronicsApp.highlightTerms;
    const illustration = global.ElectronicsSVG.getComponentIllustrationSVG(comp.id);
    const diagram = global.ElectronicsSVG.getCircuitDiagramSVG(comp.circuitDiagram.diagramType);

    const specRows = (comp.internalStructure.specs || [])
      .map((s) => `<tr><th>${esc(s.label)}</th><td>${esc(s.value)}</td></tr>`)
      .join("");

    const relatedButtons = (comp.relatedComponents || [])
      .map((relId) => {
        const rel = componentMap.get(relId);
        if (!rel) return "";
        return `<button type="button" class="related-chip-btn" data-rel-id="${rel.id}">${esc(rel.name)} →</button>`;
      }).join("");

    const isVerificationComponent = comp.id === "transistor-bc754" || comp.id === "touch-sensor-chip";
    const verifyAlert = isVerificationComponent
      ? `<div class="info-banner warning" style="margin-bottom:20px;">
           <div>
             <strong>Physical Marking Verification Required:</strong>
             ${comp.id === "transistor-bc754"
               ? "Never assume 'BC754' means BC547. Inspect the actual laser-etched marking on your TO-92 transistor package and check its datasheet or test with a multimeter before wiring Collector, Base, and Emitter."
               : "Never assume your Touch Sensor Chip is TTP223 without reading the physical IC marking and PCB silkscreen labels (VCC, GND, OUT/I/O) first."}
           </div>
         </div>`
      : "";

    panel.innerHTML = `
      <div class="fade-in">
        ${verifyAlert}
        <!-- 1, 2, 3: Component Name, Component Image, Short Introduction -->
        <div class="detail-hero">
          <div>
            <span class="detail-category-pill">${esc(comp.categoryName)}</span>
            <h2>${esc(comp.name)}</h2>
            <p class="detail-short-intro">${hl(comp.shortIntro)}</p>
            <div style="display:flex;flex-wrap:wrap;gap:10px;">
              <a href="circuit-builder.html" class="btn btn-primary btn-sm">Try in Circuit Builder →</a>
              <a href="projects.html" class="btn btn-secondary btn-sm">Explore Related Projects</a>
            </div>
          </div>
          <div class="detail-visual-box">
            ${illustration}
            <div class="detail-visual-caption">Illustration: ${esc(comp.name)}</div>
          </div>
        </div>

        <div class="detail-sections-grid">
          <!-- 4. What Is It? -->
          <div class="detail-card">
            <h3><span class="section-num">4</span> What Is It?</h3>
            <p>${hl(comp.whatIsIt)}</p>
          </div>

          <!-- 5. How Does It Work? -->
          <div class="detail-card">
            <h3><span class="section-num">5</span> How Does It Work?</h3>
            <p>${hl(comp.howItWorks)}</p>
          </div>

          <!-- 6. Internal Structure or Pin Configuration -->
          <div class="detail-card full-width soft-blue">
            <h3><span class="section-num">6</span> Internal Structure or Pin Configuration</h3>
            <p>${hl(comp.internalStructure.summary)}</p>
            <table class="spec-table">
              <tbody>${specRows}</tbody>
            </table>
          </div>

          <!-- 7. Practical Applications -->
          <div class="detail-card">
            <h3><span class="section-num">7</span> Practical Applications</h3>
            <ul>${comp.practicalApplications.map((item) => `<li>${hl(item)}</li>`).join("")}</ul>
          </div>

          <!-- 8. Real-Life Examples -->
          <div class="detail-card">
            <h3><span class="section-num">8</span> Real-Life Examples</h3>
            <ul>${comp.realLifeExamples.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
          </div>

          <!-- 9. How to Connect It -->
          <div class="detail-card full-width">
            <h3><span class="section-num">9</span> How to Connect It</h3>
            <ol>${comp.howToConnect.map((step) => `<li>${hl(step)}</li>`).join("")}</ol>
          </div>

          <!-- 10. Circuit Diagram -->
          <div class="detail-card full-width soft-blue">
            <h3><span class="section-num">10</span> Circuit Diagram</h3>
            <div class="diagram-container">
              ${diagram}
              <p style="margin-top:12px;font-weight:700;color:#102a56;text-align:center;">${esc(comp.circuitDiagram.caption)}</p>
              <p style="font-size:0.88rem;color:#5a6a85;text-align:center;">${hl(comp.circuitDiagram.notes)}</p>
            </div>
          </div>

          <!-- 11. Advantages -->
          <div class="detail-card">
            <h3><span class="section-num">11</span> Advantages</h3>
            <ul>${comp.advantages.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
          </div>

          <!-- 12. Limitations -->
          <div class="detail-card">
            <h3><span class="section-num">12</span> Limitations</h3>
            <ul>${comp.limitations.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
          </div>

          <!-- 13. Safety Precautions -->
          <div class="detail-card full-width safety-card">
            <h3><span class="section-num">13</span> Safety Precautions</h3>
            <ul>${comp.safetyPrecautions.map((item) => `<li>${hl(item)}</li>`).join("")}</ul>
          </div>

          <!-- 14. Beginner Experiment -->
          <div class="detail-card full-width soft-blue">
            <h3><span class="section-num">14</span> Beginner Experiment: ${esc(comp.beginnerExperiment.title)}</h3>
            <ol>${comp.beginnerExperiment.steps.map((s) => `<li>${hl(s)}</li>`).join("")}</ol>
            <p style="margin-top:12px;"><strong>Expected Result:</strong> ${esc(comp.beginnerExperiment.expectedResult)}</p>
          </div>

          <!-- 15. Related Components -->
          <div class="detail-card full-width">
            <h3><span class="section-num">15</span> Related Components</h3>
            <div class="related-chips">${relatedButtons}</div>
          </div>
        </div>
      </div>`;
  }

  async function init() {
    const data = await global.ElectronicsData.loadComponentsData();
    categories = data.categories || [];
    categories.forEach((cat) => {
      cat.components.forEach((comp) => componentMap.set(comp.id, comp));
    });

    const params = new URLSearchParams(window.location.search);
    const requestedId = params.get("id");
    const firstId = categories[0]?.components[0]?.id;
    activeId = componentMap.has(requestedId) ? requestedId : firstId;

    renderSidebar();
    if (activeId) renderComponentDetail(activeId);

    const sidebar = document.getElementById("components-sidebar");
    const overlay = document.getElementById("sidebar-overlay");
    const drawerBtn = document.getElementById("mobile-drawer-toggle");

    function closeDrawer() {
      sidebar?.classList.remove("open");
      overlay?.classList.remove("open");
    }

    drawerBtn?.addEventListener("click", () => {
      sidebar?.classList.toggle("open");
      overlay?.classList.toggle("open");
    });
    overlay?.addEventListener("click", closeDrawer);

    document.getElementById("sidebar-filter-input")?.addEventListener("input", (e) => {
      renderSidebar(e.target.value);
    });

    document.getElementById("sidebar-categories")?.addEventListener("click", (e) => {
      const catBtn = e.target.closest(".category-toggle");
      if (catBtn) {
        const group = catBtn.closest(".category-group");
        const collapsed = group.classList.toggle("collapsed");
        catBtn.setAttribute("aria-expanded", String(!collapsed));
        return;
      }

      const compBtn = e.target.closest(".component-nav-btn");
      if (compBtn) {
        renderComponentDetail(compBtn.dataset.compId);
        closeDrawer();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });

    document.getElementById("component-detail-panel")?.addEventListener("click", (e) => {
      const relBtn = e.target.closest(".related-chip-btn");
      if (relBtn) {
        renderComponentDetail(relBtn.dataset.relId);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})(window);

