import { CATALOG_MAP, getFurnitureFootprint } from '../data/catalog';
import {
  CAMPUS_WALLS,
  getTileAt,
  isTileInCampus,
} from '../data/campusFloorplan';
import type { Direction, PlacedFurniture } from '../types/nexus';
import { findExpansionWallAnchor } from './nexus3d/expansionPlacement';

/**
 * Checks whether moving between two orthogonally adjacent tiles (x1, z1) -> (x2, z2)
 * is blocked by a solid/glass/railing wall OR an elevation cliff without stairs!
 */
export function isBlockedByWall(
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  secretUnlocked: boolean,
  furniture?: PlacedFurniture[]
): boolean {
  const t1 = getTileAt(x1, z1, secretUnlocked);
  const t2 = getTileAt(x2, z2, secretUnlocked);
  if (!t1 || !t2) return true;

  // Multi-level elevation rule: can only step between elev 0 and elev 1 if one of the two tiles is a stair!
  if (t1.elevation !== t2.elevation && !t1.isStair && !t2.isStair) {
    return true;
  }

  const dx = x2 - x1;
  const dz = z2 - z1;
  if (Math.abs(dx) + Math.abs(dz) !== 1) return false;

  if (dz !== 0) {
    const edgeZ = dz > 0 ? z1 + 1 : z1;
    for (const w of CAMPUS_WALLS) {
      if (w.secretOnly && !secretUnlocked) continue;
      if (w.axis !== 'x' || w.pos !== edgeZ) continue;
      if (x1 >= w.start && x1 < w.start + w.length) {
        if (w.kind === 'doorway') return false;
        if (w.kind === 'secret_door') return !secretUnlocked;
        if(furniture?.some(f=>f.catalogId==='NX01-04'&&f.toggled&&f.x===x1&&(f.y===z1||f.y===z2)&&findExpansionWallAnchor(f.x,f.y,'wallOpening',secretUnlocked)?.segment.id===w.id))return false;
        return true;
      }
    }
  } else if (dx !== 0) {
    const edgeX = dx > 0 ? x1 + 1 : x1;
    for (const w of CAMPUS_WALLS) {
      if (w.secretOnly && !secretUnlocked) continue;
      if (w.axis !== 'z' || w.pos !== edgeX) continue;
      if (z1 >= w.start && z1 < w.start + w.length) {
        if (w.kind === 'doorway') return false;
        if (w.kind === 'secret_door') return !secretUnlocked;
        if(furniture?.some(f=>f.catalogId==='NX01-04'&&f.toggled&&f.y===z1&&(f.x===x1||f.x===x2)&&findExpansionWallAnchor(f.x,f.y,'wallOpening',secretUnlocked)?.segment.id===w.id))return false;
        return true;
      }
    }
  }

  return false;
}

export function getSurfaceHeightAt(
  tx: number,
  tz: number,
  furniture: PlacedFurniture[],
  excludeId?: string
): number {
  let maxSurface = 0;
  for (const placed of furniture) {
    if (placed.id === excludeId) continue;
    const item = CATALOG_MAP[placed.catalogId];
    if (!item || !item.surfaceHeight) continue;
    const { w, d } = getFurnitureFootprint(item, placed.rotation);
    if (tx >= placed.x && tx < placed.x + w && tz >= placed.y && tz < placed.y + d) {
      if (item.surfaceHeight > maxSurface) {
        maxSurface = item.surfaceHeight;
      }
    }
  }
  return maxSurface;
}

export function isTileWalkable(
  tx: number,
  tz: number,
  furniture: PlacedFurniture[],
  secretUnlocked: boolean
): boolean {
  if (!isTileInCampus(tx, tz, secretUnlocked)) return false;

  for (const placed of furniture) {
    const item = CATALOG_MAP[placed.catalogId];
    if (!item) continue;
    if (placed.catalogId === 'secret_bookshelf' && secretUnlocked) continue;
    if (item.walkable||item.placementKind==='wallOpening'||item.placementKind==='wallMounted'||item.placementKind==='ceiling') continue;
    const { w, d } = getFurnitureFootprint(item, placed.rotation);
    if (tx >= placed.x && tx < placed.x + w && tz >= placed.y && tz < placed.y + d) {
      return false;
    }
  }
  return true;
}

export function getSeatAtTile(
  tx: number,
  tz: number,
  furniture: PlacedFurniture[]
): PlacedFurniture | null {
  for (const placed of furniture) {
    const item = CATALOG_MAP[placed.catalogId];
    if (!item?.sittable) continue;
    const { w, d } = getFurnitureFootprint(item, placed.rotation);
    if (tx >= placed.x && tx < placed.x + w && tz >= placed.y && tz < placed.y + d) {
      return placed;
    }
  }
  return null;
}

export function canPlaceFurnitureAt(
  catalogId: string,
  tx: number,
  tz: number,
  rotation: Direction,
  furniture: PlacedFurniture[],
  secretUnlocked: boolean,
  ignoreId?: string
): boolean {
  const item = CATALOG_MAP[catalogId];
  if (!item) return false;
  const { w, d } = getFurnitureFootprint(item, rotation);

  const originTile = getTileAt(tx, tz, secretUnlocked);
  if (!originTile) return false;
  if(item.placementKind==='wallOpening'||item.placementKind==='wallMounted'||item.placementKind==='surfaceWall'){
    const kind=item.placementKind;
    const anchor=findExpansionWallAnchor(tx,tz,kind,secretUnlocked);
    if(!anchor)return false;
    return !furniture.some(f=>f.id!==ignoreId&&f.x===tx&&f.y===tz&&CATALOG_MAP[f.catalogId]?.placementKind===kind&&findExpansionWallAnchor(f.x,f.y,kind,secretUnlocked)?.segment.id===anchor.segment.id);
  }
  if(item.placementKind==='surfaceFloor'||item.placementKind==='ceiling')return true;

  // All footprint tiles must exist on the sculpted floorplan, share the same elevation,
  // not overlap a staircase, and not cross walls!
  for (let gx = tx; gx < tx + w; gx++) {
    for (let gz = tz; gz < tz + d; gz++) {
      const cell = getTileAt(gx, gz, secretUnlocked);
      if (!cell || cell.isStair || cell.elevation !== originTile.elevation) {
        return false;
      }
      if (gx > tx && isBlockedByWall(gx - 1, gz, gx, gz, secretUnlocked)) return false;
      if (gz > tz && isBlockedByWall(gx, gz - 1, gx, gz, secretUnlocked)) return false;
    }
  }

  if (item.isRug) {
    for (const placed of furniture) {
      if (placed.id === ignoreId) continue;
      const other = CATALOG_MAP[placed.catalogId];
      if (!other?.isRug) continue;
      const fo = getFurnitureFootprint(other, placed.rotation);
      const overlaps =
        tx < placed.x + fo.w &&
        tx + w > placed.x &&
        tz < placed.y + fo.d &&
        tz + d > placed.y;
      if (overlaps) return false;
    }
    return true;
  }

  if (item.tabletop) {
    for (const placed of furniture) {
      if (placed.id === ignoreId) continue;
      const other = CATALOG_MAP[placed.catalogId];
      if (!other || other.isRug) continue;
      const fo = getFurnitureFootprint(other, placed.rotation);
      const overlaps =
        tx < placed.x + fo.w &&
        tx + w > placed.x &&
        tz < placed.y + fo.d &&
        tz + d > placed.y;
      if (!overlaps) continue;
      if (other.surfaceHeight) continue;
      return false;
    }
    return true;
  }

  for (const placed of furniture) {
    if (placed.id === ignoreId) continue;
    const other = CATALOG_MAP[placed.catalogId];
    if (!other || other.isRug) continue;
    const fo = getFurnitureFootprint(other, placed.rotation);
    const overlaps =
      tx < placed.x + fo.w &&
      tx + w > placed.x &&
      tz < placed.y + fo.d &&
      tz + d > placed.y;
    if (overlaps) return false;
  }
  return true;
}

export function deltaToDirection(dx: number, dz: number): Direction {
  if (Math.abs(dx) >= Math.abs(dz)) {
    return dx > 0 ? 3 : 1;
  }
  return dz > 0 ? 0 : 2;
}

export function findCampusPath(
  startX: number,
  startZ: number,
  goalX: number,
  goalZ: number,
  furniture: PlacedFurniture[],
  secretUnlocked: boolean
): Array<{ x: number; y: number }> {
  if (startX === goalX && startZ === goalZ) return [];
  if (!isTileWalkable(goalX, goalZ, furniture, secretUnlocked)) return [];

  const key = (x: number, z: number) => `${x},${z}`;
  const open: Array<{ x: number; z: number; g: number; f: number }> = [
    {
      x: startX,
      z: startZ,
      g: 0,
      f: Math.abs(goalX - startX) + Math.abs(goalZ - startZ),
    },
  ];
  const cameFrom = new Map<string, { x: number; z: number }>();
  const gScore = new Map<string, number>([[key(startX, startZ), 0]]);
  const closed = new Set<string>();

  const dirs = [
    { dx: 1, dz: 0 },
    { dx: -1, dz: 0 },
    { dx: 0, dz: 1 },
    { dx: 0, dz: -1 },
  ];

  while (open.length > 0) {
    open.sort((a, b) => a.f - b.f);
    const cur = open.shift()!;
    const ck = key(cur.x, cur.z);

    if (cur.x === goalX && cur.z === goalZ) {
      const path: Array<{ x: number; y: number }> = [];
      let trace: { x: number; z: number } | undefined = { x: goalX, z: goalZ };
      while (trace && !(trace.x === startX && trace.z === startZ)) {
        path.unshift({ x: trace.x, y: trace.z });
        trace = cameFrom.get(key(trace.x, trace.z));
      }
      return path;
    }

    closed.add(ck);

    for (const { dx, dz } of dirs) {
      const nx = cur.x + dx;
      const nz = cur.z + dz;
      const nk = key(nx, nz);
      if (closed.has(nk)) continue;
      if (isBlockedByWall(cur.x, cur.z, nx, nz, secretUnlocked, furniture)) continue;
      if (!isTileWalkable(nx, nz, furniture, secretUnlocked)) continue;

      const tentativeG = cur.g + 1;
      if (tentativeG < (gScore.get(nk) ?? Infinity)) {
        cameFrom.set(nk, { x: cur.x, z: cur.z });
        gScore.set(nk, tentativeG);
        const h = Math.abs(goalX - nx) + Math.abs(goalZ - nz);
        const existing = open.find((n) => n.x === nx && n.z === nz);
        if (existing) {
          existing.g = tentativeG;
          existing.f = tentativeG + h;
        } else {
          open.push({ x: nx, z: nz, g: tentativeG, f: tentativeG + h });
        }
      }
    }
  }

  return [];
}

export function findApproachTileForFurniture(
  placed: PlacedFurniture,
  fromX: number,
  fromZ: number,
  furniture: PlacedFurniture[],
  secretUnlocked: boolean,
  preferredTile?: { x: number; y: number }
): { x: number; y: number } | null {
  const item = CATALOG_MAP[placed.catalogId];
  if (!item) return null;
  const { w, d } = getFurnitureFootprint(item, placed.rotation);

  // Sittable furniture MUST always be approached onto one of its own seat footprint tiles
  // (never onto an adjacent floor tile, which previously caused mid-air sitting beside chairs/sofas).
  if (item.sittable) {
    const seatCandidates: Array<{ x: number; y: number; score: number }> = [];
    for (let fx = placed.x; fx < placed.x + w; fx++) {
      for (let fz = placed.y; fz < placed.y + d; fz++) {
        if (!isTileWalkable(fx, fz, furniture, secretUnlocked)) continue;
        const isPreferred =
          preferredTile && preferredTile.x === fx && preferredTile.y === fz;
        const dist = Math.abs(fx - fromX) + Math.abs(fz - fromZ);
        seatCandidates.push({
          x: fx,
          y: fz,
          score: isPreferred ? -1000 + dist : dist,
        });
      }
    }
    seatCandidates.sort((a, b) => a.score - b.score);
    for (const c of seatCandidates) {
      if (c.x === fromX && c.y === fromZ) return { x: c.x, y: c.y };
      const path = findCampusPath(fromX, fromZ, c.x, c.y, furniture, secretUnlocked);
      if (path.length > 0) return { x: c.x, y: c.y };
    }
    return null;
  }

  const candidates: Array<{ x: number; y: number; dist: number }> = [];

  if (item.walkable && isTileWalkable(placed.x, placed.y, furniture, secretUnlocked)) {
    candidates.push({
      x: placed.x,
      y: placed.y,
      dist: Math.abs(placed.x - fromX) + Math.abs(placed.y - fromZ),
    });
  }

  for (let x = placed.x - 1; x <= placed.x + w; x++) {
    for (let z = placed.y - 1; z <= placed.y + d; z++) {
      const inside =
        x >= placed.x && x < placed.x + w && z >= placed.y && z < placed.y + d;
      if (inside) continue;
      if (!isTileWalkable(x, z, furniture, secretUnlocked)) continue;
      // Check orthogonal adjacency without wall/cliff block
      let touchesCleanly = false;
      for (let fx = placed.x; fx < placed.x + w; fx++) {
        for (let fz = placed.y; fz < placed.y + d; fz++) {
          if (Math.abs(x - fx) + Math.abs(z - fz) === 1) {
            if (!isBlockedByWall(x, z, fx, fz, secretUnlocked, furniture)) {
              touchesCleanly = true;
            }
          }
        }
      }
      if (!touchesCleanly) continue;
      candidates.push({
        x,
        y: z,
        dist: Math.abs(x - fromX) + Math.abs(z - fromZ),
      });
    }
  }

  candidates.sort((a, b) => a.dist - b.dist);
  for (const c of candidates) {
    if (c.x === fromX && c.y === fromZ) return { x: c.x, y: c.y };
    const path = findCampusPath(fromX, fromZ, c.x, c.y, furniture, secretUnlocked);
    if (path.length > 0) return { x: c.x, y: c.y };
  }
  return null;
}
