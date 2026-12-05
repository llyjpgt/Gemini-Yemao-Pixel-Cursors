import {copyFileSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {frameMaster, hotspot, roles, sizes} from './art.mjs';
import {ani, cape, cur, png, xcursor} from './formats.mjs';
import {resizeIllustrated} from './renderer.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const output = resolve(process.argv[2] ?? 'Gemini-Yemao-Illustrated');
const payload = resolve(process.argv[3] ?? 'payload');
const linux = 'Linux_Xcursor/GeminiYemao-Illustrated';
const windows = 'Windows';
function write(root, path, data) {
  const file = join(root,path);
  mkdirSync(dirname(file), {recursive:true});
  writeFileSync(file,data);
}
const put = (path,data) => write(output,path,data);
const registryOrder = ['Arrow','Help','AppStarting','Wait','Crosshair','IBeam','NWPen','No','SizeNS','SizeWE',
  'SizeNWSE','SizeNESW','SizeAll','UpArrow','Hand','Pin','Person'];

const assets = roles.map(role => {
  const master = Array.from({length:8},(_, index) => frameMaster(role,index));
  const data = {};
  for (const size of sizes) {
    const frames = master.map(img=>resizeIllustrated(img,size));
    const retina = master.map(img=>resizeIllustrated(img,size*2));
    const dir = `${size}x${size}`;
    const cursors = frames.map(frame=>cur(size,role,frame));
    const animation = ani(cursors);
    put(`${windows}/${dir}/${role.name}.cur`,cursors[0]);
    put(`${windows}/${dir}/${role.name}.ani`,animation);
    write(payload,`${dir}/${role.name}.ani`,animation);
    data[size] = {frames, retina, hot:hotspot(role,size),
      png:png(size,size*frames.length,Buffer.concat(frames)).toString('base64'),
      still:png(size,size,frames[0]).toString('base64')};
    if (size===64 && role.id === 'normal') frames.forEach((frame,i)=>write(payload,`preview/01_normal_f${i}.png`,png(size,size,frame)));
  }
  put(`${linux}/cursors/${role.xcursor}`,xcursor(role,sizes.map(size=>[size,data[size].frames])));
  return {role,data};
});

for (const size of sizes) {
  const dir = `${size}x${size}`;
  const prefix = `%10%\\Cursors\\GeminiYemao_Illustrated_${size}\\`;
  const scheme = registryOrder.map(key=>`${prefix}${roles.find(role=>role.registry===key).name}.ani`).join(',');
  put(`${windows}/${dir}/install_${dir}.inf`,[
    '[Version]','Signature="$CHICAGO$"','[DefaultInstall]','CopyFiles=Scheme.Cursors','AddReg=Scheme.Reg',
    '[DestinationDirs]',`Scheme.Cursors=10,"Cursors\\GeminiYemao_Illustrated_${size}"`,'[Scheme.Reg]',
    `HKCU,"Control Panel\\Cursors\\Schemes","Gemini Yemao Illustrated (${dir})",0x00020000,"${scheme}"`,
    '[Scheme.Cursors]', ...roles.map(role=>`${role.name}.ani`),'',
  ].join('\r\n'));
  put(`macOS_Mousecape/GeminiYemao_Illustrated_${size}px.cape`,cape(size,assets.map(({role,data})=>[role,data[size].frames,data[size].retina])));
}

put(`${linux}/index.theme`,'[Icon Theme]\nName=GeminiYemao-Illustrated\nComment=Gemini Yemao illustrated animated cursors\nInherits=default\n');
const previewData = assets.map(({role,data})=>({label:role.label,id:role.id,
  data:Object.fromEntries(sizes.map(size=>{
    const {hot,png,still} = data[size];
    return [size,{hot,png,still}];
  })),
}));
const template = readFileSync(join(here,'preview.html'),'utf8');
put('preview.html',template.replace('/* DATA */ []',JSON.stringify(previewData)));
for (const file of ['install_linux.sh','uninstall_linux.sh']) {
  put(`Linux_Xcursor/${file}`,readFileSync(join(here,file),'utf8').replaceAll('\r\n','\n'));
}
put('macOS_Mousecape/install_macos.command',readFileSync(join(here,'install_macos.command'),'utf8').replaceAll('\r\n','\n'));
for (const file of ['art.mjs','formats.mjs','renderer.mjs','portrait.png','portrait-prompt.txt','package.json','package-lock.json','build.mjs','preview.html','install_linux.sh','uninstall_linux.sh','install_macos.command','GeminiYemaoSetup.cs','build-windows.ps1']) {
  mkdirSync(join(output,'src'),{recursive:true});
  copyFileSync(join(here,file),join(output,'src',file));
}
for (const file of ['README.md','LICENSE-upstream.txt']) copyFileSync(join(here,file),join(output,file));
