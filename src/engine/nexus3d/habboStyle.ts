import * as THREE from 'three';

const SHARED_INK_MAT = new THREE.LineBasicMaterial({
  color: '#171B19',
  transparent: true,
  opacity: 0.72,
});

const SHARED_SOFT_INK_MAT = new THREE.LineBasicMaterial({
  color: '#171B19',
  transparent: true,
  opacity: 0.48,
});

/**
 * Adds crisp Habbo-style dark ink outlines to architectural/furniture/avatar meshes.
 * Skips invisible hitboxes, ground shadows, spheres, and transparent glass overlays.
 */
export function applyHabboOutlines(
  root: THREE.Object3D,
  soft = false,
  thresholdAngle = 32
) {
  const targets: THREE.Mesh[] = [];
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (!obj.visible) return;
    const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    if (!mat) return;
    // Skip hitboxes, contact shadows, and transparent glass/glow planes
    if (mat instanceof THREE.MeshBasicMaterial && mat.transparent && mat.depthWrite === false) {
      return;
    }
    if ('opacity' in mat && typeof mat.opacity === 'number' && mat.opacity < 0.5) {
      return;
    }
    if (obj.geometry instanceof THREE.PlaneGeometry) return;
    if (obj.geometry instanceof THREE.SphereGeometry) return;
    if (obj.geometry instanceof THREE.RingGeometry) return;
    targets.push(obj);
  });

  const lineMat = soft ? SHARED_SOFT_INK_MAT : SHARED_INK_MAT;
  for (const mesh of targets) {
    const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdAngle);
    const lines = new THREE.LineSegments(edges, lineMat);
    lines.renderOrder = 1;
    mesh.add(lines);
  }
}
