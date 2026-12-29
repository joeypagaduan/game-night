// Who Knows Who? {n} is the person in the hot seat. d: made-up answers the app adds when there aren't enough players.
export const NYE = [
  { q: 'What resolution will {n} give up on by January 10?', d: ['No phone in bed', 'Drinking more water', 'Waking up at 6 a.m.'] },
  { q: 'What was the best thing that happened to {n} in 2026?', d: ['A really good nap', 'Finding a lost sweater', 'A surprise day off'] },
  { q: 'What did {n} waste the most money on in 2026?', d: ['Takeout coffee', 'A gym membership', 'Things on sale'] },
  { q: 'What would {n} like to leave behind in 2026?', d: ['Group chats', 'Doing dishes', 'Setting alarms'] },
  { q: 'What should {n} finally learn to do in 2027?', d: ['Parallel park', 'Make sourdough', 'Say no to people'] },
  { q: 'What is {n} secretly thinking about at 11:59?', d: ['Going to bed', 'The leftover snacks', 'Who to text first'] },
  { q: 'What is the title of {n}’s 2026 memoir?', d: ['I Was Going to Do That', 'Five More Minutes', 'It Seemed Like a Good Idea'] },
  { q: 'What did {n} say most often in 2026?', d: ['Where are my keys?', 'I’m on my way', 'That’s not what I ordered'] },
  { q: 'What would {n} do with a surprise $500 on January 1?', d: ['Put it in savings', 'Book a massage', 'Buy everyone pizza'] },
  { q: 'What was {n}’s most embarrassing moment of the year?', d: ['Waving at a stranger', 'Calling a teacher Mom', 'Falling up the stairs'] },
  { q: 'What trip does {n} want to take in 2027?', d: ['Italy, for the food', 'A cabin with no wifi', 'Hawaii'] },
  { q: 'What does {n} always eat too much of at a New Year’s party?', d: ['Spinach dip', 'Tiny sausages', 'Cheese'] },
  { q: 'What time does {n} really want to go to bed tonight?', d: ['9:45', '12:01 on the dot', 'Already asleep inside'] },
  { q: 'What was {n}’s most-used excuse in 2026?', d: ['Traffic was terrible', 'I didn’t see your text', 'I’m not feeling well'] },
  { q: 'Which award did {n} earn in 2026?', d: ['Best Late Arrival', 'Snack Champion', 'Most Tabs Open'] },
  { q: 'What did {n} buy in 2026 and never use?', d: ['A yoga mat', 'An air fryer', 'A fancy planner'] },
  { q: 'What will {n} be famous for in 2027?', d: ['A viral cooking video', 'Winning a hot dog contest', 'Rescuing a cat'] },
  { q: 'What was the best meal {n} had this year?', d: ['Tacos from a truck', 'Someone else’s fries', 'Breakfast for dinner'] },
  { q: 'What is one thing {n} would do over from 2026?', d: ['That haircut', 'Take more photos', 'Sleep in more'] },
  { q: 'What would {n} put in a time capsule tonight?', d: ['A phone charger', 'A grocery receipt', 'A handwritten note'] }
];
export const ANY = [
  { q: 'What would {n} grab first if the house were on fire (people and pets are safe)?', d: ['The phone charger', 'Old photo albums', 'A favorite blanket'] },
  { q: 'What is {n}’s hidden talent?', d: ['Whistling with no hands', 'Folding fitted sheets', 'Remembering birthdays'] },
  { q: 'What is {n}’s most irrational fear?', d: ['Escalators', 'Moths', 'Unknown callers'] },
  { q: 'What would {n}’s reality show be called?', d: ['Mildly Annoyed', 'Late Again', 'Snack Hunters'] },
  { q: 'What song does {n} secretly love?', d: ['Dancing Queen', 'Baby Shark', 'My Heart Will Go On'] },
  { q: 'What is {n}’s go-to midnight snack?', d: ['Cereal', 'Shredded cheese from the bag', 'Cold pizza'] },
  { q: 'What did {n} want to be at age 8?', d: ['An astronaut', 'A veterinarian', 'A dolphin trainer'] },
  { q: 'What tiny thing annoys {n} the most?', d: ['Loud chewing', 'Slow walkers', 'Empty milk cartons in the fridge'] },
  { q: 'Which celebrity would {n} invite to dinner?', d: ['Dolly Parton', 'Tom Hanks', 'Keanu Reeves'] },
  { q: 'What would {n}’s superpower be?', d: ['Always finding parking', 'Teleporting home', 'Talking to dogs'] },
  { q: 'What is the oldest thing {n} still wears?', d: ['A school hoodie', 'Slippers from 2009', 'A concert T-shirt'] },
  { q: 'What food would {n} happily never eat again?', d: ['Mushrooms', 'Olives', 'Cottage cheese'] },
  { q: 'What was the last thing {n} searched for online?', d: ['How long do eggs last', 'Weather tomorrow', 'Is it too late to nap'] },
  { q: 'What would {n} do as mayor for a day?', d: ['Free ice cream', 'Ban leaf blowers', 'Three-day weekends'] },
  { q: 'What would get {n} arrested?', d: ['Petting a police horse', 'Unpaid library fines', 'Sneaking snacks into a movie'] },
  { q: 'What is {n}’s guilty-pleasure TV show?', d: ['Old game shows', 'Baking competitions', 'Anything with real estate'] },
  { q: 'What chore does {n} avoid at all costs?', d: ['Cleaning the shower', 'Putting away laundry', 'Taking out the trash'] },
  { q: 'What would {n} name a boat?', d: ['Unsinkable II', 'Knot Working', 'Sea You Later'] },
  { q: 'What does {n} do when nobody is home?', d: ['Sings loudly', 'Talks to the furniture', 'Eats over the sink'] },
  { q: 'What is the best gift {n} ever got?', d: ['A bicycle', 'A puppy', 'A handmade card'] }
];
// For two players: the hot seat picks, the other predicts.
export const PICK_NYE = [
  { q: 'The perfect New Year’s Eve for {n}?', o: ['Big loud party', 'Dinner with a few people', 'Couch, blanket, movie', 'Asleep by ten'] },
  { q: 'Which resolution would {n} actually keep?', o: ['Exercise more', 'Spend less', 'Read more', 'See friends more'] },
  { q: 'It’s 12:05. What is {n} doing?', o: ['Dancing', 'Texting everyone', 'Eating', 'Looking for shoes to go home'] },
  { q: 'What does {n} want most from 2027?', o: ['More money', 'More sleep', 'More travel', 'More fun'] },
  { q: 'How would {n} rate 2026?', o: ['Best year yet', 'Pretty good', 'It was a year', 'Never again'] },
  { q: 'Which midnight drink does {n} choose?', o: ['Champagne', 'Something sparkling, no alcohol', 'Hot chocolate', 'Coffee, black'] },
  { q: 'What would {n} do with one extra hour on December 31?', o: ['Nap', 'Party', 'Call family', 'Clean up'] },
  { q: 'What does {n} do with holiday decorations?', o: ['Down on January 1', 'Down by mid-January', 'Up until spring', 'What decorations?'] }
];
export const PICK_ANY = [
  { q: 'What would {n} spend a surprise $500 on?', o: ['Clothes', 'A trip', 'Food', 'Savings'] },
  { q: 'Which vacation would {n} pick?', o: ['Beach', 'Big city', 'Mountains', 'Staying home'] },
  { q: 'Which superpower would {n} choose?', o: ['Flying', 'Invisibility', 'Reading minds', 'Stopping time'] },
  { q: 'What would {n} least like to do?', o: ['Give a speech', 'Hold a spider', 'Sing karaoke', 'Skydive'] },
  { q: 'What is {n}’s comfort food?', o: ['Pizza', 'Soup', 'Ice cream', 'Mac and cheese'] },
  { q: 'Lost in the woods, {n} would…', o: ['Have a plan', 'Panic', 'Enjoy the quiet', 'Blame someone else'] },
  { q: 'Which would {n} give up for a year?', o: ['Coffee', 'Social media', 'Dessert', 'TV'] },
  { q: 'Which movie night does {n} want?', o: ['Comedy', 'Horror', 'Romance', 'Action'] },
  { q: 'What time is {n} at their best?', o: ['Early morning', 'Midday', 'Evening', 'After midnight'] },
  { q: 'Which pet suits {n} best?', o: ['Dog', 'Cat', 'Fish', 'A plant'] },
  { q: 'Which job would {n} be worst at?', o: ['Teacher', 'Chef', 'Pilot', 'Librarian'] },
  { q: 'How does {n} handle being late?', o: ['Never late', 'Texts “almost there” from home', 'Runs', 'Doesn’t notice'] }
];
