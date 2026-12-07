/**
 * Electronics Lab - Local Storage & PNG Export Utilities
 */
(function (global) {
  const STORAGE_KEY = "electronics_lab_saved_circuits_v1";

  function getSavedCircuits() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveCircuit(name, state) {
    const list = getSavedCircuits();
    const cleanName = (name || "Untitled Circuit").trim() || "Untitled Circuit";
    const entry = {
      id: "cir-" + Date.now(),
      name: cleanName,
      updatedAt: new Date().toISOString(),
      data: state
    };
    const existingIdx = list.findIndex((item) => item.name.toLowerCase() === cleanName.toLowerCase());
    if (existingIdx >= 0) {
      list[existingIdx] = entry;
    } else {
      list.unshift(entry);
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    return entry;
  }

  function deleteSavedCircuit(id) {
    const list = getSavedCircuits().filter((item) => item.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }

  function exportSVGAsPNG(svgElement, filename = "electronics-lab-circuit.png") {
    return new Promise((resolve, reject) => {
      try {
        const clone = svgElement.cloneNode(true);
        const rect = svgElement.getBoundingClientRect();
        const width = Math.max(900, Math.round(rect.width || 1100));
        const height = Math.max(600, Math.round(rect.height || 680));

        clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        clone.setAttribute("width", width);
        clone.setAttribute("height", height);

        // Ensure crisp white background inside exported PNG
        const bg = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        bg.setAttribute("x", "0");
        bg.setAttribute("y", "0");
        bg.setAttribute("width", String(width));
        bg.setAttribute("height", String(height));
        bg.setAttribute("fill", "#ffffff");
        clone.insertBefore(bg, clone.firstChild);

        const serializer = new XMLSerializer();
        const svgStr = serializer.serializeToString(clone);
        const svgBlob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
        const url = URL.createObjectURL(svgBlob);

        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          canvas.width = width * 2;
          canvas.height = height * 2;
          const ctx = canvas.getContext("2d");
          ctx.scale(2, 2);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          URL.revokeObjectURL(url);

          canvas.toBlob((pngBlob) => {
            if (!pngBlob) return reject(new Error("PNG creation failed"));
            const dlUrl = URL.createObjectURL(pngBlob);
            const a = document.createElement("a");
            a.href = dlUrl;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(dlUrl), 1000);
            resolve();
          }, "image/png");
        };
        img.onerror = (err) => {
          URL.revokeObjectURL(url);
          reject(err);
        };
        img.src = url;
      } catch (err) {
        reject(err);
      }
    });
  }

  global.CircuitStorage = {
    getSavedCircuits,
    saveCircuit,
    deleteSavedCircuit,
    exportSVGAsPNG
  };
})(window);

