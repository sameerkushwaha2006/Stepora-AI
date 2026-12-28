// Render the same stair and mint endpoint used by the popup, at build time.
// The extension needs raster icons even when the source UI uses vector graphics.
import {crc32,deflateSync} from 'node:zlib';
import {writeFileSync} from 'node:fs';

function integer(n){
  const bytes=Buffer.alloc(4);
  bytes.writeUInt32BE(n);
  return bytes;
}
function chunk(type,data){
  const payload=Buffer.concat([Buffer.from(type),data]);
  return Buffer.concat([integer(data.length),payload,integer(crc32(payload))]);
}
function pixel(x,y){
  const corner=(n)=>Math.max(0,Math.abs(n-16)-10);
  if(corner(x)**2+corner(y)**2>36)return;
  if((x-25)**2+(y-8)**2<=3.3**2)return [148,242,207];
  if((x>=5&&x<=14.5&&Math.abs(y-22)<=1.5) ||
    (Math.abs(x-13)<=1.5&&y>=14.5&&y<=22) ||
    (x>=13&&x<=20.5&&Math.abs(y-16)<=1.5) ||
    (Math.abs(x-19)<=1.5&&y>=7.5&&y<=16) ||
    (x>=19&&x<=25&&Math.abs(y-9)<=1.5))return [255,255,255];
  return [89,54,204];
}
export function writeIcons(sizes){
  for(const [key,name] of Object.entries(sizes)){
    const n=Number(key);
    const raw=Buffer.alloc(n*(1+n*4));
    for(let row=0;row<n;row++){
      for(let col=0;col<n;col++){
        const colors=[0,0,0];
        let count=0;
        for(let dy=0;dy<4;dy++)for(let dx=0;dx<4;dx++){
          const rgb=pixel((col+(dx+0.5)/4)*32/n,(row+(dy+0.5)/4)*32/n);
          if(!rgb)continue;
          count++;
          for(let c=0;c<3;c++)colors[c]+=rgb[c];
        }
        if(count){
          const offset=row*(1+n*4)+1+col*4;
          raw.set(colors.map(value=>Math.round(value/count)),offset);
          raw[offset+3]=Math.round(255*count/16);
        }
      }
    }
    const header=Buffer.concat([integer(n),integer(n),Buffer.from([8,6,0,0,0])]);
    writeFileSync('dist/'+name,Buffer.concat([
      Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),
      chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))
    ]));
  }
}
