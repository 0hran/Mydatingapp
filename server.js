// Local preview: serves the static site in docs/ (the same files GitHub Pages serves).
import express from "express";

const PORT = process.env.PORT || 3000;
const app = express();
app.use(express.static("docs"));
app.listen(PORT, () => console.log(`Map Dater running at http://localhost:${PORT}`));
