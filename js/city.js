/**
 * EnterpriseVerse AI - Isometric 3D Canvas Visual Engine
 * Renders high-performance interactive city architecture, animated traffic roads,
 * building metaphors, health halos, and dependency network illumination.
 */

import { ENTERPRISE_METAPHOR_MAP } from "../data/enterprise.js";

export class CityEngine {
  constructor(canvasElement, cityData) {
    this.canvas = canvasElement;
    this.ctx = canvasElement.getContext("2d");
    this.data = cityData;

    // Viewport transform state
    this.zoom = 1.0;
    this.offsetX = 0;
    this.offsetY = 0;
    this.rotation = 0; // 0, 90, 180, 270 degrees

    // Grid geometry
    this.tileWidth = 90;
    this.tileHeight = 45;

    // Interaction state
    this.hoveredBuildingId = null;
    this.selectedBuildingId = null;
    this.highlightedDependencyIds = new Set();
    this.categoryFilter = "all";
    this.searchQuery = "";

    // Traffic animation state
    this.animTime = 0;
    this.isDragging = false;
    this.dragStart = { x: 0, y: 0 };

    // Event Listeners
    this.onBuildingSelect = null;
    this.onBuildingHover = null;

    this.initCanvasSize();
    this.bindEvents();
    this.centerCamera();
    this.startLoop();
  }

  initCanvasSize() {
    this.canvas.width = window.innerWidth * window.devicePixelRatio;
    this.canvas.height = window.innerHeight * window.devicePixelRatio;
    this.ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
  }

  centerCamera() {
    this.offsetX = window.innerWidth / 2;
    this.offsetY = window.innerHeight / 2;
  }

  bindEvents() {
    window.addEventListener("resize", () => this.initCanvasSize());

    // Mouse drag pan
    this.canvas.addEventListener("mousedown", (e) => {
      if (e.button === 0) {
        this.isDragging = true;
        this.dragStart = { x: e.clientX - this.offsetX, y: e.clientY - this.offsetY };
      }
    });

    window.addEventListener("mousemove", (e) => {
      if (this.isDragging) {
        this.offsetX = e.clientX - this.dragStart.x;
        this.offsetY = e.clientY - this.dragStart.y;
      } else {
        this.handleMouseMove(e);
      }
    });

    window.addEventListener("mouseup", () => {
      this.isDragging = false;
    });

    // Mouse wheel zoom
    this.canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 1.08 : 0.92;
      const newZoom = Math.max(0.4, Math.min(2.5, this.zoom * zoomFactor));

      // Zoom towards cursor
      const mouseX = e.clientX;
      const mouseY = e.clientY;
      this.offsetX = mouseX - (mouseX - this.offsetX) * (newZoom / this.zoom);
      this.offsetY = mouseY - (mouseY - this.offsetY) * (newZoom / this.zoom);
      this.zoom = newZoom;
    }, { passive: false });

    // Click selection
    this.canvas.addEventListener("click", (e) => {
      const hitBuilding = this.hitTest(e.clientX, e.clientY);
      if (hitBuilding) {
        this.selectBuilding(hitBuilding.id);
      } else {
        this.selectBuilding(null);
      }
    });
  }

  selectBuilding(buildingId) {
    this.selectedBuildingId = buildingId;
    this.highlightedDependencyIds.clear();

    if (buildingId) {
      const b = this.data.buildings.find(item => item.id === buildingId);
      if (b) {
        this.highlightedDependencyIds.add(b.id);
        b.dependencies.forEach(depId => this.highlightedDependencyIds.add(depId));
        // Also add dependents
        this.data.buildings.forEach(other => {
          if (other.dependencies.includes(b.id)) {
            this.highlightedDependencyIds.add(other.id);
          }
        });
      }
    }

    if (this.onBuildingSelect) {
      this.onBuildingSelect(this.selectedBuildingId ? this.data.buildings.find(b => b.id === this.selectedBuildingId) : null);
    }
  }

  handleMouseMove(e) {
    const hitBuilding = this.hitTest(e.clientX, e.clientY);
    if (hitBuilding !== this.hoveredBuildingId) {
      this.hoveredBuildingId = hitBuilding ? hitBuilding.id : null;
      if (this.onBuildingHover) {
        this.onBuildingHover(hitBuilding, e.clientX, e.clientY);
      }
    }
  }

  // Convert Grid (x, y) to Screen (px, py)
  gridToScreen(gx, gy) {
    // Apply rotation
    let rx = gx;
    let ry = gy;
    if (this.rotation === 90) { rx = -gy; ry = gx; }
    else if (this.rotation === 180) { rx = -gx; ry = -gy; }
    else if (this.rotation === 270) { rx = gy; ry = -gx; }

    const isoX = (rx - ry) * (this.tileWidth / 2) * this.zoom + this.offsetX;
    const isoY = (rx + ry) * (this.tileHeight / 2) * this.zoom + this.offsetY;
    return { x: isoX, y: isoY };
  }

  // Convert Screen (px, py) to approximate Grid (gx, gy)
  screenToGrid(px, py) {
    const relX = (px - this.offsetX) / (this.zoom * (this.tileWidth / 2));
    const relY = (py - this.offsetY) / (this.zoom * (this.tileHeight / 2));

    let gx = Math.round((relY + relX) / 2);
    let gy = Math.round((relY - relX) / 2);

    return { x: gx, y: gy };
  }

  hitTest(screenX, screenY) {
    // Check buildings from back to front
    const sorted = [...this.data.buildings].sort((a, b) => (a.gridPos.x + a.gridPos.y) - (b.gridPos.x + b.gridPos.y));

    for (let i = sorted.length - 1; i >= 0; i--) {
      const b = sorted[i];
      if (!this.matchesFilters(b)) continue;

      const pos = this.gridToScreen(b.gridPos.x, b.gridPos.y);
      const meta = ENTERPRISE_METAPHOR_MAP[b.metaphor] || ENTERPRISE_METAPHOR_MAP.building;
      const bHeight = meta.height * 50 * this.zoom;

      // Hit box bounding check
      const halfW = (this.tileWidth / 2) * this.zoom;
      const halfH = (this.tileHeight / 2) * this.zoom;

      if (
        screenX >= pos.x - halfW &&
        screenX <= pos.x + halfW &&
        screenY >= pos.y - halfH - bHeight &&
        screenY <= pos.y + halfH
      ) {
        return b;
      }
    }
    return null;
  }

  matchesFilters(b) {
    if (this.categoryFilter !== "all" && b.metaphor !== this.categoryFilter) {
      return false;
    }
    if (this.searchQuery && !b.name.toLowerCase().includes(this.searchQuery.toLowerCase()) && !b.owner.toLowerCase().includes(this.searchQuery.toLowerCase()) && !b.language.toLowerCase().includes(this.searchQuery.toLowerCase())) {
      return false;
    }
    return true;
  }

  startLoop() {
    const loop = () => {
      this.animTime += 0.02;
      this.render();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  render() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.ctx.clearRect(0, 0, width, height);

    // 1. Draw Grid
    this.drawGrid();

    // 2. Draw Road & Dependency Connections with animated traffic particles
    this.drawRoadConnections();

    // 3. Draw Buildings
    this.drawBuildings();
  }

  drawGrid() {
    const ctx = this.ctx;
    ctx.strokeStyle = "rgba(30, 41, 59, 0.4)";
    ctx.lineWidth = 1;

    const gridSize = 7;
    for (let x = -gridSize; x <= gridSize; x++) {
      for (let y = -gridSize; y <= gridSize; y++) {
        const p1 = this.gridToScreen(x, y);
        const p2 = this.gridToScreen(x + 1, y);
        const p3 = this.gridToScreen(x, y + 1);

        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p3.x, p3.y);
        ctx.stroke();
      }
    }
  }

  drawRoadConnections() {
    const ctx = this.ctx;

    this.data.roadConnections.forEach((conn) => {
      const fromB = this.data.buildings.find((b) => b.id === conn.from);
      const toB = this.data.buildings.find((b) => b.id === conn.to);

      if (!fromB || !toB) return;

      const p1 = this.gridToScreen(fromB.gridPos.x, fromB.gridPos.y);
      const p2 = this.gridToScreen(toB.gridPos.x, toB.gridPos.y);

      const isHighlighted =
        this.highlightedDependencyIds.has(fromB.id) &&
        this.highlightedDependencyIds.has(toB.id);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);

      if (isHighlighted) {
        ctx.strokeStyle = "rgba(6, 182, 212, 0.85)";
        ctx.lineWidth = 3 * this.zoom;
        ctx.shadowColor = "#06b6d4";
        ctx.shadowBlur = 10;
      } else {
        ctx.strokeStyle = conn.status === "warning" ? "rgba(245, 158, 11, 0.3)" : "rgba(59, 130, 246, 0.2)";
        ctx.lineWidth = 1.5 * this.zoom;
      }
      ctx.stroke();
      ctx.restore();

      // Animated traffic particles along the connection road
      const speed = 0.3;
      const particleProgress = (this.animTime * speed + (fromB.gridPos.x * 0.3)) % 1;
      const particleX = p1.x + (p2.x - p1.x) * particleProgress;
      const particleY = p1.y + (p2.y - p1.y) * particleProgress;

      ctx.save();
      ctx.beginPath();
      ctx.arc(particleX, particleY, (isHighlighted ? 4 : 2.5) * this.zoom, 0, Math.PI * 2);
      ctx.fillStyle = conn.status === "warning" ? "#f59e0b" : "#06b6d4";
      ctx.shadowColor = conn.status === "warning" ? "#f59e0b" : "#06b6d4";
      ctx.shadowBlur = 8;
      ctx.fill();
      ctx.restore();
    });
  }

  drawBuildings() {
    const ctx = this.ctx;
    // Sort depth by grid sum
    const sorted = [...this.data.buildings].sort((a, b) => (a.gridPos.x + a.gridPos.y) - (b.gridPos.x + b.gridPos.y));

    sorted.forEach((b) => {
      const isFiltered = !this.matchesFilters(b);
      const isSelected = this.selectedBuildingId === b.id;
      const isHovered = this.hoveredBuildingId === b.id;
      const isDepHighlighted = this.highlightedDependencyIds.has(b.id);

      const pos = this.gridToScreen(b.gridPos.x, b.gridPos.y);
      const meta = ENTERPRISE_METAPHOR_MAP[b.metaphor] || ENTERPRISE_METAPHOR_MAP.building;

      const w = this.tileWidth * 0.75 * this.zoom;
      const h = this.tileHeight * 0.75 * this.zoom;
      const bHeight = meta.height * 50 * this.zoom;

      ctx.save();
      ctx.globalAlpha = isFiltered ? 0.2 : 1.0;

      // Ground Shadow
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y + h * 0.2, w * 0.5, h * 0.4, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
      ctx.fill();

      // Color Palette based on Metaphor & Selection
      let baseColor = meta.color;
      if (b.health === "critical") baseColor = "#ef4444";
      else if (b.health === "warning") baseColor = "#f59e0b";

      if (isSelected || isHovered) {
        ctx.shadowColor = "#3b82f6";
        ctx.shadowBlur = 20;
      }

      // 3D Isometric Block Coordinates
      const topY = pos.y - bHeight;

      // Left Face
      ctx.beginPath();
      ctx.moveTo(pos.x - w / 2, pos.y);
      ctx.lineTo(pos.x, pos.y + h / 2);
      ctx.lineTo(pos.x, topY + h / 2);
      ctx.lineTo(pos.x - w / 2, topY);
      ctx.closePath();
      ctx.fillStyle = this.adjustColor(baseColor, -35);
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
      ctx.stroke();

      // Right Face
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y + h / 2);
      ctx.lineTo(pos.x + w / 2, pos.y);
      ctx.lineTo(pos.x + w / 2, topY);
      ctx.lineTo(pos.x, topY + h / 2);
      ctx.closePath();
      ctx.fillStyle = this.adjustColor(baseColor, -15);
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
      ctx.stroke();

      // Top Roof Face
      ctx.beginPath();
      ctx.moveTo(pos.x, topY - h / 2);
      ctx.lineTo(pos.x + w / 2, topY);
      ctx.lineTo(pos.x, topY + h / 2);
      ctx.lineTo(pos.x - w / 2, topY);
      ctx.closePath();
      ctx.fillStyle = isSelected ? "#60a5fa" : baseColor;
      ctx.fill();
      ctx.strokeStyle = isSelected ? "#ffffff" : "rgba(255, 255, 255, 0.3)";
      ctx.lineWidth = isSelected ? 2 : 1;
      ctx.stroke();

      // Roof Architectural Accents (Antennas, Lights, Domes)
      if (b.metaphor === "building") {
        // High-rise antenna
        ctx.beginPath();
        ctx.moveTo(pos.x, topY);
        ctx.lineTo(pos.x, topY - 18 * this.zoom);
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(pos.x, topY - 18 * this.zoom, 3 * this.zoom, 0, Math.PI * 2);
        ctx.fillStyle = "#38bdf8";
        ctx.fill();
      } else if (b.metaphor === "power_plant" || b.metaphor === "factory") {
        // Chimney pulse smoke
        const pulseY = topY - 12 * this.zoom - (Math.sin(this.animTime * 3) * 6);
        ctx.beginPath();
        ctx.arc(pos.x + 6 * this.zoom, pulseY, 4 * this.zoom, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
        ctx.fill();
      } else if (b.metaphor === "fire_station" || b.health === "critical") {
        // Flashing Emergency Beacon Light
        const alpha = (Math.sin(this.animTime * 8) + 1) / 2;
        ctx.beginPath();
        ctx.arc(pos.x, topY, 8 * this.zoom, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(239, 68, 68, ${0.4 + alpha * 0.5})`;
        ctx.fill();
      }

      // Health Halo Ring at base
      const healthColor = b.health === "healthy" ? "#10b981" : (b.health === "warning" ? "#f59e0b" : "#ef4444");
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y + h * 0.2, w * 0.6, h * 0.45, 0, 0, Math.PI * 2);
      ctx.strokeStyle = healthColor;
      ctx.lineWidth = (isSelected ? 3 : 1.5) * this.zoom;
      ctx.stroke();

      // Building Metaphor Icon & Name Label
      ctx.fillStyle = "#ffffff";
      ctx.font = `bold ${Math.max(10, Math.floor(11 * this.zoom))}px ${this.canvas.style.fontFamily || "sans-serif"}`;
      ctx.textAlign = "center";
      ctx.fillText(`${meta.icon} ${b.name}`, pos.x, topY - 10 * this.zoom);

      ctx.restore();
    });
  }

  adjustColor(hex, percent) {
    let num = parseInt(hex.replace("#", ""), 16),
      amt = Math.round(2.55 * percent),
      R = (num >> 16) + amt,
      B = ((num >> 8) & 0x00ff) + amt,
      G = (num & 0x0000ff) + amt;

    return (
      "#" +
      (
        0x1000000 +
        (R < 255 ? (R < 1 ? 0 : R) : 255) * 0x10000 +
        (B < 255 ? (B < 1 ? 0 : B) : 255) * 0x100 +
        (G < 255 ? (G < 1 ? 0 : G) : 255)
      )
        .toString(16)
        .slice(1)
    );
  }
}
