# Battle Royale: Last Survivor

A browser-based, single-player 3D battle royale prototype built with **Three.js** and native JavaScript ES modules. The world, characters, buildings, vegetation, weapons, and blue zone are generated procedurally in code. No downloaded 3D models or texture files are required.

> This is an original learning prototype inspired by the battle royale genre. It is not affiliated with, endorsed by, or a copy of PUBG.

## Features

- Third-person player controller with WASD movement, sprint, crouch, jump, and mouse-look.
- Right-click aim-down-sights camera zoom and left-click raycast shooting.
- Assault rifle and sniper rifle with weapon slot switching (`1`/`2`), ammo, reserve ammo, reload timers, and muzzle flash.
- Active weapon skills (`Q` and `E`): Assault Rifle (**Overdrive** & **Frag Blast**) and Sniper Rifle (**Piercing Shot** & **Tactical Dash**).
- Medi Kits (`H` to heal +50 HP, `F` to pick up from map spawns or bot drops).
- 15 AI opponents with patrol, approach, and attack states.
- Procedural terrain, buildings, cover walls, trees, and loot pickups.
- Shrinking blue zone with damage outside the safe circle.
- Tactical minimap, health, ammo, alive count, kill count, and match result screens.
- No external 3D model, image, audio, or texture asset dependencies.

## Repository structure

```text
battle-royale/
├── index.html
├── style.css
├── README.md
└── src/
    ├── main.js
    ├── player.js
    ├── weapons.js
    ├── zone.js
    ├── bots.js
    └── map.js
```

## Controls

| Input | Action |
|---|---|
| W / A / S / D | Move |
| Mouse | Look around |
| Left mouse button | Fire |
| Right mouse button | Aim / ADS zoom |
| Shift | Sprint |
| Ctrl or C | Crouch |
| Space | Jump |
| R | Reload |
| F | Pick up nearby weapon or medi kit |
| 1 / 2 | Switch between Assault Rifle and Sniper Rifle |
| Q / E | Activate primary / secondary weapon skill |
| H | Use Medi Kit (+50 HP) |
| Click game canvas | Re-lock mouse pointer |

## Run locally

The browser blocks some ES module imports when opening `index.html` directly with `file://`. Run a local static server from the repository root instead.

### Python

```bash
python -m http.server 8000
```

Open <http://localhost:8000>.

### Node.js

```bash
npx serve .
```

Open the local URL printed by the command.

No npm install or build step is required. Three.js is imported from jsDelivr at runtime, so an internet connection is required to load the library.

## Deploy to GitHub Pages

1. Create a public GitHub repository, for example `battle-royale`.
2. Add the files and folders in this project to the repository root.
3. Push the `main` branch.
4. Open **Settings → Pages** in the repository.
5. Under **Build and deployment**, select **Deploy from a branch**.
6. Choose branch `main` and folder `/ (root)`, then save.
7. Wait for the Pages deployment workflow to finish.
8. Open the published URL shown in the Pages settings.

The project uses relative paths (`./style.css` and `./src/main.js`) and therefore works when published from a GitHub Pages project subpath.

## Architecture

- `main.js` owns scene creation, renderer setup, the animation loop, UI updates, and match state.
- `player.js` owns player input, movement, camera follow, and player health.
- `weapons.js` owns weapon stats, shooting, raycasting, reload state, and pickups.
- `bots.js` owns bot creation, simple AI behavior, damage, and elimination.
- `zone.js` owns the shrinking safe area and out-of-zone damage.
- `map.js` owns procedural environment generation and obstacle data.

Systems communicate through small class APIs and callbacks. This keeps future additions—vehicles, inventory, sound, server-authoritative multiplayer, and persistence—separable from the rendering loop.

## Known prototype limitations

This is a playable foundation, not a production multiplayer shooter. Bot pathfinding is intentionally lightweight, building collision is approximate, and the AI does not yet use navmeshes, ballistic projectiles, squad tactics, or sophisticated cover selection. Shooting uses camera raycasts. A real multiplayer release would need a server-authoritative simulation, networking, anti-cheat controls, matchmaking, and server-side validation.

## Suggested next commits

1. Add robust capsule-vs-world collision and stair/terrain handling.
2. Add bot line-of-sight checks and obstacle-aware navigation.
3. Add weapon inventory, attachments, and loot rarity.
4. Add sound effects and procedural impact effects.
5. Add mobile controls and accessibility options.
6. Add multiplayer only after designing server authority and synchronization.

## License

MIT. Add a `LICENSE` file with the standard MIT license text before distributing the repository if you intend to use the MIT license.
