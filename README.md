# Map Dater

Upload an undated world map (PNG/JPG/WebP/GIF) and get the range of years it could be from.

It follows the decision tree from [xkcd #2480](https://xkcd.com/2480/). The tree covers political maps
(1805 to today), physical maps and satellite photos, fantasy maps (Middle-earth, Narnia, Redwall,
Discworld), and things that aren't maps at all.

- **Date it automatically**: Google's Gemini looks at the map, answers each question on the flowchart and
  says what it saw. The page walks the tree with those answers, so the date range always comes from the chart.
  Each visitor uses their own **free** Gemini API key from https://aistudio.google.com/apikey. The key is saved
  only in their browser and sent only to Google. The model defaults to `gemini-3.8-flash` and can be changed on the page.
- **Answer the questions myself**: free, no key needed.
- Any answer can be changed afterwards and the range updates right away.

The whole app is static files in `docs/`; there is no server-side code and no secret to keep.

## GitHub Pages

1. On GitHub, open **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**, pick the branch and the **/docs** folder, and click **Save**.

The site appears at `https://<owner>.github.io/<repo>/` after a minute or two.

## Run locally

```bash
npm install
```

```bash
npm start
```

Then open http://localhost:3000.

## Files

- `docs/tree.js` – the whole flowchart as data, `walk()`, and the prompt and answer schema sent to the model.
- `docs/app.js`, `docs/index.html`, `docs/style.css` – the page.
- `server.js` – tiny local preview server for `docs/`.
- `test/` – `npm test` checks that the tree is valid and walks sample paths.

When the page runs as a claude.ai artifact, automatic mode asks Claude from the page instead, with no key.
