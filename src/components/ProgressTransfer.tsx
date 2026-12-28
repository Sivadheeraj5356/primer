import { useRef, useState } from 'react'
import { Button, Flex, Text } from '@radix-ui/themes'
import { useLearner } from './LearnerContext'
import { temporaryProgress, listLearners, saveLearner } from '../engine/storage'
import { SKILLS } from '../engine/skills'
import type { LearnerState } from '../engine/mastery'

function count(n: number) { return Number.isSafeInteger(n) && n >= 0 }
function timestamp(n: number) { return count(n) && n <= 8640000000000000 }

function progress(data: LearnerState) {
  const { createdAt, totalStars, skills, sessions } = data
  if (!timestamp(createdAt) || !count(totalStars) || !skills || typeof skills !== 'object' ||
      Array.isArray(skills) || !Array.isArray(sessions)) throw Error()
  const clean: LearnerState['skills'] = {}
  for (const [id, value] of Object.entries(skills)) {
    const skill = SKILLS.find(item => item.id === id)
    const { mastery, attempts, correct, level, lastPracticed, streak = 0 } = value
    if (!skill || !Number.isFinite(mastery) || mastery < 0 || mastery > 1 ||
        !count(attempts) || !count(correct) || correct > attempts ||
        !count(level) || level < 1 || level > skill.maxLevel ||
        !(lastPracticed === null || timestamp(lastPracticed)) || !Number.isSafeInteger(streak)) throw Error()
    clean[id] = { mastery, attempts, correct, level, lastPracticed, streak }
  }
  return { createdAt, totalStars, skills: clean, sessions: sessions.map(({ at, domain, activities, correct, minutes }) => {
    if (!timestamp(at) || !['reading','writing','numbers'].includes(domain) ||
        !count(activities) || !count(correct) || correct > activities ||
        !Number.isFinite(minutes) || minutes < 0) throw Error()
    return { at, domain, activities, correct, minutes }
  }) }
}

export function ProgressTransfer() {
  const { learner, switchLearner } = useLearner()
  const input = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState('')
  function download() {
    try {
      const json = JSON.stringify({ format: 'primer-v1', ...progress(learner) })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
      link.download = 'primer-progress.json'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
      setMessage('Keep the downloaded file private.')
    } catch { setMessage('Could not export this profile.') }
  }
  async function restore(file: File) {
    try {
      if (file.size > 5 * 1024 * 1024) throw Error()
      const data = JSON.parse(await file.text())
      if (data.format !== 'primer-v1') throw Error()
      const copy = progress(data)
      const names = new Set(listLearners())
      let i = 1
      while (names.has('Restored ' + i)) i++
      const name = 'Restored ' + i
      saveLearner({ name, ...copy })
      switchLearner(name)
      setMessage(temporaryProgress() ? 'Opened ' + name + ' in this tab only. Keep the original file.' : 'Opened a new profile called ' + name + '.')
    } catch { setMessage('Could not restore. Check the Primer file and available browser storage.') }
  }
  return <>
    <Text size="2">Move progress to another browser with a private file. It includes scores and session dates and omits the learner’s name. Each import creates a new profile.</Text>
    <Flex gap="2" wrap="wrap">
      <Button variant="soft" onClick={download}>Download progress</Button>
      <Button variant="outline" onClick={() => input.current?.click()}>Import progress</Button>
      <input hidden ref={input} type="file" accept=".json" onChange={event => {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (file) void restore(file)
      }} />
    </Flex>
    <Text role="status" size="2">{message}</Text>
  </>
}
