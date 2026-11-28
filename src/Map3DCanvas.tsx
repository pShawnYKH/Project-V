import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Region, Landmark } from "./data";

export interface Map3DCameraHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  resetView: () => void;
  flyToPercent: (xPct: number, yPct: number, targetZoomLevel?: number) => void;
}

interface Map3DCanvasProps {
  currentMap: "velmohr" | "embers_vale";
  activeRegions: Region[];
  selectedRegion: Region | null;
  selectedLandmark: Landmark | null;
  hoveredRegionId: string | null;
  isEnteringMap: boolean;
  traceMode: boolean;
  tracedPoints: [number, number][];
  onAddTracePoint: (pt: [number, number]) => void;
  onSelectRegion: (region: Region) => void;
  onSelectLandmark: (landmark: Landmark, region: Region) => void;
  onHoverRegion: (regionId: string | null) => void;
  onHoverLandmark: (landmark: Landmark | null) => void;
  onMouseCoordsChange: (coords: { x: number; z: number }) => void;
  onMapLoadStateChange: (loaded: boolean) => void;
  playSound: (type: "hover" | "click" | "zoom" | "success" | "epic") => void;
  cameraHandleRef: React.MutableRefObject<Map3DCameraHandle | null>;
}

const WORLD_W = 120;
const WORLD_D = 90;
const MAX_ELEVATION = 4.6;
const GRID_W = 480;
const GRID_H = 360;
const NORM_W = 960;
const NORM_H = 720;

// Narrow 20-degree telephoto FOV creates the angled-orthographic 3D diorama look
const FOV_DEG = 20;
const HALF_FOV_RAD = THREE.MathUtils.degToRad(FOV_DEG / 2);
const MIN_DIST = 22;
const EDGE_MARGIN = 0.5;
const TILT_ZOOMED_OUT_DEG = 8;  // Try 0 for dead-flat overview, or up to 22.5 for subtle depth
const TILT_ZOOMED_IN_DEG = 32;  // Runeterra-style close-up diorama angle

function percentToWorldXZ(xPct: number, yPct: number): { x: number; z: number } {
  return {
    x: (xPct / 100 - 0.5) * WORLD_W,
    z: (yPct / 100 - 0.5) * WORLD_D,
  };
}

function worldXZToPercent(wx: number, wz: number): { x: number; y: number } {
  return {
    x: Math.max(0, Math.min(100, (wx / WORLD_W + 0.5) * 100)),
    y: Math.max(0, Math.min(100, (wz / WORLD_D + 0.5) * 100)),
  };
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function getPitchRad(dist: number, maxDist: number): number {
  const span = Math.max(1, maxDist - MIN_DIST);
  const zoomNorm = Math.max(0, Math.min(1, 1 - (dist - MIN_DIST) / span));
  const tiltDeg =
    TILT_ZOOMED_OUT_DEG +
    Math.pow(zoomNorm, 1.25) * (TILT_ZOOMED_IN_DEG - TILT_ZOOMED_OUT_DEG);

  // Clamp at 0.1 deg minimum so Three.js camera.lookAt never hits vertical gimbal lock
  const safePitchDeg = 90 - Math.max(0.1, tiltDeg);
  return THREE.MathUtils.degToRad(safePitchDeg);
}

// Exact perspective ground-plane footprint for a camera at any pitch angle (including 90 degrees)
function getGroundFootprint(dist: number, pitchRad: number, aspect: number) {
  const sinT = Math.sin(pitchRad);
  const cosT = Math.cos(pitchRad);
  const sinP = Math.sin(HALF_FOV_RAD);
  const topAngle = pitchRad - HALF_FOV_RAD;
  const botAngle = pitchRad + HALF_FOV_RAD;

  const eastReach = dist * aspect * ((sinT * sinP) / Math.sin(topAngle));
  const northReach = dist * (sinT * (Math.cos(topAngle) / Math.sin(topAngle)) - cosT);
  const southReach = dist * (cosT - sinT * (Math.cos(botAngle) / Math.sin(botAngle)));
  return { eastReach, northReach, southReach };
}

function computeMaxDist(aspect: number): number {
  const usableW = WORLD_W - EDGE_MARGIN * 2;
  const usableD = WORLD_D - EDGE_MARGIN * 2;
  const zoomedOutPitch = THREE.MathUtils.degToRad(90 - Math.max(0.1, TILT_ZOOMED_OUT_DEG));
  const unit = getGroundFootprint(1, zoomedOutPitch, aspect);

  const maxByW = usableW / (2 * unit.eastReach);
  const maxByD = usableD / (unit.northReach + unit.southReach);
  return Math.max(MIN_DIST + 1, Math.min(maxByW, maxByD));
}

// Clamps camera target and distance so zero pixels of void ever appear on any monitor
function clampCameraState(
  x: number,
  z: number,
  dist: number,
  aspect: number,
  maxDist: number
) {
  let clampedDist = Math.max(MIN_DIST, Math.min(maxDist, dist));
  const halfW = WORLD_W / 2 - EDGE_MARGIN;
  const halfD = WORLD_D / 2 - EDGE_MARGIN;

  let pitchRad = getPitchRad(clampedDist, maxDist);
  let { eastReach, northReach, southReach } = getGroundFootprint(
    clampedDist,
    pitchRad,
    aspect
  );

  if (eastReach > halfW) {
    clampedDist = Math.max(MIN_DIST, clampedDist * (halfW / eastReach));
    pitchRad = getPitchRad(clampedDist, maxDist);
    ({ eastReach, northReach, southReach } = getGroundFootprint(
      clampedDist,
      pitchRad,
      aspect
    ));
  }

  if (northReach + southReach > halfD * 2) {
    clampedDist = Math.max(
      MIN_DIST,
      clampedDist * ((halfD * 2) / (northReach + southReach))
    );
    pitchRad = getPitchRad(clampedDist, maxDist);
    ({ eastReach, northReach, southReach } = getGroundFootprint(
      clampedDist,
      pitchRad,
      aspect
    ));
  }

  const minX = -halfW + eastReach;
  const maxX = halfW - eastReach;
  const minZ = -halfD + northReach;
  const maxZ = halfD - southReach;

  const clampedX = minX > maxX ? 0 : Math.max(minX, Math.min(maxX, x));
  const clampedZ = minZ > maxZ ? (minZ + maxZ) / 2 : Math.max(minZ, Math.min(maxZ, z));

  return { x: clampedX, z: clampedZ, dist: clampedDist, pitchRad };
}

function extractHeightGrid(img: HTMLImageElement, isDedicatedHeightmap: boolean): Float32Array {
  const canvas = document.createElement("canvas");
  canvas.width = GRID_W;
  canvas.height = GRID_H;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = true;

  if (isDedicatedHeightmap) {
    ctx.filter = "blur(1.5px)";
    ctx.drawImage(img, 0, 0, GRID_W, GRID_H);
  } else {
    const lowCanvas = document.createElement("canvas");
    lowCanvas.width = 140;
    lowCanvas.height = 105;
    const lowCtx = lowCanvas.getContext("2d")!;
    lowCtx.imageSmoothingEnabled = true;
    lowCtx.filter = "blur(4px)";
    lowCtx.drawImage(img, 0, 0, 140, 105);

    ctx.filter = "blur(5px)";
    ctx.drawImage(lowCanvas, 0, 0, GRID_W, GRID_H);
  }

  const data = ctx.getImageData(0, 0, GRID_W, GRID_H).data;
  const grid = new Float32Array(GRID_W * GRID_H);

  for (let i = 0; i < GRID_W * GRID_H; i++) {
    const r = data[i * 4] / 255;
    const g = data[i * 4 + 1] / 255;
    const b = data[i * 4 + 2] / 255;

    if (isDedicatedHeightmap) {
      grid[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    } else {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const blueDominance = b - Math.max(r, g * 0.96);
      const landMask = 1 - smoothstep(0.01, 0.08, blueDominance);
      const peakCurve = Math.pow(Math.max(0, (lum - 0.24) / 0.76), 1.45);
      grid[i] = landMask * (0.14 + peakCurve * 0.86);
    }
  }
  return grid;
}

function sampleGridBilinear(grid: Float32Array, u: number, v: number): number {
  const gx = Math.max(0, Math.min(GRID_W - 1.001, u * (GRID_W - 1)));
  const gy = Math.max(0, Math.min(GRID_H - 1.001, v * (GRID_H - 1)));
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const tx = gx - x0;
  const ty = gy - y0;

  const h00 = grid[y0 * GRID_W + x0];
  const h10 = grid[y0 * GRID_W + x0 + 1];
  const h01 = grid[(y0 + 1) * GRID_W + x0];
  const h11 = grid[(y0 + 1) * GRID_W + x0 + 1];

  const h0 = h00 * (1 - tx) + h10 * tx;
  const h1 = h01 * (1 - tx) + h11 * tx;
  return h0 * (1 - ty) + h1 * ty;
}

// High-resolution hybrid normal map: smooth mountain slopes + fine painterly canvas/rock micro-grain for close-up crispness
function buildCrispNormalTexture(grid: Float32Array): THREE.DataTexture {
  const normalData = new Uint8Array(NORM_W * NORM_H * 4);
  const macroStrength = 1.65;
  const du = 1 / NORM_W;
  const dv = 1 / NORM_H;

  for (let y = 0; y < NORM_H; y++) {
    const v = y / (NORM_H - 1);
    for (let x = 0; x < NORM_W; x++) {
      const u = x / (NORM_W - 1);

      const hL = sampleGridBilinear(grid, Math.max(0, u - du), v);
      const hR = sampleGridBilinear(grid, Math.min(1, u + du), v);
      const hU = sampleGridBilinear(grid, u, Math.max(0, v - dv));
      const hD = sampleGridBilinear(grid, u, Math.min(1, v + dv));

      // Subtle painterly brushstroke/paper micro-relief visible when zoomed in close
      const landWeight = smoothstep(0.03, 0.14, (hL + hR + hU + hD) * 0.25);
      const grainX =
        (Math.sin(x * 0.85 + Math.cos(y * 0.42) * 1.7) * 0.045 +
          Math.sin(x * 2.1 - y * 1.3) * 0.025) *
        landWeight;
      const grainZ =
        (Math.cos(y * 0.85 + Math.sin(x * 0.42) * 1.7) * 0.045 +
          Math.cos(x * 1.3 + y * 2.1) * 0.025) *
        landWeight;

      const dX = (hR - hL) * macroStrength + grainX;
      const dZ = (hD - hU) * macroStrength + grainZ;

      const nx = -dX;
      const ny = 1.0;
      const nz = -dZ;
      const len = Math.hypot(nx, ny, nz) || 1;

      const idx = (y * NORM_W + x) * 4;
      normalData[idx] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      normalData[idx + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      normalData[idx + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      normalData[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(normalData, NORM_W, NORM_H, THREE.RGBAFormat);
  tex.flipY = true;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export const Map3DCanvas: React.FC<Map3DCanvasProps> = ({
  currentMap,
  activeRegions,
  selectedRegion,
  selectedLandmark,
  hoveredRegionId,
  isEnteringMap,
  traceMode,
  tracedPoints,
  onAddTracePoint,
  onSelectRegion,
  onSelectLandmark,
  onHoverRegion,
  onHoverLandmark,
  onMouseCoordsChange,
  onMapLoadStateChange,
  playSound,
  cameraHandleRef,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const pinElsRef = useRef(new Map<string, HTMLDivElement>());
  const labelElsRef = useRef(new Map<string, HTMLDivElement>());
  const heightGridRef = useRef<Float32Array | null>(null);

  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [terrainVersion, setTerrainVersion] = useState<number>(0);
  const zoomLevelRef = useRef<number>(1);

  const aspectRef = useRef<number>(16 / 9);
  const maxDistRef = useRef<number>(190);

  const traceModeRef = useRef(traceMode);
  const onAddTracePointRef = useRef(onAddTracePoint);
  const onMouseCoordsRef = useRef(onMouseCoordsChange);
  const activeRegionsRef = useRef(activeRegions);

  useEffect(() => {
    traceModeRef.current = traceMode;
  }, [traceMode]);

  useEffect(() => {
    onAddTracePointRef.current = onAddTracePoint;
  }, [onAddTracePoint]);

  useEffect(() => {
    onMouseCoordsRef.current = onMouseCoordsChange;
  }, [onMouseCoordsChange]);

  useEffect(() => {
    activeRegionsRef.current = activeRegions;
  }, [activeRegions]);

  const camStateRef = useRef({
    currTargetX: 0,
    currTargetZ: 0,
    currDist: 190,
    goalTargetX: 0,
    goalTargetZ: 0,
    goalDist: 190,
  });

  const sceneObjectsRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    terrainMesh: THREE.Mesh;
    borderGroup: THREE.Group;
    traceGroup: THREE.Group;
  } | null>(null);

  const sampleElevation = (xPct: number, yPct: number): number => {
    const grid = heightGridRef.current;
    if (!grid) return 0;
    return sampleGridBilinear(grid, xPct / 100, yPct / 100) * MAX_ELEVATION;
  };

  const createDrapedLine = (
    pointsPct: [number, number][],
    colorHex: string,
    opacity: number,
    yOffset = 0.14,
    closedLoop = true
  ): THREE.Line => {
    const vertices: number[] = [];
    const pts = closedLoop ? [...pointsPct, pointsPct[0]] : pointsPct;

    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[i + 1];
      const segDist = Math.hypot(x2 - x1, y2 - y1);
      const steps = Math.max(4, Math.ceil(segDist * 1.6));

      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        const px = x1 + (x2 - x1) * t;
        const py = y1 + (y2 - y1) * t;
        const { x, z } = percentToWorldXZ(px, py);
        const y = sampleElevation(px, py) + yOffset;
        vertices.push(x, y, z);
      }
    }

    const lastPt = pts[pts.length - 1];
    if (lastPt) {
      const { x, z } = percentToWorldXZ(lastPt[0], lastPt[1]);
      const y = sampleElevation(lastPt[0], lastPt[1]) + yOffset;
      vertices.push(x, y, z);
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    const mat = new THREE.LineBasicMaterial({
      color: new THREE.Color(colorHex),
      transparent: true,
      opacity,
      depthTest: true,
    });
    return new THREE.Line(geom, mat);
  };

  useEffect(() => {
    cameraHandleRef.current = {
      zoomIn: () => {
        const s = camStateRef.current;
        const next = clampCameraState(
          s.goalTargetX,
          s.goalTargetZ,
          s.goalDist * 0.78,
          aspectRef.current,
          maxDistRef.current
        );
        s.goalTargetX = next.x;
        s.goalTargetZ = next.z;
        s.goalDist = next.dist;
      },
      zoomOut: () => {
        const s = camStateRef.current;
        const next = clampCameraState(
          s.goalTargetX,
          s.goalTargetZ,
          s.goalDist * 1.28,
          aspectRef.current,
          maxDistRef.current
        );
        s.goalTargetX = next.x;
        s.goalTargetZ = next.z;
        s.goalDist = next.dist;
      },
      resetView: () => {
        const s = camStateRef.current;
        const next = clampCameraState(
          0,
          0,
          maxDistRef.current,
          aspectRef.current,
          maxDistRef.current
        );
        s.goalTargetX = next.x;
        s.goalTargetZ = next.z;
        s.goalDist = next.dist;
      },
      flyToPercent: (xPct: number, yPct: number, targetZoomLevel = 2.6) => {
        const { x, z } = percentToWorldXZ(xPct, yPct);
        const s = camStateRef.current;
        const desktopOffset = window.innerWidth >= 768 ? 6 : 0;
        const desiredDist = maxDistRef.current / targetZoomLevel;
        const next = clampCameraState(
          x + desktopOffset,
          z,
          desiredDist,
          aspectRef.current,
          maxDistRef.current
        );
        s.goalTargetX = next.x;
        s.goalTargetZ = next.z;
        s.goalDist = next.dist;
      },
    };
  }, [cameraHandleRef]);

  useEffect(() => {
    if (isEnteringMap) {
      camStateRef.current.goalDist = MIN_DIST;
    }
  }, [isEnteringMap]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    onMapLoadStateChange(false);

    const initAspect = container.clientWidth / Math.max(1, container.clientHeight);
    aspectRef.current = initAspect;
    maxDistRef.current = computeMaxDist(initAspect);
    const startCam = clampCameraState(0, 0, maxDistRef.current, initAspect, maxDistRef.current);

    camStateRef.current = {
      currTargetX: startCam.x,
      currTargetZ: startCam.z,
      currDist: startCam.dist,
      goalTargetX: startCam.x,
      goalTargetZ: startCam.z,
      goalDist: startCam.dist,
    };

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#0e131a");

    const camera = new THREE.PerspectiveCamera(FOV_DEG, initAspect, 1, 800);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.LinearToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const hemiLight = new THREE.HemisphereLight("#fff9ed", "#4a4035", 2.35);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight("#fff5e0", 2.75);
    sunLight.position.set(12, 85, 52);
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight("#b8d8f8", 0.95);
    rimLight.position.set(-45, 55, -45);
    scene.add(rimLight);

    const geometry = new THREE.PlaneGeometry(WORLD_W, WORLD_D, GRID_W - 1, GRID_H - 1);
    geometry.rotateX(-Math.PI / 2);

    const material = new THREE.MeshStandardMaterial({
      color: "#ffffff",
      roughness: 0.9,
      metalness: 0.02,
      normalScale: new THREE.Vector2(0.75, 0.75),
    });

    const terrainMesh = new THREE.Mesh(geometry, material);
    scene.add(terrainMesh);

    const borderGroup = new THREE.Group();
    scene.add(borderGroup);

    const traceGroup = new THREE.Group();
    scene.add(traceGroup);

    // Subtle high-altitude mist layer
    const cloudGeo = new THREE.PlaneGeometry(WORLD_W * 1.1, WORLD_D * 1.1);
    cloudGeo.rotateX(-Math.PI / 2);
    const cloudCanvas = document.createElement("canvas");
    cloudCanvas.width = 256;
    cloudCanvas.height = 256;
    const cCtx = cloudCanvas.getContext("2d")!;
    for (let i = 0; i < 24; i++) {
      const cx = Math.random() * 256;
      const cy = Math.random() * 256;
      const rad = 20 + Math.random() * 44;
      const grad = cCtx.createRadialGradient(cx, cy, 2, cx, cy, rad);
      grad.addColorStop(0, "rgba(240, 246, 255, 0.11)");
      grad.addColorStop(1, "rgba(240, 246, 255, 0)");
      cCtx.fillStyle = grad;
      cCtx.beginPath();
      cCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      cCtx.fill();
    }
    const cloudTex = new THREE.CanvasTexture(cloudCanvas);
    cloudTex.wrapS = THREE.RepeatWrapping;
    cloudTex.wrapT = THREE.RepeatWrapping;
    const cloudMat = new THREE.MeshBasicMaterial({
      map: cloudTex,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const cloudLayer = new THREE.Mesh(cloudGeo, cloudMat);
    cloudLayer.position.y = MAX_ELEVATION + 1.4;
    scene.add(cloudLayer);

    sceneObjectsRef.current = { scene, camera, terrainMesh, borderGroup, traceGroup };

    let loadedColorTex: THREE.Texture | null = null;
    let isDisposed = false;

    const applyElevationGrid = (grid: Float32Array) => {
      if (isDisposed) return;
      heightGridRef.current = grid;
      const posAttr = geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        posAttr.setY(i, grid[i] * MAX_ELEVATION);
      }
      posAttr.needsUpdate = true;
      geometry.computeVertexNormals();

      if (material.normalMap) material.normalMap.dispose();
      const crispNormal = buildCrispNormalTexture(grid);
      crispNormal.anisotropy = renderer.capabilities.getMaxAnisotropy();
      material.normalMap = crispNormal;
      material.needsUpdate = true;
      setTerrainVersion((v) => v + 1);
      onMapLoadStateChange(true);
    };

    const colorUrl =
      currentMap === "velmohr" ? "/velmohr-map.jpg" : "/embers-vale-citadel-map.jpg";
    const heightUrl =
      currentMap === "velmohr" ? "/velmohr-height.jpg" : "/embers-vale-height.jpg";

    const texLoader = new THREE.TextureLoader();
    texLoader.load(colorUrl, (colorTex) => {
      if (isDisposed) {
        colorTex.dispose();
        return;
      }
      loadedColorTex = colorTex;
      colorTex.colorSpace = THREE.SRGBColorSpace;
      colorTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      colorTex.minFilter = THREE.LinearMipmapLinearFilter;
      colorTex.magFilter = THREE.LinearFilter;
      material.map = colorTex;
      material.needsUpdate = true;

      const heightImg = new Image();
      heightImg.crossOrigin = "anonymous";
      heightImg.onload = () => applyElevationGrid(extractHeightGrid(heightImg, true));
      heightImg.onerror = () =>
        applyElevationGrid(extractHeightGrid(colorTex.image as HTMLImageElement, false));
      heightImg.src = heightUrl;
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    let isPointerDown = false;
    let downX = 0;
    let downY = 0;
    let lastX = 0;
    let lastY = 0;
    let lastPinchDist: number | null = null;

    const getGroundHit = (clientX: number, clientY: number): THREE.Vector3 | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hit = new THREE.Vector3();
      return raycaster.ray.intersectPlane(groundPlane, hit) ? hit : null;
    };

    const clampGoals = () => {
      const s = camStateRef.current;
      const clamped = clampCameraState(
        s.goalTargetX,
        s.goalTargetZ,
        s.goalDist,
        aspectRef.current,
        maxDistRef.current
      );
      s.goalTargetX = clamped.x;
      s.goalTargetZ = clamped.z;
      s.goalDist = clamped.dist;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const s = camStateRef.current;
      const beforeHit = getGroundHit(e.clientX, e.clientY);
      const factor = e.deltaY > 0 ? 1.12 : 0.88;
      const nextDist = Math.max(MIN_DIST, Math.min(maxDistRef.current, s.goalDist * factor));

      if (beforeHit) {
        const ratio = 1 - nextDist / s.goalDist;
        s.goalTargetX += (beforeHit.x - s.goalTargetX) * ratio;
        s.goalTargetZ += (beforeHit.z - s.goalTargetZ) * ratio;
      }
      s.goalDist = nextDist;
      clampGoals();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.button !== 2) return;
      isPointerDown = true;
      downX = lastX = e.clientX;
      downY = lastY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      const hit = getGroundHit(e.clientX, e.clientY);
      if (hit) {
        const pct = worldXZToPercent(hit.x, hit.z);
        onMouseCoordsRef.current({
          x: Math.round((pct.x / 100) * 1200),
          z: Math.round((pct.y / 100) * 900),
        });
      }

      if (!isPointerDown) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;

      const s = camStateRef.current;
      // Scale pan speed by visible ground height so dragging feels 1:1 at every zoom level
      const panSpeed = (2 * s.currDist * Math.tan(HALF_FOV_RAD)) / Math.max(1, container.clientHeight);
      s.goalTargetX -= dx * panSpeed;
      s.goalTargetZ -= dy * panSpeed;
      clampGoals();
    };

    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      isPointerDown = false;

      if (moved < 5 && e.button === 0 && traceModeRef.current) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObject(terrainMesh);
        if (hits.length > 0) {
          const pct = worldXZToPercent(hits[0].point.x, hits[0].point.z);
          onAddTracePointRef.current([Number(pct.x.toFixed(2)), Number(pct.y.toFixed(2))]);
        }
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        const d = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        if (lastPinchDist !== null) {
          const s = camStateRef.current;
          s.goalDist = Math.max(
            MIN_DIST,
            Math.min(maxDistRef.current, s.goalDist * (lastPinchDist / d))
          );
          clampGoals();
        }
        lastPinchDist = d;
      }
    };

    const onTouchEnd = () => {
      lastPinchDist = null;
    };

    const onResize = () => {
      if (!container) return;
      const newAspect = container.clientWidth / Math.max(1, container.clientHeight);
      aspectRef.current = newAspect;
      maxDistRef.current = computeMaxDist(newAspect);

      camera.aspect = newAspect;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);

      const s = camStateRef.current;
      const g = clampCameraState(
        s.goalTargetX,
        s.goalTargetZ,
        s.goalDist,
        newAspect,
        maxDistRef.current
      );
      s.goalTargetX = g.x;
      s.goalTargetZ = g.z;
      s.goalDist = g.dist;

      const c = clampCameraState(
        s.currTargetX,
        s.currTargetZ,
        s.currDist,
        newAspect,
        maxDistRef.current
      );
      s.currTargetX = c.x;
      s.currTargetZ = c.z;
      s.currDist = c.dist;
    };

    const domEl = renderer.domElement;
    domEl.addEventListener("wheel", onWheel, { passive: false });
    domEl.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    domEl.addEventListener("touchmove", onTouchMove, { passive: true });
    domEl.addEventListener("touchend", onTouchEnd);
    window.addEventListener("resize", onResize);

    let animId = 0;
    const projVec = new THREE.Vector3();

    const animate = () => {
      animId = requestAnimationFrame(animate);

      const s = camStateRef.current;
      s.currTargetX += (s.goalTargetX - s.currTargetX) * 0.14;
      s.currTargetZ += (s.goalTargetZ - s.currTargetZ) * 0.14;
      s.currDist += (s.goalDist - s.currDist) * 0.14;

      const safe = clampCameraState(
        s.currTargetX,
        s.currTargetZ,
        s.currDist,
        aspectRef.current,
        maxDistRef.current
      );
      s.currTargetX = safe.x;
      s.currTargetZ = safe.z;
      s.currDist = safe.dist;

      const camY = Math.sin(safe.pitchRad) * s.currDist;
      const camZOffset = Math.cos(safe.pitchRad) * s.currDist;

      camera.position.set(s.currTargetX, camY, s.currTargetZ + camZOffset);
      camera.lookAt(s.currTargetX, 0, s.currTargetZ);

      cloudTex.offset.x += 0.00018;
      cloudTex.offset.y += 0.00008;

      const currentZoomLevel = Number((maxDistRef.current / s.currDist).toFixed(2));
      if (Math.abs(currentZoomLevel - zoomLevelRef.current) > 0.04) {
        zoomLevelRef.current = currentZoomLevel;
        setZoomLevel(currentZoomLevel);
      }

      const w = container.clientWidth;
      const h = container.clientHeight;

      activeRegionsRef.current.forEach((reg) => {
        if (reg.labelCoords) {
          const el = labelElsRef.current.get(reg.id);
          if (el) {
            const { x, z } = percentToWorldXZ(reg.labelCoords.x, reg.labelCoords.y);
            const y = sampleElevation(reg.labelCoords.x, reg.labelCoords.y) + 0.8;
            projVec.set(x, y, z).project(camera);
            if (projVec.z > 1) {
              el.style.visibility = "hidden";
            } else {
              el.style.visibility = "visible";
              const sx = (projVec.x * 0.5 + 0.5) * w;
              const sy = (-projVec.y * 0.5 + 0.5) * h;
              el.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -50%)`;
            }
          }
        }

        reg.landmarks.forEach((land) => {
          const el = pinElsRef.current.get(land.id);
          if (el) {
            const { x, z } = percentToWorldXZ(land.coords.x, land.coords.y);
            const y = sampleElevation(land.coords.x, land.coords.y) + 0.45;
            projVec.set(x, y, z).project(camera);
            if (projVec.z > 1) {
              el.style.visibility = "hidden";
            } else {
              el.style.visibility = "visible";
              const sx = (projVec.x * 0.5 + 0.5) * w;
              const sy = (-projVec.y * 0.5 + 0.5) * h;
              el.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -50%)`;
            }
          }
        });
      });

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      isDisposed = true;
      cancelAnimationFrame(animId);
      domEl.removeEventListener("wheel", onWheel);
      domEl.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      domEl.removeEventListener("touchmove", onTouchMove);
      domEl.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("resize", onResize);
      if (loadedColorTex) loadedColorTex.dispose();
      if (material.normalMap) material.normalMap.dispose();
      cloudTex.dispose();
      geometry.dispose();
      material.dispose();
      cloudGeo.dispose();
      cloudMat.dispose();
      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, [currentMap]);

  useEffect(() => {
    const objs = sceneObjectsRef.current;
    if (!objs) return;

    while (objs.borderGroup.children.length > 0) {
      const child = objs.borderGroup.children[0] as THREE.Line;
      child.geometry.dispose();
      (child.material as THREE.Material).dispose();
      objs.borderGroup.remove(child);
    }

    activeRegions.forEach((reg) => {
      const isHighlighted = hoveredRegionId === reg.id || selectedRegion?.id === reg.id;

      if (reg.borderPoints && reg.borderPoints.length >= 3) {
        const line = createDrapedLine(
          reg.borderPoints,
          isHighlighted ? "#f0e6d2" : "#c8aa6e",
          isHighlighted ? 0.95 : 0.55,
          0.14,
          true
        );
        objs.borderGroup.add(line);
      }

      reg.subAreas?.forEach((sub) => {
        if (zoomLevel >= sub.minZoom && sub.points.length >= 3) {
          const fade = Math.min(1, (zoomLevel - sub.minZoom) * 2.5 + 0.35);
          const subLine = createDrapedLine(sub.points, "#38bdf8", 0.85 * fade, 0.2, true);
          objs.borderGroup.add(subLine);
        }
      });
    });
  }, [activeRegions, hoveredRegionId, selectedRegion, zoomLevel, terrainVersion]);

  useEffect(() => {
    const objs = sceneObjectsRef.current;
    if (!objs) return;

    while (objs.traceGroup.children.length > 0) {
      const child = objs.traceGroup.children[0] as THREE.Line | THREE.Points;
      child.geometry.dispose();
      (child.material as THREE.Material).dispose();
      objs.traceGroup.remove(child);
    }

    if (tracedPoints.length >= 1) {
      const dotVerts: number[] = [];
      tracedPoints.forEach(([px, py]) => {
        const { x, z } = percentToWorldXZ(px, py);
        const y = sampleElevation(px, py) + 0.28;
        dotVerts.push(x, y, z);
      });
      const ptGeo = new THREE.BufferGeometry();
      ptGeo.setAttribute("position", new THREE.Float32BufferAttribute(dotVerts, 3));
      const ptMat = new THREE.PointsMaterial({ color: "#34d399", size: 1.4 });
      objs.traceGroup.add(new THREE.Points(ptGeo, ptMat));
    }

    if (tracedPoints.length >= 2) {
      const preview = createDrapedLine(
        tracedPoints,
        "#34d399",
        0.95,
        0.24,
        tracedPoints.length >= 3
      );
      objs.traceGroup.add(preview);
    }
  }, [tracedPoints, terrainVersion]);

  return (
    <div className="relative w-full h-full select-none overflow-hidden">
      <div
        ref={mountRef}
        className={`w-full h-full ${traceMode ? "cursor-crosshair" : "cursor-grab active:cursor-grabbing"}`}
      />

      <div className="absolute inset-0 pointer-events-none overflow-hidden z-10">
        {activeRegions.map((reg) => {
          if (!reg.labelCoords) return null;
          const isHovered = hoveredRegionId === reg.id;
          const visible = zoomLevel < 2.6;
          return (
            <div
              key={`label-${reg.id}`}
              ref={(el) => {
                if (el) labelElsRef.current.set(reg.id, el);
                else labelElsRef.current.delete(reg.id);
              }}
              onClick={() => onSelectRegion(reg)}
              onMouseEnter={() => {
                onHoverRegion(reg.id);
                playSound("hover");
              }}
              onMouseLeave={() => onHoverRegion(null)}
              style={{
                opacity: visible ? (zoomLevel > 2.0 ? 1 - (zoomLevel - 2.0) * 1.5 : 1) : 0,
                pointerEvents: visible && !traceMode ? "auto" : "none",
              }}
              className="absolute top-0 left-0 cursor-pointer text-center transition-opacity duration-300 group"
            >
              <div
                className={`font-serif font-bold uppercase tracking-[0.28em] text-xs sm:text-sm drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] transition-colors ${
                  isHovered ? "text-amber-300" : "text-stone-100/90 group-hover:text-amber-300"
                }`}
              >
                {reg.name}
              </div>
              <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-amber-500/80 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
                {reg.title}
              </div>
            </div>
          );
        })}

        {activeRegions.map((reg) =>
          reg.landmarks.map((land) => {
            const isSelected = selectedLandmark?.id === land.id;
            return (
              <div
                key={land.id}
                ref={(el) => {
                  if (el) pinElsRef.current.set(land.id, el);
                  else pinElsRef.current.delete(land.id);
                }}
                onClick={(e) => {
                  if (traceMode) return;
                  e.stopPropagation();
                  onSelectLandmark(land, reg);
                }}
                onMouseEnter={() => {
                  if (traceMode) return;
                  onHoverLandmark(land);
                  onHoverRegion(reg.id);
                  playSound("hover");
                }}
                onMouseLeave={() => {
                  onHoverLandmark(null);
                  onHoverRegion(null);
                }}
                style={{ pointerEvents: traceMode ? "none" : "auto" }}
                className="absolute top-0 left-0 cursor-pointer group flex flex-col items-center"
              >
                <div
                  className={`w-7 h-7 rounded-full border flex items-center justify-center transition-transform duration-200 group-hover:scale-125 ${
                    isSelected
                      ? "border-amber-300 bg-amber-500/30 scale-125 shadow-[0_0_15px_rgba(245,158,11,0.7)]"
                      : land.threatLevel === "Extreme"
                      ? "border-red-500/80 bg-red-950/50"
                      : "border-amber-500/80 bg-stone-950/70"
                  }`}
                >
                  <div
                    className={`w-2 h-2 rounded-full ${
                      land.threatLevel === "Extreme" ? "bg-red-400" : "bg-amber-400"
                    }`}
                  />
                </div>
                <span className="mt-1 px-1.5 py-0.5 rounded bg-stone-950/85 border border-amber-500/30 text-[10px] font-serif text-stone-200 whitespace-nowrap shadow-lg group-hover:border-amber-400 group-hover:text-amber-300 transition-colors">
                  {land.name}
                </span>
              </div>
            );
          })
        )}
      </div>

      <div className="absolute top-4 right-4 z-20 pointer-events-none hidden sm:flex items-center gap-2 bg-stone-950/80 border border-amber-500/30 px-3 py-1.5 rounded text-[10px] font-mono text-stone-400 backdrop-blur-md">
        <span className="text-amber-500 uppercase tracking-widest">Zoom</span>
        <span className="text-stone-200 font-bold">{zoomLevel.toFixed(1)}x</span>
        <span className="text-stone-600">|</span>
        <span className="text-amber-400/90">
          {zoomLevel >= 2.3 ? "Local Detail" : zoomLevel >= 1.7 ? "Regional Borders" : "Continent View"}
        </span>
      </div>
    </div>
  );
};