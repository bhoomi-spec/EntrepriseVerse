import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { ENTERPRISE_CITY_DATA, DISTRICTS_MAP } from "./data/enterprise.js";

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json());

  // Initialize Gemini AI Client
  const apiKey = process.env.GEMINI_API_KEY;
  let aiClient: GoogleGenAI | null = null;

  function getAiClient(): GoogleGenAI {
    if (!aiClient) {
      if (!apiKey) {
        console.warn("GEMINI_API_KEY environment variable is missing. AI features will fallback to smart structured responses.");
      }
      aiClient = new GoogleGenAI({
        apiKey: apiKey || "MOCK_KEY",
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });
    }
    return aiClient;
  }

  // Helper for resilient Gemini API calls with retries and intelligent fallback
  async function generateGeminiContent(
    prompt: string,
    systemInstruction: string,
    fallbackGenerator: () => string
  ): Promise<string> {
    if (!apiKey) {
      return fallbackGenerator();
    }

    const ai = getAiClient();
    const modelsToTry = [
      "gemini-3.6-flash",
      "gemini-flash-latest",
      "gemini-3.1-flash-lite"
    ];

    for (const model of modelsToTry) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const response = await ai.models.generateContent({
            model,
            contents: prompt,
            config: { systemInstruction },
          });

          if (response && response.text) {
            return response.text;
          }
        } catch (err: any) {
          console.warn(`Gemini API model ${model} (attempt ${attempt + 1}) returned error:`, err?.message || err);
          await new Promise((resolve) => setTimeout(resolve, 300));
        }
      }
    }

    console.warn("All Gemini API models returned transient errors or high demand. Utilizing intelligent digital twin fallback.");
    return fallbackGenerator();
  }

  // API Route: Analytics & Enterprise Overview
  app.get("/api/analytics", (req, res) => {
    const districtsCount: Record<string, number> = {};
    let totalCommits = 0;
    let criticalCount = 0;
    let warningCount = 0;

    ENTERPRISE_CITY_DATA.buildings.forEach((b) => {
      districtsCount[b.district] = (districtsCount[b.district] || 0) + 1;
      totalCommits += b.commits || 0;
      if (b.health === "critical") criticalCount++;
      if (b.health === "warning") warningCount++;
    });

    res.json({
      metrics: ENTERPRISE_CITY_DATA.metrics,
      districtsBreakdown: districtsCount,
      totalCommits,
      activeIncidents: criticalCount + warningCount,
      totalAssetsCount: ENTERPRISE_CITY_DATA.buildings.length
    });
  });

  // API Route: Gemini Explain & Action Insights
  app.post("/api/gemini/explain", async (req, res) => {
    try {
      const { buildingId, actionType, question } = req.body;
      const building = ENTERPRISE_CITY_DATA.buildings.find((b) => b.id === buildingId);

      if (!building) {
        return res.status(404).json({ error: "Asset not found in enterprise digital twin" });
      }

      let prompt = "";
      switch (actionType) {
        case "explain":
          prompt = `You are the Lead Enterprise Architect at OmniCorp. Explain the asset "${building.name}" in District "${building.district}".
Context:
- Description: ${building.description}
- Team Owner: ${building.owner} (Lead: ${building.leadEngineer})
- Language/Tech: ${building.language}
- Risk Score: ${building.riskScore}/100 | Health: ${building.health}
- Dependencies: ${building.dependencies.join(", ")}
- Tech Debt: ${building.techDebt}

Provide 3 structured sections with Markdown headings:
1. Core Function & Operational Purpose
2. Upstream & Downstream System Dependencies
3. Strategic Engineering Recommendations`;
          break;

        case "architecture":
          prompt = `Analyze the architectural position of "${building.name}" within OmniCorp's Enterprise Digital Twin.
Connected APIs: ${building.connectedApis.join(", ")}
Upstream Services: ${building.dependencies.join(", ")}
Cloud Utilization: ${building.cloudUtil}%

Provide an architectural audit detailing system bottlenecks, single-points-of-failure, and scaling characteristics.`;
          break;

        case "dependencies":
          prompt = `Perform a deep dependency and blast-radius risk analysis for "${building.name}".
What breaks if this service goes offline or experiences 500 errors? Analyze both direct dependencies (${building.dependencies.join(", ")}) and consumer impact across connected districts.`;
          break;

        case "tech_debt":
          prompt = `Formulate a 3-phase Technical Debt Refactoring Plan for "${building.name}".
Current Debt Note: "${building.techDebt}". Tech Debt Score: ${building.techDebtScore}/100.
Detail concrete steps to reduce risk while maintaining 99.99% service availability.`;
          break;

        case "onboarding":
          prompt = `Write a 2-minute Developer Onboarding Briefing for a new engineer assigned to "${building.name}" under ${building.owner}.
Detail tech stack (${building.language}), key APIs (${building.connectedApis.join(", ")}), testing protocols, and first-week objectives.`;
          break;

        case "refactor_suggest":
          prompt = `Suggest automated refactoring and modernization patterns for "${building.name}" (${building.language}). Focus on performance, memory usage, and fault tolerance.`;
          break;

        default:
          prompt = question || `Provide a complete summary of ${building.name} for enterprise leadership.`;
      }

      const systemInstruction = "You are EnterpriseVerse AI, a principal enterprise systems architect and digital twin intelligence engine. Provide crisp, actionable, markdown-formatted technical insights for software engineers, engineering managers, and enterprise decision makers.";

      const fallbackGenerator = () => {
        const districtInfo = DISTRICTS_MAP[building.district as keyof typeof DISTRICTS_MAP]?.name || building.district;
        const depNames = building.dependencies.map(depId => {
          const depB = ENTERPRISE_CITY_DATA.buildings.find(b => b.id === depId);
          return depB ? depB.name : depId;
        });

        return `### ❖ Enterprise Twin Intelligence Briefing: ${building.name}
**Asset Class:** ${building.metaphor.toUpperCase()} | **District:** ${districtInfo}
- **Engineering Owner:** ${building.owner} (Lead: ${building.leadEngineer})
- **Tech Stack:** ${building.language} | **Cloud Utilization:** ${building.cloudUtil}%
- **Health Status:** ${building.health.toUpperCase()} | **Risk Score:** ${building.riskScore}/100 | **Tech Debt Score:** ${building.techDebtScore}/100

#### 1. Core Operational Purpose
${building.description}

#### 2. Architecture & Dependencies
- **Direct Upstream Dependencies:** ${depNames.length > 0 ? depNames.join(", ") : "None (Core Root Service)"}
- **Connected Interfaces & APIs:** ${building.connectedApis.join(", ") || "Internal Core Bus"}

#### 3. Risk & Tech Debt Analysis
- **Debt Note:** ${building.techDebt}
- **Architectural Directive:** ${building.health === "critical" ? "High Priority: Refactor legacy interfaces and decouple blast radius." : building.health === "warning" ? "Medium Priority: Schedule refactoring in upcoming engineering sprint." : "Optimal SLA parameters maintained."}`;
      };

      const answer = await generateGeminiContent(prompt, systemInstruction, fallbackGenerator);
      res.json({ answer });
    } catch (err: any) {
      console.error("Error in /api/gemini/explain:", err);
      res.status(500).json({ error: "Failed to generate AI analysis: " + (err.message || String(err)) });
    }
  });

  // API Route: Integrations Hub & Connectors
  app.get("/api/integrations", (req, res) => {
    res.json({
      status: "ok",
      connectorsCount: 28,
      activeSyncs: 28,
      lastGlobalSync: new Date().toISOString(),
      healthIndex: 98.4
    });
  });

  // API Route: Enterprise Knowledge Graph Mesh
  app.get("/api/knowledge-graph", (req, res) => {
    const nodes = ENTERPRISE_CITY_DATA.buildings.map((b) => ({
      id: b.id,
      name: b.name,
      type: b.metaphor,
      district: b.district,
      owner: b.owner,
      health: b.health,
      techDebtScore: b.techDebtScore,
      riskScore: b.riskScore
    }));

    const edges: Array<{ source: string; target: string; type: string }> = [];
    ENTERPRISE_CITY_DATA.buildings.forEach((b) => {
      b.dependencies.forEach((depId) => {
        edges.push({
          source: b.id,
          target: depId,
          type: "DEPENDS_ON"
        });
      });
    });

    res.json({ nodes, edges, totalRelationships: edges.length });
  });

  // API Route: Cross-Platform Universal Search
  app.get("/api/enterprise-search", (req, res) => {
    const query = String(req.query.q || "").toLowerCase().trim();
    if (!query) {
      return res.json({ results: [] });
    }

    const matches = ENTERPRISE_CITY_DATA.buildings.filter((b) =>
      b.name.toLowerCase().includes(query) ||
      b.description.toLowerCase().includes(query) ||
      b.owner.toLowerCase().includes(query) ||
      b.language.toLowerCase().includes(query) ||
      b.district.toLowerCase().includes(query) ||
      b.connectedApis.some(a => a.toLowerCase().includes(query))
    );

    res.json({
      query,
      count: matches.length,
      results: matches.map(b => ({
        id: b.id,
        title: b.name,
        type: b.metaphor,
        district: b.district,
        owner: b.owner,
        snippet: b.description,
        health: b.health
      }))
    });
  });

  // API Route: AI Conversational Copilot Chat
  app.post("/api/gemini/chat", async (req, res) => {
    try {
      const { message, selectedBuildingId, currentDistrict } = req.body;

      if (!message || typeof message !== "string") {
        return res.status(400).json({ error: "Message string is required" });
      }

      const selectedBuilding = selectedBuildingId
        ? ENTERPRISE_CITY_DATA.buildings.find((b) => b.id === selectedBuildingId)
        : null;

      const summaryContext = {
        organization: ENTERPRISE_CITY_DATA.organization,
        activeDistrict: currentDistrict || "All Districts",
        metrics: ENTERPRISE_CITY_DATA.metrics,
        selectedAsset: selectedBuilding ? {
          name: selectedBuilding.name,
          district: selectedBuilding.district,
          owner: selectedBuilding.owner,
          health: selectedBuilding.health,
          techDebt: selectedBuilding.techDebt
        } : "None selected",
        districts: Object.keys(DISTRICTS_MAP)
      };

      const prompt = `User Query: "${message}"\n\nCurrent Enterprise Twin Context: ${JSON.stringify(summaryContext)}`;
      const systemInstruction = "You are the EnterpriseVerse AI Assistant, a living conversational guide to OmniCorp's digital twin enterprise city. Answer questions about systems, dependencies, technical debt, owners, APIs, microservices, and security in a polished, Apple/Linear style tone. Be precise, concise, and structured.";

      const fallbackGenerator = () => {
        const queryLower = message.toLowerCase();
        let buildingContext = "";
        if (selectedBuilding) {
          buildingContext = `\n\n**Focused Asset:** ${selectedBuilding.name} (${selectedBuilding.district} district)\n- Description: ${selectedBuilding.description}\n- Health: ${selectedBuilding.health.toUpperCase()} (Risk Score: ${selectedBuilding.riskScore})\n- Lead Architect: ${selectedBuilding.leadEngineer} (${selectedBuilding.owner})\n- Debt Note: ${selectedBuilding.techDebt}`;
        }

        if (queryLower.includes("debt") || queryLower.includes("risk") || queryLower.includes("critical") || queryLower.includes("health")) {
          const highDebtList = ENTERPRISE_CITY_DATA.buildings
            .filter(b => b.health === "critical" || b.techDebtScore > 70)
            .map(b => `- **${b.name}** (${b.district}): Debt Score ${b.techDebtScore}/100 — "${b.techDebt}"`)
            .join("\n");

          return `### ❖ Enterprise Twin Technical Debt & Risk Assessment
Telemetry from OmniCorp's digital twin highlights the highest-risk enterprise assets:

${highDebtList}${buildingContext}

*Strategic Directive:* Prioritize decoupling dependencies for critical-health microservices to mitigate enterprise risk.`;
        }

        if (queryLower.includes("district") || queryLower.includes("architecture") || queryLower.includes("overview")) {
          const districtSummary = Object.entries(DISTRICTS_MAP)
            .map(([key, info]) => {
              const count = ENTERPRISE_CITY_DATA.buildings.filter(b => b.district === key).length;
              return `- **${info.name}**: ${count} active microservices/nodes`;
            })
            .join("\n");

          return `### ❖ Digital Twin Architecture Overview
OmniCorp's Enterprise Digital Twin visualizes ${ENTERPRISE_CITY_DATA.buildings.length} mapped digital assets across 8 districts:

${districtSummary}${buildingContext}

Use the district filter bar or click individual 3D structures to inspect microservices and dependency lines.`;
        }

        if (queryLower.includes("owner") || queryLower.includes("team") || queryLower.includes("lead")) {
          const teams = Array.from(new Set(ENTERPRISE_CITY_DATA.buildings.map(b => `${b.owner} (Lead: ${b.leadEngineer})`)));
          return `### ❖ Enterprise Team & Engineering Ownership
EnterpriseVerse tracks ownership across all squads:

${teams.map(t => `- **${t}**`).join("\n")}${buildingContext}`;
        }

        return `### ❖ EnterpriseVerse Copilot
Regarding: "${message}"

OmniCorp's Digital Twin actively monitors ${ENTERPRISE_CITY_DATA.buildings.length} enterprise software services, cloud nodes, and databases.${buildingContext}

**Interactive Capabilities:**
- **3D Navigation:** Pan, zoom, and rotate around the city.
- **District Isolation:** Filter by Engineering, Cloud, Knowledge, Operations, Security, Business, Data, or AI.
- **Heatmap Views:** Toggle between Health Status, Tech Debt, and Cloud Usage overlays.
- **Dependency Inspection:** Click any asset to open the Intelligence Drawer and trace upstream/downstream connections.`;
      };

      const answer = await generateGeminiContent(prompt, systemInstruction, fallbackGenerator);
      res.json({ answer });
    } catch (err: any) {
      console.error("Error in /api/gemini/chat:", err);
      res.status(500).json({ error: "Error processing copilot request: " + (err.message || String(err)) });
    }
  });

  // Vite Middleware integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`EnterpriseVerse AI server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
