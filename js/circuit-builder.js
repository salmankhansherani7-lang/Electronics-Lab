/**
 * Electronics Lab - Interactive Virtual Circuit Builder
 * SVG-based Workbench with Drag & Drop, Rotation, Zoom/Pan, Wire Routing,
 * Undo/Redo, Live DC Simulation, LocalStorage Save/Load, JSON & PNG Export.
 */
(function (global) {
  const TOOLBOX_GROUPS = [
    {
      label: "Power Supply",
      items: [
        { type: "battery-holder-3v", name: "Double 3V Holder", defaultProps: { cellsInstalled: true } },
        { type: "battery-holder-1v5", name: "Single 1.5V Holder", defaultProps: { cellInstalled: true } },
        { type: "battery-cell", name: "1.5V Battery Cell", defaultProps: {} }
      ]
    },
    {
      label: "LEDs & Resistors",
      items: [
        { type: "red-led", name: "Red LED", defaultProps: {} },
        { type: "green-led", name: "Green LED", defaultProps: {} },
        { type: "white-led", name: "White LED", defaultProps: {} },
        { type: "resistor-1k", name: "1kΩ Resistor", defaultProps: {} }
      ]
    },
    {
      label: "Switching & Sound",
      items: [
        { type: "rocker-switch", name: "Rocker Switch", defaultProps: { closed: true } },
        { type: "buzzer", name: "Piezo Buzzer", defaultProps: { buzzerType: "active" } }
      ]
    },
    {
      label: "Transistors & Sensors",
      items: [
        { type: "transistor", name: "BC754 Transistor", defaultProps: { verifiedMode: "unverified" } },
        { type: "ldr", name: "LDR Light Sensor", defaultProps: { lightLevel: 75 } },
        { type: "touch-sensor", name: "Touch Sensor", defaultProps: { verifiedMode: "unverified", touched: false } }
      ]
    },
    {
      label: "Motors & Output",
      items: [
        { type: "dc-motor", name: "130 DC Motor", defaultProps: {} },
        { type: "fan", name: "4-Blade Fan", defaultProps: {} },
        { type: "bulb-1v5", name: "1.5V DC Bulb", defaultProps: {} },
        { type: "bulb-holder", name: "Bulb Holder", defaultProps: { bulbSeated: true } }
      ]
    },
    {
      label: "Prototyping & Wires",
      items: [
        { type: "breadboard", name: "Mini Breadboard", defaultProps: {} },
        { type: "wire-mm", name: "Male-to-Male Wires", defaultProps: {} },
        { type: "wire-mf", name: "Male-to-Female Wires", defaultProps: {} },
        { type: "wire-ff", name: "Female-to-Female Wires", defaultProps: {} },
        { type: "alligator-clip", name: "Alligator Clips", defaultProps: {} }
      ]
    },
    {
      label: "Electromagnetism",
      items: [
        { type: "iron-nail", name: "Iron Nail", defaultProps: {} },
        { type: "copper-wire", name: "Copper Wire", defaultProps: {} },
        { type: "paperclips", name: "Paperclips", defaultProps: {} }
      ]
    }
  ];

  const WIRE_COLORS = [
    { name: "Blue", hex: "#0866d9" },
    { name: "Red (+)", hex: "#dc2626" },
    { name: "Black (-)", hex: "#1e293b" },
    { name: "Green", hex: "#16a34a" },
    { name: "Amber", hex: "#d97706" },
    { name: "Purple", hex: "#7c3aed" }
  ];

  const TOOL_MAP = new Map();
  TOOLBOX_GROUPS.forEach((g) => g.items.forEach((it) => TOOL_MAP.set(it.type, it)));

  // Workbench State
  let components = [];
  let wires = [];
  let selectedCompId = null;
  let selectedWireId = null;
  let activeWireColor = "#0866d9";
  let wiringStart = null; // { compId, portId, x, y }
  let cursorWorld = { x: 0, y: 0 };

  let zoom = 1;
  let pan = { x: 0, y: 0 };

  let isRunning = false;
  let simResult = null;
  let nextId = 1;

  // History for Undo / Redo
  const undoStack = [];
  const redoStack = [];

  // Dragging state
  let dragState = null; // { kind: 'comp'|'pan', compId, startX, startY, origX, origY, moved }

  function cloneState() {
    return JSON.stringify({ components, wires, nextId });
  }

  function pushUndo() {
    undoStack.push(cloneState());
    if (undoStack.length > 50) undoStack.shift();
    redoStack.length = 0;
    updateToolbarButtons();
  }

  function restoreSnapshot(snapStr) {
    const snap = JSON.parse(snapStr);
    components = snap.components || [];
    wires = snap.wires || [];
    nextId = snap.nextId || 1;
    selectedCompId = null;
    selectedWireId = null;
    wiringStart = null;
    if (isRunning) runSimulation();
    renderAll();
  }

  function undo() {
    if (!undoStack.length) return;
    redoStack.push(cloneState());
    restoreSnapshot(undoStack.pop());
    updateToolbarButtons();
  }

  function redo() {
    if (!redoStack.length) return;
    undoStack.push(cloneState());
    restoreSnapshot(redoStack.pop());
    updateToolbarButtons();
  }

  function getPortDefinitions(comp) {
    switch (comp.type) {
      case "battery-holder-3v":
      case "battery-holder-1v5":
      case "battery-cell":
        return [
          { id: "pos", label: "+", dx: 54, dy: -16, polarity: "+" },
          { id: "neg", label: "-", dx: 54, dy: 16, polarity: "-" }
        ];
      case "red-led":
      case "green-led":
      case "white-led":
        return [
          { id: "anode", label: "+", dx: -16, dy: 34, polarity: "+" },
          { id: "cathode", label: "-", dx: 16, dy: 34, polarity: "-" }
        ];
      case "resistor-1k":
      case "ldr":
      case "bulb-1v5":
      case "bulb-holder":
      case "rocker-switch":
      case "copper-wire":
      case "wire-mm":
      case "wire-mf":
      case "wire-ff":
      case "alligator-clip":
        return [
          { id: "t1", label: "1", dx: -44, dy: 0 },
          { id: "t2", label: "2", dx: 44, dy: 0 }
        ];
      case "dc-motor":
        return [
          { id: "pos", label: "+", dx: -48, dy: -14, polarity: "+" },
          { id: "neg", label: "-", dx: -48, dy: 14, polarity: "-" }
        ];
      case "buzzer":
        return [
          { id: "pos", label: "+", dx: -16, dy: 38, polarity: "+" },
          { id: "neg", label: "-", dx: 16, dy: 38, polarity: "-" }
        ];
      case "transistor":
      case "touch-sensor":
        return [
          { id: "p1", label: "P1", dx: -24, dy: 36 },
          { id: "p2", label: "P2", dx: 0, dy: 36 },
          { id: "p3", label: "P3", dx: 24, dy: 36 }
        ];
      case "breadboard": {
        // 8 columns, top strip (2 accessible holes per col sharing busGroup 'T0'..'T7'), bottom strip ('B0'..'B7')
        const ports = [];
        for (let col = 0; col < 8; col++) {
          const x = -70 + col * 20;
          ports.push({ id: `t${col}a`, label: `T${col + 1}`, dx: x, dy: -36, busGroup: `T${col}` });
          ports.push({ id: `t${col}b`, label: `T${col + 1}`, dx: x, dy: -16, busGroup: `T${col}` });
          ports.push({ id: `b${col}a`, label: `B${col + 1}`, dx: x, dy: 16, busGroup: `B${col}` });
          ports.push({ id: `b${col}b`, label: `B${col + 1}`, dx: x, dy: 36, busGroup: `B${col}` });
        }
        return ports;
      }
      default:
        // fan, iron-nail, paperclips (mechanical/magnetic demo parts)
        return [];
    }
  }

  function getPortWorldCoords(comp, port) {
    const rad = ((comp.rotation || 0) * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    return {
      x: comp.x + port.dx * cos - port.dy * sin,
      y: comp.y + port.dx * sin + port.dy * cos
    };
  }

  function getComponentBox(comp) {
    if (comp.type === "breadboard") return { x: -95, y: -56, w: 190, h: 112 };
    if (["battery-holder-3v", "battery-holder-1v5", "battery-cell", "dc-motor"].includes(comp.type)) {
      return { x: -58, y: -40, w: 116, h: 80 };
    }
    return { x: -50, y: -44, w: 100, h: 88 };
  }

  function renderToolbox(filter = "") {
    const container = document.getElementById("cb-toolbox-groups");
    if (!container) return;
    const q = filter.trim().toLowerCase();

    container.innerHTML = TOOLBOX_GROUPS.map((g) => {
      const items = g.items.filter((it) => !q || it.name.toLowerCase().includes(q) || g.label.toLowerCase().includes(q));
      if (!items.length) return "";
      return `
        <div class="cb-toolbox-group">
          <div class="cb-toolbox-group-label">${g.label}</div>
          <div class="cb-toolbox-grid">
            ${items.map((it) => `
              <div class="cb-tool-item" draggable="true" data-tool-type="${it.type}" title="Drag onto canvas or click to add">
                ${renderToolThumbnail(it.type)}
                <span class="cb-tool-name">${it.name}</span>
              </div>`).join("")}
          </div>
        </div>`;
    }).join("");
  }

  function renderToolThumbnail(type) {
    const previews = {
      "battery-holder-3v": `<svg viewBox="0 0 44 34"><rect x="4" y="4" width="30" height="26" rx="4" fill="#1e293b"/><rect x="7" y="7" width="24" height="9" rx="2" fill="#0866d9"/><rect x="7" y="18" width="24" height="9" rx="2" fill="#0866d9"/><line x1="34" y1="11" x2="42" y2="11" stroke="#dc2626" stroke-width="2.5"/><line x1="34" y1="23" x2="42" y2="23" stroke="#1e293b" stroke-width="2.5"/></svg>`,
      "battery-holder-1v5": `<svg viewBox="0 0 44 34"><rect x="4" y="8" width="30" height="18" rx="4" fill="#1e293b"/><rect x="7" y="11" width="24" height="12" rx="2" fill="#0866d9"/><line x1="34" y1="13" x2="42" y2="13" stroke="#dc2626" stroke-width="2.5"/><line x1="34" y1="21" x2="42" y2="21" stroke="#1e293b" stroke-width="2.5"/></svg>`,
      "battery-cell": `<svg viewBox="0 0 44 34"><rect x="5" y="9" width="28" height="16" rx="3" fill="#102a56"/><rect x="19" y="9" width="14" height="16" rx="2" fill="#0866d9"/><rect x="33" y="13" width="4" height="8" rx="1" fill="#94a3b8"/></svg>`,
      "red-led": `<svg viewBox="0 0 44 34"><path d="M14 20 L14 12 A8 8 0 0 1 30 12 L30 20 Z" fill="#dc2626"/><line x1="18" y1="20" x2="18" y2="31" stroke="#64748b" stroke-width="2.5"/><line x1="26" y1="20" x2="26" y2="29" stroke="#64748b" stroke-width="2.5"/></svg>`,
      "green-led": `<svg viewBox="0 0 44 34"><path d="M14 20 L14 12 A8 8 0 0 1 30 12 L30 20 Z" fill="#16a34a"/><line x1="18" y1="20" x2="18" y2="31" stroke="#64748b" stroke-width="2.5"/><line x1="26" y1="20" x2="26" y2="29" stroke="#64748b" stroke-width="2.5"/></svg>`,
      "white-led": `<svg viewBox="0 0 44 34"><path d="M14 20 L14 12 A8 8 0 0 1 30 12 L30 20 Z" fill="#f1f5f9" stroke="#0866d9" stroke-width="1.5"/><circle cx="22" cy="13" r="3" fill="#facc15"/><line x1="18" y1="20" x2="18" y2="31" stroke="#64748b" stroke-width="2.5"/><line x1="26" y1="20" x2="26" y2="29" stroke="#64748b" stroke-width="2.5"/></svg>`,
      "resistor-1k": `<svg viewBox="0 0 44 34"><line x1="2" y1="17" x2="42" y2="17" stroke="#64748b" stroke-width="2.5"/><rect x="10" y="10" width="24" height="14" rx="4" fill="#e6cfa3" stroke="#9a7b4f"/><rect x="14" y="10" width="3" height="14" fill="#78350f"/><rect x="19" y="10" width="3" height="14" fill="#111827"/><rect x="24" y="10" width="3" height="14" fill="#dc2626"/></svg>`,
      "rocker-switch": `<svg viewBox="0 0 44 34"><rect x="8" y="6" width="28" height="18" rx="3" fill="#1e293b"/><text x="15" y="19" font-size="9" fill="#fff" font-weight="700">I O</text><line x1="16" y1="24" x2="16" y2="31" stroke="#f59e0b" stroke-width="3"/><line x1="28" y1="24" x2="28" y2="31" stroke="#f59e0b" stroke-width="3"/></svg>`,
      "buzzer": `<svg viewBox="0 0 44 34"><circle cx="22" cy="14" r="11" fill="#1e293b" stroke="#0866d9" stroke-width="1.5"/><circle cx="22" cy="14" r="3" fill="#64748b"/><line x1="17" y1="25" x2="17" y2="32" stroke="#64748b" stroke-width="2.5"/><line x1="27" y1="25" x2="27" y2="31" stroke="#64748b" stroke-width="2.5"/></svg>`,
      "transistor": `<svg viewBox="0 0 44 34"><rect x="12" y="6" width="20" height="15" rx="3" fill="#1e293b"/><line x1="16" y1="21" x2="16" y2="31" stroke="#64748b" stroke-width="2"/><line x1="22" y1="21" x2="22" y2="31" stroke="#64748b" stroke-width="2"/><line x1="28" y1="21" x2="28" y2="31" stroke="#64748b" stroke-width="2"/></svg>`,
      "ldr": `<svg viewBox="0 0 44 34"><ellipse cx="22" cy="13" rx="12" ry="8" fill="#fef3c7" stroke="#b45309" stroke-width="1.5"/><path d="M14 13 Q18 9,22 13 T30 13" fill="none" stroke="#dc2626" stroke-width="2"/><line x1="17" y1="21" x2="17" y2="31" stroke="#64748b" stroke-width="2"/><line x1="27" y1="21" x2="27" y2="31" stroke="#64748b" stroke-width="2"/></svg>`,
      "touch-sensor": `<svg viewBox="0 0 44 34"><rect x="8" y="4" width="28" height="22" rx="4" fill="#0866d9"/><circle cx="22" cy="14" r="6" fill="#eaf3ff"/><line x1="15" y1="26" x2="15" y2="32" stroke="#f59e0b" stroke-width="2"/><line x1="22" y1="26" x2="22" y2="32" stroke="#f59e0b" stroke-width="2"/><line x1="29" y1="26" x2="29" y2="32" stroke="#f59e0b" stroke-width="2"/></svg>`,
      "dc-motor": `<svg viewBox="0 0 44 34"><rect x="8" y="8" width="24" height="18" rx="3" fill="#cbd5e1" stroke="#475569"/><rect x="4" y="9" width="5" height="16" fill="#0866d9"/><line x1="32" y1="17" x2="41" y2="17" stroke="#64748b" stroke-width="3"/></svg>`,
      "fan": `<svg viewBox="0 0 44 34"><ellipse cx="22" cy="8" rx="4" ry="7" fill="#3b8ef3"/><ellipse cx="22" cy="26" rx="4" ry="7" fill="#3b8ef3"/><ellipse cx="13" cy="17" rx="7" ry="4" fill="#3b8ef3"/><ellipse cx="31" cy="17" rx="7" ry="4" fill="#3b8ef3"/><circle cx="22" cy="17" r="3.5" fill="#0866d9"/></svg>`,
      "bulb-1v5": `<svg viewBox="0 0 44 34"><circle cx="22" cy="13" r="9" fill="#fef9c3" stroke="#ca8a04" stroke-width="1.5"/><rect x="17" y="21" width="10" height="8" rx="2" fill="#94a3b8"/></svg>`,
      "bulb-holder": `<svg viewBox="0 0 44 34"><ellipse cx="22" cy="24" rx="16" ry="6" fill="#0866d9"/><rect x="15" y="10" width="14" height="12" rx="2" fill="#e2e8f0" stroke="#475569"/></svg>`,
      "breadboard": `<svg viewBox="0 0 44 34"><rect x="4" y="4" width="36" height="26" rx="3" fill="#f8fafc" stroke="#0866d9" stroke-width="1.5"/><line x1="6" y1="17" x2="38" y2="17" stroke="#cbd5e1" stroke-width="2"/></svg>`,
      "wire-mm": `<svg viewBox="0 0 44 34"><path d="M8 17 C16 6, 28 28, 36 17" fill="none" stroke="#0866d9" stroke-width="3"/><line x1="3" y1="17" x2="8" y2="17" stroke="#64748b" stroke-width="2"/><line x1="36" y1="17" x2="41" y2="17" stroke="#64748b" stroke-width="2"/></svg>`,
      "wire-mf": `<svg viewBox="0 0 44 34"><path d="M8 17 C16 6, 28 28, 34 17" fill="none" stroke="#dc2626" stroke-width="3"/><line x1="3" y1="17" x2="8" y2="17" stroke="#64748b" stroke-width="2"/><rect x="33" y="14" width="7" height="6" fill="#1e293b"/></svg>`,
      "wire-ff": `<svg viewBox="0 0 44 34"><path d="M10 17 C18 6, 26 28, 34 17" fill="none" stroke="#16a34a" stroke-width="3"/><rect x="4" y="14" width="7" height="6" fill="#1e293b"/><rect x="33" y="14" width="7" height="6" fill="#1e293b"/></svg>`,
      "alligator-clip": `<svg viewBox="0 0 44 34"><path d="M12 17 L32 17" stroke="#dc2626" stroke-width="3"/><polygon points="5,13 13,15 13,19 5,21" fill="#94a3b8"/><polygon points="39,13 31,15 31,19 39,21" fill="#94a3b8"/></svg>`,
      "iron-nail": `<svg viewBox="0 0 44 34"><rect x="6" y="11" width="4" height="12" fill="#475569"/><polygon points="10,15 36,15 40,17 36,19 10,19" fill="#94a3b8"/></svg>`,
      "copper-wire": `<svg viewBox="0 0 44 34"><circle cx="22" cy="17" r="10" fill="none" stroke="#d97706" stroke-width="4"/></svg>`,
      "paperclips": `<svg viewBox="0 0 44 34"><path d="M10 14 L30 14 A4 4 0 0 1 30 22 L14 22 A3 3 0 0 1 14 16 L26 16" fill="none" stroke="#475569" stroke-width="2.5"/></svg>`
    };
    return previews[type] || "";
  }

  function renderComponentVisual(comp, simState) {
    const p = comp.props || {};
    const r = simState || {};
    switch (comp.type) {
      case "battery-holder-3v":
        return `
          <rect x="-46" y="-32" width="90" height="64" rx="8" fill="#1e293b" stroke="#0f172a" stroke-width="2"/>
          <rect x="-38" y="-24" width="72" height="20" rx="4" fill="${p.cellsInstalled !== false ? "#0866d9" : "#334155"}"/>
          <rect x="-38" y="4" width="72" height="20" rx="4" fill="${p.cellsInstalled !== false ? "#0866d9" : "#334155"}"/>
          <text x="-2" y="-10" text-anchor="middle" font-size="9" font-weight="800" fill="#fff">1.5V</text>
          <text x="-2" y="18" text-anchor="middle" font-size="9" font-weight="800" fill="#fff">1.5V</text>
          <line x1="44" y1="-16" x2="54" y2="-16" stroke="#dc2626" stroke-width="3.5"/>
          <line x1="44" y1="16" x2="54" y2="16" stroke="#1e293b" stroke-width="3.5"/>
          <text x="39" y="-20" font-size="10" font-weight="800" fill="#fca5a5">+</text>
          <text x="39" y="25" font-size="11" font-weight="800" fill="#cbd5e1">-</text>`;
      case "battery-holder-1v5":
        return `
          <rect x="-46" y="-24" width="90" height="48" rx="8" fill="#1e293b" stroke="#0f172a" stroke-width="2"/>
          <rect x="-38" y="-15" width="72" height="30" rx="4" fill="${p.cellInstalled !== false ? "#0866d9" : "#334155"}"/>
          <text x="-2" y="4" text-anchor="middle" font-size="10" font-weight="800" fill="#fff">1.5V CELL</text>
          <line x1="44" y1="-16" x2="54" y2="-16" stroke="#dc2626" stroke-width="3.5"/>
          <line x1="44" y1="16" x2="54" y2="16" stroke="#1e293b" stroke-width="3.5"/>`;
      case "battery-cell":
        return `
          <rect x="-46" y="-20" width="84" height="40" rx="6" fill="#102a56" stroke="#0f172a" stroke-width="1.8"/>
          <rect x="-4" y="-20" width="42" height="40" rx="4" fill="#0866d9"/>
          <rect x="38" y="-10" width="8" height="20" rx="2" fill="#cbd5e1"/>
          <text x="-18" y="4" text-anchor="middle" font-size="10" font-weight="800" fill="#fff">1.5V</text>
          <line x1="46" y1="-16" x2="54" y2="-16" stroke="#dc2626" stroke-width="3"/>
          <line x1="-46" y1="16" x2="54" y2="16" stroke="#1e293b" stroke-width="2.5" opacity="0.6"/>`;
      case "red-led":
      case "green-led":
      case "white-led": {
        const colors = {
          "red-led": { base: "#dc2626", glow: "#ff4d4d", halo: "rgba(239,68,68,0.45)" },
          "green-led": { base: "#16a34a", glow: "#4ade80", halo: "rgba(34,197,94,0.45)" },
          "white-led": { base: "#e2e8f0", glow: "#ffffff", halo: "rgba(250,204,21,0.5)" }
        }[comp.type];
        const lit = Boolean(isRunning && r.on);
        return `
          ${lit ? `<circle cx="0" cy="-10" r="${26 + (r.brightness || 0.5) * 14}" fill="${colors.halo}"/>` : ""}
          <line x1="-16" y1="12" x2="-16" y2="34" stroke="#64748b" stroke-width="3.5"/>
          <line x1="16" y1="12" x2="16" y2="34" stroke="#475569" stroke-width="3.5"/>
          <path d="M-18 8 L-18 -12 A18 18 0 0 1 18 -12 L18 8 Z" fill="${lit ? colors.glow : colors.base}" stroke="#102a56" stroke-width="2"/>
          <rect x="-21" y="8" width="42" height="7" rx="2" fill="${colors.base}" stroke="#102a56" stroke-width="1.5"/>
          ${comp.type === "white-led" ? `<circle cx="0" cy="-10" r="6" fill="#facc15"/>` : ""}
          <text x="-24" y="28" font-size="10" font-weight="800" fill="#dc2626">+</text>
          <text x="22" y="28" font-size="11" font-weight="800" fill="#102a56">-</text>`;
      }
      case "resistor-1k":
        return `
          <line x1="-44" y1="0" x2="44" y2="0" stroke="#64748b" stroke-width="3.5"/>
          <rect x="-26" y="-11" width="52" height="22" rx="6" fill="#e6cfa3" stroke="#9a7b4f" stroke-width="1.8"/>
          <rect x="-18" y="-11" width="5" height="22" fill="#78350f"/>
          <rect x="-8" y="-11" width="5" height="22" fill="#111827"/>
          <rect x="2" y="-11" width="5" height="22" fill="#dc2626"/>
          <rect x="14" y="-11" width="5" height="22" fill="#eab308"/>`;
      case "rocker-switch":
        return `
          <line x1="-44" y1="0" x2="-24" y2="0" stroke="#f59e0b" stroke-width="3.5"/>
          <line x1="24" y1="0" x2="44" y2="0" stroke="#f59e0b" stroke-width="3.5"/>
          <rect x="-26" y="-20" width="52" height="40" rx="6" fill="#1e293b" stroke="#0f172a" stroke-width="2"/>
          <rect x="-18" y="-13" width="36" height="26" rx="4" fill="${p.closed ? "#0f9d58" : "#475569"}"/>
          <text x="0" y="4" text-anchor="middle" font-size="10" font-weight="800" fill="#fff">${p.closed ? "ON (I)" : "OFF (O)"}</text>`;
      case "buzzer": {
        const sounding = Boolean(isRunning && r.sounding);
        return `
          ${sounding ? `<circle cx="0" cy="-6" r="34" fill="none" stroke="#0866d9" stroke-width="2.5" class="buzzer-wave"/>` : ""}
          <line x1="-16" y1="18" x2="-16" y2="38" stroke="#64748b" stroke-width="3"/>
          <line x1="16" y1="18" x2="16" y2="38" stroke="#64748b" stroke-width="3"/>
          <circle cx="0" cy="-6" r="24" fill="#1e293b" stroke="#0866d9" stroke-width="2.2"/>
          <circle cx="0" cy="-6" r="6" fill="#0f172a" stroke="#64748b" stroke-width="1.5"/>
          <text x="-13" y="-13" font-size="11" font-weight="800" fill="#fff">+</text>
          <text x="-24" y="34" font-size="10" font-weight="800" fill="#dc2626">+</text>
          <text x="21" y="34" font-size="11" font-weight="800" fill="#102a56">-</text>`;
      }
      case "transistor":
        return `
          <rect x="-24" y="-26" width="48" height="34" rx="5" fill="#1e293b" stroke="#0f172a" stroke-width="1.8"/>
          <text x="0" y="-6" text-anchor="middle" font-size="9" font-weight="800" fill="#fff">BC754?</text>
          <line x1="-24" y1="8" x2="-24" y2="36" stroke="#64748b" stroke-width="3"/>
          <line x1="0" y1="8" x2="0" y2="36" stroke="#64748b" stroke-width="3"/>
          <line x1="24" y1="8" x2="24" y2="36" stroke="#64748b" stroke-width="3"/>`;
      case "ldr":
        return `
          <line x1="-44" y1="0" x2="-22" y2="0" stroke="#64748b" stroke-width="3"/>
          <line x1="22" y1="0" x2="44" y2="0" stroke="#64748b" stroke-width="3"/>
          <ellipse cx="0" cy="0" rx="22" ry="16" fill="#fef3c7" stroke="#b45309" stroke-width="2"/>
          <path d="M-13 0 Q-7 -8,0 0 T13 0" fill="none" stroke="#dc2626" stroke-width="2.5"/>
          <text x="0" y="-22" text-anchor="middle" font-size="8.5" font-weight="700" fill="#92400e">☀ ${p.lightLevel ?? 75}%</text>`;
      case "touch-sensor":
        return `
          <rect x="-32" y="-28" width="64" height="44" rx="6" fill="${p.touched ? "#0f9d58" : "#0866d9"}" stroke="#102a56" stroke-width="2"/>
          <circle cx="0" cy="-6" r="12" fill="#eaf3ff" stroke="#fff" stroke-width="1.5"/>
          <line x1="-24" y1="16" x2="-24" y2="36" stroke="#f59e0b" stroke-width="3"/>
          <line x1="0" y1="16" x2="0" y2="36" stroke="#f59e0b" stroke-width="3"/>
          <line x1="24" y1="16" x2="24" y2="36" stroke="#f59e0b" stroke-width="3"/>`;
      case "dc-motor": {
        const spinClass = isRunning && r.spinning ? (r.dir === "ccw" ? "spin-ccw" : "spin-cw") : "";
        return `
          <line x1="-48" y1="-14" x2="-34" y2="-14" stroke="#f59e0b" stroke-width="3.5"/>
          <line x1="-48" y1="14" x2="-34" y2="14" stroke="#f59e0b" stroke-width="3.5"/>
          <rect x="-34" y="-24" width="66" height="48" rx="6" fill="#cbd5e1" stroke="#475569" stroke-width="2"/>
          <rect x="-34" y="-24" width="12" height="48" rx="3" fill="#0866d9"/>
          <line x1="32" y1="0" x2="52" y2="0" stroke="#64748b" stroke-width="5" stroke-linecap="round"/>
          <g transform="translate(52,0)">
            <g class="${spinClass}">
              <line x1="0" y1="-9" x2="0" y2="9" stroke="#0866d9" stroke-width="3" stroke-linecap="round"/>
              <line x1="-9" y1="0" x2="9" y2="0" stroke="#0866d9" stroke-width="3" stroke-linecap="round"/>
            </g>
          </g>
          <text x="-4" y="4" text-anchor="middle" font-size="9" font-weight="800" fill="#102a56">130 DC</text>`;
      }
      case "fan": {
        const spinClass = isRunning && r.spinning ? (r.dir === "ccw" ? "spin-ccw" : "spin-cw") : "";
        return `
          <g class="${spinClass}">
            <ellipse cx="0" cy="-20" rx="7" ry="16" fill="#3b8ef3" stroke="#0866d9" stroke-width="1.5"/>
            <ellipse cx="0" cy="20" rx="7" ry="16" fill="#3b8ef3" stroke="#0866d9" stroke-width="1.5"/>
            <ellipse cx="-20" cy="0" rx="16" ry="7" fill="#3b8ef3" stroke="#0866d9" stroke-width="1.5"/>
            <ellipse cx="20" cy="0" rx="16" ry="7" fill="#3b8ef3" stroke="#0866d9" stroke-width="1.5"/>
            <circle cx="0" cy="0" r="8" fill="#0866d9"/>
            <circle cx="0" cy="0" r="3" fill="#fff"/>
          </g>`;
      }
      case "bulb-1v5":
      case "bulb-holder": {
        const lit = Boolean(isRunning && r.on);
        const seated = comp.type === "bulb-1v5" || p.bulbSeated !== false;
        return `
          <line x1="-44" y1="0" x2="-22" y2="0" stroke="#64748b" stroke-width="3"/>
          <line x1="22" y1="0" x2="44" y2="0" stroke="#64748b" stroke-width="3"/>
          ${comp.type === "bulb-holder" ? `<ellipse cx="0" cy="14" rx="28" ry="10" fill="#0866d9" stroke="#102a56" stroke-width="1.5"/>` : ""}
          ${lit ? `<circle cx="0" cy="-6" r="30" fill="rgba(250, 204, 21, 0.48)"/>` : ""}
          ${seated ? `<circle cx="0" cy="-6" r="18" fill="${lit ? "#fde047" : "#fef9c3"}" stroke="#ca8a04" stroke-width="2"/>
          <path d="M-7 4 L-3 -10 Q0 -14, 3 -10 L7 4" fill="none" stroke="#b45309" stroke-width="2"/>` : `<text x="0" y="0" text-anchor="middle" font-size="9" fill="#fff">Empty</text>`}`;
      }
      case "breadboard": {
        let strips = "";
        for (let col = 0; col < 8; col++) {
          const x = -70 + col * 20;
          strips += `<rect x="${x - 6}" y="-42" width="12" height="32" rx="3" fill="#eaf3ff" stroke="#cde0fa"/>`;
          strips += `<rect x="${x - 6}" y="10" width="12" height="32" rx="3" fill="#eaf3ff" stroke="#cde0fa"/>`;
        }
        return `
          <rect x="-90" y="-50" width="180" height="100" rx="8" fill="#ffffff" stroke="#0866d9" stroke-width="2"/>
          <rect x="-82" y="-3" width="164" height="6" rx="2" fill="#e2e8f0"/>
          ${strips}`;
      }
      case "wire-mm":
      case "wire-mf":
      case "wire-ff":
      case "alligator-clip": {
        const wCol = comp.type === "wire-mf" ? "#dc2626" : comp.type === "wire-ff" ? "#16a34a" : comp.type === "alligator-clip" ? "#d97706" : "#0866d9";
        return `
          <path d="M-44 0 C-18 -20, 18 20, 44 0" fill="none" stroke="${wCol}" stroke-width="4.5" stroke-linecap="round"/>`;
      }
      case "iron-nail": {
        const mag = Boolean(isRunning && r.magnetized);
        return `
          ${mag ? `<ellipse cx="0" cy="0" rx="46" ry="24" fill="none" stroke="#0866d9" stroke-width="1.5" stroke-dasharray="4 3"/>` : ""}
          <rect x="-38" y="-12" width="8" height="24" rx="2" fill="#475569"/>
          <polygon points="-30,-5 32,-5 42,0 32,5 -30,5" fill="#94a3b8" stroke="#334155" stroke-width="1.5"/>`;
      }
      case "copper-wire": {
        const hot = Boolean(isRunning && r.energized);
        return `
          <line x1="-44" y1="0" x2="-24" y2="0" stroke="#d97706" stroke-width="3.5"/>
          <line x1="24" y1="0" x2="44" y2="0" stroke="#d97706" stroke-width="3.5"/>
          <circle cx="0" cy="0" r="22" fill="none" stroke="${hot ? "#ef4444" : "#d97706"}" stroke-width="7"/>
          <circle cx="0" cy="0" r="14" fill="none" stroke="#f59e0b" stroke-width="2" stroke-dasharray="5 3"/>`;
      }
      case "paperclips": {
        const attr = Boolean(isRunning && r.attracted);
        return `
          <g transform="${attr ? "translate(0,-6) scale(1.08)" : ""}">
            <path d="M-24 -6 L10 -6 A7 7 0 0 1 10 8 L-16 8 A5 5 0 0 1 -16 -2 L6 -2" fill="none" stroke="${attr ? "#0866d9" : "#475569"}" stroke-width="3" stroke-linecap="round"/>
            <path d="M-6 12 L22 12 A6 6 0 0 1 22 22 L0 22" fill="none" stroke="${attr ? "#0866d9" : "#64748b"}" stroke-width="2.8" stroke-linecap="round"/>
          </g>`;
      }
      default:
        return `<rect x="-20" y="-20" width="40" height="40" rx="6" fill="#eaf3ff" stroke="#0866d9"/>`;
    }
  }

  function renderAll() {
    const svg = document.getElementById("circuit-svg");
    const viewport = document.getElementById("cb-viewport");
    const wiresLayer = document.getElementById("cb-wires-layer");
    const compsLayer = document.getElementById("cb-components-layer");
    const previewLayer = document.getElementById("cb-wire-preview-layer");
    if (!svg || !viewport) return;

    viewport.setAttribute("transform", `translate(${pan.x}, ${pan.y}) scale(${zoom})`);
    const zoomPill = document.getElementById("cb-zoom-pill");
    if (zoomPill) zoomPill.textContent = `Zoom: ${Math.round(zoom * 100)}%`;

    // Render Wires
    wiresLayer.innerHTML = wires.map((w) => {
      const c1 = components.find((c) => c.id === w.fromComp);
      const c2 = components.find((c) => c.id === w.toComp);
      if (!c1 || !c2) return "";
      const p1 = getPortDefinitions(c1).find((p) => p.id === w.fromPort);
      const p2 = getPortDefinitions(c2).find((p) => p.id === w.toPort);
      if (!p1 || !p2) return "";
      const pt1 = getPortWorldCoords(c1, p1);
      const pt2 = getPortWorldCoords(c2, p2);
      const midX = (pt1.x + pt2.x) / 2;
      const d = `M ${pt1.x} ${pt1.y} C ${midX} ${pt1.y}, ${midX} ${pt2.y}, ${pt2.x} ${pt2.y}`;
      const isSel = w.id === selectedWireId;
      const strokeColor = (isRunning && simResult?.shortCircuit) ? "#dc2626" : (w.color || "#0866d9");
      return `
        <g data-wire-id="${w.id}">
          ${isSel ? `<path d="${d}" class="svg-wire-selected"/>` : ""}
          <path d="${d}" class="svg-wire-path" stroke="${strokeColor}" stroke-width="3.5"/>
          <path d="${d}" class="svg-wire-hit"/>
        </g>`;
    }).join("");

    // Render Wire Rubberband Preview
    if (wiringStart) {
      const midX = (wiringStart.x + cursorWorld.x) / 2;
      const d = `M ${wiringStart.x} ${wiringStart.y} C ${midX} ${wiringStart.y}, ${midX} ${cursorWorld.y}, ${cursorWorld.x} ${cursorWorld.y}`;
      previewLayer.innerHTML = `<path d="${d}" fill="none" stroke="${activeWireColor}" stroke-width="3" stroke-dasharray="6 4"/>`;
    } else {
      previewLayer.innerHTML = "";
    }

    // Render Components
    compsLayer.innerHTML = components.map((c) => {
      const isSel = c.id === selectedCompId;
      const box = getComponentBox(c);
      const ports = getPortDefinitions(c);
      const simState = simResult?.compResults?.[c.id];
      const portsSVG = ports.map((pt) => {
        const isStart = wiringStart && wiringStart.compId === c.id && wiringStart.portId === pt.id;
        return `
          <g class="svg-terminal-group ${isStart ? "active-start" : ""}" data-comp-id="${c.id}" data-port-id="${pt.id}">
            <circle cx="${pt.dx}" cy="${pt.dy}" r="9" class="svg-terminal-hit"/>
            <circle cx="${pt.dx}" cy="${pt.dy}" r="4.5" class="svg-terminal-ring"/>
          </g>`;
      }).join("");

      return `
        <g class="svg-comp-group" data-comp-id="${c.id}" transform="translate(${c.x}, ${c.y}) rotate(${c.rotation || 0})">
          ${isSel ? `<rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" class="svg-comp-selection"/>` : ""}
          ${renderComponentVisual(c, simState)}
          ${portsSVG}
          <text x="0" y="${box.y + box.h + 14}" text-anchor="middle" font-size="11" font-weight="700" fill="#102a56" transform="rotate(${-(c.rotation || 0)})">${global.ElectronicsApp.escapeHTML(c.label)}</text>
        </g>`;
    }).join("");

    renderInspector();
    updateToolbarButtons();
  }

  function renderInspector() {
    const propEl = document.getElementById("cb-properties-body");
    const statusEl = document.getElementById("cb-simulation-status");
    const esc = global.ElectronicsApp.escapeHTML;

    if (propEl) {
      const comp = components.find((c) => c.id === selectedCompId);
      const wire = wires.find((w) => w.id === selectedWireId);

      if (comp) {
        const p = comp.props || {};
        const simState = simResult?.compResults?.[comp.id];
        let extraControls = "";

        if (comp.type === "rocker-switch") {
          extraControls = `
            <div class="cb-prop-row">
              <span>Switch State</span>
              <button type="button" class="cb-btn cb-btn-primary" id="prop-toggle-switch">
                ${p.closed ? "ON (Closed)" : "OFF (Open)"} — Toggle
              </button>
            </div>`;
        } else if (comp.type === "ldr") {
          extraControls = `
            <div class="cb-prop-row" style="flex-direction:column;align-items:stretch;">
              <div style="display:flex;justify-content:space-between;">
                <span>Simulated Light Level</span>
                <strong>${p.lightLevel ?? 75}%</strong>
              </div>
              <input type="range" min="0" max="100" value="${p.lightLevel ?? 75}" id="prop-ldr-slider"/>
              <small style="color:#5a6a85;">Resistance: ~${global.CircuitSimulator.ldrResistanceFromLight(p.lightLevel)} Ω</small>
            </div>`;
        } else if (comp.type === "buzzer") {
          extraControls = `
            <div class="cb-prop-row">
              <span>Buzzer Type</span>
              <select id="prop-buzzer-type">
                <option value="active" ${(p.buzzerType || "active") === "active" ? "selected" : ""}>Active (DC Tone)</option>
                <option value="passive" ${p.buzzerType === "passive" ? "selected" : ""}>Passive (Needs AC/PWM)</option>
              </select>
            </div>`;
        } else if (comp.type === "battery-holder-1v5") {
          extraControls = `
            <div class="cb-prop-row">
              <span>1.5V Cell Installed</span>
              <input type="checkbox" id="prop-cell-installed" ${p.cellInstalled !== false ? "checked" : ""}/>
            </div>`;
        } else if (comp.type === "battery-holder-3v") {
          extraControls = `
            <div class="cb-prop-row">
              <span>2×1.5V Cells Installed</span>
              <input type="checkbox" id="prop-cells-installed" ${p.cellsInstalled !== false ? "checked" : ""}/>
            </div>`;
        } else if (comp.type === "bulb-holder") {
          extraControls = `
            <div class="cb-prop-row">
              <span>1.5V Bulb Seated</span>
              <input type="checkbox" id="prop-bulb-seated" ${p.bulbSeated !== false ? "checked" : ""}/>
            </div>`;
        } else if (comp.type === "transistor") {
          extraControls = `
            <div class="cb-prop-row" style="flex-direction:column;align-items:stretch;">
              <span>Pinout Verification Mode</span>
              <select id="prop-transistor-mode">
                <option value="unverified" ${(p.verifiedMode || "unverified") === "unverified" ? "selected" : ""}>Unverified (Inspect BC754 First)</option>
                <option value="verified-npn-cbe" ${p.verifiedMode === "verified-npn-cbe" ? "selected" : ""}>Verified Visual Demo (NPN P1=C, P2=B, P3=E)</option>
              </select>
            </div>`;
        } else if (comp.type === "touch-sensor") {
          extraControls = `
            <div class="cb-prop-row" style="flex-direction:column;align-items:stretch;gap:8px;">
              <span>IC Marking Verification</span>
              <select id="prop-touch-mode">
                <option value="unverified" ${(p.verifiedMode || "unverified") === "unverified" ? "selected" : ""}>Unverified (Check IC Labels First)</option>
                <option value="verified-active-high" ${p.verifiedMode === "verified-active-high" ? "selected" : ""}>Verified Visual Demo (P1=VCC, P2=GND, P3=OUT)</option>
              </select>
              ${p.verifiedMode === "verified-active-high" ? `
                <button type="button" class="cb-btn cb-btn-primary" id="prop-touch-pad">
                  ${p.touched ? "Finger Touching Pad (Active)" : "Simulate Finger Touch"}
                </button>` : ""}
            </div>`;
        }

        propEl.innerHTML = `
          <div class="cb-prop-row"><span>Name</span><strong>${esc(comp.label)}</strong></div>
          <div class="cb-prop-row"><span>Rotation</span><strong>${comp.rotation || 0}°</strong></div>
          ${simState ? `<div class="cb-prop-row"><span>Live Reading</span><strong style="color:#0866d9;text-align:right;">${esc(simState.status)}</strong></div>` : ""}
          ${extraControls}
          <div class="cb-prop-actions">
            <button type="button" class="cb-btn" id="prop-rotate-btn">↻ Rotate 90°</button>
            <button type="button" class="cb-btn" id="prop-dup-btn">⧉ Duplicate</button>
            <button type="button" class="cb-btn" id="prop-del-btn" style="grid-column:1/-1;color:#dc2626;border-color:#fecaca;">🗑 Delete Component</button>
          </div>`;
      } else if (wire) {
        propEl.innerHTML = `
          <div class="cb-prop-row"><span>Selected</span><strong>Connecting Wire</strong></div>
          <div class="cb-prop-row">
            <span>Wire Colour</span>
            <div style="display:flex;gap:6px;">
              ${WIRE_COLORS.map((wc) => `
                <button type="button" class="wire-swatch ${wire.color === wc.hex ? "active" : ""}"
                        style="background:${wc.hex}" data-wire-recolor="${wc.hex}" title="${wc.name}"></button>`).join("")}
            </div>
          </div>
          <div class="cb-prop-actions">
            <button type="button" class="cb-btn" id="prop-del-wire-btn" style="grid-column:1/-1;color:#dc2626;border-color:#fecaca;">✂ Delete Wire</button>
          </div>`;
      } else {
        propEl.innerHTML = `
          <p style="margin:0;font-size:0.86rem;color:#5a6a85;">
            Click any component or wire on the canvas to inspect properties, rotate, recolor, or toggle controls.
          </p>
          <p style="margin:8px 0 0;font-size:0.82rem;color:#5a6a85;">
            <strong>Tip:</strong> Click a blue terminal circle, then click a second terminal to draw a wire.
          </p>`;
      }
    }

    if (statusEl) {
      if (!isRunning || !simResult) {
        statusEl.innerHTML = `<li class="cb-status-item info">Simulation stopped. Press <strong>RUN CIRCUIT</strong> to analyze connections and animate supported components.</li>`;
      } else {
        statusEl.innerHTML = simResult.messages.map((m) =>
          `<li class="cb-status-item ${m.level}">${esc(m.text)}</li>`
        ).join("");
      }
    }
  }

  function updateToolbarButtons() {
    const undoBtn = document.getElementById("btn-undo");
    const redoBtn = document.getElementById("btn-redo");
    const runBtn = document.getElementById("btn-run");
    const stopBtn = document.getElementById("btn-stop");
    if (undoBtn) undoBtn.disabled = undoStack.length === 0;
    if (redoBtn) redoBtn.disabled = redoStack.length === 0;
    if (runBtn) runBtn.disabled = isRunning;
    if (stopBtn) stopBtn.disabled = !isRunning;
  }

  function runSimulation() {
    isRunning = true;
    simResult = global.CircuitSimulator.simulateCircuit(components, wires, getPortDefinitions);
    renderAll();
  }

  function stopSimulation() {
    isRunning = false;
    simResult = null;
    renderAll();
  }

  function addComponent(type, x, y) {
    const tool = TOOL_MAP.get(type);
    if (!tool) return;
    pushUndo();
    const id = "c" + (nextId++);
    const comp = {
      id,
      type,
      label: tool.name,
      x: Math.round(x / 10) * 10,
      y: Math.round(y / 10) * 10,
      rotation: 0,
      props: { ...(tool.defaultProps || {}) }
    };
    components.push(comp);
    selectedCompId = id;
    selectedWireId = null;
    if (isRunning) runSimulation();
    renderAll();
  }

  function clientToWorld(clientX, clientY) {
    const svg = document.getElementById("circuit-svg");
    const rect = svg.getBoundingClientRect();
    return {
      x: (clientX - rect.left - pan.x) / zoom,
      y: (clientY - rect.top - pan.y) / zoom
    };
  }

  function loadPreset(presetName) {
    components = [];
    wires = [];
    nextId = 1;
    if (presetName === "led-3v") {
      components = [
        { id: "c1", type: "battery-holder-3v", label: "Double 3V Holder", x: 180, y: 240, rotation: 0, props: { cellsInstalled: true } },
        { id: "c2", type: "rocker-switch", label: "Rocker Switch", x: 360, y: 150, rotation: 0, props: { closed: true } },
        { id: "c3", type: "resistor-1k", label: "1kΩ Resistor", x: 520, y: 150, rotation: 0, props: {} },
        { id: "c4", type: "red-led", label: "Red LED", x: 640, y: 240, rotation: 0, props: {} }
      ];
      wires = [
        { id: "w1", fromComp: "c1", fromPort: "pos", toComp: "c2", toPort: "t1", color: "#dc2626" },
        { id: "w2", fromComp: "c2", fromPort: "t2", toComp: "c3", toPort: "t1", color: "#dc2626" },
        { id: "w3", fromComp: "c3", fromPort: "t2", toComp: "c4", toPort: "anode", color: "#0866d9" },
        { id: "w4", fromComp: "c4", fromPort: "cathode", toComp: "c1", toPort: "neg", color: "#1e293b" }
      ];
      nextId = 5;
    } else if (presetName === "bulb-switch") {
      components = [
        { id: "c1", type: "battery-holder-1v5", label: "Single 1.5V Holder", x: 200, y: 240, rotation: 0, props: { cellInstalled: true } },
        { id: "c2", type: "rocker-switch", label: "Rocker Switch", x: 400, y: 160, rotation: 0, props: { closed: true } },
        { id: "c3", type: "bulb-holder", label: "Bulb Holder", x: 580, y: 240, rotation: 0, props: { bulbSeated: true } }
      ];
      wires = [
        { id: "w1", fromComp: "c1", fromPort: "pos", toComp: "c2", toPort: "t1", color: "#dc2626" },
        { id: "w2", fromComp: "c2", fromPort: "t2", toComp: "c3", toPort: "t1", color: "#dc2626" },
        { id: "w3", fromComp: "c3", fromPort: "t2", toComp: "c1", toPort: "neg", color: "#1e293b" }
      ];
      nextId = 4;
    } else if (presetName === "motor-fan") {
      components = [
        { id: "c1", type: "battery-holder-3v", label: "Double 3V Holder", x: 200, y: 240, rotation: 0, props: { cellsInstalled: true } },
        { id: "c2", type: "rocker-switch", label: "Rocker Switch", x: 380, y: 150, rotation: 0, props: { closed: true } },
        { id: "c3", type: "dc-motor", label: "130 DC Motor", x: 540, y: 240, rotation: 0, props: {} },
        { id: "c4", type: "fan", label: "4-Blade Fan", x: 592, y: 240, rotation: 0, props: {} }
      ];
      wires = [
        { id: "w1", fromComp: "c1", fromPort: "pos", toComp: "c2", toPort: "t1", color: "#dc2626" },
        { id: "w2", fromComp: "c2", fromPort: "t2", toComp: "c3", toPort: "pos", color: "#dc2626" },
        { id: "w3", fromComp: "c3", fromPort: "neg", toComp: "c1", toPort: "neg", color: "#1e293b" }
      ];
      nextId = 5;
    } else if (presetName === "ldr-led") {
      components = [
        { id: "c1", type: "battery-holder-3v", label: "Double 3V Holder", x: 180, y: 240, rotation: 0, props: { cellsInstalled: true } },
        { id: "c2", type: "resistor-1k", label: "1kΩ Resistor", x: 350, y: 150, rotation: 0, props: {} },
        { id: "c3", type: "ldr", label: "LDR Light Sensor", x: 500, y: 150, rotation: 0, props: { lightLevel: 85 } },
        { id: "c4", type: "green-led", label: "Green LED", x: 630, y: 240, rotation: 0, props: {} }
      ];
      wires = [
        { id: "w1", fromComp: "c1", fromPort: "pos", toComp: "c2", toPort: "t1", color: "#dc2626" },
        { id: "w2", fromComp: "c2", fromPort: "t2", toComp: "c3", toPort: "t1", color: "#0866d9" },
        { id: "w3", fromComp: "c3", fromPort: "t2", toComp: "c4", toPort: "anode", color: "#16a34a" },
        { id: "w4", fromComp: "c4", fromPort: "cathode", toComp: "c1", toPort: "neg", color: "#1e293b" }
      ];
      nextId = 5;
    }
    if (components.length) runSimulation();
    renderAll();
  }

  function openSaveLoadModal(mode) {
    const backdrop = document.getElementById("cb-modal-backdrop");
    const body = document.getElementById("cb-modal-content");
    if (!backdrop || !body) return;
    const esc = global.ElectronicsApp.escapeHTML;

    function renderSavedList() {
      const saved = global.CircuitStorage.getSavedCircuits();
      const listHtml = saved.length
        ? `<ul class="cb-saved-list">${saved.map((item) => `
            <li class="cb-saved-item">
              <div>
                <strong>${esc(item.name)}</strong><br/>
                <small style="color:#5a6a85;">${new Date(item.updatedAt).toLocaleString()} • ${item.data.components.length} parts</small>
              </div>
              <div style="display:flex;gap:6px;">
                <button type="button" class="cb-btn cb-btn-primary" data-load-id="${item.id}">Load</button>
                <button type="button" class="cb-btn" data-del-saved="${item.id}" style="color:#dc2626;">✕</button>
              </div>
            </li>`).join("")}</ul>`
        : `<p style="color:#5a6a85;font-size:0.9rem;">No locally saved circuits yet.</p>`;

      body.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <h3 style="margin:0;">${mode === "save" ? "Save & Export Circuit" : "Load Saved or Example Circuit"}</h3>
          <button type="button" class="cb-btn" id="cb-modal-close">✕</button>
        </div>
        ${mode === "save" ? `
          <div style="display:flex;gap:8px;margin-bottom:14px;">
            <input type="text" id="cb-save-name" class="cb-toolbox-search" style="margin:0;flex:1;" placeholder="Enter custom circuit name (e.g. My 3V LED Test)" value="My Lab Circuit"/>
            <button type="button" class="cb-btn cb-btn-primary" id="cb-confirm-save">Save Locally</button>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px;">
            <button type="button" class="cb-btn" id="cb-download-json">⬇ Download JSON</button>
          </div>` : `
          <div style="margin-bottom:16px;">
            <div style="font-size:0.8rem;font-weight:700;color:#0866d9;margin-bottom:6px;">Starter Examples</div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              <button type="button" class="cb-btn" data-preset="led-3v">3V Red LED + 1kΩ</button>
              <button type="button" class="cb-btn" data-preset="bulb-switch">1.5V Bulb + Switch</button>
              <button type="button" class="cb-btn" data-preset="motor-fan">130 Motor + Fan</button>
              <button type="button" class="cb-btn" data-preset="ldr-led">LDR Light Sensor</button>
            </div>
          </div>
          <div style="margin-bottom:14px;">
            <label class="cb-btn" style="cursor:pointer;">
              ⬆ Import Circuit JSON <input type="file" id="cb-import-json" accept=".json" style="display:none;"/>
            </label>
          </div>`}
        <div style="font-size:0.8rem;font-weight:700;color:#102a56;">Saved in Browser (localStorage)</div>
        ${listHtml}`;
    }

    renderSavedList();
    backdrop.classList.add("open");

    body.onclick = (e) => {
      if (e.target.closest("#cb-modal-close")) {
        backdrop.classList.remove("open");
        return;
      }
      if (e.target.closest("#cb-confirm-save")) {
        const name = document.getElementById("cb-save-name").value;
        global.CircuitStorage.saveCircuit(name, { components, wires, nextId });
        renderSavedList();
        return;
      }
      if (e.target.closest("#cb-download-json")) {
        const blob = new Blob([JSON.stringify({ components, wires, nextId }, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "electronics-lab-circuit.json";
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        return;
      }
      const presetBtn = e.target.closest("[data-preset]");
      if (presetBtn) {
        pushUndo();
        loadPreset(presetBtn.dataset.preset);
        backdrop.classList.remove("open");
        return;
      }
      const loadBtn = e.target.closest("[data-load-id]");
      if (loadBtn) {
        const item = global.CircuitStorage.getSavedCircuits().find((x) => x.id === loadBtn.dataset.loadId);
        if (item) {
          pushUndo();
          components = item.data.components || [];
          wires = item.data.wires || [];
          nextId = item.data.nextId || 1;
          selectedCompId = null;
          selectedWireId = null;
          if (isRunning) runSimulation();
          renderAll();
          backdrop.classList.remove("open");
        }
        return;
      }
      const delBtn = e.target.closest("[data-del-saved]");
      if (delBtn) {
        global.CircuitStorage.deleteSavedCircuit(delBtn.dataset.delSaved);
        renderSavedList();
      }
    };

    const fileInput = document.getElementById("cb-import-json");
    if (fileInput) {
      fileInput.onchange = (ev) => {
        const file = ev.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(reader.result);
            pushUndo();
            components = parsed.components || [];
            wires = parsed.wires || [];
            nextId = parsed.nextId || 1;
            if (isRunning) runSimulation();
            renderAll();
            backdrop.classList.remove("open");
          } catch (_) {
            alert("Invalid JSON circuit file.");
          }
        };
        reader.readAsText(file);
      };
    }
  }

  function init() {
    renderToolbox();

    // Wire color swatches
    const swatchBar = document.getElementById("cb-wire-color-bar");
    if (swatchBar) {
      swatchBar.innerHTML = `<span style="font-weight:700;color:#102a56;">Wire:</span>` + WIRE_COLORS.map((wc) => `
        <button type="button" class="wire-swatch ${wc.hex === activeWireColor ? "active" : ""}"
                style="background:${wc.hex}" data-color="${wc.hex}" title="${wc.name}"></button>`).join("");
      swatchBar.addEventListener("click", (e) => {
        const btn = e.target.closest(".wire-swatch");
        if (!btn) return;
        activeWireColor = btn.dataset.color;
        swatchBar.querySelectorAll(".wire-swatch").forEach((b) => b.classList.toggle("active", b === btn));
      });
    }

    // Toolbox search & drag/click
    document.getElementById("cb-toolbox-search")?.addEventListener("input", (e) => {
      renderToolbox(e.target.value);
    });

    const toolboxEl = document.getElementById("cb-toolbox-groups");
    toolboxEl?.addEventListener("dragstart", (e) => {
      const item = e.target.closest(".cb-tool-item");
      if (!item) return;
      e.dataTransfer.setData("text/plain", item.dataset.toolType);
    });
    toolboxEl?.addEventListener("click", (e) => {
      const item = e.target.closest(".cb-tool-item");
      if (!item) return;
      const svg = document.getElementById("circuit-svg");
      const rect = svg.getBoundingClientRect();
      const center = clientToWorld(rect.left + rect.width / 2, rect.top + rect.height / 2);
      addComponent(item.dataset.toolType, center.x + (Math.random() * 40 - 20), center.y + (Math.random() * 40 - 20));
    });

    const stage = document.getElementById("cb-svg-stage");
    const svg = document.getElementById("circuit-svg");

    stage?.addEventListener("dragover", (e) => e.preventDefault());
    stage?.addEventListener("drop", (e) => {
      e.preventDefault();
      const type = e.dataTransfer.getData("text/plain");
      if (!type) return;
      const pt = clientToWorld(e.clientX, e.clientY);
      addComponent(type, pt.x, pt.y);
    });

    // Pointer interactions on SVG
    svg?.addEventListener("pointerdown", (e) => {
      const termGroup = e.target.closest(".svg-terminal-group");
      if (termGroup) {
        e.stopPropagation();
        const compId = termGroup.dataset.compId;
        const portId = termGroup.dataset.portId;
        const comp = components.find((c) => c.id === compId);
        const port = getPortDefinitions(comp).find((p) => p.id === portId);
        const pt = getPortWorldCoords(comp, port);

        if (!wiringStart) {
          wiringStart = { compId, portId, x: pt.x, y: pt.y };
          cursorWorld = { x: pt.x, y: pt.y };
          renderAll();
        } else {
          if (wiringStart.compId === compId && wiringStart.portId === portId) {
            wiringStart = null;
          } else {
            pushUndo();
            wires.push({
              id: "w" + (nextId++),
              fromComp: wiringStart.compId,
              fromPort: wiringStart.portId,
              toComp: compId,
              toPort: portId,
              color: activeWireColor
            });
            wiringStart = null;
            if (isRunning) runSimulation();
          }
          renderAll();
        }
        return;
      }

      const wireGroup = e.target.closest("[data-wire-id]");
      if (wireGroup) {
        selectedWireId = wireGroup.dataset.wireId;
        selectedCompId = null;
        wiringStart = null;
        renderAll();
        return;
      }

      const compGroup = e.target.closest(".svg-comp-group");
      if (compGroup) {
        const compId = compGroup.dataset.compId;
        selectedCompId = compId;
        selectedWireId = null;
        const comp = components.find((c) => c.id === compId);
        const pt = clientToWorld(e.clientX, e.clientY);
        dragState = {
          kind: "comp",
          compId,
          startWorldX: pt.x,
          startWorldY: pt.y,
          origX: comp.x,
          origY: comp.y,
          moved: false
        };
        svg.setPointerCapture(e.pointerId);
        renderAll();
        return;
      }

      // Empty background: cancel wiring or start panning
      if (wiringStart) {
        wiringStart = null;
        renderAll();
        return;
      }
      selectedCompId = null;
      selectedWireId = null;
      dragState = {
        kind: "pan",
        startClientX: e.clientX,
        startClientY: e.clientY,
        origPanX: pan.x,
        origPanY: pan.y
      };
      stage.classList.add("panning");
      svg.setPointerCapture(e.pointerId);
      renderAll();
    });

    svg?.addEventListener("pointermove", (e) => {
      cursorWorld = clientToWorld(e.clientX, e.clientY);
      if (wiringStart) {
        const previewLayer = document.getElementById("cb-wire-preview-layer");
        if (previewLayer) {
          const midX = (wiringStart.x + cursorWorld.x) / 2;
          const d = `M ${wiringStart.x} ${wiringStart.y} C ${midX} ${wiringStart.y}, ${midX} ${cursorWorld.y}, ${cursorWorld.x} ${cursorWorld.y}`;
          previewLayer.innerHTML = `<path d="${d}" fill="none" stroke="${activeWireColor}" stroke-width="3" stroke-dasharray="6 4"/>`;
        }
      }
      if (!dragState) return;
      if (dragState.kind === "comp") {
        const comp = components.find((c) => c.id === dragState.compId);
        if (!comp) return;
        const dx = cursorWorld.x - dragState.startWorldX;
        const dy = cursorWorld.y - dragState.startWorldY;
        if (!dragState.moved && Math.hypot(dx, dy) > 3) {
          pushUndo();
          dragState.moved = true;
        }
        if (dragState.moved) {
          comp.x = Math.round((dragState.origX + dx) / 5) * 5;
          comp.y = Math.round((dragState.origY + dy) / 5) * 5;
          if (isRunning) simResult = global.CircuitSimulator.simulateCircuit(components, wires, getPortDefinitions);
          renderAll();
        }
      } else if (dragState.kind === "pan") {
        pan.x = dragState.origPanX + (e.clientX - dragState.startClientX);
        pan.y = dragState.origPanY + (e.clientY - dragState.startClientY);
        renderAll();
      }
    });

    svg?.addEventListener("pointerup", () => {
      dragState = null;
      stage?.classList.remove("panning");
    });

    svg?.addEventListener("wheel", (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 1.1 : 0.9;
      zoom = Math.max(0.45, Math.min(2.2, zoom * delta));
      renderAll();
    }, { passive: false });

    // Property Panel Event Delegation
    const propsEl = document.getElementById("cb-properties-body");
    propsEl?.addEventListener("click", (e) => {
      const comp = components.find((c) => c.id === selectedCompId);
      const wire = wires.find((w) => w.id === selectedWireId);

      if (e.target.closest("#prop-rotate-btn") && comp) {
        pushUndo();
        comp.rotation = ((comp.rotation || 0) + 90) % 360;
        if (isRunning) runSimulation();
        renderAll();
      } else if (e.target.closest("#prop-dup-btn") && comp) {
        addComponent(comp.type, comp.x + 40, comp.y + 40);
      } else if (e.target.closest("#prop-del-btn") && comp) {
        pushUndo();
        components = components.filter((c) => c.id !== comp.id);
        wires = wires.filter((w) => w.fromComp !== comp.id && w.toComp !== comp.id);
        selectedCompId = null;
        if (isRunning) runSimulation();
        renderAll();
      } else if (e.target.closest("#prop-toggle-switch") && comp) {
        pushUndo();
        comp.props.closed = !comp.props.closed;
        if (isRunning) runSimulation();
        renderAll();
      } else if (e.target.closest("#prop-touch-pad") && comp) {
        comp.props.touched = !comp.props.touched;
        if (isRunning) runSimulation();
        renderAll();
      } else if (e.target.closest("#prop-del-wire-btn") && wire) {
        pushUndo();
        wires = wires.filter((w) => w.id !== wire.id);
        selectedWireId = null;
        if (isRunning) runSimulation();
        renderAll();
      } else if (e.target.closest("[data-wire-recolor]") && wire) {
        pushUndo();
        wire.color = e.target.closest("[data-wire-recolor]").dataset.wireRecolor;
        renderAll();
      }
    });

    propsEl?.addEventListener("input", (e) => {
      const comp = components.find((c) => c.id === selectedCompId);
      if (!comp) return;
      if (e.target.id === "prop-ldr-slider") {
        comp.props.lightLevel = Number(e.target.value);
        if (isRunning) runSimulation();
        renderAll();
      }
    });

    propsEl?.addEventListener("change", (e) => {
      const comp = components.find((c) => c.id === selectedCompId);
      if (!comp) return;
      if (e.target.id === "prop-buzzer-type") {
        pushUndo();
        comp.props.buzzerType = e.target.value;
      } else if (e.target.id === "prop-cell-installed") {
        pushUndo();
        comp.props.cellInstalled = e.target.checked;
      } else if (e.target.id === "prop-cells-installed") {
        pushUndo();
        comp.props.cellsInstalled = e.target.checked;
      } else if (e.target.id === "prop-bulb-seated") {
        pushUndo();
        comp.props.bulbSeated = e.target.checked;
      } else if (e.target.id === "prop-transistor-mode" || e.target.id === "prop-touch-mode") {
        pushUndo();
        comp.props.verifiedMode = e.target.value;
      }
      if (isRunning) runSimulation();
      renderAll();
    });

    // Toolbar Buttons
    document.getElementById("btn-run")?.addEventListener("click", runSimulation);
    document.getElementById("btn-stop")?.addEventListener("click", stopSimulation);
    document.getElementById("btn-undo")?.addEventListener("click", undo);
    document.getElementById("btn-redo")?.addEventListener("click", redo);
    document.getElementById("btn-clear")?.addEventListener("click", () => {
      if (!components.length && !wires.length) return;
      pushUndo();
      components = [];
      wires = [];
      selectedCompId = null;
      selectedWireId = null;
      wiringStart = null;
      stopSimulation();
    });
    document.getElementById("btn-zoom-in")?.addEventListener("click", () => {
      zoom = Math.min(2.2, zoom * 1.15);
      renderAll();
    });
    document.getElementById("btn-zoom-out")?.addEventListener("click", () => {
      zoom = Math.max(0.45, zoom / 1.15);
      renderAll();
    });
    document.getElementById("btn-save")?.addEventListener("click", () => openSaveLoadModal("save"));
    document.getElementById("btn-load")?.addEventListener("click", () => openSaveLoadModal("load"));
    document.getElementById("btn-export-png")?.addEventListener("click", () => {
      global.CircuitStorage.exportSVGAsPNG(svg, "electronics-lab-circuit.png").catch(() => {
        alert("PNG export encountered a browser restriction. Try running over a local server.");
      });
    });

    // Keyboard shortcuts
    document.addEventListener("keydown", (e) => {
      if (e.target.matches("input, select, textarea")) return;
      if (e.key === "Escape" && wiringStart) {
        wiringStart = null;
        renderAll();
      } else if ((e.key === "Delete" || e.key === "Backspace") && (selectedCompId || selectedWireId)) {
        e.preventDefault();
        pushUndo();
        if (selectedCompId) {
          components = components.filter((c) => c.id !== selectedCompId);
          wires = wires.filter((w) => w.fromComp !== selectedCompId && w.toComp !== selectedCompId);
          selectedCompId = null;
        } else if (selectedWireId) {
          wires = wires.filter((w) => w.id !== selectedWireId);
          selectedWireId = null;
        }
        if (isRunning) runSimulation();
        renderAll();
      }
    });

    // Load preset if ?preset=... provided, otherwise default starter circuit or clean canvas
    const params = new URLSearchParams(window.location.search);
    const preset = params.get("preset");
    if (preset) {
      loadPreset(preset);
    } else {
      renderAll();
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})(window);

