export type Who = 'teacher' | 'pip' | 'sam'
export interface Line { who: Who; text: string }
export type Op =
  | { op: 'text'; x: number; y: number; t: string }
  | { op: 'line' | 'arrow'; x1: number; y1: number; x2: number; y2: number }
  | { op: 'rect'; x: number; y: number; w: number; h: number }
  | { op: 'circle'; x: number; y: number; r: number }
export interface QuizQ { q: string; options: string[]; answer: number; explanation: string }
export type Scene =
  | { type: 'slide'; title: string; bullets: string[]; lines: Line[]; board: Op[] }
  | { type: 'quiz'; title: string; questions: QuizQ[] }
  | { type: 'sort'; title: string; prompt: string; buckets: [string, string]; items: { text: string; bucket: 0 | 1 }[] }
  | { type: 'mindmap'; title: string; center: string; branches: { label: string; items: string[] }[] }
  | { type: 'project'; title: string; goal: string; milestones: { title: string; task: string; check: string }[] }
export interface Lesson { title: string; grade: string; topic: string; scenes: Scene[] }

export const AGENTS: Record<Who, { name: string; role: string; pitch: number; rate: number; color: string }> = {
  teacher: { name: 'Teacher', role: 'Explains and guides', pitch: 1, rate: 0.95, color: '#1f5c45' },
  pip: { name: 'Pip', role: 'Curious classmate who asks questions', pitch: 1.5, rate: 1, color: '#c2551f' },
  sam: { name: 'Sam', role: 'Careful classmate who checks the details', pitch: 0.8, rate: 0.95, color: '#3a4f9a' },
}

const s = (v: unknown, n: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').slice(0, n) : '')
const num = (v: unknown) => { const n = Number(v); return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0 }
const arr = (v: unknown, n: number): any[] => (Array.isArray(v) ? v.slice(0, n) : [])
const who = (v: unknown): Who => (v === 'pip' || v === 'sam' ? v : 'teacher')

export function cleanLesson(raw: any, topic = '', grade = ''): Lesson {
  const scenes: Scene[] = []
  for (const sc of arr(raw?.scenes, 14)) {
    const title = s(sc?.title, 120) || 'Untitled'
    if (sc?.type === 'slide') {
      const lines = arr(sc.lines, 10).map((l) => ({ who: who(l?.who), text: s(l?.text, 400) })).filter((l) => l.text)
      if (!lines.length) continue
      const board: Op[] = []
      for (const o of arr(sc.board, 14)) {
        if (o?.op === 'text' && s(o.t, 60)) board.push({ op: 'text', x: num(o.x), y: num(o.y), t: s(o.t, 60) })
        else if (o?.op === 'line' || o?.op === 'arrow') board.push({ op: o.op, x1: num(o.x1), y1: num(o.y1), x2: num(o.x2), y2: num(o.y2) })
        else if (o?.op === 'rect') board.push({ op: 'rect', x: num(o.x), y: num(o.y), w: num(o.w), h: num(o.h) })
        else if (o?.op === 'circle') board.push({ op: 'circle', x: num(o.x), y: num(o.y), r: Math.min(40, num(o.r)) })
      }
      scenes.push({ type: 'slide', title, bullets: arr(sc.bullets, 6).map((b) => s(b, 160)).filter(Boolean), lines, board })
    } else if (sc?.type === 'quiz') {
      const questions = arr(sc.questions, 6).map((q) => {
        const options = arr(q?.options, 4).map((o) => s(o, 120)).filter(Boolean)
        const a = Math.round(Number(q?.answer))
        return { q: s(q?.q, 300), options, answer: a, explanation: s(q?.explanation, 300) }
      }).filter((q) => q.q && q.options.length >= 2 && q.answer >= 0 && q.answer < q.options.length)
      if (questions.length) scenes.push({ type: 'quiz', title, questions })
    } else if (sc?.type === 'sort') {
      const b = arr(sc.buckets, 2).map((x) => s(x, 40))
      const items = arr(sc.items, 10).map((i) => ({ text: s(i?.text, 60), bucket: (Number(i?.bucket) === 1 ? 1 : 0) as 0 | 1 })).filter((i) => i.text)
      if (b.length === 2 && b[0] && b[1] && items.length >= 3) scenes.push({ type: 'sort', title, prompt: s(sc.prompt, 200), buckets: [b[0], b[1]], items })
    } else if (sc?.type === 'mindmap') {
      const branches = arr(sc.branches, 6).map((x) => ({ label: s(x?.label, 60), items: arr(x?.items, 5).map((i) => s(i, 80)).filter(Boolean) })).filter((x) => x.label)
      if (branches.length) scenes.push({ type: 'mindmap', title, center: s(sc.center, 60) || title, branches })
    } else if (sc?.type === 'project') {
      const milestones = arr(sc.milestones, 6).map((m) => ({ title: s(m?.title, 80), task: s(m?.task, 300), check: s(m?.check, 200) })).filter((m) => m.title && m.task)
      if (milestones.length) scenes.push({ type: 'project', title, goal: s(sc.goal, 300), milestones })
    }
  }
  if (!scenes.length) throw new Error('The AI returned a lesson with nothing usable. Try again.')
  return { title: s(raw?.title, 120) || s(topic, 120) || 'Lesson', grade: s(raw?.grade, 8) || grade, topic: s(topic, 160), scenes }
}

export const CLASSROOM_SYSTEM = `You design a short interactive classroom lesson for school students. Three characters take part: "teacher" explains, "pip" is a curious classmate who asks simple questions, "sam" is a careful classmate who adds a detail or a correction. Content must be accurate, age appropriate and safe. Never include personal data about real people.
Return only JSON: {"title":string,"grade":string,"scenes":[...]}. Scene types:
{"type":"slide","title","bullets":[up to 4 short strings],"lines":[{"who":"teacher|pip|sam","text":"one or two spoken sentences"}] (4 to 7 lines, teacher speaks most),"board":[drawing steps on a 0-100 by 0-100 canvas: {"op":"text","x","y","t"} | {"op":"line"|"arrow","x1","y1","x2","y2"} | {"op":"rect","x","y","w","h"} | {"op":"circle","x","y","r"}] (4 to 10 steps that sketch the idea; keep text under 20 characters and inside the canvas)}
{"type":"quiz","title","questions":[{"q","options":[4 strings],"answer":index 0-3,"explanation"}]} (3 questions)
{"type":"sort","title","prompt","buckets":[string,string],"items":[{"text","bucket":0|1}]} (6 items)
{"type":"mindmap","title","center","branches":[{"label","items":[strings]}]}
{"type":"project","title","goal","milestones":[{"title","task","check"}]} (3 milestones, tasks doable at home with common materials)
Order: 3 or 4 slides, then one sort, one quiz, one mindmap, one project. No HTML, no markdown.`

export const DISCUSS_SYSTEM = `You voice three characters in a classroom: "teacher" (clear, kind, accurate), "pip" (curious classmate), "sam" (careful classmate who checks details). A student raised a hand. Reply with a short exchange in which the teacher answers the question directly and one classmate adds something useful. Keep it age appropriate and under 90 words in total. If the question is unsafe or off topic, the teacher gently steers back to the lesson. Return only JSON: {"replies":[{"who":"teacher|pip|sam","text":string}]} with 2 or 3 replies.`
