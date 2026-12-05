import {deflateSync} from 'node:zlib';
import {delay, hotspot} from './art.mjs';

function ints(...values) {
  const out = Buffer.alloc(values.length * 4);
  values.forEach((value, i) => out.writeUInt32LE(value, i * 4));
  return out;
}

const crc = Array.from({length: 256}, (_, i) => {
  for (let bit = 0; bit < 8; bit++) i = (i >>> 1) ^ (i & 1 ? 0xedb88320 : 0);
  return i >>> 0;
});

function pngChunk(name, bytes) {
  const data = Buffer.concat([Buffer.from(name), bytes]);
  let sum = 0xffffffff;
  for (const b of data) sum = (sum >>> 8) ^ crc[(sum ^ b) & 255];
  const length = Buffer.alloc(4), check = Buffer.alloc(4);
  length.writeUInt32BE(bytes.length);
  check.writeUInt32BE((sum ^ 0xffffffff) >>> 0);
  return Buffer.concat([length, data, check]);
}

export function png(width, height, rgba) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 6;
  const rows = Buffer.alloc(height * (width * 4 + 1));
  for (let y = 0; y < height; y++) rgba.copy(rows, y*(width*4+1)+1, y*width*4, (y+1)*width*4);
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'), pngChunk('IHDR',header),
    pngChunk('IDAT',deflateSync(rows,{level:9})), pngChunk('IEND',Buffer.alloc(0)),
  ]);
}

export function cur(size, role, rgba) {
  const [x,y] = hotspot(role,size);
  const maskStride = Math.ceil(size/32)*4;
  const image = Buffer.alloc(40+size*size*4+maskStride*size);
  image.writeUInt32LE(40,0);
  image.writeUInt32LE(size,4);
  image.writeUInt32LE(size*2,8);
  image.writeUInt16LE(1,12);
  image.writeUInt16LE(32,14);
  for (let row = 0; row < size; row++) for (let col = 0; col < size; col++) {
    const src = ((size-1-row)*size+col)*4;
    const dst = 40+(row*size+col)*4;
    image[dst] = rgba[src+2];
    image[dst+1] = rgba[src+1];
    image[dst+2] = rgba[src];
    image[dst+3] = rgba[src+3];
    if (!rgba[src+3]) image[40+size*size*4+row*maskStride+(col>>3)] |= 128 >> (col%8);
  }
  const directory = Buffer.alloc(22);
  directory.writeUInt16LE(2,2);
  directory.writeUInt16LE(1,4);
  directory[6] = directory[7] = size;
  directory.writeUInt16LE(x,10);
  directory.writeUInt16LE(y,12);
  directory.writeUInt32LE(image.length,14);
  directory.writeUInt32LE(22,18);
  return Buffer.concat([directory,image]);
}

function riff(name, data) {
  return Buffer.concat([Buffer.from(name), ints(data.length), data, Buffer.alloc(data.length % 2)]);
}

export function ani(cursors) {
  const header = riff('anih', ints(36,cursors.length,cursors.length,0,0,0,0,Math.round(delay*60/1000),1));
  const frames = riff('LIST',Buffer.concat([Buffer.from('fram'), ...cursors.map((frame)=>riff('icon',frame))]));
  return riff('RIFF',Buffer.concat([Buffer.from('ACON'), header, frames]));
}

export function xcursor(role, variants) {
  const count = variants.reduce((total, [,frames]) => total + frames.length,0);
  const imageType = 0xfffd0002;
  let position = 16+12*count;
  const toc = [], images = [];
  for (const [size,frames] of variants) for (const rgba of frames) {
    toc.push(ints(imageType,size,position));
    const pixels = Buffer.alloc(rgba.length);
    for (let i=0;i<rgba.length;i+=4) {
      const alpha = rgba[i+3];
      // Xcursor stores premultiplied ARGB, unlike CUR and PNG.
      pixels[i] = Math.round(rgba[i+2]*alpha/255);
      pixels[i+1] = Math.round(rgba[i+1]*alpha/255);
      pixels[i+2] = Math.round(rgba[i]*alpha/255);
      pixels[i+3] = alpha;
    }
    images.push(ints(36,imageType,size,1,size,size,...hotspot(role,size),delay),pixels);
    position += 36+pixels.length;
  }
  return Buffer.concat([Buffer.from('Xcur'),ints(16,0x10000,count),...toc,...images]);
}

export function cape(size, entries) {
  const keys = entries.flatMap(([role,frames,retina]) => {
    const [x,y] = hotspot(role,size);
    const pngs = [frames,retina].map((images,index) => {
      const dimension = size*(index+1);
      return png(dimension,dimension*images.length,Buffer.concat(images)).toString('base64');
    });
    const data = `<dict><key>FrameCount</key><integer>${frames.length}</integer><key>FrameDuration</key><real>${delay/1000}</real>
    <key>HotSpotX</key><real>${x}.0</real><key>HotSpotY</key><real>${y}.0</real>
    <key>PointsHigh</key><real>${size}.0</real><key>PointsWide</key><real>${size}.0</real>
    <key>Representations</key><array>${pngs.map((p)=>`<data>${p}</data>`).join('')}</array></dict>`;
    return role.mac.map((name)=>`<key>com.apple.${name}</key>\n${data}`);
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>Author</key><string>Gemini Yemao Illustrated Cursors</string>
<key>CapeName</key><string>Gemini Yemao Illustrated (${size}px)</string>
<key>CapeVersion</key><real>1.0</real><key>Cloud</key><false/>
<key>Cursors</key><dict>${keys.join('\n')}</dict>
<key>HiDPI</key><true/><key>Identifier</key><string>local.geminiyemao.illustrated.${size}</string>
<key>MinimumVersion</key><real>2.0</real><key>Version</key><real>2.0</real>
</dict></plist>\n`;
}
