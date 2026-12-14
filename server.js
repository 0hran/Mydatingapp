import express from "express";
import Anthropic from "@anthropic-ai/sdk";
import { answersFromSteps, claudeRequest, readClaudeResponse, walk } from "./docs/tree.js";

const PORT = process.env.PORT || 3000;
const MODEL = process.env.CLAUDE_MODEL || "claude-opus-5-5";
const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);

const app = express();
app.use(express.json({ limit: "25mb" }));
app.use(express.static("docs"));

let client;
function getClient() {
  client ??= new Anthropic(); // ANTHROPIC_API_KEY, or an `ant auth login` profile
  return client;
}

app.post("/api/date-map", async (req, res) => {
  const { image, mediaType } = req.body || {};
  if (!image || !ALLOWED_TYPES.has(mediaType)) {
    return res.status(400).json({ error: "Send { image: <base64>, mediaType: image/png|jpeg|webp|gif }." });
  }

  try {
    const response = await getClient().beta.messages.create(claudeRequest({ model: MODEL, mediaType, data: image }));
    let parsed;
    try {
      parsed = readClaudeResponse(response);
    } catch (err) {
      return res.status(err.status || 502).json({ error: err.message });
    }
    const answers = answersFromSteps(parsed.steps);
    const walked = walk(answers);
    res.json({
      answers,
      description: parsed.map_description,
      confidence: parsed.confidence,
      ...walked,
    });
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) {
      return res.status(401).json({ error: "No valid Anthropic API key on the server. Set ANTHROPIC_API_KEY." });
    }
    if (err instanceof Anthropic.RateLimitError) {
      return res.status(429).json({ error: "Rate limited by the API. Wait a moment and try again." });
    }
    if (err instanceof Anthropic.APIError) {
      return res.status(502).json({ error: `API error: ${err.message}` });
    }
    if (err?.message?.includes("credentials") || err?.message?.includes("apiKey")) {
      return res.status(401).json({ error: "No Anthropic API key on the server. Set ANTHROPIC_API_KEY." });
    }
    console.error(err);
    res.status(500).json({ error: "Unexpected server error." });
  }
});

app.listen(PORT, () => console.log(`Map dater running at http://localhost:${PORT}`));
