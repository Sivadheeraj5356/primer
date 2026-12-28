// Local-only persistence. Everything lives in this browser's localStorage.
// There are no accounts and no server: a prototype for one device at a time.

import type { LearnerState, SessionRecord } from './mastery'


const KEY = 'primer.learners.v1'
const ACTIVE_KEY = 'primer.active.v1'

// Demo learner so the product is explorable without entering any real
// child's information. All names shipped with Primer are fictional.
export const DEMO_LEARNER = 'Nell'

type Profiles = Record<string, LearnerState>
let session: Profiles | null = null
let active: string | null = null

// Keep the original storage entry untouched if it cannot be read safely.
// Once in temporary mode, never silently replace it with this tab's data.
export function temporaryProgress() { return session !== null }

function loadAll(): Profiles {
  if (session) return session
  try {
    const raw = localStorage.getItem(KEY)
    const profiles: Profiles = raw === null ? {} : JSON.parse(raw)
    if (!profiles || Array.isArray(profiles) || typeof profiles !== 'object') throw Error()
    for (const [name, learner] of Object.entries(profiles)) {
      if (!learner || learner.name !== name || !Array.isArray(learner.sessions) ||
          !learner.skills || typeof learner.skills !== 'object' || Array.isArray(learner.skills) ||
          !Number.isSafeInteger(learner.totalStars) || learner.totalStars < 0) throw Error()
    }
    return Object.assign(Object.create(null), profiles)
  } catch {
    session = Object.create(null) as Profiles
    return session
  }
}

function saveAll(all: Profiles): void {
  if (session) { session = all; return }
  try { localStorage.setItem(KEY, JSON.stringify(all)) }
  catch { session = all }
}

export function listLearners(): string[] {
  return Object.keys(loadAll())
}

export function loadLearner(name: string): LearnerState {
  const all = loadAll()
  if (!all[name]) {
    all[name] = { name, createdAt: Date.now(), skills: {}, sessions: [], totalStars: 0 }
    saveAll(all)
  }
  return all[name]
}

export function saveLearner(learner: LearnerState): void {
  const all = loadAll()
  all[learner.name] = learner
  saveAll(all)
}

export function addSession(learner: LearnerState, rec: SessionRecord): void {
  learner.sessions.push(rec)
  saveLearner(learner)
}

export function setActiveLearner(name: string): void {
  active = name
  if (!session) {
    try { localStorage.setItem(ACTIVE_KEY, name) }
    catch { session = loadAll() }
  }
}

export function getActiveLearnerName(): string | null {
  if (active !== null || session) return active
  try { return localStorage.getItem(ACTIVE_KEY) }
  catch { session = loadAll(); return null }
}

export function resetLearner(name: string): void {
  const all = loadAll()
  delete all[name]
  saveAll(all)
}
