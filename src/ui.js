/* ===== the dev panel, the box inspector, controls, presets, the HUD and the map ===== */
/* every setting: [key, label, default, min, max]; most run 0–500 with 100 = normal */
/* a short explanation under every setting (shown in yellow) */
const DESC = {
  lkStyle: 'Looks only: nothing on this list changes grip, weight, power or handling. A body style fills in the pieces below; change any piece and it becomes Custom.',
  lkLivery: 'Paint, stripes, sponsors and number in one go. The AI trucks race in the other liveries.',
  ghostAlpha: '100 = solid, 0 = hidden. The ghost never touches anything.',
  power: 'How hard the engine pushes. More = faster acceleration and steeper climbs.',
  topSpeed: 'Gearing. Higher = more top speed but weaker pulling; lower = slow but strong.',
  lowRatio: 'Extra pulling power in 4L (low range). Higher = slower, stronger crawling.',
  throttleRamp: 'How fast the throttle builds when you hold the key. Low = gentle, easy to crawl.',
  engineBrake: 'How much the truck slows when you let off the throttle.',
  driveMode: '2WD: rear wheels only. 4H: all four, normal speed. 4L: all four, slow and strong. AWD: all four, front and rear can turn at different speeds.',
  lockF: 'Both front wheels forced to turn together. Better in mud, harder to steer.',
  lockR: 'Both rear wheels forced to turn together. Pushes through mud; slides the back out on grip.',
  lockC: 'In 4H/4L, front and rear axles forced to turn together.',
  autoGear: 'Off: change gears yourself with the gear keys.',
  brake: 'How strong the brakes are. Too high locks the wheels and skids.',
  brakeBias: 'How much of the braking goes to the front wheels. More rear = the back slides out.',
  handbrake: 'How hard the handbrake locks the rear wheels.',
  steerLock: 'How far the front wheels can turn.',
  steerSpeed: 'How quickly the wheels turn when you steer.',
  steerReturn: 'How quickly the wheels straighten when you let go.',
  steerSpeedSens: 'How much less the wheels turn at speed, so it is calmer on fast roads.',
  gripF: 'Front tyre grip. Low = the front pushes wide in turns.',
  gripR: 'Rear tyre grip. Low = the back slides out. 500 = sticks to nearly anything.',
  wheelSize: 'Tyre size. Bigger wheels raise the whole truck and roll over more.',
  wheelWidth: 'How wide the tyres look.',
  spinVis: 'How fast the wheels look like they spin for the distance covered. Set it so the tread does not look like it slides.',
  wiperMode: 'Auto: the wipers run when it rains (faster in heavy rain) or mud hits the windscreen. On: always. Off: the drops and mud build up.',
  wiperSpeed: 'How fast the wipers sweep.', glassDrops: 'How many raindrops gather on the glass when you drive from the cab.',
  zombiesOn: 'After dark, zombies crowd the fences round the delivery places. They can\'t get in and can\'t hurt you: drive through them to knock them flying.',
  zombieCount: 'How many gather at each place you are near.', zombieSpeed: 'How fast they walk.', zombieShoot: 'The farmhands inside the fences shoot at them; the ones hit fall and get back up.', zombieShotRate: 'How often each farmhand fires.',
  slideGrip: 'How much grip a tyre keeps once it breaks loose. Lower = easier drifts and donuts; 140 = it hooks straight back up.',
  mudGrip: 'Tyre grip in mud and puddles.',
  mudDrag: 'How much mud holds the truck back.',
  springF: 'Front spring stiffness. Soft = leans and dives more; stiff = bounces over bumps.',
  springR: 'Rear spring stiffness. Soft = the back sags with a heavy load.',
  dampF: 'Front shocks. Low = bouncy and floaty; high = firm and jittery.',
  dampR: 'Rear shocks. Low = bouncy and floaty; high = firm and jittery.',
  travel: 'How far each wheel can move up and down before it hits the stops. Does not change the height.',
  rideHeight: 'Where the springs hold the body. Higher = taller, less room for the wheels to drop.',
  antiRollF: 'Stops the front leaning in turns. High = flat but a wheel lifts on bumps.',
  antiRollR: 'Stops the back leaning in turns. High = flat but a wheel lifts on bumps.',
  lift: 'A lift kit: spacers between the axles and the body. Taller, same suspension, tips easier.',
  mass: 'How heavy the truck is.',
  comX: 'Moves the weight forward (over 100) or back (under 100).',
  comY: 'Moves the weight up or down. Higher tips over easier.',
  comZ: 'Moves the weight to the right (over 100) or left (under 100).',
  gravity: 'How strong gravity is. 0 = floating.',
  bumpiness: 'How bumpy the ground is. Rebuilds the ground after a moment.',
  mudAmount: 'How much mud and how many puddles. Rebuilds the ground after a moment.',
  snow: 'Turns the ground white; grip drops and snow packs into the tyres.',
  mudTyres: 'Mud fills the tyre tread when you drive through it (look only; the tyres do not sink).',
  mudFling: 'How much mud flies off the tyres as they spin.',
  wet: 'How wet the ground is. Wetter = less grip.',
  timeOfDay: 'The hour: 6 is sunrise, 12 noon, 18 sunset, 0 midnight. Drag to jump to any time.',
  timeRun: 'Off: the clock stops at the time you set.',
  dayLength: 'How many real minutes a whole day and night takes.',
  weatherAuto: 'The weather drifts between clear, cloudy, drizzle, rain, storms and fog on its own. Off: the sliders below set it.',
  weatherSpeed: 'Roughly how many minutes each kind of weather lasts before it turns.',
  clouds: 'How cloudy. Overcast takes the sun\'s shadows away and greys the sky.',
  sunBright: 'How strong the sunlight is.', sunSize: 'How big the sun looks.',
  shadows: 'Sharp shadows from the sun (and faint ones from the moon).', shadowDark: 'How dark the shadows are.',
  autoLights: 'Headlights switch on at dusk, in heavy rain and in thick fog, and off in daylight.',
  rainOn: 'Turns the rain on or off. Off: the truck keeps dripping a while, then dries.',
  rain: 'How heavy the rain is.',
  dripTime: 'How many seconds the truck keeps dripping after the rain stops.',
  wind: 'How hard the wind blows the rain sideways and moves the branches.',
  fog: 'How thick the fog is. More hides faraway things.',
  lightning: 'Flashes and thunder now and then.',
  moonAz: 'Turns the sun\'s and moon\'s path round the sky.',
  moonEl: 'How high the moon climbs at midnight. Low = long rim light on edges.',
  moonBright: 'How bright the moon and its light on everything are.',
  moonSize: 'How big the moon looks.',
  darkness: 'How dark the night is.',
  stars: 'How many stars.',
  lights: 'Headlights on or off, when they are not set to come on by themselves. The lights key switches automatic off.',
  hlStrength: 'How bright the headlights are.',
  hlLength: 'How far the headlight beams reach.',
  hlWidth: 'How wide the beams spread.',
  hlAim: 'Aims the beams down at the road (higher) or up level (lower).',
  dustFine: 'Thousands of tiny specks that only show where light falls through them, like a beam in a dusty room. They shimmer and take the light\'s colour.',
  dustMotes: 'Fewer, bigger, soft round flecks drifting slowly; they glow when they pass through a light.',
  lensBlur: 'A fake camera-lens blur: things nearer and farther than what you are looking at go soft. 0 = off, 500 = very strong.',
  lensFocus: 'How deep the sharp zone round what you look at is. Zooming in (scroll) makes it thinner, like a real lens.',
  letterbox: 'Black film bars at the top and bottom. 0 = none, 100 = very wide.',
  lampBright: 'How bright the lamps and windows at the buildings are.',
  lightSat: 'How strong the colour of coloured lights is, on the floor, the walls and the people. 100 = as made, 0 = all white, 400 = very saturated.',
  rim: 'The bright edge where the moon catches things from behind.',
  rimWidth: 'How thick that bright edge is, in pixels.',
  beamGlow: 'How much the beams show in the air, in the rain and fog.',
  dust: 'Specks floating in the light.',
  rainLit: 'How much the rain shines when light hits it.',
  camMode: 'Near, chase, far, high and low follow the truck; cab is the driver\'s seat; onboard is on the dash, facing the people in the cab; free you turn yourself.',
  camHeight: 'How high the camera sits.',
  camDist: 'How far behind the truck the camera sits.',
  camTilt: 'Tilts the camera up or down.',
  cabEye: 'In the cab view: raises or lowers your eyes in the truck seat. 100 is normal.',
  fov: 'Wide or narrow lens. Higher shows more around you.',
  camLag: 'How slowly the camera swings round behind the truck.',
  stickSpeed: 'How fast the right stick swings the camera.',
  camReturn: 'The camera stays where you put it while you sit still. Once you drive, it swings back behind the truck after this many seconds.',
  pixH: 'How many rows of pixels. Fewer = chunkier pixels and faster.',
  outline: 'Dark lines around the edges of things.',
  beads: 'Raindrops and drips on the truck.',
  mudSpray: 'How much mud builds up on the lower body.',
  fogDist: 'How light the fog is in the distance.',
  vol: 'All sound.', volEngine: 'The engine.', volShocks: 'Squeaking shocks, creaking springs, clunks.', volTyres: 'Skids, gravel, mud.', volRain: 'Rain and wind.', volNight: 'Crickets.', volCargo: 'Boxes bumping and the tailgate rattling.',
  spawnType: 'Which kind of box the buttons below add.',
  showWeights: 'Shows each box\'s weight above it.',
  tLen: 'How long the trailer is.', tWid: 'How wide the trailer is.', tWall: 'How tall the trailer sides are.', tMass: 'How heavy the empty trailer is.',
  trailerType: 'Farm trailer: the box trailer with sides. Equipment trailer: a long low deck with two ramps at the back that the backhoe can drive up; tandem axles, stiff springs and strong brakes for a 7.8-tonne load.',
  tAxles: 'One axle, or two close together (steadier with heavy loads).',
  tAxle: 'Where the axle sits. Further back = more weight pushes down on the hitch.',
  tSpring: 'Trailer spring stiffness.', tDamp: 'Trailer shocks. Low = bouncy.', tTravel: 'How far the trailer wheels can move up and down.',
  tRide: 'How high the trailer deck sits.', tAntiRoll: 'Stops the trailer leaning in turns.', tGrip: 'Trailer tyre grip. Low = it swings out.', tWheel: 'Trailer tyre size.',
  tBrake: 'Trailer brakes, used when you brake the truck.', tPlay: 'Slack in the hitch. More = clunks and jerks.', tTongue: 'How long the bar from the hitch to the trailer is.',
  timeScale: 'Game speed. Under 100 = slow motion.', pause: 'Freezes everything.', showContacts: 'Pink dots where things touch.', hoePattern: 'SAE: left stick swings the arm and raises or lowers the boom; right stick moves the dipper in and out and curls or dumps the bucket. ISO swaps the boom and the dipper between the two sticks.',
  teleport: 'Jump the truck to a place.' };
const BOXDESC = {
  'Weight kg': 'How heavy this box is. Heavy boxes press the truck down and are harder to shift.',
  'Length m': 'How long the box is.', 'Height m': 'How tall the box is. Tall boxes tip over easier.', 'Width m': 'How wide the box is.',
  'Friction': 'How much it grips what it sits on. 0 = slides like ice, 500 = barely slides.',
  'Bounciness': 'How much it bounces when it hits something.',
  'Slide damping': 'How quickly it stops sliding through the air and along.',
  'Spin damping': 'How quickly it stops spinning.',
  'Fragility': 'How easily it gets damaged in hard knocks. Broken boxes do not count at delivery.' };
const PANEL = [
  ['Graphics', [{ chk: 'raceShadows', label: 'Shadows', def: true }, ['colourRich', 'Colour richness (100 = as drawn)', 112, 50, 200], ['padDead', 'Controller stick dead zone (raise it if the truck steers by itself)', 12, 0, 40], { sel: 'raceWrap', label: 'Truck wrap (rally body; outside the career)', opts: ['none', 'farm', 'apple', 'hell', 'surf', 'red'], def: 'none' }, { sel: 'gfxPreset', label: 'GRAPHICS PRESET: mine (your own settings, as you had them), basic (plain, fast), max (everything at its best), allon (every effect on), alloff (bare bones)', opts: ['mine', 'basic', 'max', 'allon', 'alloff', 'custom'], def: 'basic' }, { chk: 'raceDamage', label: 'Truck damage: hits and rolls hurt your truck (bar at the top; repairs cost money in the career)', def: false }, { chk: 'raceFuel', label: 'Fuel: each race burns some; low fuel, less power (career)', def: false }, { chk: 'raceReport', label: 'Race report after each career race (money, repairs, next race)', def: true }, { chk: 'raceInitials', label: 'High-score initials entry after a race (arcade)', def: false }, { chk: 'raceFlatJumps', label: 'Big Air: jumps flat across (kept out of the banking smoothing)', def: true }, { chk: 'garageTurntable', label: 'Garage: your truck turns on a turntable with your driver beside it', def: true }, { chk: 'isleWideRoads', label: 'Island: wide dirt roads (reload to apply)', def: true }, { chk: 'roadPaintFix', label: 'Farm tracks: paint the full road width (Big Air, Super 7, Big oval, Whoopsie Daisy show a thin strip without it)', def: true }, { chk: 'isleLandmarks', label: 'Island: fifty one-of-a-kind landmarks', def: true }, { chk: 'raceBike', label: 'Play as a motorcycle (prototype; the computer trucks stay trucks)', def: false }, { chk: 'bikeFalls', label: 'Motorcycle: you can fall off', def: false }, { chk: 'raceEjectSay', label: 'Announce "driver ejected"', def: false }, { chk: 'desertTidy', label: 'Desert: plateaus back from the road, few water towers with ranches', def: true }, { sel: 'raceSpecials', label: 'The Devil and the Reaper race', opts: ['off', 'spooky looks', 'every race'], def: 'spooky looks' }, { sel: 'raceImps', label: 'Imps race on motorbikes', opts: ['off', 'spooky looks', 'every race'], def: 'spooky looks' }, { chk: 'impCapes', label: 'Imps wear capes that flap in the wind', def: true }, { sel: 'dustStyle', label: 'Dust behind the trucks', opts: ['haze', 'puffs', 'both'], def: 'haze' }, { sel: 'dustSee', label: 'Dust haze: how see-through', opts: ['very see-through', 'see-through', 'medium', 'thick'], def: 'see-through' }, { sel: 'bikeCape', label: 'Motorcycle cape (outside the career)', opts: ['none', 'red', 'black', 'purple', 'gold'], def: 'none' }, { sel: 'bikeHelmet', label: 'Motorcycle helmet (outside the career)', opts: ['none', 'mx', 'visor', 'devil', 'skull', 'crown'], def: 'none' }, { chk: 'frontMenu', label: 'Everything on the front menu (◀ ▶ on each line)', def: true }, { chk: 'bikeRiderPose', label: 'Motorcycle rider moves (leg out in turns, stands over jumps, leans with the stick)', def: true }, { chk: 'bikeDebug', label: 'Motorcycle: live readout under the bike (speed, steering, wheels, crash)', def: true }, { chk: 'trackWear', label: 'Track wears in lap by lap (looks only)', def: true },
    { chk: 'raceOffFair', label: 'Off course: rejoin anywhere, unless it gained you a place', def: true },
    { chk: 'commOn', label: 'Commentators (captions at the bottom)', def: true }, { chk: 'commVoice', label: 'Commentators speak out loud (browser voices)', def: false }, { sel: 'commChat', label: 'How much the commentators talk', opts: ['quiet', 'normal', 'chatty'], def: 'normal' },
    { chk: 'arcScenes', label: 'Little scenes in the car park after arcade races', def: true },
    { chk: 'startStands', label: 'Grandstand by the start line on every course', def: true },
    { chk: 'crowdBoom', label: 'Drive into the crowd: cut to a rival, fireball in the stands, then back on the track (off: the owner took it out)', def: false },
    { chk: 'truckTalk', label: 'Drivers talk in comic speech bubbles (one at a time)', def: true }, { chk: 'talkCodec', label: 'Rammed: the driver pops up in a little screen and yells at you', def: true },
    { chk: 'pauseQuiet', label: 'Pause silences all sound (engine, effects, radio)', def: true }, { chk: 'moonGravity', label: 'The Moon: one sixth gravity', def: true }, { chk: 'bajaEvenBumps', label: 'The Baja: bumps as even as the Figure eight everywhere', def: true }, { chk: 'raceBreakables', label: 'Signs, hay bales, roadside fans and oval stands reset after impact', def: true },
    ['standDust','Stand dust amount (%)',100,0,200,5], ['standSize','Stand dust size (%)',100,25,200,5],
    ['standLife','Stand dust lifetime (%)',100,25,200,5], ['standRubble','Stand crumble rubble (%)',100,0,200,5], { chk: 'loopExperiment', label: 'Loop-the-loop on the Figure eight (experiment: hit it over 12 m/s)', def: false }, { chk: 'finAutoSwitch', label: 'Grand tour: picking another island course reloads the island without it', def: true }, { chk: 'grandPrix', label: 'GRAND PRIX mode on the game menu (four cups, time trials before every race)', def: true }, { chk: 'baseMode', label: 'BASE MODE: the plain, fastest game (no shadows, water, dust, snow, weather, extra scenery or animated drivers). Switch any of those on by hand as an addition. Turning Base mode off brings back how you had everything', def: true }, { chk: 'freeLooks', label: 'Career: own everything (every body, wrap, paint job and part; nothing to buy)', def: true }, { chk: 'raceRuts', label: 'Two dark wheel-rut lines down the middle of the road', def: false }, { chk: 'raceAO', label: 'Dark under bridges and trees (sky cover)', def: true }, ['raceAOAmt', 'How dark under cover', 80, 0, 100], { chk: 'raceGroundTex', label: 'Ground textures (grass, dirt road, sand)', def: true }, ['raceGroundTexAmt', 'Ground texture strength', 80, 0, 100], { chk: 'raceHabits', label: "Drivers' habits (soda, cigarettes) on the straights", def: true }, { chk: 'sound3d', label: '3D truck sounds (every truck heard from the camera, replays too)', def: true }, { chk: 'gameMenu', label: 'Game menu between races (off = straight to this dev menu)', def: true }, { chk: 'recapClassic', label: 'Recap: classic edit (the first version)', def: true }, { chk: 'raceBridgeStyle', label: 'Bridge dressed for each look (off = plain concrete)', def: true }, { chk: 'raceExtras', label: 'More things in every look (extra scenery)', def: true }, { chk: 'raceTeach', label: 'First race teaches the controls', def: true }, { chk: 'raceTips', label: 'Driving tips the first time things happen', def: true }, { chk: 'introClose', label: 'Opening tour: close drone clips of each track', def: true }, { chk: 'raceDrivers', label: 'Animated drivers in their cabs (High quality)', def: true }, { chk: 'raceDeluxe', label: 'Deluxe driver art (faces from the front)', def: true }, { chk: 'raceEject', label: 'Ejection on/off: roll a truck over and its driver is thrown out (off = he stays in)', def: true }, { chk: 'raceEjectCam', label: 'Ejection camera: ride along with him when he flies (off = camera stays on your truck)', def: true }, { sel: 'raceSplat', label: 'When he hits the ground', opts: ['Dirt', 'Snow', 'Blood'], def: 'Dirt' }, ['raceEjectRolls', 'Ejection: rolls before the driver flies out (1.5 = a roll and a half)', 1.5, .5, 3, .25], ['ejCamDist', 'Ejection camera: distance in front of him (m)', 1.7, .5, 12, .1], ['ejCamHeight', 'Ejection camera: height above him (m)', .85, -2, 6, .05], ['ejCamSide', 'Ejection camera: off to the side (m)', .35, -4, 4, .05], ['ejCamAngle', 'Ejection camera: angle round him (0 = his face, 90 = side, 180 = behind)', 0, -180, 180, 5], ['ejCamShake', 'Ejection camera: shake (0 = steady)', 1, 0, 4, .05], ['ejCamFov', 'Ejection camera: lens (field of view)', 64, 10, 110, 1], ['ejCamZoom', 'Ejection camera: slow pull back (m a second, − = push in)', 0, -3, 3, .05], ['ejCamZoomLens', 'Ejection camera: slow zoom (degrees a second, − = tighter)', 0, -15, 15, .25], { chk: 'raceBubbles', label: 'Speech bubbles (off for now, being worked on): rammed drivers yell, fainted fliers shout', def: false }, { chk: 'raceFade', label: 'Fade trucks out and in when they are put back on the road (no popping)', def: true }, { chk: 'raceCutaway', label: 'Reaction shot: when you land, cut to the nearest driver gasping and laughing', def: true }, { chk: 'raceWheelFlat', label: 'Cab wheel seen nearly edge-on (pointing out the windscreen)', def: false }, ['raceCutDist', 'Reaction shot: camera distance in front of his windscreen (m)', 1.5, .5, 6, .1], ['raceCutHeight', 'Reaction shot: camera height (m)', .4, -.3, 2, .05], ['raceCutTime', 'Reaction shot: how long (s)', 2.4, .8, 6, .1], ['raceCutSmooth', 'Reaction shot: steadiness (0 = bolted on, higher = smoother)', .5, 0, .95, .05], { chk: 'raceUnstick', label: 'Unstick: a gentle shove when you are high-centred', def: true }, { chk: 'raceLandBack', label: 'After landing: a giant poof and straight back in your truck, with a line on screen (off = they lie there)', def: true }, { chk: 'raceBermSmooth', label: 'Smooth banked walls (soft curve to ride instead of flat facets)', def: true }, { chk: 'raceLean', label: 'High-centred on a berm: left stick leans the truck’s weight to get a wheel to grab', def: true }, ['raceLeanAmt', 'Lean strength (high-centred only)', 1, 0, 3, .1], { chk: 'introOn', label: 'Play the opening (the song, the track tour, make your driver) when the game opens', def: true }, { chk: 'raceMyDriver', label: 'Use the driver you made (win screen and podium)', def: true }, { chk: 'raceVictory', label: 'Win a race: the YOU WON! celebration with the trophy and your driver’s victory tune', def: true }, { chk: 'racePodium', label: 'After a race against the AI: the podium ceremony (top three)', def: true }, { chk: 'raceHiscore', label: 'High scores: initials entry and the leaderboard for each track after a race', def: true }, { chk: 'raceTrophy', label: 'Win a race: the trophy spins over the results', def: true }, { chk: 'raceRecap', label: 'After the race: the results over an auto-edited recap of the race', def: true }, { chk: 'raceCamBug', label: 'Replay: camera name and settings in the bottom right corner', def: true }, { chk: 'studioRoadAim', label: 'Trackside long lenses glide along the road (off = lock on to the nearest truck)', def: true }, { chk: 'raceRecapDrone', label: 'Recap test: drone shots only (sweep, rise, rotate)', def: false }, { chk: 'recapBroadcast', label: 'Recap broadcast rules: trucks in every shot, drone opening and on big bunches, long and side shots', def: true }, { chk: 'recapLongToo', label: 'Recap: use the long-lens track cameras too (off = roadside cameras only)', def: false }, { chk: 'recapSpriteCut', label: 'Recap: cut away before a truck hits a spectator (off for now)', def: false }, { chk: 'raceRecapStraight', label: 'Recap test: straightaway shots only (locked off, zoomed in on the bend)', def: false }, { chk: 'raceRecapLong', label: 'Recap test: long-distance cameras only (trackside, head-on, helicopter)', def: false }, { chk: 'raceTorso', label: 'Cab drivers: Section 9 torso under the face (off = plain shirt colour)', def: true }, { chk: 'raceFlyBodies', label: 'Ejection: whole flying bodies from the Section 8 art (off = the old head with stick arms)', def: true }, { chk: 'raceRagdoll', label: 'Ragdoll bodies: ejected drivers flop and roll with physics (off = the drawn roll and lying poses)', def: true }, ['raceRagGrip', 'Ragdoll: ground grip (low = slides and rolls further)', .05, .01, .3, .01], ['raceEjectSpin', 'Ejection: spin as he leaves (1 = as fast as the truck was tumbling)', 1.6, 0, 4, .05], ['raceEjectHeight', 'Ejection: launch height (1 = full, 0.5 = half as high)', .5, .1, 1.5, .05], ['raceEjectAim', 'Ejection: chance he is thrown toward an oncoming truck (0 = never, 1 = always)', .1, 0, 1, .01], ['raceEjectSpeed', 'Ejection: minimum speed while rolling (km/h); slower crashes keep the driver in', 20, 0, 150, 1], { chk: 'raceRecord', label: 'Record each race for the replay studio', def: true }, { chk: 'raceSoft', label: 'Soft shadow edges', def: true }, { chk: 'raceShade', label: 'Sun shading on trucks, signs and people', def: true }, { chk: 'raceTracks', label: 'Tyre tracks left on the ground', def: true }, { chk: 'raceAiLight2', label: 'Lighter physics for the AI trucks, for slow machines only (they then handle differently from yours)', def: false }, { chk: 'raceWear', label: 'Career: tyres and brakes wear out (felt only past 90%)', def: false }, { chk: 'aiStartLane', label: 'AI: hold your grid lane off the line, merge onto the racing line over 120 m (no swerve at GO)', def: true }, { chk: 'aiCareful', label: 'AI: ease off when well off the line or sliding (tested slower, off)', def: false }, { chk: 'aiLearn', label: 'AI learns each corner (finds the real limit of the same truck)', def: true }, { chk: 'opponentMud', label: 'Opponent mud and dirt spray (including dust haze)', def: false }, { chk: 'raceSpray', label: 'Cartoon tyre spray (mud, dirt, water)', def: true }, { chk: 'raceWater', label: 'Water in the low ground', def: true }, { chk: 'raceScenery', label: 'Scenery: palms, cactuses, pines (crossed flat shapes)', def: true }, { chk: 'raceCounter', label: 'Frame counter (top right)', def: true }]],
  ['Sun', [['raceTime', 'Time of day (hour): moves the sun and the shadows (17 to 18: sundown, long shadows)', 15.5, 6.5, 18, .25], ['raceSunAz', 'Sun direction (degrees): turns the sun round the map', 200, 0, 360, 5], ['raceWaterY', 'Water level (metres): all ground lower than this is under water', 1.3, .3, 3, .1]]],
  ['Low-spec computer', [{ chk: 'lite', label: 'Low-spec mode: no crashing into buildings, trees, rocks or cargo; no shadows or zombies. Leave the course in a race and you press reset to go back', def: true }, { chk: 'fps30', label: 'Limit to 30 frames a second', def: false }]],
  ['Engine and drive', [['power', 'Power', 1500, 0, 1500], ['throttleLimit', 'Gas limit % (caps your throttle)', 100, 10, 100], ['topSpeed', 'Top speed (gearing)', 100], ['lowRatio', 'Low range pull', 119], ['throttleRamp', 'Throttle response (keys)', 110], ['engineBrake', 'Engine braking', 100],
    { sel: 'driveMode', label: 'Drive mode', opts: ['2WD', '4H', '4L', 'AWD'], def: 'AWD' }, { chk: 'lockF', label: 'Lock front diff' }, { chk: 'lockR', label: 'Lock rear diff' }, { chk: 'lockC', label: 'Lock centre (4H/4L)', def: true }, { chk: 'autoGear', label: 'Automatic gears', def: true }]],
  ['Brakes', [['brake', 'Brake strength', 250], ['brakeBias', 'Front brake share %', 60, 0, 100], ['handbrake', 'Handbrake', 173]]],
  ['Steering', [['steerLock', 'Steering lock', 100], ['steerSpeed', 'Steering speed', 100], ['steerReturn', 'Return to centre', 100], ['steerSpeedSens', 'Less steering at speed', 100]]],
  ['Tyres and wheels', [['raceTrackW', 'Track width: left to right wheels (1 = stock, wider is steadier, the hit box stays the same)', 1.1, .8, 1.6, .01], ['raceBaseL', 'Wheelbase: front to back wheels (1 = stock)', 1, .85, 1.3, .01], ['raceHullGrip', 'Body grip when rolling: higher catches and tumbles more, lower slides', 1.36, .4, 3, .01], ['raceTrip', 'Tripping: sliding sideways fast pulls the truck over (0 = off)', 0.27, 0, 3, .01], ['raceTumble', 'Rolling when over: a truck on its side or roof grabs and rolls instead of sliding (0 = off)', 1, 0, 3, .05], ['gripF', 'Grip front', 100], ['gripR', 'Grip rear', 105], ['slideGrip', 'Grip while sliding', 100], ['wheelSize', 'Wheel size', 100], ['wheelWidth', 'Wheel width', 155], ['spinVis', 'Wheel spin per distance'], ['mudGrip', 'Grip in mud'], ['mudDrag', 'Drag in mud']]],
  ['Suspension', [{ chk: 'showRunningGear', label: 'Show axles, arms and springs (visual only)', def: true }, ['springF', 'Spring front'], ['springR', 'Spring rear'], ['dampF', 'Damping front', 500], ['dampR', 'Damping rear', 500], ['travel', 'Travel', 183], ['rideHeight', 'Ride height', 110], ['antiRollF', 'Anti-roll front', 125], ['antiRollR', 'Anti-roll rear', 127], ['lift', 'Lift']]],
  ['Weight', [['mass', 'Truck weight'], ['comX', 'Centre of mass forward', 100, 0, 200], ['comY', 'Centre of mass height', 100, 0, 200], ['comZ', 'Centre of mass side', 100, 0, 200], ['gravity', 'Gravity', 296]]],
  ['Ground', [['bumpiness', 'Bumpiness (rebuilds)'], ['mudAmount', 'Mud and puddles (rebuilds)'], { chk: 'snow', label: 'Snow' }, { chk: 'mudTyres', label: 'Mud packs into tyres', def: true }, { chk: 'tyreSpray', label: 'Tyre spray', def: true }, ['sprayK', 'Tyre spray (0 = off, 20 = normal, 1000 = absurd)', 20, 0, 1000], ['sprayThick', 'Spray thickness (0 = thin watery spray, 100 = thick mud clumps)', 50, 0, 100], ['wet', 'Wetness']]],
  ['Time and weather', [{ sel: 'rainStyle', label: 'Rain look', opts: ['Pixel', 'Classic'], def: 'Pixel' }, ['timeOfDay', 'Time of day (hour)', 21.5, 0, 24, .25], { chk: 'timeRun', label: 'Time passes', def: true }, ['dayLength', 'Minutes for a whole day', 20, 1, 240],
    { chk: 'weatherAuto', label: 'Weather changes by itself', def: false }, ['weatherSpeed', 'Minutes each kind of weather lasts', 4, 1, 30],
    { chk: 'rainOn', label: 'Rain on', def: true }, ['rain', 'Rain amount'], ['dripTime', 'Truck drips after rain stops (s)', 30, 0, 300], ['clouds', 'Clouds', 35, 0, 100], ['stormClouds', 'Storm clouds (when the weather isn’t running itself; storms bring them anyway)', 0, 0, 100], { chk: 'stormLightning', label: 'Lightning in heavy storm clouds', def: true }, { btn: 'Make it stormy now (rain, wind, storm sky, lightning)', fn: () => { setS('weatherAuto', false); setS('rainOn', true); setS('rain', 230); setS('wind', 250); setS('stormClouds', 100); setS('fog', 130); WX.storm = .8; } }, { btn: 'Clear it up', fn: () => { setS('weatherAuto', false); setS('stormClouds', 0); setS('rainOn', false); setS('wind', 60); setS('fog', 100); } }, ['sunAz', 'Sun: which way it rises and sets (degrees)', 200, 0, 360], { chk: 'sunPin', label: 'Place the sun myself (ignores the clock)', def: false }, ['sunPinAz', 'Placed sun: direction (degrees; 290 = setting behind the buildings opposite his)', 290, 0, 360], ['sunPinEl', 'Placed sun: height above the horizon (degrees)', 6, -6, 70, .5], ['lightBands', 'Bitmap light on buildings: steps (0 = smooth)', 6, 0, 16], { btn: 'Face where the sun sets', fn: () => sunFace() }, { btn: 'Go to sunset (5:40 pm)', fn: () => { setS('timeOfDay', 17.67); CLOCK.t = 17.67; sunFace(); } }, ['wind', 'Wind'], ['fog', 'Fog'], { chk: 'lightning', label: 'Lightning' },
    ['moonAz', 'Sun and moon direction °', 200, 0, 360], ['moonEl', 'Moon height at night °', 14, 4, 90], ['sunBright', 'Sun brightness'], ['sunSize', 'Sun size'], ['moonBright', 'Moon brightness'], ['moonSize', 'Moon size'], ['darkness', 'Darkness at night'], ['stars', 'Stars'],
    { chk: 'shadows', label: 'Shadows', def: true }, ['shadowDark', 'Shadow darkness', 70, 0, 100]]],
  ['Lights', [{ chk: 'autoLights', label: 'Headlights come on by themselves at dusk', def: true }, { chk: 'lights', label: 'Headlights on (when not automatic)', def: true }, ['lightSat', 'Light colour saturation', 100, 0, 400], ['hlStrength', 'Headlight strength'], ['hlLength', 'Headlight reach'], ['hlWidth', 'Headlight width'], ['hlAim', 'Headlight aim (down)'], ['lampBright', 'Lamps at buildings'],
    ['rim', 'Moon rim light'], ['rimWidth', 'Rim width (px)', 2, 1, 3], ['beamGlow', 'Beams in the air'], ['lampSlots', 'Lamps lit at once (more = street lights stay on further away)', 32, 8, 40], { chk: 'lampsDay', label: 'Street lights, signs and neon on in daylight', def: false }, ['dust', 'Dust specks (the old kind)', 100, 0, 500], ['dustFine', 'Fine dust haze (shimmering, in light)', 60, 0, 400], ['dustMotes', 'Floating motes (big soft flecks)', 40, 0, 400], ['rainLit', 'Rain shine in light'], ['wetStreet', 'Wet street reflections', 100, 0, 200], ['carGloss', 'Car shine (wet paint and glass)', 100, 0, 200]]],
  ['Cab', [{ sel: 'wiperMode', label: 'Wipers', opts: ['auto', 'on', 'off'], def: 'auto' }, ['wiperSpeed', 'Wiper speed'], ['glassDrops', 'Rain on the glass'], { chk: 'windshieldMud', label: 'Mud on the windscreen', def: true }, ['mudOpacity', 'Windscreen mud opacity (%)', 60, 0, 100], ['mudWater', 'Water muddiness (0 = dirty water, 100 = thick mud)', 50, 0, 100],
    ['mudCover', 'Windscreen coverage (splat size)', 50, 0, 100], ['mudSplat', 'Splatter intensity (%)', 100, 0, 500], { chk: 'autoWasher', label: 'Washer and wipers come on when mud hits', def: true },
    ['wiperCover', 'Wiper cleaning coverage (%)', 60, 0, 100], { btn: 'Test mud splatter', fn: () => mudTest() }, { btn: 'Clean the windscreen', fn: () => { if (MUD.data) { MUD.data.fill(0); MUD.dirty = true; MUD.cover = 0; } } }]],
  ['Water splash', [{ chk: 'raceSplash', label: 'See-through splash sheets off the tyres in water', def: true }, ['splashSize', 'Size', 1, .2, 3, .05], ['splashSpeed', 'Speed it flies off (velocity)', 1, .3, 3, .05],
    ['splashWidth', 'Width (how far it fans out sideways)', 1, .2, 3, .05], ['splashScatter', 'Scatter (how ragged)', 1, 0, 4, .05], ['splashAlpha', 'Opacity (lower = more see-through)', .55, .05, 1, .01],
    ['splashLife', 'How long it hangs in the air', 1, .3, 3, .05], ['splashRear', 'Rear tyres compared with the front', .6, 0, 1.5, .05], ['raceTrackDark', 'Tyre marks: how much darker than the ground (%)', 30, 0, 90, 1], ['splashDrift', 'Drifting: the side of the truck throws a wave (0 = off)', 1, 0, 3, .05], ['splashGas', 'On the gas: the tail thrown back when the tyres spin (0 = none)', 1, 0, 4, .05],
    ['raceWaterDrag', 'Water slows the truck (0 = not at all)', .5, 0, 3, .05], { chk: 'raceWaterCatch', label: 'Rolling into a puddle: the water catches the truck (big blast, it stops)', def: true }, ['raceWaterBlast', 'Rolling into water: size of the blast', 1, .2, 4, .05], ['raceWaterStop', 'Rolling into water: how quickly it stops the truck', 1, 0, 4, .05],
    { chk: 'raceRipples', label: 'Ripples on the water where the tyres went through', def: true }, ['rippleSize', 'Ripple size', 1, .2, 3, .05], ['rippleAlpha', 'Ripple opacity (lower = more see-through)', .9, .05, 1, .01], ['rippleLife', 'Ripple duration (how long the water keeps rippling)', 2, .3, 6, .1],
    { btn: 'Copy my splash settings (paste them to Claude)', fn: () => { const ks = ['raceSplash', 'splashSize', 'splashSpeed', 'splashWidth', 'splashScatter', 'splashAlpha', 'splashLife', 'splashRear', 'splashDrift', 'splashGas', 'raceWaterDrag', 'raceWaterCatch', 'raceWaterBlast', 'raceWaterStop', 'raceRipples', 'rippleSize', 'rippleAlpha', 'rippleLife'];
      const t = 'Splash settings: ' + ks.map(k => k + '=' + (S[k] === undefined ? 'default' : S[k])).join(', '); try { navigator.clipboard.writeText(t); } catch (e) { } say('Copied: ' + t, 8); } }]],
  ['Camera', [{ sel: 'camMode', label: 'Camera', opts: ['near', 'chase', 'far', 'low', 'high', 'cab', 'onboard', 'free'], def: 'chase' },
    { btn: 'Save how this camera looks now', fn: () => camLookSave() }, { btn: 'Copy this camera for Claude', fn: () => { const v = { camMode: S.camMode }; for (const k of CAM_LOOK_KEYS) v[k] = S[k]; for (const k of Object.keys(S)) if (/^cab|^cam/i.test(k) && v[k] === undefined) v[k] = S[k]; const t = 'Race camera (' + S.camMode + '): ' + JSON.stringify(v); try { navigator.clipboard.writeText(t); } catch (e) { } say('Copied the ' + S.camMode + ' camera settings: paste them to Claude', 4); } }, { btn: 'Lock / unlock this camera’s look', fn: () => camLookLock() }, { btn: 'Back to this camera’s saved look', fn: () => camLookApply(S.camMode, true) },
    ['camTiltDeg', 'Tilt: look down (+) or up (−), degrees', 0, -60, 60], ['camYawOff', 'Yaw: swing round him (degrees)', 0, -180, 180], ['camPan', 'Pan: slide the shot sideways (him off centre, metres)', 0, -3, 3, .05], ['camDutch', 'Dutch angle (roll, degrees)', 0, -45, 45], ['lensBlur', 'Lens blur (in front of and behind what you look at)', 0, 0, 500], ['lensFocus', 'Lens blur: depth of the sharp zone (zoom in for less)', 100, 10, 400], ['letterbox', 'Letterbox (film bars)', 0, 0, 100], ['camHeight', 'Height'], ['camDist', 'Distance'], ['cabEye', 'Cab view: seat height'], ['fov', 'Lens (field of view)'], ['camLag', 'Follow lag'], ['stickSpeed', 'Right stick turn speed'], ['camReturn', 'Seconds of driving before it swings back', 1, 0, 30]]],
  ['Look', [['pixH', 'Pixel rows', 216, 90, 480], ['outline', 'Outlines'], ['beads', 'Rain beads on the truck'], ['mudSpray', 'Mud on the body'], ['fogDist', 'Fog colour lift']]],
  ['Sound', [{ chk: 'raceRadio', label: 'Radio while racing', def: true }, ['raceRadioVol', 'Radio volume', 60, 0, 100], ['vol', 'Master'], ['volEngine', 'Engine'], ['volShocks', 'Shocks and springs'], ['volTyres', 'Tyres and ground'], ['volRain', 'Rain and wind'], ['volNight', 'Night sounds'], ['volCargo', 'Cargo bumps'], ['volCity', 'City: traffic, horns, people, footsteps', 100, 0, 300], { chk: 'citySound', label: 'City sounds downtown', def: true }, { chk: 'cityWords', label: 'People call out real words now and then', def: true }, { chk: 'raceCrash', label: 'Crash sounds: metal crunches when trucks hit, thumps when they slam down', def: true }, ['raceCrashVol', 'Crash sounds volume', 1, 0, 3, .05], { chk: 'raceVoices', label: 'Oof: the wind knocked out of ejected drivers when they hit the ground', def: true }, ['raceVoiceVol', 'Oof volume', 1, 0, 3, .05]]],
  ['Cargo', [{ sel: 'spawnType', label: 'Box kind', opts: Object.keys(CARGO_TYPES), def: 'crate' }, { btn: 'Add to bed', fn: () => spawnInto('bed') }, { btn: 'Add to trailer', fn: () => spawnInto('trailer') }, { btn: 'Add on ground', fn: () => spawnInto('ground') },
    { btn: 'Remove loose boxes', fn: () => clearLoose() }, { chk: 'showWeights', label: 'Show box weights', def: false }, { chk: 'stakeSides', label: 'Wooden stake sides on the bed', def: true }]],
  ['Trailer', [{ sel: 'trailerType', label: 'Type', opts: ['Farm trailer', 'Equipment trailer (ramps)'], def: 'Farm trailer' }, { btn: 'Hitch / unhitch (T)', fn: () => toggleHitch(true) }, { btn: 'Bring trailer here', fn: () => bringTrailer() }, ['tLen', 'Length'], ['tWid', 'Width'], ['tWall', 'Side height'], ['tMass', 'Weight'],
    { sel: 'tAxles', label: 'Axles', opts: ['1', '2'], def: '1' }, ['tAxle', 'Axle position'], ['tSpring', 'Spring'], ['tDamp', 'Damping'], ['tTravel', 'Travel'], ['tRide', 'Ride height'], ['tAntiRoll', 'Anti-roll'], ['tGrip', 'Tyre grip'], ['tWheel', 'Wheel size'],
    ['tBrake', 'Trailer brakes'], ['tPlay', 'Hitch play'], ['tTongue', 'Tongue length']]],
  ['Test lanes', [{ btn: 'Go to lane 1: full-width bumps', fn: () => startLane(0) }, { btn: 'Go to lane 2: alternating bumps', fn: () => startLane(1) }, { btn: 'Go to lane 3: random bumps', fn: () => startLane(2) },
    { btn: 'Restart lane (B)', fn: () => restartLane() }, { btn: 'Show / hide telemetry (Y)', fn: () => toggleTelemetry() }]],
  ['Looks', [{ sel: 'lkStyle', label: 'Body style', opts: [...BODY_STYLES.map(b => b.name), 'Custom'], def: BODY_STYLES[0].name }, { sel: 'lkLivery', label: 'Livery', opts: [...LIVERIES.map(l => l.name), 'Custom'], def: LIVERIES[0].name },
    { sel: 'lkWheel', label: 'Wheels and tyres', opts: WHEEL_STYLES.map(w => w.name), def: WHEEL_STYLES[0].name }, { sel: 'lkTread', label: 'Tyre tread', opts: LK_TREAD_NAMES, def: LK_TREAD_NAMES[0] },
    { sel: 'lkFlares', label: 'Fender flares', opts: LK_PARTS.lkFlares, def: 'None' }, { sel: 'lkGrille', label: 'Grille', opts: LK_PARTS.lkGrille, def: 'Stock' }, { sel: 'lkBumper', label: 'Bumpers', opts: LK_PARTS.lkBumper, def: 'Stock' },
    { sel: 'lkVents', label: 'Hood vents', opts: LK_PARTS.lkVents, def: 'None' }, { sel: 'lkAux', label: 'Rally lamps at the front', opts: LK_PARTS.lkAux, def: 'None' }, { sel: 'lkRoof', label: 'Roof lights', opts: LK_PARTS.lkRoof, def: 'None' },
    { sel: 'lkFlaps', label: 'Mud flaps', opts: LK_PARTS.lkFlaps, def: 'None' }, { sel: 'lkCage', label: 'Roll cage', opts: LK_PARTS.lkCage, def: 'None' },
    { sel: 'lkPaint', label: 'Paint', opts: Object.keys(LK_COLS), def: 'Factory cream' }, { sel: 'lkStripes', label: 'Stripes', opts: LK_STRIPES, def: 'None' }, { sel: 'lkPaint2', label: 'Stripe colour', opts: Object.keys(LK_COLS), def: 'Factory cream' },
    { sel: 'lkPaint3', label: 'Second stripe colour', opts: Object.keys(LK_COLS), def: 'Factory cream' }, { sel: 'lkRust', label: 'Condition', opts: ['Keep the rust', 'Fresh paint', 'Mint condition'], def: 'Keep the rust' },
    { sel: 'lkSponsor', label: 'Main sponsor', opts: Object.keys(SPONSORS), def: 'RADU' }, { sel: 'lkDecals', label: 'Sponsor stickers', opts: LK_DECALS, def: 'None' }, ['lkNumber', 'Competition number (0 = none)', 0, 0, 99]]],
  ['Rally', [{ sel: 'rallyCourse', label: 'Course', opts: ['Figure eight', 'Ridge sprint', 'Speedway'], def: 'Figure eight' }, { sel: 'rallyDir', label: 'Direction', opts: ['Forward', 'Reverse'], def: 'Forward' }, { sel: 'rallyLaps', label: 'Laps', opts: ['1', '3', '5'], def: '3' }, { btn: 'Start a race', fn: () => startRallyRace() }, { btn: 'Stop the race', fn: () => stopRallyRace() }, { btn: 'Watch the AI race on its own', fn: () => startAiPractice() }, { btn: 'Best times on this course', fn: () => rallyRecords() }, { chk: 'ghostOn', label: 'Race your ghost (your best lap)', def: true }, ['ghostAlpha', 'Ghost opacity (%)', 50, 0, 100], { sel: 'aiLights', label: 'Other racers\' headlights', opts: ['Same as yours', 'On', 'Off'], def: 'Same as yours' }, { chk: 'ghostLine', label: 'AI drives your ghost\'s line', def: true }, { chk: 'aiLineShow', label: "Show the AI's line on the road", def: false }, { btn: 'Clear my ghost (this course and direction)', fn: () => ghostClear() }, { btn: 'Go to the rally course', fn: () => rallyGoto() }, { chk: 'aiOn', label: 'Race against the AI', def: true }, { sel: 'aiCount', label: 'AI racers', opts: ['1', '2', '3', '4', '5', '6', '7'], def: '3' }, ['aiSkill', 'AI skill (same truck as yours; 1000 = best line and braking)', 550, 0, 1000], { chk: 'announcer', label: 'Race announcer voice', def: true }, { chk: 'aiTele', label: "Show the AI's driving data (bottom left)", def: false }, { chk: 'coDriver', label: 'Co-driver (or click the white box on the dash in the cab view)', def: false }, { sel: 'coVocab', label: 'Co-driver calls', opts: ['Authentic', 'Simplified'], def: 'Authentic' }, { btn: 'Undo all my pace-note changes', fn: () => { store.set('paceEdits_1', {}); store.set('paceEdits_-1', {}); paceDirty(); for (const k of Object.keys(localStorage)) if (k.startsWith('paceEdits_')) store.set(k, {}); say('Pace notes back to the originals.', 1.5); } }]],
  ['Debug', [['timeScale', 'Time speed'], { chk: 'pause', label: 'Pause' }, { chk: 'showContacts', label: 'Show contacts' }, { btn: 'Right the truck (R)', fn: () => resetTruck() }, { sel: 'teleport', label: 'Go to', opts: ['—', ...PLACES.map(p => p.name), 'Test lot', 'Rally course', 'Speedway', 'Ridge sprint', ...AIRSTRIPS.map(a => a.name), 'Dig site'], def: '—', fn: v => teleport(v) }]]];
const TRAILER_KEYS = ['trailerType', 'tLen', 'tWid', 'tWall', 'tMass', 'tAxles', 'tAxle', 'tRide', 'tWheel', 'tTongue'];
function defaults() { const D = {}; for (const [, items] of PANEL) for (const it of items) { if (Array.isArray(it)) D[it[0]] = it[2] ?? 100; else if (it.sel) D[it.sel] = it.def; else if (it.chk) D[it.chk] = !!it.def; } return D; }
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
// Apply the new truck tune once to existing profiles. Keep named presets and later edits.
const truckTuneKeys = 'power throttleLimit topSpeed lowRatio throttleRamp engineBrake driveMode lockF lockR lockC autoGear brake brakeBias handbrake steerLock steerSpeed steerReturn steerSpeedSens raceTrackW raceBaseL raceHullGrip raceTrip raceTumble gripF gripR slideGrip wheelSize wheelWidth dampF dampR travel rideHeight antiRollF antiRollR gravity'.split(' ');
const savedSettings = store.get('orchardSettings', {});
if (!savedSettings.truckTuneV1) {
  if (Object.keys(savedSettings).length) store.set('beforeTruckTuneV1', savedSettings);
  for (const key of truckTuneKeys) delete savedSettings[key];
  savedSettings.truckTuneV1 = true;
}
Object.assign(S, defaults(), savedSettings);
store.set('orchardSettings', S);
const UI = { inputs: {}, onChange: [] };
function setS(k, v, quiet) { S[k] = v; SV_CACHE = Object.create(null); store.set('orchardSettings', S); if (UI.inputs[k]) UI.inputs[k](v); if (!quiet) for (const f of UI.onChange) f(k, v); }

const CSS = `
#ui{position:fixed;inset:0;pointer-events:none;font:12px/1.35 ui-monospace,Menlo,Consolas,monospace;color:#d8d2c4}
.pn{position:absolute;pointer-events:auto;background:rgba(14,16,20,.92);border:1px solid #3a3a40;border-radius:6px;box-shadow:0 4px 18px rgba(0,0,0,.5);max-height:86vh;display:flex;flex-direction:column;width:330px}
.pn{width:min(380px,calc(100vw - 24px))!important}.pn .grab{display:none}.pn.mob .grab{display:block;text-align:center;font-size:11px;color:#9a9488;padding:9px 0 11px;border-top:1px solid #2a2a30;user-select:none;touch-action:none}.pn.mob{width:96vw!important;max-height:calc(100vh - 170px)}.pn.mob .hd button{min-width:34px;min-height:30px;font-size:16px}.pn.min .grab{display:none}#mobDev{position:fixed;right:10px;bottom:96px;width:48px;height:48px;border-radius:24px;border:1px solid #555;background:rgba(14,16,20,.85);color:#ffd27a;font:bold 13px ui-monospace,monospace;pointer-events:auto;z-index:2}.pn .hd{display:flex;align-items:center;gap:6px;padding:6px 8px;cursor:move;user-select:none;border-bottom:1px solid #2a2a30;background:#1c1e24;border-radius:6px 6px 0 0}
.pn .hd b{flex:1;font-weight:600;color:#f0e6cc}.pn .hd button{background:none;border:1px solid #444;color:#ccc;border-radius:3px;cursor:pointer;padding:0 6px;font:inherit}
.pn .bd{overflow:auto;padding:4px 8px 8px}.pn.min .bd{display:none}
.sec>h4{margin:6px 0 2px;font-size:12px;color:#e8c878;cursor:pointer;user-select:none}.sec>h4:before{content:'▾ ';color:#887}.sec.shut>h4:before{content:'▸ '}.sec.shut>.it{display:none}
.it{display:grid;grid-template-columns:minmax(0,1fr) 56px;align-items:center;column-gap:8px;row-gap:1px;margin:6px 0 4px}.it>label{grid-column:1/-1;color:#e0dacb;white-space:normal}.it>span:empty{display:none}.ds{grid-column:1/-1;color:#e8c050;font-size:11px;line-height:1.3;white-space:normal}.it.ctl{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
.it input[type=range]{width:100%;accent-color:#d0a860}.it .v{text-align:right;color:#f0e6cc;cursor:text}.it select,.pn input[type=text]{background:#22242a;color:#ddd;border:1px solid #444;border-radius:3px;font:inherit}
.it.ck{grid-template-columns:1fr;display:block}.it.ck .ds{display:block;margin-top:1px}.it.bt{grid-template-columns:1fr}.it button,.row button{background:#2a2c33;color:#e8dcc0;border:1px solid #4a4a52;border-radius:3px;padding:3px 6px;cursor:pointer;font:inherit}
.it button:hover,.row button:hover{background:#363842}.row{display:flex;gap:4px;flex-wrap:wrap;margin:4px 0}
.key{min-width:70px}.wait{background:#5a4420!important}
#hud{position:absolute;left:10px;bottom:10px;color:#e8dcc0;text-shadow:0 1px 2px #000;pointer-events:none;font-size:13px}
#job{position:absolute;left:50%;top:10px;transform:translateX(-50%);text-align:center;color:#f0e6cc;text-shadow:0 1px 3px #000;pointer-events:none;font-size:13px}
#arrow{display:inline-block;width:34px;height:34px;margin-top:2px;filter:drop-shadow(0 1px 2px #000)}
#helpbtn{position:absolute;right:12px;top:12px;pointer-events:auto;width:34px;height:34px;border-radius:50%;background:#1c1e24;border:1px solid #555;color:#ffcf6a;font:bold 18px ui-monospace,monospace;cursor:pointer;display:none}
.help h5{margin:10px 0 3px;color:#e8c878;font-size:12px}.help p,.help li{margin:2px 0;color:#d8d2c4}.help ul{margin:0;padding-left:16px}.help kbd{background:#2a2c33;border:1px solid #4a4a52;border-radius:3px;padding:0 4px;color:#f0e6cc;font:inherit}
#msg{position:absolute;left:50%;top:30%;transform:translateX(-50%);background:rgba(10,12,16,.85);border:1px solid #555;border-radius:6px;padding:10px 16px;color:#f0e6cc;display:none;pointer-events:none;text-align:center}
#map{position:absolute;inset:6vh;pointer-events:auto;display:none;background:#0a0c10;border:1px solid #555;border-radius:6px}
#map canvas{width:100%;height:100%;image-rendering:pixelated;object-fit:contain}
#tags{position:absolute;inset:0;pointer-events:none}#tags div{position:absolute;transform:translate(-50%,-100%);font-size:11px;color:#f0e6cc;text-shadow:0 1px 2px #000;white-space:nowrap}
#start{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:auto;background:rgba(0,0,0,.55);color:#f0e6cc;font-size:15px;text-align:center;cursor:pointer}
#start div{max-width:560px;line-height:1.7}#start b{color:#ffcf6a}
`;
function el(tag, props, ...kids) { const e = document.createElement(tag); Object.assign(e, props || {}); for (const k of kids) if (k != null) e.append(k); return e; }
/* a draggable, foldable panel */
function makePanel(title, x, y, id) { const p = el('div', { className: 'pn' }), hd = el('div', { className: 'hd' }), bd = el('div', { className: 'bd' });
  const pos = store.get('pos_' + id, [x, y]); p.style.left = pos[0] + 'px'; p.style.top = pos[1] + 'px';
  const fold = el('button', { textContent: '–', title: 'Fold' }); hd.append(el('b', { textContent: title }), fold); p.append(hd, bd);
  fold.onclick = () => { p.classList.toggle('min'); fold.textContent = p.classList.contains('min') ? '+' : '–'; store.set('min_' + id, p.classList.contains('min')); };
  if (store.get('min_' + id, false)) { p.classList.add('min'); fold.textContent = '+'; }
  hd.onpointerdown = e => { if (e.target.tagName === 'BUTTON') return; const sx = e.clientX - p.offsetLeft, sy = e.clientY - p.offsetTop; hd.setPointerCapture(e.pointerId);
    hd.onpointermove = m => { p.style.left = clamp(m.clientX - sx, -p.offsetWidth + 60, innerWidth - 60) + 'px'; p.style.top = clamp(m.clientY - sy, 0, innerHeight - 30) + 'px'; };
    hd.onpointerup = () => { hd.onpointermove = null; store.set('pos_' + id, [p.offsetLeft, p.offsetTop]); }; };
  p.addEventListener('keydown', e => e.stopPropagation()); document.getElementById('ui').append(p);
  /* phones and tablets: every panel has a close button, a grab bar at the bottom, and swiping up past the bottom of its
     list (or on the bar) folds it away; panels open folded, full width, and the round buttons bring them back */
  const shut = el('button', { textContent: '×', title: 'Close' }); shut.onclick = () => { p.style.display = 'none'; }; hd.append(shut);
  const bar = el('div', { className: 'grab', textContent: '︿  swipe up to fold  ︿' }); p.append(bar);
  const foldUp = () => { if (!p.classList.contains('min')) fold.onclick(); };
  let ty = null, top0 = 0; const atBottom = () => bd.scrollTop + bd.clientHeight >= bd.scrollHeight - 3;
  for (const t of [bd, bar]) { t.addEventListener('touchstart', e => { ty = e.touches[0].clientY; top0 = atBottom() || t === bar ? 1 : 0; }, { passive: true });
    t.addEventListener('touchmove', e => { if (ty == null) return; const dy = ty - e.touches[0].clientY; if (!top0 && atBottom()) { top0 = 1; ty = e.touches[0].clientY; return; } if (top0 && dy > 70) { ty = null; foldUp(); } }, { passive: true });
    t.addEventListener('touchend', () => { ty = null; }, { passive: true }); }
  bar.onclick = foldUp;
  if (UI_MOBILE) { p.classList.add('mob'); p.style.left = '2vw'; p.style.top = '54px'; if (!store.get('mobSeen_' + id, false)) { p.classList.add('min'); fold.textContent = '+'; store.set('min_' + id, true); store.set('mobSeen_' + id, true); }
    if (id === 'dev' || id === 'help') { p.style.display = 'none'; setTimeout(() => { p.style.display = 'none'; }, 0); } }
  setTimeout(() => { if ([...hd.querySelectorAll('button')].filter(b => b.textContent === '×').length > 1) shut.remove(); }, 0);
  return { p, bd, hd }; }
const UI_MOBILE = matchMedia('(max-width: 820px), (pointer: coarse)').matches;
function sliderRow(label, get, set, min, max, step, fmt, desc) { const r = el('div', { className: 'it' }), inp = el('input', { type: 'range', min, max, step: step || 1 }), v = el('span', { className: 'v' });
  const show = val => { inp.value = val; v.textContent = fmt ? fmt(val) : Math.round(val); };
  inp.oninput = () => { set(+inp.value); show(+inp.value); }; v.title = 'Click to type a value';
  v.onclick = () => { const ed = el('input', { type: 'text', value: get(), style: 'width:44px' }); v.replaceWith(ed); ed.focus(); ed.select();
    const done = ok => { if (ok && ed.value.trim() !== '' && !isNaN(+ed.value)) { set(+ed.value); } ed.replaceWith(v); show(get()); };
    ed.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') done(true); if (e.key === 'Escape') done(false); }; ed.onblur = () => done(true); };
  inp.ondblclick = () => { /* double-click: back to the default */ r.dispatchEvent(new Event('reset')); };
  r.append(el('label', { textContent: label }), inp, v); if (desc) r.append(el('div', { className: 'ds', textContent: desc })); show(get()); return { r, show }; }
function buildPanel() {
  const { p, bd } = makePanel('DEV controls', 12, 12, 'dev'); UI.dev = p;
  if (UI_MOBILE) { const b = el('button', { id: 'mobDev', className: 're-keep', textContent: 'DEV', title: 'Show or hide DEV controls' });
    b.onclick = () => { const on = p.style.display === 'none'; p.style.display = on ? '' : 'none'; if (on && p.classList.contains('min')) p.querySelector('.hd button').onclick(); }; document.getElementById('ui').append(b); } const shut = store.get('shut', {});
  /* presets */
  /* presets: shared ones (everyone with the link sees them, saved in the artifact's database) and ones kept on this device */
  const pr = el('div', { className: 'row' }), ps = el('select'), note = el('div', { className: 'ds', style: 'margin:0 0 4px' });
  const refresh = () => { const L = store.get('orchardPresets', {}), keep = ps.value; ps.innerHTML = '';
    ps.append(el('option', { textContent: 'Presets…', value: '' }), el('option', { textContent: 'Stock', value: '__stock' }));
    const sh = Object.keys(SHARED).sort((a, b) => (SHARED[b].at || 0) - (SHARED[a].at || 0));
    if (sh.length) { const g = el('optgroup', { label: 'Shared (everyone sees these)' }); for (const id of sh) g.append(el('option', { textContent: String(SHARED[id].name || id), value: 'sh:' + id })); ps.append(g); }
    const lk = Object.keys(L); if (lk.length) { const g = el('optgroup', { label: 'Only on this device' }); for (const k of lk) g.append(el('option', { textContent: k, value: 'lo:' + k })); ps.append(g); }
    if ([...ps.options].some(o => o.value === keep)) ps.value = keep; };
  UI.refreshPresets = refresh;
  const D0 = defaults(), clean = s => { const o = {}; if (s && typeof s === 'object') for (const k in D0) if (k in s && typeof s[k] === typeof D0[k]) o[k] = s[k]; return o; };
  let picked = ''; refresh();
  ps.onchange = () => { const v = ps.value; if (!v) return; picked = v; let d;
    if (v === '__stock') d = D0; else if (v.startsWith('sh:')) d = { ...D0, ...clean((SHARED[v.slice(3)] || {}).settings) }; else d = { ...D0, ...clean(store.get('orchardPresets', {})[v.slice(3)]) };
    for (const k in d) setS(k, d[k], true); for (const f of UI.onChange) f('*'); };
  const nm = el('input', { type: 'text', placeholder: 'preset name', style: 'width:110px' }); nm.onkeydown = e => e.stopPropagation();
  const save = el('button', { textContent: 'Save' }); save.onclick = async () => { const n = nm.value.trim().slice(0, 40); if (!n) { nm.focus(); return; }
    const id = n.toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || 'preset';
    if (SDB && SHARE_OK) { save.disabled = true; try { await SDB.collection('presets').doc(id).set({ name: n, settings: { ...S }, at: Date.now() }); picked = 'sh:' + id; nm.value = ''; note.textContent = 'Saved "' + n + '" to the shared presets.'; }
      catch (e) { if (e && e.code === 'invalid_argument') SHARE_OK = false; const L = store.get('orchardPresets', {}); L[n] = { ...S }; store.set('orchardPresets', L); picked = 'lo:' + n; nm.value = '';
        note.textContent = SHARE_OK ? 'Could not reach the shared presets just now; saved on this device only.' : 'You can load shared presets but not add to them (the owner has to give you edit access). Saved on this device only.'; }
      save.disabled = false; refresh(); ps.value = picked; return; }
    const L = store.get('orchardPresets', {}); L[n] = { ...S }; store.set('orchardPresets', L); picked = 'lo:' + n; nm.value = ''; refresh(); ps.value = picked; note.textContent = 'Saved "' + n + '" on this device only.'; };
  const del = el('button', { textContent: 'Delete' }); del.title = 'Delete the preset picked in the list'; del.onclick = async () => {
    if (picked.startsWith('sh:') && SDB) { try { await SDB.collection('presets').doc(picked.slice(3)).delete(); note.textContent = 'Deleted from the shared presets.'; } catch (e) { note.textContent = 'Could not delete it: you need edit access to change the shared presets.'; } }
    else if (picked.startsWith('lo:')) { const L = store.get('orchardPresets', {}); delete L[picked.slice(3)]; store.set('orchardPresets', L); note.textContent = 'Deleted.'; }
    picked = ''; refresh(); };
  note.textContent = SDB ? 'Presets you save are shared with everyone who opens this link.' : 'Connecting to the shared presets…';
  UI.presetNote = note;
  /* ---- getting back to normal: what's changed, your own saved setup, and factory settings. Each reset needs a second click within 4 s. ---- */
  const rsRow = el('div', { style: 'display:flex;gap:4px;flex-wrap:wrap;margin:3px 0 4px' }), F = defaults(), lab = {};
  for (const [, items] of PANEL) for (const it of items) { if (Array.isArray(it)) lab[it[0]] = it[1]; else if (it.sel) lab[it.sel] = it.label; else if (it.chk) lab[it.chk] = it.label; }
  const changed = (base) => Object.keys(F).filter(k => JSON.stringify(S[k]) !== JSON.stringify(base[k] ?? F[k]));
  const apply = (base) => { const out = {}; for (const k of Object.keys(S)) out[k] = S[k]; for (const k of Object.keys(F)) out[k] = base[k] ?? F[k]; store.set('orchardSettings', out); location.reload(); };
  const twice = (b, text, go) => { let armed = 0; b.onclick = () => { if (Date.now() - armed < 4000) { go(); return; } armed = Date.now(); const t = b.textContent; b.textContent = 'Click again to confirm'; setTimeout(() => { b.textContent = t; }, 4000); }; };
  const bWhat = el('button', { textContent: 'What did I change?' }); bWhat.title = 'List every setting that is different from the factory settings';
  bWhat.onclick = () => { const c = changed({}); note.textContent = c.length ? 'Changed from factory (' + c.length + '): ' + c.map(k => (lab[k] || k) + ' = ' + (typeof S[k] === 'number' ? +S[k].toFixed(2) : S[k]) + ' (was ' + F[k] + ')').join(' · ') : 'Everything is at the factory settings.'; };
  const bMine = el('button', { textContent: 'Save as my normal' }); bMine.title = 'Remember how everything is set right now, so you can always come back to it';
  twice(bMine, '', () => { store.set('orchardMyNormal', { ...S }); bMine.textContent = 'Saved as your normal'; note.textContent = 'Saved. "Back to my normal" returns every setting to how it is now.'; });
  const bBack = el('button', { textContent: 'Back to my normal' }); bBack.title = 'Put every setting back the way you saved it with "Save as my normal" (factory settings if you never saved one)';
  twice(bBack, '', () => apply(store.get('orchardMyNormal', {})));
  const bFac = el('button', { textContent: 'Factory reset' }); bFac.title = 'Put every setting back to how the game came';
  twice(bFac, '', () => apply({}));
  rsRow.append(bWhat, bMine, bBack, bFac);
  pr.append(ps, nm, save, del); bd.append(pr, rsRow, note); pr.dataset.done = 1; bd.append(el('div', { style: 'color:#888;font-size:11px;margin:0 0 4px', textContent: 'Drag sliders; double-click one for its default; click a number to type it. Tab hides this panel.' }));
  const D = defaults();
  /* find a setting: type part of its name, only matching ones show (their sections open) */
  const find = el('input', { type: 'search', placeholder: 'Find a setting… (e.g. rain, lamp, tilt)', style: 'width:100%;box-sizing:border-box;margin:2px 0 6px;padding:4px 6px' }); find.onkeydown = e => e.stopPropagation(); bd.append(find);
  find.oninput = () => { const q = find.value.trim().toLowerCase(); for (const sec of bd.querySelectorAll('.sec')) { let any = false; for (const r of sec.querySelectorAll('.it')) { const hit = !q || r.textContent.toLowerCase().includes(q) || (sec.querySelector('h4').textContent.toLowerCase().includes(q)); r.style.display = hit ? '' : 'none'; any = any || hit; }
      sec.style.display = !q || any ? '' : 'none'; if (q && any) sec.classList.remove('shut'); else if (!q) sec.classList.toggle('shut', shut[sec.querySelector('h4').textContent] !== false); }
    for (const g of bd.querySelectorAll('.grp')) g.style.display = q ? 'none' : ''; };
  /* the sections, sorted into groups */
  const GROUPS = [['Graphics', ['Graphics', 'Sun']], ['Slow computer', ['Low-spec computer']], ['World', ['Time and weather', 'Lights', 'Look', 'Ground']], ['Camera', ['Camera']], ['People', ['Family Portrait', 'Looks', 'Flashlight (on foot, F)', 'Zombies']],
    ['Places and sets', ['Warehouse', 'Heavy haul', 'Test lanes', 'Rally', 'Plane']], ['Sound', ['Sound']], ['Truck', ['Engine and drive', 'Brakes', 'Steering', 'Tyres and wheels', 'Suspension', 'Weight', 'Cab', 'Cargo', 'Trailer', 'Backhoe']], ['System', ['Debug']]];
  const order = [], seen = new Set(); for (const [g, names] of GROUPS) for (const n of names) { const e = PANEL.find(x => x[0] === n); if (e) { order.push([g, e]); seen.add(n); } }
  for (const e of PANEL) if (!seen.has(e[0])) order.push(['Other', e]);
  let lastG = null;
  for (const [grp, [name, items]] of order) { if (grp !== lastG) { lastG = grp; bd.append(el('div', { className: 'grp', textContent: grp.toUpperCase(), style: 'margin:12px 0 2px;font:700 11px monospace;letter-spacing:.14em;color:#9ab;border-bottom:1px solid #345;padding-bottom:2px' })); }
    const sec = el('div', { className: 'sec' + (shut[name] !== false ? ' shut' : '') }), h = el('h4', { textContent: name }); sec.append(h);
    const hc = SEC_COL[name]; if (hc) { h.style.cssText = `font-size:14px;color:#111;background:${hc};padding:4px 8px;border-radius:4px;margin:8px 0 3px`; sec.style.borderLeft = `3px solid ${hc}`; sec.style.paddingLeft = '6px'; }
    h.onclick = () => { sec.classList.toggle('shut'); shut[name] = sec.classList.contains('shut'); store.set('shut', shut); };
    for (const it of items) {
      if (Array.isArray(it)) { const [k, label, def = 100, min = 0, max = 500, step = 1] = it; const s = sliderRow(label, () => S[k], v => setS(k, v), min, max, step, ['raceTrackW','raceBaseL','raceHullGrip','raceTrip','raceTumble'].includes(k) ? (v => Number(v).toFixed(2)) : step < 1 ? (v => { const h = Math.floor(v), m = Math.round((v - h) * 60); return h + ':' + String(m).padStart(2, '0'); }) : null, DESC[k]); s.r.addEventListener('reset', () => { setS(k, D[k]); s.show(D[k]); }); UI.inputs[k] = s.show; s.r.classList.add('it'); sec.append(s.r); }
      else if (it.sel) { const r = el('div', { className: 'it' }), s = el('select'); for (const o of it.opts) s.append(el('option', { textContent: o, value: o })); s.value = S[it.sel]; s.onchange = () => { setS(it.sel, s.value); if (it.fn) it.fn(s.value); };
        UI.inputs[it.sel] = v => s.value = v; r.append(el('label', { textContent: it.label }), s, el('span')); if (DESC[it.sel]) r.append(el('div', { className: 'ds', textContent: DESC[it.sel] })); sec.append(r); }
      else if (it.chk) { const r = el('label', { className: 'it ck' }), c = el('input', { type: 'checkbox', checked: !!S[it.chk] }); c.onchange = () => { setS(it.chk, c.checked); if (it.fn) it.fn(c.checked); }; UI.inputs[it.chk] = v => c.checked = !!v; r.append(c, ' ' + it.label); if (DESC[it.chk]) r.append(el('div', { className: 'ds', textContent: DESC[it.chk] })); sec.append(r); }
      else if (it.btn) { const r = el('div', { className: 'it bt' }), b = el('button', { textContent: it.btn }); b.onclick = it.fn; r.append(b); sec.append(r); }
      else if (it.note) { const r = el('div', { className: 'it', id: it.note, textContent: 'THIS ROOM sliders: walk into a room of either apartment; they follow the room you are in' }); r.style.cssText = 'color:#ffd27a;padding:4px 0'; sec.append(r); } }
    bd.append(sec); }
  /* controls */
  const sec = el('div', { className: 'sec' + (shut.Controls !== false ? ' shut' : '') }), h = el('h4', { textContent: 'Controls' }); sec.append(h);
  h.onclick = () => { sec.classList.toggle('shut'); shut.Controls = sec.classList.contains('shut'); store.set('shut', shut); };
  for (const a of ACTIONS) { const r = el('div', { className: 'it ctl' }), kb = el('button', { className: 'key' }), pb = el('button', { className: 'key' });
    const show = () => { kb.textContent = (BIND.keys[a.id] || []).map(k => k.replace(/^Key|^Digit/, '')).join(' / ') || '—'; pb.textContent = (BIND.pad[a.id] || []).map(padName).join(' / ') || '—'; };
    kb.onclick = () => { kb.classList.add('wait'); kb.textContent = 'press a key…'; REMAP = { id: a.id, kind: 'key', done: () => { kb.classList.remove('wait'); show(); } }; };
    pb.onclick = () => { pb.classList.add('wait'); pb.textContent = 'press a button…'; REMAP = { id: a.id, kind: 'pad', done: () => { pb.classList.remove('wait'); show(); } }; };
    show(); r.append(el('label', { textContent: a.label }), kb, pb); sec.append(r); }
  const rr = el('div', { className: 'row' }), rb = el('button', { textContent: 'Default controls' }); rb.onclick = () => { BIND = JSON.parse(JSON.stringify(DEFAULT_BIND)); store.set('orchardBind', BIND); buildPanelAgain(); };
  rr.append(rb); sec.append(rr, el('div', { style: 'color:#888;font-size:11px', textContent: 'Click a box to bind it (Esc clears). Each action can have several keys and buttons: binding adds one; bind it again to replace.' })); bd.append(sec); }
function buildPanelAgain() { UI.dev.remove(); UI.inputs = {}; buildPanel(); }

/* the box inspector: everything about one box */
let BOXPANEL = null;
function openBox(c) { if (BOXPANEL) BOXPANEL.p.remove(); SELECTED = c; if (!c) { BOXPANEL = null; return; }
  const P = makePanel('Box: ' + CARGO_TYPES[c.type].name, Math.max(12, innerWidth - 400), Math.round(innerHeight * .42), 'box'); BOXPANEL = P; const bd = P.bd;
  const close = el('button', { textContent: '×', title: 'Close' }); close.onclick = () => openBox(null); P.p.querySelector('.hd').append(close);
  const upd = () => { setCargo(c); P.p.querySelector('.hd b').textContent = 'Box: ' + CARGO_TYPES[c.type].name; };
  const tr = el('div', { className: 'it' }), ts = el('select'); for (const k of Object.keys(CARGO_TYPES)) ts.append(el('option', { textContent: CARGO_TYPES[k].name, value: k })); ts.value = c.type;
  ts.onchange = () => { c.type = ts.value; upd(); }; tr.append(el('label', { textContent: 'Kind (art)' }), ts, el('span'), el('div', { className: 'ds', textContent: 'Which picture is drawn on the box. Only the look changes.' })); bd.append(tr);
  const add = (label, get, set, min, max, step, fmt) => { const s = sliderRow(label, get, v => { set(v); upd(); }, min, max, step, fmt, BOXDESC[label]); bd.append(s.r); return s; };
  add('Weight kg', () => c.kg, v => c.kg = Math.max(.5, v), 1, 2000, 1);
  for (const [i, ax] of ['Length m', 'Height m', 'Width m'].entries()) add(ax, () => c.size[i], v => c.size[i] = v, .1, 3, .05, v => (+v).toFixed(2));
  const fr = el('div', { className: 'it' }), fs = el('select'); for (const k of Object.keys(FRICTION_TYPES)) fs.append(el('option', { textContent: k, value: k })); fs.value = c.fType;
  fs.onchange = () => { c.fType = fs.value; upd(); }; fr.append(el('label', { textContent: 'Friction type' }), fs, el('span'), el('div', { className: 'ds', textContent: 'What the box is made of, which sets its basic grip: ice slides, rubber sticks, glue barely moves.' })); bd.append(fr);
  add('Friction', () => c.friction, v => c.friction = v, 0, 500);
  add('Bounciness', () => c.bounce, v => c.bounce = v, 0, 500);
  add('Slide damping', () => c.slideDamp, v => c.slideDamp = v, 0, 500);
  add('Spin damping', () => c.spinDamp, v => c.spinDamp = v, 0, 500);
  add('Fragility', () => c.fragility, v => c.fragility = v, 0, 500);
  const info = el('div', { style: 'margin:4px 0;color:#b8b2a4' }); bd.append(info); BOXPANEL.info = info;
  const row = el('div', { className: 'row' });
  const b = (t, f) => { const x = el('button', { textContent: t }); x.onclick = f; row.append(x); };
  b('Repair', () => { c.damage = 0; }); b('Copy', () => { const n = makeCargo(c.type, V.add(c.body.x, [0, c.size[1] + .2, 0]), 0, { size: c.size.slice(), kg: c.kg, fType: c.fType }); Object.assign(n, { friction: c.friction, bounce: c.bounce, slideDamp: c.slideDamp, spinDamp: c.spinDamp, fragility: c.fragility, state: c.state }); setCargo(n); });
  b('Same for every box', () => { for (const o of CARGO) if (o !== c) { Object.assign(o, { friction: c.friction, bounce: c.bounce, slideDamp: c.slideDamp, spinDamp: c.spinDamp, fragility: c.fragility, fType: c.fType }); setCargo(o); } });
  b('Same for this kind', () => { for (const o of CARGO) if (o !== c && o.type === c.type) { Object.assign(o, { kg: c.kg, size: c.size.slice(), friction: c.friction, bounce: c.bounce, slideDamp: c.slideDamp, spinDamp: c.spinDamp, fragility: c.fragility, fType: c.fType }); setCargo(o); } });
  b('Delete', () => { CARGO.splice(CARGO.indexOf(c), 1); openBox(null); });
  bd.append(row); }

/* controls */
/* the truck's own parts get big coloured headings so they're easy to find */
const SEC_COL = { 'Engine and drive': '#f08a3c', 'Brakes': '#e8504a', 'Steering': '#5ab0f0', 'Tyres and wheels': '#e8d24a', 'Suspension': '#9a7af0', 'Weight': '#7ad08a', 'Time and weather': '#8ad8e8', 'Rally': '#f0a8d0', 'Looks': '#7ae0c8' };
const ACTIONS = [{ id: 'throttle', label: 'Throttle' }, { id: 'brake', label: 'Brake / reverse' }, { id: 'left', label: 'Steer left' }, { id: 'right', label: 'Steer right' }, { id: 'hand', label: 'Handbrake' }, { id: 'park', label: 'Park' },
  { id: 'mode', label: 'Next drive mode' }, { id: 'lockF', label: 'Lock front diff' }, { id: 'lockR', label: 'Lock rear diff' }, { id: 'gearUp', label: 'Gear up (manual)' }, { id: 'gearDown', label: 'Gear down (manual)' },
  { id: 'load', label: 'Load / unload · backhoe: get in, turn the seat' }, { id: 'hitch', label: 'Hitch trailer · backhoe: get out' }, { id: 'switchVeh', label: 'Switch vehicle (truck → backhoe → plane)' }, { id: 'legs', label: 'Backhoe stabiliser legs' }, { id: 'lights', label: 'Headlights' }, { id: 'wipers', label: 'Wipers (auto, on, off)' }, { id: 'camera', label: 'Next camera / level' }, { id: 'camL', label: 'Camera orbit left' }, { id: 'camR', label: 'Camera orbit right' }, { id: 'camU', label: 'Camera higher' }, { id: 'camD', label: 'Camera lower' }, { id: 'map', label: 'Map' },
  { id: 'reset', label: 'Right the truck' }, { id: 'laneReset', label: 'Restart test lane' }, { id: 'telemetry', label: 'Telemetry window' }, { id: 'lookBack', label: 'Look behind (hold)' }, { id: 'panel', label: 'Show / hide panel' }, { id: 'pause', label: 'Pause' }];
const DEFAULT_BIND = { keys: { throttle: ['KeyW', 'ArrowUp'], brake: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], hand: ['Space'], park: ['KeyQ'], mode: ['KeyG'], lockF: ['KeyJ'], lockR: ['KeyK'],
  gearUp: ['KeyX'], gearDown: ['KeyZ'], load: ['KeyE'], hitch: ['KeyT'], switchVeh: ['KeyY'], legs: ['KeyF'], lights: ['KeyL'], wipers: ['KeyV'], camera: ['KeyC'], camL: [], camR: [], camU: [], camD: [], map: ['KeyM'], reset: ['KeyR'], laneReset: ['KeyB'], telemetry: ['KeyY'], panel: ['Tab'], pause: ['KeyP'] },
  pad: { throttle: ['b7'], brake: ['b6'], left: ['a0-'], right: ['a0+'], hand: ['b0'], park: ['b10'], mode: ['b5'], lockF: ['b14'], lockR: ['b15'], gearUp: [], gearDown: [], load: ['b2'], hitch: ['b4'], switchVeh: ['b1'], legs: ['b3'], lights: ['b12'], wipers: [], camera: ['b3'], camL: ['a2-'], camR: ['a2+'], camU: ['a3-'], camD: ['a3+'], map: ['b13'], lookBack: ['b11'], reset: ['b8', 'b16', 'b17'], laneReset: [], telemetry: [], panel: ['b9'], pause: [] } };
let BIND = store.get('orchardBind', null) || JSON.parse(JSON.stringify(DEFAULT_BIND));
/* controls saved before an action existed get its default */
for (const kind of ['keys', 'pad']) { BIND[kind] = BIND[kind] || {}; for (const a in DEFAULT_BIND[kind]) if (!BIND[kind][a]) BIND[kind][a] = DEFAULT_BIND[kind][a].slice(); }
/* Circle (button 1) now switches vehicles; the hitch moved to L1 (button 4) */
if (!store.get('orchardBindV2', false)) { const P = BIND.pad; if ((P.hitch || []).includes('b1')) P.hitch = ['b4']; P.laneReset = (P.laneReset || []).filter(b => b !== 'b4'); for (const a in P) if (a !== 'switchVeh') P[a] = P[a].filter(b => b !== 'b1'); P.switchVeh = ['b1']; store.set('orchardBindV2', true); }
/* R3 (button 11) is held to look behind; the camera view moves to Triangle only */
if (!store.get('orchardBindV4', false)) { const P = BIND.pad; P.camera = (P.camera || []).filter(b => b !== 'b11'); if (!P.camera.length) P.camera = ['b3']; P.lookBack = ['b11']; store.set('orchardBindV4', true); }
/* the touchpad (centre) button also rights the truck */
if (!store.get('orchardBindV3', false)) { BIND.pad.reset = BIND.pad.reset || []; if (!BIND.pad.reset.includes('b17')) BIND.pad.reset.push('b17'); store.set('orchardBindV3', true); }
/* R3 is button 11 (an earlier version used 10, the left stick) */
if (BIND.pad.camera) BIND.pad.camera = BIND.pad.camera.filter(b => b !== 'b10');
/* R3 only looks behind (nothing else on it, and it no longer changes the camera); the PlayStation button and the touchpad put the truck back on its wheels */
if (!store.get('orchardBindV5', false)) { const P = BIND.pad; for (const a in P) if (a !== 'lookBack') P[a] = (P[a] || []).filter(b => b !== 'b11'); P.lookBack = ['b11']; if (!(P.camera || []).length) P.camera = ['b3'];
  P.reset = P.reset || []; for (const b of ['b16', 'b17']) if (!P.reset.includes(b)) P.reset.push(b); store.set('orchardBindV5', true); } let REMAP = null;
const padName = s => s[0] === 'b' ? 'Btn ' + s.slice(1) : 'Stick ' + s.slice(1);

/* the HUD, messages, name tags, the map */
function buildHud() { const U = document.getElementById('ui');
  U.append(el('div', { id: 'hud' }), el('div', { id: 'job' }), el('div', { id: 'msg' }), el('div', { id: 'tags' }));
  const m = el('div', { id: 'map' }); m.append(el('canvas', { id: 'mapc', width: 512, height: 512 })); m.onclick = () => m.style.display = 'none'; U.append(m); }
let MSG_T = 0; function say(html, sec = 3) { const m = document.getElementById('msg'); m.innerHTML = html; m.style.display = 'block'; MSG_T = sec; }
function drawMap() { const c = document.getElementById('mapc'), g = c.getContext('2d'), N = 512, cached = drawMap.img, img = cached || g.createImageData(N, N); drawMap.img = img;
  if (!cached) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = -MAP.half + (i + .5) * MAP.size / N, z = -MAP.half + (j + .5) * MAP.size / N, h = groundH(x, z), t = groundType(x, z), sh = groundH(x - 2, z - 2) - h;
    let col = t === 4 ? [30, 38, 26] : t === 1 ? [120, 98, 70] : t === 2 ? [70, 52, 34] : t === 3 ? [60, 80, 110] : t === 5 ? [90, 88, 84] : [70, 80, 48]; const k = clamp(.75 + h / 120 + sh * .25, .4, 1.4);
    const o = (j * N + i) * 4; img.data[o] = col[0] * k; img.data[o + 1] = col[1] * k; img.data[o + 2] = col[2] * k; img.data[o + 3] = 255; }
  g.putImageData(img, 0, 0); const s = N / MAP.size, px = p => [(p[0] + MAP.half) * s, (p[1] + MAP.half) * s];
  g.fillStyle = 'rgba(10,14,8,.55)'; for (const T of TREES) if (T.kind === 'apple') { const [a, b] = px([T.x, T.z]); g.fillRect(a, b, 1, 1); }
  g.font = '10px monospace'; g.textAlign = 'center';
  for (const P of PLACES) { const [a, b] = px(P.at); g.fillStyle = '#ffd070'; g.fillRect(a - 2, b - 2, 5, 5); g.fillStyle = '#f0e6cc'; g.fillText(P.name, a, b - 5); }
  const job = JOB.cur; if (job) { const P = PLACES.find(p => p.id === (job.loaded ? job.to : job.from)); const [a, b] = px(P.at); g.strokeStyle = '#ff6a3a'; g.lineWidth = 2; g.beginPath(); g.arc(a, b, 8, 0, 7); g.stroke(); }
  /* on foot, you're the white arrow and the truck is a grey one where you left it */
  if (DRIVE.foot && FOOT.me) { const m = FOOT.me, [a, b] = px([m.x, m.z]), f = [Math.cos(m.dir), 0, Math.sin(m.dir)]; g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 1; g.beginPath(); g.moveTo(a + f[0] * 8, b + f[2] * 8); g.lineTo(a - f[2] * 4 - f[0] * 4, b + f[0] * 4 - f[2] * 4); g.lineTo(a + f[2] * 4 - f[0] * 4, b - f[0] * 4 - f[2] * 4); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#f0e6cc'; g.fillText('you', a, b - 9); }
  const t = TRUCK.body.x, [a, b] = px([t[0], t[2]]), f = TRUCK.body.dirW([1, 0, 0]); g.fillStyle = DRIVE.foot ? '#8a8a84' : '#fff'; g.beginPath(); g.moveTo(a + f[0] * 7, b + f[2] * 7); g.lineTo(a - f[2] * 4 - f[0] * 3, b + f[0] * 4 - f[2] * 3); g.lineTo(a + f[2] * 4 - f[0] * 3, b - f[0] * 4 - f[2] * 3); g.fill();
  if (TRAILER.body) { const [c2, d2] = px([TRAILER.body.x[0], TRAILER.body.x[2]]); g.fillStyle = '#c8a060'; g.fillRect(c2 - 2, d2 - 2, 4, 4); } }

/* while the map is open it keeps up with you */
setInterval(() => { const m = document.getElementById('map'); if (m && m.style.display === 'block') try { drawMap(); } catch (e) {} }, 250);
/* the how-to-play window, top right; close it with ×, bring it back with ? */
function buildHelp() { const P = makePanel('How to play', Math.max(12, innerWidth - 400), 12, 'help'), bd = P.bd; UI.help = P.p; bd.classList.add('help');
  const k = id => (BIND.keys[id] || []).map(c => '<kbd>' + c.replace(/^Key|^Digit|^Arrow/, '') + '</kbd>').join(' ') || '—';
  bd.innerHTML = `
  <h5>The job</h5><ul>
  <li>The arrow at the top points to where to go, with the distance. <kbd>M</kbd> shows the map.</li>
  <li>Drive to the pickup and press ${k('load')} near it. The load goes into the bed, then the trailer if it is hitched.</li>
  <li>Drive it to the drop-off and press ${k('load')} again to deliver. A new job comes after.</li></ul>
  <h5>Rules</h5><ul>
  <li>The boxes ride loose. Brake hard and they slide forward; turn hard or tip and they slide off the side.</li>
  <li>Hard knocks damage boxes. Fragile things (cider jugs, the stove, the fridge) break easiest.</li>
  <li>Only boxes you bring count. Broken ones do not count; ones left behind are lost.</li>
  <li>If a box falls off, stop beside it and press ${k('load')} to put it back.</li>
  <li>The farther from the farmhouse, the rougher the ground. The forest is over the hill, to the north.</li></ul>
  <h5>Keyboard and mouse</h5><ul>
  <li>${k('throttle')} throttle. Tap it for a gentle crawl; hold it to build up.</li>
  <li>${k('brake')} brake. Hold it when stopped to reverse.</li>
  <li>${k('left')} / ${k('right')} steer · ${k('hand')} handbrake · ${k('park')} park (the wheels lock; the throttle just revs)</li>
  <li>${k('mode')} drive mode (2WD, 4H, 4L, AWD) · ${k('lockF')} lock front diff · ${k('lockR')} lock rear diff</li>
  <li>${k('hitch')} hitch or unhitch the trailer: back up until the hitch is close to its tongue.</li>
  <li>${k('wipers')} wipers (auto, on, off) · ${k('lights')} headlights · ${k('camera')} camera view · ${k('map')} map · ${k('reset')} put the truck back on its wheels · ${k('pause')} pause</li>
  <li>${k('laneReset')} restart the test lane · ${k('telemetry')} suspension telemetry</li>
  <li>${k('panel')} show or hide the settings panel.</li>
  <li>Mouse: drag to look around the truck, scroll to zoom, click a box to open its settings.</li></ul>
  <h5>Controller</h5><ul>
  <li>Right trigger throttle · left trigger brake and reverse · left stick steer · A handbrake</li>
  <li>Right stick: swing the camera around and up or down. Click it (R3) to change the camera view. Click the left stick (L3) to park.</li>
  <li>X load or unload · B hitch · RB drive mode · LB restart the test lane · Back put the truck back on its wheels · Start settings panel · d-pad up lights, down map</li>
  <li>Change any button in the settings panel, under Controls.</li></ul>
  <h5>Test lot</h5><ul>
  <li>A flat concrete lot east of the farmhouse with three lanes: 1 full-width bumps, 2 bumps under one side at a time, 3 random bumps. Each set of bumps is taller than the last; the red bands on the posts count the sets.</li>
  <li>Settings panel, Test lanes: jump to the start of any lane. ${k('laneReset')} puts you back at the start of the last one. ${k('telemetry')} shows the suspension telemetry.</li>
  <li>The two men under the street lamp will ride along: stop beside them and press ${k('load')}. Press it again when stopped to let them out; near the lamp they go back to their spot.</li></ul>
  <h5>Night</h5><ul>
  <li>After dark, zombies crowd the fences round the delivery places. The farmhands inside shoot at them. The gates open for your truck; zombies can't get in, and can't hurt you. Drive into them and they go flying.</li></ul>
  <h5>Driving from the cab</h5><ul>
  <li>Press ${k('camera')} until it says cab. You look out through the glass: raindrops gather on it and the wipers clear them. Drag to look around.</li></ul>
  <h5>Day, night and weather</h5><ul>
  <li>Time passes: a whole day takes 20 minutes. Set the hour, the day length and the weather under Time and weather.</li>
  <li>Headlights come on at dusk; the light key turns them on or off yourself.</li></ul>
  <h5>Lift, ride height and travel</h5><ul>
  <li><b>Lift</b>: a lift kit, spacers between the axles and the body. The truck sits taller, and the suspension works exactly as before.</li>
  <li><b>Ride height</b>: where the springs hold the body. Higher sits taller too, but the wheels have less room left to drop into holes.</li>
  <li><b>Travel</b>: how far each wheel can move up and down before it hits the stops. More keeps the tyres on rough ground. It does not change the height.</li>
  <li>Bigger wheels also raise the truck.</li></ul>
  <h5>Tips</h5><ul>
  <li>For steep or rough ground: 4L, lock the diffs, and go slow.</li>
  <li>Donuts: switch to 2WD (${k('mode')}), lock the rear diff (${k('lockR')}), steer all the way and floor it. More Power or less Grip while sliding makes it easier.</li>
  <li>Drifts: turn in, then tap the handbrake (${k('hand')}) or floor it in 2WD to kick the back out; steer into the slide to hold it.</li>
  <li>Power goes up to 1500. Most percentage settings use 100 as stock. Double-click a slider to reset it; click its number to type one.</li>
  <li>Save a setup with Save, at the top of the settings panel.</li></ul>`;
  const btn = el('button', { id: 'helpbtn', textContent: '?', title: 'How to play' }); document.getElementById('ui').append(btn);
  const x = el('button', { textContent: '×', title: 'Close' }); P.p.querySelector('.hd').append(x);
  const show = on => { P.p.style.display = on ? '' : 'none'; btn.style.display = on ? 'none' : 'block'; store.set('helpOpen', on); };
  x.onclick = () => show(false); btn.onclick = () => show(true); show(store.get('helpOpen', true)); }

/* the shared presets live in the artifact's database; outside claude.ai (or signed out) only this device's presets work */
let SHARED = {}, SDB = null, SHARE_OK = true;
function connectShared() { if (!(window.claude && claude.use)) { if (UI.presetNote) UI.presetNote.textContent = 'Shared presets only work on the claude.ai link. Presets save on this device.'; return; }
  const t = setTimeout(() => { if (!SDB && UI.presetNote) UI.presetNote.textContent = 'Shared presets can\'t be reached right now. Presets save on this device.'; }, 10000);
  claude.use('db').then(db => { if (!db) { clearTimeout(t); if (UI.presetNote) UI.presetNote.textContent = 'Shared presets need you signed in to claude.ai. Presets save on this device.'; return; }
    SDB = db; db.collection('presets').onSnapshot(s => { clearTimeout(t); SHARED = {}; for (const d of s.docs) { const v = d.data(); if (v && typeof v === 'object') SHARED[d.id] = v; } if (UI.refreshPresets) UI.refreshPresets();
      if (UI.presetNote && UI.presetNote.textContent.startsWith('Connecting')) UI.presetNote.textContent = 'Presets you save are shared with everyone who opens this link.'; },
      e => { clearTimeout(t); if (UI.presetNote) UI.presetNote.textContent = 'Shared presets stopped updating. Reload to reconnect.'; }); }).catch(() => {}); }

/* suspension telemetry: each wheel's travel (0 = hanging, 100 = on the bump stops) and its trace, contact lights, pitch, roll, speed, vertical g */
const TEL = { n: 360, i: 0, tp: [0, 1, 2, 3].map(() => new Float32Array(360)), g: new Float32Array(360), vy: 0, gNow: 1, acc: 0 };
function buildTelemetry() { const P = makePanel('Suspension telemetry', Math.max(12, innerWidth - 400), Math.max(12, innerHeight - 360), 'tel'); UI.tel = P.p;
  const x = el('button', { textContent: '×', title: 'Close' }); x.onclick = () => toggleTelemetry(false); P.p.querySelector('.hd').append(x);
  const cv = el('canvas', { width: 360, height: 250, style: 'width:100%;display:block' }); P.bd.append(cv, el('div', { className: 'ds', textContent: 'Bars: how far each wheel is pushed up (0 hanging, 100 on the bump stops); arrow = moving up (compression) or down (rebound). Green dot: tyre touching. Lines: the last 6 seconds.' }));
  UI.telCv = cv; P.p.style.display = store.get('telOpen', false) ? '' : 'none'; }
function toggleTelemetry(on) { if (on === undefined) on = UI.tel.style.display === 'none'; UI.tel.style.display = on ? '' : 'none'; store.set('telOpen', on); }
function updateTelemetry(dt) { if (!UI.tel) return; const T = TRUCK, B = T.body;
  const vy = B.v[1]; TEL.gNow = TEL.gNow * .8 + (((vy - TEL.vy) / Math.max(dt, 1e-3)) / 9.81 + 1) * .2; TEL.vy = vy;
  TEL.acc += dt; while (TEL.acc > 1 / 60) { TEL.acc -= 1 / 60; TEL.i = (TEL.i + 1) % TEL.n; T.wheels.forEach((w, k) => TEL.tp[k][TEL.i] = w.contact ? w.tp : -.05); TEL.g[TEL.i] = TEL.gNow; }
  if (UI.tel.style.display === 'none') return; const c = UI.telCv, g = c.getContext('2d'), W = c.width; g.fillStyle = '#101216'; g.fillRect(0, 0, W, c.height); g.font = '11px ui-monospace,monospace';
  const names = ['Front left', 'Front right', 'Rear left', 'Rear right'], order = [1, 0, 3, 2], cols = ['#7ac8ff', '#ffb35a', '#8ae07a', '#e07ab8'];
  /* the wheels as a top view of the truck: front at the top */
  order.forEach((k, j) => { const w = T.wheels[k], bx = 8 + (j % 2) * 92, by = 6 + Math.floor(j / 2) * 64, tp = clamp(w.tp || 0, 0, 1.2);
    g.fillStyle = '#c8c2b4'; g.fillText(names[j], bx, by + 10); g.fillStyle = '#2a2c33'; g.fillRect(bx, by + 16, 70, 12); g.fillStyle = tp > 1 ? '#e04030' : cols[k]; g.fillRect(bx, by + 16, 70 * Math.min(1, tp), 12);
    g.fillStyle = w.contact ? '#40e060' : '#503030'; g.beginPath(); g.arc(bx + 80, by + 22, 5, 0, 7); g.fill();
    const cvv = w.cv || 0; g.fillStyle = '#f0e6cc'; g.fillText(Math.round(tp * 100) + (Math.abs(cvv) > .05 ? (cvv > 0 ? ' ▲ comp' : ' ▼ reb') : ''), bx, by + 42); });
  /* pitch, roll, speed, g */
  const f = B.dirW([1, 0, 0]), r = B.dirW([0, 0, 1]), pitch = Math.asin(clamp(f[1], -1, 1)) * 180 / Math.PI, roll = Math.asin(clamp(r[1], -1, 1)) * 180 / Math.PI;
  const x0 = 200; g.fillStyle = '#c8c2b4'; g.fillText('Pitch ' + pitch.toFixed(1) + '°' + (pitch > .3 ? ' nose up' : pitch < -.3 ? ' nose down' : ''), x0, 16); g.fillText('Roll  ' + roll.toFixed(1) + '°' + (roll > .3 ? ' right side up' : roll < -.3 ? ' left side up' : ''), x0, 32);
  g.fillText('Speed ' + (Math.abs(T.speed) * 3.6).toFixed(1) + ' km/h', x0, 48); g.fillText('Vertical ' + TEL.gNow.toFixed(2) + ' g', x0, 64);
  /* a little truck from behind, tilting with the roll */
  g.save(); g.translate(x0 + 70, 100); g.rotate(-roll * Math.PI / 180); g.fillStyle = '#d8d2c4'; g.fillRect(-26, -14, 52, 14); g.fillRect(-16, -26, 32, 12); g.fillStyle = '#222'; g.fillRect(-28, 0, 12, 12); g.fillRect(16, 0, 12, 12); g.restore();
  /* traces: wheel travel and vertical g, last 6 s */
  const ty = 130, th = 110; g.strokeStyle = '#2a2c33'; g.strokeRect(6, ty, W - 12, th); g.fillStyle = '#6a665e'; g.fillText('travel', 10, ty + 12); g.fillText('g', W - 18, ty + 12);
  for (let k = 0; k < 4; k++) { g.strokeStyle = cols[k]; g.beginPath(); for (let s = 0; s < TEL.n; s++) { const idx = (TEL.i + 1 + s) % TEL.n, v = TEL.tp[k][idx], X = 6 + s / (TEL.n - 1) * (W - 12), Y = ty + th - 4 - clamp(v, -.05, 1.2) * (th - 20); s ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); }
  g.strokeStyle = '#f0e6cc'; g.setLineDash([3, 3]); g.beginPath(); for (let s = 0; s < TEL.n; s++) { const idx = (TEL.i + 1 + s) % TEL.n, X = 6 + s / (TEL.n - 1) * (W - 12), Y = ty + th / 2 - clamp(TEL.g[idx] - 1, -1.5, 1.5) * (th / 3.2); s ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); g.setLineDash([]); }

/* ---------- each camera keeps its own look: save it, lock it, and that camera always comes back looking that way ---------- */
const CAM_LOOK_KEYS = ['camTiltDeg', 'camYawOff', 'camPan', 'camDutch', 'lensBlur', 'lensFocus', 'letterbox', 'camHeight', 'camDist', 'cabEye', 'fov', 'camLag'];
const camLooks = () => store.get('orchardCamLooks', {});
function camLookSave() { const L = camLooks(), m = S.camMode, v = {}; for (const k of CAM_LOOK_KEYS) if (S[k] !== undefined) v[k] = S[k];
  L[m] = { v, locked: L[m] ? L[m].locked !== false : true }; store.set('orchardCamLooks', L); say('Saved the ' + m + ' camera’s look' + (L[m].locked ? ' · locked: it comes back like this every time you pick ' + m : ''), 3); }
function camLookLock() { const L = camLooks(), m = S.camMode; if (!L[m]) { say('Save a look for the ' + m + ' camera first', 2); return; } L[m].locked = !L[m].locked; store.set('orchardCamLooks', L);
  say(m + ' camera: ' + (L[m].locked ? 'locked · it goes back to its saved look whenever you pick it' : 'unlocked · it keeps whatever you change'), 3); }
function camLookApply(m, force) { const e = camLooks()[m]; if (!e || (!e.locked && !force)) { if (force) say('No saved look for the ' + m + ' camera yet', 2); return; } for (const k in e.v) setS(k, e.v[k]); if (force) say('The ' + m + ' camera’s saved look', 1.5); }
UI.onChange.push((k, v) => { if (k === 'camMode') camLookApply(v); });
setTimeout(() => camLookApply(S.camMode), 0);

/* turn him (or the truck's camera) to face where the sun goes down */
function sunFace() { const az = ((+(S.sunAz ?? S.moonAz ?? 200)) + 90) * Math.PI / 180, dx = Math.sin(az), dz = Math.cos(az);
  if (DRIVE.foot && FOOT.me) { FOOT.me.dir = Math.atan2(dz, dx); FOOT.cy = null; CAM.oyaw = 0; } else { const f = TRUCK.body.dirW([1, 0, 0]); CAM.oyaw = Math.atan2(f[2], f[0]) - Math.atan2(dz, dx); }
  const deg = Math.round(((+(S.sunAz ?? S.moonAz ?? 200)) + 90) % 360); say('The sun sets that way (' + deg + '°) · on the street that\'s ' + (Math.abs(dz) > Math.abs(dx) ? (dz > 0 ? 'up the street, toward the far end' : 'down the street') : (dx < 0 ? 'across the street, behind the buildings opposite his' : 'behind his building')), 4); }
