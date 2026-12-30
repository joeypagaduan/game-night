// How a question is read aloud, where that isn't how it's written. Used by voice.mjs, which makes the clips in voice/.
/** Questions that need their own wording: reading them as written would sound wrong or give the answer away. */
export const SPECIAL = {
  'Which emoji does Gen Z use to say “that’s so funny I’m dead”?': 'Which emoji does Gen Z yooz to say, that is so funny, I\'m dead?', 'Finish the Valley Girl line: “Gag me with a…”': 'Finish the Valley Girl line: Gag me with uh', 'Finish the insult from “Heathers”: “What’s your…, Heather?”': 'Finish the insult from Heathers: What\'s your blank, Heather?',
  'What does TL;DR stand for?': 'What does T L D R stand for?', 'What does “fr fr” stand for?': 'What does F R, F R stand for?', 'On which day of the week do people post old photos with #TBT?': 'On which day of the week do people post old photos with hashtag T B T?',
  'What is the symbol “&” called?': 'What is this symbol called?',
  'Which scientist had wild white hair and wrote E = mc²?': 'Which scientist had wild white hair, and wrote E equals M C squared?',
  'What is H₂O better known as?': 'What is H two O better known as?',
  'Unscramble LISTEN to get a word that means “quiet.”': 'Unscramble the word listen, to get a word that means quiet.',
  'What does the “L” stand for on a car’s PRNDL shifter?': 'What does the L stand for, on a car’s gear shifter?',
  'Which French prisoner number is 24601?': 'Which French prisoner is number two four six oh one?',
  'Which detective lives at 221B Baker Street?': 'Which detective livz at two twenty-one B, Baker Street?',
  'Which company makes the 747?': 'Which company makes the seven forty-seven?',
  'Which word did fans attach to everything in summer 2026: “kinda …”?': 'Which word did fans attach to everything in summer 2026? Kinnda, blank.',
  'Which wedding did about 750 million people watch in 1981?': 'Which wedding did about seven hundred and fifty million people watch in 1981?',
  'What does URL stand for? Uniform resource…': 'What does U R L stand for? Uniform resource, what?',
  'What does “ASAP” stand for? As soon as…': 'What does A S A P stand for? As soon as, what?',
  'What does “XO” at the end of a letter mean?': 'What does X O at the end of a letter mean?',
  'What was BTS’s 2026 comeback album called?': 'What was the 2026 comeback album by B T S called?',
  'What does BMW’s “B” stand for?': 'What does the B in B M W stand for?',
  'Which metal has the chemical symbol Au?': 'Which metal has the chemical symbol A, U?',
  'Two wrongs don’t make a …': 'Two wrongs don’t make a, blank.',
  'How does a 24-hour clock show midnight?': 'How does a twenty-four hour clock show midnight?',
  'Who won the 1998 home run race with 70 homers?': 'Who won the 1998 home run race, with seventy homers?'
};
/** Names and words the voice gets wrong, respelled the way they sound. */
export const SOUNDS = {
  'Skibidi': 'Skibbiddy', 'Cappuccina': 'Cah poo cheena', '10-4': 'ten four', 'CB radio': 'C B radio', 'late ’60s': 'late 60s', 'Let him…': 'Let him blank', 'Imagine if…': 'Imagine if blank',
  'cheugy': 'chooghee', 'da bomb': 'duh bomb',
  'Khalifa': 'Kaleefa', 'DiMaggio': 'Dimajjio', 'supercalifragilisticexpialidocious': 'super calla fragilistic expi alidocious', '8:00': 'eight o\'clock', 'noisemaker': 'noise maker',
  'Pokémon': 'Pohkaymon', 'Remy': 'Remmy', 'Hasta la vista': 'Ahsta la veesta', 'Sachertorte': 'Zocker torta', 'Kelce': 'Kelsey', 'Carpe diem': 'Carpay deeum', 'Bluey': 'Blooey', 'Volare': 'Vo lah ray',
  'Elisha': 'E lye sha', 'Daenerys': 'Duh nair iss', 'Alysa Liu': 'A leesa Loo', 'Johannes Høsflot Klæbo': 'Yohaness Hoose flot Klaybo', 'Nowruz': 'Nohrooz', 'Songkran': 'Song krahn', 'kinara': 'kee nahra',
  'Mjölnir': 'Me ole neer', 'Moana': 'Mo ahna', 'Mii': 'Mee', 'cannoli': 'kuh noly', 'Smilodon': 'Smylodon', 'Stolz': 'Stoltz', 'Hamelin': 'Hamlin', 'gondolas': 'gonn duh luz', 'Puebla': 'Poo ebla', 'Poirot': 'Poirow',
  'Rapunzel': 'Ruh punzel', 'Stallone': 'Stuh lone', 'Sergey': 'Sergei', 'Usain': 'You sane', 'Levi': 'Lee vye', 'Simeon': 'Simmeon', 'croissant': 'kruh sahnt', 'Zayu': 'Zah you', 'Genghis': 'Ghengis', 'calamari': 'cala mahri',
  'patella': 'puh tella', 's’mores': 'smores', 'Bono': 'Bonno', 'Dictionary.com’s': 'Dictionary dot com’s'
};
/** Words with two pronunciations, where the voice picks the wrong one. */
const LIVE = /^(In which country does Punch|SpongeBob lives|Which detective lives|Which bear loves|In which period did|Which cartoon family|In which town do)/, USE = /^(Which calendar do|What did the first Times|How many time zones does the main|Which alias does|What does a sailboat|What process do|What sense do)/;
const DECADES = { 60: 'sixties', 1960: 'nineteen sixties', 80: 'eighties', 90: 'nineties', 1630: 'sixteen thirties', 1830: 'eighteen thirties', 1860: 'eighteen sixties' };
export function spoken(q) {
  if (SPECIAL[q]) return SPECIAL[q].replace(/’/g, "'");
  if (LIVE.test(q)) q = q.replace(/\blives\b/, 'livz').replace(/\blive\b/, 'liv'); if (USE.test(q)) q = q.replace(/\buse\b/, 'yooz');
  for (const w in SOUNDS) q = q.replaceAll(w, SOUNDS[w]);
  return q
    .replace(/ … /g, ' blank ').replace(/ …$/, ', blank.').replace(/…/g, '')
    .replace(/\$(\d+) (billion|million)/g, '$1 $2 dollars').replace(/(\d)%/g, '$1 percent').replace(/×/g, 'times').replace(/ \+ /g, ' plus ').replace(/π/g, 'pie')
    .replace(/\b(\d+)s\b/g, (m, n) => DECADES[n] || m).replace(/\bNo\. (\d)/g, 'number $1')
    .replace(/\b(Montezuma|Elizabeth) II\b/g, '$1 the Second').replace(/\bHenry VIII\b/, 'Henry the Eighth').replace(/\b(War|Artemis) II\b/g, '$1 Two').replace(/\bAuto VI\b/, 'Auto Six')
    .replace(/\bU\.S\./g, 'U S').replace(/\bE\.T\./g, 'E T').replace(/\bJ\.R\./g, 'J R').replace(/\bWile E\./g, 'Wile E').replace(/\bT\. rex/g, 'T Rex')
    .replace(/\b(SMH|ICYMI|TBT|IJBOL|BFF|BYOB|VHS|CPU|LOL|BRB|DM|GPS|RSVP|IP|BMW|BTS|MVP|CEO|TV|UK|BC)\b/g, m => [...m].join(' '))
    .replace(/[“”]/g, '').replace(/’/g, "'").replace(/ {2,}/g, ' ').trim();
}
