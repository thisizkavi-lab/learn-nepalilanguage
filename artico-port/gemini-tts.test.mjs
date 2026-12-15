import test from 'node:test'
import assert from 'node:assert/strict'
import { GEMINI, spokenNepali, geminiFilename, isMp3, audioJobs, synthesizeGemini } from './gemini-tts.mjs'
test('exact spoken text is normalized and deduplicated',()=>{
  const text=spokenNepali('नमस्ते / नमस्कार (greeting)')
  assert.equal(text,'नमस्ते। नमस्कार')
  const jobs=audioJobs({'1:hello':{ne:'नमस्ते'},'2:hello':{ne:'नमस्ते'}},{3:[{ne:'नमस्ते'}]})
  assert.equal(jobs.length,1)
  assert.deepEqual(jobs[0].lessons,[1,2,3])
  assert.equal(jobs[0].file,geminiFilename('नमस्ते'))
  assert.notEqual(geminiFilename('नमस्ते'),geminiFilename('नमस्कार'))
})
test('uses authenticated Cloud TTS MP3 endpoint with Nepali locale',async()=>{
  const bytes=Buffer.alloc(1000);bytes.write('ID3')
  const audio=await synthesizeGemini({text:'नमस्ते',project:'test-project',token:'mock-token',request:async(url,options)=>{
    assert.equal(url,'https://texttospeech.googleapis.com/v1/text:synthesize')
    assert.equal(options.headers['x-goog-user-project'],'test-project')
    assert.equal(options.headers.Authorization,'Bearer mock-token')
    const data=JSON.parse(options.body)
    assert.equal(data.input.text,'नमस्ते')
    assert.equal(data.voice.languageCode,'ne-NP')
    assert.equal(data.voice.modelName,GEMINI.model)
    assert.equal(data.audioConfig.audioEncoding,'MP3')
    return {ok:true,json:async()=>({audioContent:bytes.toString('base64')})}
  }})
  assert.deepEqual(audio,bytes)
  assert.equal(isMp3(Buffer.from('bad')),false)
})
test('stops on billing/auth/quota errors or missing audio',async()=>{
  const params={text:'नमस्ते',project:'test-project',token:'mock'}
  await assert.rejects(synthesizeGemini({...params,request:async()=>({ok:false,status:403,json:async()=>({error:{status:'PERMISSION_DENIED'}})})}),/HTTP 403/)
  await assert.rejects(synthesizeGemini({...params,request:async()=>({ok:true,json:async()=>({audioContent:''})})}),/no valid MP3/)
})
