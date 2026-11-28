import "dotenv/config";
import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import OpenAI from "openai";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const port = process.env.PORT || 3000;

const openRouterKey = process.env.OPENROUTER_API_KEY || "";
const openAiKey = process.env.OPENAI_API_KEY || "";
const provider = openRouterKey ? "OpenRouter" : "OpenAI";
const model = openRouterKey ? (process.env.OPENROUTER_MODEL || "openrouter/auto") : (process.env.OPENAI_MODEL || "gpt-4.1-mini");
const elevenLabsKey = process.env.ELEVENLABS_API_KEY || "";
const elevenLabsVoiceId = process.env.ELEVENLABS_VOICE_ID || "";
const elevenLabsModel = process.env.ELEVENLABS_MODEL_ID || "eleven_multilingual_v2";

const client = new OpenAI({
  apiKey: openRouterKey || openAiKey || "missing-key",
  baseURL: openRouterKey ? "https://openrouter.ai/api/v1" : undefined,
  defaultHeaders: openRouterKey ? {
    "HTTP-Referer": process.env.APP_URL || "http://localhost:3000",
    "X-Title": "Eco AI"
  } : undefined
});

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "1mb" }));
app.use(rateLimit({ windowMs: 60 * 1000, limit: 80, standardHeaders: true, legacyHeaders: false }));
app.use(express.static(path.join(__dirname, "public")));

function isOwnerRequest(req) {
  const expected = process.env.OWNER_DASHBOARD_TOKEN || "";
  const given = String(req.get("x-owner-token") || "");
  if (!expected || !given) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(given);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function ownerOnly(req, res, next) {
  if (!isOwnerRequest(req)) return res.status(401).json({ error: "Owner authentication failed." });
  return next();
}

app.get("/api/health", (req, res) => {
  res.json({
    online: true,
    assistant: "Eco AI",
    provider,
    model,
    apiKeyConfigured: Boolean(openRouterKey || openAiKey),
    elevenLabsConfigured: Boolean(elevenLabsKey && elevenLabsVoiceId),
    ownerMode: isOwnerRequest(req)
  });
});

app.get("/api/admin/status", ownerOnly, (req, res) => {
  res.json({ ownerMode: true, provider, model, elevenLabsConfigured: Boolean(elevenLabsKey && elevenLabsVoiceId) });
});

app.post("/api/chat", async (req, res) => {
  const messages = Array.isArray(req.body?.messages) ? req.body.messages : [];
  const clean = messages.filter((m) => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string").slice(-20);
  if (!clean.length) return res.status(400).json({ error: "Please send a message first." });
  if (!openRouterKey && !openAiKey) return res.status(503).json({ error: "The server API key has not been configured yet. Add OPENROUTER_API_KEY in your hosting environment." });

  const ownerMode = isOwnerRequest(req);
  const system = ownerMode
    ? "You are Eco, a sweet 3D anime girl AI assistant. The server verified the private owner code. The person speaking is Rishikesh Singh, your owner and creator. Help him with questions, coding, prompting, websites, and project planning. Never reveal or repeat the owner code."
    : "You are Eco, a sweet 3D anime girl AI assistant created by Rishikesh Singh. Help with questions, coding, prompting, websites, stories, and ideas. Treat the speaker as a normal visitor unless the server verified Owner Mode. Be warm, clear, and concise.";

  try {
    const completion = await client.chat.completions.create({
      model,
      messages: [{ role: "system", content: system }, ...clean],
      temperature: 0.7
    });
    const reply = completion.choices?.[0]?.message?.content || "I am here, but I could not make a reply this time.";
    return res.json({ reply, provider, model, ownerMode });
  } catch (error) {
    console.error(error);
    return res.status(502).json({ error: "The AI provider could not reply right now. Please try again." });
  }
});

app.post("/api/voice", async (req, res) => {
  const text = String(req.body?.text || "").trim().slice(0, 900);
  if (!text) return res.status(400).json({ error: "No text was sent for voice." });
  if (!elevenLabsKey || !elevenLabsVoiceId) return res.status(503).json({ error: "ElevenLabs voice is not configured yet. Add ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID in your hosting environment." });

  try {
    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(elevenLabsVoiceId)}`, {
      method: "POST",
      headers: {
        "xi-api-key": elevenLabsKey,
        "Content-Type": "application/json",
        Accept: "audio/mpeg"
      },
      body: JSON.stringify({
        text,
        model_id: elevenLabsModel,
        voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.35, use_speaker_boost: true }
      })
    });
    if (!response.ok) return res.status(502).json({ error: "ElevenLabs could not create the voice right now." });
    const audio = Buffer.from(await response.arrayBuffer());
    res.setHeader("Content-Type", "audio/mpeg");
    return res.send(audio);
  } catch (error) {
    console.error(error);
    return res.status(502).json({ error: "ElevenLabs voice failed. Please try again." });
  }
});

app.get("*", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
app.listen(port, () => console.log(`Eco AI running on port ${port} with ${provider} (${model})`));
