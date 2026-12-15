import React,{useState,useEffect,useLayoutEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import Vocabulary from './web/Vocabulary'
import {CurriculumIcon} from './web/CurriculumIcon'
import {NepaliPreferences,topicNepali,audioQuality} from './web/NepaliVocabulary'
import {stopSpeech} from './web/social-fluency/lib/speech'
import './styles.css'
import './web/artico.css'
import './web/english-shell.css'
import './web/nepali-port.css'
const root='#/lesson/146/study'
const params=new URLSearchParams(location.search)
const embedded=params.get('embedded')==='1'&&window.parent!==window
const courseOrigin=location.origin
const postToCourse=message=>window.parent.postMessage(message,courseOrigin)
const courseHash=topic=>'#vocabulary'+(topic?'/'+String(topic).padStart(2,'0'):'')
const storageKey='nepali-teaching-language-v1'
const read=(key,fallback)=>{try{return localStorage.getItem(key)||fallback}catch{return fallback}}
const save=(key,value)=>{try{localStorage.setItem(key,value)}catch{}}
function readRoute(){
  const match=/^#\/lesson\/146\/study(?:\/(\d{1,2}))?\/?$/.exec(location.hash)
  const number=Number(match?.[1])
  return {topic:number>=1&&number<=78?number:undefined}
}
function App(){
  const [route,setRoute]=useState(readRoute)
  const [requested,setRequested]=useState(()=>new URLSearchParams(location.search).get('learn')||read(storageKey,'en'))
  const [audioLanguage,setAudioLanguage]=useState('ne')
  const [theme,setTheme]=useState(()=>params.get('theme')==='dark'?'dark':'light')
  const [roman,setRoman]=useState(()=>read('nepali-artico-roman','0')==='1')
  const viewport=useRef(null)
  const positions=useRef(new Map())
  const routeRef=useRef(route)
  const japanese=requested==='ja',language=japanese?'ja':'en'
  const fallback=requested!=='en'&&requested!=='ja'
  useEffect(()=>{
    const setTopic=topic=>{
      const current=routeRef.current.topic
      if(current===topic)return
      positions.current.set(current,viewport.current?.scrollTop||0)
      stopSpeech()
      const next={topic}
      routeRef.current=next
      setRoute(next)
    }
    const changed=()=>setTopic(readRoute().topic)
    const message=event=>{
      if(!embedded||event.origin!==courseOrigin||event.source!==window.parent||event.data?.type!=='nepali-vocab:set')return
      const value=event.data.topic
      if(value!==null&&(!Number.isInteger(value)||value<1||value>78))return
      const topic=value??undefined
      if(['en','ja','ar'].includes(event.data.locale))setRequested(event.data.locale)
      setTheme(event.data.theme==='dark'?'dark':'light')
      const hash=root+(topic?'/'+String(topic).padStart(2,'0'):'')
      if(location.hash!==hash)history.replaceState(history.state,'',location.pathname+location.search+hash)
      setTopic(topic)
    }
    const linkClick=event=>{
      if(!embedded||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return
      const link=event.target.closest?.('a[href]')
      if(!link)return
      const target=new URL(link.href,location.href)
      if(target.origin!==courseOrigin)return
      const routeMatch=/^#\/lesson\/146\/study(?:\/(\d{1,2}))?$/.exec(target.hash)
      if(target.pathname===location.pathname&&routeMatch){
        event.preventDefault()
        const number=Number(routeMatch[1])
        postToCourse({type:'nepali-vocab:navigate',topic:number>=1&&number<=78?number:null})
      }else if(target.pathname.endsWith('/index.html')&&target.pathname!==location.pathname){
        event.preventDefault()
        postToCourse({type:'nepali-vocab:exit'})
      }
    }
    window.addEventListener('hashchange',changed)
    window.addEventListener('message',message)
    document.addEventListener('click',linkClick)
    if(embedded)postToCourse({type:'nepali-vocab:ready'})
    return ()=>{window.removeEventListener('hashchange',changed);window.removeEventListener('message',message);document.removeEventListener('click',linkClick);stopSpeech()}
  },[])
  useLayoutEffect(()=>{if(viewport.current)viewport.current.scrollTop=positions.current.get(route.topic)||0;document.title=(route.topic?topicNepali(route.topic)+' · ':'')+'Learn Nepali · Vocabulary'},[route.topic])
  useEffect(()=>{document.documentElement.lang=language},[language])
  useEffect(()=>{document.documentElement.dataset.nepaliEmbeddedTheme=theme},[theme])
  const links=[['Lessons','../index.html','book'],['Vocabulary',root,'book'],['Reading','../reading.html#library','book'],['Writing','../practice.html','pencil'],['Saved words','../vocabulary-archive.html#saved-reading','heart']]
  const renderNav=()=>links.map(([label,url,icon])=><a key={label} href={url} className={label==='Vocabulary'?'is-active':''} aria-current={label==='Vocabulary'?'page':undefined}><CurriculumIcon name={icon} size={20}/><span>{japanese?({'Lessons':'レッスン','Vocabulary':'語彙','Reading':'読解','Writing':'作文','Saved words':'保存した語彙'}[label]):label}</span></a>)
  return <NepaliPreferences value={{language,audioLanguage,roman}}>
    <div className={'aw-app is-english-pilot nepali-artico'+(embedded?' is-nepali-embedded':'')} data-language={language}>
      <a className="aw-skip" href="#aw-content" onClick={e=>{e.preventDefault();viewport.current?.focus()}}>Skip to content</a>
      <aside className="aw-sidebar"><a className="aw-wordmark artico-wordmark" href="../index.html" lang="ne">नेपाली<span className="artico-wordmark-dot">.</span></a><nav className="aw-destinations" aria-label="Main navigation">{renderNav()}</nav><div className="aw-divider"/><p className="aw-my-course">LEARN NEPALI</p><a className="aw-course-name" href={root}>Vocabulary library</a><p className="aw-course-status">78 illustrated topics</p><a className="nepali-archive-link" href="../vocabulary-archive.html">Previous vocabulary &amp; progress</a></aside>
      <div className="aw-main">
        <header className="aw-topbar nepali-topbar">
          <a href={root}>{japanese?'語彙':'Vocabulary'}</a>
          {route.topic&&<span className="nepali-crumb"> / {String(route.topic).padStart(2,'0')}</span>}
          <div className="nepali-settings">
            {!embedded&&<label>{japanese?'解説':'Learn from'} <select aria-label="Teaching language" value={requested} onChange={e=>{setRequested(e.target.value);save(storageKey,e.target.value);const u=new URL(location.href);u.searchParams.set('learn',e.target.value);history.replaceState(null,'',u)}}><option value="en">English</option><option value="ja">日本語</option>{(fallback||requested==='ar')&&requested!=='ar'&&<option value={requested}>{requested} (English fallback)</option>}<option value="ar">العربية (English fallback)</option></select></label>}
            <label>{japanese?'音声':'Audio'} <select aria-label="Pronunciation language" value={audioLanguage} onChange={e=>{stopSpeech();setAudioLanguage(e.target.value)}}><option value="ne">नेपाली</option><option value="en">English recording</option></select></label>
            <label className="nepali-roman-toggle"><input type="checkbox" checked={roman} onChange={e=>{setRoman(e.target.checked);save('nepali-artico-roman',e.target.checked?'1':'0')}}/>{japanese?'ローマ字':'Romanization'}</label>
          </div>
        </header>
        {fallback&&<p className="nepali-language-notice" role="status">This teaching-language edition is not yet available for vocabulary. Showing English support; Nepali remains the learning language.</p>}
        <main id="aw-content" ref={viewport} className="aw-viewport" tabIndex={-1}>
          <div className="nepali-audio-notice">{audioQuality.gemini>0
            ? (japanese?'Gemini TTS のネパール語音声を使用しています。':'Nepali audio uses Google Gemini TTS where available.')+(audioQuality.fallback>0?(japanese?' 残りは暫定合成音声です。':' Remaining clips use provisional synthetic audio.'):'')
            : (japanese?'ネパール語の音声は合成音声（暫定版）です。':'Nepali pronunciation uses provisional synthetic audio. English recordings are optional reference audio.')}</div>
          <Vocabulary route={route}/>
        </main>
        <nav className="aw-mobile-nav" aria-label="Mobile navigation">{renderNav()}</nav>
      </div>
    </div>
  </NepaliPreferences>
}
// Old public study links open the integrated course; the frame is an internal implementation detail.
if(!embedded){
  const target=new URL('../index.html',location.href)
  const requested=params.get('learn')
  if(requested)target.searchParams.set('learn',requested)
  target.hash=courseHash(readRoute().topic)
  location.replace(target.href)
}else{
  createRoot(document.getElementById('root')).render(<App/>)
}
