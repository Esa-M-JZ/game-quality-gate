// Standalone reproductions; creates and removes only its own temporary test copy.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {main} from './check-project.mjs';
const known=['empty-awards-credit','repeat-replays-effect','restart-keeps-particles','missing-asset','cloned-cards'];
const name=process.argv[2];if(!known.includes(name)){console.error('Choose: '+known.join(', '));process.exitCode=2}
else {
 const here=path.dirname(fileURLToPath(import.meta.url)),dir=fs.mkdtempSync(path.join(os.tmpdir(),'gqg-case-'));
 try{
  fs.cpSync(path.join(here,'../examples/tide-lights'),dir,{recursive:true});
  const manifest=path.join(dir,'game-spec.json'),s=JSON.parse(fs.readFileSync(manifest,'utf8'));
  if(name==='missing-asset')fs.unlinkSync(path.join(dir,'app.js'));
  else if(name==='cloned-cards'){const values=s.cards.records[0].values;s.cards.records.forEach(c=>c.values=values);fs.writeFileSync(manifest,JSON.stringify(s));}
  else fs.copyFileSync(path.join(here,'../test/fixtures',name+'.json'),path.join(dir,s.trace));
  process.exitCode=main([dir,...process.argv.slice(3)]);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
