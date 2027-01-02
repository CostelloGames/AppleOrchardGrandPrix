# Apple Orchard Grand Prix racing handoff

Use branch `codex/sonoran-sunset`. This is the racing game. Build from the repository root with Python 3 and Node.js on PATH.

```sh
python3 build.py
python3 -m http.server 8000 --directory dist
```

Open http://localhost:8000/ in a browser. The build generates `dist/index.html` and checks the assembled JavaScript with Node. Git ignores the generated page. Edit the files in `src/` and rebuild.

## Quick checks

- Use `/?tour=arizona&view=cab` for Baja at sunset. Choose Truck, start a race and hold R3 to look back at the driver. Release to return behind the steering wheel. The cab wheel and column share `MESH.cab.wheelCenter` in `src/meshes.js`. The wheel tilt and rotation are in `src/game.js`.
- Use `/?tour=oval&ride=bike` for the motorcycle on Big Oval. Countersteering is part of normal riding. Bike Setup and the U key expose the intensity slider.
- Use `/?tour=oval` to test whole grandstand bays, debris, and respawning. These shortcuts set game preferences, so use a fresh browser profile for isolated testing.

## Implementation notes

- The car and truck share driving physics. The running gear in `src/suspension.js` follows live wheel positions without modifying physics.
- Cab lighting uses each visible truck’s own transform in live races and replays. The object pass encodes opponent driver and trim slots in material IDs 200–231. The lighting pass reads matching positions and axes from `fleetPose`. Vehicles beyond the existing detail cutoff keep the lightweight models.
- Check the dashboard at full steering lock and in direct sunlight. The wheel was moved 5.5 cm toward the driver without changing its height, tilt or steering input. The dashboard clearance check used all wheel vertices at one-degree increments.
