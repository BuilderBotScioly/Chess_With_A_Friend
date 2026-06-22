# Castle Ledger

Castle Ledger is a mobile-first chess website that lets you:

- create player profiles
- play a touch-friendly chess match on screen
- track wins, losses, draws, and beaten opponents
- log physical-board games manually
- keep all results in local browser storage

The layout is optimized for iPhone-sized screens and also scales up for larger devices.

## Files

- `index.html` - app shell and sections
- `styles.css` - mobile-first visual design
- `app.js` - chess logic, profile stats, persistence, and history
- `manifest.webmanifest` - installable web-app metadata

## Run locally

Because the app stores data in browser storage, it works best when served from a local server or a static host such as GitHub Pages.

If you have Python:

```bash
python3 -m http.server 4173
```

Then open:

```text
http://localhost:4173
```

## Publish on GitHub Pages

1. Create a new GitHub repository.
2. Upload these files to the repository root.
3. In GitHub, open `Settings` > `Pages`.
4. Set the source to deploy from the main branch root.
5. Save, then open the Pages URL on your iPhone.

## Notes

- Match data is stored in `localStorage`, so each browser keeps its own copy.
- On-screen games are two-player pass-and-play games.
- Physical results count toward the same profile stats as digital games.
