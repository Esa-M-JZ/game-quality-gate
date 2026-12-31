import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {inspect} from '../scripts/check-project.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)),good=path.join(root,'examples/tide-lights');
const file=(p)=>JSON.parse(fs.readFileSync(p,'utf8'));
function cmd(script,...args){return spawnSync(process.execPath,[path.join(root,'scripts',script),...args],{encoding:'utf8'})}
function withCopy(fn){const d=fs.mkdtempSync(path.join(os.tmpdir(),'gqg-test-'));try{fs.cpSync(good,d,{recursive:true});return fn(d)}finally{fs.rmSync(d,{recursive:true,force:true})}}
function alter(d,key,fn){const p=path.join(d,key),obj=file(p);fn(obj);fs.writeFileSync(p,JSON.stringify(obj))}
const has=(r,level,code)=>r.checks.some(x=>x.level===level&&x.code===code);
test('passing contracts do not assert release readiness',()=>{const r=cmd('check-project.mjs',good,'--json');assert.equal(r.status,0);assert.equal(JSON.parse(r.stdout).result,'WARN');assert.ok(has(JSON.parse(r.stdout),'PASS','TRACE_CONTRACT'));assert.ok(has(JSON.parse(r.stdout),'WARN','MANUAL_GATE'))});
test('recorded snapshot comes from the reducer used by the page',()=>{const {advance,fresh}=createRequire(import.meta.url)(path.join(good,'model.js'));let s=fresh();for(const row of file(path.join(good,'evidence/trace.json')).steps){s=advance(s,row.action);assert.deepEqual(s,row.state)}});
for(const [scenario,id,level] of [['empty-awards-credit','EMPTY_TAP','FAIL'],['repeat-replays-effect','REPEAT_TAP','FAIL'],['restart-keeps-particles','RESET_RESIDUE','FAIL'],['missing-asset','RESOURCE','FAIL'],['cloned-cards','CARD_CLONE','WARN']]){
 test(scenario,()=>{const r=cmd('run-case.mjs',scenario,'--json');assert.equal(r.status,level==='FAIL'?1:0);assert.ok(has(JSON.parse(r.stdout),level,id))})
}
test('rejects claims from another build',()=>withCopy(d=>{alter(d,'evidence/trace.json',x=>x.build='other-build');assert.ok(has(inspect(d),'FAIL','TRACE_HEADER'))}));
test('tap-only cannot require long press',()=>withCopy(d=>{alter(d,'game-spec.json',x=>x.platform.inputs.push('hold'));assert.ok(has(inspect(d),'FAIL','INPUT_CONTRACT'))}));
test('offline manifest rejects explicit external assets without fetching',()=>withCopy(d=>{fs.appendFileSync(path.join(d,'index.html'),'<img src="https://invalid.example/test.png">');assert.ok(has(inspect(d),'FAIL','REMOTE_RESOURCE'))}));
test('malformed trace fails without an exception',()=>withCopy(d=>{fs.writeFileSync(path.join(d,'evidence/trace.json'),'{');assert.ok(has(inspect(d),'FAIL','TRACE_READ'))}));
test('a trace is required, not just a screenshot or a file name',()=>withCopy(d=>{alter(d,'game-spec.json',x=>x.trace='missing.json');assert.ok(has(inspect(d),'FAIL','TRACE_READ'))}));
test('rejects malformed snapshot / duplicate IDs',()=>withCopy(d=>{alter(d,'evidence/trace.json',x=>x.steps[2].state.ids=['pearl','pearl']);assert.ok(has(inspect(d),'FAIL','TRACE_STEP'))}));
test('six-axis scores are bounded',()=>withCopy(d=>{alter(d,'game-spec.json',x=>x.cards.records[0].values[0]=105);assert.ok(has(inspect(d),'FAIL','CARD_SCHEMA'))}));
test('unlisted local resource is a warning',()=>withCopy(d=>{alter(d,'game-spec.json',x=>x.assets=['model.js','app.js']);assert.ok(has(inspect(d),'WARN','UNLISTED_ASSET'))}));
test('missing repeat coverage blocks even when other steps are valid',()=>withCopy(d=>{alter(d,'evidence/trace.json',x=>x.steps.splice(3,1));assert.ok(has(inspect(d),'FAIL','TRACE_COVERAGE'))}));
test('arguments and nonproject exit codes are distinct',()=>{assert.equal(cmd('check-project.mjs').status,2);assert.equal(cmd('check-project.mjs',path.join(good,'missing-folder')).status,1)});

test('plain HTML without adapter or manifest is unassessed, never passed',()=>withCopy(d=>{fs.unlinkSync(path.join(d,'game-spec.json'));const r=inspect(d);assert.equal(r.result,'WARN');assert.ok(has(r,'WARN','UNASSESSED'));assert.equal(r.checks.some(c=>c.level==='PASS'),false)}));
test('explicitly missing adapter does not pass runtime checks',()=>withCopy(d=>{alter(d,'game-spec.json',s=>s.trace=null);const r=inspect(d);assert.ok(has(r,'WARN','UNASSESSED'));assert.equal(has(r,'PASS','TRACE_CONTRACT'),false)}));

test('CLI invoked via npm-style symlink actually emits the report',()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'gqg-bin-'));try{const link=path.join(dir,'game-quality-gate.mjs');fs.symlinkSync(path.join(root,'scripts/check-project.mjs'),link,'file');const r=spawnSync(process.execPath,[link,good,'--json'],{encoding:'utf8'});assert.equal(r.status,0);assert.ok(has(JSON.parse(r.stdout),'PASS','TRACE_CONTRACT'))}finally{fs.rmSync(dir,{recursive:true,force:true})}});

test('malformed card table fails even when no trace is declared',()=>withCopy(d=>{alter(d,'game-spec.json',x=>{x.trace=null;x.cards={axes:['one'],records:[]}});const r=inspect(d);assert.equal(r.result,'FAIL');assert.ok(has(r,'FAIL','CARD_SCHEMA'));assert.ok(has(r,'WARN','UNASSESSED'));assert.equal(has(r,'PASS','TRACE_CONTRACT'),false)}));
test('valid card table is checked independently of runtime adapter',()=>withCopy(d=>{alter(d,'game-spec.json',x=>{x.trace=null});const r=inspect(d);assert.equal(r.result,'WARN');assert.ok(has(r,'PASS','CARD_DATA'));assert.ok(has(r,'WARN','UNASSESSED'));assert.equal(has(r,'PASS','TRACE_CONTRACT'),false)}));
test('partial profile duplication reports actual distinct count',()=>withCopy(d=>{alter(d,'game-spec.json',x=>{x.cards.records[1].values=x.cards.records[0].values});const r=inspect(d);const row=r.checks.find(c=>c.code==='CARD_DATA');assert.ok(row?.detail.includes('3 records / 2 distinct profiles'));assert.equal(has(r,'WARN','CARD_CLONE'),false)}));
