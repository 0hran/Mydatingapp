# Map Dater

Upload an undated world map (PNG/JPG/WebP/GIF) and get the range of years it could be from.

It follows the decision tree from [xkcd #2480](https://xkcd.com/2480/). The tree covers political maps
(1805 to today), physical maps and satellite photos, fantasy maps (Middle-earth, Narnia, Redwall,
Discworld), and things that aren't maps at all.

- **Date it automatically**: Claude looks at the map, answers each question on the flowchart and
  says what it saw. The server walks the tree with those answers, so the date range always comes from the chart.
- **Answer the questions myself**: works without an API key.
- Any answer can be changed afterwards and the range updates right away.

## Run

```bash
npm install
```

```bash
ANTHROPIC_API_KEY=sk-ant-... npm start
```

Then open http://localhost:3000. Without a key, only manual mode works.

The same page also runs as a claude.ai artifact. There, automatic mode asks Claude from the page itself, so no API key is needed.

Optional: `PORT` (default 3000) and `CLAUDE_MODEL` (default `claude-opus-5-5`).

## Files

- `public/tree.js` – the whole flowchart as data, plus `walk()`. Used by both the browser and the server.
- `server.js` – Express server; `POST /api/date-map` sends the image to Claude.
- `public/index.html`, `app.js`, `style.css` – the page.
- `test/` – `npm test` checks that the tree is valid and walks sample paths.
