import { topicNepali, supportTopic, useNepaliPreferences, NepaliExtras } from './NepaliVocabulary'
import { useLanguage } from './Language'
import { lazy, Suspense } from 'react'
import topics from './vocabularyTopics.json'
// Chapter 98's directory should not load hundreds of vocabulary scenes,
// country flags or number illustrations before a topic is selected.
const VocabularyCountriesLesson = lazy(() => import('./VocabularyCountriesLesson'))
const VocabularyNumbersLesson = lazy(() => import('./VocabularyNumbersLesson'))
const VocabularyTopicLesson = lazy(() => import('./VocabularyTopicLesson'))
import { CurriculumIcon } from './CurriculumIcon'
import RecordedVocabularyButton, { VocabularyAudioScope } from './RecordedVocabularyButton'
import './vocabulary.css'


/** Match each of the 78 topic titles with an illustration-free, semantic vector icon.
 * The title remains the accessible label; icons are decorative.
 */
const vocabularyTopicIcons = [
  'globe', 'hash', 'clock', 'sunCloud', 'tag', 'thumbsUp', 'messages', 'quote', 'house', 'utensils',
  'broom', 'hammer', 'truck', 'body', 'shirt', 'watch', 'eye', 'brain', 'smile', 'family',
  'heart', 'baby', 'graduation', 'pencil', 'languages', 'message', 'scales', 'utensils', 'apple', 'carrot',
  'cake', 'coffee', 'chef', 'briefcase', 'calendarCheck', 'building', 'laptop', 'wallet', 'briefcase', 'presentation',
  'quote', 'interview', 'trophy', 'plane', 'car', 'mapPin', 'bed', 'camera', 'bike', 'waves',
  'cloudSun', 'mountain', 'leaf', 'paw', 'rabbit', 'bird', 'fish', 'palette', 'activity', 'ball',
  'soccer', 'dumbbell', 'book', 'music', 'film', 'tv', 'newspaper', 'thermometer', 'stethoscope', 'salad',
  'activity', 'storefront', 'bag', 'basket', 'building', 'phone', 'cpu', 'atom'
]

const vocabularyIndex = '#/lesson/146/study'
const topicHref = (number) => `${vocabularyIndex}/${String(number).padStart(2, '0')}`

function LessonLink({ topic, japanese }) {
  return (
    <li className="vl-lesson-item">
      <a className="vl-lesson-link" href={topicHref(topic.sourceLesson)}
        aria-label={japanese ? `レッスン${topic.sourceLesson}：${topic.ja}` : `Lesson ${topic.sourceLesson}: ${topic.topic}`}>
        <span className="vl-lesson-icon" aria-hidden="true"><CurriculumIcon name={vocabularyTopicIcons[topic.sourceLesson - 1] ?? 'book'} size={27} /></span>
        <span className="vl-lesson-titles">
          <strong lang="ne">{topicNepali(topic.sourceLesson)}</strong>
          <small lang={japanese ? 'ja' : 'en'}>{supportTopic(topic, japanese)}</small>
        </span>
        <span className="vl-lesson-arrow" aria-hidden="true">→</span>
      </a>
      <RecordedVocabularyButton text={topic.topic} topic={topic.sourceLesson} japanese={japanese} className="vl-directory-audio" />
    </li>
  )
}

function VocabularyIndex({ japanese }) {
  return (
    <div className="aw-page vl-page">
      <a className="vl-back" href="../index.html">
        <span aria-hidden="true">←</span> {japanese ? '学習コースへ' : 'Back to Learn'}
      </a>
      <header className="vl-heading">
        <p className="vl-eyebrow">NEPALI · VOCABULARY</p>
        <h1>{japanese ? '語彙のレッスン' : 'Vocabulary lessons'}</h1>
        <p>{japanese
          ? '学びたいトピックを選びましょう。78のトピックから、学びたいレッスンを選びましょう。'
          : 'Learn Nepali through 78 illustrated topics. Choose a topic to study or practice.'}</p>
      </header>

      <section className="vl-directory" aria-labelledby="vl-directory-heading">
        <div className="vl-directory-heading">
          <div>
            <p className="vl-section-label">YOUR VOCABULARY LIBRARY</p>
            <h2 id="vl-directory-heading">{japanese ? 'すべてのレッスン' : 'All lessons'}</h2>
          </div>
          <span className="vl-count">{topics.length} {japanese ? 'レッスン' : 'lessons'}</span>
        </div>
        <ol className="vl-lesson-list">
          {topics.map((topic) => <LessonLink key={topic.sourceLesson} topic={topic} japanese={japanese} />)}
        </ol>
      </section>
      <nav className="vl-bottom-nav" aria-label={japanese ? '学習ナビゲーション' : 'Learning navigation'}>
        <a href="../index.html">← {japanese ? 'コースへ' : 'Course lessons'}</a>
        <a href="../vocabulary-archive.html#saved-reading" target="_top">{japanese ? '読書から保存した語彙' : 'Saved from reading'} →</a>
      </nav>
    </div>
  )
}

function VocabularyLesson({ topic, japanese }) {
  const number = String(topic.sourceLesson).padStart(2, '0')
  const previous = topics[topic.sourceLesson - 2]
  const next = topics[topic.sourceLesson]

  return (
    <div className="aw-page vl-page vl-detail-page">
      <a className="vl-back" href={vocabularyIndex}>
        <span aria-hidden="true">←</span> {japanese ? '語彙のレッスン一覧へ' : 'All vocabulary lessons'}
      </a>
      <header className="vl-heading vl-detail-heading">
        <p className="vl-eyebrow">VOCABULARY · LESSON {number}</p>
        <div className="vl-detail-title-row">
          <h1 lang="ne">{topicNepali(topic.sourceLesson)}</h1>
          <RecordedVocabularyButton text={topic.topic} japanese={japanese} className="vl-topic-audio" />
        </div>
        <p className="vl-subtitle" lang={japanese ? 'ja' : 'en'}>{supportTopic(topic, japanese)}</p>
      </header>

      <Suspense fallback={<p className="vlt-empty" role="status">{japanese ? 'レッスンを読み込んでいます…' : 'Loading vocabulary…'}</p>}>
        {topic.sourceLesson === 1
          ? <VocabularyCountriesLesson japanese={japanese} />
          : topic.sourceLesson === 2
            ? <VocabularyNumbersLesson japanese={japanese} />
            : <VocabularyTopicLesson key={topic.sourceLesson} topic={topic} japanese={japanese} />}
      </Suspense>
      <NepaliExtras lesson={topic.sourceLesson} japanese={japanese} />

      <nav className="vl-lesson-navigation" aria-label={japanese ? '語彙レッスンの移動' : 'Vocabulary lesson navigation'}>
        {previous ? (
          <a className="vl-step-card vl-step-previous" href={topicHref(previous.sourceLesson)}>
            <span className="vl-step-arrow" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5m7 7-7-7 7-7" /></svg>
            </span>
            <span className="vl-step-copy">
              <small>{japanese ? '前のレッスン' : 'Previous lesson'} <span className="vl-step-separator">·</span> {String(previous.sourceLesson).padStart(2, '0')}</small>
              <strong lang="ne">{topicNepali(previous.sourceLesson)}</strong>
            </span>
          </a>
        ) : <span className="vl-step-spacer" aria-hidden="true" />}
        {next ? (
          <a className="vl-step-card vl-step-next" href={topicHref(next.sourceLesson)}>
            <span className="vl-step-copy">
              <small>{japanese ? '次のレッスン' : 'Next lesson'} <span className="vl-step-separator">·</span> {String(next.sourceLesson).padStart(2, '0')}</small>
              <strong lang="ne">{topicNepali(next.sourceLesson)}</strong>
            </span>
            <span className="vl-step-arrow" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14m-7-7 7 7-7 7" /></svg>
            </span>
          </a>
        ) : <span className="vl-step-spacer" aria-hidden="true" />}
      </nav>
    </div>
  )
}

export default function Vocabulary({ route }) {
  const { language } = useLanguage()
  const japanese = language === 'ja'
  const selected = topics.find((topic) => topic.sourceLesson === Number(route.topic))

  return (
    <VocabularyAudioScope topic={selected?.sourceLesson}>
      {selected ? <VocabularyLesson topic={selected} japanese={japanese} /> : <VocabularyIndex japanese={japanese} />}
    </VocabularyAudioScope>
  )
}
