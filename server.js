import express from "express";
import Anthropic from "@anthropic-ai/sdk";
import { NODES, START, isResult, walk } from "./public/tree.js";

const PORT = process.env.PORT || 3000;
const MODEL = process.env.CLAUDE_MODEL || "claude-opus-5-5";
const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);

const app = express();
app.use(express.json({ limit: "25mb" }));
app.use(express.static("public"));

// Tree as the model sees it: questions, hints, and where each answer leads.
const treeForModel = Object.fromEntries(
  Object.entries(NODES).map(([id, n]) =>
    isResult(id)
      ? [id, { result: n.range }]
      : [id, { question: n.q, hint: n.hint || undefined, answers: Object.fromEntries(n.a.map((x) => [x.label, x.to])) }],
  ),
);

const SYSTEM = `You date undated world maps by following a fixed decision tree (a flowchart).
You will be shown one image. Starting at node "${START}", answer the node's question by looking carefully at the image,
then follow the chosen answer to the next node, until you reach a node with a "result".

Rules:
- Each answer MUST be copied exactly from that node's "answers" keys.
- Base answers on what is actually visible: labels, borders, coastlines, lakes, place names. Zoom in mentally on small text.
- If a feature is not visible, choose the answer most consistent with the rest of the map's evidence, and say so in "observation".
- The tree also covers physical maps, satellite photos, fantasy maps (Middle-earth, Narnia, Redwall, Discworld) and non-maps; follow it faithfully even then.
- Record every node you visit, in order, in "steps".

Decision tree (JSON; "answers" maps each answer to the next node id):
${JSON.stringify(treeForModel)}`;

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

const norm = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, " ").trim();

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
      system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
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

    // Map the model's answers onto the tree, tolerating small differences in spelling/punctuation.
    const answers = {};
    for (const step of parsed.steps) {
      const node = NODES[step.node];
      if (!node || isResult(step.node)) continue;
      const match = node.a.find((x) => norm(x.label) === norm(step.answer));
      if (match) answers[step.node] = { answer: match.label, observation: step.observation, source: "ai" };
    }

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
