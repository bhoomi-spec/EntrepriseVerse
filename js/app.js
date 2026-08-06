/**
 * EnterpriseVerse AI - Master Application Controller
 * Connects 3D Three.js WebGL City Engine, District Filters, Timeline Slider,
 * Heatmap Overlays, Analytics Modal, Gemini AI Server Actions, Sandbox Mode, and Live Enterprise Mode.
 */

import { ENTERPRISE_CITY_DATA, ENTERPRISE_METAPHOR_MAP, DISTRICTS_MAP } from "../data/enterprise.js";
import { City3DEngine } from "./city3d.js";
import { AnalyticsEngine } from "./analytics.js";
import { IntegrationManager } from "./integrations.js";
import { SandboxEngine } from "./sandbox.js";
import { LiveEnterpriseEngine } from "./live_enterprise.js";

document.addEventListener("DOMContentLoaded", () => {
  // DOM Elements
  const landingView = document.getElementById("landing-view");
  const cityViewport = document.getElementById("app-viewport");
  const drawerPanel = document.getElementById("building-drawer");
  const drawerCloseBtn = document.getElementById("drawer-close-btn");
  const searchInput = document.getElementById("search-input");
  const districtFiltersContainer = document.getElementById("district-filters");
  const copilotToggleBtn = document.getElementById("copilot-toggle-btn");
  const copilotWindow = document.getElementById("copilot-window");
  const copilotCloseBtn = document.getElementById("copilot-close-btn");
  const copilotInput = document.getElementById("copilot-input");
  const copilotSendBtn = document.getElementById("copilot-send-btn");
  const copilotMessages = document.getElementById("copilot-messages");
  const tooltipElement = document.getElementById("canvas-tooltip");

  // Mode UI DOM
  const modeSwitcherBtn = document.getElementById("mode-switcher-btn");
  const modeSwitcherModal = document.getElementById("mode-switcher-modal");
  const modeModalCloseBtn = document.getElementById("mode-modal-close-btn");
  const sandboxToolbar = document.getElementById("sandbox-toolbar");
  const orgNameSubtitle = document.getElementById("org-name-subtitle");

  // Landing Start Buttons
  const startDemoBtn = document.getElementById("start-demo-btn");
  const startLiveBtn = document.getElementById("start-live-btn");
  const startSandboxBtn = document.getElementById("start-sandbox-btn");

  // Switcher Modal Buttons
  const btnSelectDemo = document.getElementById("btn-select-demo");
  const btnSelectLive = document.getElementById("btn-select-live");
  const btnSelectSandbox = document.getElementById("btn-select-sandbox");

  // Sandbox Creator Modal DOM
  const creatorModal = document.getElementById("creator-modal");
  const creatorCloseBtn = document.getElementById("creator-close-btn");
  const creatorForm = document.getElementById("enterprise-creator-form");
  const sbCreatorBtn = document.getElementById("sb-creator-btn");
  const sbPlaceSelect = document.getElementById("sb-place-select");
  const sbSimSelect = document.getElementById("sb-sim-select");
  const sbWhatifSelect = document.getElementById("sb-whatif-select");
  const sbPresentationBtn = document.getElementById("sb-presentation-btn");
  const sbExportPngBtn = document.getElementById("sb-export-png-btn");
  const sbExportReportBtn = document.getElementById("sb-export-report-btn");
  const presentationBanner = document.getElementById("presentation-banner");
  const presentationText = document.getElementById("presentation-text");
  const exitPresentationBtn = document.getElementById("exit-presentation-btn");

  // Analytics Modal DOM
  const analyticsBtn = document.getElementById("analytics-btn");
  const analyticsModal = document.getElementById("analytics-modal");
  const analyticsCloseBtn = document.getElementById("analytics-close-btn");
  const analyticsContainer = document.getElementById("analytics-content");

  // Integrations Modal DOM
  const integrationsBtn = document.getElementById("integrations-btn");
  const integrationsModal = document.getElementById("integrations-modal");
  const integrationsCloseBtn = document.getElementById("integrations-close-btn");
  const integrationsContainer = document.getElementById("integrations-content");

  // Knowledge Graph Modal DOM
  const knowledgeGraphBtn = document.getElementById("knowledge-graph-btn");
  const graphModal = document.getElementById("graph-modal");
  const graphCloseBtn = document.getElementById("graph-close-btn");
  const graphContainer = document.getElementById("graph-content");

  // Timeline & Heatmap Selectors
  const timelineButtons = document.querySelectorAll("[data-timeline]");
  const heatmapSelect = document.getElementById("heatmap-select");

  let currentSelectedBuilding = null;
  let currentOperatingMode = "demo"; // 'demo', 'live', or 'sandbox'
  let activeCityData = JSON.parse(JSON.stringify(ENTERPRISE_CITY_DATA));

  // Initialize 3D Three.js Engine & Managers
  const cityEngine = new City3DEngine(document.getElementById("city-canvas-container"), activeCityData);
  const analyticsEngine = new AnalyticsEngine(analyticsContainer);
  const integrationManager = new IntegrationManager();

  const sandboxEngine = new SandboxEngine(cityEngine, (newData) => {
    activeCityData = newData;
    cityEngine.loadCityData(activeCityData);
    if (orgNameSubtitle) orgNameSubtitle.textContent = `${activeCityData.organization} (Sandbox Twin)`;
  });

  const liveEnterpriseEngine = new LiveEnterpriseEngine(cityEngine, (syncLog) => {
    appendChatMessage("ai", syncLog);
  });

  // 1. Operating Mode Switcher Handler
  function setOperatingMode(mode) {
    currentOperatingMode = mode;
    landingView.classList.add("hidden");
    modeSwitcherModal.classList.add("hidden");

    if (mode === "demo") {
      modeSwitcherBtn.textContent = "MODE: DEMO ENTERPRISE [SWITCH]";
      sandboxToolbar.classList.add("hidden");
      liveEnterpriseEngine.stopRealtimeSync();
      sandboxEngine.stopPresentationMode();
      presentationBanner.classList.add("hidden");

      activeCityData = JSON.parse(JSON.stringify(ENTERPRISE_CITY_DATA));
      cityEngine.loadCityData(activeCityData);
      if (orgNameSubtitle) orgNameSubtitle.textContent = "OmniCorp Global Knowledge Mesh";
    } else if (mode === "live") {
      modeSwitcherBtn.textContent = "MODE: LIVE ENTERPRISE [SWITCH]";
      sandboxToolbar.classList.add("hidden");
      sandboxEngine.stopPresentationMode();
      presentationBanner.classList.add("hidden");

      if (orgNameSubtitle) orgNameSubtitle.textContent = "Live Connected Systems Twin";
      liveEnterpriseEngine.startRealtimeSync(activeCityData);
      integrationsModal.classList.remove("hidden");
      renderIntegrationsHub();
    } else if (mode === "sandbox") {
      modeSwitcherBtn.textContent = "MODE: SANDBOX DESIGN LAB [SWITCH]";
      sandboxToolbar.classList.remove("hidden");
      liveEnterpriseEngine.stopRealtimeSync();

      if (orgNameSubtitle) orgNameSubtitle.textContent = `${activeCityData.organization || "Custom Enterprise"} (Design Lab)`;
    }
  }

  // Event Listeners for Mode Buttons
  if (startDemoBtn) startDemoBtn.addEventListener("click", () => setOperatingMode("demo"));
  if (startLiveBtn) startLiveBtn.addEventListener("click", () => setOperatingMode("live"));
  if (startSandboxBtn) startSandboxBtn.addEventListener("click", () => setOperatingMode("sandbox"));

  if (btnSelectDemo) btnSelectDemo.addEventListener("click", () => setOperatingMode("demo"));
  if (btnSelectLive) btnSelectLive.addEventListener("click", () => setOperatingMode("live"));
  if (btnSelectSandbox) btnSelectSandbox.addEventListener("click", () => setOperatingMode("sandbox"));

  modeSwitcherBtn.addEventListener("click", () => {
    modeSwitcherModal.classList.remove("hidden");
  });

  modeModalCloseBtn.addEventListener("click", () => {
    modeSwitcherModal.classList.add("hidden");
  });

  document.getElementById("brand-logo-btn").addEventListener("click", () => {
    landingView.classList.remove("hidden");
  });

  // 2. Sandbox Actions
  if (sbCreatorBtn) {
    sbCreatorBtn.addEventListener("click", () => {
      creatorModal.classList.remove("hidden");
    });
  }

  if (creatorCloseBtn) {
    creatorCloseBtn.addEventListener("click", () => {
      creatorModal.classList.add("hidden");
    });
  }

  if (creatorForm) {
    creatorForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const companyName = document.getElementById("cr-name").value;
      const industry = document.getElementById("cr-industry").value;
      const size = document.getElementById("cr-size").value;
      const cloudProvider = document.getElementById("cr-cloud").value;
      const stack = document.getElementById("cr-stack").value;
      const archStyle = document.getElementById("cr-arch").value;

      sandboxEngine.createNewEnterprise({ companyName, industry, size, cloudProvider, stack, archStyle });
      creatorModal.classList.add("hidden");
      setOperatingMode("sandbox");
    });
  }

  if (sbPlaceSelect) {
    sbPlaceSelect.addEventListener("change", (e) => {
      const metaphorKey = e.target.value;
      if (!metaphorKey) return;

      const newBuilding = {
        id: `sb-custom-${Date.now()}`,
        name: `Custom ${metaphorKey.toUpperCase()} Node`,
        district: "engineering",
        metaphor: metaphorKey,
        pos: { x: (Math.random() - 0.5) * 15, z: (Math.random() - 0.5) * 15 },
        owner: "Design Lab Architect",
        leadEngineer: "User Architect",
        language: "TypeScript",
        commits: 120,
        riskScore: 10,
        health: "healthy",
        techDebtScore: 10,
        cloudUtil: 40,
        activityLevel: 60,
        description: "Manually placed architecture node in Sandbox Design Lab.",
        dependencies: [],
        connectedApis: ["/v1/custom/endpoint"],
        techDebt: "Clean initial state.",
        aiSummary: "Placed on grid."
      };

      activeCityData.buildings.push(newBuilding);
      cityEngine.loadCityData(activeCityData);
      sbPlaceSelect.value = "";
    });
  }

  if (sbSimSelect) {
    sbSimSelect.addEventListener("change", (e) => {
      const simType = e.target.value;
      if (!simType) return;

      const resultMsg = sandboxEngine.runSimulation(simType, activeCityData);
      appendChatMessage("ai", resultMsg);
      sbSimSelect.value = "";
    });
  }

  if (sbWhatifSelect) {
    sbWhatifSelect.addEventListener("change", (e) => {
      const scenarioKey = e.target.value;
      if (!scenarioKey) return;

      const scenarioMsg = sandboxEngine.runWhatIfScenario(scenarioKey, activeCityData);
      appendChatMessage("ai", scenarioMsg);
      sbWhatifSelect.value = "";
    });
  }

  if (sbPresentationBtn) {
    sbPresentationBtn.addEventListener("click", () => {
      presentationBanner.classList.remove("hidden");
      sandboxEngine.startPresentationMode(activeCityData, (narration) => {
        presentationText.textContent = narration;
      });
    });
  }

  if (exitPresentationBtn) {
    exitPresentationBtn.addEventListener("click", () => {
      sandboxEngine.stopPresentationMode();
      presentationBanner.classList.add("hidden");
    });
  }

  if (sbExportPngBtn) {
    sbExportPngBtn.addEventListener("click", () => sandboxEngine.exportPngSnapshot());
  }

  if (sbExportReportBtn) {
    sbExportReportBtn.addEventListener("click", () => sandboxEngine.exportArchitectureReport(activeCityData));
  }

  // 3. Camera Controls
  document.getElementById("zoom-in-btn").addEventListener("click", () => {
    cityEngine.cameraDistance = Math.max(10, cityEngine.cameraDistance - 5);
    cityEngine.updateCameraPosition();
  });

  document.getElementById("zoom-out-btn").addEventListener("click", () => {
    cityEngine.cameraDistance = Math.min(90, cityEngine.cameraDistance + 5);
    cityEngine.updateCameraPosition();
  });

  document.getElementById("rotate-btn").addEventListener("click", () => {
    cityEngine.cameraTheta += Math.PI / 4;
    cityEngine.updateCameraPosition();
  });

  const flightModeBtn = document.getElementById("flight-mode-btn");
  flightModeBtn.addEventListener("click", () => {
    cityEngine.isFlightMode = !cityEngine.isFlightMode;
    flightModeBtn.classList.toggle("active", cityEngine.isFlightMode);
    flightModeBtn.textContent = cityEngine.isFlightMode ? "[FLYING] Drone Active" : "[FLY] Flight Mode";
  });

  const labelsToggleBtn = document.getElementById("labels-toggle-btn");
  labelsToggleBtn.addEventListener("click", () => {
    cityEngine.showLabels = !cityEngine.showLabels;
    labelsToggleBtn.classList.toggle("active", cityEngine.showLabels);
    cityEngine.update3DLabels();
  });

  document.getElementById("reset-btn").addEventListener("click", () => {
    cityEngine.isFlightMode = false;
    flightModeBtn.classList.remove("active");
    flightModeBtn.textContent = "[FLY] Flight Mode";
    cityEngine.cameraTarget.set(0, 0, 0);
    cityEngine.cameraDistance = 35;
    cityEngine.cameraTheta = Math.PI / 4;
    cityEngine.cameraPhi = Math.PI / 3;
    cityEngine.updateCameraPosition();
    cityEngine.selectBuilding(null);
  });

  // 4. District Filters
  const districtsList = [
    { key: "all", label: "[ALL] All Districts" },
    { key: "engineering", label: "[ENG] Engineering" },
    { key: "knowledge", label: "[DOC] Knowledge" },
    { key: "cloud", label: "[CLOUD] Cloud Infra" },
    { key: "operations", label: "[OPS] Operations" },
    { key: "security", label: "[SEC] Security" },
    { key: "business", label: "[BIZ] Business" },
    { key: "data", label: "[DATA] Data" },
    { key: "ai", label: "[AI] AI District" }
  ];

  districtFiltersContainer.innerHTML = districtsList
    .map((d, idx) => `<button class="filter-pill ${idx === 0 ? "active" : ""}" data-district="${d.key}">${d.label}</button>`)
    .join("");

  districtFiltersContainer.querySelectorAll(".filter-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      districtFiltersContainer.querySelectorAll(".filter-pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      const key = pill.getAttribute("data-district");
      cityEngine.setDistrictFilter(key);
    });
  });

  // 5. Timeline Slider & Heatmap Overlays
  timelineButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      timelineButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const state = btn.getAttribute("data-timeline");
      cityEngine.setTimelineState(state);
    });
  });

  heatmapSelect.addEventListener("change", (e) => {
    cityEngine.setHeatmapFilter(e.target.value);
  });

  // 6. Search Engine
  searchInput.addEventListener("input", (e) => {
    cityEngine.searchQuery = e.target.value.trim();
    cityEngine.updateBuildingMaterials();
  });

  // 7. Analytics Modal
  analyticsBtn.addEventListener("click", () => {
    analyticsModal.classList.remove("hidden");
    analyticsEngine.loadAndRender();
  });

  analyticsCloseBtn.addEventListener("click", () => {
    analyticsModal.classList.add("hidden");
  });

  // 8. Hover Tooltip
  cityEngine.onBuildingHover = (building, mouseX, mouseY) => {
    if (!building) {
      tooltipElement.classList.remove("visible");
      return;
    }

    const meta = ENTERPRISE_METAPHOR_MAP[building.metaphor] || ENTERPRISE_METAPHOR_MAP.building;
    const districtObj = DISTRICTS_MAP[building.district] || DISTRICTS_MAP.engineering;

    tooltipElement.style.left = `${mouseX}px`;
    tooltipElement.style.top = `${mouseY}px`;
    tooltipElement.querySelector(".tooltip-title").innerHTML = `${meta.label} ${building.name}`;
    tooltipElement.querySelector(".tooltip-sub").innerHTML = `${districtObj.name} • ${building.owner} • ${building.health.toUpperCase()}`;
    tooltipElement.classList.add("visible");
  };

  // 9. Building Selection & Intelligence Drawer
  cityEngine.onBuildingSelect = (building) => {
    currentSelectedBuilding = building;

    if (!building) {
      drawerPanel.classList.remove("open");
      return;
    }

    const meta = ENTERPRISE_METAPHOR_MAP[building.metaphor] || ENTERPRISE_METAPHOR_MAP.building;
    const districtObj = DISTRICTS_MAP[building.district] || DISTRICTS_MAP.engineering;

    document.getElementById("drawer-type-badge").innerHTML = `[${meta.label.toUpperCase()}] ${meta.label} • ${districtObj.name}`;
    document.getElementById("drawer-title").textContent = building.name;

    const metaContainer = document.getElementById("drawer-meta-grid");
    metaContainer.innerHTML = `
      <div class="meta-card">
        <span class="meta-label">Team & Lead</span>
        <span class="meta-value">${building.owner}<br><small style="color:var(--text-muted);">${building.leadEngineer}</small></span>
      </div>
      <div class="meta-card">
        <span class="meta-label">Language / Stack</span>
        <span class="meta-value">${building.language}</span>
      </div>
      <div class="meta-card">
        <span class="meta-label">Commits (30d)</span>
        <span class="meta-value">${building.commits} commits</span>
      </div>
      <div class="meta-card">
        <span class="meta-label">Risk & Tech Debt</span>
        <span class="meta-value health-badge health-${building.health}">
          <span class="health-dot"></span>
          Risk: ${building.riskScore} | Debt: ${building.techDebtScore}
        </span>
      </div>
    `;

    document.getElementById("drawer-description").textContent = building.description;
    document.getElementById("drawer-tech-debt").textContent = building.techDebt;

    const depsContainer = document.getElementById("drawer-deps-list");
    if (building.dependencies && building.dependencies.length > 0) {
      depsContainer.innerHTML = building.dependencies
        .map((depId) => {
          const depB = activeCityData.buildings.find((b) => b.id === depId);
          return `<span class="chip-prompt" data-id="${depId}">[DEP] ${depB ? depB.name : depId}</span>`;
        })
        .join(" ");

      depsContainer.querySelectorAll(".chip-prompt").forEach((chip) => {
        chip.addEventListener("click", () => {
          const targetId = chip.getAttribute("data-id");
          cityEngine.selectBuilding(targetId);
        });
      });
    } else {
      depsContainer.innerHTML = `<span style="color: var(--text-dim); font-style: italic;">No upstream dependencies (Core Service)</span>`;
    }

    drawerPanel.classList.add("open");

    // Auto trigger Gemini Explanation
    fetchGeminiExplanation(building.id, "explain");
  };

  drawerCloseBtn.addEventListener("click", () => {
    drawerPanel.classList.remove("open");
    cityEngine.selectBuilding(null);
  });

  // 10. Gemini Quick Action Buttons in Drawer
  document.querySelectorAll("[data-ai-action]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!currentSelectedBuilding) return;
      const actionType = btn.getAttribute("data-ai-action");
      fetchGeminiExplanation(currentSelectedBuilding.id, actionType);
    });
  });

  async function fetchGeminiExplanation(buildingId, actionType) {
    const aiBox = document.getElementById("drawer-ai-response");
    aiBox.innerHTML = `<div class="ai-loading-skeleton">[AI] Gemini 3.6 Flash analyzing enterprise digital twin...</div>`;

    try {
      const res = await fetch("/api/gemini/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ buildingId, actionType }),
      });

      const data = await res.json();
      if (data.answer) {
        aiBox.innerHTML = formatMarkdown(data.answer);
      } else {
        aiBox.innerHTML = `<span style="color: var(--status-critical);">Error receiving AI analysis.</span>`;
      }
    } catch (err) {
      aiBox.innerHTML = `<span style="color: var(--status-critical);">Failed to connect to backend AI server.</span>`;
    }
  }

  // 11. Floating Gemini AI Assistant Chat Copilot
  copilotToggleBtn.addEventListener("click", () => {
    copilotWindow.classList.toggle("hidden");
  });

  copilotCloseBtn.addEventListener("click", () => {
    copilotWindow.classList.add("hidden");
  });

  copilotSendBtn.addEventListener("click", sendCopilotMessage);
  copilotInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") sendCopilotMessage();
  });

  document.querySelectorAll(".chip-prompt[data-prompt]").forEach((chip) => {
    chip.addEventListener("click", () => {
      const promptText = chip.getAttribute("data-prompt");
      copilotInput.value = promptText;
      sendCopilotMessage();
    });
  });

  async function sendCopilotMessage() {
    const text = copilotInput.value.trim();
    if (!text) return;

    copilotInput.value = "";
    appendChatMessage("user", text);
    const typingBubble = appendChatMessage("ai", "[AI] Gemini is consulting enterprise digital twin...");

    try {
      const res = await fetch("/api/gemini/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          selectedBuildingId: currentSelectedBuilding ? currentSelectedBuilding.id : null,
          currentDistrict: cityEngine.currentDistrictFilter
        }),
      });

      const data = await res.json();
      if (data.answer) {
        typingBubble.innerHTML = formatMarkdown(data.answer);
      } else {
        typingBubble.innerHTML = "Sorry, I couldn't process that query.";
      }
    } catch (err) {
      typingBubble.innerHTML = "Unable to connect to AI server.";
    }

    copilotMessages.scrollTop = copilotMessages.scrollHeight;
  }

  // 12. Enterprise Integrations Hub Modal Handler
  integrationsBtn.addEventListener("click", () => {
    integrationsModal.classList.remove("hidden");
    renderIntegrationsHub();
  });

  integrationsCloseBtn.addEventListener("click", () => {
    integrationsModal.classList.add("hidden");
  });

  function renderIntegrationsHub(activeCategory = "all", searchQuery = "") {
    const stats = integrationManager.getSummaryStats();
    const categories = [
      "all", "Source Control", "Project Management", "Communication",
      "Documentation", "Cloud Platforms", "Containers", "Databases",
      "Monitoring", "Security", "Business Systems", "AI Platforms",
      "DevOps", "Sustainability"
    ];

    const items = integrationManager.getIntegrations(activeCategory, searchQuery);

    integrationsContainer.innerHTML = `
      <!-- Top Summary Metrics Bar -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; margin-bottom: 20px;">
        <div class="meta-card">
          <span class="meta-label">Connected Enterprise Services</span>
          <span class="meta-value" style="font-size: 20px; color: var(--accent-cyan);">${stats.connected} / ${stats.total} Platforms</span>
        </div>
        <div class="meta-card">
          <span class="meta-label">Total Indexed Objects</span>
          <span class="meta-value" style="font-size: 20px; color: #10b981;">${stats.totalSynced} Nodes</span>
        </div>
        <div class="meta-card">
          <span class="meta-label">Sync Mesh Health Score</span>
          <span class="meta-value" style="font-size: 20px; color: #38bdf8;">${stats.healthPercent}% Operational</span>
        </div>
        <div class="meta-card" style="display: flex; align-items: center; justify-content: center;">
          <button id="global-resync-btn" class="btn-hud-action" style="width: 100%; height: 100%; border-color: var(--accent-cyan);">
            [SYNC] Trigger Global Re-Sync Engine
          </button>
        </div>
      </div>

      <!-- Filter Controls & Search -->
      <div style="display: flex; gap: 10px; align-items: center; margin-bottom: 16px; flex-wrap: wrap;">
        <input
          type="text"
          id="integration-search-input"
          class="hud-search-input"
          style="max-width: 280px;"
          placeholder="[SEARCH] Filter connectors (GitHub, AWS, Jira)..."
          value="${searchQuery}"
        />

        <div style="display: flex; gap: 6px; overflow-x: auto; padding-bottom: 4px; flex: 1;">
          ${categories.map(cat => `
            <button class="filter-pill ${activeCategory === cat ? 'active' : ''}" data-cat="${cat}">
              ${cat === 'all' ? '[ALL] All' : cat}
            </button>
          `).join('')}
        </div>
      </div>

      <!-- Connector Cards Grid -->
      <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 14px; max-height: 520px; overflow-y: auto; padding-right: 4px;">
        ${items.map(item => `
          <div style="background: rgba(15, 23, 42, 0.85); border: 1px solid var(--glass-border); border-radius: 12px; padding: 14px; display: flex; flex-direction: column; justify-content: space-between;">
            <div>
              <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px;">
                <div style="display: flex; align-items: center; gap: 8px;">
                  <span style="font-size: 13px; font-weight:700; color: var(--accent-cyan);">${item.icon}</span>
                  <div>
                    <h4 style="margin:0; font-size: 15px; color: var(--text-bright);">${item.name}</h4>
                    <span style="font-size: 11px; color: var(--text-muted);">${item.category} • ${item.authType}</span>
                  </div>
                </div>
                <span class="health-badge ${item.status === 'connected' ? 'health-optimal' : 'health-warning'}">
                  <span class="health-dot"></span> ${item.status.toUpperCase()}
                </span>
              </div>

              <p style="font-size: 12px; color: var(--text-muted); line-height: 1.4; margin-bottom: 10px;">
                ${item.description}
              </p>

              <div style="background: rgba(255,255,255,0.03); padding: 8px; border-radius: 6px; font-size: 11px; color: var(--text-bright); margin-bottom: 12px;">
                <strong>Digital Twin Map:</strong> ${item.digitalTwinMapping}<br>
                <strong>Items Synced:</strong> ${item.itemsSynced.toLocaleString()} objects (Updated ${item.lastSync})
              </div>
            </div>

            <div style="display: flex; gap: 8px;">
              <button class="btn-hud-action btn-sync-connector" data-id="${item.id}" style="flex: 1; font-size: 12px;">
                [SYNC] ${item.status === 'syncing' ? 'Syncing...' : 'Sync Now'}
              </button>
              <button class="filter-pill btn-config-connector" data-id="${item.id}" style="font-size: 12px;">
                [CFG] Config
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    // Event listeners inside modal
    integrationsContainer.querySelectorAll("[data-cat]").forEach(btn => {
      btn.addEventListener("click", () => {
        const cat = btn.getAttribute("data-cat");
        renderIntegrationsHub(cat, searchQuery);
      });
    });

    const searchElem = integrationsContainer.querySelector("#integration-search-input");
    if (searchElem) {
      searchElem.addEventListener("input", (e) => {
        renderIntegrationsHub(activeCategory, e.target.value.trim());
      });
    }

    integrationsContainer.querySelectorAll(".btn-sync-connector").forEach(btn => {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-id");
        btn.textContent = "[SYNCING]...";
        await integrationManager.triggerSync(id);
        renderIntegrationsHub(activeCategory, searchQuery);
      });
    });

    integrationsContainer.querySelectorAll(".btn-config-connector").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id");
        const key = prompt(`Enter API Key / Token / OAuth Secret for ${id.toUpperCase()}:`, "sk_live_enterprise_twin_prod_98234");
        if (key) {
          integrationManager.configureIntegration(id, { authType: "Live OAuth2 Key" });
          renderIntegrationsHub(activeCategory, searchQuery);
        }
      });
    });

    const globalSyncBtn = integrationsContainer.querySelector("#global-resync-btn");
    if (globalSyncBtn) {
      globalSyncBtn.addEventListener("click", async () => {
        globalSyncBtn.textContent = "[SYNCING] All Platforms...";
        const promises = integrationManager.integrations.map(i => integrationManager.triggerSync(i.id));
        await Promise.all(promises);
        renderIntegrationsHub(activeCategory, searchQuery);
      });
    }
  }

  // 13. Enterprise Knowledge Graph Modal Handler
  knowledgeGraphBtn.addEventListener("click", () => {
    graphModal.classList.remove("hidden");
    renderKnowledgeGraph();
  });

  graphCloseBtn.addEventListener("click", () => {
    graphModal.classList.add("hidden");
  });

  function renderKnowledgeGraph() {
    const buildings = activeCityData.buildings;

    graphContainer.innerHTML = `
      <div style="display: flex; gap: 16px; min-height: 500px;">
        <!-- Left: Interactive Graph Visualization Canvas -->
        <div style="flex: 2; background: rgba(10, 15, 30, 0.9); border: 1px solid var(--glass-border); border-radius: 12px; padding: 16px; position: relative; overflow: hidden; display: flex; flex-direction: column;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
            <span style="font-size: 13px; font-weight: 700; color: var(--accent-cyan);">
              [GRAPH] Enterprise Knowledge Mesh Nodes (${buildings.length} Mapped Assets)
            </span>
            <span style="font-size: 11px; color: var(--text-muted);">
              Click any node to trace dependency blast radius
            </span>
          </div>

          <div id="graph-svg-container" style="flex: 1; border: 1px dashed rgba(255,255,255,0.1); border-radius: 8px; display: flex; align-items: center; justify-content: center; position: relative; overflow: auto; padding: 10px;">
            <svg id="knowledge-svg" width="650" height="420" viewBox="0 0 650 420" style="width: 100%; height: 100%;">
              <defs>
                <marker id="arrow" viewBox="0 0 10 10" refX="16" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="rgba(56, 189, 248, 0.6)"/>
                </marker>
              </defs>
              <g id="svg-edges"></g>
              <g id="svg-nodes"></g>
            </svg>
          </div>
        </div>

        <!-- Right: Node Blast Radius & Relationship Inspector -->
        <div style="flex: 1; background: rgba(15, 23, 42, 0.85); border: 1px solid var(--glass-border); border-radius: 12px; padding: 16px; display: flex; flex-direction: column;" id="graph-inspector-panel">
          <h3 style="margin-top:0; font-size: 16px; color: var(--text-bright); border-bottom: 1px solid var(--glass-border); padding-bottom: 8px;">
            [INSPECT] Blast Radius Inspector
          </h3>
          <p style="font-size: 12px; color: var(--text-muted);">
            Select a node in the Knowledge Mesh on the left to inspect its upstream & downstream service blast radius.
          </p>
          <div id="graph-inspector-details" style="margin-top: 12px; font-size: 12px; color: var(--text-bright);">
            <!-- Populated on click -->
            <div style="padding: 20px; text-align: center; color: var(--text-dim); font-style: italic;">
              Click any node in the graph to begin inspection.
            </div>
          </div>
        </div>
      </div>
    `;

    // Render Nodes & Edges in SVG
    const svgEdges = graphContainer.querySelector("#svg-edges");
    const svgNodes = graphContainer.querySelector("#svg-nodes");

    const nodePositions = new Map();
    const cols = 5;
    buildings.forEach((b, idx) => {
      const row = Math.floor(idx / cols);
      const col = idx % cols;
      const x = 70 + col * 125;
      const y = 50 + row * 85;
      nodePositions.set(b.id, { x, y, building: b });
    });

    // Draw Edges
    let edgesHtml = "";
    buildings.forEach((b) => {
      const srcPos = nodePositions.get(b.id);
      if (!srcPos) return;

      b.dependencies.forEach((depId) => {
        const tgtPos = nodePositions.get(depId);
        if (tgtPos) {
          edgesHtml += `
            <line
              x1="${srcPos.x}" y1="${srcPos.y}"
              x2="${tgtPos.x}" y2="${tgtPos.y}"
              stroke="rgba(56, 189, 248, 0.35)"
              stroke-width="1.5"
              marker-end="url(#arrow)"
            />
          `;
        }
      });
    });
    svgEdges.innerHTML = edgesHtml;

    // Draw Nodes
    let nodesHtml = "";
    nodePositions.forEach((pos, id) => {
      const b = pos.building;
      const meta = ENTERPRISE_METAPHOR_MAP[b.metaphor] || ENTERPRISE_METAPHOR_MAP.building;
      const color = b.health === "critical" ? "#ef4444" : b.health === "warning" ? "#f59e0b" : meta.color || "#38bdf8";

      nodesHtml += `
        <g class="graph-node-group" data-id="${b.id}" style="cursor: pointer;">
          <circle cx="${pos.x}" cy="${pos.y}" r="18" fill="${color}" fill-opacity="0.85" stroke="#ffffff" stroke-width="1.5" />
          <text x="${pos.x}" y="${pos.y + 4}" text-anchor="middle" font-size="9" fill="#ffffff" font-weight="bold">[NODE]</text>
          <text x="${pos.x}" y="${pos.y + 32}" text-anchor="middle" font-size="10" fill="var(--text-bright)" font-weight="600">${b.name.substring(0, 14)}</text>
        </g>
      `;
    });
    svgNodes.innerHTML = nodesHtml;

    // Click listener on nodes
    svgNodes.querySelectorAll(".graph-node-group").forEach((group) => {
      group.addEventListener("click", () => {
        const id = group.getAttribute("data-id");
        const b = buildings.find((item) => item.id === id);
        if (b) {
          inspectNode(b);
        }
      });
    });

    function inspectNode(b) {
      const inspector = graphContainer.querySelector("#graph-inspector-details");
      const meta = ENTERPRISE_METAPHOR_MAP[b.metaphor] || ENTERPRISE_METAPHOR_MAP.building;
      const districtObj = DISTRICTS_MAP[b.district] || DISTRICTS_MAP.engineering;

      const upstream = b.dependencies.map((depId) => {
        const depB = buildings.find((item) => item.id === depId);
        return depB ? depB.name : depId;
      });

      const downstream = buildings.filter((item) => item.dependencies.includes(b.id)).map((item) => item.name);

      inspector.innerHTML = `
        <div style="background: rgba(255,255,255,0.03); padding: 12px; border-radius: 8px; border: 1px solid var(--glass-border); margin-bottom: 12px;">
          <div style="font-size: 15px; font-weight: 700; color: var(--accent-cyan); display: flex; align-items: center; gap: 6px;">
            [${meta.label.toUpperCase()}] ${b.name}
          </div>
          <div style="font-size: 11px; color: var(--text-muted); margin-top: 4px;">
            ${districtObj.name} • Lead: ${b.leadEngineer} (${b.owner})
          </div>
        </div>

        <div style="margin-bottom: 10px;">
          <strong>Health Status:</strong>
          <span class="health-badge health-${b.health}">
            <span class="health-dot"></span> ${b.health.toUpperCase()}
          </span>
        </div>

        <div style="margin-bottom: 10px;">
          <strong>Risk Score:</strong> ${b.riskScore}/100 | <strong>Tech Debt:</strong> ${b.techDebtScore}/100
        </div>

        <div style="margin-bottom: 12px;">
          <strong>Upstream Dependencies (${upstream.length}):</strong><br>
          <span style="color: var(--text-muted); font-size: 11px;">
            ${upstream.length > 0 ? upstream.join(", ") : "None (Core Root Node)"}
          </span>
        </div>

        <div style="margin-bottom: 12px;">
          <strong>Downstream Impacted Services (${downstream.length}):</strong><br>
          <span style="color: var(--status-warning); font-size: 11px;">
            ${downstream.length > 0 ? downstream.join(", ") : "None (Leaf Service)"}
          </span>
        </div>

        <button id="focus-3d-node-btn" class="btn-hud-action" style="width: 100%; font-size: 12px; border-color: var(--accent-cyan);">
          [TARGET] Focus 3D Twin Camera on ${b.name}
        </button>
      `;

      const focusBtn = inspector.querySelector("#focus-3d-node-btn");
      if (focusBtn) {
        focusBtn.addEventListener("click", () => {
          graphModal.classList.add("hidden");
          cityEngine.selectBuilding(b.id);
        });
      }
    }
  }

  function appendChatMessage(sender, message) {
    const bubble = document.createElement("div");
    bubble.className = `chat-bubble ${sender}`;
    bubble.innerHTML = formatMarkdown(message);
    copilotMessages.appendChild(bubble);
    copilotMessages.scrollTop = copilotMessages.scrollHeight;
    return bubble;
  }

  function formatMarkdown(str) {
    if (!str) return "";
    return str
      .replace(/### (.*?)\n/g, "<h4>$1</h4>")
      .replace(/#### (.*?)\n/g, "<h5>$1</h5>")
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.*?)\*/g, "<em>$1</em>")
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\n\n/g, "<br><br>")
      .replace(/\n- /g, "<br>• ");
  }
});
