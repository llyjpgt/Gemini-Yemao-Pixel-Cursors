import {createCanvas, loadImage, ImageData} from '@napi-rs/canvas';
import {fileURLToPath} from 'node:url';

export const masterSize = 256;
const zoom = masterSize / 64;
const source = await loadImage(fileURLToPath(new URL('./portrait.png',import.meta.url)));
const crop = {x:29,y:56,w:1199,h:1187};

function blinkImage(strength) {
  const result = createCanvas(crop.w,crop.h);
  const ctx = result.getContext('2d');
  const sourceRows = [crop.y, 576, 677, 802, 881, crop.y+crop.h];
  const targetRows = [crop.y, 576, 677+Math.round(50*strength), 802-Math.round(58*strength), 881, crop.y+crop.h];
  for(let i=0;i<sourceRows.length-1;i++) {
    ctx.drawImage(source,crop.x,sourceRows[i],crop.w,sourceRows[i+1]-sourceRows[i],
      0,targetRows[i]-crop.y,crop.w,targetRows[i+1]-targetRows[i]);
  }
  return result;
}

const portraits = [0,.52,1].map(blinkImage);

export function surface() {
  const canvas = createCanvas(masterSize,masterSize);
  const ctx = canvas.getContext('2d');
  ctx.scale(zoom,zoom);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  return {canvas,ctx};
}

export function portrait(ctx,x,y,frame,mood) {
  const pose = frame===6 || (mood==='grab'&&frame===3) ? 2 : frame===5||frame===7 ? 1 : 0;
  const width = Math.min(46,63-x);
  const height = width*crop.h/crop.w;
  ctx.drawImage(portraits[pose],x,y+1,width,height);
}

export function shapePen(ctx) {
  ctx.lineCap='round';
  ctx.lineJoin='round';
  function dot(x,y,paint) {
    ctx.fillStyle=`#${paint}`;
    ctx.beginPath(); ctx.arc(x+.5,y+.5,.68,0,Math.PI*2); ctx.fill();
  }
  function rect(x,y,w,h,paint) {
    ctx.fillStyle=`#${paint}`;
    ctx.beginPath(); ctx.roundRect(x,y,w,h,Math.min(w,h)*.14); ctx.fill();
  }
  function line(x,y,xx,yy,paint,width=1) {
    ctx.strokeStyle=`#${paint}`;
    ctx.lineWidth=width;
    ctx.beginPath(); ctx.moveTo(x+.5,y+.5); ctx.lineTo(xx+.5,yy+.5);ctx.stroke();
  }
  function poly(points,paint,stroke) {
    ctx.fillStyle=`#${paint}`;
    ctx.beginPath();
    points.forEach(([x,y],i)=>i?ctx.lineTo(x+.5,y+.5):ctx.moveTo(x+.5,y+.5));
    ctx.closePath(); ctx.fill();
    if(stroke) {ctx.lineWidth=1.2;ctx.strokeStyle=`#${stroke}`;ctx.stroke();}
  }
  return {dot,rect,line,poly};
}

export function resizeIllustrated(buffer,size) {
  const native=createCanvas(masterSize,masterSize), target=createCanvas(size,size);
  native.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(buffer),masterSize,masterSize),0,0);
  const ctx=target.getContext('2d');
  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(native,0,0,size,size);
  const pixels = Buffer.from(ctx.getImageData(0,0,size,size).data);
  if (size > 64) return pixels;

  // Recover a little contrast in portrait details after downsampling, while keeping the alpha edge smooth.
  const detail = Buffer.from(pixels);
  const stride = size*4;
  for (let y=1;y<size-1;y++) for (let x=1;x<size-1;x++) {
    const i=(y*size+x)*4;
    if ([i,i-4,i+4,i-stride,i+stride].some(p=>pixels[p+3]<210)) continue;
    for (let channel=0;channel<3;channel++) {
      const p=i+channel;
      const blur=(pixels[p-4]+pixels[p+4]+pixels[p-stride]+pixels[p+stride])/4;
      detail[p]=Math.max(0,Math.min(255,Math.round(pixels[p]+.22*(pixels[p]-blur))));
    }
  }
  return detail;
}
