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
    assert(await frame.locator('.bm-motion-frame,.vv-stage').count()>0)
  })
  await check('Back restores directory within the same page',async()=>{
    await page.goBack()
    await frame.locator('.vl-lesson-link').first().waitFor({timeout:30000})
    assert.equal(new URL(page.url()).hash,'#vocabulary')
  })
  await check('Number table loads inside course',async()=>{
    await frame.locator('.vl-lesson-link[href$="/02"]').click()
    await frame.locator('.vl02-vocab-table .nepali-primary').first().waitFor({timeout:30000})
    assert.equal(new URL(page.url()).hash,'#vocabulary/02')
  })
  await check('Language changes reuse the same frame',async()=>{
    const oldFrame=await page.locator('#embedded-vocabulary').elementHandle()
    await page.locator('#course-language-select').selectOption('ja')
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
  assert.deepEqual(errors,[],'Browser JavaScript errors')
}finally{
  if(errors.length)console.error('Browser errors:',errors)
  await browser.close()
  await new Promise(resolve=>server.close(resolve))
}
