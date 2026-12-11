# Island Rush

## Local development quick start

Now developed locally from the command line (not the Claude web session). To build and test after making changes:

```bash
bash build.sh                 # rebuild dist/island-rush.html from js/ sources (needs node)
open dist/island-rush.html    # launch the game in your default browser (macOS)
```

The build inlines three.js from `vendor/`, so the game needs no internet connection. You can also serve it (useful if your browser restricts `file://` pages):

```bash
python3 -m http.server 8000   # then visit http://localhost:8000/dist/island-rush.html
```

Quick checks before committing:

```bash
node tests/vac1.js && node tests/sys4.js              # fast physics unit tests (no browser)
bash tests/regression.sh && bash tests/flight.sh      # full headless-browser suites (needs: npm install && npx playwright install chromium)
```

Always edit the files in `js/` (never `dist/`, which is generated) and re-run `bash build.sh`. See [CONTEXT.md](CONTEXT.md) for a full summary of the project architecture and state.

An open-world racing, flying and boating game that runs in a single HTML file, plus a **Workshop** where you build rockets and planes with a real 6-degree-of-freedom physics engine and fly them around a small solar system. Everything is plain JavaScript on [three.js](https://threejs.org) r128; there are no other runtime dependencies and no assets, because all geometry, textures and sound are generated in code.

## Play it

Run `bash build.sh`, then open `dist/island-rush.html` in a desktop browser. three.js is inlined into the file, so it plays offline from `file://`. The in-game **Controls** tab lists every key; turn on **Settings → Developer mode** for cheats, a free camera and teleports. The Dev tab teleports you to every town, place (garage, raceway, workshop, airport, marina, each train-heist ramp, Dune Dash, Surf Club), named beach and onto the viaduct behind each train, and has controls for each train heist (Gold, Silver and Ruby Rush): start at the ramp, bring the open wagon round, skip the jump, take the prize, skip to the garage, reset, give the car, and set the trains' speed.

## What's in it

- **The island:** a procedurally generated island about 9.5 km across, with fourteen towns, highways, biomes, day/night and weather, traffic, pedestrians and a coastal marina.
  - **The middle:** the seven original towns.
  - **The outer ring:** seven newer towns, each in its own region with its own ground, plants, buildings, sky, weather, traffic colours and driving grip:
    - **Bayou Hollow:** a cypress swamp cut by bayous, with fog and mud.
    - **Ashfall:** a volcanic coast with a 260 m volcano, a crater and black lava fields.
    - **Sundown Plains:** a golden savanna.
    - **Vellano:** hillside vineyards in rows, with cypress lanes.
    - **Frostholm:** tundra and taiga with icy roads.
    - **Verdance:** a rainforest river town with downpours.
    - **Neo Haven:** a neon megacity bigger than Fairhaven, with towers up to 240 m, gridlock and the biggest fines.
  - **What every new town has:** a Customs shop, its own special buildings (banks, flats, gyms, pools, restaurants, clothing, a dealership or workshop) and the highway links.
- **Driving:** a roster of cars with a garage, upgrades and cosmetics, damage and explosions, a race track with bot drivers that get faster than you.
- **Basilisk DR:** an original drag-built twin-turbo all-wheel-drive coupe ($32,000) on tall rally tyres with wheelie bars and a parachute pack. 8.3 s quarter mile and about 445 km/h flat out, against 9.6 s and 325 km/h for the Phantom R; it holds about half the Rook GT's cornering grip. `node tests/car_basilisk.js` measures all three.
- **Sandviper:** an original lifted dune buggy ($9,500): an open painted tube frame with a roll cage, bucket seats, a flat-four out back with upswept pipes, long-travel coilovers, a roof light bar and a spare tyre, on knobby tyres and beadlock wheels. 0-100 km/h in about 6 s. Pick it as your car in the rally lobby (**Car** row) to drive any stage in it.
- **Hand-built cars:** three more original designs, each built from its own parts rather than a body shell. **Goliath** ($24,000), a monster truck: a pickup shell two metres up on a tube chassis, four-link solid axles with two shocks a corner, exhaust stacks and 1.7 m knobby tyres. **Ironside** ($18,000), a hot rod: a chopped coupe on exposed rails with a supercharged V8 standing out of the bonnet, zoomie headers, a dropped I-beam front axle, cycle fenders over skinny fronts and fat rears. **Vortex FR** ($48,000), an open-wheel single seater: carbon tub and needle nose, sidepods, airbox, halo, front and rear wings with real downforce, pushrod wishbones; 0-100 km/h in 2.6 s and about 340 km/h, and useless off the tarmac.
- **Ripper and Pebble:** two more hand-built cars. **Ripper** ($1,500) is a racing go-kart: a tube chassis a hand's width off the ground, nose cone and side pods, a single-cylinder engine beside the seat driving the axle by chain, no suspension; about 110 km/h and it turns on a coin. **Pebble** ($2,800) is an original round little rear-engined compact in the fifties style: one domed body from nose to tail with curved glass, bulbous fenders with the lamps set in them, running boards, chrome blade bumpers, skinny tyres on dished steel wheels. Slow and cheerful.
- **Four more hand-built originals:** **Hammerhead 440** ($16,000), a long-bonnet muscle fastback with a shaker scoop through the power bulge, four round lamps in a deep grille, twin stripes, a ducktail and quad pipes (0–100 in 4.7 s, all torque and wheelspin). **Aether X** ($65,000), a mid-engined all-wheel-drive hypercar barely a metre tall: teardrop canopy, side intakes cut into the waist, engine under glass, a wing on swan necks with real downforce (0–100 in 2.5 s, 340+ km/h). **Swallow** ($7,500), a classic open roadster with raised wings, lamps under glass, a chrome-framed screen, tan leather and wire wheels. **Nomad** ($11,000), an expedition 4x4 with a winch bumper and bull bar, snorkel, roof rack with tent, jerry cans and light bar, rock sliders and a spare on the back.
- **Badger TR** ($7,000): an original open-top trail 4x4 in the classic style. A short boxy tub, flat wings over chunky tyres, round lamps either side of a horizontal-bar grille, an upright framed windscreen, a roll cage, steel bumpers with red tow hooks, rock sliders and the spare on the tailgate. All-wheel drive, 20 cm of suspension travel, and it crawls over rocks up to 0.8 m.
- **Atlas RX** ($38,000): a desert rally-raid truck, and the first car whose running gear moves. Two solid axles tilt with the ground, two long-travel dampers a corner telescope (a gold coilover whose spring compresses, and a bypass damper), four trailing links an axle pivot, and the cab rocks on its own mounts and bounces off its bump stops. The whip antenna and mud flaps swing, and the whole truck sways slowly on soft springs. It has 42 cm of travel, crawls over rocks up to 1.1 m, and can be entered on any rally stage.
- **Four more hand-built originals:** **Stinger** ($8,000), a low sand rail of painted pipe with skinny fronts, paddle-wide rears and an air-cooled flat-four out the back; its trailing arms, coilovers, knuckles, drive shafts and whip all move. **Typhoon S4** ($22,000), a turbo four-wheel-drive rally hatch with box flares, a four-lamp pod, a hatch wing and swinging mud flaps. **Surfside** ($6,500), a woodie surf wagon with timber sides, a cream roof and two boards on the rack. **Velvet** ($12,000), a lowrider on air bags and gold wire wheels: it lays down when parked, pumps up to drive and hops its nose when left standing. The Stinger and Typhoon can be entered on rally stages.
- **Working suspension:** every wheel reaches for the ground under it. Over rough ground the wheels move up and down on their own (one side compresses while the other droops), the body rolls, dives and heaves on its springs with the wheels staying planted, and in the air the wheels hang at full droop. Travel depends on the car: a few centimetres on the open-wheeler, about 10 cm on a road car, 30 cm on the buggy and half a metre on the monster truck. Rivals' cars do it too.
- **Rock crawling:** the big off-roaders drive up and over rocks lower than their climb height instead of crashing into them: the Goliath monster truck takes rocks up to 1.5 m, the Nomad 4x4 and Sandviper buggy 0.85 m, the Dune Runner 0.55 m and the Hauler 0.45 m. The wheels ride up the rock, the suspension soaks it up and the body tilts over the top; hit one fast and you get air. Taller rocks are still walls, and ordinary cars still crash into all of them.
- **Tuning:** the pause menu's **Tuning** tab is a setup sheet for the car you are driving, kept per car: gearing (final drive, ratio spread), engine (power band, traction control, nitro jet), aero (splitter, wing), suspension (ride height, front and rear anti-roll bars), alignment (camber and toe, front and rear), tyre pressures, brakes (bias, pressure) and chassis (ballast, steering lock, centre diff on all-wheel-drive cars). Every slider changes numbers the physics really uses, a stock setup is exactly the stock car, and the panel at the top predicts top speed, 0-100, 0-200, quarter mile, cornering grip, braking distance and balance from the same sums the physics runs (within 0.1 s and 1 km/h of real runs in `tests/tuning1.js`). Six presets: Stock, Drag, Grip, Top speed, Drift, Rally. Code: `js/06_tuning.js`.
- **Drag strip:** *Saltmarsh Dragway*, a quarter mile you reach from the race office (**Drag strip**). You bring your own car. Both cars stage, the tree drops three ambers and a green, and leaving early is a red light. The slip shows reaction time, 60 ft, 1/8 and 1/4 mile times and trap speed; the first car across the line wins. The rival runs a copy of your car in one of four brackets (Street, Pro, Outlaw, Legend) with more power, quicker lights and nitro as you go up. Code: `js/14_drag.js`.
- **Gorge Trail** (Isla Solana): an 11 km dirt race track that loops right round the island's uplands, part of the open world (drive it any time; the Gorge Trail Road leads to its start). It runs THROUGH three gorges, cuts with 13-17 m rock walls, and ACROSS five ravines, 10-15 m wide and 14-17 m deep, each with a kicker: carry speed and you jump it, go in slow and you're stuck at the bottom (in a race you're lifted back to the run-up). At the start, the orange beam races five rival drivers over the whole loop and the blue beam is a solo time trial for bronze, silver and gold; both lend you a Ridgeback RS rally car. It is separate from the Cape Harlow Raceway. Code: `js/08_gorge.js`.
- **Rumble Rock** (the off-road island off the east coast, between the main island and Isla Solana): rugged dirt hills, ridges and slippery mud flats, about 50 ramps (kickers, tabletops, whoops) and over a thousand things to smash (crate pyramids, barrel piles, hay-bale walls, cone slaloms, tyre stacks, fences). Trees shatter if you hit them fast enough, here and only here. Getting there: the **Mega Ramp Road** leads to a huge kicker on the coast; hit it at any speed and the mega jump flies you over the sea onto the island's landing ramp, every time, with no damage. A second mega ramp on the island jumps you back. Code: `js/08_rumble.js`, `js/07_timber.js` (tree and prop debris).
- **Fort Bastion** (a military base island out to sea, south-east of the main island): you can't land there. Its air defences shoot down anything flying low over it, so fly over high and bail out (F) under a parachute. The base has a fence with eight watchtowers and searchlights, a gate, the HQ with its flags, barracks, a mess hall, a parade ground, the motor pool and tank yard, a hangar, two helipads, a control tower, a fuel farm, ammunition bunkers, AA guns, tents, containers and army trucks; a radar dome, a turning radar dish and a comms mast stand on the ridge. The harbour has a pier, a crane, patrol boats and the landing barge, and coastal guns sit on the cliffs. **28 armed guards** patrol or stand post. They see in a cone, buildings block their view, and they hear you run. **Sneak** (N toggles, or hold Ctrl) to crouch-walk: quiet and much harder to see. An eye on the HUD fills as you're noticed. Spotted, the alarm sounds and they shoot; there's no blood, you're **knocked out** and wake in hospital. E from behind takes a guard down. **Helicopters:** the Warden UH-9 (utility transport) and the Hornet AH-4 (attack gunship) are locked down on the pads. Hold E to break a lock (it's noisy), fly it to the airport, and it's registered as yours. **The tank:** F at the yard climbs into the Bulwark MBT. Drag the view or use J/L to turn the turret (I/O raise and lower the gun), and B or a click fires the gun anywhere you drive it (it lays itself on a target near your aim). Drive it onto the barge and it runs for the main island while patrol boats and the coastal guns attack; fight them off from the deck, drive off on the beach, then drive it home into your garage to register it (it then stays in your garage). The tracks really run round as it moves. Code: `js/08_bastion.js` (island and base), `08_basguard.js` (guards), `08_basheli.js` (helicopters), `08_bastank.js` (tank and barge).
- **The TEMPEST power suit** (hidden deep in Fort Bastion): in the east of the base a ramp drops into a walled pit with a blast door, guarded at the top. Hold E at the keypad to crack it (noisy), walk into the lit vault and press F at the plinth. Wearing it you sprint at over 120 km/h and falls don't hurt. **Space** lights the hand and foot thrusters and you fly, with momentum: **W** is thrust and **S** brakes, **A/D** bank and turn you (the camera swings round behind), **Space** pulls up and **X** dives while you're moving (or rises and sinks while you hover), the mouse aims you too, and **Shift** boosts (about 350 km/h). Let go and you slow to a hover; come down gently and you land. The guards' fire does a quarter of the damage. Once taken it's yours: **I** puts it on or takes it off anywhere you're on foot. Dev mode: Garage → Power suit. Code: `js/08_suit.js`.
- **The Anomaly** (secret car): a floating pearl-white craft inside a spinning violet halo ring, with a glass bubble cockpit and two long mandibles; no wheels to be seen. Every number is double the best of any other car in the game (power for its weight, grip, braking, off-road, downforce, gearing; a quarter of the least drag); its stat bars run off the end. To unlock it, open the menu → **Settings** → **Enter code** (at the bottom) and enter **1865** (or type 1 8 6 5 in your garage). A full-screen reveal with confetti follows; DRIVE IT puts you straight in. **It flies:** X turns it into a jet (the wings slide out of the hull, the halo ring lies flat and it lifts off): W thrust (about 450 km/h, Shift boosts to about 770), S slows, A/D bank and turn, Space climbs and Z dives (hovering, they take it straight up and down); X again sets it down on land and it folds back into a car. **Force field:** a bubble of translucent blue hexagons takes every hit for you (crashes, landings, gunfire): while it's up nothing can wreck the car. The FF bar above the health bar shows it. Each hit cracks the hexagons where it struck, harder hits make bigger cracks, and the worst hit pop out and leave holes; take enough and the whole bubble shatters into glass hexagons, then rebuilds after 30 s (or at once in your garage); until then the car takes every hit, and 1.6x the damage. **Hypercar:** H shapeshifts it, a 2.4-second transformation: it powers up, the turret sinks in, the mandibles fold and retract, the spine fin lies flat; the halo ring breaks into four arcs that fly down, tumbling, and curl into the four wheels; the shell sinks into the body as it forms around it (the tub spreads out, the nose slides forward, the intakes push out, the fenders clamp down over the wheels one by one, the canopy rises, the engine deck slides back, the wing swings up), each piece locking in with a clank and sparks, and last the wheels flip flat. H again plays it in reverse. The result is a long, low hypercar (a pointed nose and splitter, a glass canopy, four wheel-arch fenders, side intakes, a big rear wing, a diffuser, light strips), on four anti-gravity wheels that drop out upright and flip flat, glowing blue underneath. It's faster than The Anomaly's own car form (1.7x the power, half the drag, longer gearing, more grip), its force field pulls in tight round the car body, and **Space jumps** (about 4 m; no handbrake in this form). The turret folds away with the shell; H changes it back. a twin-barrelled turret follows your aim (drag the view) and locks on to a target near it; hold B or the mouse button to fire plasma bolts. They knock people off their feet (no blood: they fall and get up again, like being hit by a car), blow up cars after three hits (wrecked, burning, charred) and sink Fort Bastion's patrol boats; the police come for you, of course. **Boat:** drive into the sea and it turns into a hydrofoil speedboat by itself (or N on the water): the halo glides down into a roll hoop behind the glass cockpit, the hull assembles round it (the middle spreads, the bow slides forward, the stern back), the stripes and canopy come up, and three foils telescope down and fold their glowing blades out. W throttle (about 215 km/h, Shift to about 300), S slows and reverses, A/D steer. Over 45 km/h it climbs up onto its foils and skims a metre clear of the water, throwing a rooster tail; let go and it settles back in. Drive into the shallows and it comes ashore as a car. **Super suit:** J. The Anomaly stands up on end into a white, human-shaped suit: the shell becomes the chest, the halo splits into five floating rings that take the place of legs (each bigger than the one above, spinning, spreading further apart the faster it flies), the armour unfolds and the cyan visor lights. It flies like the jet but slower (about 300 km/h, Shift for more) and hovers when you let go; Space up, Z down, A/D bank. B raises the arm blaster and fires; C to first person puts you inside the helmet with a sleek HUD (speed and height arcs, a compass tape, a lock-on bracket, the force field as a row of hexagons). J again sets it down (on the water it becomes the boat). The force field wraps tight round the boat and the suit too. **Forms on the number keys:** 1 car, 2 hypercar, 3 jet, 4 boat, 5 submarine, 6 super suit, 7 mech walker, 8 hover-bike (the letter keys still work; in The Anomaly the number keys replace the camera views, and C still changes the camera). **Submarine:** 5 on deep water (or from the boat): the halo glides back into a glowing propeller shroud, the hull grows out into a pearl teardrop, the glass bow dome slides forward, the dive planes and tail fins fold out. W thrust (about 70 km/h, Shift about 110), A/D turn, Space up, Z dive (the nose follows). Under water the light turns blue-green and thickens with depth, the searchlights come on, bubbles stream off the propeller; the sea floor stops it. The dive's six wrecks are down there: nose into a chest or a pearl to take it. 4 (or 5) surfaces it back into the boat; at the surface it can drive ashore as a car. **Mech walker:** 7 on land. The shell rises to become the cockpit, the halo drops and lies flat as the hip ring, an armoured chest assembles under the cockpit, two backward-bending legs swing down out of the hips and the shoulder cannons pop out: about 5 m tall. W/S walk (Shift strides out), A/D turn; every step thumps, shakes the camera and puffs dust. It doesn't stop for traffic (cars it walks into are shoved aside, people knocked down, no blood) and walks straight through Rumble Rock's trees. Space stomps: a shockwave that knocks down everyone within 9 m and flings the cars round it. B fires the shoulder cannons. 7 or 1 turns it back. **Its tow:** wreck it and no tow truck comes: a hovering alien ship swoops down out of the sky, rim lights chasing round it, opens the hatch in its belly and lowers a green tractor beam; the car rises, slowly turning, up into the ship; the hatch closes and the ship streaks off into the sky, and the car turns up at the garage for the usual repair (R skips it). Every other car still gets the tow truck (`js/07_towufo.js`). **Hover-bike:** 8 on land. The shell narrows into a slim one-seater body, the halo splits into two hollow glowing ring wheels that fly to the front and back and stand up, and the seat and bars pop out. Quicker and grippier than the car form (1.3x the power, more grip, less drag), it leans hard into turns and floats on a blue glow. 8 or 1 turns it back. **Spider:** 9 on land. The shell rises 1.3 m on six jointed legs that unfold in turn. W/S walk, A/D turn, Shift scuttles. It climbs slopes and cliffs by following the ground; walk into a building and it goes straight up the wall (W up, S down, A/D sideways), over the top and onto the roof. Space jumps off a wall. 9 or 1 turns it back (on a wall, it drops off). **Ball:** 0. The shell shrinks to a glowing violet core while twenty pearl panels fly in and lock round it, with a gyro ring. It rolls with real momentum (W pushes, A/D steer, Shift boosts), speeds up downhill, bounces off walls and hard landings, knocks people over, floats on the sea (0 there makes it the boat) and jumps with Space. 0 or 1 turns it back. **Space:** in the jet (3), climb past 2,000 m. The sky darkens on the way up, then you are in orbit 6 km up, with stars and the sun, the planet below with the real islands on it (coloured from the terrain), clouds and a glowing rim of air. There are satellites, ninety pieces of drifting junk (B shoots them apart for $40 salvage each) and a space station with a turning ring: come into its green-lit docking port under 14 m/s to dock ($5,000 the first time, $750 a trip after; it recharges the force field). W thrusts, S brakes, A/D turn, Space/Z nose up/down, Shift boosts. Dive at the planet to come home: the re-entry glow wraps the ship and you drop back over the island at 1,950 m. **The derelict station:** docked, press E to board. A first-person horror level: dark halls with failing lights and your flashlight, crawlers bursting out of vents, a tall hunter that stalks you between sections (E locks a door behind you to hold it back), and the queen in the reactor core. You have the suit's arm blaster (recharges) and a pulse rifle from the armory (scarce ammo, R reloads, Q swaps); med kits and ammo lie about. Beaten aliens spew green goo and dissolve. If they get you, you're dragged off into the dark and start again at the last checkpoint. Shoot the queen's five glowing sacs; she then crawls onto the reactor vent and stays there, so hit the switch: the station is cleared (+$25,000) and the Anomaly wins the **Bio-shell** livery (a dark carapace with pulsing green veins; switch it in Settings). Code: `js/15_secret.js`, `js/15_secretfly.js` (jet mode, force field, turret).
- **Rally stage:** *Hollow Pines*, a 3.8 km point-to-point forest stage (race office lobby, **Rally stage**). Lent the Ridgeback RS rally car, you drive hard-packed dirt, loose gravel, wet mud and sand through ~40,000 trees with low-sun light shafts, dappled shade and adaptive exposure; crests, big jumps and dips (up to ~60 m of air at speed); six plank walls you smash through in a shower of splinters; **banked, off-camber, crowned and dished road** (bends banked up to 20 degrees with a berm lip to lean on, a few off-camber ones that slide you wide, straights that crown, dish and cross-fall; the car feels the lean as more or less grip and a pull down the slope) and nine **rock cuttings and dry-stone walls** that you can scrape along (they take speed off and throw stone dust); pace notes, splits, medals and four times of day. Three **rival drivers** (Rookie / Pro / Elite, or none) start on the grid beside you: they run the same car on the same physics along a proper racing line (the Elite field finishes in about 2:02-2:04, quicker than the gold medal), brake late, use nitro, pass on the side with room, shove, smash the walls through the outer lanes and are ranked live on a leaderboard, with a finishing position and prize on the results card. A lobby switch turns the **driving assist** on (default: the car follows the wheel and recovers from slides; the handbrake still throws it sideways) or off (raw physics). Code: `js/13_rallycore.js` (stage model), `13_rallywall.js` (breakable walls), `13_rallygfx.js` (rendering), `13_rallyrv.js` (rival drivers), `13_rally.js` (flow, HUD, effects).
- **More rally stages:** the rally lobby has a **Stage** picker with four more point-to-point stages, each with its own land, surfaces, pace notes, rivals and best time. *Coral Bay* runs along a beach (hard wet sand at the waterline, soft dry sand, tidal shallows, palms and the sea beside you). *Eagle Pass* climbs about 100 m over a mountain on stacked hairpins cut into rock, with snow across the summit. *Sunscorch Dunes* crosses open desert (rolling dunes, deep soft sand, a rock canyon, cactus). *Frostfall* is a snowbound pine forest (packed snow, sheet ice, deep powder).
- **Rally obstacles:** every stage has four to seven **ravine jumps** and **water splashes**, the first within a few hundred metres of the start, each announced by big yellow warning signs and the pace notes. A ravine is a timber kicker ramp, a gap cut across the valley and a landing deck: it takes about 65 km/h to clear, and if you fall in you are fished out before the ramp with +5 s. A splash is a stream across the road that drags the car and throws spray (no streams on steep climbs). Every fast bend has an orange **crash net** on the outside that catches the car without damage, and hairpins have **tyre walls** at the apex.
- **Destruction derby:** the race office's **Derby** button opens the *Scrapyard Bowl*, a walled dirt arena with mud patches, tyre islands, stands and floodlights. You and 5, 7 or 9 AI bangers ram each other until one car is left running. Cars collide as real bodies (a hit off-centre spins a car), damage depends on how hard and where a car is hit (the nose is the weak spot, the boot the strongest, heavier cars take less), and hurt cars smoke, then burn, then die as wreckage. Forty seconds without contact and the officials start taking your health. Prize money by place plus $150 for every car you wreck; drive a lent banger (Rook GT or Hauler 4x4, fixed up for free) or your own car.
- **Elimination races:** a second format at the circuit's race office. One lap per rival; at the end of every lap the last car across the line is knocked out and leaves the track, until one car is left. A warning tells you when you are last, getting knocked out ends your race, and it pays more than a Grand Prix for the last car standing. Records are kept separately.
- **Flying and boating:** an airport with planes, a jet, a helicopter and a blimp; boats with water physics; vehicle missions and dogfights.
- **On foot:** walk, talk to people and build relationships, carjack, get arrested (and sued), repair vehicles, play venue games (pool, darts, curling, mini-golf, fishing and more), find hidden collectibles.
- **Interiors:** every building in every town has a street door. Walk up and press **E** to go inside. The interior is laid out to the building's own footprint, with furniture you bump into, people at work, and things to use (shown on screen with **E**). Look with the mouse, walk with WASD, run with Shift and crouch with Ctrl; **C** switches to third person.
  - **Ordinary buildings:** offices (a lift to the office floors), cafés, bakeries, corner shops, pharmacies, bookshops, barbers, electronics shops, florists, hardware stores, laundromats, bars, diners, homes, warehouses and barns.
  - **Special buildings** (on the map):
    - **Banks:** an account that fines cannot touch.
    - **Apartment blocks:** buy a flat, sleep there to skip the night and save, raid the fridge, change your clothes.
    - **Gyms:** work out in time with the bar. Fitness makes you run and swim faster.
    - **Indoor pools:** swim laps.
    - **Restaurants:** each town has its own menu.
    - **Clothing shops:** try on and buy outfits.
    - **Car dealerships:** cars are bought here now, from a showroom of real cars, and delivered to the door.
    - **The Island County Jail.**
  - **Airport, marina and venues:** the airport terminal (check-in, departures, a café, and through to the planes) and the marina boathouse. Every venue is a bar or club you walk into, then play.
  - Code: `js/08_int_*.js`.
- **Custom Car Works** (Fairhaven Custom Works, Redstone Hot Rods, Lakeshore Kit Cars; 🔧 on the map): build your own car from parts at the design station.
  - **Parts:** a shell (13: the road cars' bodies and the traffic bodies), any car's engine and gearbox, rear-, front- or all-wheel drive, suspension (street, lowered, rally, off-road lift, slammed), tyres (street, sport, semi-slick, all-terrain, mud, drag radials), wheels (16" to 33" off-road, six styles), brakes, aero (lip, GT wing, big wing, rally wing), body-kit pieces, paint and a name.
  - **While you design:** the car on the turntable is rebuilt as you pick, and the top speed, 0–100, grip, weight and power shown come from the Tuning tab's estimator.
  - **After you build:** you pay for the parts and the car is parked at the door, then it is in your garage like any other. Come back to change parts (you pay only for the new ones) or scrap a build (40 % back). You can keep up to eight builds.
  - Code: `js/08_int_kitcar.js`.
- **Bank jobs:** any of the five banks can be robbed.
  - **Planning:** case the bank in the day at its staff door, then do it that night.
  - **Security:** guards walk set rounds with torch cones, cameras sweep, and the Island Reserve has lasers across the vault corridor.
  - **Staying hidden:** an eye meter fills while you are in sight. It fills faster in the open, close up and when running. Walls and tall furniture hide you, and crouching (Ctrl) hides you behind counters and desks too. Loop the camera feeds from the security desk, and don't run near a guard: they hear it.
  - **The vault:** crack the dial (press E as each of four tumblers lines up; a miss is loud), bag the cash, and walk out of the front door.
  - **The alarm:** when the meter fills the alarm goes, the guards come for you and the police are a minute away. Get caught and you are in the county jail. Get out after an alarm and you have the police to lose.
  - **Rewards:** from $12,000 at the Lakeshore Credit Union (two guards) to $180,000 at the Island Reserve (five guards, three cameras, lasers). A clean job is three stars.
  - Code: `js/08_int_zjob.js`.
- **Jail:** when you're busted you can do hours in the county jail instead of paying the fine. A night in the cells sends you there too. Inside you can sleep off your time on the bunk, mop floors to take hours off, or do pull-ups. Your car waits by the door when you're released.
- **The Workshop** (walk into the hangar): a 3D parts editor with symmetry, snapping and staging, and a flight mode with an ISA atmosphere, aerodynamics, engines, fuel and staging, structural break-up and re-entry.
  - **A solar system:** Helios and the worlds Ember, Home, Luna, Rust, Pebble, Jove and Cinder, with patched-conic spheres of influence, time warp up to 1,000,000x, orbit and solar-system maps with encounter predictions, and landings.
  - **Space-suit EVA:** land on another world and press `H` to step out. Walk, jump and use a jetpack under the world's gravity, and find samples, supply caches, a flag to plant and procedurally placed landmarks (wrecks, outposts, monoliths, lava vents, arches, crystal gardens) with a discovery journal.
  - **Dev tools** (Developer mode): teleport to any world's orbit or surface from the flight view (`K`) or from the Dev tab.

Workshop flight keys: `W/S` pitch, `A/D` roll, `Q/E` yaw, `Shift/X` throttle, `Space` stage, `G` gear, `R` SAS mode, `C` camera, `M` orbit map, `N` solar-system map, `,` `.` time warp, `H` step out (when landed on another world).

## Build

The source is split into numbered files in `js/` (the number is the load order: `01` core, `02` world generation, `03` graphics base, `04` terrain and scenery, `05` sky and weather, `06` vehicles, `07` world features and on-foot, `08` missions, courts, races and venues, `09` Workshop physics (`09_wk*`) and audio, `10` Workshop UI, flight, spaces and EVA (`10_wk*`), `11` menus, `99` startup). `build.sh` concatenates them into one strict-mode IIFE and wraps it with `head.html` (styles and markup):

```bash
bash build.sh        # needs node; writes dist/island-rush.html (+ dist/test.html for the tests)
```

Top-level names must be unique across files, since they all share one scope.

## Tests

The physics files (`js/09_wk*.js`) are pure numbers, so they are unit-tested in node with `tests/wkt.js`:

```bash
node tests/vac1.js     # airless bodies are true vacuum
node tests/sys4.js     # Home-to-Rust transfer optimiser and simulator cross-check
node tests/rally1.js   # rally stage model: route, ground, camber, forest, jumps, plank and rock walls
node tests/rally2.js   # breakable plank walls
node tests/derby1.js   # a full destruction derby: hits, wrecks, a result, staying in the bowl, getting your car back (browser)
node tests/car_buggy.js   # the Sandviper: model, performance, and as the rally car (browser)
node tests/cars_custom.js   # the hand-built cars: models, front/rear tyres, performance, stability (browser)
node tests/cutscenes.js   # every court venue, the arrest and the booking room: their people animate on screen (browser)
node tests/rally_stages.js   # every rally stage as a model: builds, never crosses itself, drivable grades, gates on straights, surfaces
node tests/perf.js   # where a frame's time goes while driving through town: JS self time by function, every render pass timed, draw calls (browser; QUALITY=, FRAMES=, SYNC=0)
node tests/island.js        # the bigger island: 14 towns in 14 regions, the coast all round, highways to every town, the volcano and bayous, every new town builds and drives
node tests/beach.js         # beaches all round the island: sand, umbrellas, loungers, lifeguard towers, people in swimwear lying, sitting, wading; cars knock them over
node tests/swimwear.js      # beachwear: men and boys in swim trunks, women in bikinis, girls in a swimsuit (checks which parts are cloth and which skin)
node tests/interiors.js     # every building has a door and an interior: one of every kind entered on foot, walked about, furniture, people, things to use, out again (env ONLY=kind)
node tests/interior_use.js   # the special buildings in use: buy a flat and sleep, buy a car at a dealer (the garage menu sends you there), gym, pool, bank account, restaurant, clothes, doing time in jail
node tests/bankjob.js       # bank robberies: case the job, guards' sight (behind them unseen, in front the alarm goes), the vault dial, the cash, out clean for three stars, caught means jail
node tests/kitcar.js        # build your own car: the parts catalogue, every engine in every shell drives, parts change the numbers, design/build/drive/reload/rebuild/scrap in the workshop
node tests/rally_hazards.js  # mud pits, loose hay-bale slaloms and fallen logs on every stage: grip, drag, bump height, bale lanes
node tests/train.js         # the island railway: a closed loop round the island on a viaduct, three full-size freight trains a third of the loop apart, each in its own livery, solid piers
node tests/heist.js         # the train heists: three ramps, three trains, three prize cars (gold Aurum Spectre, chrome Argent Wraith, ruby Rubis 440): jump into each open wagon, steal it, drive it out the back and home
node tests/surf.js          # named beaches with roads, signs and map labels; the Surf Club: three waves, airs, the curl, wipeouts, prize money
node tests/nitro.js         # nitro: a small flame on each of the model's exhaust tips, a faint glow, stops with the nitro
node tests/dunes.js         # Dune Dash: the beach dune track (on the map), a race against five dune buggies, prize money
node tests/gorge.js        # Gorge Trail: a long loop on Isla Solana with a road to the start, three walled gorges, five ravines (jumped at speed, fallen into when slow), a race against five rivals who jump the ravines themselves, a finish with a prize, a time trial with medals
node tests/story.js         # Story Mode: its own save, the whole story and side quests, choices and endings, indoor scenes, the phone and calls
node tests/story_reset.js   # Story Mode: Reset story (title and quest log) erases the story save and starts over; free roam untouched
node tests/mara_pace.js    # Story Mode: days pass; Mara wants a few days between dates; phone talk changes with how close you are
node tests/casino.js        # the casino: two of them, slots, roulette and blackjack paying the right sums, the bar, the cashier's record
node tests/volcano.js       # Mount Cinder and the Eruption Escape
node tests/cockpit.js       # the car cabin: sculpted, one of four looks per car
node tests/wrecking.js     # knocking buildings down: damage builds up, the collapse and rubble, the city's claim, rebuilding by quick-time jobs, paying, the city rebuilding, ruins kept in the save
node tests/quake.js        # earthquakes: they come on their own, the shaking, buildings down, walls cracked, no lawsuit, the city rebuilds, the setting
node tests/isle2.js        # Isla Solana: six towns and regions, its own highways, beaches and reef, the size of the main island, the main island unchanged, map and far view, driving there
node tests/bridge.js       # the Solana Gateway: the link and GPS, sea under the deck, a crossing on the deck with the first-time film, the setting and C to skip, parapets, pylons, boats under it, night lights, the ship
node tests/gopen.js        # the Ravine Run and its prize: the featured banner on first play (the grand opening's celebration and gift are gone), "Race it now" to the rally lobby on the stage, its five ravines (the Maw the widest), the Ironback won once by beating it and hidden until then, drivable, lifted, in olive drab
node tests/gate.js         # the password gate: locked when the page opens, nothing starts past it, wrong passwords refused, up up down down opens it (keys and on-screen arrows), locked again next time
node tests/run.js          # the running animation: runner's cadence and stride, flight phase, planted feet, heel kick and knee drive, bent arms, hip bounce, footsteps on contacts, acceleration, turning, jump and landing poses, the walk still a walk
node tests/para.js         # skydiving: the Drop Zone, terminal speed and the head-down dive, the wingsuit glide, the canopy and its toggles, a flared landing on the target, bailing out of a plane, a base jump off the bridge, splashdown, no parachute
node tests/grap.js         # the grappling hook: crosshair, firing, reeling up a wall and over onto the roof, swinging on a locked rope, letting go with a kick, towed by a car, nothing in the sky, cut when you get in the car
node tests/zom.js          # Zombie Night: starts at 22:00 on its own and from the phone, the dead rise and come for you, the streets empty, bites, punches and the car put them down, dawn pays out
node tests/park.js         # the Solana Fun Park: on Isla Solana near Solana City, level ground and its road; the Solana Screamer (chain lift, 98 km/h drop, the loop, g-forces, arms up, back in the station), the Big Wheel, the Drop, solid supports
node tests/rex.js          # the surprise: the Paleo Lab outside Verdance (solid hut, fence, egg, footprints), the news breaking once with a waypoint, the ground shaking, a T. rex bursting out behind you, the bite, the mirror line, getting away (paid), on foot, never in a race
node tests/online.js       # online play end to end: two games through a local copy of the relay (server/): password, human check and room-code errors explained, Host and Join, each sees the other's car in the right place moving smoothly, the name label and map dot, a full room, the friend and the host leaving; the password is never saved
node tests/garscroll.js    # the menu keeps your place: picking a paint or buying an upgrade doesn't jump the garage back to the top; opening a page or the menu still starts at the top
node tests/timber.js       # trees shatter on Rumble Rock only: elsewhere a tree is a wall at any speed; on the island slow it's a wall, fast it breaks (stump, logs, splinters, leaves) and the car carries on; big trunks need more speed; debris clears; broken trees stay broken
node tests/bastion.js      # Fort Bastion: the base and its solids, low aircraft shot down, sneaking unseen vs spotted when standing, knocked out by guard fire, a takedown, a helicopter's lock broken + flown + registered, the tank taken, the barge voyage under fire, the tank delivered
node tests/suit.js         # the TEMPEST suit: the vault's keypad and door, taking the suit (saved), super running, flying and boosting, banking turns, diving, landing, I off/on, armour, the dev button
node tests/secret.js       # the secret car: every stat doubled, locked until the code 1865 is entered in Settings (a wrong code does nothing; typing it on the street does nothing), the reveal with confetti, DRIVE IT, it goes
node tests/anomfly.js      # The Anomaly: no wheels; jet mode (take off, thrust, banking turns, climbs and dives, setting down); the turret aims and fires; crashes crack the force field (not the car), gunfire too, enough of them shatter it, then the car takes extra damage, it rebuilds; the FF bar above the health bar
node tests/anomtown.js     # The Anomaly in town and as a hypercar: a bolt knocks a person down (no blood), flying over someone does not hit them, three hits blow a car up; H: the hypercar body and anti-gravity wheels, faster, a tight force field, Space jumps
node tests/anomforms.js    # The Anomaly's boat and super suit: J to the suit, climb, fly slower than the jet, rings spread with speed, hover, the arm blaster, the first-person HUD, J back down; into the sea it's a boat by itself, up on its foils at speed, settles at rest, comes ashore as a car
node tests/anomsub.js      # The Anomaly's number keys (and other cars keep 1-3 as views) and its submarine: from the boat, dive, under-water light, the sea floor, a wreck's treasure, surface back into the boat
node tests/anommech.js     # The Anomaly's mech walker: 7 transforms it, cockpit about 4.4 m up, walks (thumping footfalls), strides, turns, feet on the ground, the stomp knocks people down and flings a car, the shoulder cannons fire, 7 back
node tests/anombike.js     # The Anomaly's hover-bike: 8 transforms it (ring wheels, seat), quicker than the car form, leans into turns, 8 back with the car's own tune restored
node tests/anomspider.js   # The Anomaly's spider: 9 transforms it (six legs), walks, climbs a building wall, over onto the roof, Space jumps off, 9 back
node tests/anomball.js     # The Anomaly's ball: 0 curls it up (20 panels), rolls with momentum, jumps, bounces off a wall, knocks a person over, floats, 0 back
node tests/anomspace.js    # The Anomaly in space: the jet climbs into orbit, the station docks and pays, junk shot for salvage, re-entry back to the island
node tests/anomstation.js  # The derelict station: board, scares, goo, caught and respawned, rifle, locked door vs the hunter, the queen and the vent, the Bio-shell livery (kept after a reload)
node tests/anomufo.js      # The Anomaly's tow: wrecked, an alien ship comes instead of the truck (swoops in, hovers, beams the car up, flies off); any other car still gets the truck
node tests/rumble.js       # Rumble Rock: two mega ramps that always land (fast or from a standing start, both ways) without damage, 40+ ramps of three kinds, 500+ smashables, slippery mud, a barrel bursts when hit
node tests/news.js         # what's new: the card over the loading screen every time the game opens, its contents, Enter/✕/Let's go/Escape/outside put it away, under the password lock until you unlock
node tests/daily.js        # daily challenges: three a day by the date (easy, medium, hard), driving and game events count, payouts, the streak and its bonus, a missed day, the phone's Daily app
node tests/noclubs.js      # the dance clubs are gone: seven venues and no clubs, no dance or show game, an ordinary building on each old club lot, no club interiors
node tests/savekeep.js     # saves keep the businesses you own, dive finds, ghost runs and the car to give back after a shift
node tests/menutabs.js     # the pause menu: every tab opens from the map; a lost stolen-car record no longer breaks the garage; a page that fails says why
node tests/autoq.js        # automatic graphics: the step-down and step-up rules, a fresh player settled on Low on this slow machine, choosing by hand turns Auto off
node tests/photo_replay.js # photo mode (frozen world, free camera, depth of field, looks, frames, taking a photo) and replays (playback, camera cuts, scrub, slow, pause, back to now)
node tests/dive.js         # diving: six wreck sites with buoys, over the side from a stopped boat, swimming, fish, chest and pearls paid once, air running out
node tests/wxev.js         # weather events: storm (rain, lightning, gusts, flooded low roads that drag the car), eruption (ash, lava that burns), dawn fog bank, the setting
node tests/ghost.js        # ghost cars: your best rally stage, lap or drag run is saved and raced again as a see-through car, with the gap readout; a faster run replaces it
node tests/hospital.js     # the hospital: one in every town; die (a crash, your car exploding, a colosseum knockout) and wake on the ward, the medical scene, physio/reflex/pill games, the bill, your car outside
node tests/duty.js         # emergency shifts from the phone: ambulance (patient, condition, hospital), tow truck (hook, tow, drop), fire engine (water cannon), light bars, traffic pulling over, your car back
node tests/gym.js          # gym workouts: every machine animated, quick-time events (timing, mash, keys, A/D), fitness, the spotter
node tests/colosseum.js    # the colosseum: the building and its door, the arena and crowd, the lanista's menu, four bouts (hits, blocks, dodges, KOs), parry/block/dodge mechanics
node tests/colo_roster.js   # colosseum: 18 opponents easiest first, the ten new ones fight, the big labelled health and stamina bars, the bar over their head, damage lingering, low-health and EXHAUSTED warnings
node tests/street_fight.js # street fighting on the combat engine: jab-cross-hook combos, heavies, kicks, hit reactions, people fighting back, blending back to walking
QUALITY=hyper OUT=dir node tests/colo_shots.js   # pictures of the colosseum outside and of fights caught mid-move
node tests/wildlife.js      # wildlife: every kind, the right ones in each region, they scatter, a cow dents the car, an elephant stops it, gulls fly
node tests/fauna.js        # more life: bird flocks that burst up from a passing car and settle again, deer crossing country roads at night (eyes shining, one stops and stares), dolphins riding alongside a boat and leaping
node tests/seasons.js      # seasons: winter snow and snowy pines, autumn colours, spring blossom, the warm south unchanged, the Winter Rally Cup, the Beach Festival with fireworks, Auto follows the date
node tests/buildings.js     # building variety: facade styles, footprints and heights, tower shapes and crowns, neon/board/plate signs, blade and OPEN signs, night glow
node tests/building_crash.js # crashing into buildings: car damage by speed, cracks / holes / rubble on the wall, scorched walls, planes bumping a hangar or crashing into a tower (holed, burning), rooftop clutter solid
node tests/business.js      # the business empire: the owner's desk, buying, the till, upgrades, managers, busy nights and repair bills, the phone's Business app, the save
node tests/gamepad.js       # playing with a controller: the title and pause menus, driving, right-stick look, the phone and interior panels worked with the D-pad and A / B
```

The browser tests drive the built game in headless Chromium with software GL (slow, 1-7 fps), using step lists of `{js}`, `{wait}` and `{shot}`:

```bash
npm install                       # playwright
npx playwright install chromium
bash build.sh
node tests/run3f.js low "$(cat tests/eva3.json)"      # one scenario
bash tests/regression.sh && bash tests/flight.sh      # the two regression suites (12 scenarios each)
```

`tests/rally3.js` drives the whole rally stage with an autopilot on the real car physics (`AY=0.8 node tests/rally3.js` gives a clean ~144 s lap; `NOISE=0.25 LAG=6` makes the driver sloppy; `RIV=0..3` picks the rival level (the log lists each rival's progress, the finishing order and a per-wall map of which planks you and the rivals broke); `TRACE=s0,s1` prints a frame trace) `tests/rally4.js` takes a screenshot tour of it and `tests/rally5.js` a tour of a race against the rivals (grid, pack, wall). `node tests/drag1.js` runs the drag strip in every bracket, a jump start and leaving (`SHOTS=1` for screenshots). `node tests/bench_bank.js` checks that banked road holds more lateral g than flat and off-camber less (raw tyre model, assist off). `node tests/bench_handling.js` is a step-steer benchmark of the rally car (spin-outs, sideslip and settle time at 25/35/45 m/s). `STAGE=1..4 node tests/rally3.js` drives one of the other stages; `node tests/rally_tour.js` starts every stage in turn and takes screenshots.

Each suite writes `*.done` and `*.log` files in `tests/` (and `{shot}` steps write PNGs to the current directory); every scenario should exit 0 with no `PAGEERROR` in its log. Note that the suite scripts themselves always exit 0 — the per-scenario exit codes in `tests/regression.done` and `tests/flight.done` are what matter, and that is what CI checks.

## Online relay

`server/` holds the small Cloudflare Worker that will pass messages between two players for online play (the game does not use it yet). It is deployed separately from the game; see [`server/README.md`](server/README.md) for how it works, how to set it up, and its tests (`npm run test:relay`).

## Deploying

The game is a single static file, so GitHub Pages hosts all of it. Publishing a GitHub
release builds that tag, runs the full test suite and redeploys the site.

| Workflow | Trigger | What it does |
| --- | --- | --- |
| `build-test.yml` | `workflow_call` | Reusable: build, check the bundle is self-contained, run the suites. |
| `deploy-pages.yml` | `workflow_call` | Reusable: calls `build-test.yml`, then publishes to Pages. |
| `release.yml` | release published, or manual | Calls `deploy-pages.yml` with the full suite. Attaches the build to the release. |
| `build-check.yml` | pull request, push to `main` | Calls `build-test.yml` with the browser suites off. No deploy. |

The build and test steps live in `build-test.yml` so a release is gated by exactly the steps
a pull request runs. They are a separate workflow from the deploy rather than one workflow
with a `deploy: false` switch because a reusable workflow can only ever *reduce* the caller's
permissions: a pull request calls `build-test.yml` with a read-only token, while only
`release.yml` grants the `pages: write` the deploy needs. Had both lived in one workflow,
every pull request would have had to grant write access to satisfy a job it never runs.

The newest release is served from the site root. The ten most recent releases also stay
playable at `/v/<tag>/`, listed at `/v/`. That archive is rebuilt on every deploy from the
`island-rush.html` asset attached to each release, so old builds are never kept in git —
releases made before this workflow existed simply have no asset and are skipped.

The deploy always builds from source rather than publishing the committed `dist/island-rush.html`,
so a stale commit of that file cannot ship.

One-time setup: under **Settings → Pages**, set **Source** to **GitHub Actions**. Builds are
stamped with their release tag, shown on the title screen and under **Settings → Save → Build**.

### Your save data

Progress lives in `localStorage` under the key `island-rush-v1`, keyed to the site's
**origin** — not to a path or a build. Deploying a new release therefore never touches it, and
the money and unlocks you earned stay put. `loadSave()` in `js/01_core.js` merges each field
over a complete set of defaults, so a save written by an older build still loads after an
upgrade (and vice versa). Because the archived builds under `/v/` share the origin, they all
read the same save.

Three things *will* lose progress: clearing browser data, changing `SAVE_KEY`, or moving the
game to a different origin (a custom domain, or a different browser or device). For those
cases **Settings → Save** has **Download save** and **Load save file**. Import writes the file
to `localStorage` and reloads, so `loadSave()` still does all the validation.

## Known rough edges

The solar system is about 1/10 scale with circular, coplanar orbits and non-rotating planets; there is no re-entry heating, no planet shadows or eclipses, and Jove has no surface. EVA surfaces are flat. The Workshop is keyboard and mouse only.
