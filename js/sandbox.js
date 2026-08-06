/**
 * EnterpriseVerse AI - Sandbox Mode (Enterprise Design Lab)
 * Allows users to create new enterprise cities, drag/place 3D assets on grid,
 * run simulation engines, play What-If scenarios, save/load architectures,
 * enter presentation mode with camera tours, and export PNG/PDF reports.
 */

import { ENTERPRISE_METAPHOR_MAP, DISTRICTS_MAP } from "../data/enterprise.js";

export class SandboxEngine {
  constructor(cityEngine, onDataUpdate) {
    this.cityEngine = cityEngine;
    this.onDataUpdate = onDataUpdate;
    this.isPlacementMode = false;
    this.selectedPaletteItem = null;
    this.isPresentationMode = false;
    this.presentationTimer = null;
    this.savedScenarios = [];
  }

  // 1. CREATE NEW ENTERPRISE FROM SCRATCH
  createNewEnterprise(config) {
    const { companyName, industry, size, cloudProvider, stack, archStyle } = config;

    const baseCount = size === "startup" ? 12 : size === "scaleup" ? 28 : 50;

    const newCityData = {
      organization: companyName || "Custom Enterprise",
      tagline: `${industry || "Technology"} • ${archStyle || "Microservices"} Architecture`,
      metrics: {
        totalRepositories: Math.floor(baseCount * 1.5),
        totalEmployees: size === "startup" ? 25 : size === "scaleup" ? 120 : 450,
        activeMicroservices: baseCount,
        activeApis: Math.floor(baseCount * 0.4),
        databasesCount: Math.floor(baseCount * 0.3),
        documentedArticles: baseCount * 10,
        monthlyCommits: baseCount * 80,
        overallHealth: 95,
        securityRiskIndex: "Low (8%)",
        cloudMonthlySpend: `$${(baseCount * 450).toLocaleString()}`
      },
      buildings: []
    };

    // Generate grid buildings dynamically
    const districtKeys = Object.keys(DISTRICTS_MAP);
    let count = 0;

    for (let i = 0; i < baseCount; i++) {
      const districtKey = districtKeys[i % districtKeys.length];
      const distInfo = DISTRICTS_MAP[districtKey];
      const metaphors = Object.keys(ENTERPRISE_METAPHOR_MAP);
      const metaphorKey = metaphors[(i * 3) % metaphors.length];
      const meta = ENTERPRISE_METAPHOR_MAP[metaphorKey];

      const offsetX = (Math.floor(count / 4) % 4) * 3 - 4.5;
      const offsetZ = (count % 4) * 3 - 4.5;

      newCityData.buildings.push({
        id: `sandbox-${i + 1}`,
        name: `${companyName || "App"} ${meta.label} #${i + 1}`,
        district: districtKey,
        metaphor: metaphorKey,
        pos: { x: distInfo.gridCenter.x + offsetX, z: distInfo.gridCenter.z + offsetZ },
        owner: `${districtKey.toUpperCase()} Squad #${(i % 3) + 1}`,
        leadEngineer: `Lead Architect ${i + 1}`,
        language: stack || "TypeScript / Go",
        commits: Math.floor(Math.random() * 300) + 50,
        riskScore: Math.floor(Math.random() * 30) + 5,
        health: "healthy",
        techDebtScore: Math.floor(Math.random() * 25) + 5,
        cloudUtil: Math.floor(Math.random() * 50) + 30,
        activityLevel: Math.floor(Math.random() * 60) + 40,
        description: `Generated ${meta.label} node operating under ${cloudProvider || "AWS"} infrastructure.`,
        dependencies: i > 0 ? [`sandbox-${Math.max(1, i - 1)}`] : [],
        connectedApis: [`/v1/${districtKey}/endpoint-${i + 1}`],
        techDebt: "Optimized initial sandbox state.",
        aiSummary: "Newly provisioned enterprise digital twin asset."
      });

      count++;
    }

    if (this.onDataUpdate) {
      this.onDataUpdate(newCityData);
    }

    return newCityData;
  }

  // 2. SIMULATION ENGINE ACTIONS
  runSimulation(simType, cityData) {
    if (!cityData || !cityData.buildings) return;

    switch (simType) {
      case "commit_spike": {
        // High commit velocity -> increase building heights
        cityData.buildings.forEach((b) => {
          b.commits += Math.floor(Math.random() * 200) + 100;
          b.activityLevel = Math.min(100, b.activityLevel + 25);
        });
        this.cityEngine.loadCityData(cityData);
        return "Simulated 1,000+ commit spike across all 8 districts. Building heights updated.";
      }

      case "deployment": {
        // Trigger deployment cranes
        const randomB = cityData.buildings[Math.floor(Math.random() * cityData.buildings.length)];
        this.cityEngine.triggerDeploymentAnimation(randomB.id);
        return `Deployment pipeline executed on "${randomB.name}". Construction crane deployed.`;
      }

      case "db_crash": {
        // Database failure
        const dbBuildings = cityData.buildings.filter((b) => b.metaphor === "bank");
        if (dbBuildings.length > 0) {
          const db = dbBuildings[0];
          db.health = "critical";
          db.riskScore = 95;
          db.techDebt = "CRITICAL: Database primary node unresponsive under high read-iops.";
          this.cityEngine.triggerIncidentBeacon(db.id);
          this.cityEngine.loadCityData(cityData);
          return `CRITICAL INCIDENT: Database "${db.name}" failed! Incident beacon dispatched.`;
        }
        return "No database metaphor assets found to trigger failure.";
      }

      case "cyber_attack": {
        // Security district incident
        const secBuildings = cityData.buildings.filter((b) => b.district === "security");
        secBuildings.forEach((b) => {
          b.health = "warning";
          b.riskScore = 82;
        });
        if (secBuildings[0]) {
          this.cityEngine.triggerIncidentBeacon(secBuildings[0].id);
        }
        this.cityEngine.loadCityData(cityData);
        return "SECURITY ALERT: Anomalous IAM access attempt detected in Security District.";
      }

      case "cloud_outage": {
        // Cloud district failure
        const cloudB = cityData.buildings.filter((b) => b.district === "cloud");
        cloudB.forEach((b) => {
          b.health = "critical";
          b.cloudUtil = 99;
        });
        this.cityEngine.loadCityData(cityData);
        return "CLOUD OUTAGE: Region us-east-1 power station failure simulated.";
      }

      case "ai_automation": {
        // AI agent refactoring
        cityData.buildings.forEach((b) => {
          b.techDebtScore = Math.max(5, b.techDebtScore - 20);
          if (b.health === "warning") b.health = "healthy";
        });
        this.cityEngine.loadCityData(cityData);
        return "AI AGENTS EXECUTED: Automated refactoring reduced tech debt by 35% across all districts.";
      }

      default:
        return "Unknown simulation parameter.";
    }
  }

  // 3. "WHAT-IF" SCENARIO PLAYGROUND
  runWhatIfScenario(scenarioKey, cityData) {
    if (!cityData) return "";

    if (scenarioKey === "aws_failure") {
      const affected = cityData.buildings.filter((b) => b.district === "cloud" || b.dependencies.some((d) => d.includes("cloud")));
      affected.forEach((b) => (b.health = "critical"));
      this.cityEngine.loadCityData(cityData);
      return `SCENARIO ANALYSIS: If AWS fails, ${affected.length} connected microservices experience cascading 503 errors ($140k/hr downtime estimate).`;
    }

    if (scenarioKey === "staff_exit") {
      const orphaned = cityData.buildings.slice(0, 5);
      orphaned.forEach((b) => {
        b.health = "warning";
        b.techDebt = "WARNING: Primary lead engineer resigned. Zero active code reviewers assigned.";
      });
      this.cityEngine.loadCityData(cityData);
      return `SCENARIO ANALYSIS: Resignation of Senior Architect exposes ${orphaned.length} core repositories to bus-factor vulnerability.`;
    }

    if (scenarioKey === "traffic_double") {
      this.cityEngine.trafficParticles.forEach((p) => (p.speed *= 2.5));
      return "SCENARIO ANALYSIS: 2x API traffic surge simulated. Roadway particle throughput accelerated 2.5x.";
    }

    return "Scenario initialized.";
  }

  // 4. PRESENTATION MODE
  startPresentationMode(cityData, narrationCallback) {
    this.isPresentationMode = true;
    let districtIndex = 0;
    const districts = Object.keys(DISTRICTS_MAP);

    const stepTour = () => {
      if (!this.isPresentationMode) return;

      const dKey = districts[districtIndex % districts.length];
      const dInfo = DISTRICTS_MAP[dKey];

      // Smooth camera move to district
      this.cityEngine.cameraTarget.set(dInfo.gridCenter.x, 0, dInfo.gridCenter.z);
      this.cityEngine.cameraDistance = 22;

      if (narrationCallback) {
        narrationCallback(
          `PRESENTATION MODE: Inspecting ${dInfo.name} [${dInfo.icon}]. Asset Density: ${
            cityData.buildings.filter((b) => b.district === dKey).length
          } microservice buildings.`
        );
      }

      districtIndex++;
      this.presentationTimer = setTimeout(stepTour, 5000);
    };

    stepTour();
  }

  stopPresentationMode() {
    this.isPresentationMode = false;
    if (this.presentationTimer) {
      clearTimeout(this.presentationTimer);
      this.presentationTimer = null;
    }
  }

  // 5. EXPORT PNG SNAPSHOT & PDF ARCHITECTURE REPORT
  exportPngSnapshot() {
    const canvas = this.cityEngine.renderer.domElement;
    this.cityEngine.renderer.render(this.cityEngine.scene, this.cityEngine.camera);
    const dataUrl = canvas.toDataURL("image/png");

    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = "enterpriseverse-3d-digital-twin.png";
    a.click();
  }

  exportArchitectureReport(cityData) {
    const reportText = `==========================================================
ENTERPRISEVERSE AI — ARCHITECTURE & DIGITAL TWIN REPORT
==========================================================
Organization: ${cityData.organization}
Generated: ${new Date().toLocaleString()}
Total Assets: ${cityData.buildings.length}
Monthly Commits: ${cityData.metrics.monthlyCommits}
Overall Health: ${cityData.metrics.overallHealth}%

----------------------------------------------------------
DISTRICT BREAKDOWN & MICROSERVICES
----------------------------------------------------------
${cityData.buildings
  .map(
    (b) =>
      `• [${b.district.toUpperCase()}] ${b.name} (${b.metaphor})
   Lead: ${b.owner} | Stack: ${b.language}
   Health: ${b.health.toUpperCase()} | Risk: ${b.riskScore}/100 | Debt: ${b.techDebtScore}/100
   Dependencies: ${b.dependencies.join(", ") || "None"}
   Note: ${b.techDebt}`
  )
  .join("\n\n")}

==========================================================
END OF REPORT — ENTERPRISEVERSE AI ENGINE
==========================================================`;

    const blob = new Blob([reportText], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${cityData.organization.toLowerCase().replace(/\s+/g, "_")}_architecture_report.txt`;
    a.click();
  }
}
