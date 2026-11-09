import * as THREE from "three";

/**
 * Shared materials, created once per page lifetime. Reusing instances keeps
 * shader program count and GPU memory low across all departments.
 */
type MaterialSet = ReturnType<typeof build>;
let cache: MaterialSet | null = null;

/**
 * CC0 PBR textures from Poly Haven (docs/3D_ASSET_MANIFEST.md), WebP, loaded
 * asynchronously: materials render with their base colour first and pick the
 * maps up when they arrive. The scene renders on demand, so listeners (see
 * TextureInvalidator in StudioCanvas) request a frame on each load.
 */
const textureListeners = new Set<() => void>();
export function onTextureLoaded(fn: () => void) {
  textureListeners.add(fn);
  return () => {
    textureListeners.delete(fn);
  };
}
const loader = typeof window !== "undefined" ? new THREE.TextureLoader() : null;
function pbr(url: string, repeat: [number, number], color = false) {
  const tex = loader!.load(url, () => textureListeners.forEach((fn) => fn()));
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(...repeat);
  tex.anisotropy = 8;
  if (color) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function build() {
  // Smooth Concrete Floor (CC0): one tile ≈ 2 m across the 28 × 16 m floor.
  const floorRepeat: [number, number] = [14, 8];
  return {
    floor: new THREE.MeshStandardMaterial({
      color: "#5a6170",
      map: pbr("/textures/floor/concrete_diff.webp", floorRepeat, true),
      roughnessMap: pbr("/textures/floor/concrete_rough.webp", floorRepeat),
      normalMap: pbr("/textures/floor/concrete_nor.webp", floorRepeat),
      normalScale: new THREE.Vector2(0.6, 0.6),
      roughness: 0.75,
      metalness: 0.05,
    }),
    wall: new THREE.MeshStandardMaterial({ color: "#1a2030", roughness: 0.92 }),
    wallPanel: new THREE.MeshStandardMaterial({ color: "#232a3c", roughness: 0.8 }),
    acoustic: new THREE.MeshStandardMaterial({ color: "#151b2a", roughness: 1 }),
    ceiling: new THREE.MeshStandardMaterial({ color: "#0d111c", roughness: 1 }),
    beam: new THREE.MeshStandardMaterial({ color: "#2b3142", roughness: 0.5, metalness: 0.6 }),
    // Oak Veneer 01 (CC0): desk tops are 1.6 m, so one texture repeat spans the length.
    wood: new THREE.MeshStandardMaterial({
      color: "#e8dccb",
      map: pbr("/textures/wood/oak_diff.webp", [1, 1], true),
      roughnessMap: pbr("/textures/wood/oak_rough.webp", [1, 1]),
      normalMap: pbr("/textures/wood/oak_nor.webp", [1, 1]),
      roughness: 0.6,
    }),
    brushedAluminium: new THREE.MeshStandardMaterial({ color: "#b9bec7", roughness: 0.35, metalness: 1 }),
    anodised: new THREE.MeshStandardMaterial({ color: "#2b2f37", roughness: 0.45, metalness: 0.8 }),
    keycap: new THREE.MeshStandardMaterial({ color: "#1b1e24", roughness: 0.55, metalness: 0.05 }),
    keycapLight: new THREE.MeshStandardMaterial({ color: "#d9dce2", roughness: 0.5, metalness: 0 }),
    mesh: new THREE.MeshStandardMaterial({ color: "#3a4150", roughness: 0.85, metalness: 0.1, side: THREE.DoubleSide }),
    chrome: new THREE.MeshStandardMaterial({ color: "#d6dbe3", roughness: 0.12, metalness: 1 }),
    diffuser: new THREE.MeshStandardMaterial({ color: "#f4f1ea", roughness: 0.95, side: THREE.DoubleSide }),
    nylon: new THREE.MeshStandardMaterial({ color: "#111216", roughness: 0.8, side: THREE.DoubleSide }),
    rubberGrip: new THREE.MeshStandardMaterial({ color: "#121318", roughness: 0.95 }),
    sandbag: new THREE.MeshStandardMaterial({ color: "#7a1f1a", roughness: 0.95 }),
    glassLens: new THREE.MeshPhysicalMaterial({ color: "#0b1020", roughness: 0.02, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03 }),
    laminate: new THREE.MeshStandardMaterial({ color: "#d9d4ca", roughness: 0.45 }),
    metal: new THREE.MeshStandardMaterial({ color: "#8f96a3", roughness: 0.3, metalness: 0.9 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: "#1f232b", roughness: 0.35, metalness: 0.85 }),
    plastic: new THREE.MeshStandardMaterial({ color: "#16181d", roughness: 0.4, metalness: 0.1 }),
    rubber: new THREE.MeshStandardMaterial({ color: "#0c0d10", roughness: 0.9 }),
    fabric: new THREE.MeshStandardMaterial({ color: "#454c5c", roughness: 0.95 }),
    fabricBlue: new THREE.MeshStandardMaterial({ color: "#1d2c55", roughness: 0.95 }),
    glass: new THREE.MeshStandardMaterial({
      color: "#9fb4d9",
      roughness: 0.05,
      metalness: 0.1,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
    }),
    lens: new THREE.MeshStandardMaterial({ color: "#05070c", roughness: 0.05, metalness: 0.6 }),
    // Cyclorama is a bent plane; render both faces so winding never hides it.
    cyc: new THREE.MeshStandardMaterial({ color: "#d9d3c7", roughness: 0.85, side: THREE.DoubleSide }),
    plant: new THREE.MeshStandardMaterial({ color: "#2f4a34", roughness: 0.8 }),
    pot: new THREE.MeshStandardMaterial({ color: "#cfc6b6", roughness: 0.7 }),
  };
}

export function getMaterials(): MaterialSet {
  if (!cache) cache = build();
  return cache;
}
