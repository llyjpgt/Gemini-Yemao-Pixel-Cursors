import {surface, shapePen, portrait, masterSize} from './renderer.mjs';
export const sizes = [32, 48, 64];
export const delay = 140;
export const roles = [
  ['normal', '常规选择', 2, 3, 'default', 'Arrow', ['coregraphics.Arrow']],
  ['link', '链接选择', 10, 16, 'pointer', 'Hand', ['cursor.13']],
  ['busy', '繁忙等待', 32, 32, 'wait', 'Wait', ['coregraphics.Wait']],
  ['working', '后台运行', 2, 3, 'progress', 'AppStarting', ['cursor.4']],
  ['help', '帮助选择', 2, 3, 'help', 'Help', ['cursor.40']],
  ['unavailable', '不可用', 32, 32, 'not-allowed', 'No', ['cursor.25']],
  ['text', '文本选择', 18, 32, 'text', 'IBeam', ['coregraphics.IBeam', 'coregraphics.IBeamXOR']],
  ['precision', '精确定位', 19, 19, 'crosshair', 'Crosshair', ['cursor.7']],
  ['handwriting', '手写笔', 10, 52, 'pencil', 'NWPen', ['cursor.26']],
  ['move', '移动', 32, 32, 'all-scroll', 'SizeAll', ['coregraphics.Move']],
  ['resize_v', '垂直调整', 18, 32, 'ns-resize', 'SizeNS', ['cursor.23']],
  ['resize_h', '水平调整', 32, 32, 'ew-resize', 'SizeWE', ['cursor.19']],
  ['resize_d1', '左上／右下调整', 30, 33, 'nwse-resize', 'SizeNWSE', ['cursor.31']],
  ['resize_d2', '右上／左下调整', 33, 33, 'nesw-resize', 'SizeNESW', ['cursor.35']],
  ['alternate', '候选选择', 61, 3, 'up-arrow', 'UpArrow', ['cursor.2']],
  ['location', '位置选择', 2, 3, 'alias', 'Pin', ['cursor.24']],
  ['person', '人员选择', 2, 3, 'context-menu', 'Person', ['cursor.3']],
  ['grab', '抓手拖拽', 32, 32, 'grab', null, ['cursor.11', 'cursor.12']],
].map(([id, label, x, y, xcursor, registry, mac], index) => ({
  id, label, x, y, xcursor, registry, mac, name: `${String(index + 1).padStart(2, '0')}_${id}`,
}));

const ink = '412534', low = '78505c', light = 'fff0d4', skin = 'fff5eb', pink = 'f694b0', white = 'fffbf5';

function star(c, x, y, r, fill = light) {
  c.poly([[x,y-r],[x+1,y-1],[x+r,y],[x+1,y+1],[x,y+r],[x-1,y+1],[x-r,y],[x-1,y-1]], fill, ink);
}

function brightLine(c, x, y, xx, yy) {
  c.line(x,y,xx,yy,ink,5);
  c.line(x,y,xx,yy,white,2);
}

function pointer(c, x, y, up = false) {
  const outline = up ? [[0,0],[-12,12],[-6,12],[-6,22],[-1,22],[-1,12],[2,12]]
    : [[0,0],[22,11],[13,14],[17,23],[12,25],[8,16],[1,22]];
  c.poly(outline.map(([dx,dy]) => [x+dx,y+dy]), ink);
  if (up) c.poly([[x-1,y+4],[x-8,y+10],[x-4,y+10],[x-4,y+20],[x-3,y+20],[x-3,y+10],[x,y+10]], pink, white);
  else c.poly([[x+2,y+3],[x+17,y+11],[x+10,y+13],[x+14,y+22],[x+12,y+22],[x+8,y+13],[x+3,y+17]], pink, white);
}

function hand(c, x, y, grabbing) {
  const pts = grabbing ? [[0,-6],[3,-9],[6,-8],[8,-9],[11,-7],[14,-6],[15,0],[13,8],[9,11],[1,11],[-4,5],[-5,1],[-2,-1],[0,2]]
    : [[0,0],[4,0],[5,2],[5,10],[8,8],[11,10],[14,10],[17,13],[17,21],[13,26],[4,26],[-2,18],[-5,13],[-3,10],[0,11]];
  c.poly(pts.map(([dx,dy]) => [dx+x,dy+y]), skin, ink);
  c.line(x+1,y+(grabbing ? -4 : 3),x+1,y+(grabbing ? 1 : 15),low);
  c.line(x+5,y+(grabbing ? -6 : 11),x+5,y+(grabbing ? -2 : 15),low);
  c.line(x+9,y+(grabbing ? -6 : 12),x+9,y+(grabbing ? -2 : 15),low);
  c.line(x+4,y+(grabbing ? 8 : 23),x+11,y+(grabbing ? 8 : 23),pink,2);
}

function axis(c, x, y, dx, dy, span) {
  const t = (a,b) => [x + a*dx - b*dy, y + a*dy + b*dx];
  const shaft = [[-span,0],[-span+6,-5],[-span+6,-2],[span-6,-2],[span-6,-5],[span,0],
    [span-6,5],[span-6,2],[-span+6,2],[-span+6,5]];
  c.poly(shaft.map(([a,b]) => t(a,b)), white, ink);
  c.line(...t(-span+3,0), ...t(span-3,0), pink);
}

export function frameMaster(role, frame) {
  const {ctx} = surface();
  const c = shapePen(ctx);
  const {id, x, y} = role;
  const offset = [0,0,-1,-2,-2,-1,0,1][frame];
  const position = {busy:[9,11], unavailable:[11,11], text:[22,14], precision:[21,21], handwriting:[21,11],
    move:[18,8], resize_v:[22,14], resize_h:[12,10], resize_d1:[19,13], resize_d2:[10,13], alternate:[6,14], grab:[12,13]};
  const [px,py] = position[id] ?? [17,16];
  portrait(ctx, px, py + offset, frame, id);
  const beat = frame % 4 === 1;
  if (['normal','working','help','location','person','alternate'].includes(id)) pointer(c,x,y,id === 'alternate');
  switch (id) {
    case 'normal': star(c, 48, 11, beat ? 5 : 4, pink); break;
    case 'link': hand(c,x,y,false); star(c, 48, 11, beat ? 5 : 3, pink); break;
    case 'busy':
    case 'working': {
      const [cx,cy,r] = id === 'busy' ? [32,32,27] : [38,12,8];
      for (let i=0;i<8;i++) {
        const a = (i - 2) * Math.PI / 4;
        const xx = Math.round(cx + r*Math.cos(a)), yy = Math.round(cy + r*Math.sin(a));
        star(c,xx,yy,i === frame ? 4 : 2,i === frame ? pink : white);
      }
      break;
    }
    case 'help':
      c.poly([[31,4],[40,4],[44,8],[44,13],[39,18],[39,20],[33,20],[33,15],[38,10],[36,9],[32,12],[28,9]], white, ink);
      c.rect(33,22,7,6,ink); c.rect(35,24,3,2,beat ? pink : white);
      break;
    case 'unavailable': {
      const outline = [[32,15],[41,18],[46,25],[46,35],[41,42],[32,46],[23,42],[18,35],[18,25],[23,18]];
      outline.forEach(([xx,yy],i) => c.line(xx,yy,...outline[(i+1)%outline.length],ink,5));
      outline.forEach(([xx,yy],i) => c.line(xx,yy,...outline[(i+1)%outline.length],pink,2));
      c.line(22,21,42,40,ink,5); c.line(22,21,42,40,white,2);
      break;
    }
    case 'text':
      brightLine(c,x,y-16,x,y+16); brightLine(c,x-6,y-16,x+6,y-16); brightLine(c,x-6,y+16,x+6,y+16);
      break;
    case 'precision':
      for (const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]) brightLine(c,x+dx*6,y+dy*6,x+dx*13,y+dy*13);
      c.dot(x,y,ink); break;
    case 'handwriting':
      c.poly([[x,y],[x+3,y-11],[x+19,y-29],[x+25,y-24],[x+9,y-6]], pink, ink);
      c.poly([[x+2,y-3],[x+4,y-11],[x+8,y-7]],white,ink);
      c.line(x+7,y-12,x+21,y-27,white);
      c.line(x+2,y+4,x+(beat ? 11 : 7),y+4,low);
      break;
    case 'move': axis(c,x,y,1,0,17); axis(c,x,y,0,1,17); star(c,x,y,4,pink); break;
    case 'resize_v': axis(c,x,y,0,1,19); break;
    case 'resize_h': axis(c,x,y,1,0,20); break;
    case 'resize_d1': axis(c,x,y,1,1,14); break;
    case 'resize_d2': axis(c,x,y,1,-1,14); break;
    case 'alternate': star(c, 17, 9, beat ? 5 : 3, pink); break;
    case 'location':
      c.poly([[34,3],[42,3],[46,7],[46,13],[38,23],[30,13],[30,7]],pink,ink);
      c.rect(35,8,7,6,ink); c.rect(36,9,5,4,white);
      break;
    case 'person':
      c.poly([[35,4],[41,4],[44,7],[44,11],[41,14],[35,14],[32,11],[32,7]],white,ink);
      c.poly([[34,15],[42,15],[46,19],[46,23],[30,23],[30,19]],pink,ink);
      break;
    case 'grab': hand(c,x,y,true); break;
  }
  return Buffer.from(ctx.getImageData(0,0,masterSize,masterSize).data);
}

export function hotspot(role, size) {
  return [role.x, role.y].map((coord) => Math.round(coord * size / 64));
}
