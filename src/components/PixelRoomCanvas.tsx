import { useEffect, useRef } from 'react';
import { CATALOG_MAP } from '../data/catalog';
import type { AvatarConfig, PlacedFurniture } from '../types/nexus';
import type { PixelRoom } from '../data/pixelRooms';

export type Tile = { x: number; y: number };
type Props = { room: PixelRoom; items: PlacedFurniture[]; avatar: Tile; avatarConfig: AvatarConfig; sitting: boolean; selectedId: string | null; build: boolean; night: boolean; zoom: number; speech: string; onTile: (tile: Tile) => void; onItem: (id: string) => void };
const W = 960, H = 620, CX = 480, TY = 156, TW = 64, TH = 32;
const spriteNames: Record<string, string> = {
  curved_sofa:'sofa',cinema_sofa:'sofa',office_chair:'dining-chair',wood_chair:'dining-chair',lounge_chair:'wingback-chair',puff_seat:'pouf',garden_bench:'dining-chair',
  work_desk:'office-desk',meeting_table:'dining-table',reading_table:'dining-table',coffee_table:'dining-table',kitchen_island:'kitchen-island',
  bookshelf:'bookshelf',secret_bookshelf:'bookshelf',sideboard_cabinet:'dresser',wardrobe_cabinet:'wardrobe',floor_lamp:'floor-lamp',fireplace:'fireplace',
  potted_monstera:'houseplant-set',small_plant:'houseplant-set',central_tree:'houseplant-set',planter_box:'houseplant-set',coffee_bar:'kitchen-island',
  lab_bench:'office-desk',reception_desk:'office-desk',origo_vitrine:'wardrobe',
};
const modernNames: Record<string,string> = {
  curved_sofa:'Sofa_Modular',cinema_sofa:'Sofa_Modular',office_chair:'Ergo_Chair',wood_chair:'Meeting_Chair',lounge_chair:'Lounge_Chair',
  work_desk:'Desk_L',meeting_table:'Meeting_Table',reading_table:'Meeting_Table',coffee_table:'Coffee_Table',reception_desk:'Reception_Desk',
  bookshelf:'Open_Shelf',sideboard_cabinet:'Cubby_Shelf',wardrobe_cabinet:'Tall_Cabinet',floor_lamp:'Arc_Floor_Lamp',desk_lamp:'LED_Desk_Lamp',
  potted_monstera:'Monstera',small_plant:'Succulents',central_tree:'Fiddle_Leaf',imac_prop:'Monitor',curved_monitor:'Dual_Monitor_Arm',
  macbook_prop:'Laptop_Open',pc_tower:'Mini_PC',wacom_tablet:'Tablet_Stand',media_tv:'TV_Cart',coffee_bar:'Espresso_Machine',
  planning_board:'Whiteboard_Mobile',events_board:'Cork_Board',lava_lamp:'Lava_Lamp',
};
export function furniturePreview(id:string){const modern=modernNames[id];if(modern)return `${import.meta.env.BASE_URL}assets/modern-props/${modern}_0.png`;const cozy=spriteNames[id];return cozy?`${import.meta.env.BASE_URL}assets/pixel-furniture/${cozy}_iso_SE.png`:null;}
const images = new Map<string, HTMLImageElement>();
function sprite(id: string, rotation: number) {
  const modern=modernNames[id];
  if(modern){const frame=[0,2,4,6][rotation]??0;const key=`modern-${modern}-${frame}`;let image=images.get(key);if(!image){image=new Image();image.src=`${import.meta.env.BASE_URL}assets/modern-props/${modern}_${frame}.png`;images.set(key,image);}return image.complete&&image.naturalWidth?image:null;}
  const name = spriteNames[id]; if (!name) return null;
  const direction = ['SE','SW','NW','NE'][rotation] || 'SE';
  const key = `${name}_${direction}`;
  let image = images.get(key);
  if (!image) { image = new Image(); image.src = `${import.meta.env.BASE_URL}assets/pixel-furniture/${name}_iso_${direction}.png`; images.set(key,image); }
  return image.complete && image.naturalWidth ? image : null;
}
function project(x: number, y: number) { return { x: CX + (x-y)*TW/2, y: TY + (x+y)*TH/2 }; }
function poly(ctx: CanvasRenderingContext2D, points: Tile[], color: string, stroke = '#5c544b') {
  ctx.beginPath(); ctx.moveTo(points[0].x,points[0].y); points.slice(1).forEach(p=>ctx.lineTo(p.x,p.y)); ctx.closePath(); ctx.fillStyle=color; ctx.fill(); ctx.strokeStyle=stroke; ctx.lineWidth=1; ctx.stroke();
}
function shade(hex:string, delta:number) { const n=parseInt(hex.slice(1),16); const a=[n>>16,(n>>8)&255,n&255].map(v=>Math.min(255,Math.max(0,v+delta))); return `rgb(${a.join(',')})`; }
function text(ctx:CanvasRenderingContext2D,value:string,x:number,y:number,color='#fff',size=10) { ctx.font=`bold ${size}px monospace`;ctx.textAlign='center';ctx.fillStyle='#26302d';ctx.fillText(value,x+1,y+1);ctx.fillStyle=color;ctx.fillText(value,x,y); }
function custom(ctx:CanvasRenderingContext2D,item:PlacedFurniture,x:number,y:number) {
  const def=CATALOG_MAP[item.catalogId]; if(!def) return;
  const a=item.colorVariant||def.accentColor||'#748d81';
  const base=(w:number,h:number,c:string)=>{poly(ctx,[{x:x-w/2,y},{x,y:h+y-9},{x:x+w/2,y},{x,y:y-9}],c,'#302f2d');poly(ctx,[{x:x-w/2,y},{x,y:h+y-9},{x,y:h+y+2},{x:x-w/2,y:y+11}],shade(c,-35),'#302f2d');poly(ctx,[{x:x+w/2,y},{x,y:h+y-9},{x,y:h+y+2},{x:x+w/2,y:y+11}],shade(c,-48),'#302f2d');};
  ctx.fillStyle='rgba(20,27,24,.22)';ctx.beginPath();ctx.ellipse(x,y+7,22,7,0,0,Math.PI*2);ctx.fill();
  const id=item.catalogId;
  if(/monitor|imac|macbook|media_tv|secret_arcade|pc_tower/.test(id)) { base(40,12,'#4b5353');ctx.fillStyle='#28333c';ctx.fillRect(x-19,y-45,38,29);ctx.strokeStyle='#192323';ctx.lineWidth=3;ctx.strokeRect(x-19,y-45,38,29);ctx.fillStyle=item.toggled===false?'#354044':'#7bb5a9';ctx.fillRect(x-15,y-41,30,21);ctx.fillStyle='#d6d9b9';ctx.fillRect(x-11,y-37,20,2);ctx.fillRect(x-11,y-31,14,2);ctx.fillRect(x-11,y-25,23,2);return; }
  if(/printer_3d|microscope|telescope/.test(id)) {base(42,16,'#87948c');ctx.fillStyle='#d5d7cb';ctx.fillRect(x-16,y-52,32,35);ctx.fillStyle='#536e6e';ctx.fillRect(x-11,y-46,22,20);ctx.fillStyle='#dcae71';ctx.fillRect(x-3,y-42,6,15);if(id==='telescope'){ctx.save();ctx.translate(x,y-44);ctx.rotate(-.25);ctx.fillStyle='#a6b9ba';ctx.fillRect(-28,-5,55,11);ctx.fillStyle='#4a6068';ctx.fillRect(-31,-8,8,16);ctx.restore()}return;}
  if(/board|trajectory|mm_monogram|totem|light_switch/.test(id)){base(42,7,'#736451');ctx.fillStyle='#e6dac2';ctx.fillRect(x-24,y-62,48,48);ctx.strokeStyle='#605345';ctx.lineWidth=4;ctx.strokeRect(x-24,y-62,48,48);text(ctx,id==='mm_monogram'?'MM':id==='totem_map'?'NEXUS':id==='events_board'?'EVENTOS':id==='planning_board'?'PLANO':'TRAJETÓRIA',x,y-39,'#374843',id==='mm_monogram'?18:8);ctx.fillStyle='#b4a687';ctx.fillRect(x-17,y-29,34,2);return;}
  if(id==='pixel_cat'){ctx.fillStyle='#554a43';ctx.fillRect(x-11,y-23,21,23);ctx.fillRect(x-8,y-29,5,8);ctx.fillRect(x+3,y-29,5,8);ctx.fillStyle='#e1c985';ctx.fillRect(x-5,y-17,3,3);ctx.fillRect(x+4,y-17,3,3);ctx.fillStyle='#554a43';ctx.fillRect(x+9,y-14,16,5);return;}
  if(/lamp|light/.test(id)){base(18,7,'#766752');ctx.fillStyle='#564d45';ctx.fillRect(x-2,y-57,4,48);ctx.fillStyle=item.toggled===false?'#787d79':'#e1bd7d';ctx.fillRect(x-16,y-62,32,15);ctx.fillStyle='#fff0b3';if(item.toggled!==false)ctx.fillRect(x-12,y-47,24,3);return;}
  if(id==='time_capsule'||id==='secret_vinyl'){base(34,16,'#715d53');ctx.fillStyle='#a4b6ac';ctx.fillRect(x-12,y-35,24,22);ctx.fillStyle='#34423f';ctx.fillRect(x-7,y-31,14,14);return;}
  if(id==='showroom_pedestal'){base(32,19,'#cfc3ac');ctx.fillStyle='#eee8d9';ctx.fillRect(x-9,y-34,18,14);ctx.fillStyle='#8da7a0';ctx.fillRect(x-6,y-41,12,10);return;}
  base(38,18,a);ctx.fillStyle='#e5d7b9';ctx.fillRect(x-12,y-27,24,13);text(ctx,def.name.split(' ')[0].toUpperCase(),x,y-16,'#485850',7);
}
function avatar(ctx:CanvasRenderingContext2D,x:number,y:number,config:AvatarConfig,step:number,sitting:boolean) {
  const sway=step%2?2:0;ctx.fillStyle='rgba(23,30,27,.28)';ctx.beginPath();ctx.ellipse(x,y+3,11,4,0,0,7);ctx.fill();
  ctx.fillStyle='#333333';ctx.fillRect(x-8,y-(sitting?5:11)+sway,6,sitting?5:11);ctx.fillRect(x+2,y-(sitting?5:11)-sway,6,sitting?5:11);
  ctx.fillStyle=config.pantsColor;ctx.fillRect(x-8,y-17,16,10);
  ctx.fillStyle=config.outfitColor;ctx.fillRect(x-11,y-35,22,18);ctx.fillRect(x-14,y-32,5,14);ctx.fillRect(x+9,y-32,5,14);
  if(config.outfitStyle==='labcoat'){ctx.fillStyle='#e9e8df';ctx.fillRect(x-9,y-34,18,16);ctx.fillStyle='#89a6a2';ctx.fillRect(x,y-33,2,14);}else if(config.outfitStyle==='blazer'){ctx.fillStyle='#d7c2a3';ctx.fillRect(x-2,y-32,4,12);}else if(config.outfitStyle==='sweater'){ctx.fillStyle='#c0b1a0';ctx.fillRect(x-8,y-31,16,3);}
  ctx.fillStyle=config.skin;ctx.fillRect(x-8,y-52,16,17);ctx.fillRect(x-13,y-20,4,5);ctx.fillRect(x+10,y-20,4,5);
  ctx.fillStyle=config.hairColor;ctx.fillRect(x-9,y-55,18,8);ctx.fillRect(x-9,y-51,3,8);
  ctx.fillStyle='#292826';ctx.fillRect(x-4,y-44,2,2);ctx.fillRect(x+4,y-44,2,2);ctx.fillRect(x-3,y-38,6,2);
  if(config.accessory==='glasses'){ctx.strokeStyle='#343534';ctx.lineWidth=1;ctx.strokeRect(x-6,y-46,5,5);ctx.strokeRect(x+2,y-46,5,5);}
}
function draw(ctx:CanvasRenderingContext2D,p:Props,step:number){
  ctx.clearRect(0,0,W,H);const bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,p.night?'#222b35':'#394c49');bg.addColorStop(1,p.night?'#171e27':'#263734');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  ctx.save();ctx.translate(CX,TY+164);ctx.scale(p.zoom,p.zoom);ctx.translate(-CX,-TY-164);
  // Back walls follow the two rear edges of the diamond.
  const n=project(0,0),east=project(9,0),west=project(0,7);
  poly(ctx,[{x:n.x,y:n.y-90},{x:east.x,y:east.y-90},east,n],p.room.wall);
  poly(ctx,[{x:n.x,y:n.y-90},{x:west.x,y:west.y-90},west,n],shade(p.room.wall,-17));
  for(let i=1;i<5;i++){const px=n.x+((east.x-n.x)*i/5),py=n.y+((east.y-n.y)*i/5);ctx.fillStyle='#a9bcb0';ctx.fillRect(px-13,py-70,26,33);ctx.fillStyle='#e7d6a9';ctx.fillRect(px-10,py-67,20,4);}
  text(ctx,p.room.id==='origo_core'?'ORIGO_CORE':p.room.id==='origo'?'ORIGO 3D':'N E X U S',n.x-116,n.y-38,'#495b50',13);
  for(let y=0;y<8;y++)for(let x=0;x<10;x++){const q=project(x,y);poly(ctx,[{x:q.x,y:q.y-16},{x:q.x+32,y:q.y},{x:q.x,y:q.y+16},{x:q.x-32,y:q.y}],shade(p.room.floor,((x+y)%2)*9),shade(p.room.floor,-25));}
  const entities=[...p.items.map(item=>({kind:'item' as const,item,x:item.x,y:item.y})),{kind:'avatar' as const,x:p.avatar.x,y:p.avatar.y}].sort((a,b)=>(a.x+a.y)-(b.x+b.y));
  for(const entity of entities){const q=project(entity.x,entity.y);if(entity.kind==='avatar'){avatar(ctx,q.x,q.y+5,p.avatarConfig,step,p.sitting);if(p.speech){ctx.fillStyle='#f7f2e7';ctx.fillRect(q.x-42,q.y-93,84,23);ctx.strokeStyle='#4e554e';ctx.strokeRect(q.x-42,q.y-93,84,23);text(ctx,p.speech.slice(0,13),q.x,q.y-77,'#384c45',10);}continue;}
    const item=entity.item;const pic=sprite(item.catalogId,item.rotation);if(pic){if(modernNames[item.catalogId]){const scale=.52;ctx.drawImage(pic,q.x-pic.width*scale/2,q.y-pic.height*scale*.73,pic.width*scale,pic.height*scale);}else ctx.drawImage(pic,q.x-128,q.y-176);}else custom(ctx,item,q.x,q.y);
    if(item.id===p.selectedId){ctx.strokeStyle='#e9cd83';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(q.x,q.y+2,30,12,0,0,7);ctx.stroke();}
  }
  if(p.night){ctx.fillStyle='rgba(10,17,32,.28)';ctx.fillRect(0,0,W,H);}
  ctx.restore();
}
export function PixelRoomCanvas(props:Props){const ref=useRef<HTMLCanvasElement>(null);const latest=useRef(props);latest.current=props;
  useEffect(()=>{let frame=0,step=0;const loop=()=>{const ctx=ref.current?.getContext('2d');if(ctx){ctx.imageSmoothingEnabled=false;draw(ctx,latest.current,step++);}frame=window.setTimeout(loop,170);};loop();return()=>window.clearTimeout(frame);},[]);
  const click=(event:React.MouseEvent<HTMLCanvasElement>)=>{const box=event.currentTarget.getBoundingClientRect();const scale=Math.min(box.width/W,box.height/H);const left=(box.width-W*scale)/2,top=(box.height-H*scale)/2;let x=(event.clientX-box.left-left)/scale,y=(event.clientY-box.top-top)/scale;x=(x-CX)/props.zoom+CX;y=(y-(TY+164))/props.zoom+(TY+164);const ordered=[...props.items].sort((a,b)=>(b.x+b.y)-(a.x+a.y));for(const item of ordered){const q=project(item.x,item.y),pic=sprite(item.catalogId,item.rotation),modern=!!modernNames[item.catalogId];const half=pic?(modern?pic.width*.26:48):27,height=pic?(modern?pic.height*.38:70):65;if(Math.abs(q.x-x)<half&&y<q.y+10&&y>q.y-height){props.onItem(item.id);return;}}const xx=(x-CX)/32,yy=(y-TY)/16;const tile={x:Math.round((xx+yy)/2),y:Math.round((yy-xx)/2)};if(tile.x>=0&&tile.x<10&&tile.y>=0&&tile.y<8)props.onTile(tile);};
  return <canvas ref={ref} width={W} height={H} className="room-canvas" onClick={click} aria-label={`Ambiente isométrico: ${props.room.name}`} />;
}
