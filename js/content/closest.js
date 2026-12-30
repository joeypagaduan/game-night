// Closest Wins. question|answer|unit. Use "year" as the unit for years, so they're shown without a comma.
import { lines } from './lines.js';
const p = ([q, a, u]) => ({ q, a: +a, u: u || '' });
export const NYE = lines(`
In what year did a ball first drop in Times Square on New Year’s Eve?|1907|year
How many pounds did the very first Times Square ball weigh?|700|pounds
How many light bulbs did the first Times Square ball have?|100|bulbs
How many crystal triangles covered the Times Square ball used from 2009 to 2024?|2688|triangles
About how many pounds of confetti fall on Times Square on New Year’s Eve?|3000|pounds
In what year did Dick Clark’s “New Year’s Rockin’ Eve” start?|1972|year
In what year did Robert Burns write “Auld Lang Syne”?|1788|year
In what year was the first Rose Parade held?|1890|year
In what year was the Gregorian calendar, the one we use, introduced?|1582|year
In what year did Times Square get its name?|1904|year
How many hours were there in 2026?|8760|hours
How many minutes are there in January?|44640|minutes
How many seconds are there in one day?|86400|seconds
How many letters are there in the names of all twelve months together?|74|letters
What do all the numbers on a clock face add up to?|78|
How many times a day do a clock’s hour and minute hands line up?|22|times
In a normal year, what number day of the year is the Fourth of July?|185|
In a normal year, what number day of the year is Halloween?|304|
From January 1, 2027, how many days is it until Christmas Day?|358|days
How many time zones does Russia have?|11|time zones`, p);
export const ANY = lines(`
How many bones does an adult human have?|206|bones
How tall is the Eiffel Tower, in feet?|1083|feet
How tall is the Statue of Liberty from the ground to the torch, in feet?|305|feet
How many floors does the Empire State Building have?|102|floors
How high is Mount Everest, in feet?|29032|feet
How tall is the Burj Khalifa, the world’s tallest building, in feet?|2717|feet
How long is the main span of the Golden Gate Bridge, in feet?|4200|feet
How many miles long is the Grand Canyon?|277|miles
How far away is the Moon on average, in miles?|238855|miles
How far is it around the Earth at the equator, in miles?|24901|miles
How fast does light travel, in miles per second?|186282|miles per second
How many keys does a piano have?|88|keys
How many letter tiles are in a Scrabble set, counting the blanks?|100|tiles
How many squares are on a Scrabble board?|225|squares
How many spaces are there around a Monopoly board?|40|spaces
How many dots are there on a pair of dice?|42|dots
How many tiles are in a standard set of dominoes?|28|tiles
How many stitches are on a major league baseball? (Count the double stitches.)|108|stitches
How many games does a Major League Baseball team play in a regular season?|162|games
How long is an NBA court, in feet?|94|feet
How many Olympic medals did Michael Phelps win?|28|medals
How many games long was Joe DiMaggio’s hitting streak?|56|games
In what year did someone first run a mile in under four minutes?|1954|year
How many hot dogs did Joey Chestnut eat in ten minutes in 2021?|76|hot dogs
In what year did the Titanic sink?|1912|year
In what year were Oreos first sold?|1912|year
In what year was Coca-Cola invented?|1886|year
In what year were Crayola crayons first sold?|1903|year
In what year did the Barbie doll come out?|1959|year
In what year did Disneyland open?|1955|year
In what year did Walt Disney World open?|1971|year
In what year did the first Star Wars movie come out?|1977|year
In what year did the movie “Titanic” come out?|1997|year
In what year did “The Wizard of Oz” come out?|1939|year
In what year did “Sesame Street” first air?|1969|year
In what year did “Friends” first air?|1994|year
In what year did “Toy Story” come out?|1995|year
In what year was the first Super Bowl played?|1967|year
In what year did YouTube launch?|2005|year
In what year did the first iPhone go on sale?|2007|year
In what year was the Rubik’s Cube invented?|1974|year
In what year did the Berlin Wall fall?|1989|year
In what year will Halley’s Comet come back?|2061|year
How many episodes of “Friends” are there?|236|episodes
How many episodes of the American “The Office” are there?|201|episodes
How many episodes of “Seinfeld” are there?|180|episodes
How many episodes of “Gilligan’s Island” are there?|98|episodes
How many letters are in “supercalifragilisticexpialidocious”?|34|letters
How many countries are members of the United Nations?|193|countries
How many counties does Texas have?|254|counties
How many rooms does the White House have?|132|rooms
How many bathrooms does the White House have?|35|bathrooms
How many people signed the Declaration of Independence?|56|people
How many amendments does the U.S. Constitution have?|27|amendments
How many people walked on the Moon during the Apollo program?|12|people
How much does the Liberty Bell weigh, in pounds?|2080|pounds
How tall is an Oscar statuette, in inches?|13.5|inches
How many weeks did “Old Town Road” spend at No. 1 in 2019?|19|weeks
How many No. 1 hits did the Beatles have on the Billboard Hot 100?|20|hits
How old was Betty White when she died?|99|years old
For how many years was Elizabeth II queen?|70|years
How many months is an elephant pregnant?|22|months
How many days does Mercury take to go around the Sun?|88|days
How many elements are on the periodic table?|118|elements
How many feet are in a mile?|5280|feet
How many inches are in a mile?|63360|inches
How many teaspoons are in a cup?|48|teaspoons
How many fluid ounces are in a gallon?|128|fluid ounces
How many feet below sea level is the lowest point in Death Valley?|282|feet
How many cards are in an Uno deck? (The classic one.)|108|cards`, p);
