import {createContext, useContext, useState, useEffect} from 'react'
import {vocabularyJapanese} from './vocabularySupport'
import corpus from './nepali-vocabulary.generated.json'
import RecordedVocabularyButton from './RecordedVocabularyButton'

const key = value => String(value ?? '').normalize('NFKC').toLocaleLowerCase('en').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').replace(/[.!?]+$/, '').trim()
export const nepaliEntry = (term, lesson) => corpus.entries[lesson + ':' + key(term)] || null
export const topicNepali = lesson => corpus.topics[lesson] || ''
export const countryEntry = code => corpus.countries[code]
export const audioFor = value => corpus.audio[value] || null
export const audioQuality = corpus.audioQuality || {gemini:0,fallback:Object.keys(corpus.audio).length,total:Object.keys(corpus.audio).length}
export const supportTopic = (topic, japanese) => japanese ? topic.ja : topic.topic
const Prefs = createContext({language:'en', audioLanguage:'ne', roman:false})
export const useNepaliPreferences = () => useContext(Prefs)
export function NepaliPreferences({value,children}) {return <Prefs.Provider value={value}>{children}</Prefs.Provider>}
const longTerm = value => Array.from(value || '').length > 42 || /\s\/\s/.test(value || '')
export function NepaliTerm({term, lesson, className='', showRoman=false}) {
  const {roman}=useNepaliPreferences()
  const entry=nepaliEntry(term,lesson)
  return entry?.ne
    ? <strong className={className+' nepali-primary'+(longTerm(entry.ne)?' is-nepali-long':'')} lang="ne" dir="ltr">{entry.ne}
        {roman && showRoman && entry.roman && <small className="nepali-roman" lang="ne-Latn">{entry.roman}</small>}
      </strong>
    : <span className={className+' nepali-pending'} lang="en">Nepali translation pending</span>
}
export function SupportMeaning({term, lesson, japanese, japaneseText, className='', as: Tag='span'}) {
  const translation=japanese ? (japaneseText || vocabularyJapanese(term,lesson)) : ''
  return <Tag className={className+' nepali-support'} lang={translation ? 'ja':'en'}>{translation || term}
    {japanese && !translation && <small className="nepali-fallback"> (English reference)</small>}
  </Tag>
}
export function NepaliExtras({lesson,japanese}) {
  const rows=corpus.extras[lesson] || []
  const [visible,setVisible]=useState(false)
  const [practice,setPractice]=useState(false)
  const [revealed,setRevealed]=useState(new Set())
  useEffect(()=>{setVisible(false);setPractice(false);setRevealed(new Set())},[lesson])
  if(!rows.length)return null
  return <section className="vlt-group nepali-extras">
    <div className="vlt-group-heading"><div><h3>{japanese?'ネパール語コースの追加語彙':'Additional Nepali vocabulary'}</h3>
      <p>{japanese?'元のネパール語コースにある補足語彙です。':'More terms from the original Nepali course, retained alongside Artico.'}</p></div>
      <button type="button" className="nepali-extra-toggle" aria-expanded={visible} onClick={()=>setVisible(x=>!x)}>{visible?'Hide':'Show'} {rows.length}</button>
    </div>
    {visible && <><div className="vlt-modes" role="group" aria-label="Study mode">
      <button type="button" aria-pressed={!practice} onClick={()=>{setPractice(false);setRevealed(new Set())}}>Study</button>
      <button type="button" aria-pressed={practice} onClick={()=>{setPractice(true);setRevealed(new Set())}}>Practice</button>
    </div><div className="vlt-grid">{rows.map(row=>{
      const open=!practice||revealed.has(row.id)
      const label=<><span className="vlt-card-copy">{open?<strong className={'vlt-term nepali-primary'+(longTerm(row.ne)?' is-nepali-long':'')} lang="ne">{row.ne}</strong>:<span className="vlt-hidden-term">Tap to reveal</span>}
        <SupportMeaning term={row.term} lesson={lesson} japanese={japanese} className="vlt-meaning"/>
        {open&&row.note&&<span className="vlt-source-note">{row.note}</span>}</span></>
      return <div className="vlt-recall-container" key={row.id}>
        {practice?<button type="button" className={'vlt-card vlt-recall-card vlt-text-card'+(open?' is-revealed':'')} aria-expanded={open} onClick={()=>setRevealed(old=>{const next=new Set(old);next.has(row.id)?next.delete(row.id):next.add(row.id);return next})}>{label}</button>:<article className="vlt-card vlt-text-card">{label}</article>}
        <RecordedVocabularyButton text={row.term} nepali={row.ne} topic={lesson} japanese={japanese}/>
      </div>
    })}</div></>}
  </section>
}
