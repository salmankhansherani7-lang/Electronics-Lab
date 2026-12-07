/**
 * Electronics Lab - Custom SVG Illustrations & Labelled Circuit Diagrams
 * Provides unique vector artwork for all 25 components and all 20 projects.
 */
(function (global) {
  function ledIllustration(color, hex, glow, vfLabel) {
    return `
      <svg viewBox="0 0 280 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${color} LED illustration">
        <defs>
          <radialGradient id="ledGlow-${color}" cx="50%" cy="40%" r="50%">
            <stop offset="0%" stop-color="${glow}" stop-opacity="0.9"/>
            <stop offset="100%" stop-color="${hex}" stop-opacity="1"/>
          </radialGradient>
        </defs>
        <rect x="8" y="8" width="264" height="184" rx="14" fill="#ffffff" stroke="#cde0fa"/>
        <!-- Longer Anode (+) Lead -->
        <line x1="118" y1="115" x2="118" y2="174" stroke="#94a3b8" stroke-width="5" stroke-linecap="round"/>
        <text x="88" y="168" font-size="11" font-weight="700" fill="#0866d9">Anode (+)</text>
        <text x="66" y="182" font-size="10" fill="#5a6a85">Longer leg</text>
        <!-- Shorter Cathode (-) Lead -->
        <line x1="162" y1="115" x2="162" y2="156" stroke="#64748b" stroke-width="5" stroke-linecap="round"/>
        <text x="172" y="156" font-size="11" font-weight="700" fill="#102a56">Cathode (-)</text>
        <text x="172" y="170" font-size="10" fill="#5a6a85">Shorter + flat rim</text>
        <!-- LED Dome -->
        <path d="M108 104 L108 64 A32 32 0 0 1 172 64 L172 104 Z" fill="url(#ledGlow-${color})" stroke="#102a56" stroke-width="2"/>
        <!-- Rim collar with flat cathode side -->
        <rect x="102" y="104" width="72" height="12" rx="3" fill="${hex}" stroke="#102a56" stroke-width="1.8"/>
        <!-- Internal anvil/cup -->
        <path d="M118 104 L118 76 L128 76 L128 84" fill="none" stroke="#1e293b" stroke-width="2" opacity="0.65"/>
        <path d="M162 104 L162 70 L146 70 L146 82 L156 82" fill="#334155" opacity="0.5"/>
        ${color === "White" ? `<circle cx="151" cy="75" r="7" fill="#facc15" stroke="#ca8a04" stroke-width="1"/>` : ""}
        <rect x="16" y="16" width="96" height="24" rx="12" fill="#eaf3ff" stroke="#cde0fa"/>
        <text x="64" y="32" text-anchor="middle" font-size="11" font-weight="700" fill="#0866d9">Vf ≈ ${vfLabel}</text>
      </svg>`;
  }

  function jumperIllustration(type) {
    const endLabel = (endType, x, y) => {
      if (endType === "M") {
        return `
          <rect x="${x}" y="${y}" width="26" height="16" rx="2" fill="#1e293b"/>
          <line x1="${x + 26}" y1="${y + 8}" x2="${x + 48}" y2="${y + 8}" stroke="#cbd5e1" stroke-width="4" stroke-linecap="round"/>
          <text x="${x + 12}" y="${y - 6}" font-size="10" font-weight="700" fill="#0866d9">MALE PIN</text>`;
      }
      return `
        <rect x="${x}" y="${y}" width="32" height="16" rx="2" fill="#1e293b"/>
        <rect x="${x + 25}" y="${y + 4}" width="7" height="8" rx="1" fill="#64748b"/>
        <text x="${x - 6}" y="${y - 6}" font-size="10" font-weight="700" fill="#102a56">FEMALE SOCKET</text>`;
    };
    const leftM = type !== "FF";
    const rightM = type === "MM";
    const title = type === "MM" ? "Male-to-Male" : type === "MF" ? "Male-to-Female" : "Female-to-Female";
    return `
      <svg viewBox="0 0 280 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${title} jumper wires">
        <rect x="8" y="8" width="264" height="184" rx="14" fill="#ffffff" stroke="#cde0fa"/>
        <path d="M74 78 C115 36, 165 120, 206 78" fill="none" stroke="#ef4444" stroke-width="6" stroke-linecap="round"/>
        <path d="M74 126 C115 92, 165 164, 206 126" fill="none" stroke="#0866d9" stroke-width="6" stroke-linecap="round"/>
        ${leftM
          ? `<rect x="48" y="70" width="26" height="16" rx="2" fill="#1e293b"/><line x1="24" y1="78" x2="48" y2="78" stroke="#94a3b8" stroke-width="4" stroke-linecap="round"/><text x="40" y="58" text-anchor="middle" font-size="10" font-weight="700" fill="#0866d9">MALE PIN</text>`
          : `<rect x="42" y="70" width="32" height="16" rx="2" fill="#1e293b"/><rect x="42" y="74" width="7" height="8" fill="#94a3b8"/><text x="48" y="58" text-anchor="middle" font-size="10" font-weight="700" fill="#102a56">FEMALE</text>`}
        ${endLabel(rightM ? "M" : "F", 206, 70)}
        ${leftM
          ? `<rect x="48" y="118" width="26" height="16" rx="2" fill="#1e293b"/><line x1="24" y1="126" x2="48" y2="126" stroke="#94a3b8" stroke-width="4" stroke-linecap="round"/>`
          : `<rect x="42" y="118" width="32" height="16" rx="2" fill="#1e293b"/><rect x="42" y="122" width="7" height="8" fill="#94a3b8"/>`}
        ${rightM
          ? `<rect x="206" y="118" width="26" height="16" rx="2" fill="#1e293b"/><line x1="232" y1="126" x2="254" y2="126" stroke="#94a3b8" stroke-width="4" stroke-linecap="round"/>`
          : `<rect x="206" y="118" width="32" height="16" rx="2" fill="#1e293b"/><rect x="231" y="122" width="7" height="8" fill="#94a3b8"/>`}
        <rect x="64" y="158" width="152" height="24" rx="12" fill="#eaf3ff" stroke="#cde0fa"/>
        <text x="140" y="174" text-anchor="middle" font-size="11" font-weight="700" fill="#0866d9">${title} (2.54 mm)</text>
      </svg>`;
  }

  function getComponentIllustrationSVG(id) {
    switch (id) {
      case "mini-breadboard": {
        let holes = "";
        for (let col = 0; col < 10; col++) {
          const x = 44 + col * 21;
          holes += `<text x="${x}" y="44" text-anchor="middle" font-size="8" font-weight="700" fill="#5a6a85">${col + 1}</text>`;
          for (let r = 0; r < 5; r++) {
            holes += `<rect x="${x - 4}" y="${52 + r * 12}" width="8" height="8" rx="1.5" fill="#1e293b"/>`;
            holes += `<rect x="${x - 4}" y="${124 + r * 12}" width="8" height="8" rx="1.5" fill="#1e293b"/>`;
          }
        }
        return `
          <svg viewBox="0 0 280 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Mini Breadboard">
            <rect x="14" y="20" width="252" height="172" rx="12" fill="#f8fafc" stroke="#0866d9" stroke-width="2"/>
            <rect x="22" y="111" width="236" height="8" rx="3" fill="#e2e8f0"/>
            <!-- Highlighted internal 5-hole column -->
            <rect x="78" y="48" width="16" height="60" rx="4" fill="#0866d9" opacity="0.2" stroke="#0866d9" stroke-width="1.5"/>
            ${holes}
            <text x="27" y="78" font-size="8" font-weight="700" fill="#0866d9">a–e</text>
            <text x="27" y="150" font-size="8" font-weight="700" fill="#0866d9">f–j</text>
            <text x="140" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#102a56">5-Hole Connected Strips + Center Ravine</text>
          </svg>`;
      }
      case "jumper-wires-mm":
        return jumperIllustration("MM");
      case "jumper-wires-mf":
        return jumperIllustration("MF");
      case "jumper-wires-ff":
        return jumperIllustration("FF");
      case "hookup-wires":
        return `
          <svg viewBox="0 0 280 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="10cm Hookup Wires">
            <rect x="8" y="8" width="264" height="184" rx="14" fill="#ffffff" stroke="#cde0fa"/>
            <line x1="36" y1="68" x2="56" y2="68" stroke="#d97706" stroke-width="4" stroke-linecap="round"/>
            <path d="M56 68 C100 42, 180 96, 224 68" fill="none" stroke="#dc2626" stroke-width="8" stroke-linecap="round"/>
            <line x1="224" y1="68" x2="244" y2="68" stroke="#d97706" stroke-width="4" stroke-linecap="round"/>
            <line x1="36" y1="118" x2="56" y2="118" stroke="#d97706" stroke-width="4" stroke-linecap="round"/>
            <path d="M56 118 C100 144, 180 90, 224 118" fill="none" stroke="#1e293b" stroke-width="8" stroke-linecap="round"/>
            <line x1="224" y1="118" x2="244" y2="118" stroke="#d97706" stroke-width="4" stroke-linecap="round"/>
            <text x="140" y="162" text-anchor="middle" font-size="11" font-weight="700" fill="#102a56">10 cm Insulated Copper + Stripped Ends</text>
          </svg>`;
      case "alligator-clips":
        return `
          <svg viewBox="0 0 280 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Alligator Clips">
            <rect x="8" y="8" width="264" height="184" rx="14" fill="#ffffff" stroke="#cde0fa"/>
            <path d="M62 84 C115 130, 165 55, 214 96" fill="none" stroke="#dc2626" stroke-width="6"/>
            <!-- Left Red Clip -->
            <rect x="24" y="68" width="42" height="24" rx="6" fill="#dc2626"/>
            <polygon points="64,72 86,68 78,78 86,84 64,88" fill="#94a3b8" stroke="#334155"/>
            <!-- Right Black Clip -->
            <path d="M74 134 C135 160, 175 120, 222 128" fill="none" stroke="#1e293b" stroke-width="6"/>
            <rect x="206" y="82" width="42" height="24" rx="6" fill="#dc2626"/>
            <polygon points="208,86 186,82 194,92 186,98 208,102" fill="#94a3b8" stroke="#334155"/>
            <rect x="206" y="118" width="42" height="24" rx="6" fill="#1e293b"/>
            <polygon points="208,122 186,118 194,128 186,134 208,138" fill="#94a3b8" stroke="#334155"/>
            <text x="140" y="176" text-anchor="middle" font-size="11" font-weight="700" fill="#0866d9">Spring-Loaded Insulated Test Jaws</text>
          </svg>`;
      case "rocker-switch":
        return `
          <svg viewBox="0 0 280 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Rocker Switch">
            <rect x="8" y="8" width="264" height="184" rx="14" fill="#ffffff" stroke="#cde0fa"/>
            <rect x="82" y="42" width="116" height="92" rx="10" fill="#1e293b"/>
            <rect x="96" y="54" width="88" height="68" rx="6" fill="#334155"/>
            <polygon points="104,62 176,56 176,112 104,104" fill="#0f172a" stroke="#64748b"/>
            <text x="122" y="88" font-size="14" font-weight="800" fill="#ffffff">I</text>
            <text x="158" y="88" font-size="14" font-weight="800" fill="#94a3b8">O</text>
            <rect x="108" y="134" width="14" height="32" rx="2" fill="#f59e0b" stroke="#92400e"/>
            <rect x="158" y="134" width="14" height="32" rx="2" fill="#f59e0b" stroke="#92400e"/>
            <text x="115" y="182" text-anchor="middle" font-size="10" font-weight="700" fill="#102a56">Pin 1</text>
            <text x="165" y="182" text-anchor="middle" font-size="10" font-weight="700" fill="#102a56">Pin 2</text>
          </svg>`;
      case "piezo-buzzer":
        return `
          <svg viewBox="0 0 280 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Piezo Buzzer">
            <rect x="8" y="8" width="264" height="184" rx="14" fill="#ffffff" stroke="#cde0fa"/>
            <circle cx="140" cy="86" r="52" fill="#1e293b" stroke="#0866d9" stroke-width="2.5"/>
            <circle cx="140" cy="86" r="14" fill="#0f172a" stroke="#475569" stroke-width="2"/>
            <text x="108" y="64" font-size="18" font-weight="800" fill="#ffffff">+</text>
            <line x1="122" y1="136" x2="122" y2="172" stroke="#94a3b8" stroke-width="5" stroke-linecap="round"/>
            <line x1="158" y1="136" x2="158" y2="162" stroke="#64748b" stroke-width="5" stroke-linecap="round"/>
            <text x="100" y="176" font-size="10" font-weight="700" fill="#0866d9">+ (Active)</text>
            <text x="168" y="168" font-size="10" font-weight="700" fill="#102a56">-</text>
            <rect x="18" y="16" width="136" height="22" rx="11" fill="#fef6e7" stroke="#f6d58e"/>
            <text x="86" y="31" text-anchor="middle" font-size="10" font-weight="700" fill="#92400e">Check Active vs Passive</text>
          </svg>`;
      case "red-led":
        return ledIllustration("Red", "#dc2626", "#fca5a5", "1.8–2.2V");
      case "green-led":
        return ledIllustration("Green", "#16a34a", "#86efac", "2.0–2.4V");
      case "white-led":
        return ledIllustration("White", "#e2e8f0", "#ffffff", "2.8–3.4V");
      case "resistor-1k":
        return `
          <svg viewBox="0 0 280 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="1k Ohm Resistor">
            <rect x="8" y="8" width="264" height="184" rx="14" fill="#ffffff" stroke="#cde0fa"/>
            <line x1="26" y1="92" x2="254" y2="92" stroke="#94a3b8" stroke-width="6" stroke-linecap="round"/>
            <rect x="76" y="68" width="128" height="48" rx="18" fill="#e6cfa3" stroke="#9a7b4f" stroke-width="2"/>
            <!-- Color Bands: Brown (1), Black (0), Red (x100), Gold (±5%) -->
            <rect x="94" y="68" width="11" height="48" fill="#78350f"/>
            <rect x="116" y="68" width="11" height="48" fill="#111827"/>
            <rect x="138" y="68" width="11" height="48" fill="#dc2626"/>
            <rect x="172" y="68" width="11" height="48" fill="#eab308"/>
            <text x="99" y="54" text-anchor="middle" font-size="9" font-weight="700" fill="#78350f">1</text>
            <text x="121" y="54" text-anchor="middle" font-size="9" font-weight="700" fill="#111827">0</text>
            <text x="143" y="54" text-anchor="middle" font-size="9" font-weight="700" fill="#dc2626">×100</text>
            <text x="177" y="54" text-anchor="middle" font-size="9" font-weight="700" fill="#b45309">±5%</text>
            <rect x="66" y="144" width="148" height="28" rx="14" fill="#eaf3ff" stroke="#cde0fa"/>
            <text x="140" y="162" text-anchor="middle" font-size="12" font-weight="800" fill="#0866d9">1,000 Ω (1 kΩ) — Non-Polarized</text>
          </svg>`;
      case "transistor-bc754":
        return `
          <svg viewBox="0 0 280 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="BC754 Transistor">
            <rect x="8" y="8" width="264" height="184" rx="14" fill="#ffffff" stroke="#cde0fa"/>
            <rect x="26" y="16" width="228" height="26" rx="13" fill="#fef6e7" stroke="#f6d58e"/>
            <text x="140" y="33" text-anchor="middle" font-size="10.5" font-weight="800" fill="#92400e">VERIFY PHYSICAL PACKAGE MARKING FIRST</text>
            <rect x="102" y="56" width="76" height="58" rx="6" fill="#1e293b" stroke="#0f172a" stroke-width="2"/>
            <text x="140" y="82" text-anchor="middle" font-size="12" font-weight="800" fill="#ffffff">BC754?</text>
            <text x="140" y="99" text-anchor="middle" font-size="9" fill="#93c5fd">Read etched code</text>
            <line x1="116" y1="114" x2="116" y2="162" stroke="#94a3b8" stroke-width="5"/>
            <line x1="140" y1="114" x2="140" y2="162" stroke="#94a3b8" stroke-width="5"/>
            <line x1="164" y1="114" x2="164" y2="162" stroke="#94a3b8" stroke-width="5"/>
            <text x="104" y="180" text-anchor="middle" font-size="10" font-weight="700" fill="#102a56">Pin 1</text>
            <text x="140" y="180" text-anchor="middle" font-size="10" font-weight="700" fill="#102a56">Pin 2</text>
            <text x="176" y="180" text-anchor="middle" font-size="10" font-weight="700" fill="#102a56">Pin 3</text>
          </svg>`;
      case "ldr-sensor":
        return `
          <svg viewBox="0 0 280 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="LDR Light Sensor">
            <rect x="8" y="8" width="264" height="184" rx="14" fill="#ffffff" stroke="#cde0fa"/>
            <ellipse cx="140" cy="78" rx="48" ry="30" fill="#fef3c7" stroke="#b45309" stroke-width="2.5"/>
            <path d="M106 78 Q116 62, 126 78 T146 78 T166 78 T176 74" fill="none" stroke="#dc2626" stroke-width="4" stroke-linecap="round"/>
            <line x1="122" y1="108" x2="122" y2="164" stroke="#94a3b8" stroke-width="5" stroke-linecap="round"/>
            <line x1="158" y1="108" x2="158" y2="164" stroke="#94a3b8" stroke-width="5" stroke-linecap="round"/>
            <!-- Light Rays -->
            <line x1="78" y1="26" x2="100" y2="46" stroke="#f59e0b" stroke-width="2.5"/>
            <line x1="94" y1="18" x2="112" y2="40" stroke="#f59e0b" stroke-width="2.5"/>
            <text x="140" y="182" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0866d9">Bright = Low R | Dark = High R (Non-Polarized)</text>
          </svg>`;
      case "touch-sensor-chip":
        return `
          <svg viewBox="0 0 280 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Touch Sensor Chip">
            <rect x="8" y="8" width="264" height="184" rx="14" fill="#ffffff" stroke="#cde0fa"/>
            <rect x="26" y="14" width="228" height="24" rx="12" fill="#fef6e7" stroke="#f6d58e"/>
            <text x="140" y="30" text-anchor="middle" font-size="10" font-weight="800" fill="#92400e">CHECK IC MARKING &amp; SILKSCREEN LABELS</text>
            <rect x="74" y="48" width="132" height="100" rx="10" fill="#0866d9" stroke="#102a56" stroke-width="2"/>
            <circle cx="140" cy="84" r="24" fill="#eaf3ff" stroke="#ffffff" stroke-width="2"/>
            <circle cx="140" cy="84" r="14" fill="none" stroke="#0866d9" stroke-width="2" stroke-dasharray="3 3"/>
            <rect x="128" y="114" width="24" height="16" rx="2" fill="#0f172a"/>
            <text x="140" y="125" text-anchor="middle" font-size="7" font-weight="700" fill="#ffffff">IC?</text>
            <line x1="110" y1="148" x2="110" y2="174" stroke="#f59e0b" stroke-width="4"/>
            <line x1="140" y1="148" x2="140" y2="174" stroke="#f59e0b" stroke-width="4"/>
            <line x1="170" y1="148" x2="170" y2="174" stroke="#f59e0b" stroke-width="4"/>
            <text x="140" y="188" text-anchor="middle" font-size="10" font-weight="700" fill="#102a56">Verify Pin Order (VCC / GND / OUT)</text>
          </svg>`;
      case "battery-cells-1v5":
        return `
          <svg viewBox="0 0 280 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="1.5V Battery Cells">
            <rect x="8" y="8" width="264" height="184" rx="14" fill="#ffffff" stroke="#cde0fa"/>
            <rect x="72" y="68" width="124" height="60" rx="8" fill="#102a56"/>
            <rect x="134" y="68" width="62" height="60" rx="6" fill="#0866d9"/>
            <rect x="196" y="84" width="14" height="28" rx="4" fill="#cbd5e1" stroke="#475569"/>
            <text x="110" y="103" font-size="15" font-weight="800" fill="#ffffff">1.5V DC</text>
            <text x="220" y="103" font-size="16" font-weight="800" fill="#dc2626">+</text>
            <text x="52" y="103" font-size="18" font-weight="800" fill="#102a56">-</text>
            <text x="140" y="160" text-anchor="middle" font-size="11" font-weight="700" fill="#5a6a85">Raised Button = Positive (+) | Flat Base = Negative (-)</text>
          </svg>`;
      case "battery-holder-1v5":
        return `
          <svg viewBox="0 0 280 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Single 1.5V Cell Holder">
            <rect x="8" y="8" width="264" height="184" rx="14" fill="#ffffff" stroke="#cde0fa"/>
            <rect x="52" y="58" width="142" height="68" rx="8" fill="#1e293b" stroke="#0f172a" stroke-width="2"/>
            <rect x="64" y="68" width="116" height="48" rx="6" fill="#0866d9"/>
            <text x="122" y="96" text-anchor="middle" font-size="14" font-weight="800" fill="#ffffff">1.5V CELL</text>
            <path d="M194 78 L244 78" stroke="#dc2626" stroke-width="5" stroke-linecap="round"/>
            <path d="M194 106 L244 106" stroke="#1e293b" stroke-width="5" stroke-linecap="round"/>
            <text x="252" y="82" font-size="12" font-weight="800" fill="#dc2626">+</text>
            <text x="252" y="110" font-size="14" font-weight="800" fill="#1e293b">-</text>
            <text x="140" y="162" text-anchor="middle" font-size="11" font-weight="700" fill="#0866d9">Single 1.5V Output (Red +, Black -)</text>
          </svg>`;
      case "battery-holder-3v":
        return `
          <svg viewBox="0 0 280 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Double 3V Cell Holder">
            <rect x="8" y="8" width="264" height="184" rx="14" fill="#ffffff" stroke="#cde0fa"/>
            <rect x="46" y="38" width="146" height="114" rx="10" fill="#1e293b"/>
            <rect x="58" y="48" width="118" height="42" rx="6" fill="#0866d9"/>
            <rect x="58" y="98" width="118" height="42" rx="6" fill="#0866d9"/>
            <text x="117" y="74" text-anchor="middle" font-size="12" font-weight="800" fill="#ffffff">CELL 1 (1.5V)</text>
            <text x="117" y="124" text-anchor="middle" font-size="12" font-weight="800" fill="#ffffff">CELL 2 (1.5V)</text>
            <path d="M192 72 L242 72" stroke="#dc2626" stroke-width="5" stroke-linecap="round"/>
            <path d="M192 116 L242 116" stroke="#1e293b" stroke-width="5" stroke-linecap="round"/>
            <text x="252" y="76" font-size="12" font-weight="800" fill="#dc2626">+3V</text>
            <text x="252" y="120" font-size="12" font-weight="800" fill="#1e293b">0V</text>
            <text x="140" y="176" text-anchor="middle" font-size="11" font-weight="700" fill="#102a56">Two 1.5V Cells Wired in Series = 3.0V DC</text>
          </svg>`;
      case "dc-motor-130":
        return `
          <svg viewBox="0 0 280 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="130 DC Motor">
            <rect x="8" y="8" width="264" height="184" rx="14" fill="#ffffff" stroke="#cde0fa"/>
            <rect x="74" y="60" width="118" height="72" rx="8" fill="#cbd5e1" stroke="#475569" stroke-width="2"/>
            <rect x="192" y="76" width="14" height="40" rx="3" fill="#94a3b8" stroke="#475569"/>
            <line x1="206" y1="96" x2="246" y2="96" stroke="#64748b" stroke-width="6" stroke-linecap="round"/>
            <rect x="58" y="64" width="16" height="64" rx="4" fill="#0866d9"/>
            <rect x="44" y="74" width="14" height="10" fill="#f59e0b"/>
            <rect x="44" y="108" width="14" height="10" fill="#f59e0b"/>
            <text x="134" y="100" text-anchor="middle" font-size="13" font-weight="800" fill="#102a56">130 MOTOR</text>
            <text x="140" y="164" text-anchor="middle" font-size="10.5" font-weight="700" fill="#5a6a85">Swap Two Rear Tabs to Reverse Spin</text>
          </svg>`;
      case "fan-4-blade":
        return `
          <svg viewBox="0 0 280 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="4-Blade Fan">
            <rect x="8" y="8" width="264" height="184" rx="14" fill="#ffffff" stroke="#cde0fa"/>
            <g transform="translate(140, 92)">
              <ellipse cx="0" cy="-42" rx="14" ry="34" fill="#3b8ef3" stroke="#0866d9" stroke-width="2"/>
              <ellipse cx="0" cy="42" rx="14" ry="34" fill="#3b8ef3" stroke="#0866d9" stroke-width="2"/>
              <ellipse cx="-42" cy="0" rx="34" ry="14" fill="#3b8ef3" stroke="#0866d9" stroke-width="2"/>
              <ellipse cx="42" cy="0" rx="34" ry="14" fill="#3b8ef3" stroke="#0866d9" stroke-width="2"/>
              <circle cx="0" cy="0" r="14" fill="#0866d9"/>
              <circle cx="0" cy="0" r="5" fill="#ffffff"/>
            </g>
            <text x="140" y="180" text-anchor="middle" font-size="11" font-weight="700" fill="#102a56">2.0 mm Press-Fit Shaft Propeller</text>
          </svg>`;
      case "bulb-1v5":
        return `
          <svg viewBox="0 0 280 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="1.5V DC Bulb">
            <rect x="8" y="8" width="264" height="184" rx="14" fill="#ffffff" stroke="#cde0fa"/>
            <circle cx="140" cy="78" r="38" fill="#fef9c3" stroke="#ca8a04" stroke-width="2.5"/>
            <path d="M126 96 L132 70 Q140 58, 148 70 L154 96" fill="none" stroke="#b45309" stroke-width="2.5"/>
            <rect x="122" y="112" width="36" height="28" rx="3" fill="#cbd5e1" stroke="#475569" stroke-width="2"/>
            <line x1="122" y1="121" x2="158" y2="121" stroke="#64748b" stroke-width="2"/>
            <line x1="122" y1="130" x2="158" y2="130" stroke="#64748b" stroke-width="2"/>
            <path d="M130 140 L150 140 L144 150 L136 150 Z" fill="#1e293b"/>
            <text x="140" y="176" text-anchor="middle" font-size="11" font-weight="700" fill="#0866d9">1.5V Max Filament Lamp (Non-Polarized)</text>
          </svg>`;
      case "bulb-holder":
        return `
          <svg viewBox="0 0 280 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Bulb Holder">
            <rect x="8" y="8" width="264" height="184" rx="14" fill="#ffffff" stroke="#cde0fa"/>
            <ellipse cx="140" cy="126" rx="76" ry="26" fill="#0866d9" stroke="#102a56" stroke-width="2"/>
            <rect x="110" y="72" width="60" height="44" rx="6" fill="#e2e8f0" stroke="#475569" stroke-width="2"/>
            <ellipse cx="140" cy="72" rx="30" ry="10" fill="#94a3b8" stroke="#475569"/>
            <circle cx="84" cy="124" r="9" fill="#f59e0b" stroke="#78350f" stroke-width="2"/>
            <circle cx="196" cy="124" r="9" fill="#f59e0b" stroke="#78350f" stroke-width="2"/>
            <text x="84" y="168" text-anchor="middle" font-size="10" font-weight="700" fill="#102a56">Screw Term 1</text>
            <text x="196" y="168" text-anchor="middle" font-size="10" font-weight="700" fill="#102a56">Screw Term 2</text>
          </svg>`;
      case "iron-nail":
        return `
          <svg viewBox="0 0 280 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Iron Nail">
            <rect x="8" y="8" width="264" height="184" rx="14" fill="#ffffff" stroke="#cde0fa"/>
            <rect x="46" y="74" width="12" height="52" rx="3" fill="#64748b" stroke="#334155" stroke-width="2"/>
            <polygon points="58,92 214,92 238,100 214,108 58,108" fill="#94a3b8" stroke="#334155" stroke-width="2"/>
            <text x="140" y="156" text-anchor="middle" font-size="11" font-weight="700" fill="#102a56">Ferromagnetic Soft Iron Core</text>
          </svg>`;
      case "copper-wire":
        return `
          <svg viewBox="0 0 280 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Insulated Copper Wire">
            <rect x="8" y="8" width="264" height="184" rx="14" fill="#ffffff" stroke="#cde0fa"/>
            <circle cx="140" cy="92" r="46" fill="none" stroke="#d97706" stroke-width="14"/>
            <circle cx="140" cy="92" r="46" fill="none" stroke="#f59e0b" stroke-width="6" stroke-dasharray="10 4"/>
            <path d="M98 112 L52 144" stroke="#d97706" stroke-width="4" stroke-linecap="round"/>
            <path d="M182 112 L228 144" stroke="#d97706" stroke-width="4" stroke-linecap="round"/>
            <text x="140" y="172" text-anchor="middle" font-size="10.5" font-weight="700" fill="#92400e">Enamel-Insulated Magnet Wire (Scrape Ends)</text>
          </svg>`;
      case "paperclips":
        return `
          <svg viewBox="0 0 280 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Steel Paperclips">
            <rect x="8" y="8" width="264" height="184" rx="14" fill="#ffffff" stroke="#cde0fa"/>
            <path d="M62 84 L124 84 A14 14 0 0 1 124 112 L74 112 A10 10 0 0 1 74 92 L114 92" fill="none" stroke="#475569" stroke-width="4.5" stroke-linecap="round"/>
            <path d="M156 76 L218 76 A14 14 0 0 1 218 104 L168 104 A10 10 0 0 1 168 84 L208 84" fill="none" stroke="#0866d9" stroke-width="4.5" stroke-linecap="round"/>
            <text x="140" y="162" text-anchor="middle" font-size="11" font-weight="700" fill="#102a56">Ferromagnetic Steel Test Targets</text>
          </svg>`;
      default:
        return "";
    }
  }

  function getCircuitDiagramSVG(type) {
    // Accurate labelled schematics for components and all 20 projects
    const baseWrap = (title, body) => `
      <svg viewBox="0 0 560 230" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${title}">
        <rect x="4" y="4" width="552" height="222" rx="12" fill="#f8fbff" stroke="#cde0fa" stroke-width="1.5"/>
        ${body}
      </svg>`;

    if (type === "breadboard-led-demo" || type === "jumper-mm-demo") {
      return baseWrap("Breadboard LED Circuit", `
        <rect x="170" y="36" width="260" height="156" rx="10" fill="#ffffff" stroke="#0866d9" stroke-width="2"/>
        <rect x="180" y="109" width="240" height="8" fill="#e2e8f0"/>
        <text x="300" y="28" text-anchor="middle" font-size="11" font-weight="700" fill="#102a56">Mini Breadboard (Rows Connected Vertically in 5s)</text>
        <!-- Battery 3V -->
        <rect x="26" y="70" width="90" height="86" rx="8" fill="#eaf3ff" stroke="#0866d9" stroke-width="1.5"/>
        <text x="71" y="108" text-anchor="middle" font-size="12" font-weight="800" fill="#102a56">3V Pack</text>
        <text x="71" y="126" text-anchor="middle" font-size="10" fill="#0866d9">2 × 1.5V</text>
        <polyline points="116,88 210,88 210,72" fill="none" stroke="#dc2626" stroke-width="3"/>
        <polyline points="116,138 350,138 350,126" fill="none" stroke="#1e293b" stroke-width="3"/>
        <!-- 1k Resistor Row 2 to Row 5 -->
        <rect x="206" y="54" width="12" height="44" rx="3" fill="#0866d9" opacity="0.18"/>
        <rect x="272" y="54" width="12" height="44" rx="3" fill="#0866d9" opacity="0.18"/>
        <rect x="344" y="54" width="12" height="44" rx="3" fill="#0866d9" opacity="0.18"/>
        <line x1="212" y1="68" x2="278" y2="68" stroke="#64748b" stroke-width="3"/>
        <rect x="226" y="60" width="38" height="16" rx="4" fill="#e6cfa3" stroke="#9a7b4f"/>
        <text x="245" y="53" text-anchor="middle" font-size="10" font-weight="700" fill="#102a56">1kΩ</text>
        <!-- Red LED Row 5 to Row 8 -->
        <circle cx="314" cy="72" r="11" fill="#ef4444" stroke="#991b1b"/>
        <line x1="278" y1="82" x2="305" y2="75" stroke="#dc2626" stroke-width="2.5"/>
        <line x1="323" y1="75" x2="350" y2="82" stroke="#1e293b" stroke-width="2.5"/>
        <text x="314" y="100" text-anchor="middle" font-size="9.5" font-weight="700" fill="#dc2626">LED (+ → -)</text>
        <text x="212" y="160" text-anchor="middle" font-size="9" fill="#5a6a85">Row 2</text>
        <text x="278" y="160" text-anchor="middle" font-size="9" fill="#5a6a85">Row 5</text>
        <text x="350" y="160" text-anchor="middle" font-size="9" fill="#5a6a85">Row 8</text>
      `);
    }

    if (["red-led-circuit", "green-led-circuit", "white-led-circuit", "resistor-1k-demo", "holder-3v-demo", "proj-polarity", "proj-led-compare", "proj-battery-status"].includes(type)) {
      const ledColor = type === "green-led-circuit" ? "#16a34a" : type === "white-led-circuit" ? "#f8fafc" : "#dc2626";
      const ledStroke = type === "white-led-circuit" ? "#0866d9" : "#102a56";
      return baseWrap("3V Resistor LED Schematic", `
        <text x="280" y="28" text-anchor="middle" font-size="12" font-weight="800" fill="#102a56">Safe Current-Limited LED Loop (3V DC + 1kΩ Resistor)</text>
        <!-- Loop -->
        <rect x="90" y="54" width="380" height="126" rx="10" fill="none" stroke="#1e293b" stroke-width="2.5"/>
        <!-- Battery on Left -->
        <rect x="64" y="92" width="52" height="50" fill="#f8fbff"/>
        <line x1="72" y1="106" x2="108" y2="106" stroke="#dc2626" stroke-width="4"/>
        <line x1="80" y1="120" x2="100" y2="120" stroke="#1e293b" stroke-width="5"/>
        <text x="48" y="114" font-size="12" font-weight="800" fill="#dc2626">+3V</text>
        <text x="48" y="132" font-size="11" font-weight="700" fill="#1e293b">0V</text>
        <!-- Resistor on Top -->
        <rect x="200" y="42" width="96" height="24" rx="6" fill="#e6cfa3" stroke="#9a7b4f" stroke-width="2"/>
        <text x="248" y="34" text-anchor="middle" font-size="11" font-weight="800" fill="#102a56">1kΩ Resistor (Limits Current)</text>
        <!-- LED on Right -->
        <circle cx="470" cy="117" r="20" fill="${ledColor}" stroke="${ledStroke}" stroke-width="2.5"/>
        <text x="424" y="94" font-size="11" font-weight="800" fill="#dc2626">Anode (+)</text>
        <text x="418" y="152" font-size="11" font-weight="800" fill="#102a56">Cathode (-)</text>
        <text x="280" y="204" text-anchor="middle" font-size="11" font-weight="700" fill="#0866d9">Current flows +3V → 1kΩ → LED Anode (+) → Cathode (-) → 0V</text>
      `);
    }

    if (["ldr-sensor-circuit", "proj-day-night", "proj-light-alarm"].includes(type)) {
      return baseWrap("LDR Light Sensor Circuit", `
        <text x="280" y="28" text-anchor="middle" font-size="12" font-weight="800" fill="#102a56">LDR Light-Controlled Circuit (Bright = Low R, Dark = High R)</text>
        <rect x="88" y="54" width="384" height="122" rx="10" fill="none" stroke="#1e293b" stroke-width="2.5"/>
        <rect x="64" y="92" width="50" height="48" fill="#f8fbff"/>
        <line x1="72" y1="105" x2="106" y2="105" stroke="#dc2626" stroke-width="4"/>
        <line x1="80" y1="119" x2="98" y2="119" stroke="#1e293b" stroke-width="5"/>
        <text x="42" y="114" font-size="12" font-weight="800" fill="#dc2626">+3V</text>
        <rect x="168" y="42" width="76" height="24" rx="6" fill="#e6cfa3" stroke="#9a7b4f" stroke-width="2"/>
        <text x="206" y="58" text-anchor="middle" font-size="10.5" font-weight="800" fill="#102a56">1kΩ</text>
        <circle cx="332" cy="54" r="24" fill="#fef3c7" stroke="#b45309" stroke-width="2"/>
        <text x="332" y="58" text-anchor="middle" font-size="11" font-weight="800" fill="#92400e">LDR</text>
        <circle cx="472" cy="116" r="18" fill="#16a34a" stroke="#102a56" stroke-width="2"/>
        <text x="420" y="120" font-size="10.5" font-weight="800" fill="#102a56">LED / Stage</text>
        <text x="280" y="204" text-anchor="middle" font-size="11" font-weight="700" fill="#0866d9">1kΩ Series Resistor Protects LED Under Bright Sunlight</text>
      `);
    }

    if (["transistor-verify-diagram", "touch-chip-verify-diagram", "proj-touch-desk", "proj-touch-alert", "proj-study-lamp"].includes(type)) {
      return baseWrap("Verify Pinout Before Wiring", `
        <rect x="30" y="22" width="500" height="30" rx="8" fill="#fef6e7" stroke="#f6d58e"/>
        <text x="280" y="41" text-anchor="middle" font-size="11" font-weight="800" fill="#92400e">VERIFY EXACT IC / TRANSISTOR MARKING &amp; SILKSCREEN BEFORE POWERING</text>
        <rect x="52" y="84" width="128" height="74" rx="10" fill="#eaf3ff" stroke="#0866d9" stroke-width="2"/>
        <text x="116" y="114" text-anchor="middle" font-size="11" font-weight="800" fill="#102a56">Touch / Sensor</text>
        <text x="116" y="132" text-anchor="middle" font-size="9.5" fill="#0866d9">Verify VCC / GND / OUT</text>
        <line x1="180" y1="120" x2="224" y2="120" stroke="#0866d9" stroke-width="3"/>
        <rect x="224" y="108" width="54" height="24" rx="5" fill="#e6cfa3" stroke="#9a7b4f"/>
        <text x="251" y="124" text-anchor="middle" font-size="10" font-weight="800" fill="#102a56">1kΩ</text>
        <line x1="278" y1="120" x2="322" y2="120" stroke="#0866d9" stroke-width="3"/>
        <rect x="322" y="84" width="106" height="74" rx="10" fill="#ffffff" stroke="#102a56" stroke-width="2"/>
        <text x="375" y="112" text-anchor="middle" font-size="11" font-weight="800" fill="#102a56">Transistor</text>
        <text x="375" y="130" text-anchor="middle" font-size="9.5" fill="#92400e">Verify Pin 1-2-3</text>
        <line x1="428" y1="120" x2="466" y2="120" stroke="#dc2626" stroke-width="3"/>
        <circle cx="490" cy="120" r="22" fill="#0866d9"/>
        <text x="490" y="124" text-anchor="middle" font-size="10" font-weight="800" fill="#ffffff">LOAD</text>
        <text x="280" y="198" text-anchor="middle" font-size="10.5" font-weight="700" fill="#5a6a85">Do not assume BC754=BC547 or Touch=TTP223 without reading physical part text.</text>
      `);
    }

    if (["electromagnet-nail-demo", "copper-wire-coil-demo", "paperclips-demo", "proj-pickup-tool", "proj-emag-strength"].includes(type)) {
      return baseWrap("Electromagnet Pulse Circuit", `
        <text x="280" y="28" text-anchor="middle" font-size="12" font-weight="800" fill="#102a56">Electromagnet Circuit (Insulated Wire + Brief 5s Pulses Only)</text>
        <rect x="52" y="74" width="90" height="74" rx="8" fill="#eaf3ff" stroke="#0866d9" stroke-width="2"/>
        <text x="97" y="108" text-anchor="middle" font-size="12" font-weight="800" fill="#102a56">1.5V Cell</text>
        <text x="97" y="125" text-anchor="middle" font-size="9.5" fill="#0866d9">Brief Pulse</text>
        <line x1="142" y1="90" x2="210" y2="90" stroke="#dc2626" stroke-width="3"/>
        <rect x="210" y="76" width="66" height="28" rx="6" fill="#ffffff" stroke="#102a56" stroke-width="2"/>
        <text x="243" y="94" text-anchor="middle" font-size="10" font-weight="800" fill="#102a56">Switch</text>
        <line x1="276" y1="90" x2="340" y2="90" stroke="#dc2626" stroke-width="3"/>
        <!-- Nail + Coils -->
        <rect x="340" y="102" width="144" height="16" rx="4" fill="#94a3b8" stroke="#334155"/>
        <path d="M356 96 L356 124 M370 96 L370 124 M384 96 L384 124 M398 96 L398 124 M412 96 L412 124 M426 96 L426 124" stroke="#d97706" stroke-width="5" stroke-linecap="round"/>
        <polyline points="426,124 426,154 97,154 97,148" fill="none" stroke="#1e293b" stroke-width="3"/>
        <rect x="40" y="182" width="480" height="28" rx="8" fill="#fef6e7" stroke="#f6d58e"/>
        <text x="280" y="200" text-anchor="middle" font-size="10.5" font-weight="800" fill="#92400e">Warning: Coil resistance is very low—scrape enamel ends only &amp; pulse briefly to prevent overheating!</text>
      `);
    }

    // Default / Motor / Switch / Bulb / Buzzer / Demo Board clean schematic
    return baseWrap("Switched 1.5V/3V DC Circuit", `
      <text x="280" y="28" text-anchor="middle" font-size="12" font-weight="800" fill="#102a56">Series-Switched DC Power &amp; Output Stage</text>
      <rect x="70" y="64" width="420" height="114" rx="10" fill="none" stroke="#1e293b" stroke-width="2.5"/>
      <rect x="44" y="96" width="54" height="50" fill="#f8fbff"/>
      <line x1="54" y1="112" x2="88" y2="112" stroke="#dc2626" stroke-width="4"/>
      <line x1="62" y1="126" x2="80" y2="126" stroke="#1e293b" stroke-width="5"/>
      <text x="36" y="122" font-size="11" font-weight="800" fill="#dc2626">+DC</text>
      <rect x="215" y="48" width="110" height="30" rx="6" fill="#eaf3ff" stroke="#0866d9" stroke-width="2"/>
      <text x="270" y="67" text-anchor="middle" font-size="11" font-weight="800" fill="#102a56">Rocker Switch</text>
      <circle cx="490" cy="121" r="24" fill="#0866d9" stroke="#102a56" stroke-width="2"/>
      <text x="490" y="125" text-anchor="middle" font-size="10" font-weight="800" fill="#ffffff">LOAD</text>
      <text x="280" y="204" text-anchor="middle" font-size="11" font-weight="700" fill="#0866d9">Match supply voltage to load rating (1.5V for Bulb; 3V for Motor/Active Buzzer)</text>
    `);
  }

  function getProjectIllustrationSVG(imageType) {
    // Distinct clean project card illustration per project
    const map = {
      "proj-polarity": { badge: "RED ↔ GREEN", title: "Polarity Test", icon: "±", color: "#dc2626" },
      "proj-drawer-light": { badge: "NC SWITCH", title: "Drawer Light", icon: "💡", color: "#0866d9" },
      "proj-touch-desk": { badge: "TOUCH IC", title: "Desk Lamp", icon: "👆", color: "#0866d9" },
      "proj-continuity": { badge: "ALLIGATOR PROBES", title: "Continuity", icon: "🔌", color: "#16a34a" },
      "proj-desk-fan": { badge: "130 MOTOR + FAN", title: "Mini Fan", icon: "🌀", color: "#0866d9" },
      "proj-pickup-tool": { badge: "NAIL + COIL", title: "Pickup Magnet", icon: "🧲", color: "#d97706" },
      "proj-led-compare": { badge: "R / G / W LEDs", title: "Vf Comparison", icon: "🌈", color: "#0866d9" },
      "proj-light-alarm": { badge: "LDR + BUZZER", title: "Light Alarm", icon: "🚨", color: "#dc2626" },
      "proj-lantern": { badge: "1.5V BULB", title: "Backup Lantern", icon: "🏮", color: "#d97706" },
      "proj-touch-alert": { badge: "TOUCH + BUZZER", title: "Alert Button", icon: "🔔", color: "#0866d9" },
      "proj-battery-status": { badge: "2V vs 3V", title: "Voltage Check", icon: "🔋", color: "#16a34a" },
      "proj-vibration": { badge: "ERM MOTOR", title: "Vibration Demo", icon: "📳", color: "#0866d9" },
      "proj-day-night": { badge: "LDR SENSOR", title: "Day / Night", icon: "☀️", color: "#d97706" },
      "proj-door-warning": { badge: "DOOR + BUZZER", title: "Door Warning", icon: "🚪", color: "#dc2626" },
      "proj-emag-strength": { badge: "20 / 40 / 60 TURNS", title: "Coil Strength", icon: "⚡", color: "#d97706" },
      "proj-traffic-light": { badge: "3-SIGNAL LED", title: "Traffic Model", icon: "🚦", color: "#16a34a" },
      "proj-fan-status": { badge: "FAN + GREEN LED", title: "Cooling Status", icon: "❄️", color: "#0866d9" },
      "proj-reverse-polarity": { badge: "BULB / MOTOR / LED", title: "Reverse Test", icon: "🔄", color: "#0866d9" },
      "proj-study-lamp": { badge: "TOUCH + TRANSISTOR", title: "Study Lamp", icon: "📖", color: "#0866d9" },
      "proj-demo-board": { badge: "4-ZONE BOARD", title: "Master Board", icon: "🎛️", color: "#102a56" }
    };
    const meta = map[imageType] || { badge: "ELECTRONICS", title: "Lab Project", icon: "⚡", color: "#0866d9" };
    return `
      <svg viewBox="0 0 280 130" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${meta.title}">
        <rect x="8" y="8" width="264" height="114" rx="12" fill="#ffffff" stroke="#cde0fa" stroke-width="1.5"/>
        <circle cx="58" cy="65" r="28" fill="#eaf3ff" stroke="${meta.color}" stroke-width="2"/>
        <text x="58" y="73" text-anchor="middle" font-size="24">${meta.icon}</text>
        <rect x="100" y="28" width="150" height="22" rx="11" fill="#eaf3ff"/>
        <text x="175" y="43" text-anchor="middle" font-size="10" font-weight="800" fill="#0866d9">${meta.badge}</text>
        <text x="102" y="74" font-size="15" font-weight="800" fill="#102a56">${meta.title}</text>
        <path d="M102 92 L244 92" stroke="#cde0fa" stroke-width="2" stroke-dasharray="4 3"/>
        <circle cx="106" cy="92" r="4" fill="#0866d9"/>
        <circle cx="244" cy="92" r="4" fill="${meta.color}"/>
      </svg>`;
  }

  global.ElectronicsSVG = {
    getComponentIllustrationSVG,
    getCircuitDiagramSVG,
    getProjectIllustrationSVG
  };
})(window);

