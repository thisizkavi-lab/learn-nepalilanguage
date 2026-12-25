// Offline real-browser regression for the Writing section (Node >=20, Chrome/Chromium).
// Run: CHROME_PATH=/path/to/chrome node scripts/test-writing-workspace.mjs
// Otherwise tries standard macOS/Windows Chrome or "chromium" on PATH.
// Runs its own ephemeral localhost server and a fresh, disposable browser profile.
// Validates attributed page URLs and visible paths, *not* pedagogical correctness or remote PDF uptime.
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
const timer=setTimeout(()=>{rejectPending(Error('Writing QA timed out'));chrome.kill()},70000);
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
  await c('Page.navigate',{url:origin+'/practice.html'});
  await wait('document.querySelectorAll("#nw-picker-body .nw-letter").length===13');
  const summary=await js(async()=>{
    const q=s=>document.querySelector(s), need=(v,ctx)=>{if(!v)throw Error(ctx)};
    q('#nw-picker').open=true;
    const models={...(await import('./js/writing-guides-extra.js')).extraGuides,...(await import('./js/writing-guides.js')).verifiedGuides};
    need(!q('#stroke-speak-btn'),'Letter studio has no redundant speech control');
    need([...document.querySelectorAll('.mode-tab-title')].map(n=>n.textContent.trim()).join('|')==='Learn to write|Words & sentences|Writing prompts','three writing stages');
    await document.fonts.load('48px "Nepali Reference"','झ');await document.fonts.ready;
    const {handMasters}=await import('./js/writing-hand-master.js');
    const expected={'अ':5,'अं':6,'क':4,'ज':4,'झ':6};
    need(Object.keys(expected).every(ch=>handMasters[ch]?.strokes.length===expected[ch]),'source-confirmed pilot coverage and counts');
    need(handMasters['अ'].strokes.every((x,i)=>{
      const y=handMasters['अं'].strokes[i];return x.d===y.d&&x.width===y.width;
    }),'adding anusvara must not move the base letter');
    const tap=handMasters['अं'].alternatives?.find(a=>a.stepIndex===5&&a.stroke.kind==='dot')?.stroke;
    need(tap&&Number.isFinite(tap.dot?.x)&&Number.isFinite(tap.dot?.y)&&tap.width>0&&/^M[ -]?[\d.]+[ ,]+[\d.]+$/i.test(tap.d.trim()),'a stationary tap is recorded as an alternative, never an extra compulsory stroke');
    const stage=q('#stroke-studio-svg'),seen=new Set();let reference=0,pilots=0,steps=0;
    // Unlike comparing rectangles, this tests the directed path itself, line
    // width/press diameter and paper-space transform. A visually plausible
    // second drawing at a different origin fails.
    const shapeKey=n=>{
      const m=n.getCTM(),fields=n.tagName==='circle'?['cx','cy','r']:['d','stroke-width'];
      return JSON.stringify([n.tagName,...fields.map(k=>n.getAttribute(k)),m.a,m.b,m.c,m.d,m.e,m.f]);
    };
    const checkGuide=(char,model,index,mode)=>{
      const g=stage.querySelector('[data-hand-guide]'),layer=l=>g?.querySelector('[data-hand-layer="'+l+'"]');
      need(g?.dataset.handGuide===char&&g.dataset.handMode===mode&&Number(g.dataset.handIndex)===index,'pilot stage '+char+' '+mode);
      need(!stage.querySelector('[data-glyph-reference],[data-font-guide],[data-stroke-role="workbook-inset"]'),'mixed targets on practice surface '+char);
      const back=[...(layer('ghost')?.children||[])],past=[...(layer('completed')?.children||[])],act=layer('active')?.firstElementChild,live=layer('direction');
      need(back.length===model.strokes.length&&past.length===index&&act&&!!live&&layer('active').children.length===1,'cumulative layers '+char+' '+index);
      need(back.every((n,i)=>n.dataset.handStroke===String(i))&&past.every((n,i)=>n.dataset.handStroke===String(i)&&shapeKey(n)===shapeKey(back[i])&&getComputedStyle(n).visibility==='visible'&&Number(getComputedStyle(n).opacity)>.2),'previous movements retained '+char+' '+index);
      const ref=back[index];need(act.dataset.handStroke===String(index)&&act.tagName===ref.tagName,'active movement '+char+' '+index);
      if(ref.tagName==='circle'){
        need([...['cx','cy']].every(a=>act.getAttribute(a)===ref.getAttribute(a))&&ref.getAttribute('r')>0&&live.querySelector('[data-mark-cue="tap"]')&&!live.querySelector('[data-direction-arrow]'),'stationary press '+char);
      }else{
        need(shapeKey(act)===shapeKey(ref)&&act.getTotalLength()>0&&live.querySelector('[data-direction-arrow]'),'shared active geometry '+char);
      }
      if(char==='अं'&&index===5){
        need(ref.tagName==='path'&&ref.dataset.handKind==='line','book model shows a small drawn ring; a pen tap is a different convention');
        const last=ref.getBBox(),headline=back[4].getBBox(),start=ref.getPointAtLength(0),end=ref.getPointAtLength(ref.getTotalLength());
        need(Math.hypot(start.x-end.x,start.y-end.y)<Math.min(last.width,last.height)*.2,'closed nasal ring');
        need(last.width>0&&last.height>0&&last.y+last.height<headline.y+.1,'nasal mark is detached above the letter, not an inset');
        need(last.x>headline.x-headline.width*.15&&last.x+last.width<headline.x+headline.width*1.15,'nasal mark aligned with the headline');
      }
      return back.map(shapeKey);
    };
    for(const [group,n] of [['Vowels',13],['Consonants',36]]){
      const groupButton=[...document.querySelectorAll('#nw-picker-tabs button')].find(b=>b.textContent===group);
      groupButton.click();need(document.activeElement?.textContent===group,'group focus '+group);
      const letters=[...document.querySelectorAll('#nw-picker-body .nw-letter')];need(letters.length===n,'inventory '+group);
      for(const b of letters){
        b.click();const char=b.dataset.char,g=handMasters[char],ref=models[char];
        need(!seen.has(char)&&ref?.strokes?.length,'missing or duplicate source '+char);seen.add(char);
        need(q('#stroke-char-title').textContent===char,'title '+char);
        const worksheet=q('#nw-letter-sheet .nw-letter-sheet-page');
        need(worksheet?.dataset.character===char&&worksheet.querySelectorAll('.nw-letter-sheet-cell').length===12,'one selected worksheet '+char);
        need(worksheet.querySelectorAll('[data-guide="trace"]').length===4&&worksheet.querySelectorAll('[data-guide="blank"]').length===7,'worksheet trace to memory '+char);
        need(q('#nw-example-word').textContent.trim()&&!q('#nw-word-example').hidden,'example caption '+char);
        need(worksheet.querySelectorAll('.nw-letter-sheet-word-row').length===4,'four printed word rows '+char);
        need(q('#nw-word-practice-list').children.length>=3,'additional words '+char);
        need(q('#nw-step-strip').children.length===g.strokes.length,'clickable cumulative stroke steps '+char);
        const illustration=q('#nw-example-picture img');
        need(illustration&&illustration.src.endsWith('.svg'),'original example artwork '+char);
        await illustration.decode();need(illustration.naturalWidth===300||illustration.naturalWidth>0,'decoded local artwork '+char);
        const paperPaths=[...worksheet.querySelectorAll('[data-guide="model"] path[stroke-linecap="round"]')];
        need(paperPaths.map(p=>p.getAttribute('d')).join('|')===g.strokes.filter(s=>s.kind==='line').map(s=>s.d).join('|'),'worksheet and animation use same paths '+char);
        const source=q('#nw-source'),actions=q('#nw-guide-actions'),watch=q('#nw-watch');
        need(!stage.querySelector('[data-stroke-role="workbook-inset"]')&&!stage.textContent.includes('Workbook motion'),'detached inset '+char);
        if(!g){
          const glyph=stage.querySelector('path[data-glyph-reference]');
          need(watch.disabled&&source.hidden&&actions.hidden&&q('#nw-trace').getAttribute('aria-pressed')==='true','static-only controls '+char);
          need(glyph?.getBBox().width>0&&glyph.getTotalLength()>0&&!stage.querySelector('[data-direction-path]'),'single static reference '+char);
          need(/printed/i.test(q('#nw-source-note').textContent)&&/not yet available/i.test(q('#nw-source-note').textContent),'honest fallback '+char);
          reference++;continue;
        }
        need(!watch.disabled&&!source.hidden&&!actions.hidden&&source.href===ref.source&&/^https:\/\/learning\.cehrd\.gov\.np\/.*\.pdf#page=[1-9]\d*$/.test(source.href),'source '+char);
        need(q('#nw-prev').disabled,'first step '+char);pilots++;
        for(let i=0;i<g.strokes.length;i++){
          need(q('#nw-instruction').textContent===g.strokes[i].label&&q('#nw-step').textContent.includes((i+1)+' of '+g.strokes.length),'step '+char+' '+(i+1));
          q('#nw-trace').click();const trace=checkGuide(char,g,i,'trace');q('#nw-watch').click();const watch=checkGuide(char,g,i,'watch');
          need(JSON.stringify(trace)===JSON.stringify(watch),'different Watch and Trace master '+char);
          q('#nw-trace').click();
          steps++;if(i<g.strokes.length-1)q('#nw-next').click();
        }
        need(q('#nw-next').disabled,'last step '+char);
      }
    }
    need(Object.keys(models).length===seen.size&&Object.keys(handMasters).length===pilots&&pilots===49&&reference===0,'guide inventory');
    const local=[...document.querySelectorAll('script[src],link[rel="stylesheet"][href],img[src]')].map(el=>el.src||el.href).filter(u=>u.startsWith(location.origin+'/'));
    local.push(new URL('assets/reading/type/noto-sans-devanagari.woff2',location.href).href);
    for(const url of new Set(local)){const r=await fetch(url);need(r.ok&&(await r.arrayBuffer()).byteLength>0,'asset '+url)}
    return {letters:seen.size,pilots,steps,reference,assets:new Set(local).size};
  });
  console.log('PASS all 49 handwriting models, captions, workbook links, picker focus and local assets:',summary);
  assert.deepEqual(await js(()=>{
    document.querySelector('#nw-picker-tabs [data-group="Barakhari"]').click();
    const sel=document.querySelector('#nw-base-label select')||document.querySelector('#nw-picker select');const combos=()=>[...document.querySelectorAll('#nw-picker-body .nw-letter')];
    let ok=true;for(const o of sel.options){sel.value=o.value;sel.dispatchEvent(new Event('change'));const items=combos();ok&&=items.length===12 && items.every(b=>b.textContent.startsWith(o.value));}
    const first=combos().find(b=>b.dataset.char.length>1 && !['अं','अः','क्ष','त्र','ज्ञ'].includes(b.dataset.char));
    if(first){first.click();ok&&=document.querySelector('#nw-watch').disabled&&document.querySelector('#nw-guide-actions').hidden;}
    return [sel.options.length,ok];
  }),[36,true]);console.log('PASS all 432 Barakhari combinations grouped under 36 bases');
  await evaluate('location.hash="#char="+encodeURIComponent("का")');await wait('document.querySelector("#stroke-char-title").textContent==="का"');
  assert.deepEqual(await js(()=>[document.querySelector('#nw-watch').disabled,document.querySelector('#nw-source').hidden]),[true,true]);
  await evaluate('location.hash="#char="+encodeURIComponent("अ")');await wait('document.querySelector("#stroke-char-title").textContent==="अ"');
  // Inspect actual SVG motion, rather than assuming a CSS animation/label is a
  // demonstration. At each sample the moving pen must lie on the drawn endpoint.
  const motion=await js(async()=>{
    const q=s=>document.querySelector(s),wait=ms=>new Promise(ok=>setTimeout(ok,ms));
    q('#nw-watch').click();q('#nw-replay').click();
    function sample(){
      const g=q('#stroke-studio-svg [data-hand-guide]'),p=g?.querySelector('[data-hand-layer="active"] path'),tip=g?.querySelector('[data-pen-tip="line"]');
      if(!p||!tip)throw Error('animated line and moving pen must be present');
      const len=p.getTotalLength(),head=len-Number(p.getAttribute('stroke-dashoffset')),at=p.getPointAtLength(head);
      return {head,x:Number(tip.getAttribute('cx')),y:Number(tip.getAttribute('cy')),error:Math.hypot(at.x-tip.getAttribute('cx'),at.y-tip.getAttribute('cy'))};
    }
    await wait(75);const a=sample();await wait(115);const b=sample();
    const advanced=b.head>a.head&&Math.hypot(b.x-a.x,b.y-a.y)>.1;
    q('#nw-next').click();const next=q('#nw-step').textContent;
    q('#nw-replay').click();const same=q('#nw-step').textContent===next&&q('#stroke-studio-svg [data-hand-layer="completed"]').children.length===1;
    q('#nw-prev').click();return [advanced,a.error<.2&&b.error<.2,same];
  });assert.deepEqual(motion,[true,true,true]);
  console.log('PASS measured moving tip, mask endpoint, Next, Replay and cumulative prior ink');
  const played=await js(async()=>{
    const q=s=>document.querySelector(s), labels=[],el=q('#nw-step'), button=q('#nw-play-all');
    const remember=()=>{const n=el.textContent;if(labels.at(-1)!==n)labels.push(n)};
    const observer=new MutationObserver(remember);observer.observe(el,{subtree:true,characterData:true,childList:true});
    button.click();remember();const start=performance.now();while(button.getAttribute('aria-pressed')==='true'&&performance.now()-start<15000)await new Promise(ok=>setTimeout(ok,75));
    observer.disconnect();return [labels.map(s=>Number(s.match(/\d+/)?.[0])),button.getAttribute('aria-pressed')];
  });
  assert.deepEqual(played,[[1,2,3,4,5],'false']);
  assert.deepEqual(await js(()=>{
    const stage=document.querySelector('#stroke-studio-svg [data-hand-guide]');
    return [stage?.dataset.finished,stage?.querySelectorAll('[data-hand-layer=completed] > *').length,
            stage?.querySelectorAll('[data-pen-tip],[data-direction-arrow],[data-start-dot]').length];
  }),['true',4,0]);
  await js(()=>{document.querySelector('#nw-play-all').click();document.querySelector('#nw-write').click()});await delay(1450);
  assert.deepEqual(await js(()=>[document.querySelector('#nw-play-all').getAttribute('aria-pressed'),document.querySelector('#stroke-studio-svg').querySelectorAll('path,circle,text').length===0]),['false',true]);
  console.log('PASS full ordered playback, cancellation and blank free-writing paper');
  const pt=await js(()=>{document.querySelector('#nw-write').click();const cv=document.querySelector('#stroke-studio-canvas');cv.scrollIntoView({block:'center'});const b=cv.getBoundingClientRect();return{x:b.x+b.width*.45,y:b.y+b.height*.45}});
  const mouse=(type,x,y,pressed=false)=>c('Input.dispatchMouseEvent',{type,x,y,button:type==='mouseMoved'?'none':'left',buttons:pressed?1:0,clickCount:type==='mouseMoved'?0:1});
  await mouse('mousePressed',pt.x,pt.y,true);await mouse('mouseMoved',pt.x+16,pt.y+14,true);await mouse('mouseReleased',pt.x+24,pt.y+20);
  await wait('!document.querySelector("#nw-save").disabled');
  assert.deepEqual(await js(()=>{const q=id=>document.getElementById(id);q('stroke-undo-btn').click();const redo=!q('nw-redo').disabled;q('nw-redo').click();q('nw-save').click();return[redo,JSON.parse(localStorage.getItem('nepali_writing_ink_v1'))['अ'][0].points.length>=2]}),[true,true]);
  await evaluate('window.__oldWritingContext=true');await c('Page.reload');await wait('!window.__oldWritingContext && document.readyState==="complete" && document.querySelector("#nw-saved-list button")');
  assert.equal(await js(()=>{document.querySelector('#nw-saved-list button').click();return !document.querySelector('#nw-save').disabled && !document.querySelector('#stroke-undo-btn').disabled && getComputedStyle(document.querySelector('#stroke-studio-canvas')).visibility==='visible'}),true);
  console.log('PASS reference-only fallback, real pointer drawing, Undo/Redo, saving, and reopening after refresh');
  assert.deepEqual(await js(()=>{const q=s=>document.querySelector(s);let prints=0;window.print=()=>prints++;
    q('#nw-sheet-toggle').click();return [!q('#nw-worksheet-panel').hidden,q('.nw-shell').hidden,q('#nw-sheet-print').disabled,prints]}),[true,true,true,0]);
  await js(()=>{document.querySelector('#vowel-grid .char-btn').click()});await wait('!document.querySelector("#nw-sheet-print").disabled');
  assert.deepEqual(await js(()=>{let prints=0;window.print=()=>prints++;document.querySelector('#nw-sheet-print').click();return [prints,document.querySelectorAll('.cell-trace').length]}),[1,2]);
  await c('Emulation.setEmulatedMedia',{media:'print'});assert.deepEqual(await js(()=>['.nw-shell','#practice-sidebar','.practice-block'].map(s=>getComputedStyle(document.querySelector(s)).display)),['none','none','block']);await c('Emulation.setEmulatedMedia',{media:'screen'});
  await evaluate('location.hash="#name"');await wait('document.body.dataset.writingMode==="name"');
  await js(()=>{const d=document.querySelector('#nw-text-custom');d.open=true;const t=document.querySelector('#name-studio-input');t.value='कबिन्द्र';document.querySelector('#nw-text-use-custom').click();});
  await wait('document.querySelector("#name-nepali-output")?.textContent==="कबिन्द्र" && document.querySelector("#name-wide-svg text")?.textContent==="कबिन्द्र"');
  await js(()=>document.querySelector('#nw-text-write').click());assert.equal(await js(()=>document.querySelector('#name-wide-svg text')===null),true);
  await js(()=>document.querySelector('#nw-text-trace').click());assert.equal(await js(()=>document.querySelector('#name-wide-svg text')?.textContent),'कबिन्द्र');
  console.log('PASS exact native custom text, real Study/Trace/Write mode handoff');
  await evaluate('location.hash="#more?id=1"');await wait('document.querySelector("#prompt-drawer-modal").open');
  assert.deepEqual(await js(()=>[document.getElementById('drawer-prompt-num').textContent,[...document.querySelectorAll('.prompt-card')].filter(n=>n.checkVisibility()).length,window.WRITING_PROMPTS_DATA.categories.reduce((s,c)=>s+c.prompts.length,0)]),['#1',0,215]);
  await js(()=>{const el=document.querySelector('#drawer-textarea');el.value='मेरो अभ्यास';el.dispatchEvent(new Event('input',{bubbles:true}));});
  await evaluate('window.__oldWritingContext=true');await c('Page.reload');await wait('!window.__oldWritingContext && document.readyState==="complete" && document.querySelector("#drawer-textarea")?.value==="मेरो अभ्यास"');
  await wait('document.getElementById("nw-entry-handwrite") && document.getElementById("nw-outline-toggle")');
  await wait('document.querySelector("#nw-focus-toggle")');
  const focusPlain=await js(()=>{const q=s=>document.querySelector(s),t=q('#drawer-textarea'),v=t.value; q('#nw-focus-toggle').click();const on=q('.nw-writing-focus')?.contains(t)&&document.body.hasAttribute('data-writing-focus');
    q('#nw-focus-exit').click();return [on,q('#drawer-textarea')===t,q('#drawer-textarea').value===v,document.body.hasAttribute('data-writing-focus'),q('#nw-insert-danda')===null,document.querySelectorAll('#devanagari-helpers button[data-char="।"]').length];});
  assert.deepEqual(focusPlain,[true,true,true,false,true,1],'single surface and only the palette danda');
  const newPaper=await js(()=>{
    const q=s=>document.querySelector(s),snap={num:1,result:null};window.dispatchEvent(new CustomEvent('nepali:writing-entry-snapshot',{detail:snap}));
    q('#nw-entry-paper-toggle').click();const options=[...document.querySelectorAll('#nw-paper-menu .nw-paper-option')];
    const checked=options.find(el=>el.querySelector('input:checked'))?.dataset.paper;
    options.find(el=>el.dataset.paper==='wide-grid')?.click();return {paper:snap.result?.paper,checked,count:options.length,changed:q('#nw-entry-paper').value};
  });assert.deepEqual(newPaper,{paper:'plain',checked:'plain',count:8,changed:'wide-grid'},'authored new note uses persisted Freeform and all 8 accessible paper choices');
  const toolState=await js(()=>{
    const q=s=>document.querySelector(s),answer=q('#drawer-textarea'),original=answer.value;
    q('#nw-outline-toggle').click();const plan=q('#nw-compose-plan');plan.value='One useful idea';plan.dispatchEvent(new Event('input',{bubbles:true}));
    const untouched=answer.value===original;
    q('#nw-entry-handwrite').click();
    return [untouched,q('#nw-entry-canvas').checkVisibility(),!answer.checkVisibility(),!q('[data-tool=lexicon], [data-tool=preview]')];
  });assert.deepEqual(toolState,[true,true,true,true]);
  const sk=await js(()=>{const cv=document.querySelector('#nw-entry-canvas');cv.scrollIntoView({block:'center'});const b=cv.getBoundingClientRect();return{x:b.x+b.width*.42,y:b.y+b.height*.55}});
  await mouse('mousePressed',sk.x,sk.y,true);await mouse('mouseMoved',sk.x+11,sk.y+9,true);await mouse('mouseReleased',sk.x+23,sk.y+14);
  await js(()=>document.querySelector('#drawer-save-note').click());
  await wait('JSON.parse(localStorage.getItem("nepali_writing_compose_v1:sketch:1") || "[]").some(s=>s.points.length>1)');
  await js(()=>document.querySelector('#drawer-next-prompt').click());await wait('document.getElementById("drawer-prompt-num").textContent==="#2"');
  assert.equal(await js(()=>document.querySelector('#nw-compose-plan').value),'');
  await js(()=>document.querySelector('#drawer-prev-prompt').click());await wait('document.getElementById("nw-compose-plan")?.value==="One useful idea"');
  await evaluate('window.__oldWritingContext=true');await c('Page.reload');await wait('!window.__oldWritingContext && document.readyState==="complete" && document.querySelector("#drawer-prompt-num")?.textContent==="#1" && document.querySelector("#nw-entry-handwrite")');
  await js(()=>document.querySelector('#nw-entry-handwrite').click());
  assert.ok(await js(()=>{const payload={num:1,result:null};window.dispatchEvent(new CustomEvent('nepali:writing-entry-snapshot',{detail:payload}));return payload.result?.strokes?.some(s=>s.points.length>1)&&document.getElementById('drawer-textarea').value==='मेरो अभ्यास';}),'restored entry ink and typed answer');
  console.log('PASS one response page, optional outline, actual handwriting + original answer restored after refresh');
  // Cover the special case in which no written response exists. Seed two independent
  // artifacts in the disposable profile, using format produced by the UI above.
  await js(()=>{
    const k='nepali_writing_compose_v1:';
    localStorage.setItem(k+'plan:2',JSON.stringify({template:'own',notes:'Plan only'}));
    localStorage.setItem(k+'sketch:3',localStorage.getItem(k+'sketch:1'));
  });
  await c('Page.navigate',{url:origin+'/practice.html?draft-check=1#more?view=drafts'});
  await wait('document.getElementById("prompts-view-drafts")?.getAttribute("aria-pressed")==="true" && document.querySelector("#prompt-card-3")');
  assert.deepEqual(await js(()=>[...document.querySelectorAll('.prompt-card')].map(x=>x.id).sort()),['prompt-card-1','prompt-card-2','prompt-card-3']);
  await js(()=>document.querySelector('#prompt-card-2 .prompt-btn-write').click());
  await wait('document.querySelector("#nw-compose-plan")?.value==="Plan only" && document.querySelector("#nw-compose-plan").checkVisibility()');
  assert.equal(await js(()=>document.querySelector('#drawer-textarea').value),'');
  await js(()=>document.querySelector('#drawer-close-btn').click());await wait('!document.querySelector("#prompt-drawer-modal").open');
  await js(()=>document.querySelector('#prompt-card-3 .prompt-btn-write').click());await wait('document.querySelector("#drawer-prompt-num").textContent==="#3" && document.querySelector("#nw-entry-handwrite")');
  assert.ok(await js(()=>{const payload={num:3,result:null};window.dispatchEvent(new CustomEvent('nepali:writing-entry-snapshot',{detail:payload}));return document.getElementById('drawer-textarea').value===''&&payload.result?.hasLegacySketch===true&&!payload.result.strokes.length;}),'legacy private sketch is recovered, never silently published as new entry ink');
  console.log('PASS merged note shelf and private legacy outline/sketch recovery');

  await c('Page.navigate',{url:origin+'/practice.html#char='+encodeURIComponent('ह')});
  await wait('document.querySelector("#stroke-char-title")?.textContent==="ह"');
  assert.equal(await js(()=>document.querySelector('#nw-example-word').textContent),'हरिण');
  await js(()=>{window.print=()=>{window.__letterPrintInvoked=true};document.querySelector('#nw-print-letter-bottom').click()});
  await wait('window.__letterPrintInvoked&&document.body.classList.contains("nw-printing-letter")');
  await c('Emulation.setEmulatedMedia',{media:'print'});
  const letterPdf=await c('Page.printToPDF',{printBackground:true,preferCSSPageSize:true});
  const bytes=Buffer.from(letterPdf.data,'base64');
  if(process.env.LETTER_PDF_PATH)await writeFile(process.env.LETTER_PDF_PATH,bytes);
  assert.equal((bytes.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,1,'exactly one A4 worksheet page');
  await js(()=>window.dispatchEvent(new Event('afterprint')));
  await c('Emulation.setEmulatedMedia',{media:'screen'});
  assert.equal(await js(()=>document.body.classList.contains('nw-printing-letter')),false);
  console.log('PASS selected ह example and single-page print PDF');
  await c('Emulation.setDeviceMetricsOverride',{width:360,height:740,deviceScaleFactor:2,mobile:true});
  await c('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await c('Page.navigate',{url:origin+'/practice.html?mobile-check=1'});
  await wait('!document.querySelector("#prompt-drawer-modal")?.open && document.querySelectorAll("#nw-picker-body .nw-letter").length===13');
  const mobile=await js(()=>{
    const q=s=>document.querySelector(s),picker=q('#nw-picker');
    const closed=!picker.open;picker.open=true;q('#nw-picker-body [data-char="आ"]').click();
    const staticReference=!q('#nw-watch').disabled&&!q('#nw-guide-actions').hidden;
    picker.open=true;q('#nw-picker-body [data-char="अं"]').click();q('#nw-watch').click();q('#nw-replay').click();
    const g=q('#stroke-studio-svg [data-hand-guide]'),active=g?.querySelector('[data-hand-layer=active] path');
    const noMotion=g?.dataset.playing==='false'&&!g.querySelector('[data-pen-tip]')&&!active?.hasAttribute('stroke-dashoffset');
    q('#nw-trace').click();const paper=q('#stroke-studio-svg').getBoundingClientRect(),ink=q('#stroke-studio-canvas').getBoundingClientRect();
    const registered=['x','y','width','height'].every(k=>Math.abs(paper[k]-ink[k])<1)&&paper.width>120;
    return [closed,staticReference,!picker.open,q('#stroke-char-title').textContent,document.documentElement.scrollWidth<=window.innerWidth,
            q('#stroke-studio-svg').getAnimations({subtree:true}).length,noMotion,registered];
  });assert.deepEqual(mobile,[true,true,true,'अं',true,0,true,true]);
  console.log('PASS mobile picker closes on selection, no horizontal overflow, reduced-motion replay stays still');
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);console.log('PASS worksheet chooser, print styles, Name, prompt routes, draft refresh, and no missing local assets or uncaught errors');
} finally {
  clearTimeout(timer);if(chrome.exitCode===null && !chrome.signalCode){const exited=new Promise(ok=>chrome.once('close',ok));chrome.kill();await Promise.race([exited,delay(1500)])}
  server.closeAllConnections();await new Promise(ok=>server.close(ok));await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:80});
}
