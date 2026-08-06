/**
 * EnterpriseVerse AI - Enterprise Analytics Dashboard Engine
 * Computes real-time enterprise metrics, velocity trends, commit distribution,
 * security risk indices, and district utilization graphs.
 */

export class AnalyticsEngine {
  constructor(analyticsContainerElement) {
    this.container = analyticsContainerElement;
  }

  async loadAndRender() {
    this.container.innerHTML = `<div class="ai-loading-skeleton">⚡ Aggregating enterprise digital twin telemetry...</div>`;

    try {
      const res = await fetch("/api/analytics");
      const data = await res.json();

      this.renderDashboard(data);
    } catch (err) {
      this.container.innerHTML = `<span style="color: var(--status-critical);">Failed to load analytics telemetry.</span>`;
    }
  }

  renderDashboard(data) {
    const { metrics, districtsBreakdown, totalCommits, activeIncidents, totalAssetsCount } = data;

    this.container.innerHTML = `
      <div class="analytics-grid">
        <!-- Top KPI Cards -->
        <div class="analytics-kpi-card">
          <span class="kpi-label">Engineering Velocity</span>
          <span class="kpi-value">${totalCommits.toLocaleString()} commits/mo</span>
          <span class="kpi-sub positive">↑ +14% vs last month</span>
        </div>

        <div class="analytics-kpi-card">
          <span class="kpi-label">Digital Twin Assets</span>
          <span class="kpi-value">${totalAssetsCount} active units</span>
          <span class="kpi-sub neutral">Across 8 Districts</span>
        </div>

        <div class="analytics-kpi-card">
          <span class="kpi-label">Active Incidents / Warnings</span>
          <span class="kpi-value ${activeIncidents > 0 ? "warning" : "healthy"}">${activeIncidents} issues</span>
          <span class="kpi-sub">1 Fire Station Dispatch</span>
        </div>

        <div class="analytics-kpi-card">
          <span class="kpi-label">Cloud Infrastructure Spend</span>
          <span class="kpi-value">${metrics.cloudMonthlySpend}</span>
          <span class="kpi-sub neutral">99.99% EKS Uptime</span>
        </div>
      </div>

      <!-- District Distribution Progress Bars -->
      <div class="analytics-section">
        <h4 class="section-heading">Asset Density by Enterprise District</h4>
        <div class="district-bars-list">
          ${Object.entries(districtsBreakdown)
            .map(([district, count]) => {
              const pct = Math.round((count / totalAssetsCount) * 100);
              return `
                <div class="district-bar-item">
                  <div class="district-bar-label">
                    <span style="text-transform: capitalize;">${district} District</span>
                    <span>${count} assets (${pct}%)</span>
                  </div>
                  <div class="progress-track">
                    <div class="progress-fill" style="width: ${pct}%;"></div>
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
      </div>

      <!-- Health & Risk Summary -->
      <div class="analytics-section">
        <h4 class="section-heading">Security & Quality Posture</h4>
        <div class="meta-grid">
          <div class="meta-card">
            <span class="meta-label">Overall Health</span>
            <span class="meta-value">${metrics.overallHealth}% Operational</span>
          </div>
          <div class="meta-card">
            <span class="meta-label">Security Risk Index</span>
            <span class="meta-value">${metrics.securityRiskIndex}</span>
          </div>
          <div class="meta-card">
            <span class="meta-label">Documented Knowledge</span>
            <span class="meta-value">${metrics.documentedArticles} Articles</span>
          </div>
          <div class="meta-card">
            <span class="meta-label">Active Microservices</span>
            <span class="meta-value">${metrics.activeMicroservices} Services</span>
          </div>
        </div>
      </div>
    `;
  }
}
