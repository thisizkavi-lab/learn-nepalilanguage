// Generate approved vocabulary MP3s locally using Google Cloud ADC.
// Nothing contacts the paid API until --generate is supplied.
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { GEMINI, geminiFilename, isMp3, synthesizeGemini } from './gemini-tts.mjs'

const root=path.dirname(fileURLToPath(import.meta.url))
const output=path.join(root,'gemini-audio')
const defaultManifest='https://thisizkavi-lab.github.io/learn-nepalilanguage/vocab/nepali-audio-jobs.json'
const args=process.argv.slice(2)
const help=()=>console.log('Usage: node artico-port/generate-gemini-audio.mjs [--manifest PATH_OR_URL] [--lesson 8] [--limit 10 | --all] [--generate]\nWithout --generate: preview only. Default: at most 10 new MP3s. Existing matching files are skipped.')
const opts={manifest:defaultManifest,limit:10,all:false,generate:false,lesson:null}
for(let i=0;i<args.length;i++){
  const arg=args[i]
  if(arg==='--help'){help();process.exit(0)}
  if(arg==='--generate'){opts.generate=true;continue}
  if(arg==='--all'){opts.all=true;continue}
  if(!['--manifest','--lesson','--limit'].includes(arg)||!args[i+1]||args[i+1].startsWith('--'))throw new Error('Invalid argument: '+arg)
  const value=args[++i]
  if(arg==='--manifest')opts.manifest=value
  else if(arg==='--lesson')opts.lesson=Number(value)
  else opts.limit=Number(value)
}
if(!Number.isSafeInteger(opts.limit)||opts.limit<1)throw new Error('--limit must be a positive integer')
if(opts.lesson!==null&&(!Number.isInteger(opts.lesson)||opts.lesson<1||opts.lesson>78))throw new Error('--lesson must be 1-78')
const source=opts.manifest.startsWith('https://')
  ? await (async()=>{const res=await fetch(opts.manifest,{signal:AbortSignal.timeout(30000)});if(!res.ok)throw new Error('Manifest unavailable: HTTP '+res.status+'; use a local manifest or the deployed site');return res.json()})()
  : JSON.parse(await fs.readFile(opts.manifest,'utf8'))
if(source.version!==1||JSON.stringify(source.settings)!==JSON.stringify(GEMINI)||!Array.isArray(source.jobs))throw new Error('Manifest version/settings do not match this generator')
const missing=[]
for(const job of source.jobs){
  if(typeof job.text!=='string'||job.file!==geminiFilename(job.text)||!Array.isArray(job.lessons))throw new Error('Invalid manifest job')
  if(opts.lesson!==null&&!job.lessons.includes(opts.lesson))continue
  const existing=await fs.readFile(path.join(output,job.file)).catch(e=>{if(e.code==='ENOENT')return null;throw e})
  if(existing&&isMp3(existing))continue
  missing.push(job)
}
const jobs=missing.slice(0,opts.all?missing.length:opts.limit)
console.log(JSON.stringify({model:GEMINI.model,voice:GEMINI.voice,language:GEMINI.language,remaining:missing.length,selected:jobs.length,generate:opts.generate},null,2))
for(const job of jobs.slice(0,10))console.log(job.text+' -> '+job.file)
if(!opts.generate||jobs.length===0)process.exit(0)
const project=process.env.GOOGLE_CLOUD_PROJECT
if(!project)throw new Error('Set GOOGLE_CLOUD_PROJECT to your billing-enabled project ID')
await fs.mkdir(output,{recursive:true})
const run=promisify(execFile)
let token='',expires=0
async function accessToken(){
  if(Date.now()>=expires){
    const result=await run('gcloud',['auth','application-default','print-access-token'],{timeout:60000})
    token=result.stdout.trim()
    expires=Date.now()+45*60*1000
  }
  return token
}
for(let i=0;i<jobs.length;i++){
  const job=jobs[i]
  const mp3=await synthesizeGemini({text:job.text,project,token:await accessToken()})
  const dest=path.join(output,job.file),tmp=dest+'.tmp'
  await fs.writeFile(tmp,mp3)
  await fs.rename(tmp,dest)
  console.log('Saved '+(i+1)+'/'+jobs.length+' '+job.file)
  // Sequential generation bounds request rate and stops on an API error.
  if(i+1<jobs.length)await new Promise(resolve=>setTimeout(resolve,300))
}
console.log('Generated '+jobs.length+' MP3s. Listen to samples before committing the approved files.')
