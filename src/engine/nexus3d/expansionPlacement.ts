import { CAMPUS_WALLS, getTileAt } from '../../data/campusFloorplan';
import type { WallSegment } from '../../types/nexus';

export type WallAnchor={segment:WallSegment;along:number;x:number;z:number;rotation:number};
export function findExpansionWallAnchor(tx:number,tz:number,kind:'wallOpening'|'wallMounted'|'surfaceWall',secretUnlocked=true):WallAnchor|null{
  const tile=getTileAt(tx,tz,secretUnlocked);if(!tile)return null;
  const candidates=CAMPUS_WALLS.filter(seg=>{
    if(seg.secretOnly&&!secretUnlocked)return false;
    if((seg.elevation||0)!==tile.elevation)return false;
    if(seg.decor)return false;
    if(kind==='wallOpening'&&seg.kind!=='solid'&&seg.kind!=='glass')return false;
    if(kind!=='wallOpening'&&seg.kind!=='solid')return false;
    if(seg.axis==='x')return tx>=seg.start&&tx<seg.start+seg.length&&(seg.pos===tz||seg.pos===tz+1);
    return tz>=seg.start&&tz<seg.start+seg.length&&(seg.pos===tx||seg.pos===tx+1);
  });
  const seg=candidates.sort((a,b)=>(a.kind==='solid'?0:1)-(b.kind==='solid'?0:1))[0];if(!seg)return null;
  const along=seg.axis==='x'?tx-seg.start:tz-seg.start;
  const x=seg.axis==='x'?tx+.5:seg.pos+(seg.exteriorSide==='west'?-.12:0);
  const z=seg.axis==='x'?seg.pos+(seg.exteriorSide==='north'?-.12:0):tz+.5;
  const rotation=seg.axis==='x'?(tz>=seg.pos?0:Math.PI):(tx>=seg.pos?Math.PI/2:-Math.PI/2);
  return {segment:seg,along,x,z,rotation};
}
