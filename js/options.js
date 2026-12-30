// The options, for the TV and for the host's phone. Kept on the TV's device, except the mode, which belongs to the room.
export const OPTS = [
  { h: 'Game' },
  { id: 'mode', tv: true, l: 'Mode', v: [['nye', 'New Year’s'], ['any', 'Anytime']] },
  { id: 'len', l: 'Game length', v: [[0, 'Short'], [1, 'Normal'], [2, 'Long']] },
  { id: 'pace', l: 'Time to answer', v: [[1.5, 'Relaxed'], [1, 'Normal'], [0.7, 'Quick']] },
  { id: 'review', l: 'Review speed', v: [['normal', 'Normal'], ['fast', 'Fast']] },
  { id: 'pick', l: 'Who picks the game', v: [['all', 'Anyone'], ['host', 'Only the host']] },
  { id: 'cats', l: 'Trivia categories', v: [['all', 'Players choose'], ['game', 'Random']] },
  { h: 'Look' },
  { id: 'theme', l: 'Colors', v: [['midnight', 'Midnight'], ['sunset', 'Sunset'], ['forest', 'Forest'], ['ocean', 'Ocean'], ['arcade', 'Arcade']] },
  { id: 'text', l: 'Text size', v: [['normal', 'Normal'], ['large', 'Large']] },
  { id: 'motion', l: 'Animations', v: [['full', 'Full'], ['calm', 'Calm']] },
  { h: 'Sound' },
  { id: 'music', l: 'Music', v: [[0, 'Off'], [1, 'Quiet'], [2, 'Normal'], [3, 'Loud']] },
  { id: 'voice', l: 'Voice reads trivia', v: [[0, 'Off'], [1, 'Quiet'], [2, 'Normal'], [3, 'Loud']] },
  { id: 'sfx', l: 'Sound effects', v: [[0, 'Off'], [1, 'Quiet'], [2, 'Normal'], [3, 'Loud']] }
];
