// Browser smoke tests run against the staged production site, not a DOM mock.
import { createServer } from 'node:http'
import { createReadStream, promises as fs } from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
const site=path.resolve(process.argv[2]||'_site')
const require=createRequire(path.resolve('.artico-upstream/package.json'))
const { chromium }=require('playwright')
const prefix='/learn-nepalilanguage/'
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.mp3':'audio/mpeg','.woff2':'font/woff2','.wasm':'application/wasm'}
const server=createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost')
    if(!url.pathname.startsWith(prefix)){res.writeHead(404).end();return}
    let name=decodeURIComponent(url.pathname.slice(prefix.length))
    if(!name||name.endsWith('/'))name+='index.html'
    const file=path.resolve(site,name)
    if(!file.startsWith(site+path.sep)){res.writeHead(403).end();return}
    const stat=await fs.stat(file)
    res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream')
    res.setHeader('Content-Length',stat.size)
    createReadStream(file).pipe(res)
  }catch{res.writeHead(404).end()}
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const base='http://127.0.0.1:'+server.address().port+prefix
const browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})})
const errors=[]
const check=async(label,fn)=>{await fn();console.log('PASS '+label)}
try{
  const page=await browser.newPage({viewport:{width:1280,height:900}})
  page.on('pageerror',error=>errors.push(String(error.stack||error)))
  await page.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort())
  await check('History has ten landscape PNGs and no language selector strip',async()=>{
    await page.goto(base+'index.html?learn=en#history',{waitUntil:'domcontentloaded'})
    const chapter=page.locator('#main-content-inner[data-lesson-id="history"]')
    await chapter.waitFor()
    const images=chapter.locator('.history-illustration img')
    assert.equal(await images.count(),10)
    assert.equal(await chapter.locator('img[src$="king_mahendra_illustration.png"],img[src$="prithvi_narayan_shah_unification_illustration.png"]').count(),2)
    assert.equal(await page.locator('#course-language-controls').count(),0)
    for(let i=0;i<10;i++){
      const img=images.nth(i)
      await img.scrollIntoViewIfNeeded()
      const info=await img.evaluate(async element=>{
        await element.decode()
        const rect=element.getBoundingClientRect()
        return {src:element.currentSrc,width:element.naturalWidth,height:element.naturalHeight,ratio:rect.width/rect.height}
      })
      assert(info.src.endsWith('.png'),'History image is not PNG: '+info.src)
      const authored=info.src.endsWith('king_mahendra_illustration.png')||info.src.endsWith('prithvi_narayan_shah_unification_illustration.png')
      assert.equal(info.width,authored?1536:900)
      assert.equal(info.height,authored?512:600)
      assert(Math.abs(info.ratio-info.width/info.height)<0.03,'History image is not displayed at its native landscape ratio')
    }
    await page.setViewportSize({width:390,height:844})
    const bounds=await images.first().boundingBox()
    assert(bounds&&bounds.width<=390&&Math.abs(bounds.width/bounds.height-1.5)<0.02,'Mobile history image is not responsive')
    await page.setViewportSize({width:1280,height:900})
  })
  await check('No language selector strip on checkpoint or course lessons',async()=>{
    for(const lesson of ['checkpoint','lesson-01']){
      await page.goto(base+'index.html?learn=en#'+lesson,{waitUntil:'domcontentloaded'})
      await page.locator('#main-content-inner[data-lesson-id="'+lesson+'"]').waitFor()
      assert.equal(await page.locator('#course-language-controls, #course-language-select').count(),0)
    }
  })
  await page.goto(base+'index.html#lesson-01',{waitUntil:'domcontentloaded'})
  const sidebar=page.locator('#vocabulary-library-link')
  await sidebar.waitFor()
  await check('Topbar has no duplicate Vocabulary link',async()=>assert.equal(await page.locator('.topbar a[data-course-ui="vocabulary"],.topbar a[href="vocabulary.html"]').count(),0))
  await sidebar.click()
  const frame=page.frameLocator('#embedded-vocabulary')
  await check('Sidebar opens integrated directory',async()=>{
    await frame.locator('.vl-lesson-link').first().waitFor({timeout:30000})
    assert.equal(await frame.locator('.vl-lesson-link').count(),78)
    assert.equal(new URL(page.url()).hash,'#vocabulary')
    assert.equal(new URL(page.url()).pathname,prefix+'index.html')
    assert.equal(await sidebar.getAttribute('aria-current'),'page')
    assert(await page.locator('.topbar').isVisible())
    assert(await page.locator('#sidebar-left').isVisible())
    assert.equal(await frame.locator('.aw-sidebar').isVisible(),false)
    assert.equal(await frame.locator('.aw-mobile-nav').isVisible(),false)
  })
  await check('Body lesson and actual Nepali study cards render',async()=>{
    await frame.locator('.vl-lesson-link[href$="/14"]').click()
    await frame.locator('.vlt-card .nepali-primary').first().waitFor({timeout:30000})
    assert.equal(new URL(page.url()).hash,'#vocabulary/14')
    assert.equal(await frame.locator('.vlt-card .nepali-pending').count(),0)
    assert(await frame.locator('.vlt-card .artico-speak:not([disabled])').count()>0)
    await frame.locator('.bm-motion-frame svg.bm-scene').first().waitFor({state:'visible',timeout:30000})
    await frame.locator('.vv-stage svg.vv-svg').first().waitFor({state:'visible',timeout:30000})
  })
  await check('Back restores directory within the same page',async()=>{
    await page.goBack()
    await frame.locator('.vl-lesson-link').first().waitFor({timeout:30000})
    assert.equal(new URL(page.url()).hash,'#vocabulary')
  })
  await check('Idiom cards render actual SVG artwork, not empty placeholders',async()=>{
    await frame.locator('.vl-lesson-link[href$="/08"]').click()
    const cards=frame.locator('.vlt-card')
    for(const english of ['against the clock','be on the fence / on the fence / sit on the fence','cold feet / get cold feet']){
      const card=cards.filter({hasText:english}).first()
      const art=card.locator('svg.vv-svg')
      await art.waitFor({state:'visible',timeout:30000})
      const bounds=await art.boundingBox()
      assert(bounds&&bounds.width>50&&bounds.height>30,'Artwork has no visible size: '+english)
      assert(await art.locator('path,rect,circle,line,ellipse,polygon,polyline').count()>5,'Empty SVG: '+english)
      const style=await card.locator('.nepali-primary').evaluate(el=>({size:parseFloat(getComputedStyle(el).fontSize),weight:parseInt(getComputedStyle(el).fontWeight),family:getComputedStyle(el).fontFamily}))
      assert(style.size>=16&&style.size<=21,'Oversized Nepali text: '+english+' '+style.size)
      assert.equal(style.weight,500)
      assert(style.family.includes('Noto Sans Devanagari'))
    }
    const clock=cards.filter({hasText:'against the clock'}).first()
    await clock.scrollIntoViewIfNeeded()
    await clock.locator('.vv-stage.is-in-view').waitFor({state:'attached',timeout:10000})
    assert(await clock.locator('svg [class*="vv-anim-"]').evaluateAll(nodes=>nodes.some(node=>{
      const style=getComputedStyle(node)
      return style.animationName!=='none'&&style.animationPlayState==='running'
    })),'Clock illustration has no running animation')
    await frame.getByRole('button',{name:'Practice',exact:true}).click()
    const recall=frame.locator('.vlt-recall-card').filter({hasText:'against the clock'}).first()
    await recall.locator('svg.vv-svg').waitFor({state:'visible',timeout:10000})
    await recall.click()
    assert(await recall.locator('.nepali-primary').isVisible(),'Recall answer did not reveal')
    await page.goBack()
    await frame.locator('.vl-lesson-link').first().waitFor({timeout:30000})
  })
  await check('Number table loads inside course',async()=>{
    await frame.locator('.vl-lesson-link[href$="/02"]').click()
    await frame.locator('.vl02-vocab-table .nepali-primary').first().waitFor({timeout:30000})
    assert.equal(new URL(page.url()).hash,'#vocabulary/02')
  })
  await check('Language changes reuse the same frame',async()=>{
    const oldFrame=await page.locator('#embedded-vocabulary').elementHandle()
    assert.equal(await page.locator('#course-language-controls').count(),0)
    await page.evaluate(() => window.CourseLanguage.setLocale('ja'))
    await frame.locator('.nepali-support[lang="ja"]:visible').first().waitFor({timeout:30000})
    assert(await oldFrame.evaluate(node=>node===document.getElementById('embedded-vocabulary')))
  })
  await check('Returning to course removes the vocabulary frame',async()=>{
    await page.locator('[data-id="lesson-01"]').click()
    await page.locator('#main-content-inner[data-lesson-id="lesson-01"]').waitFor()
    assert.equal(await page.locator('#embedded-vocabulary').count(),0)
    assert.equal(await sidebar.getAttribute('aria-current'),null)
  })
  await check('Old direct link redirects to integrated topic',async()=>{
    const redirected=page.waitForURL(url=>url.pathname===prefix+'index.html'&&url.hash==='#vocabulary/01',{timeout:30000})
    await page.goto(base+'vocab/index.html#/lesson/146/study/01',{waitUntil:'commit'}).catch(error=>{if(!String(error).includes('ERR_ABORTED'))throw error})
    await redirected
    await page.frameLocator('#embedded-vocabulary').locator('.vl01-country-card').first().waitFor({timeout:30000})
  })
  await check('Mobile keeps one navigation shell',async()=>{
    await page.setViewportSize({width:390,height:844})
    await page.goto(base+'index.html?learn=en#lesson-01',{waitUntil:'domcontentloaded'})
    await page.locator('#menu-toggle').click()
    await page.locator('#vocabulary-library-link').click()
    await page.frameLocator('#embedded-vocabulary').locator('.vl-lesson-link').first().waitFor({timeout:30000})
    assert.equal(await page.locator('#sidebar-left').getAttribute('inert'),'')
    assert.equal(await page.frameLocator('#embedded-vocabulary').locator('.aw-mobile-nav').isVisible(),false)
    assert.equal(new URL(page.url()).hash,'#vocabulary')
  })
  await check('The prototype is the public Reading entry and opens its story and word notes',async()=>{
    await page.setViewportSize({width:1280,height:900})
    await page.goto(base+'reading.html',{waitUntil:'domcontentloaded'})
    await page.locator('#main .title').waitFor()
    assert.equal(await page.locator('#main .title').innerText(),'तिर्खाएको काग')
    assert.equal(await page.locator('#index #bookmenu').isVisible(),true)
    assert.equal(await page.locator('#notes .wordhead').innerText(),'काग')
    assert(await page.locator('#main .art img').evaluate(async img=>{await img.decode();return img.naturalWidth>1000}))
    await page.getByRole('button',{name:'Next page',exact:true}).click()
    assert.equal(new URL(page.url()).hash,'#illustrated/crow-picture-reader/2')
    await page.getByRole('button',{name:'गाग्रोमा',exact:true}).click()
    assert.match(await page.locator('#notes .meaning').innerText(),/water pitcher/)
    await page.getByRole('button',{name:'Story collection',exact:true}).click()
    assert.equal(await page.locator('#filterResults .item').count(),22)
    await page.locator('#filterBooks').fill('Junu')
    assert.equal(await page.locator('#filterResults .item').count(),1)
    await page.locator('#filterResults .item').click()
    assert.equal(new URL(page.url()).hash,'#published-nepal-readers/published-junu-chunu')
    assert.equal(await page.locator('.book-prose p[lang=ne]').count(),8)
    await page.setViewportSize({width:390,height:844})
    await page.goto(base+'reading.html#reading',{waitUntil:'domcontentloaded'})
    await page.getByRole('button',{name:'कागलाई',exact:true}).click()
    assert.equal(await page.getByRole('dialog').isVisible(),true)
    assert.match(await page.locator('#panel .meaning').innerText(),/crow/)
    assert(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth))
  })
  await check('Reading uses Yatra One, Writing traces with Mukta Light, and free-writing keeps Kalam',async()=>{
    await page.setViewportSize({width:1280,height:900})
    await page.goto(base+'reading.html#library',{waitUntil:'domcontentloaded'})
    const title=page.locator('.library-story-title').first()
    await title.waitFor({state:'attached',timeout:30000})
    assert((await title.evaluate(el=>getComputedStyle(el).fontFamily)).includes('Yatra One'))
    await page.goto(base+'practice.html',{waitUntil:'domcontentloaded'})
    const character=page.locator('.char-btn').first()
    await character.waitFor({state:'visible',timeout:30000})
    const pickerFont=await character.evaluate(el=>({family:getComputedStyle(el).fontFamily,weight:getComputedStyle(el).fontWeight}))
    assert.match(pickerFont.family,/^["']?Mukta["']?,/)
    assert.equal(pickerFont.weight,'300')
    await character.click()
    const trace=page.locator('.cell-trace .cell-char').first()
    await trace.waitFor({state:'visible'})
    const traceStyle=await trace.evaluate(el=>({family:getComputedStyle(el).fontFamily,weight:getComputedStyle(el).fontWeight,dots:getComputedStyle(el).maskImage}))
    assert.match(traceStyle.family,/^["']?Mukta["']?,/)
    assert.equal(traceStyle.weight,'300')
    assert.match(traceStyle.dots,/radial-gradient/)
    assert((await page.locator('#drawer-textarea').evaluate(el=>getComputedStyle(el).fontFamily)).startsWith('Kalam'))
  })
  await check('Shadowing uses medium weight Noto Sans Devanagari',async()=>{
    await page.goto(base+'shadowing.html#lesson-01',{waitUntil:'domcontentloaded'})
    const phrase=page.locator('.expr-nepali').first()
    await phrase.waitFor({state:'visible',timeout:30000})
    assert((await phrase.evaluate(el=>getComputedStyle(el).fontFamily)).startsWith('"Noto Sans Devanagari"'))
    await page.locator('#start-practice-btn').click()
    const active=page.locator('#card-nepali-text')
    await active.waitFor({state:'visible',timeout:10000})
    const style=await active.evaluate(el=>({font:getComputedStyle(el).fontFamily,weight:getComputedStyle(el).fontWeight}))
    assert(style.font.startsWith('"Noto Sans Devanagari"'))
    assert.equal(style.weight,'500')
  })
  assert.deepEqual(errors,[],'Browser JavaScript errors')
}finally{
  if(errors.length)console.error('Browser errors:',errors)
  await browser.close()
  await new Promise(resolve=>server.close(resolve))
}
