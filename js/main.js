/**
 * Electronics Lab - Shared Navigation, Global Search & Interactive Tooltips
 */
(function (global) {
  const TECH_GLOSSARY = {
    anode: "Anode (+): The positive terminal where conventional current enters a polarized component like an LED.",
    cathode: "Cathode (-): The negative terminal where conventional current leaves an LED (marked by the shorter leg and flat plastic edge).",
    "forward voltage": "Forward Voltage (Vf): The minimum voltage needed across a diode/LED before it begins conducting and glowing (~2.0V Red, ~2.2V Green, ~3.0V White).",
    "current-limiting resistor": "A resistor placed in series with an LED to restrict current so the LED does not overheat and burn out.",
    breadboard: "A solderless prototyping board containing hidden 5-hole metal spring strips for rapid temporary wiring.",
    "ohm's law": "Ohm's Law (I = V / R): Current in amperes equals voltage in volts divided by resistance in ohms.",
    "active buzzer": "Active Piezo Buzzer: Contains an internal oscillator and beeps continuously when DC voltage is applied.",
    "passive buzzer": "Passive Piezo Buzzer: Has no internal oscillator; requires an alternating/square-wave signal to produce tones.",
    ferromagnetic: "A material (like iron or steel) that strongly concentrates magnetic field lines and is attracted to magnets.",
    "short circuit": "An unintended low-resistance path directly between '+' and '-' that causes excessive current and dangerous heating."
  };

  const CIRCUIT_EXAMPLES = [
    { title: "3V Red LED + 1kΩ Resistor Loop", url: "circuit-builder.html?preset=led-3v", sub: "Interactive Circuit Builder preset" },
    { title: "1.5V Bulb & Rocker Switch Loop", url: "circuit-builder.html?preset=bulb-switch", sub: "Interactive Circuit Builder preset" },
    { title: "130 DC Motor + 4-Blade Fan", url: "circuit-builder.html?preset=motor-fan", sub: "Interactive Circuit Builder preset" },
    { title: "LDR Light-Controlled LED Circuit", url: "circuit-builder.html?preset=ldr-led", sub: "Interactive Circuit Builder preset" }
  ];

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function highlightTerms(text) {
    // Wrap known technical glossary terms cleanly with tooltip spans where matched as standalone words
    let html = escapeHTML(text);
    const terms = [
      { key: "short circuit", label: "short circuit" },
      { key: "forward voltage", label: "forward voltage" },
      { key: "current-limiting resistor", label: "current-limiting resistor" },
      { key: "active buzzer", label: "active buzzer" },
      { key: "passive buzzer", label: "passive buzzer" },
      { key: "ferromagnetic", label: "ferromagnetic" },
      { key: "ohm's law", label: "Ohm's Law" }
    ];
    for (const t of terms) {
      const re = new RegExp(`\\b(${t.label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})\\b`, "i");
      html = html.replace(re, `<span class="tech-term" data-term="${t.key}">$1</span>`);
    }
    return html;
  }

  function initTooltips() {
    let pop = document.getElementById("global-tooltip-popover");
    if (!pop) {
      pop = document.createElement("div");
      pop.id = "global-tooltip-popover";
      pop.className = "tooltip-popover";
      document.body.appendChild(pop);
    }

    document.addEventListener("mouseover", (e) => {
      const target = e.target.closest(".tech-term");
      if (!target) return;
      const key = (target.dataset.term || "").toLowerCase();
      const def = TECH_GLOSSARY[key];
      if (!def) return;
      pop.textContent = def;
      const rect = target.getBoundingClientRect();
      pop.style.left = Math.min(window.innerWidth - 296, Math.max(12, rect.left)) + "px";
      pop.style.top = (rect.bottom + 8) + "px";
      pop.classList.add("visible");
    });

    document.addEventListener("mouseout", (e) => {
      if (e.target.closest(".tech-term")) {
        pop.classList.remove("visible");
      }
    });
  }

  function initMobileNav() {
    const btn = document.getElementById("mobile-menu-btn");
    const links = document.getElementById("nav-links");
    if (!btn || !links) return;
    btn.addEventListener("click", () => {
      const open = links.classList.toggle("open");
      btn.setAttribute("aria-expanded", String(open));
    });
  }

  async function initGlobalSearch() {
    const input = document.getElementById("global-search-input");
    const clearBtn = document.getElementById("global-search-clear");
    const dropdown = document.getElementById("global-search-results");
    if (!input || !dropdown) return;

    let compData = null;
    let projData = null;
    try {
      [compData, projData] = await Promise.all([
        global.ElectronicsData.loadComponentsData(),
        global.ElectronicsData.loadProjectsData()
      ]);
    } catch (_) {
      return;
    }

    const categories = compData.categories || [];
    const allComponents = categories.flatMap((cat) =>
      cat.components.map((c) => ({ ...c, categoryTitle: cat.title }))
    );
    const allProjects = projData.projects || [];

    function renderResults(query) {
      const q = query.trim().toLowerCase();
      if (clearBtn) clearBtn.classList.toggle("visible", q.length > 0);
      if (!q) {
        dropdown.classList.remove("open");
        dropdown.innerHTML = "";
        return;
      }

      const matchedCats = categories.filter((cat) =>
        cat.title.toLowerCase().includes(q) || cat.description.toLowerCase().includes(q)
      ).slice(0, 4);

      const matchedComps = allComponents.filter((c) =>
        c.name.toLowerCase().includes(q) ||
        c.shortIntro.toLowerCase().includes(q) ||
        c.categoryName.toLowerCase().includes(q)
      ).slice(0, 6);

      const matchedProjs = allProjects.filter((p) =>
        p.title.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.categories.some((t) => t.toLowerCase().includes(q)) ||
        p.requiredComponents.some((rc) => rc.toLowerCase().includes(q))
      ).slice(0, 6);

      const matchedCircuits = CIRCUIT_EXAMPLES.filter((ex) =>
        ex.title.toLowerCase().includes(q) || ex.sub.toLowerCase().includes(q)
      ).slice(0, 3);

      let html = "";
      if (matchedComps.length) {
        html += `<div class="search-group-label">Components</div>`;
        html += matchedComps.map((c) => `
          <a class="search-result-item" href="components.html?id=${encodeURIComponent(c.id)}">
            <span class="search-result-badge">Component</span>
            <div>
              <div class="search-result-title">${escapeHTML(c.name)}</div>
              <div class="search-result-sub">${escapeHTML(c.categoryTitle)}</div>
            </div>
          </a>`).join("");
      }
      if (matchedCats.length) {
        html += `<div class="search-group-label">Categories</div>`;
        html += matchedCats.map((cat) => `
          <a class="search-result-item" href="components.html?id=${encodeURIComponent(cat.components[0].id)}">
            <span class="search-result-badge">Category</span>
            <div>
              <div class="search-result-title">${escapeHTML(cat.title)}</div>
              <div class="search-result-sub">${cat.components.length} components</div>
            </div>
          </a>`).join("");
      }
      if (matchedProjs.length) {
        html += `<div class="search-group-label">Projects</div>`;
        html += matchedProjs.map((p) => `
          <a class="search-result-item" href="projects.html?id=${encodeURIComponent(p.id)}">
            <span class="search-result-badge">Project #${p.number}</span>
            <div>
              <div class="search-result-title">${escapeHTML(p.title)}</div>
              <div class="search-result-sub">${escapeHTML(p.difficulty)} • ${escapeHTML(p.estimatedTime)}</div>
            </div>
          </a>`).join("");
      }
      if (matchedCircuits.length) {
        html += `<div class="search-group-label">Circuit Examples</div>`;
        html += matchedCircuits.map((ex) => `
          <a class="search-result-item" href="${ex.url}">
            <span class="search-result-badge">Workbench</span>
            <div>
              <div class="search-result-title">${escapeHTML(ex.title)}</div>
              <div class="search-result-sub">${escapeHTML(ex.sub)}</div>
            </div>
          </a>`).join("");
      }

      if (!html) {
        html = `<div class="search-empty">No matching components, categories, or projects found for "<strong>${escapeHTML(query)}</strong>".</div>`;
      }

      dropdown.innerHTML = html;
      dropdown.classList.add("open");
    }

    input.addEventListener("input", () => renderResults(input.value));
    input.addEventListener("focus", () => {
      if (input.value.trim()) renderResults(input.value);
    });
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        input.value = "";
        renderResults("");
        input.focus();
      });
    }

    document.addEventListener("click", (e) => {
      if (!e.target.closest(".nav-search-wrap")) {
        dropdown.classList.remove("open");
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initMobileNav();
    initTooltips();
    initGlobalSearch();
  });

  global.ElectronicsApp = {
    escapeHTML,
    highlightTerms
  };
})(window);

