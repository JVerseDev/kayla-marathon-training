# GAME.md — where the pet game goes next

The game direction that goes with the **Pocket** design system (`src/design-system/pocket`, live guide at `/design/`). **Everything in it is built (plans 4 to 10).** Each numbered plan in "Build order" turns one part into rules, art and screens. `CLAUDE.md` describes the game as it is.

**See it instead of reading it:** the guide's **Game plan** tab (`/design/#g-loop`) draws this file, with a room to try out. Its words and numbers sit in `src/design-guide/game/`: change both together.

Numbers marked *start* are first guesses. They become real only after `scripts/test-pet-year.mjs` agrees.

## 1. What stays exactly as it is

- **One pet.** Kayla chooses the egg, it hatches once on each phone, she names it, and you both feed, cuddle and grow it. Everything below is added around it.
- **Worked out, never stored.** Growth, meters, coins, mood, and now visits and ribbons, come from events plus activity. New events only; old ones replay forever.
- **The promises:** rest counts like running, steps never lower anything, the two of you are never compared, quests never expire, and the partner sees `activity_days` only.

## 2. What was wrong when this was written

Plans 4 to 8 fixed all four rows. The table stays as the reason for the order.

| Finding | Where it shows |
|---|---|
| About half the game has rules and tests but no screen: 34 room pieces, 6 themes, 13 road stops, 10 friends, stickers, quests, relay, tricks, personality | `drawRoom` ignores the saved room; none of these has a view |
| The shop runs dry early | Only 18 of 45 outfits are drawn, so what can really be bought sells out around week 6 to 10; daily specials pick undrawn outfits |
| Coins pile up | The season test ends with 2,960 to 3,905 coins unclaimed in the basket and nothing recurring to spend on except food |
| Games stop being games | A practiced player averages 8.5 to 10 of 10 coins; difficulty rises inside a round but never from week to week; Fetch, Trail Map and Pancake Stack are over in under 25 seconds |

So the order is: **show what exists first**, then add visitors on top.

## 3. The loop

**Train → the pet grows and the road moves → new friends and goods unlock → put things out → come back later to see who came and what they left → save for the next thing.**

About a minute at a time, two or three times a day. Nothing happens to you for staying away except that nobody new drops by.

| You do | It powers | Why this one |
|---|---|---|
| **Plan workouts** | The pet's growth, miles on the road, and **ribbons** | The hard thing pays for the rare things |
| **Steps** | Play tickets (as today), road miles (as today), and small **finds** the pet brings home from its walk | Steps are daily and easy, so they pay in small daily surprises |
| **Rest days** | A quiet home: **shy friends** visit only on an honored rest day | Rest should feel like a reward, not a gap |
| **Care** (feed, cuddle, wash) | The pet's meters, as today. A happy pet makes friends stay longer | Keeps the main pet at the center |

**Finds** (built, `lib/finds.ts`): on a day when either of you reaches 5,000 steps the pet brings back one small thing the next morning (a pebble, a leaf, a bottle cap: shelf pieces that cost nothing). At 10,000, the find is from the region of the road you're in. One a day at most; worked out from the date and the steps. 12 everyday ones and one for each of the 13 stretches of road.

## 4. Home

The Pet tab is the room, full screen. Care buttons and meters sit on the shell, under it.

**Built (plan 4):** the room at any size with real weather and light through the day; two views (whole room by default, a close-up you can drag, remembered per phone); **Decorate**, where you buy a piece at the place it goes, try it first, and put on whole themes; drawings for all 77 room pieces that can be owned today; feeding at the bowl; the pet's page behind its name; and coming home after being away (section 6). The new places `wall2` and `big2` exist, and since plan 5 the three small floor spots (`toy1`–`toy3`) and the window sill (`sill`), with the toys that go on them. Plan 6 added the guest plate and the friends, plan 9 the yard.

### Spots

The saved room keeps its current places, so nothing already bought is lost. New places are added beside them.

| Place | Count | Today | Holds | Friends use it |
|---|---|---|---|---|
| Wallpaper, floor, rug, lights | 1 each | exists | Surfaces | no |
| Wall | 2 (`wall`, `wall2`) | exists | Posters, clock | no |
| Shelf | 3 | exists | Small pieces, finds, keepsakes, trophies, the vase | no |
| Large floor spot | 2 (`corner`, `big2`) | exists | Furniture: tent, ball pit, bookcase, kiddie pool | yes, 1 friend each |
| Small floor spot | 3 (`toy1`–`toy3`) | exists | Toys and cushions: ball, yarn, cardboard box | yes, 1 friend each |
| Window | 1 (`sill`) | exists | Feeder, wind chime, plant | yes, flying friends |
| Guest plate | 1 | exists | One food, until the next morning | decides who comes at all |
| The pet's bowl | 1 | exists | The pet's own food | no |

### The yard

**Built (plan 9).** A second screen beside the room, 2,400 coins: 2 large spots, 3 small, a tree, a pond and a flower bed. A swipe or the button on the edge goes there. Before it's yours you can walk up and look; a sign says what it costs. Weather is over everything out there, and Decorate works on whichever screen you're on.

- **The pet goes out by itself** (`lib/yard.ts`), between 8am and 8pm, more often when there's a toy or a friend outside. Never hungry, sad, weak, asleep or as an egg. The button shows its face when it's on the other side, and a cuddle, a bath or a trick calls it to you. Food is in the bowl, so feeding goes back to the room.
- **The flower bed** fills by itself: every week one of you finishes plants a flower, its kind taken from that week's biggest workout, golden when everything was done in full. It's the week that earns the ribbon, so the two always agree. It never says whose.
- **The vase** is free from the first finished week. It stands on the shelf with that week's flowers; Decorate lets you pick another week.
- **Six outdoor pieces:** hammock, sandbox, bird bath, pinwheel, watering can, garden gnome. Room furniture can go outside too.
- The Garden tab stays a notebook, inside a Pocket frame.

### How a visit is decided

**Built (plan 6)**, in `lib/visits.ts`; its numbers are at the top of that file.

- Three visiting times a day: morning (7–12), afternoon (12–5), evening (5–10), in the home's own time zone. Both phones see the same guests and nothing needs saving.
- **Its own food brings a friend, for certain** (plan 12): one food for each of the 18, never shared, 12 to 24 coins. It comes within a quarter of an hour, the very first one within a minute. Kibble and other food bring nobody, and the plate doesn't offer them.
- **One plate for each visiting time.** The food stays until that ends; in the last half hour it's for the next one. An empty plate costs nothing. The plate only takes food that brings somebody now, and says why for the rest.
- **Who it is, is a surprise** until that friend has visited once. After that the shop, the plate and the Guest Book say so.
- **Some come to play.** Each friend likes two or three things at home. One of them there gives it a chance to drop by, two a better one, with or without food. Who comes to play is settled when a visiting time begins, so moving a toy later changes nothing. At most two at a time, and one new one a day.
- At most three friends at once.
- They stay one to three hours. Then a pouch lies where they sat: 1–2 coins when it came to play, 3–4 when it came for its food. One tap takes them all. What's left there also waits in the wallet, and never expires. Visits never go to the activity feed.
- After five visits a friend leaves its **keepsake**: a signed photo for the wall (neighbors), or something of its own for the shelf (road friends).
- The pet greets friends it knows, watches a new one from a distance, and leaves a toy alone while a friend is on it.
- While the pet is away (see §6), nobody visits. Friends also visit the egg.

## 5. Friends

30, in three groups. All of them are built. Unmet friends are silhouettes in the Guest Book, with one hint.

### Neighbors (8): from day one

They use the eight animals' bodies, each always with its own hat, scarf or glasses, so nobody mistakes one for your pet. The one that shares your pet's species is its **cousin**, and visits a little more often.

| Friend | Animal | Likes | Its own food |
|---|---|---|---|
| Scout | Golden retriever | ball, kiddie pool | bone biscuit |
| Rosie | Pig | cardboard box, ball pit | sweet corn |
| Dumpling | Panda | cushion, tent | bamboo |
| Angus | Highland cow | lawn floor, bookcase | bowl of oats |
| Tubs | Capybara | kiddie pool, cushion | watermelon |
| Noodle | Alpaca | yarn, wind chime | hay bale |
| Chai | Red panda | bookcase, tent | berries |
| Juniper | Bunny | cardboard box, yarn | carrot |

### Road friends (10): met as your miles add up

Each has its own drawing (`pixel/friends.ts`), a small voice you hear when you tap it, and a food of its own from its region, sold in the pantry from its stop on. They all like something in the room, and some also the tree or the pond.

| Friend | Met at | Road miles | Likes | Its own food |
|---|---|---|---|---|
| Pico the parrot | Golden Gate Bridge | 12 | bunting, window feeder | sunflower seeds |
| Slowmo the banana slug | The redwoods | 35 | potted fern, redwood wallpaper | mushrooms |
| Fern the tule elk | Point Reyes | 70 | big leafy plant, lawn | clover salad |
| Dot the harbor seal | Mendocino | 120 | ball, kiddie pool | little fish |
| Bandit the raccoon | Mount Shasta | 200 | cardboard box, star lantern | trail mix |
| Maple the bear cub | Lake Tahoe | 310 | beanbag, tent, picnic set | honey cake |
| Zip the hummingbird | Napa Valley | 430 | flower pot, window feeder | grape juice |
| Pip the quail | Yosemite | 560 | potted fern, cushion | acorns |
| Captain the pelican | Big Sur | 680 | fishbowl, kiddie pool | sardines |
| Flutter the monarch | Monterey | 800 | flower pot, lawn | flower nectar |

### The road

**Built (plan 6).** The map button in the room opens a tall map of California that starts where the pet is. It walks the miles since this phone last looked, three seconds at most. A stop you've reached is a button: its postcard turns over to the pet's note, with the souvenir, the friend who lives there and the find from that stretch. One ahead shows its name and how far it is, nothing more. It says miles you ran together, never who ran more.

### Rare guests (12): need something special

**Built (plan 9)**, in `lib/rare.ts`. They come to the yard only and don't take a place from the other friends: three as always, and one rare guest at most. Most wait for a moment and need no food; three dishes call the others. When its moment is there a rare guest comes for certain, then not again for six days. Fog and rain are written down for the home by the first phone that sees them (only the word, never a place), so both phones agree. After three weeks without either, a gray sky will do.

| Friend | Comes when | Hint in the Guest Book |
|---|---|---|
| Karl the fog | A foggy morning | “Only when you can't see the bridge” |
| Puddles the duck | A rainy day, with the umbrella stand out | “Loves the weather you don't” |
| Luna the owl | After 8pm, with a lamp lit | “Up late, and likes a light left on” |
| Sage the tortoise | A rest day one of you checked off | “Comes only on rest days” |
| Otis the otter | A day you both met your goal, with something from the ribbon shelf out. If you finished late, the next morning | “Shows up when everyone does” |
| The Mayor (a sea lion) | Race week only: Napa's and San Francisco's | “Very busy. Makes time for big days” |
| Horang the tiger king and Kkachi the magpie chef | December 31 to January 7, with rice cake soup out | “Eats only the best, and only when the year is new” · “Follows the smell of a New Year's soup” |
| Hana the red fox and Baek the silver fox | An evening, with your pet in disguise (anything on its face) | “Trusts nobody who shows their whole face” · “Polite, punctual, and not who he says he is” |
| Nacho the wrestling guinea pig | Friday evening, with street corn out | “Fridays are for fighting. And for corn” |
| Pooh | A pot of wildflower honey on the plate | “Can hear a honey pot being opened” |

**The last six** (built, plan 11) nod to *Bon Appétit, Your Majesty*, *100 Days of Deception*, *Nacho Libre* and *Winnie-the-Pooh*. The drawings and every line are our own.

- **Couples** arrive, stand and leave together, and count as one rare guest. You meet both on one card. Tap one and the other answers.
- **Called by a dish** (soup, corn, honey): what you paid for works. They come before a rare guest who's there by chance, and never send away who's already there. The dish has to be out at the right time: corn on a Friday evening. Honey and corn are sold once the yard is yours. While Pooh is still resting, the shop says when he's back.
- **New Year** opens the gate for everyone, like race week, but only for the royal couple. The soup is sold on those eight days only. They may come every day, and leave their keepsakes after three visits instead of five.

**Race week** (built, plan 9). From six days before a race the gate is open for everyone, whether the yard is yours or not. The first time you step out, every friend you've met walks in, one after another, under pixel confetti: once on each phone, and a tap skips it. For the rest of the week a dozen stand around, and the Mayor comes every day. It's for show, with no gifts, so nobody who misses it loses anything.

## 6. If the pet is neglected

Before Home: empty tummy → weak at 24h → packed bag at 48h → **gone for good** at 72h.

**Built with Home:** at 72h it **goes to stay with a friend** and sends a postcard. Since plan 6 that's a friend you've met, by name, and two friends walk it to the door when it comes home. Nothing gets worse while it's away. Food and hugs bring it home once tummy and heart are both at 40 or more (`HOME_AT`): about a day of free care from the two of you, two days alone. It keeps its stage, outfits and room, and walks back in once on each phone. The feed says so in one line. Visitors stop while it's away. The pet sitter still pauses all of it. A pet that already left under the old rule stays gone: old events replay the same way.

## 7. Two currencies

| | Coins | Ribbons |
|---|---|---|
| Earned from | Everything, as today: care, games, gifts, quests, visitors | **Training only**: a finished week, a long run, a race. Never games, steps or care |
| Buys | Food, guest food, toys, furniture, outfits, surfaces, themes, the yard | The monthly ribbon shelf: things rare friends ask for, special outfits, earned shell colors |
| Feels | Pocket money | A medal you can spend |

**Ribbon budget** (built, `src/data/petRibbons.ts`):

| For | Ribbons | A full season gives |
|---|---|---|
| Every session of a week done (rest days count) | 1 each person | up to 33 (Kayla) + 14 (Jan) |
| A long run finished | 1 | about 33 + 14 |
| A week without a plan: three logged workouts | 1 | Jan, after March 7 |
| A race finished | 5 | 10 |
| | | **about 100** |

The ribbon shelf costs 3 to 12 each, 75 in total: four things at first, one more on the 1st of each month from January to June, and nothing ever leaves it. In the season test a typical pair gets eight of the ten, a patchy one six.

**Decided:** Jan's plan ends on March 7. After that, three logged workouts a week earn the weekly ribbon. Today shows a card to log them (`components/FreeWeek.tsx`), and a long run counts from the same distance for everyone.

### The Corner Shop

**Built (plan 5).** A place with a keeper, not a list: the alpaca in a straw hat. Tap **Shop** in the room to go in; your coins are on the same button. Shelves: Today, Pantry, Toys, Wardrobe, Home, Ribbons. The closet is a tray in the room (**Dress**), like Decorate, and the wallet collects every reward that waits. The pet uses its toys by itself. The pantry also feeds the friends' plate; a region's food is sold once its stop is reached.

| Shelf | Sells | Changes |
|---|---|---|
| Pantry | The pet's food and guest food | Regional foods arrive with road stops |
| Toys and furniture | What goes on floor spots and the window | With road stops |
| Wardrobe | Outfits | All 45, by kind or by set |
| Home | Wallpaper, floors, rugs, lights, themes, the yard | — |
| Today's specials | Three things at a discount | Daily, from drawn items only |
| Ribbon shelf | Rare things | One more each month |

**Sinks:** guest food is the recurring one (a few coins every day, which is what stops coins piling up). The yard and themes are the big goals.

**Pacing targets**, to be checked by the season test:

| Target | Today's test, for comparison |
|---|---|
| Something new within reach every 2 to 3 days | “always something within reach” passes |
| One big goal always 2 to 3 weeks away | not measured |
| A typical pair still has things to buy on race day | typical: 14 things left |
| A patchy pair owns at least 60% of everything | passes since friends bring coins |
| With food out and a few toys: two to five visits a day | passes: 3.4, 3.3 and 2.4 |
| All neighbors met in the first month, all 18 by race day (a patchy pair: at least 14) | passes: 18, 18 and 17 |
| Fewer than 500 coins sitting unclaimed at the end | passes: the wallet collects them |

Toy prices:

| Goes on | Things |
|---|---|
| Small spots | cardboard box 20, ball 40, potted fern 45, yarn 50, flower pot 55, cushion 60 |
| Large spots | kiddie pool 260, bookcase 300, play tent 320, ball pit 400 |
| The window | wind chime 90, window feeder 120 |
| Ribbon shelf | umbrella stand 4 ribbons, star lantern 6, picnic set 8, gold shell color 12 |

## 8. The Arcade

Built (plan 7). Seven games, one per weekday, the same layout for both of you. It opens from Play on the Pet tab.

| Part | How it works | What it never does |
|---|---|---|
| **Seven machines** | Any of them can be played for a ticket. Today's pays coins (first two rounds, ten at most), stars and lights; the others are just for fun, and say so first | Pay twice |
| **Five lights** (per game, per person) | How hard a machine is for you. Three strong rounds (8 coins or more) on at least two days turn on the next one. Each light is a faster ramp; from the third there's one new thing | Go out, or show the other person's |
| **The coin curve** | The first 5 coins stay easy at every light. The last 5 ask for more treats | More than 10 coins, or more than two paid rounds a day |
| **Three stars a day** | 25 treats, the game's own feat, a strong round. Said before you play | Pay coins |
| **Trophies** | Both people's stars fill one trophy per game: bronze at 5, silver at 30, gold at 90. They stand on the shelf and turn to the next metal by themselves | Say whose stars they were |
| **A weekly twist** | The first week of a month is plain, then wind, golden snacks and night take turns. It comes from the date | Depend on sound |
| **Longer rounds** | Pancake Stack, Fetch and Trail Map got a second part | Put a clock on Trail Map |
| **Sunday duet** | Every treat either of you wins on Sunday's machine fills one bar: 80 for two, 45 for one. With two it needs at least one round from each, and shows who has played. Full means 20 coins, once. It replaces the relay: same claim, same sticker and quest | Show who added more |

`npm test` has computer players for every game at every light and twist: a beginner earns 3 to 6 coins at one light, a practiced player 8 to 10 there and about 7 to 8 at five.

| Game | From the third light | A longer round | Wind | Golden snacks | Night |
|---|---|---|---|---|---|
| Treat Dash | A stream with a stone in it: two hops | | Hops are shorter | Gold between the hurdles | You see one hurdle ahead |
| Pancake Stack | Small pancakes that keep the width | After the 12th, the plate starts to move | The stack sways | A golden pancake to land dead center | A lamp around the plate |
| Balloon Ride | Gaps that slide up and down | | More gusts | Gold near the edges | Stars mark the way |
| Copycat | A friend jumps in: copy only your pet | | A faster dance | A golden move counts twice | A spotlight on a dark stage |
| Fetch! | A tree in the way: throw over it | Four more throws, from where the pet stopped | The wind turns while you aim | A golden ball near the end | Only the target glows |
| Snack Drop | Paper bags: a snack or soap | | Snacks drift | A golden rain at the end | Snacks light up near the ground |
| Trail Map | One-way paw prints | A fourth map with two paths | Faint prints you may skip | A golden print to finish on | Lift your finger to see the whole map |

## 9. The Sticker Book and tricks

Built (plan 8). The third button in the room opens the book. It holds two things: what to do together this week, and an album of your pet growing up.

| Part | How it works | What it never does |
|---|---|---|
| **Three team quests** | New every Monday: one about training (a bit less than planned), one about rest or steps, one just for fun. 15 coins each, 30 more for all three. A tap takes you to where it's done | Ask for more than the plan, say who did how much, or expire |
| **41 stickers, eight pages** | Each shows your own pet as it was that day, one small thing, and a rim: bronze, silver, gold. The last step is always gold | Change once it's stuck on, or say who earned it |
| **Sticking on** | An earned one lies loose on its page. One tap presses it on, a little crooked, and its coins fly. If the other person was first, it's there with a NEW tag | Wait in two places: the wallet has a dot for the rest only |
| **Six secret ones** | “???” until it happens | Give a hint |
| **Six tricks** | Wave (level 3), Spin (7), Take a bow (12), Dance (17), Play dead (22), Moonwalk (28). On the pet's page, now and then by itself, and in place of a cuddle once today's are used up | Happen while it's hungry, sad, weak or asleep by itself |
| **Personality** | Set the day it grows up, from how it was raised. It has a few lines of its own | Get better or worse |

While it's an egg the book shows progress, and stickers wait: nothing gives away what's inside.

**The rule for stickers**, checked by `npm test`: a typical pair can finish every one about training, steps, friends and games by the SF race, and a patchy pair gets at least the first step of each.

## 10. How it moves

The full animation direction (four kinds of movement, six rules, how much calm and loud screens may move, and a map of every page) is in the guide at `/design/#moments`. This is the game's part of it. Nothing below is built unless it says so.

**The idea:** the room is a small stage. The pet and its friends are always doing something, in whole frames like the pet today. The interface around them holds still until you touch it. What you earn travels to where it's kept, so the wallet, the shelf and the Guest Book explain themselves.

| Where | What moves | Built in |
|---|---|---|
| The pet | Over thirty movements of its own, by mood, time and weather. Eating, cuddles, baths | Exists today |
| Tricks | Six of them, learned at levels 3 to 28. When you ask, now and then by itself, and in place of a cuddle once today's are used up. A new one is shown off once on each phone | In the app |
| The room | Light through the day, weather in the window, twinkling lights | In the app |
| The room | Placing a piece: free spots blink, the piece drops with a squash and a puff of dust | In the app |
| The room | Feeding: food lands in the bowl, the pet walks over, the meter fills a segment at a time | In the app |
| A friend arrives | Walks in from the side in whole steps and settles at the thing it likes | In the app |
| A friend stays | It stands, plays, rests, and waves when you tap it. In a box or a pool it sits behind the front edge | In the app |
| A friend leaves | It walks out, and a pouch lies where it sat | In the app |
| A new friend | The silhouette fills with color and the name is typed out, once on each phone | In the app |
| Guest Book | Pages slide sideways under your thumb | In the app |
| Corner Shop | The keeper greets you once. A bought thing hops off the shelf, the wallet counts down, a “Yours” tag stamps on | In the app |
| Corner Shop | Can't afford it yet: the price tag shakes its head, twice, small. Never red | In the app |
| Coins and ribbons | Coins fly to the wallet and the number hops. A ribbon drops in and lands with a squash | In the app |
| Toys | The pet bats the ball, sits in the box, splashes in the pool, naps on the cushion | In the app |
| Chests, stickers | A chest opens and coins fly out. A sticker lies loose on its page until a tap presses it on, a little crooked | In the app |
| Road | The pet walks the map to where it is now; a postcard turns over to its note | In the app |
| Arcade | Ready, set, go. Treats pop as caught. Stars land one by one at the end, and a new light comes on. The machine plays itself while nobody does | In the app |
| Hatching | Kayla and Jan stand behind the egg and welcome the little one | Built |
| New Year | Fireworks write the year over the yard, once on each phone | Built |
| Finish line | Through the ribbon, a medal and a hug, once on each phone after the race is logged | Built |
| Home from a friend's | Kayla and Jan wait in the room, the pet runs to them | Built |
| Growing up, farewell | Unchanged | Exists today |
| Coming home | The pet walks back in with its bag, and two friends come along | In the app |
| The yard | The picture wipes in from the side you're going to; clouds drift, rain and fog pass over everything; the pet walks out and in | In the app |
| The flower bed | New flowers grow in, one after another, once on each phone | In the app |
| Race week | Every friend you've met walks in, one after another, under pixel confetti | In the app |

**What this costs in art.** Neighbors share the eight pet bodies, so they get every existing movement for free. Each road friend has five loops of its own: standing, walking, playing, resting and waving. So does each of the twelve rare guests.

**Limits that keep it gentle:** one thing to look at at a time; anything over half a second skips with a tap; no shaking screens or flashing; one soft sound per moment, started by a tap; with “reduce motion” on, sprites show their first frame and scenes jump to their last step.

## 11. The season

| Weeks | Dates | What opens |
|---|---|---|
| 1–3 | Dec 7 – Dec 27 | Egg, hatching, the room, neighbors, the first spots |
| 4–10 | Dec 28 – Feb 14 | The road and its first friends, ribbons, saving for the yard |
| 11–13 | Feb 15 – Mar 7 | **Napa race week**: the mid-season festival, the first gathering, the Mayor |
| 14–22 | Mar 8 – May 9 | The yard, themes, rare guests |
| 23–33 | May 10 – Jul 25 | Champion, the last stops, and San Francisco: every friend at the start line, and the pet comes home |

### Birthdays

Two days a year belong to one of you. The dates are kept with your home in Supabase, typed in on the athlete tab, never in this repo; no year, so no age.

- **The party** plays once on each phone, up to three days late: the pet brings a cake, the candles go out, eight friends or more come in (neighbors you haven't met fill up the room and don't count as met), the other one's card opens.
- **The card** is written from three days before, 120 characters, sealed. The birthday phone gets no hint of it.
- **The gift** is for both of you: a framed photo of your pet as it was that day, and 100 coins. It waits in the wallet for as long as it takes.
- **All day:** balloons, bunting, hats, the yard's gate open. Missing it costs nothing.

### Kayla and Jan

You two are in the game as pixel people, at special moments only, so it stays special.

- **The hatching:** both of you stand behind the egg, jump at every knock and go down to the little one with open arms.
- **New Year's Eve and Day:** you're in the yard in winter coats, with sparklers after dark. A tap gets a wave and a line.
- **The new year:** from midnight at home, the first visit to the Pet tab counts down and fireworks write the year. The pet (or its egg) and friends you've met watch. Once on each phone, until January 3, every year. It gives nothing.
- **Birthdays:** you're both at the party, in party hats. Whose day it is blows out the candles, the other one claps, then a hug. You stay in the room for the rest of the day.
- **Race week:** you're in the yard in race kit, stretching and jogging among the friends who came.
- **Race day:** the runner wears the bib and runs, the other one holds up a sign. Jan runs Napa, Kayla runs San Francisco. On Today the runner stands beside the pet.
- **The finish line:** once the race is logged, through the ribbon, a medal and a hug, once on each phone and for three days. A race that isn't logged isn't mentioned. It gives nothing.
- **The pet comes home:** you're waiting in the room, it runs to you, and you stay for the rest of the day.
- **One place at a time:** race day, then a birthday, then the pet coming home, then New Year, then race week.

## 12. Build order

One plan each, in this order. Each one moves its screens to Pocket and removes the old styles it replaces.

1. App shell: header, tab bar, sheets, shell color setting (built)
2. Today (built)
3. Week, Calendar, Plan (built)
4. Home: the full-screen room, spots, the room pieces and themes that already exist (built)
5. Corner Shop, Dress, wallet, ribbons, toys, all outfits (built)
6. Road, friends, Guest Book, guest food and finds (built)
7. Arcade: any machine, lights, stars and trophies, twists, the Sunday duet (built)
8. Sticker Book, team quests, tricks, personality (built)
9. Yard and Garden: the second screen, rare guests, race week, the flower bed and the vase, the Garden's frame (built)
10. Birthdays, the Feed, the athlete tabs, the first open; the old design system is gone (built)
11. Six more rare guests, New Year, and a bigger window in the room (built)
12. A food of its own for every friend (built)
13. Kayla and Jan as pixel people: the hatching, New Year, birthdays, races, the finish line and coming home (built)

## 13. Rules for every one of those plans

- **Phone first:** design at 375px wide first and make it good there; a wider screen is the same design with more room. Main actions sit in the lower half, within thumb reach. Touch targets are 44px or more. Nothing depends on hover. Leave room for the notch and the home bar (`env(safe-area-inset-*)`), and check it as an iPhone Home Screen app, with the keyboard open where there's a field.
- New event kinds only; never change what an old event means.
- Every number goes at the top of a rules file and into the season test before it goes on a screen.
- Anything a friend, a find or a ribbon gives must be reachable by a patchy pair. Rare means "later", never "never".
- A new friend needs: a sprite with its five loops (standing, walking, playing, resting, waving), a voice, a hello, likes, a food of its own (sold and drawn, nobody else's), a keepsake, a hint, and a control in the Playground.
- Each plan builds the movement listed for it in §10 and in the guide, and adds its timings to the Pocket tokens, never as numbers in a view.
- Keep Jan's body stats out, as always, and never show one person's numbers beside the other's.
