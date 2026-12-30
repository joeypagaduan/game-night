// Majority Rules. question|choice|choice|… (2 to 4). No right answers.
import { lines } from './lines.js';
const p = ([q, ...o]) => ({ q, o });
export const NYE = lines(`
Best part of New Year’s Eve?|The countdown|The food|The fireworks|Going home
Best thing to do at midnight?|Kiss someone|Make noise|Make a wish|Keep sleeping
How many days does the average resolution last?|One week|One month|Until spring|It never started
Best midnight snack?|Pizza|Something sweet|Chips and dip|Whatever’s in the fridge
Is New Year’s Eve overrated?|Absolutely|Never|Only the going-out part
Best New Year’s drink?|Champagne|Sparkling cider|Hot chocolate|Coffee
When should holiday decorations come down?|January 1|Mid-January|February|Never
Best place to watch the ball drop?|On the couch|In Times Square|At a party|In bed, tomorrow
Which resolution is the biggest lie?|Going to the gym|Eating healthy|Saving money|Less phone time
What should 2027 have more of?|Money|Sleep|Vacations|Snacks
Which would ruin New Year’s Eve the most?|No music|No food|No friends|No clock
What’s the right time to arrive at an 8:00 party?|7:55|8:00|8:30|9:15
What’s the best noisemaker?|Party horn|Pots and pans|Fireworks|Screaming
Who’s having the worst New Year’s Eve?|The bartender|The taxi driver|The dog|The person stuck at work
What’s the best thing about January?|A fresh start|Leftovers|Everything’s on sale|Nothing at all
Confetti is…|Magical|A mess|Both, and I’d do it again
The best New Year’s outfit?|Sequins|Something black|Pajamas|A sweater
A new year feels like…|A fresh start|The same but colder|A Monday`, p);
export const ANY = lines(`
Is a hot dog a sandwich?|Yes|No
Does pineapple belong on pizza?|Yes|No|Only when nobody’s looking
How should toilet paper hang?|Over|Under|It sits on the counter
Is cereal a soup?|Yes|No|I need to lie down
Which goes first?|Cereal|Milk
Best pizza topping?|Pepperoni|Mushrooms|Sausage|Just cheese
Best superpower?|Flying|Invisibility|Reading minds|Stopping time
Which would you rather fight?|One horse-sized duck|A hundred duck-sized horses
Best season?|Spring|Summer|Fall|Winter
What’s the most useless body part?|Pinky toe|Earlobe|Eyebrows|Appendix
Best kind of potato?|Fries|Mashed|Baked|Chips
The worst chore?|Dishes|Laundry|Cleaning the bathroom|Taking out the trash
Which animal would be the rudest if it could talk?|Cat|Goose|Camel|Chihuahua
Which animal would make the best roommate?|Dog|Sloth|Penguin|Otter
Best movie snack?|Popcorn|Candy|Nachos|A secret burrito
What do you grab first in a zombie attack?|Food|A weapon|My phone|My shoes
Which sound is the worst?|Alarm clock|Nails on a chalkboard|Loud chewing|A mosquito at night
Best day of the week?|Friday|Saturday|Sunday|Thursday, for some reason
Worst day of the week?|Monday|Tuesday|Wednesday|Sunday night
What’s the best ice cream?|Chocolate|Vanilla|Strawberry|Mint chocolate chip
Is water wet?|Yes|No|Stop it
Where’s the best seat on a plane?|Window|Aisle|Somehow, the middle
What should you do with the last slice of pizza?|Offer it around|Eat it quickly|Cut it in half|Save it
Which is worse?|Always too hot|Always too cold
Which would you give up first?|Coffee|Chocolate|Cheese|Bread
How long can food be on the floor?|Five seconds|Ten seconds|Depends on the food|Zero
Best breakfast?|Pancakes|Eggs and bacon|Cereal|Skip it and sleep
Best condiment?|Ketchup|Mayo|Mustard|Ranch
Which would survive on a desert island the longest?|A scout|A chef|A cat|My aunt
Best time to exercise?|Morning|Lunch|Evening|Never
Which is the scariest?|Spiders|Heights|Public speaking|The dentist
How many pillows is the right number?|One|Two|Three|All of them
Best way to eat an Oreo?|Twist it|Dunk it|Whole, in one go|Two at once
What’s the best dinosaur?|T. rex|Triceratops|Velociraptor|Stegosaurus
What’s the best shape?|Circle|Triangle|Square|Star
What would aliens want from us?|Our water|Our snacks|Our dogs|To be left alone
Best thing to find in an old coat?|Money|Candy|A love letter|Lost keys
What’s the best seat in the car?|Driver|Front passenger|Back window|The trunk
Best road trip rule?|Driver picks the music|Snacks every hour|No feet on the dash|Nobody sleeps
What’s the worst thing to step on barefoot?|A LEGO brick|Something wet|A slug|A plug
Which is the best nap?|20 minutes|One hour|Three hours|Accidental
Pick a pet|Dog|Cat|Fish|Tiny dragon
Which kitchen gadget would you save?|Microwave|Coffee maker|Air fryer|Toaster
Best sandwich cut?|Diagonal|Straight across|Don’t cut it
What’s the best holiday?|Christmas|Halloween|Thanksgiving|My birthday
What’s the best number?|7|3|13|42
Who wins?|A bear|A shark, but it’s on land|A moose|A very angry goose
Which is more trustworthy?|A person who hates dogs|A person who eats pizza with a fork
Best excuse for being late?|Traffic|Overslept|Couldn’t find my keys|No excuse, own it
Which game show would you win?|Jeopardy!|Wheel of Fortune|The Price Is Right|None of them
What’s the best cookie?|Chocolate chip|Oatmeal raisin|Peanut butter|Sugar
How do you feel about ghosts?|Real|Fake|Fake until 3 a.m.
Which would you rather have?|A personal chef|A driver|A house cleaner|A clone
Which is the best smell?|Fresh bread|Coffee|Rain|New car
The right number of alarms?|One|Three|Nine|My body just knows
Socks in bed?|Yes|No|Just one
What’s the best way to answer the phone?|Hello?|Yep?|I let it ring|Text me instead
Which is the best cheese?|Cheddar|Mozzarella|Brie|The orange powder kind`, p);
