/**
 * EnterpriseVerse AI - Three.js WebGL 3D City Visualization Engine
 * Renders dedicated enterprise districts, 3D architectural metaphors,
 * animated traffic highways, heatmaps, vertical sky beacons, and camera flight mode.
 */

import { DISTRICTS_MAP, ENTERPRISE_METAPHOR_MAP } from "../data/enterprise.js";

export class City3DEngine {
  constructor(containerElement, cityData) {
    this.container = containerElement;
    this.data = cityData;

    // State
    this.timelineState = "today"; // "yesterday" | "today" | "last_week" | "last_month"
    this.activeHeatmap = "none"; // "none" | "techDebt" | "activity" | "risk" | "cloud"
    this.selectedBuildingId = null;
    this.hoveredBuildingId = null;
    this.currentDistrictFilter = "all";
    this.searchQuery = "";
    this.showLabels = true;
    this.isFlightMode = false;

    // Highlighted dependency IDs
    this.highlightedDependencyIds = new Set();

    // Callbacks
    this.onBuildingSelect = null;
    this.onBuildingHover = null;

    // Three.js Objects
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2(-100, -100);

    // Collections
    this.buildingMeshes = new Map(); // id -> THREE.Group
    this.roadCurves = [];
    this.trafficParticles = [];
    this.smokeParticles = [];
    this.beaconLights = [];

    // Camera Controls State
    this.isDragging = false;
    this.dragButton = 0; // 0 = left, 2 = right
    this.previousMousePosition = { x: 0, y: 0 };
    this.cameraTarget = new THREE.Vector3(0, 0, 0);
    this.cameraTargetCurrent = new THREE.Vector3(0, 0, 0);
    this.cameraDistance = 35;
    this.cameraPhi = Math.PI / 3; // Vertical angle
    this.cameraTheta = Math.PI / 4; // Horizontal angle

    // Overlay for 3D Floating Name Tags
    this.labelsContainer = null;

    // Pixel Sky Stars & Flight Drone
    this.skyStars = [];
    this.dronePlane = null;
    this.dronePropeller = null;
    this.droneTime = 0;

    this.init();
    this.animate();
  }

  init() {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    // 1. Scene setup
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x030514);
    this.scene.fog = new THREE.FogExp2(0x030514, 0.009);

    // 2. Camera setup
    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    this.updateCameraPosition();

    // 3. Renderer setup
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Clear previous canvas
    this.container.innerHTML = "";
    this.container.style.position = "relative";
    this.container.appendChild(this.renderer.domElement);

    // Create 3D HTML Labels Overlay
    this.labelsContainer = document.createElement("div");
    this.labelsContainer.id = "city-3d-labels-overlay";
    this.labelsContainer.style.cssText = "position:absolute; inset:0; pointer-events:none; overflow:hidden; z-index:10;";
    this.container.appendChild(this.labelsContainer);

    // 4. Lighting
    this.setupLighting();

    // 5. Environment & Districts Ground
    this.createDistrictGrounds();

    // 6. Pixel Sky Stars
    this.createPixelSkyStars();

    // 7. 3D Flight Drone Plane
    this.createDronePlane();

    // 8. Build 3D Buildings
    this.createBuildings();

    // 9. Build 3D Road Highways & Traffic
    this.createRoadsAndTraffic();

    // 10. Event Listeners
    this.bindEvents();
  }

  setupLighting() {
    // Ambient light - Deep midnight blue
    const ambientLight = new THREE.AmbientLight(0x1e293b, 2.5);
    this.scene.add(ambientLight);

    // Main Directional Light - Cyan Accent
    const dirLight = new THREE.DirectionalLight(0x38bdf8, 2.2);
    dirLight.position.set(25, 45, 25);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 150;
    const d = 40;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    this.scene.add(dirLight);

    // Secondary Lime / Yellow Light
    const fillLight = new THREE.DirectionalLight(0xccff00, 1.2);
    fillLight.position.set(-25, 25, -25);
    this.scene.add(fillLight);

    // Center Blue Point Light
    const pointLight = new THREE.PointLight(0x2563eb, 3, 60);
    pointLight.position.set(0, 18, 0);
    this.scene.add(pointLight);
  }

  createPixelSkyStars() {
    const starGroup = new THREE.Group();
    const starColors = [0xffffff, 0x38bdf8, 0x60a5fa, 0xccff00, 0xa855f7];

    for (let i = 0; i < 160; i++) {
      const size = 0.18 + Math.random() * 0.22;
      const geom = new THREE.BoxGeometry(size, size, size);
      const color = starColors[Math.floor(Math.random() * starColors.length)];
      const mat = new THREE.MeshBasicMaterial({
        color: color,
        transparent: true,
        opacity: 0.6 + Math.random() * 0.4
      });
      const star = new THREE.Mesh(geom, mat);

      const x = (Math.random() - 0.5) * 120;
      const y = 14 + Math.random() * 38;
      const z = (Math.random() - 0.5) * 120;
      star.position.set(x, y, z);

      star.userData = {
        baseY: y,
        speed: 0.001 + Math.random() * 0.002,
        phase: Math.random() * Math.PI * 2
      };

      starGroup.add(star);
      this.skyStars.push(star);
    }
    this.scene.add(starGroup);
  }

  createDronePlane() {
    const drone = new THREE.Group();

    // Fuselage Body
    const bodyGeom = new THREE.BoxGeometry(1.0, 0.45, 2.4);
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2, metalness: 0.8 });
    const body = new THREE.Mesh(bodyGeom, bodyMat);
    drone.add(body);

    // Wide Wings
    const wingGeom = new THREE.BoxGeometry(4.8, 0.12, 1.0);
    const wingMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3 });
    const wings = new THREE.Mesh(wingGeom, wingMat);
    wings.position.set(0, 0.05, 0.2);
    drone.add(wings);

    // Red Tail Fin
    const tailGeom = new THREE.BoxGeometry(0.12, 1.1, 0.8);
    const tailMat = new THREE.MeshStandardMaterial({ color: 0xef4444 });
    const tail = new THREE.Mesh(tailGeom, tailMat);
    tail.position.set(0, 0.65, -0.9);
    drone.add(tail);

    // Red Wingtips
    [-2.4, 2.4].forEach(x => {
      const tipGeom = new THREE.BoxGeometry(0.2, 0.4, 0.8);
      const tipMat = new THREE.MeshStandardMaterial({ color: 0xef4444 });
      const tip = new THREE.Mesh(tipGeom, tipMat);
      tip.position.set(x, 0.2, 0.2);
      drone.add(tip);
    });

    // Cyan Cockpit
    const glassGeom = new THREE.BoxGeometry(0.7, 0.35, 0.8);
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.1, metalness: 0.9, transparent: true, opacity: 0.85 });
    const glass = new THREE.Mesh(glassGeom, glassMat);
    glass.position.set(0, 0.3, 0.5);
    drone.add(glass);

    // Propeller Rotor
    const propGeom = new THREE.BoxGeometry(1.4, 0.08, 0.12);
    const propMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const prop = new THREE.Mesh(propGeom, propMat);
    prop.position.set(0, 0, 1.25);
    drone.add(prop);
    this.dronePropeller = prop;

    // Glowing Under-Wing Engine Lights
    [-1.2, 1.2].forEach(x => {
      const lightGeom = new THREE.BoxGeometry(0.25, 0.25, 0.25);
      const lightMat = new THREE.MeshBasicMaterial({ color: 0xccff00 });
      const lightMesh = new THREE.Mesh(lightGeom, lightMat);
      lightMesh.position.set(x, -0.15, 0.2);
      drone.add(lightMesh);
    });

    drone.position.set(0, 16, 0);
    this.scene.add(drone);
    this.dronePlane = drone;
  }

  createWindowCanvasTexture(health) {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");

    // Dark midnight building wall background
    ctx.fillStyle = "#090d1a";
    ctx.fillRect(0, 0, 128, 256);

    // Draw pixel window grid
    const cols = 8;
    const rows = 16;
    const padX = 3;
    const padY = 3;
    const cellW = (128 - (cols + 1) * padX) / cols;
    const cellH = (256 - (rows + 1) * padY) / rows;

    const litColors = ["#38bdf8", "#2563eb", "#60a5fa", "#38bdf8", "#ffffff", "#ccff00"];
    if (health === "critical") litColors.push("#ef4444", "#ef4444");
    if (health === "warning") litColors.push("#eab308", "#eab308");

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const isLit = Math.random() > 0.35;
        if (isLit) {
          ctx.fillStyle = litColors[Math.floor(Math.random() * litColors.length)];
        } else {
          ctx.fillStyle = "#1e293b";
        }
        const x = padX + c * (cellW + padX);
        const y = padY + r * (cellH + padY);
        ctx.fillRect(x, y, cellW, cellH);
      }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    return texture;
  }

  createDistrictGrounds() {
    // Base Infinite Floor Grid with Lime & Dark Charcoal
    const gridHelper = new THREE.GridHelper(100, 50, 0xccff00, 0x27272a);
    gridHelper.position.y = -0.01;
    this.scene.add(gridHelper);

    // Render District Base Zone Platforms
    Object.entries(DISTRICTS_MAP).forEach(([key, district]) => {
      const zoneGroup = new THREE.Group();
      zoneGroup.position.set(district.gridCenter.x * 1.8, 0, district.gridCenter.z * 1.8);

      // District Translucent Platform Tile
      const geometry = new THREE.BoxGeometry(16, 0.2, 16);
      const material = new THREE.MeshStandardMaterial({
        color: new THREE.Color(district.color),
        roughness: 0.3,
        metalness: 0.8,
        transparent: true,
        opacity: 0.18
      });
      const platform = new THREE.Mesh(geometry, material);
      platform.position.y = -0.1;
      platform.receiveShadow = true;
      zoneGroup.add(platform);

      // Glowing District Border Frame
      const edges = new THREE.EdgesGeometry(geometry);
      const lineMat = new THREE.LineBasicMaterial({ color: new THREE.Color(district.color), linewidth: 2 });
      const borderLines = new THREE.LineSegments(edges, lineMat);
      borderLines.position.y = -0.1;
      zoneGroup.add(borderLines);

      this.scene.add(zoneGroup);
    });
  }

  createBuildings() {
    this.data.buildings.forEach((b) => {
      const group = new THREE.Group();

      const districtObj = DISTRICTS_MAP[b.district] || DISTRICTS_MAP.engineering;
      const meta = ENTERPRISE_METAPHOR_MAP[b.metaphor] || ENTERPRISE_METAPHOR_MAP.building;

      // Position based on district center + local offset
      const posX = (b.pos.x || districtObj.gridCenter.x) * 1.8;
      const posZ = (b.pos.z || districtObj.gridCenter.z) * 1.8;
      group.position.set(posX, 0, posZ);

      // Height influenced by metaphor + timeline state
      const height = this.calculateBuildingHeight(b);

      // Create Metaphor Specific 3D Geometry
      const buildingMesh = this.buildMetaphorMesh(b, meta, height);
      group.add(buildingMesh);

      // Store Metadata on Mesh for Raycasting
      group.userData = { id: b.id, buildingData: b, baseHeight: height, metaphor: b.metaphor };

      this.scene.add(group);
      this.buildingMeshes.set(b.id, group);
    });
  }

  calculateBuildingHeight(b) {
    const meta = ENTERPRISE_METAPHOR_MAP[b.metaphor] || ENTERPRISE_METAPHOR_MAP.building;
    let multiplier = 1.0;

    if (this.timelineState === "yesterday") multiplier = 0.8;
    else if (this.timelineState === "last_month") multiplier = 0.65;
    else if (this.timelineState === "last_week") multiplier = 0.88;

    return meta.baseHeight * multiplier;
  }

  buildMetaphorMesh(b, meta, height) {
    const container = new THREE.Group();
    let baseColor = new THREE.Color(meta.color);

    if (b.health === "critical") baseColor = new THREE.Color(0xef4444);
    else if (b.health === "warning") baseColor = new THREE.Color(0xf59e0b);

    // Main Tower Body Material with Illuminated Pixel Windows
    const winTexture = this.createWindowCanvasTexture(b.health);
    const mainMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: winTexture,
      roughness: 0.2,
      metalness: 0.8
    });

    // Main Tower Body
    const width = 2.2;
    const depth = 2.2;
    const geom = new THREE.BoxGeometry(width, height, depth);
    geom.translate(0, height / 2, 0);

    const mainMesh = new THREE.Mesh(geom, mainMat);
    mainMesh.castShadow = true;
    mainMesh.receiveShadow = true;
    container.add(mainMesh);

    // Glowing Yellow/Lime Roof Border Outline
    const roofGeom = new THREE.BoxGeometry(width * 1.02, 0.15, depth * 1.02);
    const roofEdges = new THREE.EdgesGeometry(roofGeom);
    const roofLineMat = new THREE.LineBasicMaterial({ color: 0xccff00, linewidth: 2 });
    const roofOutline = new THREE.LineSegments(roofEdges, roofLineMat);
    roofOutline.position.set(0, height, 0);
    container.add(roofOutline);

    // Wireframe Window Grid Overlay
    const windowGeom = new THREE.BoxGeometry(width * 1.03, height * 0.98, depth * 1.03);
    windowGeom.translate(0, height / 2, 0);
    const windowMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.15
    });
    const windowMesh = new THREE.Mesh(windowGeom, windowMat);
    container.add(windowMesh);

    // Vertical Sky Laser Beam / Beacon
    const laserHeight = 16.0;
    const laserGeom = new THREE.CylinderGeometry(0.04, 0.08, laserHeight, 8);
    laserGeom.translate(0, laserHeight / 2 + height, 0);
    const laserMat = new THREE.MeshBasicMaterial({
      color: baseColor,
      transparent: true,
      opacity: b.health === "critical" ? 0.85 : 0.35,
      blending: THREE.AdditiveBlending
    });
    const laserMesh = new THREE.Mesh(laserGeom, laserMat);
    container.add(laserMesh);

    // Roof Top Metaphor Details
    if (b.metaphor === "building" || b.metaphor === "business_tower") {
      // Antenna
      const antGeom = new THREE.CylinderGeometry(0.05, 0.05, 1.8);
      const antMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const ant = new THREE.Mesh(antGeom, antMat);
      ant.position.set(0, height + 0.9, 0);
      container.add(ant);
    } else if (b.metaphor === "power_plant") {
      // Twin Cooling Towers
      for (let i = -0.5; i <= 0.5; i += 1.0) {
        const towerGeom = new THREE.CylinderGeometry(0.5, 0.8, 1.5, 16);
        const towerMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.4 });
        const tower = new THREE.Mesh(towerGeom, towerMat);
        tower.position.set(i, height + 0.75, 0);
        container.add(tower);
      }
    } else if (b.metaphor === "fire_station" || b.health === "critical") {
      // Flashing Incident Beacon
      const beaconGeom = new THREE.SphereGeometry(0.4, 16, 16);
      const beaconMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const beacon = new THREE.Mesh(beaconGeom, beaconMat);
      beacon.position.set(0, height + 0.5, 0);
      container.add(beacon);
      this.beaconLights.push(beacon);
    } else if (b.metaphor === "robot") {
      // AI Floating Halo Ring
      const ringGeom = new THREE.TorusGeometry(1.2, 0.08, 16, 32);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xec4899 });
      const ring = new THREE.Mesh(ringGeom, ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, height + 0.6, 0);
      container.add(ring);
    }

    // Health Halo Base Ring
    const haloGeom = new THREE.RingGeometry(1.6, 1.8, 32);
    haloGeom.rotateX(-Math.PI / 2);
    const haloColor = b.health === "healthy" ? 0x10b981 : (b.health === "warning" ? 0xf59e0b : 0xef4444);
    const haloMat = new THREE.MeshBasicMaterial({ color: haloColor, side: THREE.DoubleSide });
    const haloMesh = new THREE.Mesh(haloGeom, haloMat);
    haloMesh.position.y = 0.02;
    container.add(haloMesh);

    // Tag Container UserData for Fast Access
    container.userData = { mainMesh, windowMesh, laserMesh, haloMesh };

    return container;
  }

  createRoadsAndTraffic() {
    this.data.roadConnections.forEach((conn) => {
      const fromGroup = this.buildingMeshes.get(conn.from);
      const toGroup = this.buildingMeshes.get(conn.to);

      if (!fromGroup || !toGroup) return;

      const p1 = fromGroup.position.clone();
      const p2 = toGroup.position.clone();

      // Lift path into a soft curved 3D arch
      const midPoint = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
      midPoint.y += 3.5;

      const curve = new THREE.QuadraticBezierCurve3(p1, midPoint, p2);
      const points = curve.getPoints(30);

      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      const material = new THREE.LineBasicMaterial({
        color: conn.status === "warning" ? 0xf59e0b : 0x06b6d4,
        transparent: true,
        opacity: 0.4,
        linewidth: 2
      });

      const line = new THREE.Line(geometry, material);
      line.userData = { fromId: conn.from, toId: conn.to, curve };
      this.scene.add(line);
      this.roadCurves.push(line);

      // Traffic Light Sphere Particle
      const particleGeom = new THREE.SphereGeometry(0.25, 8, 8);
      const particleMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4 });
      const particle = new THREE.Mesh(particleGeom, particleMat);
      this.scene.add(particle);

      this.trafficParticles.push({
        mesh: particle,
        curve: curve,
        progress: Math.random(),
        speed: 0.006 + Math.random() * 0.004
      });
    });
  }

  bindEvents() {
    const handleResize = () => {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      if (w > 0 && h > 0 && this.camera && this.renderer) {
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(w, h);
      }
    };

    window.addEventListener("resize", handleResize);

    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => handleResize());
      ro.observe(this.container);
    }

    // Touch Support Variables
    let initialPinchDistance = null;

    this.container.addEventListener("touchstart", (e) => {
      if (e.touches.length === 1) {
        this.isDragging = true;
        this.dragButton = 0;
        this.previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      } else if (e.touches.length === 2) {
        this.isDragging = false;
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        initialPinchDistance = Math.hypot(dx, dy);
      }
    }, { passive: true });

    this.container.addEventListener("touchmove", (e) => {
      if (e.touches.length === 1 && this.isDragging) {
        const clientX = e.touches[0].clientX;
        const clientY = e.touches[0].clientY;
        const deltaX = clientX - this.previousMousePosition.x;
        const deltaY = clientY - this.previousMousePosition.y;

        this.cameraTheta -= deltaX * 0.008;
        this.cameraPhi = Math.max(0.1, Math.min(Math.PI / 2.1, this.cameraPhi - deltaY * 0.008));
        this.updateCameraPosition();

        this.previousMousePosition = { x: clientX, y: clientY };
      } else if (e.touches.length === 2 && initialPinchDistance) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const distance = Math.hypot(dx, dy);
        const delta = initialPinchDistance - distance;

        this.cameraDistance = Math.max(10, Math.min(90, this.cameraDistance + delta * 0.1));
        this.updateCameraPosition();

        initialPinchDistance = distance;
      }
    }, { passive: true });

    this.container.addEventListener("touchend", () => {
      this.isDragging = false;
      initialPinchDistance = null;
    });

    // Mouse drag rotation & pan
    this.container.addEventListener("mousedown", (e) => {
      this.isDragging = true;
      this.dragButton = e.button;
      this.previousMousePosition = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener("mousemove", (e) => {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (!this.isDragging) {
        this.handleRaycastHover(e);
        return;
      }

      const deltaX = e.clientX - this.previousMousePosition.x;
      const deltaY = e.clientY - this.previousMousePosition.y;

      if (this.dragButton === 0) {
        // Orbit rotate
        this.cameraTheta -= deltaX * 0.008;
        this.cameraPhi = Math.max(0.1, Math.min(Math.PI / 2.1, this.cameraPhi - deltaY * 0.008));
        this.updateCameraPosition();
      } else if (this.dragButton === 2) {
        // Right click pan
        const panSpeed = 0.03 * (this.cameraDistance / 35);
        this.cameraTarget.x -= (deltaX * Math.cos(this.cameraTheta) - deltaY * Math.sin(this.cameraTheta)) * panSpeed;
        this.cameraTarget.z -= (deltaX * Math.sin(this.cameraTheta) + deltaY * Math.cos(this.cameraTheta)) * panSpeed;
        this.updateCameraPosition();
      }

      this.previousMousePosition = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener("mouseup", () => {
      this.isDragging = false;
    });

    this.container.addEventListener("contextmenu", (e) => e.preventDefault());

    // Wheel zoom
    this.container.addEventListener("wheel", (e) => {
      e.preventDefault();
      this.cameraDistance = Math.max(10, Math.min(90, this.cameraDistance + e.deltaY * 0.03));
      this.updateCameraPosition();
    }, { passive: false });

    // Click selection
    this.container.addEventListener("click", (e) => {
      if (Math.abs(e.clientX - this.previousMousePosition.x) > 5) return;

      const hit = this.getRaycastHit();
      if (hit) {
        this.selectBuilding(hit.id);
      } else {
        this.selectBuilding(null);
      }
    });
  }

  updateCameraPosition() {
    this.camera.position.x = this.cameraTargetCurrent.x + this.cameraDistance * Math.sin(this.cameraPhi) * Math.sin(this.cameraTheta);
    this.camera.position.y = this.cameraTargetCurrent.y + this.cameraDistance * Math.cos(this.cameraPhi);
    this.camera.position.z = this.cameraTargetCurrent.z + this.cameraDistance * Math.sin(this.cameraPhi) * Math.cos(this.cameraTheta);
    this.camera.lookAt(this.cameraTargetCurrent);
  }

  getRaycastHit() {
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const intersects = this.raycaster.intersectObjects(this.scene.children, true);

    for (const intersect of intersects) {
      let obj = intersect.object;
      while (obj && obj.parent && !obj.userData?.id) {
        obj = obj.parent;
      }
      if (obj && obj.userData && obj.userData.id) {
        return obj.userData;
      }
    }
    return null;
  }

  handleRaycastHover(e) {
    const hit = this.getRaycastHit();

    if (hit) {
      if (this.hoveredBuildingId !== hit.id) {
        this.hoveredBuildingId = hit.id;
        if (this.onBuildingHover) {
          this.onBuildingHover(hit.buildingData, e.clientX, e.clientY);
        }
      }
    } else {
      if (this.hoveredBuildingId !== null) {
        this.hoveredBuildingId = null;
        if (this.onBuildingHover) {
          this.onBuildingHover(null, e.clientX, e.clientY);
        }
      }
    }
  }

  selectBuilding(buildingId) {
    this.selectedBuildingId = buildingId;
    this.highlightedDependencyIds.clear();

    if (buildingId) {
      const b = this.data.buildings.find((item) => item.id === buildingId);
      if (b) {
        this.highlightedDependencyIds.add(b.id);
        b.dependencies.forEach((depId) => this.highlightedDependencyIds.add(depId));

        // Focus Camera smoothly onto selected building
        const meshGroup = this.buildingMeshes.get(b.id);
        if (meshGroup) {
          this.cameraTarget.copy(meshGroup.position);
        }
      }
    }

    this.updateBuildingMaterials();

    if (this.onBuildingSelect) {
      this.onBuildingSelect(this.selectedBuildingId ? this.data.buildings.find((b) => b.id === this.selectedBuildingId) : null);
    }
  }

  setTimelineState(state) {
    this.timelineState = state;
    // Animate building height adjustments
    this.buildingMeshes.forEach((group, id) => {
      const bData = group.userData.buildingData;
      const targetHeight = this.calculateBuildingHeight(bData);
      group.scale.y = targetHeight / (group.userData.baseHeight || 1);
    });
  }

  setHeatmapFilter(type) {
    this.activeHeatmap = type;
    this.updateBuildingMaterials();
  }

  setDistrictFilter(districtKey) {
    this.currentDistrictFilter = districtKey;
    if (districtKey !== "all" && DISTRICTS_MAP[districtKey]) {
      const district = DISTRICTS_MAP[districtKey];
      this.cameraTarget.set(district.gridCenter.x * 1.8, 0, district.gridCenter.z * 1.8);
      this.cameraDistance = 25;
    } else {
      this.cameraTarget.set(0, 0, 0);
      this.cameraDistance = 35;
    }
    this.updateBuildingMaterials();
  }

  loadCityData(newData) {
    if (newData) {
      this.data = newData;
    }

    // Clear existing building meshes
    this.buildingMeshes.forEach((group) => {
      this.scene.remove(group);
      group.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
          else child.material.dispose();
        }
      });
    });
    this.buildingMeshes.clear();
    this.beaconLights = [];

    // Re-create buildings with new dataset
    this.createBuildings();
    this.updateBuildingMaterials();
    this.update3DLabels();
  }

  updateBuildingMaterials() {
    this.buildingMeshes.forEach((group, id) => {
      const bData = group.userData.buildingData;
      const isSelected = this.selectedBuildingId === id;
      const isDepHighlighted = this.highlightedDependencyIds.has(id);
      const matchesDistrict = this.currentDistrictFilter === "all" || bData.district === this.currentDistrictFilter;
      const matchesSearch = !this.searchQuery ||
        bData.name.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        bData.owner.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        bData.language.toLowerCase().includes(this.searchQuery.toLowerCase());

      const isVisible = matchesDistrict && matchesSearch;
      group.visible = isVisible;

      const container = group.children[0];
      if (!container) return;

      const mainMesh = container.userData?.mainMesh || container.children[0];
      const windowMesh = container.userData?.windowMesh || container.children[1];
      const laserMesh = container.userData?.laserMesh || container.children[2];
      const haloMesh = container.userData?.haloMesh || container.children[container.children.length - 1];

      let colorHex = ENTERPRISE_METAPHOR_MAP[bData.metaphor]?.color || "#3b82f6";
      let isHeatmapActive = false;

      if (this.activeHeatmap && this.activeHeatmap !== "none") {
        isHeatmapActive = true;
        if (this.activeHeatmap === "techDebt") {
          colorHex = this.getHeatmapColor(bData.techDebtScore || 0, 0, 100);
        } else if (this.activeHeatmap === "risk") {
          colorHex = this.getHeatmapColor(bData.riskScore || 0, 0, 100);
        } else if (this.activeHeatmap === "cloud") {
          colorHex = this.getHeatmapColor(bData.cloudUtil || 0, 0, 100);
        } else if (this.activeHeatmap === "activity") {
          colorHex = this.getHeatmapColor(bData.activityLevel || 0, 0, 100);
        }
      } else if (isSelected || isDepHighlighted) {
        colorHex = "#38bdf8";
      } else if (bData.health === "critical") {
        colorHex = "#ef4444";
      } else if (bData.health === "warning") {
        colorHex = "#f59e0b";
      }

      if (mainMesh && mainMesh.material) {
        mainMesh.material.color.set(colorHex);

        if (isHeatmapActive) {
          mainMesh.material.emissive.set(colorHex);
          mainMesh.material.emissiveIntensity = 0.55;
          mainMesh.material.metalness = 0.1;
          mainMesh.material.roughness = 0.3;
        } else if (isSelected) {
          mainMesh.material.emissive.set("#38bdf8");
          mainMesh.material.emissiveIntensity = 0.45;
          mainMesh.material.metalness = 0.6;
          mainMesh.material.roughness = 0.2;
        } else {
          mainMesh.material.emissive.set("#000000");
          mainMesh.material.emissiveIntensity = 0;
          mainMesh.material.metalness = 0.8;
          mainMesh.material.roughness = 0.2;
        }
      }

      if (laserMesh && laserMesh.material) {
        laserMesh.material.color.set(colorHex);
        laserMesh.material.opacity = isHeatmapActive ? 0.75 : (bData.health === "critical" ? 0.85 : (isSelected ? 0.9 : 0.35));
      }

      if (haloMesh && haloMesh.material) {
        haloMesh.material.color.set(colorHex);
      }

      if (windowMesh && windowMesh.material) {
        windowMesh.material.color.set(isHeatmapActive ? "#ffffff" : "#38bdf8");
        windowMesh.material.opacity = isHeatmapActive ? 0.4 : 0.25;
      }
    });

    // Update road highlights
    this.roadCurves.forEach((line) => {
      const { fromId, toId } = line.userData;
      const isHighlighted = this.highlightedDependencyIds.has(fromId) && this.highlightedDependencyIds.has(toId);
      line.material.opacity = isHighlighted ? 0.95 : 0.3;
      line.material.color.set(isHighlighted ? 0x38bdf8 : 0x06b6d4);
    });
  }

  getHeatmapColor(val, min, max) {
    const ratio = Math.max(0, Math.min(1, (val - min) / (max - min)));
    const green = new THREE.Color(0x10b981);
    const yellow = new THREE.Color(0xf59e0b);
    const red = new THREE.Color(0xef4444);

    const resultColor = new THREE.Color();
    if (ratio < 0.5) {
      resultColor.copy(green).lerp(yellow, ratio * 2);
    } else {
      resultColor.copy(yellow).lerp(red, (ratio - 0.5) * 2);
    }
    return "#" + resultColor.getHexString();
  }

  update3DLabels() {
    if (!this.labelsContainer) return;

    if (!this.showLabels) {
      this.labelsContainer.innerHTML = "";
      return;
    }

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    let html = "";
    const tempVec = new THREE.Vector3();

    this.buildingMeshes.forEach((group, id) => {
      if (!group.visible) return;
      const bData = group.userData.buildingData;
      const h = group.userData.baseHeight * group.scale.y;

      tempVec.set(group.position.x, h + 1.2, group.position.z);
      tempVec.project(this.camera);

      // Render tags inside frustum bounds
      if (tempVec.z < 1 && tempVec.x >= -0.95 && tempVec.x <= 0.95 && tempVec.y >= -0.95 && tempVec.y <= 0.95) {
        const screenX = (tempVec.x * 0.5 + 0.5) * width;
        const screenY = (-tempVec.y * 0.5 + 0.5) * height;

        const isSelected = this.selectedBuildingId === id;
        const meta = ENTERPRISE_METAPHOR_MAP[bData.metaphor] || ENTERPRISE_METAPHOR_MAP.building;

        html += `
          <div class="city-3d-tag ${isSelected ? 'active' : ''}" style="left: ${screenX}px; top: ${screenY}px;">
            <span>${meta.icon || '🏢'}</span>
            <span class="tag-title">${bData.name}</span>
            <span class="tag-health tag-health-${bData.health}">●</span>
          </div>
        `;
      }
    });

    this.labelsContainer.innerHTML = html;
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    // Smooth Camera Target Interpolation
    this.cameraTargetCurrent.lerp(this.cameraTarget, 0.08);

    // 1. Animate 3D Flight Drone Plane & Propeller
    if (this.dronePlane) {
      this.droneTime += 0.006;
      const t = this.droneTime;
      const radius = 26;
      const dx = Math.sin(t) * radius;
      const dz = Math.cos(t * 0.7) * radius;
      const dy = 16 + Math.sin(t * 1.5) * 2;
      
      this.dronePlane.position.set(dx, dy, dz);

      // Facing Angle & Aerodynamic Roll
      const nextX = Math.sin(t + 0.01) * radius;
      const nextZ = Math.cos((t + 0.01) * 0.7) * radius;
      const angle = Math.atan2(nextX - dx, nextZ - dz);
      this.dronePlane.rotation.y = angle;
      this.dronePlane.rotation.z = Math.sin(t * 1.5) * 0.18;

      if (this.dronePropeller) {
        this.dronePropeller.rotation.z += 0.45;
      }

      // Flight Mode Camera Follows Drone
      if (this.isFlightMode) {
        this.cameraTarget.copy(this.dronePlane.position);
        this.cameraTheta += 0.002;
        this.cameraPhi = Math.PI / 3.2 + Math.sin(Date.now() * 0.0005) * 0.05;
        this.cameraDistance = 28 + Math.cos(Date.now() * 0.0003) * 4;
      }
    }

    // 2. Animate Pixel Sky Stars Twinkle
    this.skyStars.forEach((star) => {
      star.position.y = star.userData.baseY + Math.sin(Date.now() * star.userData.speed + star.userData.phase) * 0.6;
    });

    this.updateCameraPosition();

    // 3. Traffic particles animation
    this.trafficParticles.forEach((p) => {
      p.progress = (p.progress + p.speed) % 1;
      const pos = p.curve.getPoint(p.progress);
      p.mesh.position.copy(pos);
    });

    // 4. Incident Beacon flashing rotation
    this.beaconLights.forEach((beacon) => {
      beacon.rotation.y += 0.08;
    });

    // 5. Update 3D Name Tag Labels
    this.update3DLabels();

    this.renderer.render(this.scene, this.camera);
  }
}
