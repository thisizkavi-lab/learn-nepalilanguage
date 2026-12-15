import fs from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {execFile,spawn} from 'node:child_process'
import {promisify} from 'node:util'
import vm from 'node:vm'
import {topicLabels,countries,numberNepali,manual,localMonths} from './editorial.mjs'
import {GEMINI,spokenNepali,geminiFilename,isMp3,audioJobs} from './gemini-tts.mjs'
const run=promisify(execFile)
const project=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')
const artico=path.resolve(process.argv[2]||path.join(project,'.artico-upstream'))
const site=path.resolve(process.argv[3]||path.join(project,'_site'))
const web=path.join(artico,'src','web')
const publicDir=path.join(artico,'nepali-public')
const out=path.join(site,'vocab')
const sourcePin='0eefeb5fdcaadcdb4df4ae3dcdc99ba0b2823d36'
const base='/learn-nepalilanguage/vocab/'
const norm=x=>String(x??'').normalize('NFKC').toLocaleLowerCase('en').replace(/[‘’]/g,"'").replace(/\s+/g,' ').replace(/[.!?]+$/,'').trim()
const code=(lesson,term)=>lesson+':'+norm(term)
const readJSON=async p=>JSON.parse(await fs.readFile(p,'utf8'))
const assert=(condition,message)=>{if(!condition)throw new Error(message)}
// Produce real, consistently framed landscape PNGs for the history chapter.
// Keep original source photos/illustrations and their attribution intact.
const historyFraming = {
  prehistoric_village_by_the_mountain_river: 0.75,
  manjushri_drains_the_kathmandu_valley_lake: 0.23,
  ancient_kathmandu_market_square: 0.65,
  malla_era_kathmandu_courtyard_festival: 0.55,
  jung_bahadur_rana: 'portrait',
  jana_andolan_1990: 0.45,
  nepal_united_for_democracy: 0.72,
  modern_kathmandu_street: 0.53,
}
const historyDataFile=path.join(site,'js/data.js')
let historyData=await fs.readFile(historyDataFile,'utf8')
for(const [name,framing] of Object.entries(historyFraming)){
  const relative='assets/history/'+name
  const source=path.join(site,relative+'.webp')
  const target=path.join(site,relative+'.png')
  // Preserve the entire original historical portraits; crop scenes with
  // individually chosen focal points rather than cutting every image centrally.
  const filter=framing==='portrait'
    ? 'format=rgb24,scale=900:600:force_original_aspect_ratio=decrease:flags=lanczos,pad=900:600:(ow-iw)/2:(oh-ih)/2:color=0xece8e1,setsar=1'
    : "format=rgb24,crop=w='min(iw,ih*1.5)':h='min(ih,iw/1.5)':x='(iw-ow)/2':y='(ih-oh)*"+framing+"':exact=1,scale=900:600:flags=lanczos,setsar=1"
  await run('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','1','-i',source,'-vf',filter,'-frames:v','1','-threads','1',target])
  const png=await fs.readFile(target)
  assert(png.subarray(0,8).toString('hex')==='89504e470d0a1a0a' && png.readUInt32BE(16)===900 && png.readUInt32BE(20)===600,'Invalid landscape PNG: '+name)
  const oldRef='src="'+relative+'.webp"'
  assert(historyData.split(oldRef).length===2,'Expected exactly one history image: '+name)
  historyData=historyData.replace(oldRef,'src="'+relative+'.png"')
}
await fs.writeFile(historyDataFile,historyData)
// Fingerprint the two assets responsible for history presentation. Static
// query strings otherwise let an existing browser keep pre-conversion data
// and the previous stylesheet even after a successful Pages deployment.
const historyIndexFile=path.join(site,'index.html')
let historyIndex=await fs.readFile(historyIndexFile,'utf8')
for(const asset of ['js/data.js','css/style.css']){
  const version=createHash('sha256').update(await fs.readFile(path.join(site,asset))).digest('hex').slice(0,16)
  const pattern=new RegExp('(["\\\'])'+asset.replaceAll('.','\\.')+'\\?v=[^"\\\']+\\1','g')
  const matches=[...historyIndex.matchAll(pattern)]
  assert(matches.length===1,'Expected one versioned reference to '+asset)
  historyIndex=historyIndex.replace(pattern,(_,quote)=>quote+asset+'?v='+version+quote)
}
await fs.writeFile(historyIndexFile,historyIndex)
// The authored illustrations are already native landscape PNGs. Never run
// them through the legacy crop/pad pipeline.
for(const name of ['king_mahendra_illustration','prithvi_narayan_shah_unification_illustration']){
  const filename='assets/history/'+name+'.png'
  const image=await fs.readFile(path.join(site,filename))
  assert(image.subarray(0,8).toString('hex')==='89504e470d0a1a0a' && image.readUInt32BE(16)===1536 && image.readUInt32BE(20)===512,'Invalid original illustration: '+name)
  assert(historyData.includes('src="'+filename+'"'),'Missing original illustration reference: '+name)
}
console.log('History: 8 legacy landscape PNGs, 2 newly authored 1536 x 512 illustrations (unchanged)')

const digest=value=>createHash('sha256').update(value).digest('hex').slice(0,32)
const validNepali=value=>typeof value==='string'&&/[\u0900-\u097F]/u.test(value)
const tidy=x=>typeof x==='string'?x.trim():''
const {stdout:head}=await run('git',['rev-parse','HEAD'],{cwd:artico})
assert(head.trim()===sourcePin,'Artico source pin changed: '+head)
const original=vm.runInNewContext((await fs.readFile(path.join(project,'js/vocabulary-data.js'),'utf8'))+'\n; VOCABULARY_DATA;', {window:{}},{timeout:5000})
const sourceRows=original.lessons.flatMap(lesson=>lesson.entries)
assert(original.lessons.length===78&&sourceRows.length===4210,'Unexpected original corpus shape')
const topics=await readJSON(path.join(web,'vocabularyTopics.json'))
const organized=await readJSON(path.join(web,'vocabularyOrganized.json'))
const catalog=await readJSON(path.join(web,'vocabularyCatalog.json'))
const lesson1=await import(pathToFileURL(path.join(web,'vocabularyLesson01.js')).href)
const {numberGroups}=await import(pathToFileURL(path.join(web,'vocabularyLesson02.js')).href)
assert(topics.length===78&&topicLabels.length===78&&organized.lessons.length===76,'Incomplete Artico course')
const lookup=new Map(),used=new Set(),entries={},extras={},audio={},coverage=[],countryData={},topicData={}
function register(row,label){
  const k=code(row.lessonNumber,label)
  if(!norm(label))return
  const a=lookup.get(k)||[]
  if(!a.some(r=>r.id===row.id))a.push(row)
  lookup.set(k,a)
}
for(const row of sourceRows){
  register(row,row.englishHeadword)
  if(Array.isArray(row.recognitionVariants))for(const variant of row.recognitionVariants)if(typeof variant==='string')register(row,variant)
}
function unique(lesson,term){
  const candidates=(lookup.get(code(lesson,term))||[]).filter(r=>validNepali(r.nepaliText))
  if(!candidates.length)return null
  const distinct=new Set(candidates.map(r=>tidy(r.nepaliText)))
  return distinct.size===1?{ne:tidy(candidates[0].nepaliText),roman:tidy(candidates[0].romanization),note:tidy(candidates[0].contextNote),ids:candidates.map(r=>r.id),source:'original-course'}:null
}
function resolve(lesson,term){
  const exact=unique(lesson,term)
  if(exact)return exact
  const parts=String(term).split(/\s+\/\s+/)
  if(parts.length<2)return null
  const values=parts.map(x=>unique(lesson,x))
  if(values.some(x=>!x))return null
  return {ne:[...new Set(values.map(x=>x.ne))].join(' / '),roman:[...new Set(values.map(x=>x.roman).filter(Boolean))].join(' / '),note:values.map(x=>x.note).filter(Boolean).join(' · '),ids:[...new Set(values.flatMap(x=>x.ids))],source:'explicit-alternatives'}
}
function put(lesson,term,override){
  const k=code(lesson,term)
  if(entries[k]&&!override)return entries[k]
  const matched=resolve(lesson,term)
  const value=override?{ne:override,roman:matched?.ne===override?matched.roman:'',note:'',ids:matched?.ids||[],source:'editorial-adaptation'}:matched
  if(!value||!validNepali(value.ne))return null
  entries[k]=value
  for(const id of value.ids)used.add(id)
  return value
}
for(const topic of topics){
  topicData[topic.sourceLesson]=topicLabels[topic.sourceLesson-1]
  put(topic.sourceLesson,topic.topic,topicData[topic.sourceLesson])
}
for(const [k,ne] of Object.entries(manual)){
  const i=k.indexOf(':')
  put(Number(k.slice(0,i)),k.slice(i+1),ne)
}
for(const item of lesson1.countries){
  const [country,nationality]=countries[item.code]||[]
  assert(country&&nationality,'Missing country '+item.code)
  countryData[item.code]={country,nationality}
  put(1,item.country,country);put(1,item.nationality,nationality)
  put(1,item.country+'. '+item.nationality,country+'। '+nationality)
}
for(const group of numberGroups)for(const item of group.items){
  const ne=numberNepali(item,group)
  assert(ne,'Missing number '+item.term)
  put(2,item.term,ne)
}
const combined={4:['eat breakfast / have breakfast','eat lunch / have lunch','eat dinner / have dinner','do the dishes / wash the dishes','drink tea or coffee / have tea or coffee','check your emails / check email'],8:['be on the fence / on the fence / sit on the fence','cold feet / get cold feet','have a heart of gold / heart of gold']}
for(const topic of topics){
  const number=topic.sourceLesson
  const groups=organized.lessons.find(x=>x.sourceLesson===number)?.groups||[]
  const ref=catalog.topics.find(x=>x.sourceLesson===number)
  const terms=new Set(groups.flatMap(g=>g.items.map(x=>x[0])))
  if(number===1){for(const x of lesson1.countries){terms.add(x.country);terms.add(x.nationality)}for(const x of [...lesson1.placeWords,...lesson1.placePhrases])terms.add(x.en)}
  else if(number===2){for(const group of numberGroups)for(const x of group.items)terms.add(x.term)}
  for(const term of [...(ref?.core||[]),...(ref?.extra||[]),...(combined[number]||[])])if(typeof term==='string')terms.add(term)
  if(number===14)for(const term of ['eyelid','pupil','iris'])terms.add(term)
  for(const group of groups)put(number,group.title)
  for(const group of number===2?numberGroups:[])put(number,group.en)
  const missing=[]
  for(const term of terms)if(!put(number,term))missing.push(term)
  coverage.push({lesson:number,topic:topic.topic,terms:terms.size,mapped:terms.size-missing.length,missing})
}
// Retain every source ID. Unmatched rows remain separately accessible.
for(const row of sourceRows){
  if(used.has(row.id))continue
  const rows=extras[row.lessonNumber]||=[]
  rows.push({id:row.id,term:row.englishHeadword,ne:tidy(row.nepaliText),roman:tidy(row.romanization),note:tidy(row.contextNote)})
  put(row.lessonNumber,row.englishHeadword)
}
for(const [index,ne] of localMonths.entries()){
  const term='Bikram Sambat month '+(index+1)
  const rows=extras[3]||=[]
  if(!sourceRows.some(row=>row.lessonNumber===3&&tidy(row.nepaliText)===ne))rows.push({id:'local-month-'+(index+1),term,ne,roman:'',note:'Bikram Sambat calendar'})
  put(3,term,ne)
}
const represented=new Set([...Object.values(entries).flatMap(x=>x.ids),...Object.values(extras).flatMap(a=>a.map(x=>x.id))])
assert(sourceRows.every(r=>represented.has(r.id)),'Original source entries would be lost')
const totals={articoTopics:topics.length,articoTerms:coverage.reduce((s,x)=>s+x.terms,0),mappedArticoTerms:coverage.reduce((s,x)=>s+x.mapped,0),unmappedArticoTerms:coverage.reduce((s,x)=>s+x.missing.length,0),preservedOriginalRows:sourceRows.length,additionalRows:Object.values(extras).flat().length}
console.log('Vocabulary mapping:',JSON.stringify(totals))
await fs.rm(publicDir,{recursive:true,force:true});await fs.mkdir(publicDir,{recursive:true})
for(const name of await fs.readdir(path.join(artico,'public')))if(name.startsWith('vocabulary'))await fs.cp(path.join(artico,'public',name),path.join(publicDir,name),{recursive:true})
await fs.mkdir(path.join(publicDir,'assets'),{recursive:true})
await fs.cp(path.join(artico,'public/assets/vocabulary'),path.join(publicDir,'assets/vocabulary'),{recursive:true})
const audioSrc=path.join(artico,'public/audio/artico-course/v1')
const audioDest=path.join(publicDir,'audio/artico-course/v1')
await fs.mkdir(path.join(audioDest,'index'),{recursive:true})
const englishClips=new Set()
for(let i=1;i<=78;i++){
  const name='vocab-'+String(i).padStart(2,'0')+'.json'
  const file=path.join(audioSrc,'index',name),index=await readJSON(file)
  await fs.copyFile(file,path.join(audioDest,'index',name))
  for(const [,asset] of Object.values(index.clips||{})){
    assert(/^clips\/[a-f0-9]{2}\/[a-f0-9]{24}-[a-f0-9]{12}\.mp3$/.test(asset),'Invalid source clip path')
    englishClips.add(asset)
  }
}
for(const asset of englishClips){
  const dest=path.join(audioDest,asset)
  await fs.mkdir(path.dirname(dest),{recursive:true})
  await fs.copyFile(path.join(audioSrc,asset),dest)
}
console.log('Copied Artico English recordings:',englishClips.size)
const audioDir=path.join(publicDir,'nepali-audio')
await fs.mkdir(audioDir,{recursive:true})
const values=[...new Set([...Object.values(entries).map(x=>x.ne),...Object.values(extras).flat().map(x=>x.ne)].filter(validNepali))]
const geminiDir=path.join(project,'artico-port','gemini-audio')
const vocabAudioDir=path.join(project,'assets','audio','vocab')
let vocabManifestFiles={}
try{
  const manifestCtx={window:{}}
  vm.runInNewContext(await fs.readFile(path.join(project,'js','vocab-audio-manifest.js'),'utf8'),manifestCtx,{timeout:5000})
  vocabManifestFiles=manifestCtx.window?.VOCAB_AUDIO_MANIFEST?.files||{}
}catch(error){if(error.code!=='ENOENT')throw error}
const resolveCuratedVocabMp3=(ne,sentence)=>{
  const raw=String(ne||'').trim()
  const cleaned=raw.replace(/\(.*?\)/g,'').split(';')[0].split('/')[0].trim()
  const stripped=raw.replace(/[।.!?]+$/,'').trim()
  return vocabManifestFiles[raw]||vocabManifestFiles[sentence]||vocabManifestFiles[cleaned]||vocabManifestFiles[stripped]||null
}
const geminiJobs=audioJobs(entries,extras)
await fs.writeFile(path.join(publicDir,'nepali-audio-jobs.json'),JSON.stringify({version:1,settings:GEMINI,jobs:geminiJobs},null,2))
let geminiCount=0
function encode(wav,dest){
  return new Promise((resolve,reject)=>{
    const child=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-i','pipe:0','-ac','1','-ar','22050','-codec:a','libmp3lame','-b:a','32k',dest],{stdio:['pipe','ignore','pipe']})
    let err=''
    child.stderr.on('data',x=>err+=x);child.on('error',reject);child.stdin.on('error',reject)
    child.on('close',status=>status===0?resolve():reject(new Error('ffmpeg: '+err)))
    child.stdin.end(wav)
  })
}
let cursor=0
const jobs=values.map(ne=>({ne,spoken:spokenNepali(ne)}))
await Promise.all(Array.from({length:Math.min(6,jobs.length)},async()=>{
  for(;;){
    const index=cursor++
    if(index>=jobs.length)return
    const {ne,spoken:sentence}=jobs[index]
    const geminiFile=geminiFilename(sentence)
    let cloudAudio=await fs.readFile(path.join(geminiDir,geminiFile)).catch(error=>{if(error.code==='ENOENT')return null;throw error})
    if(!cloudAudio){
      const curatedFile=resolveCuratedVocabMp3(ne,sentence)
      if(curatedFile){
        cloudAudio=await fs.readFile(path.join(vocabAudioDir,curatedFile)).catch(error=>{if(error.code==='ENOENT')return null;throw error})
      }
    }
    if(cloudAudio){
      assert(isMp3(cloudAudio),'Invalid cached Gemini MP3: '+geminiFile)
      const target=path.join(audioDir,geminiFile)
      const staging=target+'.'+index+'.tmp'
      await fs.writeFile(staging,cloudAudio)
      await fs.rename(staging,target)
      audio[ne]=geminiFile
      geminiCount++
      continue
    }
    const filename=digest('espeak-ng-ne-140-v1:'+sentence)+'.mp3'
    const dest=path.join(audioDir,filename),tmp=path.join(audioDir,filename+'.'+index+'.mp3')
    let reused=false
    if(process.env.NEPALI_AUDIO_REUSE_DIR){
      const previous=path.join(process.env.NEPALI_AUDIO_REUSE_DIR,filename)
      try{
        const stat=await fs.stat(previous)
        if(stat.isFile()&&stat.size>250){
          await fs.copyFile(previous,tmp)
          reused=true
        }
      }catch{}
    }
    if(!reused){
      const {stdout:wav}=await run('espeak-ng',['-v','ne','-s','140','--stdout',sentence],{encoding:'buffer',maxBuffer:16*1024*1024})
      await encode(wav,tmp)
    }
    assert((await fs.stat(tmp)).size>250,'Empty Nepali audio')
    await fs.rename(tmp,dest)
    audio[ne]=filename
    if((index+1)%500===0)console.log('Nepali speech:',index+1,'/',jobs.length)
  }
}))
for(const ne of values)assert(audio[ne],'Missing generated pronunciation')
const audioQuality={gemini:geminiCount,fallback:values.length-geminiCount,total:values.length}
console.log('Nepali audio quality:',JSON.stringify(audioQuality))
// The staged site only needs the selected audio copies, not the source cache.
await fs.rm(path.join(site,'artico-port','gemini-audio'),{recursive:true,force:true})
const result={sourcePin,topics:topicData,countries:countryData,entries,extras,audio,audioQuality}
await fs.writeFile(path.join(web,'nepali-vocabulary.generated.json'),JSON.stringify(result))
await fs.writeFile(path.join(publicDir,'vocabulary-coverage.json'),JSON.stringify({sourcePin,totals,coverage,englishClips:englishClips.size,nepaliAudio:values.length,geminiNepaliAudio:geminiCount,fallbackNepaliAudio:values.length-geminiCount,uniqueGeminiJobs:geminiJobs.length},null,2))
await fs.copyFile(path.join(web,'RecordedVocabularyButton.jsx'),path.join(web,'EnglishRecordingButton.jsx'))
const overlay=path.join(project,'artico-port','overlay')
for(const file of await fs.readdir(overlay)){
  const dest=file==='nepali-main.jsx'?path.join(artico,'src',file):file==='nepali-vector-registry.js'?path.join(web,'vocab-svg','registry.js'):path.join(web,file)
  let content=await fs.readFile(path.join(overlay,file),'utf8')
  if(file==='Vocabulary.jsx'){
    content=content.replace("import { useLanguage } from './Language'\n",'').replace('const { language } = useLanguage()','const { language } = useNepaliPreferences()')
    content=content.replace('text={topic.topic} japanese={japanese} className="vl-topic-audio"','text={topic.topic} topic={topic.sourceLesson} japanese={japanese} className="vl-topic-audio"')
  }
  if(file==='VocabularyNumbersLesson.jsx'){
    content=content.replace('数字を、日常で使う英語に。','数字を、日常で使うネパール語に。').replace('lang="en">twenty-one','lang="ne">एक्काइस').replace('lang="en">एक दशमलव','lang="ne">एक दशमलव').replace('lang="en">पचास','lang="ne">पचास').replace('lang="ja">50パーセント','lang="en">50%').replace('lang="ja">小数点の後は一桁ずつ読む','lang="en">Read the digits individually after the decimal point')
  }
  await fs.writeFile(dest,content)
}
await fs.writeFile(path.join(artico,'index.html'), '<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Learn Nepali · Vocabulary</title><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500;600;700;800&family=Newsreader:opsz,wght@6..72,400;6..72,500;6..72,600&family=Noto+Sans+Devanagari:wght@400;500;600;700&family=Noto+Sans+JP:wght@400;500;600;700&display=swap" rel="stylesheet"></head><body><div id="root"></div><script type="module" src="/src/nepali-main.jsx"></script></body></html>')
await fs.writeFile(path.join(artico,'vite.nepali.config.mjs'),"import {defineConfig} from 'vite';import react from '@vitejs/plugin-react';export default defineConfig({base:"+JSON.stringify(base)+",publicDir:"+JSON.stringify(publicDir)+",plugins:[react()],build:{outDir:"+JSON.stringify(out)+",emptyOutDir:true}})")
await fs.mkdir(site,{recursive:true})
const vite=await run(process.execPath,[path.join(artico,'node_modules/vite/bin/vite.js'),'build','--config','vite.nepali.config.mjs'],{cwd:artico,maxBuffer:20*1024*1024})
console.log(vite.stdout);if(vite.stderr)console.log(vite.stderr)
await fs.access(path.join(out,'index.html'));await fs.access(path.join(out,'vocabulary-coverage.json'))
await fs.copyFile(path.join(site,'vocabulary.html'),path.join(site,'vocabulary-archive.html'))
await fs.copyFile(path.join(project,'artico-port/redirect.html'),path.join(site,'vocabulary.html'))
console.log('Built Artico-based Nepali vocabulary in '+out)
