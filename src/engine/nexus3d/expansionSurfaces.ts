import * as THREE from 'three';

export type ExpansionSurfaceId='NX01-05'|'NX01-06'|'NX01-07'|'NX01-08'|'NX01-09'|'NX01-10'|'NX01-11'|'NX01-12';
export type SurfaceFinishes={zoneFloors:Record<string,{id:ExpansionSurfaceId;color:string}>;tileFloors:Record<string,{id:ExpansionSurfaceId;color:string}>;zoneWalls:Record<string,{id:ExpansionSurfaceId;color:string}>;segmentWalls:Record<string,{id:ExpansionSurfaceId;color:string}>};
export const EMPTY_SURFACES:SurfaceFinishes={zoneFloors:{},tileFloors:{},zoneWalls:{},segmentWalls:{}};
const cache=new Map<string,THREE.CanvasTexture>();
function blend(hex:string,ratio:number){const c=new THREE.Color(hex);return c.lerp(new THREE.Color(ratio>0?'#FFFFFF':'#000000'),Math.abs(ratio)).getStyle();}
export function getExpansionSurfaceTexture(id:string,color:string,rx=1,ry=1):THREE.CanvasTexture{
  const key=`${id}:${color}:${rx}:${ry}`;const cached=cache.get(key);if(cached)return cached;
  const c=document.createElement('canvas');c.width=128;c.height=128;const ctx=c.getContext('2d')!;const base=/^#[\da-f]{6}$/i.test(color)?color:'#C4A276';ctx.fillStyle=base;ctx.fillRect(0,0,128,128);
  if(id==='NX01-05'){
    for(let row=0;row<8;row++){const y=row*16;ctx.fillStyle=blend(base,(row%3-1)*.05);ctx.fillRect(0,y,128,16);ctx.strokeStyle=blend(base,-.18);ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(128,y);for(let col=0;col<3;col++){const x=((col*48+row*23)%128);ctx.moveTo(x,y);ctx.lineTo(x,y+16);}ctx.stroke();ctx.strokeStyle=blend(base,-.08);for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo((row*31+i*37)%128,y+4+i*2);ctx.lineTo((row*31+i*37)%128+18,y+4+i*2);ctx.stroke();}}
  }else if(id==='NX01-06'){
    ctx.fillStyle=blend(base,-.1);ctx.fillRect(0,0,128,128);for(let y=-32;y<160;y+=32)for(let x=-32;x<160;x+=32){for(let k=0;k<2;k++){ctx.save();ctx.translate(x+16+(k?16:0),y+16);ctx.rotate(k?Math.PI/4:-Math.PI/4);ctx.fillStyle=blend(base,((x+y+k*32)/32%3-1)*.04);ctx.fillRect(-18,-5,36,10);ctx.strokeStyle=blend(base,-.2);ctx.lineWidth=1;ctx.strokeRect(-18,-5,36,10);ctx.restore();}}
  }else if(id==='NX01-07'){
    for(let y=0;y<128;y+=32)for(let x=0;x<128;x+=64){ctx.fillStyle=blend(base,((x+y)/32%3-1)*.035);ctx.fillRect(x,y,64,32);ctx.strokeStyle=blend(base,-.12);ctx.strokeRect(x+.5,y+.5,63,31);for(let i=0;i<20;i++){ctx.fillStyle=blend(base,i%2?.08:-.06);ctx.fillRect(x+(i*17)%60+2,y+(i*11)%28+2,2,1);}}
  }else if(id==='NX01-08'){
    for(let i=0;i<420;i++){const x=(i*67)%128,y=(i*41+i*i)%128;ctx.fillStyle=blend(base,i%3?.035:-.04);ctx.fillRect(x,y,2+(i%3),1+(i%2));}
  }else if(id==='NX01-09'){
    ctx.fillStyle=blend(base,.52);ctx.fillRect(0,0,128,128);const leaf=blend(base,-.18);for(let x=-16;x<160;x+=32)for(let y=-16;y<160;y+=48){ctx.strokeStyle=blend(base,-.35);ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x+16,y+48);ctx.quadraticCurveTo(x+12,y+17,x+17,y);ctx.stroke();for(let j=0;j<5;j++){const yy=y+7+j*8;ctx.fillStyle=leaf;ctx.beginPath();ctx.ellipse(x+8+(j%2)*14,yy,7,3,(j%2?-.6:.6),0,Math.PI*2);ctx.fill();}}
  }else if(id==='NX01-11'){
    for(let x=0;x<128;x+=12){ctx.fillStyle=blend(base,x%24===0?.02:-.045);ctx.fillRect(x,0,9,128);ctx.fillStyle=blend(base,-.26);ctx.fillRect(x+9,0,3,128);ctx.fillStyle=blend(base,.09);ctx.fillRect(x,0,1,128);}
  }
  const tex=new THREE.CanvasTexture(c);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(rx,ry);tex.colorSpace=THREE.SRGBColorSpace;tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.anisotropy=4;cache.set(key,tex);return tex;
}
