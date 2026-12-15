// Keep Artico's original recording player for the optional English audio mode.
// Nepali uses cached Gemini TTS clips where available, otherwise pre-generated eSpeak NG.
import {createContext, useContext, useEffect, useRef, useState} from 'react'
import EnglishRecordingButton, {VocabularyAudioScope as EnglishScope} from './EnglishRecordingButton'
import {speak, stopSpeech, recordedSpeechPosition} from './social-fluency/lib/speech'
import {nepaliEntry, audioFor, useNepaliPreferences} from './NepaliVocabulary'
import './recorded-speech.css'
const Topic=createContext(null)
export function VocabularyAudioScope({topic,children}) {
  const {audioLanguage}=useNepaliPreferences()
  useEffect(()=>{stopSpeech();return stopSpeech},[topic,audioLanguage])
  return <Topic.Provider value={topic}><EnglishScope topic={audioLanguage==='en'?topic:null}>{children}</EnglishScope></Topic.Provider>
}
function NepaliAudio({text,topic:explicitTopic,nepali,japanese=false,rate=1,className=''}) {
  const scope=useContext(Topic), topic=explicitTopic??scope
  const ne=nepali || nepaliEntry(text,topic)?.ne
  const file=ne&&audioFor(ne)
  const id='nepali-vocab:'+topic+':'+text+':'+ne
  const [phase,setPhase]=useState('idle')
  const request=useRef(0), resume=useRef(0), cancel=useRef(null)
  useEffect(()=>{resume.current=0;setPhase('idle');return ()=>{request.current++;cancel.current?.();cancel.current=null}},[id])
  const play=event=>{
    event.stopPropagation()
    if(!file)return
    if(phase==='playing'||phase==='loading'){
      resume.current=recordedSpeechPosition(id)||0
      request.current++;cancel.current?.();setPhase(resume.current?'paused':'idle');return
    }
    const attempt=++request.current
    stopSpeech()
    setPhase('loading')
    const current=fn=>()=>{if(request.current===attempt)fn()}
    cancel.current=speak(ne,{audioUrl:import.meta.env.BASE_URL+'nepali-audio/'+file,recordingId:id,rate,startAt:resume.current,
      onStart:current(()=>setPhase('playing')),
      onEnd:current(()=>{resume.current=0;setPhase('idle')}),
      onCancel:current(()=>{resume.current=0;setPhase('idle')}),
      onError:current(()=>setPhase('error'))
    })
  }
  const title=!file?(japanese?'ネパール語の音声は準備中です':'Nepali pronunciation unavailable') : phase==='playing'?(japanese?'発音を一時停止':'Pause pronunciation'):(japanese?'ネパール語の発音を聞く':'Hear Nepali pronunciation')
  return <>
    <button type="button" disabled={!file} className={'artico-speak '+className+(phase==='playing'?' is-playing':'')+(phase==='loading'?' is-loading':'')} title={title} aria-label={title+(ne?': '+ne:'')} aria-busy={phase==='loading'} onClick={play}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {phase==='playing'?<path d="M9 5v14m6-14v14"/>:<path d="M11 5 6 9H3v6h3l5 4V5Zm4 4a5 5 0 0 1 0 6m3-9a9 9 0 0 1 0 12"/>}</svg>
    </button>
    {phase==='error'&&<span className="artico-speak-status is-error" role="status">{japanese?'音声を再生できませんでした。':'Nepali audio could not play. Tap to retry.'}</span>}
  </>
}
export default function RecordedVocabularyButton(props){
  const {audioLanguage}=useNepaliPreferences()
  const scope=useContext(Topic)
  return audioLanguage==='en'?<EnglishRecordingButton {...props} topic={props.topic??scope}/>:<NepaliAudio {...props}/>
}
