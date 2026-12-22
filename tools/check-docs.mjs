import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// Every local link in the project's own Markdown files must point at an existing file inside the project.
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const DIRS=['docs','skill','src','web','desktop','apps','packages','plugins','workshop','demos'];
const SKIP=new Set(['node_modules','dist','licenses']);   // installed packages, build output, third-party licence texts
export function checkDocs() {
  const files=fs.readdirSync(ROOT).filter(name=>name.endsWith('.md'));
  const walk=dir=>{for(const e of fs.readdirSync(path.join(ROOT,dir),{withFileTypes:true})){
    if(SKIP.has(e.name))continue;
    const name=dir+'/'+e.name;
    if(e.isDirectory())walk(name);else if(e.name.endsWith('.md'))files.push(name);
  }};DIRS.forEach(walk);
  const errors=[];
  for(const file of files)for(const match of fs.readFileSync(path.join(ROOT,file),'utf8').matchAll(/\]\(([^)]+)\)/g)) {
    const value=match[1].replace(/^<|>$/g,'');if(value.includes('://')||value.startsWith('#'))continue;
    const target=path.resolve(ROOT,path.dirname(file),value.split('#')[0]);
    if(!target.startsWith(ROOT+path.sep)||!fs.existsSync(target))errors.push(file+': missing/escaped link '+value);
  }
  return errors;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const errors=checkDocs();if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}else console.log('Documentation links: valid.');
}
