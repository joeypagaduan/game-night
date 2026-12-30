// What the TV's voice says between questions. Every line here has a clip in voice/, so run tools/voice.mjs after changing one.
export const COUNT = ['Time’s up!', 'One', 'Two', 'Three']; // by seconds left
export const intro = name => 'It’s time for ' + name.replace(/[!?]+$/, '') + '!';
export const TIE = 'It’s a tie! Sudden death!', AWARDS = 'It’s time for the awards!', THIRD = 'In third place…', SECOND = 'In second place…', WINNER = 'And the winner is…', WINNERS = 'And the winners are…', CHAMPION = 'And the game night champion is…';
export const all = games => [...COUNT, ...new Set(games.flatMap(g => [g.name, g.nyeName]).map(intro)), TIE, AWARDS, THIRD, SECOND, WINNER, WINNERS, CHAMPION];
