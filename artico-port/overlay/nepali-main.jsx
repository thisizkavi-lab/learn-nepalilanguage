import React,{useState,useEffect,useLayoutEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import Vocabulary from './web/Vocabulary'
import {CurriculumIcon} from './web/CurriculumIcon'
import {NepaliPreferences,topicNepali} from './web/NepaliVocabulary'
import {stopSpeech} from './web/social-fluency/lib/speech'
import './styles.css'
import './web/artico.css'
import './web/english-shell.css'
import './web/nepali-port.css'
const root='#/lesson/146/study'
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
  const [roman,setRoman]=useState(()=>read('nepali-artico-roman','0')==='1')
  const viewport=useRef(null)
  const positions=useRef(new Map())
  const routeRef=useRef(route)
  const japanese=requested==='ja',language=japanese?'ja':'en'
  const fallback=requested!=='en'&&requested!=='ja'
  useEffect(()=>{
    const changed=()=>{positions.current.set(routeRef.current.topic,viewport.current?.scrollTop||0);stopSpeech();const next=readRoute();routeRef.current=next;setRoute(next)}
    window.addEventListener('hashchange',changed)
    return ()=>{window.removeEventListener('hashchange',changed);stopSpeech()}
  },[])
  useLayoutEffect(()=>{if(viewport.current)viewport.current.scrollTop=positions.current.get(route.topic)||0;document.title=(route.topic?topicNepali(route.topic)+' · ':'')+'Learn Nepali · Vocabulary'},[route.topic])
  useEffect(()=>{document.documentElement.lang=language},[language])
  const links=[['Lessons','../index.html','book'],['Vocabulary',root,'book'],['Reading','../reading.html#library','book'],['Writing','../practice.html','pencil'],['Saved words','../vocabulary-archive.html#saved-reading','heart']]
  const renderNav=()=>links.map(([label,url,icon])=><a key={label} href={url} className={label==='Vocabulary'?'is-active':''} aria-current={label==='Vocabulary'?'page':undefined}><CurriculumIcon name={icon} size={20}/><span>{japanese?({'Lessons':'レッスン','Vocabulary':'語彙','Reading':'読解','Writing':'作文','Saved words':'保存した語彙'}[label]):label}</span></a>)
  return <NepaliPreferences value={{language,audioLanguage,roman}}>
    <div className="aw-app is-english-pilot nepali-artico" data-language={language}>
      <a className="aw-skip" href="#aw-content" onClick={e=>{e.preventDefault();viewport.current?.focus()}}>Skip to content</a>
      <aside className="aw-sidebar"><a className="aw-wordmark artico-wordmark" href="../index.html" lang="ne">नेपाली<span className="artico-wordmark-dot">.</span></a><nav className="aw-destinations" aria-label="Main navigation">{renderNav()}</nav><div className="aw-divider"/><p className="aw-my-course">LEARN NEPALI</p><a className="aw-course-name" href={root}>Vocabulary library</a><p className="aw-course-status">78 illustrated topics</p><a className="nepali-archive-link" href="../vocabulary-archive.html">Previous vocabulary &amp; progress</a></aside>
      <div className="aw-main">
        <header className="aw-topbar nepali-topbar">
          <a href={root}>{japanese?'語彙':'Vocabulary'}</a>
          {route.topic&&<span className="nepali-crumb"> / {String(route.topic).padStart(2,'0')}</span>}
          <div className="nepali-settings">
            <label>{japanese?'解説':'Learn from'} <select aria-label="Teaching language" value={requested} onChange={e=>{setRequested(e.target.value);save(storageKey,e.target.value);const u=new URL(location.href);u.searchParams.set('learn',e.target.value);history.replaceState(null,'',u)}}><option value="en">English</option><option value="ja">日本語</option>{(fallback||requested==='ar')&&requested!=='ar'&&<option value={requested}>{requested} (English fallback)</option>}<option value="ar">العربية (English fallback)</option></select></label>
            <label>{japanese?'音声':'Audio'} <select aria-label="Pronunciation language" value={audioLanguage} onChange={e=>{stopSpeech();setAudioLanguage(e.target.value)}}><option value="ne">नेपाली</option><option value="en">English recording</option></select></label>
            <label className="nepali-roman-toggle"><input type="checkbox" checked={roman} onChange={e=>{setRoman(e.target.checked);save('nepali-artico-roman',e.target.checked?'1':'0')}}/>{japanese?'ローマ字':'Romanization'}</label>
          </div>
        </header>
        {fallback&&<p className="nepali-language-notice" role="status">This teaching-language edition is not yet available for vocabulary. Showing English support; Nepali remains the learning language.</p>}
        <main id="aw-content" ref={viewport} className="aw-viewport" tabIndex={-1}>
          <div className="nepali-audio-notice">{japanese?'ネパール語の音声は合成音声（暫定版）です。':'Nepali pronunciation uses provisional synthetic audio. English recordings are optional reference audio.'}</div>
          <Vocabulary route={route}/>
        </main>
        <nav className="aw-mobile-nav" aria-label="Mobile navigation">{renderNav()}</nav>
      </div>
    </div>
  </NepaliPreferences>
}
createRoot(document.getElementById('root')).render(<App/>)
