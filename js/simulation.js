/**
 * Electronics Lab - Documented Educational Circuit Simulation Engine
 *
 * Simulation Model Documentation:
 * 1. Netlist Construction: Uses Disjoint-Set (Union-Find) over component terminals,
 *    user-drawn wires, and Mini Breadboard internal 5-hole strip buses.
 * 2. Linear + Piecewise-Linear DC Nodal Solver: Solves G * V = I via Gaussian elimination
 *    with small source internal resistances (0.5Ω for 1.5V, 1.0Ω for 3.0V) so short circuits
 *    are safely detected without singular matrices.
 * 3. LEDs are modeled iteratively with forward voltage Vf (Red 2.0V, Green 2.2V, White 3.0V)
 *    and Ron = 20Ω when forward-biased above Vf.
 * 4. Unverified parts (BC754 Transistor, Touch Sensor Chip) and magnetic pickup (Iron Nail +
 *    Paperclips) explicitly label unverified pinouts and visual demonstrations rather than
 *    inventing unverified datasheets.
 */
(function (global) {
  const LED_VF = {
    "red-led": 2.0,
    "green-led": 2.2,
    "white-led": 3.0
  };

  function ldrResistanceFromLight(lightPct) {
    // 0% dark -> ~100 kΩ; 100% bright sunlight -> ~400 Ω
    const pct = Math.max(0, Math.min(100, Number(lightPct ?? 70)));
    return Math.round(100000 * Math.pow(400 / 100000, pct / 100));
  }

  function solveLinearSystem(A, b) {
    const n = b.length;
    if (n === 0) return [];
    const M = A.map((row, i) => [...row, b[i]]);

    for (let col = 0; col < n; col++) {
      let pivot = col;
      for (let row = col + 1; row < n; row++) {
        if (Math.abs(M[row][col]) > Math.abs(M[pivot][col])) pivot = row;
      }
      if (Math.abs(M[pivot][col]) < 1e-12) continue;
      [M[col], M[pivot]] = [M[pivot], M[col]];

      const div = M[col][col];
      for (let j = col; j <= n; j++) M[col][j] /= div;

      for (let row = 0; row < n; row++) {
        if (row === col) continue;
        const factor = M[row][col];
        if (Math.abs(factor) < 1e-14) continue;
        for (let j = col; j <= n; j++) {
          M[row][j] -= factor * M[col][j];
        }
      }
    }
    return M.map((row) => (Number.isFinite(row[n]) ? row[n] : 0));
  }

  function simulateCircuit(components, wires, getPortDefinitions) {
    const messages = [];
    const compResults = {};

    if (!components.length) {
      return {
        valid: false,
        shortCircuit: false,
        compResults,
        messages: [{ level: "info", text: "Workspace is empty. Drag components from the left toolbox to begin." }]
      };
    }

    // 1. Build Union-Find over all terminal keys ("compId:portId")
    const parent = new Map();
    function find(x) {
      if (!parent.has(x)) parent.set(x, x);
      if (parent.get(x) !== x) parent.set(x, find(parent.get(x)));
      return parent.get(x);
    }
    function union(a, b) {
      const ra = find(a);
      const rb = find(b);
      if (ra !== rb) parent.set(ra, rb);
    }

    // Register every port and internal breadboard buses
    components.forEach((c) => {
      const ports = getPortDefinitions(c);
      ports.forEach((p) => find(`${c.id}:${p.id}`));

      if (c.type === "breadboard") {
        // Group ports sharing the same internal busGroup
        const groups = new Map();
        ports.forEach((p) => {
          if (!p.busGroup) return;
          if (!groups.has(p.busGroup)) groups.set(p.busGroup, []);
          groups.get(p.busGroup).push(`${c.id}:${p.id}`);
        });
        groups.forEach((keys) => {
          for (let i = 1; i < keys.length; i++) union(keys[0], keys[i]);
        });
      }
    });

    // Connect wires
    wires.forEach((w) => {
      const k1 = `${w.fromComp}:${w.fromPort}`;
      const k2 = `${w.toComp}:${w.toPort}`;
      if (parent.has(k1) && parent.has(k2)) {
        union(k1, k2);
      }
    });

    // Map roots to node IDs, picking a reference ground node (first battery negative terminal if any)
    let refRoot = null;
    for (const c of components) {
      if (["battery-cell", "battery-holder-1v5", "battery-holder-3v"].includes(c.type)) {
        refRoot = find(`${c.id}:neg`);
        break;
      }
    }

    const rootList = [];
    parent.forEach((_, key) => {
      const r = find(key);
      if (!rootList.includes(r)) rootList.push(r);
    });
    if (!refRoot && rootList.length) refRoot = rootList[0];

    const unknownNodes = rootList.filter((r) => r !== refRoot);
    const nodeIdx = new Map();
    unknownNodes.forEach((r, idx) => nodeIdx.set(r, idx));

    function getIdx(compId, portId) {
      const r = find(`${compId}:${portId}`);
      return r === refRoot ? -1 : nodeIdx.get(r);
    }

    // 2. Collect branch elements & iterative diode/transistor state
    const ledStates = new Map();
    const transistorStates = new Map();
    components.forEach((c) => {
      if (LED_VF[c.type]) ledStates.set(c.id, false);
      if (c.type === "transistor") transistorStates.set(c.id, false);
    });

    let nodeVoltages = new Array(unknownNodes.length).fill(0);

    function solveWithCurrentStates() {
      const n = unknownNodes.length;
      const G = Array.from({ length: n }, () => new Array(n).fill(0));
      const I = new Array(n).fill(0);

      // Tiny leak to ground on every node so floating islands never produce singular matrices
      for (let i = 0; i < n; i++) G[i][i] += 1e-9;

      function stampConductance(u, v, g) {
        if (u >= 0) G[u][u] += g;
        if (v >= 0) G[v][v] += g;
        if (u >= 0 && v >= 0) {
          G[u][v] -= g;
          G[v][u] -= g;
        }
      }

      function stampNortonSource(posIdx, negIdx, voltage, rInt) {
        const g = 1 / rInt;
        stampConductance(posIdx, negIdx, g);
        const iNorton = voltage * g;
        if (posIdx >= 0) I[posIdx] += iNorton;
        if (negIdx >= 0) I[negIdx] -= iNorton;
      }

      components.forEach((c) => {
        const p = c.props || {};
        if (c.type === "battery-cell") {
          stampNortonSource(getIdx(c.id, "pos"), getIdx(c.id, "neg"), 1.5, 0.5);
        } else if (c.type === "battery-holder-1v5") {
          if (p.cellInstalled !== false) {
            stampNortonSource(getIdx(c.id, "pos"), getIdx(c.id, "neg"), 1.5, 0.5);
          }
        } else if (c.type === "battery-holder-3v") {
          if (p.cellsInstalled !== false) {
            stampNortonSource(getIdx(c.id, "pos"), getIdx(c.id, "neg"), 3.0, 1.0);
          }
        } else if (c.type === "rocker-switch") {
          if (p.closed) {
            stampConductance(getIdx(c.id, "t1"), getIdx(c.id, "t2"), 1 / 0.05);
          }
        } else if (["wire-mm", "wire-mf", "wire-ff", "wire-hookup", "alligator-clip"].includes(c.type)) {
          stampConductance(getIdx(c.id, "t1"), getIdx(c.id, "t2"), 1 / 0.05);
        } else if (c.type === "resistor-1k") {
          stampConductance(getIdx(c.id, "t1"), getIdx(c.id, "t2"), 1 / 1000);
        } else if (c.type === "ldr") {
          const rLdr = ldrResistanceFromLight(p.lightLevel);
          stampConductance(getIdx(c.id, "t1"), getIdx(c.id, "t2"), 1 / rLdr);
        } else if (c.type === "bulb-1v5") {
          stampConductance(getIdx(c.id, "t1"), getIdx(c.id, "t2"), 1 / 5.0);
        } else if (c.type === "bulb-holder") {
          if (p.bulbSeated !== false) {
            stampConductance(getIdx(c.id, "t1"), getIdx(c.id, "t2"), 1 / 5.0);
          }
        } else if (c.type === "dc-motor") {
          stampConductance(getIdx(c.id, "pos"), getIdx(c.id, "neg"), 1 / 6.0);
        } else if (c.type === "copper-wire") {
          stampConductance(getIdx(c.id, "t1"), getIdx(c.id, "t2"), 1 / 0.8);
        } else if (c.type === "buzzer") {
          if ((p.buzzerType || "active") === "active") {
            stampConductance(getIdx(c.id, "pos"), getIdx(c.id, "neg"), 1 / 120);
          }
        } else if (LED_VF[c.type]) {
          const vf = LED_VF[c.type];
          const u = getIdx(c.id, "anode");
          const v = getIdx(c.id, "cathode");
          if (ledStates.get(c.id)) {
            // Conducting diode: Vanode - Vcathode = Vf + 20Ω * I
            stampNortonSource(u, v, vf, 20);
          } else {
            stampConductance(u, v, 1e-8);
          }
        } else if (c.type === "transistor" && p.verifiedMode === "verified-npn-cbe") {
          // Visual Demonstration NPN switching: Pin1=C, Pin2=B, Pin3=E
          const vB = getIdx(c.id, "p2");
          const vE = getIdx(c.id, "p3");
          stampConductance(vB, vE, 1 / 2500);
          if (transistorStates.get(c.id)) {
            stampConductance(getIdx(c.id, "p1"), vE, 1 / 12);
          }
        } else if (c.type === "touch-sensor" && p.verifiedMode === "verified-active-high") {
          // Visual Demonstration module: Pin1=VCC, Pin2=GND, Pin3=OUT
          const vVcc = getIdx(c.id, "p1");
          const vGnd = getIdx(c.id, "p2");
          const vOut = getIdx(c.id, "p3");
          const supply = (vVcc >= 0 ? nodeVoltages[vVcc] : 0) - (vGnd >= 0 ? nodeVoltages[vGnd] : 0);
          if (supply >= 2.0 && p.touched) {
            stampConductance(vVcc, vOut, 1 / 30);
          } else if (supply >= 2.0) {
            stampConductance(vOut, vGnd, 1 / 30);
          }
        }
      });

      return solveLinearSystem(G, I);
    }

    // Iterate to converge LED & transistor states
    for (let iter = 0; iter < 12; iter++) {
      nodeVoltages = solveWithCurrentStates();
      let changed = false;
      components.forEach((c) => {
        if (LED_VF[c.type]) {
          const u = getIdx(c.id, "anode");
          const v = getIdx(c.id, "cathode");
          const va = u >= 0 ? nodeVoltages[u] : 0;
          const vc = v >= 0 ? nodeVoltages[v] : 0;
          const shouldOn = va - vc >= LED_VF[c.type] - 0.01;
          if (shouldOn !== ledStates.get(c.id)) {
            ledStates.set(c.id, shouldOn);
            changed = true;
          }
        } else if (c.type === "transistor" && (c.props || {}).verifiedMode === "verified-npn-cbe") {
          const u = getIdx(c.id, "p2");
          const v = getIdx(c.id, "p3");
          const vb = u >= 0 ? nodeVoltages[u] : 0;
          const ve = v >= 0 ? nodeVoltages[v] : 0;
          const shouldOn = vb - ve >= 0.65;
          if (shouldOn !== transistorStates.get(c.id)) {
            transistorStates.set(c.id, shouldOn);
            changed = true;
          }
        }
      });
      if (!changed && iter >= 1) break;
    }

    const getV = (compId, portId) => {
      const idx = getIdx(compId, portId);
      return idx >= 0 ? nodeVoltages[idx] : 0;
    };

    // 3. Evaluate component metrics, warnings & visual states
    let hasPowerSource = false;
    let shortCircuit = false;
    let activeLoads = 0;
    let usedVisualDemo = false;

    const energizedCoils = [];

    components.forEach((c) => {
      const p = c.props || {};
      if (["battery-cell", "battery-holder-1v5", "battery-holder-3v"].includes(c.type)) {
        const installed = c.type === "battery-cell" ||
          (c.type === "battery-holder-1v5" && p.cellInstalled !== false) ||
          (c.type === "battery-holder-3v" && p.cellsInstalled !== false);
        if (!installed) {
          compResults[c.id] = { status: "Empty holder (no cells installed)" };
          return;
        }
        hasPowerSource = true;
        const vNominal = c.type === "battery-holder-3v" ? 3.0 : 1.5;
        const rInt = c.type === "battery-holder-3v" ? 1.0 : 0.5;
        const vTerm = getV(c.id, "pos") - getV(c.id, "neg");
        const currentA = (vNominal - vTerm) / rInt;
        if (currentA > 1.2) {
          shortCircuit = true;
          messages.push({
            level: "err",
            text: `Short Circuit detected on ${c.label}! Terminal voltage sagged to ${vTerm.toFixed(2)}V (${(currentA * 1000).toFixed(0)} mA). Add a resistor or load.`
          });
        }
        compResults[c.id] = {
          voltage: vTerm,
          currentmA: currentA * 1000,
          status: `Supplying ${vTerm.toFixed(2)}V @ ${(currentA * 1000).toFixed(1)} mA`
        };
      } else if (LED_VF[c.type]) {
        const vf = LED_VF[c.type];
        const vd = getV(c.id, "anode") - getV(c.id, "cathode");
        const on = ledStates.get(c.id) && vd >= vf - 0.02;
        const iMa = on ? Math.max(0, ((vd - vf) / 20) * 1000) : 0;
        const glowing = on && iMa >= 0.25;
        const overCurrent = iMa > 25;
        if (glowing) activeLoads++;
        if (overCurrent) {
          messages.push({
            level: "err",
            text: `${c.label}: Overcurrent (${iMa.toFixed(1)} mA > 25 mA)! Insert a 1kΩ resistor in series.`
          });
        } else if (vd < -0.5) {
          messages.push({
            level: "warn",
            text: `${c.label} is reverse-polarized (${vd.toFixed(2)}V). Swap Anode (+) and Cathode (-) connections.`
          });
        } else if (vd > 0.2 && vd < vf - 0.05) {
          messages.push({
            level: "warn",
            text: `${c.label} has only ${vd.toFixed(2)}V across it (needs ~${vf.toFixed(1)}V forward voltage). Try a 3V holder.`
          });
        }
        compResults[c.id] = {
          on: glowing,
          overCurrent,
          brightness: Math.min(1, iMa / 10),
          voltage: vd,
          currentmA: iMa,
          status: glowing
            ? `ON (${vd.toFixed(2)}V, ${iMa.toFixed(2)} mA)`
            : `OFF (${vd.toFixed(2)}V)`
        };
      } else if (c.type === "resistor-1k") {
        const vDiff = getV(c.id, "t1") - getV(c.id, "t2");
        const iMa = (vDiff / 1000) * 1000;
        compResults[c.id] = {
          voltage: Math.abs(vDiff),
          currentmA: Math.abs(iMa),
          status: `Drop ${Math.abs(vDiff).toFixed(2)}V • ${Math.abs(iMa).toFixed(2)} mA`
        };
      } else if (c.type === "ldr") {
        const rLdr = ldrResistanceFromLight(p.lightLevel);
        const vDiff = Math.abs(getV(c.id, "t1") - getV(c.id, "t2"));
        const iMa = (vDiff / rLdr) * 1000;
        compResults[c.id] = {
          resistance: rLdr,
          voltage: vDiff,
          currentmA: iMa,
          status: `R = ${rLdr >= 1000 ? (rLdr / 1000).toFixed(1) + "kΩ" : rLdr + "Ω"} (${p.lightLevel ?? 70}% light)`
        };
      } else if (c.type === "bulb-1v5" || c.type === "bulb-holder") {
        const seated = c.type === "bulb-1v5" || p.bulbSeated !== false;
        const vDiff = Math.abs(getV(c.id, "t1") - getV(c.id, "t2"));
        const iMa = seated ? (vDiff / 5.0) * 1000 : 0;
        const on = seated && vDiff >= 0.9;
        const overVolt = seated && vDiff > 2.1;
        if (on) activeLoads++;
        if (overVolt) {
          messages.push({
            level: "warn",
            text: `${c.label} is receiving ${vDiff.toFixed(2)}V (> 1.5V rating)! Use a Single 1.5V Cell Holder to avoid filament burnout.`
          });
        }
        compResults[c.id] = {
          on,
          overVolt,
          voltage: vDiff,
          currentmA: iMa,
          status: !seated ? "No bulb seated" : on ? `Lit (${vDiff.toFixed(2)}V, ${iMa.toFixed(0)} mA)` : "OFF"
        };
      } else if (c.type === "dc-motor") {
        const vDiff = getV(c.id, "pos") - getV(c.id, "neg");
        const iMa = (vDiff / 6.0) * 1000;
        const spinning = Math.abs(vDiff) >= 0.9;
        const dir = vDiff >= 0.9 ? "cw" : vDiff <= -0.9 ? "ccw" : "stop";
        if (spinning) activeLoads++;
        compResults[c.id] = {
          spinning,
          dir,
          voltage: vDiff,
          currentmA: Math.abs(iMa),
          status: spinning ? `Spinning ${dir.toUpperCase()} (${Math.abs(vDiff).toFixed(2)}V)` : "Stopped"
        };
      } else if (c.type === "buzzer") {
        const bType = p.buzzerType || "active";
        const vDiff = getV(c.id, "pos") - getV(c.id, "neg");
        if (bType === "passive") {
          if (Math.abs(vDiff) > 0.5) {
            messages.push({
              level: "warn",
              text: `${c.label} is set to Passive mode: plain DC only produces a click, not a continuous tone.`
            });
          }
          compResults[c.id] = {
            sounding: false,
            status: "Passive type (needs AC/PWM signal)"
          };
        } else {
          const sounding = vDiff >= 2.0;
          if (sounding) activeLoads++;
          if (vDiff < -0.5) {
            messages.push({
              level: "warn",
              text: `${c.label} (Active) is reverse-polarized (${vDiff.toFixed(2)}V). Connect '+' to positive supply.`
            });
          }
          compResults[c.id] = {
            sounding,
            voltage: vDiff,
            currentmA: sounding ? (vDiff / 120) * 1000 : 0,
            status: sounding ? `Beeping (${vDiff.toFixed(2)}V)` : "Silent"
          };
        }
      } else if (c.type === "copper-wire") {
        const vDiff = Math.abs(getV(c.id, "t1") - getV(c.id, "t2"));
        const currentA = vDiff / 0.8;
        const energized = currentA >= 0.3;
        if (energized) {
          activeLoads++;
          energizedCoils.push(c);
          messages.push({
            level: "warn",
            text: `${c.label}: Energized coil (${(currentA * 1000).toFixed(0)} mA). Real copper coils heat up quickly—pulse only briefly!`
          });
        }
        compResults[c.id] = {
          energized,
          currentmA: currentA * 1000,
          status: energized ? `Energized (${(currentA * 1000).toFixed(0)} mA) — Heat Warning` : "Idle"
        };
      } else if (c.type === "rocker-switch") {
        compResults[c.id] = { status: p.closed ? "Closed (ON)" : "Open (OFF)" };
      } else if (c.type === "transistor") {
        const mode = p.verifiedMode || "unverified";
        if (mode === "unverified") {
          const connected = wires.some((w) => w.fromComp === c.id || w.toComp === c.id);
          if (connected) {
            messages.push({
              level: "warn",
              text: `${c.label}: Pinout unverified! Read physical package marking first, or enable "Verified Visual Demo" in Properties.`
            });
          }
          compResults[c.id] = { status: "Verify physical marking (Pin 1 / 2 / 3)" };
        } else {
          usedVisualDemo = true;
          const vbe = getV(c.id, "p2") - getV(c.id, "p3");
          compResults[c.id] = {
            on: vbe >= 0.65,
            status: `Visual Demo (${vbe >= 0.65 ? "Conducting" : "Cutoff"}, Vbe=${vbe.toFixed(2)}V)`
          };
        }
      } else if (c.type === "touch-sensor") {
        const mode = p.verifiedMode || "unverified";
        if (mode === "unverified") {
          const connected = wires.some((w) => w.fromComp === c.id || w.toComp === c.id);
          if (connected) {
            messages.push({
              level: "warn",
              text: `${c.label}: IC marking unverified! Check silkscreen labels first, or select "Verified Visual Demo" in Properties.`
            });
          }
          compResults[c.id] = { status: "Check IC marking & silkscreen labels" };
        } else {
          usedVisualDemo = true;
          compResults[c.id] = {
            on: Boolean(p.touched),
            status: `Visual Demo (${p.touched ? "Touched: OUT HIGH" : "Idle: OUT LOW"})`
          };
        }
      }
    });

    // Couple mechanical 4-Blade Fan to nearest spinning 130 DC Motor
    components.forEach((c) => {
      if (c.type !== "fan") return;
      const nearbyMotor = components.find((m) =>
        m.type === "dc-motor" && Math.hypot(m.x - c.x, m.y - c.y) <= 85
      );
      if (nearbyMotor && compResults[nearbyMotor.id]?.spinning) {
        compResults[c.id] = {
          spinning: true,
          dir: compResults[nearbyMotor.id].dir,
          status: `Spinning on ${nearbyMotor.label}`
        };
      } else {
        compResults[c.id] = {
          spinning: false,
          status: nearbyMotor ? "Mounted (motor stopped)" : "Place near a 130 DC Motor shaft"
        };
      }
    });

    // Couple Iron Nail + Paperclips to energized Copper Wire coil (Visual Demonstration)
    const activeElectromagnets = [];
    components.forEach((c) => {
      if (c.type !== "iron-nail") return;
      const nearbyCoil = energizedCoils.find((coil) => Math.hypot(coil.x - c.x, coil.y - c.y) <= 105);
      if (nearbyCoil) {
        usedVisualDemo = true;
        activeElectromagnets.push(c);
        compResults[c.id] = { magnetized: true, status: "Visual Demo: Magnetized by coil!" };
      } else {
        compResults[c.id] = { magnetized: false, status: "Unmagnetized iron core" };
      }
    });

    components.forEach((c) => {
      if (c.type !== "paperclips") return;
      const nearMag = activeElectromagnets.find((n) => Math.hypot(n.x - c.x, n.y - c.y) <= 140);
      if (nearMag) {
        usedVisualDemo = true;
        compResults[c.id] = { attracted: true, status: "Visual Demo: Attracted to Iron Nail!" };
      } else {
        compResults[c.id] = { attracted: false, status: "Ferromagnetic test target" };
      }
    });

    if (!hasPowerSource) {
      messages.push({
        level: "warn",
        text: "No active battery source found. Add a 1.5V Battery Cell or Cell Holder to power the circuit."
      });
    } else if (wires.length === 0 && !components.some((c) => c.type === "breadboard")) {
      messages.push({
        level: "warn",
        text: "No connecting wires yet. Click any blue terminal circle, then click another terminal to create a wire."
      });
    } else if (activeLoads > 0 && !shortCircuit) {
      messages.unshift({
        level: "ok",
        text: `Circuit running cleanly: ${activeLoads} active output device${activeLoads > 1 ? "s" : ""} powered.`
      });
    } else if (hasPowerSource && !shortCircuit && messages.length === 0) {
      messages.push({
        level: "info",
        text: "Circuit is incomplete or switches are open—no loads are currently energized."
      });
    }

    if (usedVisualDemo) {
      messages.push({
        level: "info",
        text: "Note: Magnetic pickup and verified-pin IC/transistor behavior are shown as Visual Demonstrations."
      });
    }

    return {
      valid: !shortCircuit,
      shortCircuit,
      compResults,
      messages
    };
  }

  global.CircuitSimulator = {
    simulateCircuit,
    ldrResistanceFromLight
  };
})(window);
