// OPTIONAL. Requires a separately installed and already approved Playwright + Chromium.
const fs=require('node:fs');const path=require('node:path');const {pathToFileURL}=require('node:url');const assert=require('node:assert/strict');
let chromium;try{({chromium}=require('playwright'))}catch{console.error('Optional: run with an existing approved Playwright runtime. Nothing was installed.');process.exit(2)}
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
try{const url=pathToFileURL(path.join(__dirname,'../examples/tide-lights/index.html')).href;
 for(const width of [360,390,430]){
  const ctx=await browser.newContext({viewport:{width,height:800},hasTouch:true,isMobile:true,reducedMotion:'reduce'});await ctx.setOffline(true);
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>errors.push(r.url()));await page.goto(url);
  const c=()=>page.locator('#count').innerText(),pearl=page.getByRole('button',{name:'点亮珠母'}),amber=page.getByRole('button',{name:'点亮琥珀'}),jade=page.getByRole('button',{name:'点亮青玉'});
  assert.equal(await c(),'0 / 3');const pool=page.locator('#pool'),box=await pool.boundingBox();await pool.tap({position:{x:box.width*.50,y:box.height*.36}});assert.equal(await c(),'0 / 3');
  await pearl.tap();await pearl.tap();assert.equal(await c(),'1 / 3');await amber.tap();await jade.tap();assert.equal(await c(),'3 / 3');
  await page.getByRole('button',{name:/重开潮池/}).tap();await page.waitForTimeout(320);
  assert.equal(await c(),'0 / 3');assert.equal(await page.locator('#pool button.lit').count(),0);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.deepEqual(errors,[]);console.log('PASS chromium offline '+width+'px: empty → repeat → completion → restart; no page error or horizontal overflow');await ctx.close()
 }
}finally{await browser.close()}})().catch(e=>{console.error(String(e));process.exitCode=1});
