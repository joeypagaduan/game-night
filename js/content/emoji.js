// Emoji Charades. kind|answer|other answers that count, split by ;
import { lines } from './lines.js';
const p = ([k, q, alt]) => ({ k, q, alt: alt ? alt.split(';') : [] });
export const NYE = lines(`
Thing|New Year’s kiss|midnight kiss
Thing|New Year’s resolution|resolution;resolutions
Thing|The Times Square ball drop|ball drop;times square
Thing|Fireworks|firework
Thing|Champagne toast|champagne;toast
Song|Auld Lang Syne|
Saying|Out with the old, in with the new|out with the old
Saying|Party like it’s 1999|1999
Thing|Midnight countdown|countdown
Thing|Hangover|hung over
Thing|Baby New Year|new year baby
Movie|When Harry Met Sally|
Movie|Sleepless in Seattle|
Song|Firework|fireworks
Song|Dancing Queen|
Thing|Polar bear plunge|polar plunge
Saying|Time flies|time flies when you’re having fun
Thing|Karaoke night|karaoke`, p);
export const ANY = lines(`
Movie|The Lion King|lion king
Movie|Finding Nemo|nemo
Movie|Titanic|
Movie|Frozen|
Movie|Jaws|
Movie|Jurassic Park|jurassic world
Movie|Home Alone|
Movie|The Wizard of Oz|wizard of oz
Movie|Snow White|snow white and the seven dwarfs
Movie|Beauty and the Beast|
Movie|The Little Mermaid|little mermaid
Movie|Spider-Man|spiderman
Movie|Batman|the dark knight
Movie|Ghostbusters|
Movie|Cinderella|
Movie|Ratatouille|
Movie|Up|
Movie|Toy Story|
Movie|Kung Fu Panda|
Movie|The Princess and the Frog|princess and the frog
Movie|Cars|
Movie|Pirates of the Caribbean|pirates
Movie|Harry Potter|
Movie|Star Wars|
Movie|King Kong|godzilla vs kong
Movie|Planet of the Apes|
Movie|Snakes on a Plane|
Movie|Charlie and the Chocolate Factory|willy wonka;wonka
Movie|The Devil Wears Prada|devil wears prada
Movie|Night at the Museum|
Movie|Lady and the Tramp|
Movie|101 Dalmatians|dalmatians
Movie|Bee Movie|
Movie|The Grinch|how the grinch stole christmas;grinch
Movie|Rocky|
Movie|Free Willy|
Movie|Cast Away|castaway
Movie|Dumbo|
Movie|Bambi|
Movie|Back to the Future|
Movie|Top Gun|top gun maverick
Movie|Men in Black|
Movie|The Hunger Games|hunger games
Movie|Mary Poppins|
Movie|The Nightmare Before Christmas|nightmare before christmas
Movie|Cloudy with a Chance of Meatballs|cloudy with meatballs
Song|Singin’ in the Rain|singing in the rain
Song|Baby Shark|
Song|Purple Rain|
Song|Ring of Fire|
Song|Yellow Submarine|
Song|Let It Go|
Song|Rocket Man|
Song|Eye of the Tiger|
Song|Umbrella|
Song|Girl on Fire|
Song|Single Ladies|put a ring on it
Song|Twinkle Twinkle Little Star|twinkle twinkle
Song|Happy Birthday|happy birthday to you
Song|Old MacDonald Had a Farm|old macdonald
Song|Jingle Bells|
Song|Rolling in the Deep|
Song|Walking on Sunshine|
Song|Here Comes the Sun|
Song|Fly Me to the Moon|
Song|Hound Dog|
Song|Bad Guy|
Song|I Will Survive|
Song|Shake It Off|
Song|Who Let the Dogs Out|
TV show|Friends|
TV show|SpongeBob SquarePants|spongebob
TV show|The Walking Dead|walking dead
TV show|Game of Thrones|
TV show|Breaking Bad|
TV show|Stranger Things|
TV show|Paw Patrol|
TV show|The Bachelor|bachelor;the bachelorette
TV show|Shark Tank|
TV show|The Golden Girls|golden girls
TV show|Scooby-Doo|scooby doo
TV show|Wheel of Fortune|
Saying|It’s raining cats and dogs|raining cats and dogs
Saying|When pigs fly|pigs fly
Saying|Piece of cake|a piece of cake
Saying|The early bird gets the worm|early bird
Saying|Time is money|
Saying|An apple a day keeps the doctor away|an apple a day
Saying|Couch potato|
Saying|Break the ice|
Saying|Let the cat out of the bag|cat out of the bag;cats out of the bag
Saying|Spill the beans|spill the tea
Saying|Elephant in the room|
Saying|Butterflies in your stomach|butterflies in my stomach;butterflies
Saying|Cold feet|
Saying|Money doesn’t grow on trees|money tree;money grows on trees
Saying|Hold your horses|
Saying|Monkey see, monkey do|
Saying|Under the weather|
Saying|Bull in a china shop|
Saying|Kill two birds with one stone|two birds with one stone;two birds one stone
Saying|Beauty sleep|
Saying|Night owl|
Saying|Crocodile tears|
Saying|Busy bee|busy as a bee
Saying|Love is blind|
Saying|Rise and shine|
Thing|Road trip|
Thing|Haunted house|
Thing|Sunburn|sun burn
Thing|Blind date|
Thing|Breakfast in bed|
Thing|Zombie apocalypse|zombies
Thing|Bank robbery|bank robber;rob a bank
Thing|Hot air balloon|
Thing|Tooth fairy|the tooth fairy
Thing|Fast food|
Thing|Brain freeze|
Thing|Wedding cake|
Thing|Bad hair day|
Thing|Traffic jam|traffic
Thing|Snowball fight|
Thing|Shooting star|
Thing|Horror movie|scary movie
Thing|Speeding ticket|
Thing|Food fight|
Thing|Roller coaster|rollercoaster
Thing|Movie night|
Thing|Beach vacation|beach day;vacation
Thing|Alarm clock|
Thing|Secret agent|spy;james bond`, p);
/** What the phone offers, by tab. */
const g = s => s.trim().split(/\s+/);
export const KEYS = [
  ['😀', g('😀 😂 😍 😘 😎 🤓 🥳 😴 😱 😡 😭 😢 🤔 🤫 🤢 🤯 🥶 🥵 😇 😈 👿 🤡 👻 💀 👽 🤖 💩 😷 🤒 🤑 🙄 😬 🤐 😵 🧐 🤠 🙈 🙉 🙊 👶 👦 👧 👨 👩 👴 👵 👸 🤴 👰 🤵 🧙 🧛 🧟 🧜 🧚 🧞 🦸 🦹 👮 🕵️ 👷 👨‍🍳 👩‍🏫 👩‍⚕️ 👨‍🚀 🧑‍🚒 🎅 💃 🕺 👯 👫 👨‍👩‍👧 🏃 🚶 🏊 🏄 🚴 🧘 🛌 🛀')],
  ['✋', g('👍 👎 👏 🙌 🙏 👋 ✋ 👌 ✌️ 🤞 🤘 👉 👈 👆 👇 ☝️ ✊ 👊 💪 🤝 ✍️ 💅 👀 👁️ 👂 👃 👄 👅 🦷 🧠 🫀 🦴 🦵 🦶 💋 ❤️ 💔 💕 💯 ❌ ✅ ❓ ❗ ➕ ➖ ➡️ ⬅️ ⬆️ ⬇️ 🔄 🚫 💤 💥 💨 💬 0️⃣ 1️⃣ 2️⃣ 3️⃣ 4️⃣ 5️⃣ 6️⃣ 7️⃣ 8️⃣ 9️⃣ 🔟')],
  ['🐶', g('🐶 🐕 🐩 🐺 🦊 🐱 🐈 🦁 🐯 🐴 🦄 🐮 🐂 🐷 🐖 🐑 🐐 🐪 🦒 🐘 🦏 🐭 🐹 🐰 🐿️ 🦔 🦇 🐻 🐨 🐼 🦥 🐵 🐒 🦍 🐔 🐣 🐦 🐧 🦅 🦆 🦉 🦩 🐸 🐊 🐢 🐍 🐉 🦕 🦖 🐳 🐬 🐟 🐠 🦈 🐙 🐚 🐌 🦋 🐛 🪱 🐜 🐝 🐞 🕷️ 🕸️ 🦂 🐾')],
  ['🌞', g('🌞 ☀️ 🌅 🌧️ ⛈️ 🌩️ ❄️ ⛄ 🌪️ 🌈 ☁️ 🌙 🌕 ⭐ 🌟 ✨ ☄️ 🌍 🪐 🌌 🔥 💧 🌊 🌋 ⛰️ 🏝️ 🏖️ 🏜️ 🌲 🌳 🌴 🌵 🌱 🍀 🍂 🌹 🌸 🌻 💐 🪨 🧊')],
  ['🍔', g('🍎 🍌 🍇 🍉 🍓 🍒 🍑 🍍 🥥 🍋 🍅 🥑 🌽 🥕 🥔 🫘 🌶️ 🍄 🥜 🍞 🥐 🧀 🥚 🍳 🥓 🥞 🍗 🥩 🍔 🍟 🍕 🌭 🥪 🌮 🌯 🍝 🍜 🍲 🍣 🍤 🍚 🍿 🍦 🍩 🍪 🎂 🍰 🧁 🍫 🍬 🍭 🍯 🥛 ☕ 🍵 🥤 🍺 🍷 🍸 🍹 🍾 🥂 🧂 🍽️')],
  ['🚗', g('🚗 🚕 🚌 🚓 🚑 🚒 🚚 🚜 🏎️ 🏍️ 🚲 🛴 🚂 🚇 ✈️ 🛫 🚁 🚀 🛸 🎈 ⛵ 🚢 ⚓ 🛶 🚦 🛑 ⛽ 🚧 🗺️ 🏠 🏚️ 🏰 🏢 🏥 🏦 🏨 🏫 🏭 ⛪ 🗽 🗼 🌉 🎡 🎢 🎪 ⛺ 🌃 🏙️ 🇺🇸 🇫🇷 🇮🇹 🇬🇧 🇪🇸 🇲🇽 🇯🇵 🇨🇳 🇧🇷')],
  ['🎸', g('🎉 🎊 🎁 🎃 🎄 🎆 🎇 🧨 🪩 🎤 🎧 🎵 🎶 🎸 🎹 🥁 🎺 🎻 🎷 🎬 🎥 📺 📷 🎮 🎲 🧩 🃏 🎯 🎳 ⚽ 🏀 🏈 ⚾ 🎾 🏐 🏒 ⛳ 🥊 🏆 🥇 👑 💍 💎 👗 👠 👞 👢 👟 🧦 👒 🎩 👓 🕶️ 👜 👔 👙 ☂️ 🧳 🪞 🛏️ 🛋️ 🚪 🪟 🚿 🛁 🚽 🧹 🧼 🪣 ⏰ ⌛ ⏱️ 📅 📱 💻 📞 ✉️ 📚 📖 ✏️ ✂️ 🔑 🔒 🔨 🪓 🔪 🗡️ ⚔️ 🛡️ 🔫 💣 🏹 🪄 🔮 💡 🔦 🕯️ 🧲 💊 💉 🩹 🩺 ⚰️ 🪦 💰 💵 💳 🧾 🗳️ 🗑️ 🎒 🧸 🪁 🪀 🏴‍☠️')]
];
