// Vercel serverless proxy for the official Libra-TTS Space.
// Assistant reply text is sent there only when the user enables VOICE in ORION.
// Keep this destination fixed; no Space URL or credentials are accepted from the browser.
const SPACE = "Ekam/Libra-TTS";
const SPACE_HOST = "ekam-libra-tts.hf.space";

module.exports = async function handler(req, res) {
  if (req.method === "GET") {
    return res.status(200).json({
      configured: process.env.LIBRA_TTS_ENABLED === "true",
      voice: "Omar",
      model: "Libra-TTS"
    });
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  if (process.env.LIBRA_TTS_ENABLED !== "true") {
    return res.status(503).json({
      error: "Voice is not configured. Set LIBRA_TTS_ENABLED=true in Vercel and redeploy."
    });
  }

  const text = req.body && req.body.text;
  if (typeof text !== "string" || !text.trim() || text.length > 1200) {
    return res.status(400).json({ error: "Send non-empty text of at most 1,200 characters." });
  }

  try {
    const { Client } = await import("@gradio/client");
    const app = await Client.connect(SPACE);
    const api = await app.view_api();
    const endpoints = api.named_endpoints || {};
    const endpoint = ["/speak", "/speak_1"]
      .map((name) => [name, endpoints[name]])
      .find(([, meta]) => meta && Array.isArray(meta.parameters) &&
        meta.parameters.some((p) => /text|sentence|script|input/i.test((p.parameter_name || "") + " " + (p.label || ""))));

    if (!endpoint) {
      return res.status(502).json({ error: "Libra-TTS did not expose a compatible speech endpoint." });
    }

    const [apiName, meta] = endpoint;
    const inputs = {};
    for (const p of meta.parameters) {
      const name = p.parameter_name || p.label || "";
      const label = name.toLowerCase();
      const options = p.type && Array.isArray(p.type.enum) ? p.type.enum : (Array.isArray(p.options) ? p.options : []);
      const choose = (value, fallback) =>
        options.find((o) => String(o).toLowerCase() === value) ??
        options.find((o) => String(o).toLowerCase().includes(value)) ??
        (p.parameter_has_default ? p.parameter_default : fallback);
      if (/text|sentence|script|input/.test(label)) inputs[name] = text.trim();
      else if (/voice|speaker/.test(label)) inputs[name] = choose("omar", "omar");
      else if (/language|\blang\b/.test(label)) inputs[name] = choose("auto", "");
      else if (/style/.test(label)) inputs[name] = choose("warm", "warm");
      else if (/pace|speed/.test(label)) inputs[name] = p.parameter_has_default ? p.parameter_default : choose("normal", "normal");
      else if (p.parameter_has_default) inputs[name] = p.parameter_default;
      else if (options.length) inputs[name] = options[0];
      else inputs[name] = "";
    }

    const result = await app.predict(apiName, inputs);
    const values = (Array.isArray(result.data) ? result.data : [result.data]).flat(Infinity);
    const audio = values.find((item) => item && typeof item === "object" &&
      (item.url || item.path) &&
      (String(item.mime_type || "").startsWith("audio/") || /audio|\.wav|\.mp3|\.ogg/i.test(String(item.orig_name || item.path || ""))));
    if (!audio) {
      return res.status(502).json({ error: "Libra-TTS returned no audio file." });
    }

    let audioUrl;
    if (audio.url) {
      audioUrl = new URL(audio.url);
      if (audioUrl.hostname !== SPACE_HOST || audioUrl.protocol !== "https:") {
        return res.status(502).json({ error: "Libra-TTS returned an unexpected audio location." });
      }
    } else {
      audioUrl = new URL("/gradio_api/file=" + encodeURIComponent(audio.path), "https://" + SPACE_HOST);
    }

    const audioResponse = await fetch(audioUrl);
    if (!audioResponse.ok) {
      return res.status(502).json({ error: "Could not retrieve audio from the Libra-TTS Space." });
    }
    const bytes = Buffer.from(await audioResponse.arrayBuffer());
    res.setHeader("Content-Type", audio.mime_type && audio.mime_type.startsWith("audio/") ? audio.mime_type : "audio/wav");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Length", String(bytes.length));
    return res.status(200).send(bytes);
  } catch (error) {
    console.error("Libra-TTS request failed:", error && error.message);
    return res.status(502).json({ error: "Libra-TTS is temporarily unavailable. The reply remains available as text." });
  }
};
