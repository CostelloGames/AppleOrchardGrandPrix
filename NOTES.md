# Apple Orchard — ideas for later

Nothing here is built yet. These are ideas only.

## Where you live
- A small place for the player to live: a run-down spot in the slums around the corner.
- You can buy new garages as you go.
- Every vehicle you collect shows up parked on your property, Grand Theft Auto style.

## The game loop
- Do jobs around the orchard and earn money. The bigger the delivery, the more it pays. For example, put the truck in 4-low and drag the tractor up onto the trailer.
- Race on the weekends and win money.
- Later, maybe online multiplayer.

## The truck
- The work truck is the rally truck. One truck for everything: work during the week and race on the weekend, with the two guys smoking in the back if you want them.

## Racing
- Built: figure-eight rally course on the west side, with a bridge, crowd, chevrons, start/finish, lap timer and forward/reverse races.
- Built: Ridge sprint, just east of the figure eight (starts by the dig site near the farm strip). Both courses sit side by side so they can be joined into one long course later.
- Later: a tunnel through one of the hills, wide enough for 3–4 cars, with headlights lighting it up.
- Later: more trails branching off the loop, so each layout is a different course, with signs or crowds showing the way for each race.
- One AI driver in a second car, a rally car.
- Everyone races the same car, like Rocket League: races come down to skill, with no engine or power upgrades.
- Upgrades are for looks only: paint, decals, wheels, and a pixel-art engine you see when you pop the hood.

## Looks and sponsors (built)
- Looks panel: 8 body styles, 12 liveries, 20 wheel and tyre styles plus a separate tyre tread, and each piece on its own (flares, grille, bumpers, hood vents, front lamps, roof lights, mud flaps, roll cage, paint, stripes, rust, main sponsor, stickers, number). All cosmetic: no physics changes.
- Sponsors: Costello Tires, Cobra Racing, Bowtie Catering (yours), RADU (the maker), plus made-up ones: Pinebrook Fuel, Marrowfield Oil, Ironhollow Axles, Badgerline Brakes, Voltaro Batteries, Grindel Gearboxes, Copperjack Exhausts, Orchard Cider Co.
- Bowtie Catering sponsors the rally events: the board on the start gate, trackside boards, the sign by the start, the winners' podium, the race intro, the standings board and the results. The logo is redrawn in pixels from the one you sent.
- The AI trucks race in the other liveries.

## Style rules
- Keep the pixel-art look.
- Everything is built in-house. No outside models or assets.
- Requiem stays as the easier-to-see version for your brother.

## On hold
- **Suspension and weight switch.** Raising the weight also stiffens the springs, so the truck never sinks. The idea is a panel switch, off by default, so weight really loads the springs, tuned so normal gravity feels like your rally setup does with gravity turned up.
- **Better-looking dirt.** Pixel "falling sand" for loose dirt, plus layered walls in the hole you dig.

## Performance notes
- **Letterbox saves work (built).** With the letterbox on, only the strip between the bars is drawn: the scene, the lighting pass, rain and particles and the lens blur all skip the rows under the bars. A wide letterbox (100) hides 40 % of the picture and saves about that much of the per-pixel work. Same engine everywhere: driving, the rally, the warehouse.
- **Lens blur** is an extra full-screen pass; its cost grows with the slider (more samples, wider). Letterbox and colour saturation cost almost nothing.
- **Sprites** (the Family Portrait family) are flat cards: cheap. Only the 8 nearest the camera get edge light and lamp shadows (the per-pixel shadow test is the expensive part).
- **Lights**: up to 20 at once, nearest the camera first; each one is worked out for every pixel on screen.
- **Later:** a stress-test button in the warehouse (add people and lights in batches, read the frame rate) to measure the real limits on a given PC.

## Replay studio (built, racing build)
- Every race is recorded as simulation state (replay.js): per truck per frame its pose, velocity, wheels, inputs, progress, finish and knocks. Replays never re-run physics. Finished recordings are frozen.
- Cameras (studio.js) are setups, not keyframes: tripod, tracking, rigid mount, gimbal mount, floating chase, orbit, cluster. Lag, gimbal smoothing, focus pulls, ground recovery and shake are recomputed from the recording over the seconds before the moment shown, so scrubbing and reverse match forward play.
- Keys in the studio only: 1–0 Q–P A–L Z–M cut (Tab = next bank), arrows move, Shift+arrows aim, PgUp/PgDn height, Ctrl or / fine, [ ] zoom, Space, , . frame, − = speed, Enter record broadcast, ` program/live, Ins/Del cuts, \ hide, Esc exit.
- Motion blur is camera-motion reprojection with the mounted/followed truck treated as moving with its own recorded motion; other trucks are approximated as static.
- Drivers (drivers.js): High quality draws each driver on a card that turns to the camera and picks face / three-quarter / profile / back from the original pixel art in gl.js (rtDrv). Steering, springs and faces come from the recording.
