import * as THREE from 'three';
import { createFurnitureMesh } from './furnitureFactory';

const thumbCache = new Map<string, string>();

let sharedRenderer: THREE.WebGLRenderer | null = null;
let sharedScene: THREE.Scene | null = null;
let sharedCamera: THREE.OrthographicCamera | null = null;

function ensureThumbStudio(): boolean {
  if (sharedRenderer && sharedScene && sharedCamera) return true;
  try {
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    renderer.setSize(128, 128);
    renderer.setPixelRatio(1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.LinearToneMapping;
    renderer.toneMappingExposure = 1.04;

    const scene = new THREE.Scene();
    const hemi = new THREE.HemisphereLight('#F7F3EA', '#4D5854', 1.25);
    scene.add(hemi);
    const key = new THREE.DirectionalLight('#FFF7E6', 1.48);
    key.position.set(5, 8, 6);
    scene.add(key);
    const rim = new THREE.DirectionalLight('#A4C2DC', 0.45);
    rim.position.set(-5, 4, -4);
    scene.add(rim);

    const camera = new THREE.OrthographicCamera(-1.5, 1.5, 1.5, -1.5, 0.1, 40);
    camera.position.set(6, 4.4, 6);
    camera.lookAt(0, 0.5, 0);

    sharedRenderer = renderer;
    sharedScene = scene;
    sharedCamera = camera;
    return true;
  } catch {
    return false;
  }
}

function disposeObject(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh || (child as THREE.LineSegments).isLineSegments) {
      const m = child as THREE.Mesh;
      m.geometry?.dispose();
      if (Array.isArray(m.material)) {
        m.material.forEach((mt) => mt.dispose());
      } else {
        m.material?.dispose();
      }
    }
  });
}

/**
 * Renders and caches a real 3D isometric thumbnail of any catalog item
 * for the Visual Builder Catalog and Inventory panels.
 */
export function renderFurnitureThumbnail(
  catalogId: string,
  colorVariant?: string
): string | null {
  const key = `${catalogId}_${colorVariant || 'default'}`;
  const cached = thumbCache.get(key);
  if (cached) return cached;

  if (!ensureThumbStudio() || !sharedRenderer || !sharedScene || !sharedCamera) {
    return null;
  }

  const handle = createFurnitureMesh(catalogId, true, colorVariant);
  // Remove invisible hitbox before computing tight bounding box
  handle.group.remove(handle.hitBox);
  sharedScene.add(handle.group);

  const bbox = new THREE.Box3().setFromObject(handle.group);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  bbox.getSize(size);
  bbox.getCenter(center);

  const radius = Math.max(size.x, size.y * 1.1, size.z, 0.65) * 0.76;
  sharedCamera.left = -radius;
  sharedCamera.right = radius;
  sharedCamera.top = radius;
  sharedCamera.bottom = -radius;
  sharedCamera.position.set(center.x + 6, center.y + 5.2, center.z + 6);
  sharedCamera.lookAt(center);
  sharedCamera.updateProjectionMatrix();

  sharedRenderer.clear();
  sharedRenderer.render(sharedScene, sharedCamera);
  const url = sharedRenderer.domElement.toDataURL('image/png');

  sharedScene.remove(handle.group);
  disposeObject(handle.group);

  thumbCache.set(key, url);
  return url;
}
