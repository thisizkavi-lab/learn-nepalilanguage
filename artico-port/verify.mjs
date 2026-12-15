import fs from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'
const site=process.argv[2]||'_site'
const root=path.join(site,'vocab')
const report=JSON.parse(await fs.readFile(path.join(root,'vocabulary-coverage.json'),'utf8'))
assert.equal(report.totals.articoTopics,78)
assert.equal(report.totals.preservedOriginalRows,4210)
assert.equal(report.coverage.length,78)
assert.equal(report.totals.unmappedArticoTerms,0,"Unmapped Artico terms: "+JSON.stringify(report.coverage.filter(x=>x.missing.length)))
assert.equal(report.totals.mappedArticoTerms,report.totals.articoTerms)
assert(report.englishClips>0)
assert(report.nepaliAudio>0)
assert.equal(report.geminiNepaliAudio+report.fallbackNepaliAudio,report.nepaliAudio)
const geminiJobs=JSON.parse(await fs.readFile(path.join(root,'nepali-audio-jobs.json'),'utf8'))
assert.equal(geminiJobs.version,1)
assert.equal(geminiJobs.settings.language,'ne-NP')
assert.equal(geminiJobs.jobs.length,report.uniqueGeminiJobs)
assert.equal(new Set(geminiJobs.jobs.map(job=>job.file)).size,geminiJobs.jobs.length)
console.log('Gemini / fallback pronunciation coverage:',report.geminiNepaliAudio,report.fallbackNepaliAudio)
const clips=await fs.readdir(path.join(root,'nepali-audio'))
assert(clips.length>0)
if(report.geminiNepaliAudio>0)assert(clips.some(file=>/^gemini-[a-f0-9]{32}\.mp3$/.test(file)))
for(const file of clips)assert((await fs.stat(path.join(root,'nepali-audio',file))).size>250)
for(let i=1;i<=78;i++){
  const group='vocab-'+String(i).padStart(2,'0')+'.json'
  const index=JSON.parse(await fs.readFile(path.join(root,'audio/artico-course/v1/index',group),'utf8'))
  for(const [,asset] of Object.values(index.clips||{}))await fs.access(path.join(root,'audio/artico-course/v1',asset))
}
for(const name of ['index.html','reading.html','practice.html','vocabulary-archive.html','vocabulary.html'])await fs.access(path.join(site,name))
console.log('All 78 source topics, English clip files, and generated Nepali audio files accounted for.')
console.log(JSON.stringify(report.totals,null,2))
console.log('All Artico vocabulary source terms are mapped. This check is not a language-quality or visual audit.')

const index=await fs.readFile(path.join(site,'index.html'),'utf8')
assert(!/data-course-ui="vocabulary"/.test(index),'Duplicate topbar vocabulary link')
const script=await fs.readFile(path.join(site,'js/script.js'),'utf8')
assert(script.includes('id="vocabulary-library-link"')&&script.includes('href="#vocabulary"'),'Missing integrated sidebar route')
assert(script.includes('nepali-vocab:ready')&&script.includes('nepali-vocab:navigate'),'Missing integrated navigation bridge')
