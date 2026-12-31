#!/usr/bin/env node
// Read data, not project code. No imports from the project under review.
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual as eq} from 'node:util';

const dict = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const nonempty = x => typeof x === 'string' && !!x.trim();
const unique = x => Array.isArray(x) && x.every(nonempty) && new Set(x).size===x.length;
const sorted = a => [...a].sort();
const maxText = 2*1024*1024;
const enumInputs=['tap','keyboard','drag','hold','swipe'];
function safePath(root,relative){
  if(!nonempty(relative) || relative.length>500 || /[\\%?#:\x00-\x1f]/.test(relative) ||
     relative.startsWith('/') || relative.split('/').includes('..')) throw Error('use a plain project-relative path, without .. or URL syntax');
  const name=fs.realpathSync(path.resolve(root,relative));
  const rel=path.relative(root,name);
  if(rel.startsWith('..'+path.sep)||rel==='..'||path.isAbsolute(rel))throw Error('outside project');
  if(!fs.statSync(name).isFile())throw Error('not a file');
  return name;
}
function bytes(f){if(fs.statSync(f).size>maxText)throw Error('text input exceeds 2 MiB');return fs.readFileSync(f,'utf8')}
function err(e){return e.code||e.message}
export function inspect(folder){
  const rows=[]; const note=(level,code,detail)=>rows.push({level,code,detail});
  const fail=(c,d)=>note('FAIL',c,d), warn=(c,d)=>note('WARN',c,d), pass=(c,d)=>note('PASS',c,d);
  let root,spec;
  const finish=()=>({format:1,build:typeof spec?.build==='string'?spec.build:null,
    result:rows.some(r=>r.level==='FAIL')?'FAIL':rows.some(r=>r.level==='WARN')?'WARN':'PASS',checks:rows});
  try{root=fs.realpathSync(folder);spec=JSON.parse(bytes(safePath(root,'game-spec.json')))}
  catch(e){if(root&&e.code==='ENOENT'&&fs.existsSync(path.join(root,'index.html'))){warn('UNASSESSED','HTML present but no game-spec.json: no inputs, assets or runtime behavior were verified.');return finish()}fail('SPEC_READ',err(e));return finish()}
  if(!dict(spec)||spec.schema!==1||!nonempty(spec.build)||!nonempty(spec.title)||
    !dict(spec.platform)||!['web','tap-card'].includes(spec.platform.id)||
    typeof spec.platform.offline!=='boolean'||!unique(spec.platform.inputs)||!spec.platform.inputs.length||
    !spec.platform.inputs.every(k=>enumInputs.includes(k))||!nonempty(spec.entry)||!unique(spec.assets)||
    !unique(spec.targets)||!spec.targets.length||!(spec.trace===null||nonempty(spec.trace))){
    fail('SCHEMA','Require schema 1, build/title, platform enum + inputs/offline, entry, assets, unique targets and trace. See contract.');return finish()
  }
  pass('SCHEMA','Manifest and target IDs are well formed.');
  if(spec.platform.id==='tap-card'&&!eq(spec.platform.inputs,['tap']))fail('INPUT_CONTRACT','tap-card requires exactly ["tap"]; do not require drag or hold.');
  else pass('INPUT_CONTRACT',spec.platform.id+': '+spec.platform.inputs.join(', '));
  const resource=(p,context)=>{try{return safePath(root,p)}catch(e){fail('RESOURCE',context+' '+JSON.stringify(p)+': '+err(e));return null}};
  const entry=resource(spec.entry,'entry'),seen=new Set();
  if(entry&&!/\.html?$/i.test(entry))fail('ENTRY_TYPE','Entry must be a local HTML file.');
  for(const a of spec.assets){const f=resource(a,'declared asset');if(f)seen.add(f)}
  // Narrow traversal: literal HTML attributes and CSS url(). Dynamic imports/fetch are not a proof of full offline support.
  let parsed=0;
  const scan=(from,ref)=>{
    ref=ref.trim();if(!ref||ref[0]==='#'||/^data:/i.test(ref))return;
    if(/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(ref)){
      (spec.platform.offline?fail:warn)('REMOTE_RESOURCE','Remote/dynamic URL found in '+path.relative(root,from));return
    }
    const literal=ref.split(/[?#]/)[0];if(!literal)return;
    if(literal.startsWith('/')||/[\\%\x00-\x1f]/.test(literal)){fail('RESOURCE_PATH','Root-relative, escaped, or nonportable path in '+path.relative(root,from)+': '+literal);return}
    const rel=path.relative(root,path.resolve(path.dirname(from),literal)).split(path.sep).join('/');
    const f=resource(rel,'reference from '+path.relative(root,from));if(f&&!seen.has(f)&&f!==entry)warn('UNLISTED_ASSET',rel+' is referenced but not listed in assets.')
  };
  try{
    if(entry){
      const html=bytes(entry).replace(/<!--[\s\S]*?-->/g,'');
      const attr=(t,k)=>t.match(new RegExp('(?:^|\\s)'+k+'\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))','i'))?.slice(1).find(v=>v!==undefined);
      for(const [t,tag] of html.matchAll(/<(script|img|link|source|audio|video|iframe)\b[^>]*>/gi)){
        const key=tag.toLowerCase()==='link'?'href':'src';const v=attr(t,key);if(v!==undefined){scan(entry,v);parsed++}
      }
    }
    for(const f of seen)if(/\.css$/i.test(f))for(const m of bytes(f).matchAll(/url\(\s*["']?([^)"']+)["']?\s*\)/gi)){scan(f,m[1]);parsed++}
    if(!rows.some(r=>['RESOURCE','RESOURCE_PATH','REMOTE_RESOURCE','ENTRY_TYPE'].includes(r.code)))pass('LOCAL_ASSETS',seen.size+' declared file(s); '+parsed+' literal references checked.');
  }catch(e){fail('RESOURCE_SCAN',err(e))}
  if(spec.cards!==undefined){
    const c=spec.cards;
    if(!dict(c)||!unique(c.axes)||c.axes.length!==6||!Array.isArray(c.records)||!c.records.length||
      !unique(c.records.map(x=>x?.id))||!c.records.every(r=>nonempty(r.tier)&&Array.isArray(r.values)&&r.values.length===6&&r.values.every(x=>Number.isFinite(x)&&x>=0&&x<=100)))
      fail('CARD_SCHEMA','Each uniquely identified card needs tier and six 0..100 scores on six named axes.');
    else {
      const distinct=new Set(c.records.map(r=>r.values.join(','))).size;
      const summary=c.records.length+' records / '+distinct+' distinct profiles';
      if(c.records.length>1&&distinct===1)
        warn('CARD_CLONE',summary+'. All profiles are identical. Verify axes come from item data, not an animation preset.');
      else pass('CARD_DATA',summary+'; appearance and animation not verified.');
    }
  }
  let trace;
  if(spec.trace===null){warn('UNASSESSED','No trace adapter declared: runtime behavior was NOT tested. Do not treat static checks as a game pass.');return finish()}
  try{trace=JSON.parse(bytes(safePath(root,spec.trace)))}catch(e){fail('TRACE_READ',err(e));return finish()}
  const stateOK=s=>dict(s)&&unique(s.ids)&&s.ids.every(x=>spec.targets.includes(x))&&typeof s.complete==='boolean'&&
    Number.isInteger(s.pendingEffects)&&s.pendingEffects>=0&&s.pendingEffects<=10000;
  if(!dict(trace)||trace.schema!==1||trace.build!==spec.build||!['model','browser','device'].includes(trace.source)||
     !Array.isArray(trace.steps)||trace.steps.length<1||trace.steps.length>10000){
    fail('TRACE_HEADER','Require matching build/schema, declared source and 1–10000 steps.');return finish()
  }
  let prev=null, clock=-1;const coverage=new Set();
  for(const [i,step] of trace.steps.entries()){
    const id=i+': ';
    if(!dict(step)||!Number.isFinite(step.t)||step.t<0||step.t<clock||!dict(step.action)||!stateOK(step.state)){
      fail('TRACE_STEP',id+'invalid timestamp, action, snapshot or target IDs');break
    }
    clock=step.t;const {type,target}=step.action,s=step.state;
    if(i===0&&type!=='start'){fail('TRACE_START','First action must be start.');break}
    const baseline=!s.ids.length&&!s.complete&&!s.pendingEffects;
    const conserved=prev&&eq(sorted(s.ids),sorted(prev.ids));
    if(type==='start'){if(i!==0||!baseline)fail('BASELINE',id+'start must be first, empty and settled');}
    else if(type==='tap'){
      if(target===null){coverage.add('miss');if(!conserved||s.pendingEffects!==prev.pendingEffects)fail('EMPTY_TAP',id+'empty target changed state/effects')}
      else if(!spec.targets.includes(target)){fail('UNKNOWN_TARGET',id+'target not in manifest')}
      else if(prev.ids.includes(target)){coverage.add('repeat');if(!conserved||s.pendingEffects!==prev.pendingEffects)fail('REPEAT_TAP',id+'repeat altered state/effects')}
      else {coverage.add('hit');if(!eq(sorted(s.ids),sorted([...prev.ids,target])))fail('TARGET_SCOPE',id+'only the tapped new target may be credited')}
    }else if(type==='settle'){if(!conserved||s.pendingEffects!==0)fail('SETTLE',id+'settling must preserve IDs and clear pending effects')}
    else if(type==='restart'){
      if(prev.ids.length)coverage.add('restart');if(!baseline)fail('RESET_RESIDUE',id+'restart must clear targets, completion and pending effects')
    }else fail('UNKNOWN_ACTION',id+'unsupported action '+String(type).slice(0,60));
    if(s.complete!==(s.ids.length===spec.targets.length))fail('COMPLETION',id+'completion must match unique target count.');
    if(s.complete)coverage.add('finish');prev=s;
  }
  for(const c of ['miss','hit','repeat','finish','restart'])if(!coverage.has(c))fail('TRACE_COVERAGE','Not exercised: '+c);
  if(!rows.some(r=>r.level==='FAIL'&&!['RESOURCE','RESOURCE_PATH','REMOTE_RESOURCE','INPUT_CONTRACT','ENTRY_TYPE','RESOURCE_SCAN','CARD_SCHEMA'].includes(r.code)))
    pass('TRACE_CONTRACT',trace.steps.length+' '+trace.source+' snapshots; miss/hit/repeat/finish/restart covered.');
  if(trace.source==='model')warn('MANUAL_GATE','Model replay only. Device feel, rendering, actual offline load and platform review are unverified.');
  else warn('MANUAL_GATE','Self-declared '+trace.source+' trace: check its capture against this build. It is not proof of feel or platform approval.');
  return finish()
}
export function main(args){
  const json=args.includes('--json');const positional=args.filter(x=>x!=='--json');
  if(positional.length!==1||positional[0].startsWith('-')){
    console.error('Usage: node scripts/check-project.mjs <project-folder> [--json]');return 2
  }
  const r=inspect(positional[0]);if(json)console.log(JSON.stringify(r,null,2));
  else{for(const v of r.checks)console.log(v.level+' '+v.code+' | '+v.detail);console.log('RESULT '+r.result)}
  return r.result==='FAIL'?1:0
}
if(process.argv[1]&&pathToFileURL(fs.realpathSync(process.argv[1])).href===import.meta.url)process.exitCode=main(process.argv.slice(2));
