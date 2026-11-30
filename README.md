# Mycelium

An idle game about a fungus that eats the world. Plain HTML/CSS/JS with no build step, hosted on GitHub Pages.

**Play:** https://harry4041.github.io/mycelium/

You start as one spore under a forest floor. You digest leaf litter, grow hyphae, and plug into tree roots to trade nutrients for sugar. The network learns to think, then fruits, colonises new biomes while dodging human attention, and spreads across the planet. Sporulate to start again with permanent mutations.

## Playing at work
- **Boss key:** `Esc` or `` ` `` (or the Hide button) covers the game with a dull budget spreadsheet and renames the tab. Press it again to come back. The game keeps running underneath.
- **Options → Office theme:** a plain light look.
- **Options → Always disguise the tab:** the tab title and icon always look like a spreadsheet.
- **Saves:** stored in the browser and saved every 10 s. Use Options → Export/Import to move a save between computers.
- **Offline:** you keep growing while the tab is closed (50% speed for up to 8 h; a mutation raises this).

## Development
- `npm run serve` serves the game at http://localhost:8765 (ES modules don't work from `file://`).
- `npm run sim` has a bot play 20 simulated hours and print when each milestone is reached. Use it after changing any numbers.
- `npm test` runs the browser checks (needs the server running and Playwright).
