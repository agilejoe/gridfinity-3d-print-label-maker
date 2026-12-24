import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GeneratedLabel } from '../lib/geometry';
import { ReliefStyle } from '../types';
import { RotateCcw, Box, ArrowDownToLine, ScanEye, Columns2 } from 'lucide-react';

interface LabelViewportProps {
  label: GeneratedLabel;
  reliefStyle: ReliefStyle;
  plateSize?: { width: number; depth: number };
}

type CameraPreset = 'iso' | 'top' | 'front' | 'side';

export function LabelViewport({ label, reliefStyle, plateSize }: LabelViewportProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const gridGroupRef = useRef<THREE.Group | null>(null);
  const groupRef = useRef<THREE.Group | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const labelDimRef = useRef(label.dimensions);
  labelDimRef.current = label.dimensions;

  const setCameraPreset = (preset: CameraPreset) => {
    const cam = cameraRef.current;
    const controls = controlsRef.current;
    if (!cam || !controls) return;

    const { width, height, totalThickness } = labelDimRef.current;
    const dist = Math.max(width, height * 2.5, 36) * 1.45;
    const targetZ = totalThickness / 2;

    controls.target.set(0, 0, targetZ);

    switch (preset) {
      case 'top':
        cam.position.set(0, -0.01, dist * 1.15);
        break;
      case 'front':
        cam.position.set(0, -dist * 1.1, targetZ + 6);
        break;
      case 'side':
        cam.position.set(dist * 1.05, 0, targetZ + 6);
        break;
      case 'iso':
      default:
        cam.position.set(dist * 0.55, -dist * 0.85, dist * 0.65);
        break;
    }
    controls.update();
  };

  // Initialize Three.js scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0c0c0f');
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      36,
      container.clientWidth / Math.max(1, container.clientHeight),
      1,
      1200
    );
    camera.up.set(0, 0, 1);
    camera.position.set(28, -44, 34);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 10;
    controls.maxDistance = 650;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.target.set(0, 0, 1);
    controls.update();
    controlsRef.current = controls;

    // Studio lighting tuned for crisp dark/light filament readability
    const hemi = new THREE.HemisphereLight('#ffffff', '#27272a', 0.95);
    hemi.position.set(0, 0, 80);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff8eb', 1.45);
    keyLight.position.set(45, -55, 85);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 10;
    keyLight.shadow.camera.far = 250;
    const d = 100;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0001;
    keyLight.shadow.normalBias = 0.08;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#93c5fd', 0.55);
    rimLight.position.set(-60, 60, 40);
    scene.add(rimLight);

    // Dynamic build plate grid container (matches active printer bed size in batch mode)
    const gridGroup = new THREE.Group();
    scene.add(gridGroup);
    gridGroupRef.current = gridGroup;

    // Subtle build plate shadow receiver
    const plateGeo = new THREE.PlaneGeometry(500, 500);
    const plateMat = new THREE.ShadowMaterial({ opacity: 0.35 });
    const plate = new THREE.Mesh(plateGeo, plateMat);
    plate.receiveShadow = true;
    plate.position.z = -0.01;
    scene.add(plate);

    // Label group container
    const labelGroup = new THREE.Group();
    scene.add(labelGroup);
    groupRef.current = labelGroup;

    let animId = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.dispose();
      plateGeo.dispose();
      plateMat.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Rebuild build plate grid to match selected bed size (or default 220mm grid for single label)
  useEffect(() => {
    const gridGroup = gridGroupRef.current;
    if (!gridGroup) return;

    while (gridGroup.children.length > 0) {
      const obj = gridGroup.children[0] as THREE.Line | THREE.GridHelper;
      gridGroup.remove(obj);
      obj.geometry?.dispose();
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else {
        obj.material?.dispose();
      }
    }

    const sizeW = plateSize ? plateSize.width : 220;
    const sizeD = plateSize ? plateSize.depth : 220;
    const gridSize = Math.max(sizeW, sizeD);
    const divisions = Math.max(10, Math.round(gridSize / 10));

    const minorGrid = new THREE.GridHelper(gridSize, divisions * 2, '#32323a', '#1b1b20');
    minorGrid.rotation.x = Math.PI / 2;
    minorGrid.position.z = -0.04;
    gridGroup.add(minorGrid);

    const majorGrid = new THREE.GridHelper(gridSize, divisions, '#52525b', '#27272a');
    majorGrid.rotation.x = Math.PI / 2;
    majorGrid.position.z = -0.02;
    gridGroup.add(majorGrid);

    if (plateSize) {
      const hw = sizeW / 2;
      const hd = sizeD / 2;
      const borderPts = [
        new THREE.Vector3(-hw, -hd, 0.02),
        new THREE.Vector3(hw, -hd, 0.02),
        new THREE.Vector3(hw, hd, 0.02),
        new THREE.Vector3(-hw, hd, 0.02),
        new THREE.Vector3(-hw, -hd, 0.02),
      ];
      const borderGeo = new THREE.BufferGeometry().setFromPoints(borderPts);
      const borderMat = new THREE.LineBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.55 });
      gridGroup.add(new THREE.Line(borderGeo, borderMat));
    }
  }, [plateSize?.width, plateSize?.depth]);

  // Auto-frame camera when the label's overall width or height changes (e.g., 1U -> 2U -> 3U)
  const prevSizeRef = useRef<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const { width, height } = label.dimensions;
    const prev = prevSizeRef.current;
    prevSizeRef.current = { w: width, h: height };
    if (prev && (Math.abs(prev.w - width) > 0.5 || Math.abs(prev.h - height) > 0.5)) {
      setCameraPreset('iso');
    } else if (!prev) {
      setCameraPreset('iso');
    }
  }, [label.dimensions.width, label.dimensions.height]);

  // Update meshes whenever generated label changes
  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;

    // Dispose old materials/meshes (geometries are owned by App memo cleanup)
    while (group.children.length > 0) {
      const child = group.children[0] as THREE.Mesh;
      group.remove(child);
      if (child.material) {
        (child.material as THREE.Material).dispose();
      }
    }

    const orderMap: Record<string, number> = {
      base: 0,
      border: 1,
      icon: 2,
      text: 3,
    };

    for (const part of label.parts) {
      const isBase = part.id === 'base';
      const isDark = part.color.toLowerCase() === '#1e1f22' || part.color.toLowerCase() === '#000000';
      const order = orderMap[part.id] ?? 1;

      const material = new THREE.MeshStandardMaterial({
        color: new THREE.Color(part.color),
        roughness: isBase ? 0.6 : 0.42,
        metalness: isDark ? 0.08 : 0.04,
        polygonOffset: !isBase,
        polygonOffsetFactor: isBase ? 0 : -order * 2,
        polygonOffsetUnits: isBase ? 0 : -order * 2,
      });

      const mesh = new THREE.Mesh(part.geometry, material);
      mesh.castShadow = isBase || reliefStyle === 'embossed';
      mesh.receiveShadow = isBase;
      mesh.renderOrder = order;
      mesh.name = part.name;

      // Eliminate WebGL Z-fighting for coplanar flush-inlay & debossed preview layers
      // without modifying the underlying BufferGeometry used for 3MF/STL export.
      if (!isBase) {
        const baseLift = part.previewZOffset ?? 0;
        if (baseLift > 0) {
          mesh.position.z = baseLift + order * 0.004;
        }
      }

      group.add(mesh);
    }
  }, [label, reliefStyle]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0c0c0f]">
      <div ref={containerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {/* Camera presets */}
      <div className="absolute right-4 top-4 flex items-center gap-1 rounded-xl border border-zinc-800/90 bg-zinc-900/80 p-1 backdrop-blur-md">
        <button
          onClick={() => setCameraPreset('iso')}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-white"
          title="Isometric View"
        >
          <Box className="h-3.5 w-3.5" />
          Iso
        </button>
        <button
          onClick={() => setCameraPreset('top')}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-white"
          title="Top-Down View"
        >
          <ArrowDownToLine className="h-3.5 w-3.5" />
          Top
        </button>
        <button
          onClick={() => setCameraPreset('front')}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-white"
          title="Front View"
        >
          <ScanEye className="h-3.5 w-3.5" />
          Front
        </button>
        <button
          onClick={() => setCameraPreset('side')}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-white"
          title="Side Profile View"
        >
          <Columns2 className="h-3.5 w-3.5" />
          Side
        </button>
        <div className="mx-0.5 h-4 w-px bg-zinc-800" />
        <button
          onClick={() => setCameraPreset('iso')}
          className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
          title="Reset Camera"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Subtle hint */}
      <div className="pointer-events-none absolute left-4 top-4 rounded-lg border border-zinc-800/70 bg-zinc-900/60 px-2.5 py-1 text-[11px] font-medium text-zinc-400 backdrop-blur-sm">
        Drag to orbit · Scroll to zoom · Right-drag to pan · Build plate Z = 0
      </div>
    </div>
  );
}
