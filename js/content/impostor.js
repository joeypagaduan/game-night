// The Impostor. topic|word|word|…
import { lines } from './lines.js';
export const TOPICS = lines(`
Food|Pizza|Tacos|Sushi|Spaghetti|Hamburger|Pancakes|Popcorn|Omelet|Lasagna|Hot dog|Salad|Soup|Nachos|Meatloaf|Burrito|Grilled cheese
Animals|Elephant|Penguin|Giraffe|Shark|Kangaroo|Owl|Octopus|Squirrel|Crocodile|Dolphin|Horse|Bat|Flamingo|Hedgehog|Gorilla|Camel
Places in a town|Library|Airport|Hospital|Gym|Movie theater|Bank|Post office|School|Zoo|Restaurant|Gas station|Museum|Laundromat|Bowling alley|Church|Car wash
Jobs|Firefighter|Dentist|Chef|Pilot|Teacher|Plumber|Lifeguard|Judge|Magician|Farmer|Hairdresser|Mail carrier|Astronaut|Babysitter|Taxi driver|Librarian
Around the house|Toaster|Couch|Shower|Vacuum cleaner|Mirror|Pillow|Refrigerator|Doorbell|Ceiling fan|Bathtub|Staircase|Garage|Closet|Washing machine|Lamp|Trash can
New Year’s Eve|Fireworks|Champagne|Confetti|Countdown|Resolution|Midnight kiss|Party hat|Ball drop|Toast|Calendar|Hangover|Noisemaker|Sequins|Babysitter|Taxi|Leftovers
Holidays|Halloween|Thanksgiving|Valentine’s Day|Easter|Fourth of July|Christmas|Mother’s Day|St. Patrick’s Day|New Year’s Day|Birthday|Hanukkah|Labor Day
Sports|Baseball|Tennis|Golf|Swimming|Boxing|Bowling|Skiing|Volleyball|Gymnastics|Surfing|Wrestling|Hockey|Soccer|Figure skating|Archery|Basketball
Things you wear|Sunglasses|Socks|Bikini|Necktie|Scarf|Wedding dress|Boots|Pajamas|Belt|Backpack|Wig|Gloves|Raincoat|Crown|Apron|Flip-flops
Getting around|Bicycle|Helicopter|Submarine|School bus|Motorcycle|Cruise ship|Skateboard|Ambulance|Train|Hot air balloon|Tractor|Canoe|Limousine|Elevator|Scooter|Horse
Weather and nature|Tornado|Rainbow|Volcano|Snowstorm|Desert|Waterfall|Beach|Lightning|Earthquake|Cave|Fog|Jungle|Island|Sunset|Mud|Iceberg
Music|Guitar|Karaoke|Drums|Opera|Violin|Headphones|Concert|Microphone|Piano|Marching band|DJ|Lullaby|Harmonica|Jukebox|Rap|Ukulele
Movies and make-believe|Zombie|Mermaid|Vampire|Superhero|Dragon|Ghost|Robot|Pirate|Witch|Alien|Unicorn|Werewolf|Genie|Dinosaur|Time machine|Spy
Vacations|Camping|Suitcase|Hotel|Souvenir|Passport|Roller coaster|Sunburn|Road trip|Cruise|Postcard|Tour guide|Sandcastle|Hammock|Snorkel|Map|Room service
At a party|Balloon|Piñata|Birthday cake|Dance floor|Punch bowl|Karaoke|Photo booth|Present|Charades|Clown|Playlist|Paper plate|Doorbell|Candles|Small talk|Goody bag
Desserts and treats|Ice cream|Doughnut|Cupcake|Chocolate chip cookie|Cheesecake|Cotton candy|Apple pie|Brownie|Lollipop|Milkshake|Marshmallow|Gummy bears|Fudge|Pudding|Cinnamon roll|Popsicle
Technology|Laptop|Television|Alarm clock|Printer|Camera|Video game|Drone|Email|Calculator|Password|Selfie|Remote control|Flashlight|Wi-Fi|Smartwatch|Microwave
Body and health|Sneeze|Haircut|Toothbrush|Tattoo|Hiccups|Nap|Stretching|Bandage|Vitamins|Mustache|Yawn|Glasses|Elbow|Snoring|Massage|Freckles`, ([q, ...w]) => ({ q, w }));
