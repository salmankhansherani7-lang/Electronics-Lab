/**
 * Electronics Lab - Data Loader
 * Loads components.json and projects.json via fetch() when running on HTTP/HTTPS,
 * with automatic fallback to window.__ELECTRONICS_FALLBACK__ for file:// viewing.
 */
(function (global) {
  let cache = { components: null, projects: null };

  async function loadComponentsData() {
    if (cache.components) return cache.components;
    if (global.location.protocol !== "file:") {
      try {
        const res = await fetch("data/components.json");
        if (res.ok) {
          cache.components = await res.json();
          return cache.components;
        }
      } catch (_) {
        // Fall through to bundled fallback data
      }
    }
    if (global.__ELECTRONICS_FALLBACK__ && global.__ELECTRONICS_FALLBACK__.components) {
      cache.components = global.__ELECTRONICS_FALLBACK__.components;
      return cache.components;
    }
    throw new Error("Unable to load component data.");
  }

  async function loadProjectsData() {
    if (cache.projects) return cache.projects;
    if (global.location.protocol !== "file:") {
      try {
        const res = await fetch("data/projects.json");
        if (res.ok) {
          cache.projects = await res.json();
          return cache.projects;
        }
      } catch (_) {
        // Fall through to bundled fallback data
      }
    }
    if (global.__ELECTRONICS_FALLBACK__ && global.__ELECTRONICS_FALLBACK__.projects) {
      cache.projects = global.__ELECTRONICS_FALLBACK__.projects;
      return cache.projects;
    }
    throw new Error("Unable to load projects data.");
  }

  global.ElectronicsData = {
    loadComponentsData,
    loadProjectsData
  };
})(window);

