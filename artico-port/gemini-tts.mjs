// Shared, versioned settings. The filename changes if pronunciation settings change.
import { createHash } from 'node:crypto'

export const GEMINI = Object.freeze({
  model: 'gemini-2.5-flash-tts',
  language: 'ne-NP',
  voice: 'Kore',
  encoding: 'MP3',
  prompt: 'Speak exactly the provided Nepali text once, with a natural native Nepal accent, clearly and at a measured teaching pace. Do not translate, explain, add words, or repeat. Pause briefly between alternatives.',
})
export function spokenNepali(value) {
  return value.normalize('NFC').replace(/\([^)]*[A-Za-z][^)]*\)/g,'').replace(/\s*[/;]\s*/g,'। ').trim()
}
export function geminiFilename(text) {
  return 'gemini-'+createHash('sha256').update(JSON.stringify([GEMINI,text])).digest('hex').slice(0,32)+'.mp3'
}
export function isMp3(bytes) {
  if(!Buffer.isBuffer(bytes)||bytes.length<=250)return false
  return bytes.subarray(0,3).toString('ascii')==='ID3' ||
    (bytes[0]===0xff && (bytes[1]&0xe0)===0xe0)
}
export function audioJobs(entries,extras) {
  const jobs=new Map()
  function add(ne,lesson) {
    if(typeof ne!=='string'||!/[\u0900-\u097f]/u.test(ne))return
    const text=spokenNepali(ne)
    if(!text)return
    const file=geminiFilename(text)
    if(!jobs.has(file))jobs.set(file,{file,text,lessons:[]})
    const job=jobs.get(file)
    if(Number.isInteger(lesson)&&!job.lessons.includes(lesson))job.lessons.push(lesson)
  }
  for(const [key,row] of Object.entries(entries))add(row.ne,Number(key.split(':')[0]))
  for(const [lesson,rows] of Object.entries(extras))for(const row of rows)add(row.ne,Number(lesson))
  return [...jobs.values()]
}
export async function synthesizeGemini({text,project,token,request=fetch}) {
  if(!project||!token)throw new Error('Google Cloud project and authenticated access token required')
  const response=await request('https://texttospeech.googleapis.com/v1/text:synthesize',{
    method:'POST',
    headers:{Authorization:'Bearer '+token,'x-goog-user-project':project,'Content-Type':'application/json'},
    body:JSON.stringify({
      input:{text,prompt:GEMINI.prompt},
      voice:{languageCode:GEMINI.language,name:GEMINI.voice,modelName:GEMINI.model},
      audioConfig:{audioEncoding:GEMINI.encoding},
    }),
    signal:AbortSignal.timeout(90000),
  })
  if(!response.ok){
    const body=await response.json().catch(()=>({}))
    // Do not print request headers, credentials, or arbitrary response text.
    throw new Error('Google Cloud TTS HTTP '+response.status+' ('+(body.error?.status||'request failed')+'). Check API enablement, billing, IAM, language support and quota.')
  }
  const result=await response.json()
  const audio=Buffer.from(result.audioContent||'','base64')
  if(!isMp3(audio))throw new Error('Gemini returned no valid MP3; nothing saved')
  return audio
}
