const modules = import.meta.glob('./lessons/lesson*.jsx', { eager: true })

export function normalizeVocabTerm(term) {
  return String(term || '')
    .normalize('NFKC')
    .toLocaleLowerCase('en')
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, ' ')
    .replace(/[.!?]+$/, '')
    .trim()
}

function moduleKeyForLesson(lesson) {
  const pad = String(lesson).padStart(2, '0')
  return `./lessons/lesson${pad}.jsx`
}

export function hasLessonVectorModule(lesson) {
  return Boolean(modules[moduleKeyForLesson(lesson)])
}

export function getCachedLessonRenderer(lesson, term) {
  const mod = modules[moduleKeyForLesson(lesson)]
  if (!mod) return undefined
  return resolveRendererFromModule(mod, term)
}

export function resolveRendererFromModule(mod, term) {
  if (!mod) return null
  const map = mod.LESSON_VECTORS || mod.default
  if (!map) return null
  if (typeof map === 'function') return map
  const raw = String(term || '').trim()
  if (typeof map[raw] === 'function') return map[raw]
  const norm = normalizeVocabTerm(raw)
  if (typeof map[norm] === 'function') return map[norm]
  for (const [k, fn] of Object.entries(map)) {
    if (typeof fn === 'function' && normalizeVocabTerm(k) === norm) return fn
  }
  return null
}

export function loadLessonVectorModule(lesson) {
  return Promise.resolve(modules[moduleKeyForLesson(lesson)] || null)
}
