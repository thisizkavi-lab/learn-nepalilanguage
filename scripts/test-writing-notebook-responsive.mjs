// Offline regression for the Words & sentences word browser + writing notebook, Node 20+, Chromium.
// Run: node scripts/test-writing-notebook-responsive.mjs  [--picker | --notes | --focus | --polish]
// Set CHROME_PATH when needed. Optional WRITING_QA_PREVIEW_URL points at a staged loopback /practice.html URL. Uses disposable localStorage, never an existing browser profile.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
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
const targetPage=new URL(process.env.WRITING_QA_PREVIEW_URL||('http://127.0.0.1:'+server.address().port+'/practice.html'));
assert.ok(targetPage.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(targetPage.hostname)&&targetPage.pathname.endsWith('/practice.html'),'QA only runs against a local practice preview');
const origin=targetPage.origin;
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
const timer=setTimeout(()=>{rejectPending(Error('Writing QA timed out'));chrome.kill()},110000);
try{
  const {targetId}=await call('Target.createTarget',{url:'about:blank'});
  const {sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});
  const c=(method,params={})=>call(method,params,sessionId);
  const evaluate=async expression=>{
    const r=await c('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
    if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;
  };
  async function wait(expression){
    for(let i=0;i<(process.env.WRITING_QA_PREVIEW_URL?240:120);i++){
      try{if(await evaluate(expression))return}catch(e){if(!/context|navigate/i.test(String(e)))throw e}
      await delay(40);
    }throw Error('Timed out waiting for '+expression+'; uncaught: '+JSON.stringify(errors)+'; focused: '+await evaluate("document.activeElement?.outerHTML?.slice(0,160)"));
  }
  const js=fn=>evaluate('('+fn.toString()+')()');
  await c('Runtime.enable');await c('Page.enable');await c('Network.enable');
  const opts=new Set(process.argv.slice(2));
  for(const opt of opts)assert.ok(['--picker','--notes','--focus','--polish'].includes(opt),'unknown option '+opt);
  const all=!opts.size;
  const widths=[320,390,760,960,1280], height=850;
  const get=(fn,...args)=>evaluate('('+fn+')('+args.map(a=>JSON.stringify(a)).join(',')+')');
  const visible = s => get(s=>!!document.querySelector(s)?.checkVisibility(),s);
  const focus = s => get(s=>{const n=document.querySelector(s);if(!n?.checkVisibility())throw Error('Cannot focus '+s);n.focus();if(document.activeElement!==n)throw Error('Cannot focus '+s);},s);
  const click = s => get(s=>{const n=document.querySelector(s);if(!n?.checkVisibility()||n.disabled)throw Error('Cannot click '+s);n.click();},s);
  const key=async(key,code=key,v={Tab:9,Enter:13,Escape:27,ArrowDown:40,Backspace:8}[key])=>{
    const evt={key,code,windowsVirtualKeyCode:v,nativeVirtualKeyCode:v};
    await c('Input.dispatchKeyEvent',{type:key==='Enter'?'keyDown':'rawKeyDown',...(key==='Enter'?{text:'\r',unmodifiedText:'\r'}:{}),...evt});await c('Input.dispatchKeyEvent',{type:'keyUp',...evt});
  };
  const edit=async(s,value)=>{
    await focus(s);await get(s=>document.querySelector(s).select(),s);
    if(value)await c('Input.insertText',{text:value});else await key('Backspace');
  };
  let iteration=0;
  const navigate=async(hash='')=>{
    const flag=++iteration;await evaluate('window.__leaving='+flag);
    const url=new URL(targetPage);url.searchParams.set('qa',String(flag));url.hash=hash;await c('Page.navigate',{url:url.href});
    await wait('window.__leaving!=='+flag+' && document.readyState==="complete" && document.querySelector("#nw-picker-tabs [data-group=Vowels]")');
    await js(async()=>{await document.fonts.ready;});
  };
  const size=width=>c('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<=760});
  const search='#nw-practice-word-search';
  const legacyWords='विद्या वृक्ष पत्र मित्र शक्ति भक्त श्रेष्ठ सत्य धर्म कर्म हुँ छँ गाउँ ठाउँ संस्कृति हिंसा बुद्ध सुन्दर अन्त मन्त्र यन्त्र तन्त्र चन्द्र इन्द्र नमस्ते नमस्कार विद्यालय राष्ट्र स्वतन्त्र उत्तर उत्सव प्रश्न दृष्टि स्वास्थ्य व्यञ्जन अक्षर क्षमा ज्ञान प्रज्ञा श्रद्धा'.split(' ');
  const inkPrefix='nepali_writing_compose_v1:', draftKey='nepali_writing_prompts_drafts_v1';
  const notePage='#prompt-drawer-modal',pane='#section-prompts', response='#drawer-textarea';
  const shelf='#prompts-view-drafts',promptSearch='#prompts-search-input',row=n=>'.nw-note-row[data-num="'+n+'"]';
  await c('Network.setBlockedURLs',{urls:['https://*','http://*/*google*']});
  await c('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  if(all||opts.has('--picker')){
    const paper='#nw-text-paper',svg='#name-wide-svg',canvas='#name-wide-canvas',heading='#name-nepali-output',kindButtons='#nw-text-kinds button',options='#nw-practice-word-list button[data-lesson-id]';
    const ready=()=>wait('document.getElementById("nw-text-paper")?.getAttribute("aria-busy")==="false" && !document.getElementById("nw-text-worksheet").disabled');
    const showPicker=async()=>{if(!await js(()=>document.querySelector('#nw-text-picker').open))await click('#nw-text-picker>summary');};
    const modelText=()=>get(s=>document.querySelector(s).textContent,heading);
    const chooseKind=async k=>{await showPicker();await click(kindButtons+'[data-kind="'+k+'"]');};
    const norm=t=>t.trim().replace(/\s+/gu,' ');
    const lines=()=>js(()=>{
      const q=s=>document.querySelector(s);while(!q('#nw-text-prev').disabled)q('#nw-text-prev').click();
      const out=[];for(let i=0;i<100;i++){
        const node=q('#name-wide-svg text');if(!node)throw Error('missing shaped run in study mode');
        const box=node.getBBox(),vb=q('#name-wide-svg').viewBox.baseVal;
        if(box.x < -2 || box.x+box.width>vb.width+2 || box.y < -2 || box.y+box.height>vb.height+2)throw Error('clipped SVG model: '+node.textContent);
        out.push(node.textContent);if(q('#nw-text-next').disabled)break;q('#nw-text-next').click();
      }
      while(!q('#nw-text-prev').disabled)q('#nw-text-prev').click();return out;
    });
    const draw=async(xf=.4)=>{
      const {x,y}=await get(async(sel,f)=>{const el=document.querySelector(sel);el.scrollIntoView({block:'center',behavior:'instant'});await new Promise(ok=>requestAnimationFrame(ok));
        const r=el.getBoundingClientRect(),x=r.x+r.width*f,y=r.y+r.height*.51;if(document.elementFromPoint(x,y)!==el)throw Error('target occluded: '+document.elementFromPoint(x,y)?.tagName);return{x,y};},canvas,xf);
      for(const [type,dx,dy,buttons] of [['mousePressed',0,0,1],['mouseMoved',10,4,1],['mouseReleased',20,8,0]])await c('Input.dispatchMouseEvent',{type,x:x+dx,y:y+dy,button:type==='mouseMoved'?'none':'left',buttons,clickCount:type==='mouseMoved'?0:1});
    };
    let chosenParagraph,chosenId,recordedInk,passageLines;
    for(const width of [320,390,960,1280]){
      await size(width);await navigate('#name');await ready();
      assert.equal(await modelText(),'घर','opening #name starts with practical word rather than a name form');
      const catalog=await js(async()=>{const {textLessons}=await import('./js/writing-text-lessons.js');return textLessons.map(({kind,id,text})=>({kind,id,text}));});
      const kinds=['basic','difficult','short','long','paragraph'];assert.equal(new Set(catalog.map(x=>x.id)).size,catalog.length);
      for(const kind of kinds){
        await chooseKind(kind);const found=await get(s=>[...document.querySelectorAll(s)].map(e=>({id:e.dataset.lessonId,text:e.dataset.char})),options);
        const expected=catalog.filter(v=>v.kind===kind);assert.deepEqual(found.map(x=>x.id),expected.map(x=>x.id),'all originals accessible in '+kind);
        for(const m of width===1280?expected:[expected.at(-1)]){
          await showPicker();await click(options+'[data-lesson-id="'+m.id+'"]');await ready();
          assert.equal(await modelText(),m.text);assert.equal(await js(()=>document.querySelector('#section-name-studio').dataset.textKind),kind);
          const rows=await lines();assert.equal(norm(rows.join(' ')),norm(m.text),'all shaped words, marks & punctuation for '+m.id);
          // A cue spanning a line break should highlight both existing, intact
          // runs rather than fragmenting the shaped text or dropping the cue.
          if(width===1280&&rows.length>1){
            const cues=await js(()=>[...document.querySelectorAll('#nw-text-focus-terms button')].map(b=>b.textContent));
            for(const cue of cues.filter(t=>!rows.some(l=>l.includes(t)))){
              const marks=await get(t=>{[...document.querySelectorAll('#nw-text-focus-terms button')].find(b=>b.textContent===t).click();
                let seen=0;const q=s=>document.querySelector(s);for(let i=0;i<100;i++){
                  if(q('#name-wide-svg [data-study-focus]')?.dataset.studyFocus===t)seen++;
                  if(q('#nw-text-next').disabled)break;q('#nw-text-next').click();
                }return seen;},cue);
              assert.ok(marks>=2,'cue preserved on both sides of a line wrap: '+cue+' in '+m.id);
            }
          }
          assert.ok(await js(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),'page horizontal overflow '+width+' '+kind);
          if(kind==='paragraph'&&(!chosenParagraph||chosenParagraph.length<m.text.length)){chosenParagraph=m.text;chosenId=m.id;passageLines=rows;}
        }
      }
      await showPicker();await edit(search,'स्वास्थ्य');await key('ArrowDown');assert.ok(await js(()=>document.activeElement.matches('#nw-practice-word-list [data-lesson-id]')),'keyboard enters search results');await key('Enter');await ready();
      await click('#nw-text-write');assert.equal(await get(s=>!!document.querySelector(s+' text'),svg),false);
      await click('#nw-text-trace');assert.equal(await get(s=>document.querySelector(s).dataset.lineMode,svg),'trace');
      console.log('PASS Words & sentences',width+'px: 5 practice categories, model / trace / blank, native keyboard, complete readable shaped wording');
    }
    await size(390);await navigate('#name?lesson='+chosenId);await ready();assert.equal(await modelText(),chosenParagraph);assert.ok(passageLines.length>1);
    await click('#nw-text-trace');await draw(.29);await click('#name-wide-undo');assert.ok(await js(()=>document.querySelector('#name-wide-undo').disabled));await click('#nw-text-redo');
    await click('#nw-text-next');assert.ok(await js(()=>document.querySelector('#name-wide-undo').disabled),'clean independent next line');await draw(.66);await click('#nw-text-save');
    const inkKeyText='nepali_text_copybook_v1';
    recordedInk=await get((k,id)=>JSON.parse(localStorage.getItem(k))['model:'+id],inkKeyText,chosenId);assert.equal(recordedInk.text,chosenParagraph);
    assert.equal(Object.values(recordedInk.ink).filter(v=>v.length).length,2,'two separate real strokes on two independent lines');
    assert.ok(Object.values(recordedInk.ink).filter(v=>v.length).every(v=>v[0].points.length>=2));const before=JSON.stringify(recordedInk);
    await navigate('#name?lesson='+chosenId);await ready();await click('#nw-text-trace');assert.ok(!await js(()=>document.querySelector('#name-wide-undo').disabled));
    await click('#nw-text-next');assert.ok(!await js(()=>document.querySelector('#name-wide-undo').disabled));
    assert.equal(JSON.stringify(await get((k,id)=>JSON.parse(localStorage.getItem(k))['model:'+id],inkKeyText,chosenId)),before,'reload preserves saved geometry');
    await click('#nw-text-worksheet');await wait('document.getElementById("nw-passage-worksheet")?.open');
    const printedRows=await js(()=>[...document.querySelectorAll('#nw-passage-worksheet [data-line-index]')].map(r=>[...r.querySelectorAll('svg text')].map(x=>x.textContent)));
    assert.deepEqual(printedRows,passageLines.map(t=>[t,t]),'every original line in order, one model and trace');
    await js(()=>window.print=()=>{});await click('#nw-passage-sheet-print');await c('Emulation.setEmulatedMedia',{media:'print'});
    assert.ok(await visible('#nw-passage-sheet-print-host')&&!await visible('#section-name-studio')&&!await visible('#section-prompts'),'only selected passage prints');
    const pdf=await c('Page.printToPDF',{preferCSSPageSize:true,printBackground:true});assert.ok(Buffer.from(pdf.data,'base64').subarray(0,5).toString()==='%PDF-','actual print-to-PDF bytes returned');
    if(process.env.PROMPT_PDF_DIR){
      await writeFile(path.join(process.env.PROMPT_PDF_DIR,'copybook-passage.pdf'),Buffer.from(pdf.data,'base64'));
      await writeFile(path.join(process.env.PROMPT_PDF_DIR,'copybook-lines.json'),JSON.stringify(passageLines));
    }
    await c('Emulation.setEmulatedMedia',{media:'screen'});await js(()=>window.dispatchEvent(new Event('afterprint')));await click('#nw-passage-sheet-close');
    for(const [input,exact] of [['mero naam kavi ho.','मेरो नाम कवि हो।'],['म घर गएँ।\nभोलि विद्यालय जान्छु!','म घर गएँ।\nभोलि विद्यालय जान्छु!']]){
      await showPicker();if(!await js(()=>document.querySelector('#nw-text-custom').open))await click('#nw-text-custom > summary');await edit('#name-studio-input',input);await click('#nw-text-use-custom');await ready();
      assert.equal(await modelText(),exact,'custom retains intended spelling, newline and punctuation');await click('#nw-text-study');const rendered=await lines();assert.equal(norm(rendered.join(' ')),norm(exact));if(exact.includes('\n'))assert.ok(rendered[0].endsWith('।')&&rendered[1]?.startsWith('भोलि'),'explicit native newline starts a fresh model row');
    }
    await navigate('#char='+encodeURIComponent('क'));await wait('document.getElementById("stroke-char-title")?.textContent==="क"');
    const more='#nw-word-practice-list .nw-word-practice-item';const example=await get(s=>document.querySelector(s+' strong').textContent,more);
    await click(more);await ready();assert.equal(await modelText(),example,'letter More words opens exact whole-word paper');assert.equal(await js(()=>document.body.dataset.writingMode),'name');
    for(const word of legacyWords){
      await evaluate('location.hash='+JSON.stringify('#char='+encodeURIComponent(word)));await wait('document.body.dataset.writingMode==="name" && document.getElementById("name-nepali-output").textContent==='+JSON.stringify(word));await ready();
      assert.equal(new URLSearchParams((await js(()=>location.hash)).split('?')[1]).get('word'),word);
    }
    console.log('PASS all 40 historical char→word routes, letter-to-word handoff, two separate saved lines/reload, native/roman custom text, model+trace and actual selective PDF');
    // Old drawings use single-page letter coordinates. Reopen them on their original canvas rather
    // than pretending these points belong on the new wide word paper.
    const inkKey='nepali_writing_ink_v1',seed=JSON.stringify({'विद्यालय':[{points:[{x:.2,y:.25,p:.5,t:0},{x:.76,y:.7,p:.5,t:0}]}]});
    await get((k,v)=>localStorage.setItem(k,v),inkKey,seed);
    await navigate('#char='+encodeURIComponent('विद्यालय'));
    await wait('document.body.dataset.writingMode==="characters" && document.getElementById("stroke-char-title")?.textContent==="विद्यालय"');
    assert.ok(await js(()=>document.getElementById('stroke-studio-canvas').checkVisibility()&&!document.getElementById('stroke-undo-btn').disabled),'actual saved ink restored on old canvas');
    await navigate();await js(()=>{document.querySelector('#nw-picker').open=true;});await click('#nw-saved-list [data-char="विद्यालय"]');
    await wait('document.getElementById("stroke-char-title")?.textContent==="विद्यालय"');
    assert.equal(await get(k=>localStorage.getItem(k),inkKey),seed,'existing drawing left byte-for-byte untouched');
    assert.ok(!await js(()=>document.querySelector('#nw-picker-tabs [data-group=Words]')!==null));
    console.log('PASS old whole-word links route to word practice; saved originals reopen on correct existing ink canvas');
  }
  if(all||opts.has('--notes')){
    const typeMode='#nw-entry-type', inkMode='#nw-entry-handwrite', paper='#nw-entry-paper',canvas='#nw-entry-canvas',
      outlineToggle='#nw-outline-toggle',outline='#nw-compose-plan',roman='#nw-roman-toggle';
    const val=s=>get(s=>document.querySelector(s)?.value,s);
    const pressed=s=>get(s=>document.querySelector(s)?.getAttribute('aria-pressed')==='true',s);
    const selectValue=(s,v)=>get((s,v)=>{const n=document.querySelector(s);if(!n||![...n.options].some(o=>o.value===v))throw Error('No option '+v+' at '+s);n.value=v;n.dispatchEvent(new Event('change',{bubbles:true}));},s,v);
    const snap=n=>get(n=>{const d={num:n,result:null};window.dispatchEvent(new CustomEvent('nepali:writing-entry-snapshot',{detail:d}));if(!d.result)throw Error('No entry snapshot '+n);return d.result;},n);
    const paperKinds={'plain':'Freeform','ruled':'Lined','wide-ruled':'Wide lined','dotted':'Dotted lines','dot-grid':'Dot grid','grid':'Grid','wide-grid':'Large grid','practice':'Handwriting guide'};
    const picker='#nw-entry-paper-toggle',paperMenu='#nw-paper-menu',paperOption=k=>paperMenu+' .nw-paper-option[data-paper="'+k+'"]';
    const paperSnapshot=n=>snap(n).then(d=>d.paper);
    async function openPapers(){if(!await visible(paperMenu))await click(picker);await wait('document.querySelector("#nw-paper-menu")?.checkVisibility()');}
    async function choosePaper(k){
      await openPapers();await click(paperOption(k));await wait('!document.querySelector("#nw-paper-menu").checkVisibility()');
      assert.equal(await val(paper),k,'compatibility value follows visible picker');
    }
    async function verifyPaperMenu(width){
      await focus(picker);await key('Enter','Enter',13);await wait('document.querySelector("#nw-paper-menu")?.checkVisibility()');
      assert.equal(await js(()=>document.querySelector('#nw-paper-menu').getAttribute('role')),'group');
      const defs=await js(()=>[...document.querySelectorAll('#nw-paper-menu .nw-paper-option')].map(el=>{
        const input=el.querySelector('input[type=radio]'),sample=el.querySelector('.nw-paper-swatch'),css=sample&&getComputedStyle(sample);
        return {key:el.dataset.paper,guide:css?[css.backgroundImage,css.backgroundSize]:[],sample:sample?.dataset.paper,name:(el.innerText||el.textContent).trim().replace(/\s+/g,' '),radio:!!input,checked:!!input?.checked,group:input?.name};
      }));
      assert.deepEqual(defs.map(d=>d.key).sort(),Object.keys(paperKinds).sort(),'8 actual visual options');
      assert.equal(defs.filter(d=>d.checked).length,1,'exactly one selected paper');
      assert.ok(defs.every(d=>d.sample===d.key&&d.guide.length===2&&(d.guide[0]==='none')===(d.key==='plain')),'unruled thumbnail is genuinely plain; every other swatch draws guides');
      assert.equal(new Set(defs.map(d=>JSON.stringify(d.guide))).size,8,'all eight preview geometries are visually distinct');
      assert.ok(defs.every(d=>d.radio&&d.name.includes(paperKinds[d.key])&&d.group===defs[0].group),'native labelled radio set: '+JSON.stringify(defs));
      const fit=await js(async()=>{
        const menu=document.querySelector('#nw-paper-menu'),before=menu.getBoundingClientRect(),bad=[];
        for(const option of menu.querySelectorAll('.nw-paper-option')){
          option.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});await new Promise(ok=>requestAnimationFrame(ok));
          const b=option.getBoundingClientRect(),v=document.documentElement.clientWidth;
          const x=b.left+b.width*.5, y=b.top+b.height*.5,hit=document.elementFromPoint(x,y);
          const art=option.querySelector('svg,.nw-paper-swatch,.nw-paper-sample,[class*="swatch"]');
          const r=art?.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(option);
          const rects=[...range.getClientRects()].filter(r=>r.width>0&&r.height>0);
          if(b.left< -1||b.right>v+1||b.width<70||b.height<24||!option.contains(hit)||!r||r.width<8||r.height<8||r.right>b.right+2||r.left<b.left-2||
            rects.some(x=>x.left<b.left-2||x.right>b.right+2))bad.push({kind:option.dataset.paper,w:b.width,h:b.height,hit:hit?.tagName,swatch:r?.width});
        }
        return {bad,left:before.left,right:before.right,doc:document.documentElement.scrollWidth};
      });
      assert.ok(fit.doc<=width+1&&fit.left>=-1&&fit.right<=width+1&&!fit.bad.length,'paper previews have no clipped choices, overflow or occluded tap targets at '+width+': '+JSON.stringify(fit));
      // Do not replace this with dispatching change on the hidden compatibility select.
      await key('Home','Home',36);await key('ArrowRight','ArrowRight',39);
      const byKeys=await js(()=>{const q=s=>document.querySelector(s),el=q('#nw-paper-menu input:checked');return [q('#nw-paper-menu').checkVisibility(),el?.closest('.nw-paper-option')?.dataset.paper,el===document.activeElement];});
      assert.ok(byKeys[0]&&byKeys[1]&&byKeys[1]!=='plain'&&byKeys[2],'arrow navigation follows active radio');
      await key('Escape');assert.ok(!await visible(paperMenu));assert.equal(await js(()=>document.activeElement.id),'nw-entry-paper-toggle','Escape restores trigger focus');
    }
    const setMode=async mode=>{const b=mode==='ink'?inkMode:typeMode;if(!await pressed(b))await click(b);
      assert.equal(await visible(canvas),mode==='ink');assert.equal(await visible(response),mode==='type');};
    const setOutline=async on=>{if(await visible(outline)!==on)await click(outlineToggle);assert.equal(await visible(outline),on);};
    const back=async()=>{await click('#drawer-close-btn');await wait('document.querySelector("#section-prompts")?.dataset.pane==="library"');};
    const gallery='.nw-gallery-home',theme='#prompts-category-dropdown',questions='#nw-question-details';
    const selectTheme=async id=>get((s,x)=>{const sel=document.querySelector(s);sel.value=String(x);sel.dispatchEvent(new Event('change',{bubbles:true}));},theme,id);
    const ids=()=>js(()=>[...document.querySelectorAll('button.nw-note-row')].map(b=>Number(b.dataset.num)));
    const noOtherCards=()=>js(()=>document.querySelector('.nw-gallery-home')?.hidden===true &&
      document.querySelector('.nw-gallery-home').getClientRects().length===0 &&
      !Array.from(document.querySelectorAll('.nw-note-row, #prompts-category-dropdown, #prompts-search-input')).some(n=>n.checkVisibility()));
    const disposition=async()=>get(({section,page,editor})=>{
      const el=s=>document.querySelector(s),r=s=>{const b=el(s)?.getBoundingClientRect();return b&&{x:b.x,y:b.y,right:b.right,bottom:b.bottom,w:b.width,h:b.height};};
      return {viewport:document.documentElement.clientWidth, docWidth:document.documentElement.scrollWidth,panes:el(section).dataset.pane,modal:el(page).matches(':modal'),
        note:r(page),text:r(editor),rail:r('.nw-notebook-library'),side:r('#nw-compose-drawer'),textSize:parseFloat(getComputedStyle(el(editor)).fontSize)};
    },{section:pane,page:notePage,editor:response});
    const expectFit=(layout,width,context)=>{
      assert.ok(layout.docWidth<=width+1 && layout.viewport===width,context+': page overflows @'+width+' '+JSON.stringify(layout));
      assert.ok(!layout.modal,context+': editor must not trap keyboard in a modal');
      assert.ok(layout.text && layout.text.w>135 && layout.text.x>=-1 && layout.text.right<=width+1,context+': writing surface unusable '+JSON.stringify(layout));
    };
    await size(1280);await navigate();
    const old='म पुरानो नोट सुरक्षित राख्छु।',legacyPlan='Preserve my older outline',legacyInk=[{points:[{x:.2,y:.6,p:.5,t:0},{x:.32,y:.65,p:.5,t:0}]}];
    await get(({draftKey,inkPrefix,old,legacyPlan,legacyInk})=>{
      localStorage.setItem(draftKey,JSON.stringify({215:old}));
      localStorage.setItem(inkPrefix+'plan:214',JSON.stringify({template:'own',notes:legacyPlan}));
      localStorage.setItem(inkPrefix+'sketch:213',JSON.stringify(legacyInk));
      localStorage.setItem(inkPrefix+'paper:213','dotted');
    },{draftKey,inkPrefix,old,legacyPlan,legacyInk});
    const stored=()=>get(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('nepali_writing')).sort().map(k=>[k,localStorage.getItem(k)])));
    const initial=await stored();
    await navigate('#more?view=drafts');await wait('document.querySelector(".nw-note-row[data-num=\\"215\\"]")');
    const catalog=await js(()=>window.WRITING_PROMPTS_DATA.categories.flatMap(c=>c.prompts.map(p=>p.num)).sort((a,b)=>a-b));
    const textCatalog=await js(()=>window.WRITING_PROMPTS_DATA.categories.flatMap(c=>c.prompts.map(p=>[c.id,p.num,p.nepali,p.english])));
    // Snapshot of the pre-notebook repository catalog (ordered category, prompt number, both titles).
    assert.equal(createHash('sha256').update(JSON.stringify(textCatalog)).digest('hex'),'0f8aa933754bd7b9cf8eaed736d9198fc26b58c4b00ca1a2af3a011c8935bc6e','a legacy prompt ID, wording or category changed');
    assert.deepEqual(catalog,Array.from({length:215},(_,i)=>i+1),'215 original prompt IDs remain addressable');
    for(const id of [213,214,215])assert.ok(await visible(row(id)),'legacy text/plan/sketch appears under original prompt #'+id);
    await navigate('#more');await wait('document.querySelector("#section-prompts")?.dataset.pane==="library"');
    assert.equal(await visible(notePage),false,'no automatic desktop editor before choosing a card');
    assert.equal(await get(s=>document.querySelector(s).getAttribute('aria-pressed'),'#prompts-view-all'),'true','all prompts opens by default even with saved notes');
    assert.deepEqual(await ids(),catalog,'one actual card per original prompt without paging');
    const catInfo=await js(()=>window.WRITING_PROMPTS_DATA.categories.map(c=>({id:c.id,ids:c.prompts.map(p=>p.num)})));
    assert.equal(await get(s=>document.querySelector(s).options.length,theme),15,'14 themes + All themes');
    const galleryFailure=await js(()=>{
      const cues=window.WRITING_PROMPT_CUES||{},qs=window.WRITING_PROMPTS_DATA.categories.flatMap(c=>c.prompts.map(p=>({p,cat:c.id})));
      return qs.flatMap(({p,cat})=>{
        const cue=cues[p.num],btn=document.querySelector('button.nw-note-row[data-num="'+p.num+'"]'),label=btn?.querySelector('.nw-note-title');
        return cue&&cue.title&&cue.titleEn&&label?.textContent===cue.title&&btn.closest('.nw-gallery-theme')?.dataset.themeId===String(cat)
          &&[...cue.ne,...cue.en].length>=2 && cue.ne.every(t=>t&&p.nepali.includes(t)) && cue.en.every(t=>t&&p.english.includes(t)) ? []:[p.num];
      });
    });assert.deepEqual(galleryFailure,[],'all 215 cards have exact bilingual cue data and stable theme association');
    // Exercise the public navigator and inspect the actual DOM for every item. Short batches
    // avoid Chromium's rapid history-update throttle when QA simulates hundreds of people.
    for(let first=1;first<=215;first+=40){
      await navigate('#more?id='+first);await wait('document.querySelector("#section-prompts")?.dataset.pane==="editor"');
      const issues=await get(([start,end])=>{
        const all=window.WRITING_PROMPTS_DATA.categories.flatMap(c=>c.prompts),cues=window.WRITING_PROMPT_CUES,problems=[];
        for(let n=start;n<=end;n++){
          const p=all.find(x=>x.num===n),cue=cues[n];
          if(!cue||document.querySelector('#drawer-prompt-num').textContent!=='#'+n||document.querySelector('#nw-focus-title').textContent!==cue.title){problems.push([n,'title or route']);break;}
          for(const [id,original,required] of [['drawer-prompt-nepali',p.nepali,cue.ne],['drawer-prompt-english',p.english,cue.en]]){
            const el=document.getElementById(id),marks=[...el.querySelectorAll('mark')].map(m=>m.textContent);
            if(el.textContent!==original||!marks.length||required.some(phrase=>!marks.includes(phrase))||marks.some(phrase=>!required.includes(phrase))||marks.join('').length>=original.length)problems.push([n,id]);
          }
          if(n<end)document.getElementById('drawer-next-prompt').click();
        }
        return problems;
      },[first,Math.min(first+39,215)]);assert.deepEqual(issues,[],'all actual highlighted full prompts, batch '+first);
    }
    await navigate('#more');
    for(const cat of catInfo){await selectTheme(cat.id);assert.deepEqual(await ids(),cat.ids,'exact cards in theme '+cat.id);}
    await selectTheme('all');
    // Test actual document scroll (not just the selected text) and both Back mechanisms.
    const readCardPosition=async n=>get(async(s)=>{const b=document.querySelector(s);b.scrollIntoView({block:'center',behavior:'instant'});b.focus({preventScroll:true});
      await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));return {y:window.scrollY,top:b.getBoundingClientRect().top};},row(n));
    const restore=async(n,before)=>{
      await wait('document.querySelector("#section-prompts").dataset.pane==="library" && document.activeElement?.dataset.num==="'+n+'"');
      const state=await get(async s=>{await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));return [window.scrollY,document.querySelector(s).getBoundingClientRect().top];},row(n));
      assert.ok(Math.abs(state[0]-before.y)<5 && Math.abs(state[1]-before.top)<5,'Back restores exact gallery position for '+n+'; '+JSON.stringify({before,state}));
    };
    for(const [idx,width] of widths.entries()){
      await size(width);await navigate('#more');await wait('document.querySelector(".nw-gallery-home")?.checkVisibility()');
      const geometry=await js(()=>{
        const rows=[...document.querySelectorAll('.nw-gallery-grid button')],bad=rows.filter(b=>{const r=b.getBoundingClientRect();return !b.checkVisibility()||r.width<44||r.height<24||r.left< -1||r.right>innerWidth+1;});
        return {ids:bad.map(n=>n.dataset.num),w:document.documentElement.scrollWidth,count:rows.length};
      });assert.deepEqual(geometry,{ids:[],w:width,count:215},'responsive card gallery at '+width);
      // A late card tests scroll restoration well beyond the first screen.
      const n=catInfo[9+idx].ids.at(-1);const before=await readCardPosition(n);assert.ok(before.y>height,'late card below first viewport');
      await key('Enter');await wait('document.querySelector("#section-prompts").dataset.pane==="editor"');assert.ok(await noOtherCards());
      assert.equal(await get(s=>document.querySelector(s).open,questions),true,'full prompt visible on arrival');
      await focus(questions+' > summary');await key('Enter');assert.equal(await visible('#drawer-prompt-nepali'),false,'full question collapses without leaving writer');
      await key('Enter');assert.equal(await visible('#drawer-prompt-nepali'),true);
      const question=await get(n=>{
        const p=window.WRITING_PROMPTS_DATA.categories.flatMap(c=>c.prompts).find(p=>p.num===n),cue=window.WRITING_PROMPT_CUES[n];
        const f=(s,txt,keys)=>{const el=document.querySelector(s),visible=[...el.querySelectorAll('mark')].map(n=>n.textContent);
          return el.textContent===txt && keys.length>0 && keys.every(k=>visible.includes(k)) && visible.every(k=>keys.includes(k))&&
            visible.join('').length<txt.length;};
        return {title:document.querySelector('#nw-focus-title').textContent===cue.title,
          ne:f('#drawer-prompt-nepali',p.nepali,cue.ne),en:f('#drawer-prompt-english',p.english,cue.en),
          fits:document.documentElement.scrollWidth<=innerWidth+1,bodyFont:parseFloat(getComputedStyle(document.querySelector('#drawer-textarea')).fontSize)};
      },n);assert.ok(question.title&&question.ne&&question.en&&question.fits&&question.bodyFont>=16,'full bilingual question + literal phrase emphasis @'+width+' '+JSON.stringify(question));
      await click('#drawer-toggle-english');assert.ok(!await visible('#drawer-prompt-english')&&await visible('#drawer-prompt-nepali'));await click('#drawer-toggle-english');assert.ok(await visible('#drawer-prompt-english'));
      if(idx===2){await js(()=>history.back());}else await back();
      await restore(n,before);
      await selectTheme(catInfo[idx].id);await edit(promptSearch,'#'+catInfo[idx].ids[0]);const first=catInfo[idx].ids[0];assert.deepEqual(await ids(),[first]);
      await click(row(first));await back();assert.equal(await get(s=>document.querySelector(s).value,theme),String(catInfo[idx].id));assert.equal(await get(s=>document.querySelector(s).value,promptSearch),'#'+first);
    }
    console.log('PASS 215 actual cards in 14 themes at 5 widths, theme + search persistence, dedicated solo writer, all 215 rendered bilingual questions and cue ranges, keyboard selection and exact Back restoration');
    await size(1280);await navigate('#more?view=drafts');
    await click(row(215));await wait('document.querySelector("#drawer-textarea").value==='+JSON.stringify(old));
    for(const width of widths){
      await size(width);await navigate('#more?id=215');await wait('document.querySelector("#drawer-textarea")?.value==='+JSON.stringify(old));
      await wait('document.querySelector("#section-prompts")?.dataset.pane==="editor"');
      const a=await disposition();expectFit(a,width,'opening legacy note');
      assert.ok(await noOtherCards(),'no other cards, sidebar or search accessible in dedicated writer '+width);
      assert.ok(await visible('#drawer-close-btn'),'back to notes at '+width);
      assert.ok(!await js(()=>[...document.querySelectorAll('#prompt-drawer-modal [data-tool=lexicon],#prompt-drawer-modal [data-tool=preview],#nw-roman-source')].some(n=>n.checkVisibility())),'no obsolete second typing field, lexicon panel or Read mode');
      await setOutline(true);assert.equal(await val(response),old);await setOutline(false);
      // Existing text-only v5 notes with no recorded preference should not silently lose their old ruling.
      assert.equal(await paperSnapshot(215),'ruled','legacy default preserved');
      if(width===320)await c('Emulation.setDeviceMetricsOverride',{width,height:568,deviceScaleFactor:1,mobile:true});
      await verifyPaperMenu(width);await choosePaper('ruled');
      if(width===320)await size(width);  // leave original presentation in place
      await setMode('ink');const fit=await get(s=>{const n=document.querySelector(s),r=n.getBoundingClientRect();return {w:r.width,x:r.left,right:r.right,full:document.documentElement.scrollWidth,main:!!n.closest('.nw-compose-editor')&&!n.closest('#nw-compose-drawer')};},canvas);
      assert.ok(fit.main&&fit.w>150&&fit.x>=-1&&fit.right<=width+1&&fit.full<=width+1,'ink uses main page, not sidebar: '+width+' '+JSON.stringify(fit));
      await setMode('type');assert.equal(await val(response),old);
      await back();await click(shelf);
      await edit(promptSearch,'पुरानो नोट सुरक्षित');assert.deepEqual(await js(()=>Array.from(document.querySelectorAll('button.nw-note-row'),n=>n.dataset.num)),['215'],'full-text note search');
      await edit(promptSearch,'२१५');assert.deepEqual(await js(()=>Array.from(document.querySelectorAll('button.nw-note-row'),n=>n.dataset.num)),['215']);
      await edit(promptSearch,'');await focus(row(214));await key('Enter');
      await wait('document.querySelector("#drawer-prompt-num")?.textContent.includes("214")');await setOutline(true);assert.equal(await get(s=>document.querySelector(s).value,outline),legacyPlan);
      assert.ok(await noOtherCards(),'only #214 and its own aids, no visible gallery');
      console.log('PASS notebook',width+'px · legacy text, outline and shelf search; one writing/ink area and optional outline fit; keyboard opens note');
    }
    // Browsing alone must not file empty notes or alter existing responses, ink, or outlines.
    await navigate('#prompts?prompt=178');await wait('document.querySelector("#drawer-prompt-num")?.textContent.includes("178")');
    assert.equal(await val(response),'');await click(roman);await click(roman);await setMode('ink');await setMode('type');await setOutline(true);await setOutline(false);
    await back();const afterVisit=await stored();for(const k of Object.keys(initial))assert.deepEqual(afterVisit[k],initial[k],'browsing changed '+k);
    await click(shelf);assert.deepEqual((await ids()).sort((a,b)=>a-b),[213,214,215],'tool selection does not create an empty note');
    const oldWords=JSON.stringify([{ne:'सुरक्षित',en:'safe'}]);await get((k,s)=>localStorage.setItem(k,s),inkPrefix+'words',oldWords);
    await size(390);await navigate('#more?id=58');await wait('document.querySelector("#nw-entry-canvas") && document.querySelector("#nw-roman-toggle")');
    await setMode('type');if(await pressed(roman))await click(roman);
    const before='बिहान। ',after=' साँझ।';await edit(response,before+'x'+after);
    await get(([s,pos])=>{const t=document.querySelector(s);t.focus();t.setSelectionRange(pos,pos+1);},[response,before.length]);await click(roman);await focus(response);
    for(const ch of 'mero naam kavi ho.')await c('Input.insertText',{text:ch});
    let edited=before+'मेरो नाम कवि हो।'+after;assert.equal(await val(response),edited,'in-place Roman keys, danda and surrounding characters');
    assert.equal(await get(s=>document.querySelector(s).selectionStart,response),edited.length-after.length,'correct caret');
    const plan='private-plan-sentinel: मेरो रूपरेखा।';
    await click(roman);await focus(response);await c('Input.insertText',{text:' OK.'});edited=before+'मेरो नाम कवि हो। OK.'+after;
    assert.equal(await val(response),edited,'direct input permits literal Latin and punctuation');
    await setOutline(true);await edit(outline,plan);assert.equal(await val(response),edited);await setOutline(false);
    await setMode('ink');assert.equal(await paperSnapshot(58),'plain','new note starts Freeform');
    for(const name of Object.keys(paperKinds)){await choosePaper(name);assert.equal(await paperSnapshot(58),name);}
    await choosePaper('grid');
    const mouse=(type,x,y,down=false)=>c('Input.dispatchMouseEvent',{type,x,y,button:type==='mouseMoved'?'none':'left',buttons:down?1:0,clickCount:type==='mouseMoved'?0:1});
    async function draw(){
      const p=await get(async s=>{const n=document.querySelector(s);n.scrollIntoView({block:'center',behavior:'instant'});await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
        const r=n.getBoundingClientRect();for(const v of [.5,.4,.6,.3,.7])for(const u of [.45,.35,.6]){const x=r.left+r.width*u,y=r.top+r.height*v;
          if(document.elementFromPoint(x,y)===n&&document.elementFromPoint(x+27,y+15)===n)return{x,y};}throw Error('Cannot hit-test main handwriting page');},canvas);
      await mouse('mousePressed',p.x,p.y,true);await mouse('mouseMoved',p.x+13,p.y+9,true);await mouse('mouseReleased',p.x+27,p.y+15);
    }
    await draw();const work=await snap(58);assert.ok(work.strokes.length===1&&work.strokes[0].points.length>=2,'real pointer stroke');assert.equal(work.text,edited);
    await click('#drawer-save-note');const immediately=await snap(58);await setMode('type');assert.equal(await val(response),edited);
    await click('#drawer-next-prompt');await wait('document.getElementById("drawer-prompt-num").textContent==="#59"');
    assert.equal((await snap(59)).strokes.length,0);assert.equal((await snap(59)).paper,'plain','paper choice is per-prompt');
    await navigate('#more?view=drafts');await click(row(58));await wait('document.querySelector("#nw-entry-canvas")');
    const again=await snap(58);assert.equal(again.text,edited);assert.equal(again.paper,'grid');
    const quantize=s=>s.map(t=>t.points.map(p=>[+p.x.toFixed(4),+p.y.toFixed(4)]));assert.deepEqual(quantize(again.strokes),quantize(immediately.strokes),'same saved normalized line geometry');
    await setOutline(true);assert.equal(await val(outline),plan);await setOutline(false);
    await setMode('ink');assert.ok(await visible(canvas));await setMode('type');const final=await stored();
    for(const id of [213,214])assert.equal(final[inkPrefix+(id===213?'sketch:':'plan:')+id],initial[inkPrefix+(id===213?'sketch:':'plan:')+id]);
    assert.equal(JSON.parse(final[draftKey])[215],old);assert.equal(final[inkPrefix+'words'],oldWords);
    // Inspect the real printable host/PDF bytes. No physical printer, OS save dialog or personal drafts.
    await js(()=>{window.__printCalls=0;window.print=()=>{window.__printCalls++;window.dispatchEvent(new Event('beforeprint'));};});
    for(const [content,style] of [['response','grid'],['blank','dotted']]){
      await click('#drawer-print-text');await wait('document.querySelector("#nw-prompt-print-options")?.checkVisibility()');
      await selectValue('#nw-print-content',content);await selectValue('#nw-print-paper',style);await click('#nw-prompt-print-go');
      await wait('document.querySelector("#nw-prompt-print-host .nwp-sheet")');await c('Emulation.setEmulatedMedia',{media:'print'});
      const pr=await get(([content,style,edited])=>{const h=document.getElementById('nw-prompt-print-host'),s=h.querySelector('.nwp-sheet');
        return {active:s.checkVisibility(),paper:s.dataset.paper,content:s.dataset.content,typed:h.textContent.includes(edited),
          question:h.textContent.includes(document.getElementById('drawer-prompt-nepali').textContent),leak:h.textContent.includes('private-plan-sentinel'),
          gallery:document.querySelector('.nw-gallery-home').checkVisibility(),vector:!!s.querySelector('.nwp-guide pattern :is(path,circle,line,polyline)'),
          actualInk:h.querySelectorAll('.nwp-ink > path,.nwp-ink > circle').length,
          others:[...document.querySelectorAll('.nwp-sheet')].some(n=>n.dataset.content!==content||n.dataset.paper!==style)};},[content,style,edited]);
      assert.ok(pr.active&&pr.paper===style&&pr.content===content&&pr.typed===(content==='response')&&pr.question&&!pr.leak&&!pr.gallery&&pr.vector&&(pr.actualInk>0)===(content==='response')&&!pr.others,'print '+content+': '+JSON.stringify(pr));
      const {data}=await c('Page.printToPDF',{printBackground:true,preferCSSPageSize:true});const pdf=Buffer.from(data,'base64');
      assert.ok(pdf.subarray(0,5).equals(Buffer.from('%PDF-'))&&pdf.length>1800,'actual Chromium PDF');
      if(process.env.PROMPT_PDF_DIR)await writeFile(path.join(process.env.PROMPT_PDF_DIR,'prompt-'+content+'.pdf'),pdf);
      await js(()=>window.dispatchEvent(new Event('afterprint')));await c('Emulation.setEmulatedMedia',{media:'screen'});
    }
    assert.equal(await js(()=>window.__printCalls),2);
    // Unchanged Freeform must stay Freeform after a first save; a pre-migration authored
    // note without any saved paper is a different case, verified above.
    await navigate('#more?id=60');await wait('document.querySelector("#nw-entry-paper-toggle")');await setMode('type');
    assert.equal(await paperSnapshot(60),'plain');if(await pressed(roman))await click(roman);
    await edit(response,'पहिलो पृष्ठ।');await click('#drawer-save-note');
    await navigate('#more?id=60');await wait('document.querySelector("#drawer-textarea")?.value==="पहिलो पृष्ठ।"');
    assert.equal(await paperSnapshot(60),'plain','implicit Freeform survives reload of authored note');
    // New and historical keys all round-trip on actual control selections, not only in an in-memory snapshot.
    for(const [i,k] of Object.keys(paperKinds).entries()){
      const n=72+i;await navigate('#more?id='+n);await choosePaper(k);await navigate('#more?id='+n);
      assert.equal(await paperSnapshot(n),k,'persisted paper '+k);await openPapers();
      const check=await get(s=>document.querySelector(s)?.querySelector('input[type=radio]')?.checked,paperOption(k));
      assert.ok(check,'restored swatch checked: '+k);await key('Escape');
    }
    console.log('PASS 8 labelled paper swatches: keyboard, focus, 5 widths, all-paper reload; implicit Freeform preserved after first save');
    // Native shortcut must honor private-vs-response ink just like the Print / PDF button.
    await navigate('#more?id=213');await wait('document.querySelector("#nw-adopt-legacy-ink")?.checkVisibility()');await setMode('ink');
    assert.equal((await snap(213)).paper,'dotted','an explicit legacy paper choice beats migration default');
    assert.ok((await snap(213)).hasLegacySketch && (await snap(213)).strokes.length===0);
    await js(()=>window.dispatchEvent(new Event('beforeprint')));
    assert.equal(await get(()=>document.getElementById('nw-prompt-print-host')?.querySelectorAll('.nwp-ink').length),0,'legacy sketch remains private on native print');
    await js(()=>window.dispatchEvent(new Event('afterprint')));await click('#nw-adopt-legacy-ink');
    assert.ok(!(await snap(213)).hasLegacySketch && (await snap(213)).strokes.length===1,'learner may explicitly promote old sketch');
    assert.equal(await get(k=>localStorage.getItem(k),inkPrefix+'sketch:213'),initial[inkPrefix+'sketch:213'],'adoption does not mutate original stroke data');
    await js(()=>window.dispatchEvent(new Event('beforeprint')));
    assert.ok(await get(()=>!!document.querySelector('#nw-prompt-print-host .nwp-ink > path')),'adopted handwriting reaches printed response');
    await js(()=>window.dispatchEvent(new Event('afterprint')));

    console.log('PASS inline Roman/direct + danda, original text/plan/entry ink, per-entry paper and response/blank PDFs; legacy work unmodified');
  }
  if(all||opts.has('--focus')||opts.has('--notes')){
    // The focus feature is a presentation change, not a new note. Exercise the SAME input
    // nodes, storage boundary and authored work rather than comparing an empty screenshot.
    const entry='#nw-focus-toggle', exit='#nw-focus-exit', overlay='.nw-writing-focus',
      symbols='.drawer-symbols', danda='#devanagari-helpers button[data-char="।"]', outline='#nw-compose-plan',
      canvas='#nw-entry-canvas', paper='#nw-entry-paper-toggle', roman='#nw-roman-toggle';
    const nth=191, primed='पहिलो अक्षर अन्तिम अक्षर', privatePlan='a private idea that must not be visible in Focus';
    const p=[{points:[{x:.21,y:.25,p:.5,t:0},{x:.54,y:.61,p:.5,t:0}]}];
    const read=()=>get(n=>{const detail={num:n,result:null};window.dispatchEvent(new CustomEvent('nepali:writing-entry-snapshot',{detail}));return detail.result;},nth);
    const press=sel=>get(s=>document.querySelector(s)?.getAttribute('aria-pressed')==='true',sel);
    const mode=async which=>{const sel=which==='type'?'#nw-entry-type':'#nw-entry-handwrite';if(!await press(sel))await click(sel);};
    const setDisclosure=async (sel,on)=>{if(await get(s=>document.querySelector(s).open,sel)!==on)await click(sel+' > summary');};
    const inFocus=()=>js(()=>!!document.querySelector('body[data-writing-focus] .nw-writing-focus')&&document.querySelector('#nw-focus-exit')?.checkVisibility());
    // A real press on the one original symbols disclosure must not move the paper.
    // Check viewport position as well as dialog-relative content position: a scrollbar
    // jump can otherwise hide an in-flow panel above the writing area.
    const geometry=surface=>get(async sel=>{
      await document.fonts.ready;await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
      const d=document.querySelector('.nw-writing-focus'),a=document.querySelector(sel),s=d.querySelector('.drawer-symbols'),
        h=d.querySelector('#nw-focus-title'),hr=h.getBoundingClientRect(),hs=getComputedStyle(h),
        r=a.getBoundingClientRect(),b=d.getBoundingClientRect(),summary=s.querySelector('summary'),sr=summary.getBoundingClientRect(),
        key=s.querySelector('button[data-char="।"]'),kr=key.getBoundingClientRect();
      const sw=document.documentElement.clientWidth,v=window.visualViewport,
        left=v?.offsetLeft??0,top=v?.offsetTop??0,right=left+(v?.width??innerWidth),bottom=top+(v?.height??innerHeight);
      const edges={left:b.left-left,top:b.top-top,right:b.right-right,bottom:b.bottom-bottom};
      return {fills:Object.values(edges).every(n=>Math.abs(n)<=1),edges,y:r.top,contentY:r.top-b.top+d.scrollTop,side:{x:sr.left,w:sr.width,y:sr.top,h:sr.height},paper:{left:r.left,right:r.right},
        key:{left:kr.left,right:kr.right},original:s===window.__originalSymbols&&key===window.__originalKey&&s.parentElement?.id==='nw-focus-symbols-rail',open:s.open,
        titleHidden:!h.checkVisibility()||hs.visibility==='hidden'||(hr.width<=2&&hr.height<=2&&/hidden|clip/.test(hs.overflow))||hs.clipPath==='inset(50%)',
        wrap:document.documentElement.scrollWidth<=sw+1&&d.scrollWidth<=d.clientWidth+1&&b.left>=-1&&b.right<=sw+1&&
          sr.left>=-1&&sr.right<=sw+1&&r.left>=-1&&r.right<=sw+1&&(!s.open||(kr.width>0&&kr.left>=-1&&kr.right<=sw+1))};
    },surface);
    const pointerPress=async sel=>{
      const pt=await get(s=>{const n=document.querySelector(s),r=n.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
        if(!n.contains(document.elementFromPoint(x,y)))throw Error('Unreachable disclosure target: '+s+' at '+[x,y]);return{x,y};},sel);
      for(const type of ['mousePressed','mouseReleased'])await c('Input.dispatchMouseEvent',{...pt,type,button:'left',buttons:type==='mousePressed'?1:0,clickCount:1});
    };
    const verifySteadyPaper=async (surface,width)=>{
      const initial=await geometry(surface);assert.ok(!initial.open&&initial.wrap&&initial.original&&initial.titleHidden&&initial.fills,'Focus covers all four visual viewport edges at '+width+': '+JSON.stringify(initial));
      for(const on of [true,false]){
        await pointerPress(symbols+' > summary');const now=await geometry(surface);
        assert.equal(now.open,on,'actual pointer press toggles original symbol palette');
        assert.ok(now.original&&now.wrap&&now.titleHidden&&now.fills,'original palette fits full screen without duplicate title @'+width+': '+JSON.stringify(now));
        assert.ok(Math.abs(initial.paper.left-now.paper.left)<=1&&Math.abs(initial.paper.right-now.paper.right)<=1,
          'symbol toggle resizes the writing surface at '+width+': '+JSON.stringify({initial,now}));
        if(on&&width>=960)assert.ok(now.key.right<=now.paper.left+1||now.key.left>=now.paper.right-1,
          'desktop symbol keys belong beside the paper, not above it @'+width+': '+JSON.stringify(now));
        assert.ok(Math.abs(initial.y-now.y)<=1&&Math.abs(initial.contentY-now.contentY)<=1,
          'symbol rail moves '+surface+' @'+width+' (before '+JSON.stringify(initial)+'; after '+JSON.stringify(now)+')');
      }
      return Number(initial.y.toFixed(1));
    };
    const assertExited=async()=>{await wait('!document.body.hasAttribute("data-writing-focus")&&!document.querySelector(".nw-writing-focus")');
      assert.ok(!await visible(exit),'exit only in focus mode');assert.ok(await js(()=>!document.getElementById('nw-focus-backdrop')&&!document.querySelector('.topbar')?.inert),'no orphaned backdrop or inert site navigation');};
    await size(1280);await navigate('#more?id='+nth);await wait('document.querySelector("#nw-focus-toggle")');
    await get(({n,text,plan,ink,key,prefix})=>{
      const all=JSON.parse(localStorage.getItem(key)||'{}');all[n]=text;localStorage.setItem(key,JSON.stringify(all));
      localStorage.setItem(prefix+'plan:'+n,JSON.stringify({template:'own',notes:plan}));
      localStorage.setItem(prefix+'paper:'+n,'practice');
      localStorage.setItem(prefix+'sketch:'+n,JSON.stringify(ink));localStorage.setItem(prefix+'response-ink:'+n,'1');
    },{n:nth,text:primed,plan:privatePlan,ink:p,key:draftKey,prefix:inkPrefix});
    let expected=primed,expectedInk=p;
    const measured=[];
    for(const width of [1280,960,390,320]){
      await c('Emulation.setDeviceMetricsOverride',{width,height:width===320?568:width===390?696:850,deviceScaleFactor:1,mobile:width<500});
      await navigate('#more?id='+nth);await wait('document.querySelector("#nw-focus-toggle") && document.querySelector("#nw-roman-toggle")');
      await mode('type');if(!await press(roman))await click(roman);
      if(!await visible(outline))await click('#nw-outline-toggle');
      const ordinary=await js(()=>{const h=document.querySelector('#nw-focus-title'),r=h.getBoundingClientRect(),s=document.querySelector('.drawer-symbols');
        window.__originalSymbols=s;window.__originalKey=s.querySelector('button[data-char="।"]');window.__originalSymbolParent=s.parentNode;
        return {visible:h.checkVisibility()&&r.height>8&&r.width>8,text:h.textContent.trim()};});
      assert.ok(ordinary.visible&&ordinary.text,'normal writer has its note heading');
      const initiallyOpen=width===960;await setDisclosure(symbols,initiallyOpen);
      // Native keyboard focus and a selection that is not the end of the answer.
      await get(s=>{const t=document.querySelector(s);t.focus();t.setSelectionRange(1,1);window.__focusNodes=[t,document.querySelector('#nw-entry-canvas'),document.querySelector('#prompt-drawer-modal')];},response);
      const initial=await read();assert.deepEqual(initial.strokes,expectedInk);assert.equal(initial.paper,'practice');assert.equal(initial.text,expected);
      await focus(entry);await key('Enter');await wait('document.body.hasAttribute("data-writing-focus") && document.querySelector("#nw-focus-exit")?.checkVisibility()');
      assert.ok(await inFocus());assert.ok(!await visible(outline));assert.ok(!await visible(paper),'paper already chosen; no settings in Focus');
      assert.ok(await visible(response)&&!await visible(canvas),'typed surface present without a second sketch area');
      const identity=await js(()=>{const root=document.querySelector('.nw-writing-focus'),t=document.querySelector('#drawer-textarea'),c=document.querySelector('#nw-entry-canvas'),d=document.querySelector('#prompt-drawer-modal');
        const box=root.getBoundingClientRect(),q=document.querySelector('#drawer-prompt-nepali'),head=document.querySelector('#nw-focus-title'),r=t.getBoundingClientRect(),x=document.querySelector('#nw-focus-exit').getBoundingClientRect();
        return {original:[t,c,d].every((v,i)=>v===window.__focusNodes[i]),within:root.contains(t)&&root.contains(c),only:[...root.querySelectorAll('textarea')].filter(e=>e.checkVisibility()).length,
          text:head?.checkVisibility()&&head.textContent.trim().length>0,question:q?.checkVisibility()&&q.textContent.trim().length>0,wrap:document.documentElement.scrollWidth<=innerWidth+1,
          fits:box.x>=-1&&box.right<=innerWidth+1&&r.width>145&&r.x>=-1&&r.right<=innerWidth+1&&x.x>=-1&&x.right<=innerWidth+1};});
      assert.ok(identity.original&&identity.within&&identity.only===1&&identity.question&&identity.wrap&&identity.fits,
        'focus identity, readable prompt, one main area, no phone overflow at '+width+': '+JSON.stringify(identity));
      assert.equal(await get(s=>document.querySelector(s).selectionStart,response),1,'Focus preserves typing caret');
      const typedY=await verifySteadyPaper(response,width);
      if(width===390){
        // Resize an already-open Focus workspace (not a simulated hardware keyboard).
        for(const h of [440,696]){
          await c('Emulation.setDeviceMetricsOverride',{width,height:h,deviceScaleFactor:1,mobile:true});
          const resized=await geometry(response);assert.ok(resized.fills&&resized.wrap,'Focus tracks changed viewport height '+h+': '+JSON.stringify(resized));
        }
        // Pinch-style zoom changes the visual viewport without shrinking layout width.
        await c('Emulation.setPageScaleFactor',{pageScaleFactor:1.25});
        try{
          await wait('visualViewport.width < document.documentElement.clientWidth-20');
          const zoomed=await geometry(response);assert.ok(zoomed.fills&&zoomed.wrap,'Focus follows visual rather than layout viewport: '+JSON.stringify(zoomed));
        }finally{await c('Emulation.setPageScaleFactor',{pageScaleFactor:1});}
      }
      for(let i=0;i<6;i++){await key('Tab','Tab',9);assert.ok(await js(()=>document.querySelector('.nw-writing-focus').contains(document.activeElement)),'Tab stays inside focus surface');}

      await focus(exit);await c('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'Tab',code:'Tab',modifiers:8,windowsVirtualKeyCode:9});
      await c('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',modifiers:8,windowsVirtualKeyCode:9});
      assert.ok(await js(()=>document.querySelector('.nw-writing-focus').contains(document.activeElement)&&document.activeElement.id!=='nw-focus-exit'),'reverse Tab wraps inside');
      // In Focus, the learner's chosen Roman keyboard still works on the same native editor.
      if(width===1280){
        await focus(response);for(const ch of 'namaste ')await c('Input.insertText',{text:ch});
        expected=expected.slice(0,1)+'नमस्ते '+expected.slice(1);
        assert.equal((await read()).text,expected,'Roman conversion remains live without its settings toolbar');
        await get(s=>document.querySelector(s).setSelectionRange(1,1),response);
      }
      assert.ok(await visible(symbols+' > summary'));await setDisclosure(symbols,true);assert.equal(await get(s=>document.querySelectorAll(s).length,danda),1);
      assert.ok(!await js(()=>!!document.querySelector('#nw-insert-danda')),'duplicate Roman toolbar danda not rendered');
      assert.ok(await visible(danda));await click(danda);expected=expected.slice(0,1)+'।'+expected.slice(1);
      assert.equal((await read()).text,expected,'existing palette inserts literal danda at the selected caret, once');
      // Inserting a mark can return focus to the paper and dismiss the mobile popup.
      // Reopen it, then put keyboard focus INSIDE it before pressing Escape exactly once.
      await setDisclosure(symbols,true);await focus(danda);
      assert.ok(await js(()=>document.querySelector('.drawer-symbols[open]')?.contains(document.activeElement)),'Escape starts inside an open palette');
      await key('Escape');await assertExited();
      assert.equal(await js(()=>document.activeElement?.id),'nw-focus-toggle','one Escape returns directly to the original Focus launch control');
      const normal=await js(()=>{const s=document.querySelector('.drawer-symbols'),h=document.querySelector('#nw-focus-title');
        return {original:s===window.__originalSymbols&&s.parentNode===window.__originalSymbolParent,open:s.open,heading:h.checkVisibility()&&h.getBoundingClientRect().height>8?h.textContent.trim():null};});
      assert.deepEqual(normal,{original:true,open:initiallyOpen,heading:ordinary.text},'normal editor heading and original palette/expanded state restored');
      assert.ok(await press(roman));assert.ok(await visible(outline)&&await get(s=>document.querySelector(s).value,outline)===privatePlan,'prior outline and private text restored');
      assert.deepEqual((await read()).strokes,expectedInk);assert.equal((await read()).paper,'practice');assert.equal((await read()).text,expected);
      // Open again in the chosen handwriting mode. The palette is a reference, never an
      // insertion overlay on a hidden textarea. Track the same ink object across transitions.
      await mode('ink');await click(entry);await wait('document.querySelector(".nw-writing-focus")');
      assert.ok(await visible(canvas)&&!await visible(response));assert.ok(await visible(symbols+' > summary'));
      const inkY=await verifySteadyPaper(canvas,width);measured.push({width,typedY,inkY});await setDisclosure(symbols,true);
      const ref=await js(()=>{const group=document.querySelector('.drawer-symbols'),k=group.querySelector('[data-char="।"]');
        if(!k||!k.checkVisibility())return {present:false};k.click();const h=document.querySelector('#nw-entry-canvas').getBoundingClientRect();return {present:true,
          readonly:k.disabled===true||k.getAttribute('aria-disabled')==='true'||!k.matches('button,[role=button]'),canvas:h.width>145&&h.left>=-1&&h.right<=innerWidth+1};});
      assert.ok(ref.present&&ref.readonly&&ref.canvas,'symbols readable but inert in ink mode: '+JSON.stringify(ref));assert.equal((await read()).text,expected);
      if(width===320){
        await setDisclosure(symbols,false);
        const point=await get(async s=>{const cv=document.querySelector(s);cv.scrollIntoView({block:'center',behavior:'instant'});await new Promise(ok=>requestAnimationFrame(ok));
          const r=cv.getBoundingClientRect();for(const x0 of [.4,.6,.2])for(const y0 of [.5,.3,.7]){const x=r.x+r.width*x0,y=r.y+r.height*y0;if(document.elementFromPoint(x,y)===cv&&document.elementFromPoint(x+12,y+8)===cv)return{x,y};}throw Error('Focused phone canvas is not actually drawable');},canvas);
        for(const [action,dx,dy,buttons] of [['mousePressed',0,0,1],['mouseMoved',6,3,1],['mouseReleased',12,8,0]])await c('Input.dispatchMouseEvent',{type:action,x:point.x+dx,y:point.y+dy,button:action==='mouseMoved'?'none':'left',buttons,clickCount:action==='mouseMoved'?0:1});
        const drawn=(await read()).strokes;assert.equal(drawn.length,expectedInk.length+1,'real stroke drawn while focused on phone');assert.deepEqual(drawn.slice(0,-1),expectedInk);expectedInk=drawn;
      }
      if(width===390){
        // Disabled reference keys are never focusable, but their native summary is.
        await setDisclosure(symbols,true);await focus(symbols+' > summary');await key('Escape');
      }else await click(exit);
      await assertExited();assert.ok(await press('#nw-entry-handwrite'));
      const restored=await read();assert.deepEqual(restored.strokes,expectedInk);assert.equal(restored.text,expected);assert.equal(restored.paper,'practice');
    }
    await click(entry);await wait('document.querySelector(".nw-writing-focus")');await evaluate('location.hash="#name"');await wait('document.body.dataset.writingMode==="name"');await assertExited();
    await evaluate('location.hash="#more?id=191"');await wait('document.getElementById("drawer-prompt-num")?.textContent==="#191"&&document.getElementById("prompt-drawer-modal").open');
    assert.equal((await read()).text,expected);await click(entry);await wait('document.querySelector(".nw-writing-focus")');
    await evaluate('location.hash="#more?id=192"');await wait('document.getElementById("drawer-prompt-num")?.textContent==="#192"');await assertExited();
    assert.equal(await get(s=>document.querySelector(s).value,response),'','switching focus documents does not leak previous response');
    await navigate('#more?id=191');await wait('document.getElementById("drawer-textarea")?.value==='+JSON.stringify(expected));assert.deepEqual((await read()).strokes,expectedInk);
    console.log('PASS Focus fills all four visual viewport edges; one Escape leaves the open palette and Focus; original symbols rail opens/closes without moving the top of typed or handwritten paper; no viewport or dialog overflow; Focus hides only the redundant heading',JSON.stringify(measured));
    console.log('PASS Focus keeps one original editor/canvas, prompt, sole danda palette, typed/ink state, outline, paper and Roman mode; Escape, phone layout, reload and route cleanup');
  }
  if(opts.has('--polish')){
    const captures=process.env.WRITING_QA_FRAMES,problems=[],measurements=[],thumbProblems=[];
    const assertThumb=async(id,width,theme)=>{
      const m=await get(async s=>{await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));const btn=document.querySelector(s),grp=btn.parentElement,st=getComputedStyle(grp,'::before'),b=btn.getBoundingClientRect(),g=grp.getBoundingClientRect(),x=new DOMMatrix(st.transform==='none'?undefined:st.transform).e;
        return {button:+b.width.toFixed(1),group:+g.width.toFixed(1),thumb:parseFloat(st.width),tracks:getComputedStyle(grp).gridTemplateColumns,duration:st.transitionDuration,dx:+(g.left+(parseFloat(st.left)||0)+x-b.left).toFixed(1),dw:+(parseFloat(st.width)-b.width).toFixed(1),content:st.content};
      },id);if(!(m.content!=='none'&&m.duration.split(',').every(v=>parseFloat(v)===0)&&Math.abs(m.dx)<=2&&Math.abs(m.dw)<=2))thumbProblems.push({id,width,theme,...m});
    };
    const snap=async(name)=>{if(captures){const {data}=await c('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(path.join(captures,name+'.png'),Buffer.from(data,'base64'));}};
    const layout=(select)=>get(select=>{
      const container=document.querySelector(select),problem=[],small=[],dim=[];
      const color=s=>(s.match(/[.\d]+/g)||[]).map(Number);
      const luminance=rgb=>rgb.slice(0,3).map(n=>{n/=255;return n<.04045?n/12.92:((n+.055)/1.055)**2.4;}).reduce((r,x,i)=>r+x*[.2126,.7152,.0722][i],0);
      const acc=n=>n.getAttribute('aria-label')||n.innerText?.trim()||n.title||n.getAttribute('placeholder')||[...(n.labels||[])].map(t=>t.innerText).join(' ');
      const nodes=[...container.querySelectorAll('button,summary,select,input:not([type=hidden])'),...document.querySelectorAll('.writing-mode-switcher [aria-selected=true] .mode-tab-title')].filter(n=>n.checkVisibility()&&!n.matches(':disabled'));
      for(const n of nodes){
        const b=n.getBoundingClientRect();if(!b.width||!b.height||n.closest('details:not([open])')&&n!==n.closest('details:not([open])')?.querySelector(':scope > summary'))continue;
        const label=acc(n);if(!label){problem.push((n.id||n.className)+' unnamed');continue}
        const hit=n.labels?.length?n.labels[0].getBoundingClientRect():b;
        if(n.tagName!=='STRONG'&&(hit.width<24||hit.height<24))small.push(label+' '+hit.width.toFixed(0)+'×'+hit.height.toFixed(0));
        if(n instanceof HTMLInputElement||n instanceof HTMLSelectElement||b.top<0||b.top>innerHeight||b.left<0||b.right>innerWidth)continue;
        const st=getComputedStyle(n),fg=color(st.color);let bg=null,el=n;
        while(el){const cs=getComputedStyle(el),v=color(cs.backgroundColor);if(cs.backgroundImage!=='none')break;if((v.length===3||v[3]>.99)){bg=v;break}if(v[3]>0)break;el=el.parentElement;}
        if(!bg||!fg.length||!label||!n.innerText?.trim())continue;
        const L=luminance(fg),B=luminance(bg),contrast=(Math.max(L,B)+.05)/(Math.min(L,B)+.05);
        if(contrast<4.49)dim.push([label.slice(0,34),+contrast.toFixed(2),st.color,bg.join(',')]);
      }
      const sw=document.documentElement.scrollWidth,cw=document.documentElement.clientWidth;
      if(sw>cw+1)problem.push('document '+sw+' > viewport '+cw);
      return {problem,small:[...new Set(small)].slice(0,6),dim:dim.slice(0,12)};
    },select);
    for(const width of [320,390,960,1280]){
      await c('Emulation.setDeviceMetricsOverride',{width,height:width===320?568:width===390?744:850,deviceScaleFactor:1,mobile:width<500});
      for(const theme of ['light','dark']){
        for(const [label,hash,region,marker] of [
          ['letters','#char='+encodeURIComponent('क'),'#section-characters','#nw-trace'],
          ['copy','#name','#section-name-studio','#nw-text-trace'],
          ['gallery','#more','#section-prompts','#prompts-view-drafts'],
          ['writer','#more?id=2','#prompt-drawer-modal','#nw-entry-paper-toggle']]){
          await navigate(hash);await wait('document.querySelector('+JSON.stringify(marker)+')?.checkVisibility()');
          if(await js(()=>document.documentElement.dataset.theme)!==theme){await click('#theme-toggle');await wait('document.documentElement.dataset.theme==='+JSON.stringify(theme));}
          // Evaluate real keyboard state and actual reduced-motion preference, not CSS syntax.
          assert.ok(await js(()=>matchMedia('(prefers-reduced-motion: reduce)').matches));
          if(label==='letters'||label==='copy'){
            const stage=label==='letters'?'.nw-shell .nw-paper':'#nw-text-paper',ids=label==='letters'?['#nw-trace','#nw-write','#nw-watch']:['#nw-text-trace','#nw-text-write','#nw-text-study'];
            const bounds=async()=>get(async s=>{await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));const r=document.querySelector(s).getBoundingClientRect();return [r.left,r.top+scrollY,r.width];},stage);
            const start=await bounds();for(const id of ids){await focus(id);await key('Enter');assert.equal(await get(s=>document.querySelector(s).getAttribute('aria-pressed'),id),'true');
              await assertThumb(id,width,theme);const end=await bounds(),delta=end.map((n,i)=>+(n-start[i]).toFixed(1));if(delta.some(x=>Math.abs(x)>1))measurements.push({width,theme,label,id,delta});}
          }
          if(label==='gallery'){
            const t='#nw-prompt-theme-toggle',menu='#nw-prompt-theme-menu';await wait('document.querySelector("#nw-prompt-theme-toggle")?.checkVisibility()');
            await focus(t);await key('Enter');await wait('document.querySelector("#nw-prompt-theme-menu")?.checkVisibility()');
            assert.equal(await js(()=>document.querySelectorAll('#nw-prompt-theme-menu [role=option]').length),15,'all 14 themes and All available');
            const before=await js(()=>window.scrollY);await key('End','End',35);
            const opts=await get(s=>{const list=document.querySelector(s),b=list.getBoundingClientRect(),o=document.activeElement,r=o.getBoundingClientRect();
              return {v:o.dataset.value,inside:b.left>=-1&&b.right<=innerWidth+1&&b.top>=-1&&b.bottom<=innerHeight+1&&r.top>=b.top-1&&r.bottom<=b.bottom+1,
                hit:o.contains(document.elementFromPoint(r.left+r.width*.5,r.top+r.height*.5)),scroll:scrollY,position:getComputedStyle(list).position,rect:[b.x,b.y,b.width,b.height],opt:[r.x,r.y,r.width,r.height]};},menu);
            assert.ok(opts.v==='14'&&opts.inside&&opts.hit&&Math.abs(opts.scroll-before)<=1,'last theme reachable without moving page '+[width,theme]+': '+JSON.stringify(opts));
            await snap([width,theme,'theme-palette'].join('-'));await key('Enter');
            assert.equal(await js(()=>document.querySelector('#prompts-category-dropdown').value),'14');assert.equal(await js(()=>document.activeElement.id),'nw-prompt-theme-toggle');
            await key('Enter');await key('Home','Home',36);await key('Escape');assert.equal(await js(()=>document.querySelector('#prompts-category-dropdown').value),'14','Escape does not apply transient highlight');
            await focus(t);await key('ArrowDown','ArrowDown',40);await key('Home','Home',36);await key('Enter');assert.equal(await js(()=>document.querySelector('#prompts-category-dropdown').value),'all');
            const stamps=await js(()=>[...document.querySelectorAll('.nw-gallery-theme .nw-theme-emblem')].map(e=>{const a=getComputedStyle(e),b=e.getBoundingClientRect();
              return {url:a.backgroundImage!=='none'?a.backgroundImage:(e.querySelector('img')?.currentSrc||''),w:b.width,h:b.height,scheme:a.colorScheme};}));
            assert.equal(new Set(stamps.map(e=>e.url)).size,14,'each gallery theme displays its own full-color art, not a shared glyph');
            assert.ok(stamps.every(e=>e.w>=22&&e.h>=22&&!!e.url),'bad editorial stamp size/source');
          }
          if(label==='writer'){
            for(const control of ['#nw-entry-handwrite','#nw-entry-type']){await focus(control);await key('Enter');await assertThumb(control,width,theme);}
            await focus(marker);await key('Enter');await wait('document.querySelector("#nw-paper-menu").checkVisibility()');await key('End','End',35);await key('Enter');assert.ok(!await visible('#nw-paper-menu'));
            await focus(marker);await key('Enter');await key('Escape');assert.equal(await js(()=>document.activeElement.id),'nw-entry-paper-toggle');
          }
          await js(()=>{document.activeElement?.blur?.();window.scrollTo({top:0,behavior:'instant'});});
          await js(async()=>{await Promise.race([Promise.allSettled(document.getAnimations().filter(a=>(a.effect?.getComputedTiming().endTime??Infinity)<700).map(a=>a.finished)),new Promise(ok=>setTimeout(ok,250))]);});
          const a=await layout(region);if(a.problem.length||a.small.length||a.dim.length)problems.push({width,theme,label,...a});
          await snap([width,theme,label].join('-'));
        }
      }
    }
    const nav='.writing-mode-switcher';
    const routeModes=['characters','name','prompts'];
    const auditNav=async motion=>{
      await wait('document.querySelector(".writing-mode-switcher").dataset.navIndicator==="ready"');
      return await get(async motion=>{
        if(motion)await new Promise(ok=>setTimeout(ok,260));
        await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
        const b=document.querySelector('.writing-mode-switcher'),sel=b.querySelector('[aria-selected=true]'),bar=b.getBoundingClientRect(),s=sel.getBoundingClientRect(),sty=getComputedStyle(b,'::before'),m=new DOMMatrix(sty.transform==='none'?undefined:sty.transform);
        const focus=sel.querySelector('.mode-tab-title')||sel,rgba=v=>v.match(/[.\d]+/g).map(Number),l=rgb=>rgb.slice(0,3).map(c=>{c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4}).reduce((a,v,i)=>a+[.2126,.7152,.0722][i]*v,0);
        let n=focus,bg=[255,255,255];while(n){const col=rgba(getComputedStyle(n).backgroundColor);if(col.length===3||col[3]>.999){bg=col;break}n=n.parentElement}
        const a=l(rgba(getComputedStyle(focus).color)),c=l(bg),ratio=(Math.max(a,c)+.05)/(Math.min(a,c)+.05),tabs=[...b.querySelectorAll('[role=tab]')];
        const labelFits=t=>{
          const h=t.querySelector('.mode-tab-title'),r=t.getBoundingClientRect();if(!h)return false;
          const range=document.createRange();range.selectNodeContents(h);return [...range.getClientRects()].every(o=>o.left>=r.left-1&&o.right<=r.right+1&&o.top>=r.top-1&&o.bottom<=r.bottom+1);
        };
        const button=[...document.querySelectorAll('#nw-sheet-toggle,#nw-text-top-worksheet')].find(x=>x.checkVisibility()),w=button?.getBoundingClientRect();
        return {mode:document.body.dataset.writingMode,delta:[Math.abs(m.e-(s.left-bar.left+b.scrollLeft)),Math.abs(parseFloat(sty.width)-s.width)],duration:sty.transitionDuration,
          contrast:+ratio.toFixed(2),labels:tabs.every(labelFits),worksheet:!w||w.right<=innerWidth+1&&w.left>=-1&&tabs.every(t=>Math.min(w.right,t.getBoundingClientRect().right)-Math.max(w.left,t.getBoundingClientRect().left)<=1)};
      },motion);
    };
    for(const width of [320,390,960,1280]){
      await size(width);await navigate('#char='+encodeURIComponent('क'));
      for(const theme of ['light','dark']){
        if(await js(()=>document.documentElement.dataset.theme)!==theme)await click('#theme-toggle');
        for(const [i,id] of ['practice','name','more'].entries()){
          const selector='#tab-btn-'+id;
          if(i===0)await click(selector);
          else {await focus('#tab-btn-'+['practice','name'][i-1]);await key('ArrowRight','ArrowRight',39);}
          await wait('document.body.dataset.writingMode==='+JSON.stringify(routeModes[i]));
          const state=await auditNav(false);assert.ok(state.labels&&state.worksheet&&state.delta.every(v=>v<=1)&&state.duration.split(',').every(t=>parseFloat(t)===0)&&state.contrast>=4.5,'reduced/dark/geometry nav @'+[width,theme,id]+': '+JSON.stringify(state));
        }
        await evaluate('location.hash="#name"');await wait('document.body.dataset.writingMode==="name"');await evaluate('location.hash="#more"');await wait('document.body.dataset.writingMode==="prompts"');await evaluate('history.back()');await wait('document.body.dataset.writingMode==="name"');const back=await auditNav(false);assert.ok(back.delta.every(v=>v<=1),'underline restores on browser Back');
      }
    }
    await c('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
    await click('#tab-btn-more');await wait('document.body.dataset.writingMode==="prompts"');
    const normal=await auditNav(true);assert.ok(normal.delta.every(v=>v<=1)&&normal.duration.split(',').some(t=>parseFloat(t)>0),'normal-motion underline settles on selected tab');
    await size(320);const resized=await auditNav(true);assert.ok(resized.delta.every(v=>v<=1),'underline settles on same active item after resize');
    await c('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
    console.log('PASS native Tab/Arrow switching, viewport resize, URL Back, four-width tab label and worksheet fit, dark/light contrast, moving underline and instant reduced motion.');
    if(captures)await writeFile(path.join(captures,'audit.json'),JSON.stringify({problems,measurements,thumbProblems},null,2));
    assert.deepEqual(thumbProblems,[],'active segmented thumbs must cover the selected buttons');
    console.log('Polish: measured writing-surface movements',JSON.stringify(measurements));
    console.log('Polish: potential contrast and target findings',JSON.stringify(problems));
    assert.ok(problems.every(x=>!x.problem.length),'unnamed control or horizontal overflow: '+JSON.stringify(problems.filter(x=>x.problem.length)));
    console.log('PASS all three Writing sections and prompt editor in both themes with reduced motion, keyboard, four viewport sizes; disposable profile.');
  }
  assert.deepEqual(errors,[],'uncaught app exception');assert.deepEqual(missing,[],'unavailable local assets');
} finally {
  clearTimeout(timer);if(chrome.exitCode===null&&!chrome.signalCode){const stopped=new Promise(ok=>chrome.once('close',ok));chrome.kill();await Promise.race([stopped,delay(1500)])}
  server.closeAllConnections();await new Promise(ok=>server.close(ok));await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:100});
}
