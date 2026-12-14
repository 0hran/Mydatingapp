import { NODES, OUTPUT_SCHEMA, SYSTEM_PROMPT, answersFromSteps, parseModelJson, walk } from "./tree.js";

const SDK_URL = "https://cdn.jsdelivr.net/npm/@google/genai@3.9.0/+esm";
const KEY_STORE = "mapDater.geminiKey";
const MODEL_STORE = "mapDater.geminiModel";
const DEFAULT_MODEL = "gemini-3.8-flash";
const JSON_SHAPE = `Reply with JSON only, in this shape:
{"map_description": "one or two sentences", "steps": [{"node": "start", "answer": "...", "observation": "..."}], "confidence": "low|medium|high"}`;

const $ = (id) => document.getElementById(id);
const MAX_BYTES = 3.5 * 1024 * 1024; // keeps the base64 payload under the API's 5 MB image limit
const MAX_EDGE = 7900;

let image = null; // { data: base64, mediaType, blob }
let answers = {}; // nodeId -> { answer, observation?, source }
let meta = "";

// ---------- Upload ----------
const drop = $("drop");
$("file").addEventListener("change", (e) => e.target.files[0] && loadFile(e.target.files[0]));
drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("over"); });
drop.addEventListener("dragleave", () => drop.classList.remove("over"));
drop.addEventListener("drop", (e) => {
  e.preventDefault();
  drop.classList.remove("over");
  if (e.dataTransfer.files[0]) loadFile(e.dataTransfer.files[0]);
});

async function loadFile(file) {
  if (!file.type.startsWith("image/")) return setStatus("Please choose an image file.", true);
  const url = URL.createObjectURL(file);
  $("preview").src = url;
  $("preview").hidden = false;
  $("drop-text").hidden = true;
  setStatus("Preparing image…");
  image = await prepareImage(file, url);
  $("ai-btn").disabled = false;
  setStatus("Ready. Date it automatically, or answer the questions yourself.");
}

// Send the original if it fits; otherwise shrink it in the browser.
async function prepareImage(file, url) {
  const img = await new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = url; });
  const okType = ["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type);
  if (okType && file.size <= MAX_BYTES && Math.max(img.width, img.height) <= MAX_EDGE) {
    return { data: await toBase64(file), mediaType: file.type, blob: file };
  }
  let scale = Math.min(1, MAX_EDGE / Math.max(img.width, img.height));
  for (let attempt = 0; attempt < 6; attempt++) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((ok) => canvas.toBlob(ok, "image/jpeg", 0.92));
    if (blob.size <= MAX_BYTES) return { data: await toBase64(blob), mediaType: "image/jpeg", blob };
    scale *= 0.75;
  }
  throw new Error("Image too large");
}

const toBase64 = (blob) => new Promise((ok) => {
  const r = new FileReader();
  r.onload = () => ok(String(r.result).split(",")[1]);
  r.readAsDataURL(blob);
});

// ---------- Modes ----------
$("ai-btn").addEventListener("click", async () => {
  if (!image) return;
  $("ai-btn").disabled = true;
  setStatus("Studying the map… this can take a minute.");
  try {
    const body = (await askClaudeInPage()) ?? (await askGemini());
    answers = body.answers;
    meta = [body.description, body.confidence && `Confidence: ${body.confidence}.`].filter(Boolean).join(" ");
    setStatus(body.result ? "Done. You can change any answer below." : "Partly done. Please answer the remaining question(s).");
    render();
  } catch (err) {
    setStatus(`${err.message} You can still answer the questions yourself.`, true);
  } finally {
    $("ai-btn").disabled = false;
  }
});

// Hosted on claude.ai: ask Claude directly from the page (no API key needed).
async function askClaudeInPage() {
  const sample = window.claude?.use ? await window.claude.use("sample") : null;
  if (!sample) return null;
  const limits = await sample.limits?.();
  if (limits && !limits.images) return null;
  const prompt = `${SYSTEM_PROMPT}\n\n${JSON_SHAPE}`;
  let parsed;
  try {
    parsed = await sample.json(prompt, { images: [image.blob], modelTier: "complex" });
  } catch (err) {
    if (err?.code === "not_granted") throw new Error("Permission to ask Claude was not given.");
    if (err?.code === "rate_limited") throw new Error("Too many requests right now. Wait a moment and try again.");
    throw new Error(err?.message || "Claude could not analyze this image.");
  }
  const answers = answersFromSteps(parsed?.steps);
  return { answers, description: parsed?.map_description, confidence: parsed?.confidence, ...walk(answers) };
}

// Everywhere else (GitHub Pages, local): call Gemini from the browser with the visitor's own free key.
async function askGemini() {
  if (!getKey()) {
    $("key-box").open = true;
    $("api-key").focus();
    throw new Error("To date maps automatically, add your free Gemini API key below.");
  }
  const { GoogleGenAI, ApiError } = await import(SDK_URL);
  const ai = new GoogleGenAI({ apiKey: getKey() });
  const model = getModel();
  const request = (withSchema) =>
    ai.models.generateContent({
      model,
      contents: [
        { inlineData: { mimeType: image.mediaType, data: image.data } },
        { text: `Date this map by walking the decision tree. ${JSON_SHAPE}` },
      ],
      config: {
        systemInstruction: SYSTEM_PROMPT,
        responseMimeType: "application/json",
        ...(withSchema ? { responseJsonSchema: OUTPUT_SCHEMA } : {}),
      },
    });
  let response;
  try {
    try {
      response = await request(true);
    } catch (err) {
      // If this endpoint rejects the schema field, retry once without it (the prompt already describes the JSON).
      if (err instanceof ApiError && err.status === 400 && !/api key/i.test(err.message)) response = await request(false);
      else throw err;
    }
  } catch (err) {
    if (err instanceof ApiError) {
      if (err.status === 400 && /api key/i.test(err.message)) throw new Error("Google did not accept that API key. Check it and save it again.");
      if (err.status === 401 || err.status === 403) throw new Error("Google did not accept that API key. Check it and save it again.");
      if (err.status === 404) throw new Error(`The model "${model}" was not found. Change it under the key settings below.`);
      if (err.status === 429) throw new Error("You've hit Gemini's free-tier limit. Wait a bit (daily limits reset at midnight Pacific time) and try again.");
      throw new Error(`Gemini error: ${err.message}`);
    }
    throw err;
  }
  if (!response.text) {
    const reason = response.candidates?.[0]?.finishReason || response.promptFeedback?.blockReason;
    throw new Error(`Gemini returned no answer${reason ? ` (${reason})` : ""}. Please try again.`);
  }
  const parsed = parseModelJson(response.text);
  const answers = answersFromSteps(parsed.steps);
  return { answers, description: parsed.map_description, confidence: parsed.confidence, ...walk(answers) };
}

function getModel() {
  try { return localStorage.getItem(MODEL_STORE) || DEFAULT_MODEL; } catch { return DEFAULT_MODEL; }
}

function getKey() {
  try { return localStorage.getItem(KEY_STORE) || ""; } catch { return ""; }
}

$("key-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const key = $("api-key").value.trim();
  const model = $("model").value.trim() || DEFAULT_MODEL;
  try {
    if (key) localStorage.setItem(KEY_STORE, key);
    localStorage.setItem(MODEL_STORE, model);
  } catch {}
  $("api-key").value = "";
  if (!getKey()) return setStatus(key ? "This browser would not save the key." : "Paste a key first.", true);
  $("api-key").placeholder = "Key saved. Paste a new one to replace it.";
  setStatus("Saved in this browser. Now click \"Date it automatically\".");
});
$("forget-key").addEventListener("click", () => {
  try { localStorage.removeItem(KEY_STORE); } catch {}
  setStatus("Key removed from this browser.");
});
if (getKey()) $("api-key").placeholder = "Key saved. Paste a new one to replace it.";
$("model").value = getModel();

$("manual-btn").addEventListener("click", () => {
  answers = {};
  meta = "";
  setStatus(image ? "Look at your map and answer each question." : "Answer each question about your map.");
  render();
});

$("reset-btn").addEventListener("click", () => {
  answers = {};
  meta = "";
  render();
});

// ---------- Rendering ----------
function render() {
  $("result-panel").hidden = false;
  const { path, result, pending } = walk(answers);

  if (result) {
    $("range").textContent = result.range;
    $("note").textContent = result.note || "";
  } else {
    $("range").textContent = "…";
    $("note").textContent = "";
  }
  $("meta").textContent = meta;

  // Pending question
  $("question").hidden = !pending;
  if (pending) {
    const node = NODES[pending];
    $("q-text").textContent = node.q;
    $("q-hint").textContent = node.hint || "";
    $("q-answers").replaceChildren(
      ...node.a.map((opt) => {
        const b = document.createElement("button");
        b.textContent = opt.label;
        b.onclick = () => { answers[pending] = { answer: opt.label, source: "you" }; render(); };
        return b;
      }),
    );
  }

  // Path so far, each answer editable
  $("path").replaceChildren(
    ...path.map((step) => {
      const li = document.createElement("li");
      const q = document.createElement("div");
      q.className = "q";
      q.textContent = step.question;
      if (step.source) {
        const s = document.createElement("span");
        s.className = "src";
        s.textContent = step.source === "ai" ? "AI" : "you";
        q.append(s);
      }
      const sel = document.createElement("select");
      for (const opt of NODES[step.id].a) {
        const o = new Option(opt.label, opt.label, false, opt.label === step.answer);
        sel.add(o);
      }
      sel.onchange = () => { answers[step.id] = { answer: sel.value, source: "you" }; render(); };
      li.append(q, sel);
      if (step.observation) {
        const obs = document.createElement("div");
        obs.className = "obs";
        obs.textContent = step.observation;
        li.append(obs);
      }
      return li;
    }),
  );
}

function setStatus(msg, isError = false) {
  $("status").textContent = msg;
  $("status").classList.toggle("error", isError);
}
