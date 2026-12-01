import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AGENTS, cleanLesson, type Lesson, type Op, type Scene, type Who } from '../../shared/classroom'
import { callAI, downloadJSON, useAIStatus } from '../toolkit/api'
import { Consent } from '../toolkit/Toolkit'
import { buildOfflineHtml } from './exportHtml'
import { SAMPLE } from './sample'
import '../toolkit/toolkit.css'
import './classroom.css'

const KEY = 'primer.classroom.v1'
const load = (): Lesson[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]').map((l: any) => cleanLesson({ ...l }, l.topic, l.grade)) } catch { return [] } }
const store = (ls: Lesson[]) => { try { localStorage.setItem(KEY, JSON.stringify(ls.slice(0, 5))) } catch { return }
}

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function Board({ ops, shown }: { ops: Op[]; shown: number }) {
  return (
    <svg className="cr-board" viewBox="0 0 100 100" role="img" aria-label="Whiteboard sketch">
      {ops.slice(0, shown).map((o, i) => {
        if (o.op === 'text') return <text key={i} x={o.x} y={o.y} fontSize="5" fill="#1b381e">{o.t}</text>
        if (o.op === 'rect') return <rect key={i} x={o.x} y={o.y} width={o.w} height={o.h} rx="1" />
        if (o.op === 'circle') return <circle key={i} cx={o.x} cy={o.y} r={o.r} />
        const a = Math.atan2(o.y2 - o.y1, o.x2 - o.x1)
        const head = o.op === 'arrow' ? `M${o.x2} ${o.y2}L${o.x2 - 3 * Math.cos(a - 0.5)} ${o.y2 - 3 * Math.sin(a - 0.5)}M${o.x2} ${o.y2}L${o.x2 - 3 * Math.cos(a + 0.5)} ${o.y2 - 3 * Math.sin(a + 0.5)}` : ''
        return <g key={i}><line x1={o.x1} y1={o.y1} x2={o.x2} y2={o.y2} />{head && <path d={head} />}</g>
      })}
    </svg>
  )
}

function Quiz({ s }: { s: Extract<Scene, { type: 'quiz' }> }) {
  const [picked, setPicked] = useState<Record<number, number>>({})
  return (
    <div>
      {s.questions.map((q, qi) => (
        <div key={qi} className="tk-card">
          <p><b>{qi + 1}. {q.q}</b></p>
          <div className="tk-bar">
            {q.options.map((o, oi) => (
              <button key={oi} className={`tk-btn ghost ${picked[qi] === oi ? (oi === q.answer ? 'cr-ok' : 'cr-no') : ''}`} onClick={() => setPicked({ ...picked, [qi]: oi })}>{o}</button>
            ))}
          </div>
          {picked[qi] !== undefined && <p role="status" className="tk-sub">{picked[qi] === q.answer ? 'Correct. ' : 'Not quite. '}{q.explanation}</p>}
        </div>
      ))}
    </div>
  )
}

function Sort({ s }: { s: Extract<Scene, { type: 'sort' }> }) {
  const [placed, setPlaced] = useState<Record<number, number>>({})
  return (
    <div>
      <p>{s.prompt}</p>
      {s.items.map((it, i) => (
        <div key={i} className="tk-card cr-row">
          <span>{it.text}</span>
          <span className="tk-bar">
            {s.buckets.map((b, bi) => <button key={bi} className="tk-btn ghost" onClick={() => setPlaced({ ...placed, [i]: bi })}>{b}</button>)}
          </span>
          {placed[i] !== undefined && <span role="status" className={placed[i] === it.bucket ? 'cr-ok-t' : 'cr-no-t'}>{placed[i] === it.bucket ? 'Correct' : 'Try the other one'}</span>}
        </div>
      ))}
    </div>
  )
}

function SceneBody({ s, step }: { s: Scene; step: number }) {
  if (s.type === 'quiz') return <Quiz s={s} />
  if (s.type === 'sort') return <Sort s={s} />
  if (s.type === 'mindmap') return (
    <div className="cr-map"><div className="cr-center">{s.center}</div>
      {s.branches.map((b, i) => <div key={i} className="tk-card"><b>{b.label}</b><ul>{b.items.map((x, j) => <li key={j}>{x}</li>)}</ul></div>)}
    </div>
  )
  if (s.type === 'project') return (
    <div><p>{s.goal}</p>
      {s.milestones.map((m, i) => <label key={i} className="tk-card cr-ms"><input type="checkbox" /><span><b>{m.title}</b><br />{m.task}<br /><span className="tk-sub">Check: {m.check}</span></span></label>)}
    </div>
  )
  const shown = step < 0 ? s.board.length : Math.ceil((Math.min(step + 1, s.lines.length) / s.lines.length) * s.board.length)
  return (
    <div className="cr-slide">
      <Board ops={s.board} shown={shown} />
      <ul>{s.bullets.map((b, i) => <li key={i}>{b}</li>)}</ul>
    </div>
  )
}

function Player({ lesson }: { lesson: Lesson }) {
  const [si, setSi] = useState(0)
  const [step, setStep] = useState(-1)
  const [playing, setPlaying] = useState(false)
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const [extra, setExtra] = useState<{ who: Who; text: string }[]>([])
  const [err, setErr] = useState('')
    const scene = lesson.scenes[si]
  const lines = scene.type === 'slide' ? scene.lines : []

  useEffect(() => () => { window.speechSynthesis?.cancel() }, [])
  useEffect(() => { setStep(-1); setPlaying(false); setExtra([]); window.speechSynthesis?.cancel() }, [si, lesson])

  useEffect(() => {
    if (!playing || scene.type !== 'slide') return
    if (step >= lines.length) { setPlaying(false); return }
    const line = lines[step]
    const synth = window.speechSynthesis
    let done = false
    const next = () => { if (!done) { done = true; setStep(step + 1) } }
    if (synth) {
      const u = new SpeechSynthesisUtterance(line.text)
      u.pitch = AGENTS[line.who].pitch; u.rate = AGENTS[line.who].rate
      u.onend = next; u.onerror = next
      synth.speak(u)
    }
    const t = window.setTimeout(next, Math.max(2500, line.text.length * 90))
    return () => { done = true; clearTimeout(t); synth?.cancel() }
  }, [playing, step, si])

  const ask = async () => {
    if (!q.trim() || busy) return
    setBusy(true); setErr('')
    try {
      const sceneText = scene.type === 'slide' ? scene.lines.map((l) => l.text).join(' ') : scene.title
      const r = await callAI({ mode: 'discuss', lesson: lesson.title, scene: sceneText, question: q })
      setExtra(r.data.replies); setQ('')
      r.data.replies.forEach((x: { who: Who; text: string }) => {
        const u = new SpeechSynthesisUtterance(x.text); u.pitch = AGENTS[x.who].pitch; u.rate = AGENTS[x.who].rate; window.speechSynthesis?.speak(u)
      })
    } catch (e: any) { setErr(e.message || 'Could not ask right now.') } finally { setBusy(false) }
  }

  return (
    <div className="tk-card">
      <div className="cr-nav">
        {lesson.scenes.map((s, i) => <button key={i} className={`tk-tab ${i === si ? 'on' : ''}`} onClick={() => setSi(i)} aria-label={`Part ${i + 1}: ${s.title}`}>{i + 1}</button>)}
      </div>
      <h2 className="tk-h2">{scene.title}</h2>
      <SceneBody s={scene} step={step} />
      {scene.type === 'slide' && (
        <div>
          <div className="tk-bar">
            <button className="tk-btn" onClick={() => { if (playing) { setPlaying(false); return } if (step < 0 || step >= lines.length) setStep(0); setPlaying(true) }}>{playing ? 'Pause' : step >= lines.length ? 'Replay' : step > 0 ? 'Resume' : 'Play lesson'}</button>
            <button className="tk-btn ghost" disabled={step >= lines.length - 1} onClick={() => { setPlaying(false); setStep(step + 1) }}>Next line</button>
          </div>
          <div className="cr-lines" aria-live="polite">
            {lines.map((l, i) => (
              <p key={i} className={i === step ? 'cr-line on' : 'cr-line'} style={{ display: step < 0 || i <= step ? 'block' : 'none' }}>
                <b style={{ color: AGENTS[l.who].color }}>{AGENTS[l.who].name}: </b>{l.text}
              </p>
            ))}
          </div>
        </div>
      )}
      <div className="cr-ask">
        <label className="tk-field">Raise your hand
          <span className="tk-bar">
            <input className="tk-grow" value={q} maxLength={500} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && ask()} placeholder="Ask the class a question" />
            <button className="tk-btn" disabled={busy || !q.trim()} onClick={ask}>{busy ? 'Asking...' : 'Ask'}</button>
          </span>
        </label>
        {err && <p role="alert" className="tk-off">{err}</p>}
        {extra.map((x, i) => <p key={i} className="cr-line"><b style={{ color: AGENTS[x.who].color }}>{AGENTS[x.who].name}: </b>{x.text}</p>)}
      </div>
      <div className="tk-bar">
        <button className="tk-btn ghost" disabled={si === 0} onClick={() => setSi(si - 1)}>Back</button>
        <button className="tk-btn ghost" disabled={si === lesson.scenes.length - 1} onClick={() => setSi(si + 1)}>Next part</button>
      </div>
    </div>
  )
}

export function ClassroomPage() {
  const ai = useAIStatus()
  const [lessons, setLessons] = useState<Lesson[]>(load)
  const [lesson, setLesson] = useState<Lesson>(SAMPLE)
  const [topic, setTopic] = useState('')
  const [grade, setGrade] = useState('4')
  const [notes, setNotes] = useState('')
  const [ok, setOk] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const make = async () => {
    setBusy(true); setMsg('')
    try {
      const r = await callAI({ mode: 'classroom', topic, grade, notes })
      const l = cleanLesson(r.data, topic, grade)
      setLesson(l)
      const next = [l, ...lessons.filter((x) => x.title !== l.title)]
      setLessons(next); store(next)
    } catch (e: any) { setMsg(e.message || 'Could not make the lesson.') } finally { setBusy(false) }
  }
  const importFile = async (f?: File) => {
    if (!f) return
    try {
      if (f.size > 500_000) throw new Error('That file is too large to be a classroom.')
      const j = JSON.parse(await f.text())
      if (j?.app !== 'primer-classroom') throw new Error('That file is not a Primer classroom.')
      setLesson(cleanLesson(j.lesson, j.lesson?.topic, j.lesson?.grade)); setMsg('Classroom loaded.')
    } catch (e: any) { setMsg(e.message || 'Could not read that file.') }
  }

  return (
    <div className="tk">
      <Link className="tk-back" to="/toolkit">Back to toolkit</Link>
      <h1 className="tk-h1">Classroom</h1>
      <p className="tk-lead">Type a topic and get a short lesson taught by an AI teacher with two AI classmates. It has a whiteboard, spoken lines, a sorting game, a quiz, a mind map and a home project. You can raise your hand and ask the class a question. Below is a sample that works without AI.</p>
      {ai === false && <p role="status" className="tk-off">AI is switched off on this site right now. You can still play the sample lesson and open saved classrooms.</p>}
      <div className="tk-card">
        <h2 className="tk-h2">Make a classroom</h2>
        <div className="tk-fields">
          <label className="tk-field wide">Topic<input value={topic} maxLength={160} onChange={(e) => setTopic(e.target.value)} placeholder="Fractions on a number line" /></label>
          <label className="tk-field">Grade<select value={grade} onChange={(e) => setGrade(e.target.value)}>{[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((g) => <option key={g}>{g}</option>)}</select></label>
          <label className="tk-field wide">Notes for the teacher (optional)<textarea rows={2} maxLength={1200} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Focus on everyday examples" /></label>
        </div>
        <Consent checked={ok} onChange={setOk} attach={false} />
        <div className="tk-bar">
          <button className="tk-btn" disabled={!ok || busy || topic.trim().length < 3 || ai === false} onClick={make}>{busy ? 'Building your classroom...' : 'Make classroom'}</button>
          <button className="tk-btn ghost" onClick={() => setLesson(SAMPLE)}>Open the sample</button>
        </div>
        {msg && <p role="status" className="tk-sub">{msg}</p>}
        {lessons.length > 0 && <div className="tk-chips">{lessons.map((l, i) => <button key={i} className="tk-chip cr-chip" onClick={() => setLesson(l)}>{l.title}</button>)}</div>}
      </div>
      <h2 className="tk-h2">{lesson.title}</h2>
      <Player lesson={lesson} />
      <div className="tk-card">
        <h2 className="tk-h2">Keep or share this classroom</h2>
        <p className="tk-sub">The offline file opens in any browser with no internet. The classroom file can be loaded back here later. Neither is sent anywhere.</p>
        <div className="tk-bar">
          <button className="tk-btn" onClick={() => download(`${lesson.title.replace(/\W+/g, '-').toLowerCase() || 'classroom'}.html`, buildOfflineHtml(lesson), 'text/html')}>Download offline lesson</button>
          <button className="tk-btn ghost" onClick={() => downloadJSON('primer-classroom.json', { app: 'primer-classroom', version: 1, lesson })}>Download classroom file</button>
          <button className="tk-btn ghost" onClick={() => fileRef.current?.click()}>Open a classroom file</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => { importFile(e.target.files?.[0]); e.target.value = '' }} />
        </div>
      </div>
    </div>
  )
}
