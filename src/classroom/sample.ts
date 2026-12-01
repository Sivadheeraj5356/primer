import type { Lesson } from '../../shared/classroom'

export const SAMPLE: Lesson = {
  title: 'The Water Cycle', grade: '4', topic: 'The water cycle',
  scenes: [
    {
      type: 'slide', title: 'Water goes round and round',
      bullets: ['The sun warms water', 'Water vapour rises', 'Clouds form, rain falls'],
      lines: [
        { who: 'teacher', text: 'Today we follow a drop of water on a long trip. The sun warms the sea, and some water turns into an invisible gas called vapour.' },
        { who: 'pip', text: 'Where does the vapour go?' },
        { who: 'teacher', text: 'It rises. High up it is cold, so the vapour turns back into tiny drops. Millions of drops together make a cloud.' },
        { who: 'sam', text: 'Turning from gas back into liquid is called condensation.' },
        { who: 'teacher', text: 'Right. When the drops get heavy they fall as rain, and the trip starts again.' },
      ],
      board: [
        { op: 'circle', x: 85, y: 12, r: 7 }, { op: 'text', x: 78, y: 26, t: 'Sun' },
        { op: 'rect', x: 5, y: 78, w: 90, h: 14 }, { op: 'text', x: 40, y: 88, t: 'Sea' },
        { op: 'arrow', x1: 25, y1: 76, x2: 25, y2: 40 }, { op: 'text', x: 28, y: 58, t: 'vapour rises' },
        { op: 'rect', x: 15, y: 20, w: 40, h: 14 }, { op: 'text', x: 25, y: 30, t: 'cloud' },
        { op: 'arrow', x1: 60, y1: 36, x2: 60, y2: 72 }, { op: 'text', x: 63, y: 56, t: 'rain falls' },
      ],
    },
    {
      type: 'sort', title: 'Sort it out', prompt: 'Does the water gain heat or lose heat in this step?',
      buckets: ['Warms up', 'Cools down'],
      items: [{ text: 'Evaporation', bucket: 0 }, { text: 'Condensation', bucket: 1 }, { text: 'Sun shines on the sea', bucket: 0 }, { text: 'Vapour reaches cold air', bucket: 1 }],
    },
    {
      type: 'quiz', title: 'Quick check',
      questions: [
        { q: 'What makes water turn into vapour?', options: ['Heat from the sun', 'Wind only', 'The moon', 'Salt'], answer: 0, explanation: 'Heat gives the water the energy to become a gas.' },
        { q: 'What is it called when vapour turns back into drops?', options: ['Evaporation', 'Condensation', 'Freezing', 'Melting'], answer: 1, explanation: 'Condensation makes clouds.' },
      ],
    },
    {
      type: 'mindmap', title: 'Map of the cycle', center: 'Water cycle',
      branches: [{ label: 'Evaporation', items: ['Sun heats water', 'Vapour rises'] }, { label: 'Condensation', items: ['Cold air', 'Clouds form'] }, { label: 'Precipitation', items: ['Rain', 'Snow', 'Hail'] }],
    },
    {
      type: 'project', title: 'Make a cloud in a jar', goal: 'Show condensation with things from the kitchen.',
      milestones: [
        { title: 'Set up', task: 'Pour a little hot water into a glass jar. Ask an adult to help.', check: 'You can see steam inside.' },
        { title: 'Cool it', task: 'Place a plate with ice on top of the jar and wait a minute.', check: 'Mist forms under the plate.' },
        { title: 'Explain', task: 'Tell someone which step was evaporation and which was condensation.', check: 'You used both words correctly.' },
      ],
    },
  ],
}
