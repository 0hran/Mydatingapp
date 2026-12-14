import express from "express";
import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM_PROMPT, answersFromSteps, walk } from "./public/tree.js";

const PORT = process.env.PORT || 3000;
const MODEL = process.env.CLAUDE_MODEL || "claude-opus-5-5";
const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);

const app = express();
app.use(express.json({ limit: "25mb" }));
app.use(express.static("public"));

const OUTPUT_SCHEMA = {
  type: "object",
  properties: {
    map_description: { type: "string", description: "One or two sentences on what kind of map this is." },
    steps: {
      type: "array",
      items: {
        type: "object",
        properties: {
          node: { type: "string" },
          answer: { type: "string" },
          observation: { type: "string", description: "What in the image supports this answer." },
        },
        required: ["node", "answer", "observation"],
        additionalProperties: false,
      },
    },
    confidence: { type: "string", enum: ["low", "medium", "high"] },
  },
  required: ["map_description", "steps", "confidence"],
  additionalProperties: false,
};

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
    const response = await getClient().beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default", // if the model declines, the API retries on a recommended fallback model
      thinking: { type: "adaptive" },
      output_config: {
        effort: "high",
        format: { type: "json_schema", schema: OUTPUT_SCHEMA },
      },
      system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: mediaType, data: image } },
            { type: "text", text: "Date this map by walking the decision tree." },
          ],
        },
      ],
    });

    if (response.stop_reason === "refusal") {
      return res.status(422).json({ error: "The model declined to analyze this image." });
    }
    if (response.stop_reason === "max_tokens") {
      return res.status(502).json({ error: "The analysis was cut off. Please try again." });
    }

    const text = response.content.filter((b) => b.type === "text").map((b) => b.text).join("");
    const parsed = JSON.parse(text);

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
    if (err instanceof SyntaxError) {
      return res.status(502).json({ error: "Could not read the model's answer. Please try again." });
    }
    if (err?.message?.includes("credentials") || err?.message?.includes("apiKey")) {
      return res.status(401).json({ error: "No Anthropic API key on the server. Set ANTHROPIC_API_KEY." });
    }
    console.error(err);
    res.status(500).json({ error: "Unexpected server error." });
  }
});

app.listen(PORT, () => console.log(`Map dater running at http://localhost:${PORT}`));
