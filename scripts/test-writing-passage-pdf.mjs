// Real Chromium, temporary browser profile, local-only. Exercises the selected Word/Sentence/Paragraph A4 worksheet.
// Run: node scripts/test-writing-passage-pdf.mjs   (CHROME_PATH optional; PDF_DIR optional to keep sample PDFs)
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const executable = process.env.CHROME_PATH || (process.platform === 'darwin'
  ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  : process.platform === 'win32' ? path.join(process.env.PROGRAMFILES || 'C:\\Program Files','Google','Chrome','Application','chrome.exe') : 'chromium');
const types = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.woff2':'font/woff2','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'};
const server = createServer(async (req,res) => {
  try {
    const name = path.resolve(root,'.'+decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
    if (!name.startsWith(path.resolve(root)+path.sep)) throw Error();
    const bytes = await readFile(name);
    res.writeHead(200, {'Content-Type':types[path.extname(name)] || 'application/octet-stream'});res.end(bytes);
  } catch { res.writeHead(404);res.end(); }
});
await new Promise((ok,fail) => {server.once('error',fail);server.listen(0,'127.0.0.1',ok)});
const origin = 'http://127.0.0.1:'+server.address().port;
const profile = await mkdtemp(path.join(os.tmpdir(),'writing-qa-'));
const chrome=spawn(executable,['--headless','--disable-background-networking','--disable-gpu','--remote-debugging-pipe','--user-data-dir='+profile],{stdio:['ignore','ignore','ignore','pipe','pipe']});
let sequence=0, carry=Buffer.alloc(0), fatal;
const pending=new Map(), errors=[], missing=[];
function rejectPending(error){fatal=error;for(const p of pending.values())p.reject(error);pending.clear();}
chrome.once('error',rejectPending);chrome.once('exit',code=>rejectPending(Error('Chromium exited ('+code+'). Set CHROME_PATH if needed.')));
chrome.stdio[4].on('data',data=>{
  carry=Buffer.concat([carry,data]);let i;
  while ((i=carry.indexOf(0))>=0) {
    const message=JSON.parse(carry.subarray(0,i).toString());carry=carry.subarray(i+1);
    if(message.id){
      const p=pending.get(message.id);if(!p)continue;pending.delete(message.id);
      if(message.error)p.reject(Error(message.error.message));else p.resolve(message.result);
    }else if(message.method==='Runtime.exceptionThrown')errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
    else if(message.method==='Network.responseReceived'){
      const r=message.params.response;if(r.url.startsWith(origin+'/')&&r.status>=400&&!r.url.endsWith('/favicon.ico'))missing.push(r.url+' ('+r.status+')');
    }
  }
});
const call=(method,params={},sessionId)=>new Promise((resolve,reject)=>{
  if(fatal)return reject(fatal);const id=++sequence;pending.set(id,{resolve,reject});
  chrome.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');
});
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const timer=setTimeout(()=>{rejectPending(Error('Writing QA timed out'));chrome.kill()},140000);
try{
  const {targetId}=await call('Target.createTarget',{url:'about:blank'});
  const {sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});
  const c=(method,params={})=>call(method,params,sessionId);
  const evaluate=async expression=>{
    const r=await c('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
    if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;
  };
  async function wait(expression){
    for(let i=0;i<120;i++){
      try{if(await evaluate(expression))return}catch(e){if(!/context|navigate/i.test(String(e)))throw e}
      await delay(40);
    }throw Error('Timed out waiting for '+expression);
  }
  const js=fn=>evaluate('('+fn.toString()+')()');
  await c('Runtime.enable');await c('Page.enable');await c('Network.enable');
  await c('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
  await c('Network.setBlockedURLs',{urls:['https://*']});


 const savePDF=async(name,count)=>{
  const result=await c('Page.printToPDF',{printBackground:false,preferCSSPageSize:true,displayHeaderFooter:false});const bytes=Buffer.from(result.data,'base64');
  const pdf=bytes.toString('latin1');assert(pdf.startsWith('%PDF-'));const pages=pdf.match(/\/Type\s*\/Page\b/g);assert.equal(pages?.length,count,name+' printed page count');
  for(const b of pdf.matchAll(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)/g))assert(Math.abs(+b[1]-595)<1&&Math.abs(+b[2]-842)<1,name+' not A4');
  if(process.env.PDF_DIR)await writeFile(path.join(process.env.PDF_DIR,'npw-'+name+'.pdf'),bytes);
 };
 await c('Page.navigate',{url:origin+'/practice.html#name'});await wait('document.readyState==="complete"&&document.querySelector("#nw-text-top-worksheet")');
 await js(async()=>{await document.fonts.ready;const {textLessons}=await import('./js/writing-text-lessons.js'),{planTextLines}=await import('./js/writing-text-sheet.js');window._npwOpen=(await import('./js/writing-passage-worksheet.js')).openPassageWorksheet;
  const kind=r=>r.kind==='paragraph'?'paragraph':r.kind==='short'||r.kind==='long'?'sentence':'word';const items=await Promise.all(textLessons.map(async r=>({...r,k:kind(r),lines:await planTextLines(r.text,kind(r))})));
  const max=k=>items.filter(x=>x.kind===k).sort((a,b)=>b.lines.length-a.lines.length||b.text.length-a.text.length)[0],small=k=>items.filter(x=>x.kind===k).sort((a,b)=>a.lines.length-b.lines.length||a.text.length-b.text.length)[0];
  window._npwCases=[small('basic'),max('difficult'),small('short'),max('long'),small('paragraph'),max('paragraph')];
  window.print=()=>{window._npwRequested=true};
 });
 // Real assignment, not the previous single-letter/single-name worksheet.
 await wait('!document.querySelector("#nw-text-top-worksheet").disabled');
 await js(()=>document.querySelector('#nw-text-top-worksheet').click());await wait('document.querySelector("#nw-passage-worksheet")?.open');await js(()=>document.querySelector('#nw-passage-sheet-close').click());await wait('!document.querySelector("#nw-passage-worksheet")');
 for(let i=0;i<6;i++){
  const name=['basic-word','difficult-word','short-sentence','long-sentence','short-paragraph','long-paragraph'][i];
  const input=await evaluate('window._npwCases['+i+']');assert(input?.text); const lines=input.lines;
  await evaluate('window._npwOpen({id:'+JSON.stringify(input.id)+',kind:'+JSON.stringify(input.k)+',text:'+JSON.stringify(input.text)+',english:'+JSON.stringify(input.meaning)+',roman:'+JSON.stringify(input.reading)+',focus:'+JSON.stringify(input.focus)+',lines:window._npwCases['+i+'].lines})');await wait('document.querySelector("#nw-passage-worksheet")?.open');
  const measured=await js(()=>{
   const d=document.querySelector('#nw-passage-worksheet'),pages=[...d.querySelectorAll('.npw-page')],rows=[...d.querySelectorAll('.npw-pair[data-line-index]')];
   const models=rows.map(r=>r.querySelector('.npw-model text')?.textContent||''),traces=rows.map(r=>r.querySelector('.npw-trace text')?.textContent||'');
   const frames=pages.map(p=>{const m=p.querySelector('.npw-main'),b=m.getBoundingClientRect(),last=m.lastElementChild;return {overflow:m.scrollHeight-m.clientHeight,residual:(b.bottom-last.getBoundingClientRect().bottom)/(b.height/m.clientHeight),rown:p.querySelectorAll('.npw-blank-row').length};});
   const glyphWidth=rows.flatMap(r=>['.npw-model','.npw-trace'].map(s=>{const svg=r.querySelector(s+' svg'),glyph=svg.querySelector('text');if(!glyph)return 0;const b=glyph.getBBox(),v=svg.viewBox.baseVal;return Math.max(0,v.x-b.x,b.x+b.width-v.x-v.width,v.y-b.y,b.y+b.height-v.y-v.height);}));
   return{count:pages.length,models,traces,frames,glyphWidth,copies:d.querySelectorAll('.npw-blank-row').length,fonts:document.fonts.status};
  });
  assert.deepEqual(measured.models,lines.map(x=>x.text),name+' full model text');assert.deepEqual(measured.traces,measured.models,name+' identical full trace text');
  assert(measured.copies>=Math.max(input.k==='word'?4:3,Math.ceil(lines.length/2)),name+' enough copy rows');
  assert(measured.frames.every(x=>x.overflow<=1),name+' overflow '+JSON.stringify(measured.frames));
  assert(Math.max(...measured.glyphWidth)<=1.5,name+' shaped glyph clipping: '+measured.glyphWidth);
  await js(()=>{window._npwRequested=false;document.querySelector('#nw-passage-sheet-print').click()});
  await wait('window._npwRequested&&document.body.dataset.nwPassagePrint==="true"');
  await savePDF(name,measured.count);
  await js(()=>{window.dispatchEvent(new Event('afterprint'));document.querySelector('#nw-passage-sheet-close').click()});await wait('!document.querySelector("#nw-passage-worksheet")&&!document.querySelector("#nw-passage-sheet-print-host")');
  console.log('PASS',name,input.id,lines.length+' shaped lines,',measured.copies+' full-width copy rows,',measured.count+' A4 page(s)',JSON.stringify(measured.frames));
 }
 await c('Page.navigate',{url:origin+'/practice.html#char='+encodeURIComponent('ह')});await wait('document.querySelector("#stroke-char-title")?.textContent==="ह"&&document.querySelector("#nw-print-letter")');await js(()=>{window._letterPrint=false;window.print=()=>{window._letterPrint=true};document.querySelector('#nw-print-letter').click()});await wait('window._letterPrint&&document.body.classList.contains("nw-printing-letter")');await savePDF('original-ha',1);console.log('PASS alphabet worksheet remains 1 A4 page');
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
} finally {
  clearTimeout(timer);if(chrome.exitCode===null && !chrome.signalCode){const exited=new Promise(ok=>chrome.once('close',ok));chrome.kill();await Promise.race([exited,delay(1500)])}
  server.closeAllConnections();await new Promise(ok=>server.close(ok));await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:80});
}
