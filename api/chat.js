// Vercel serverless endpoint. Keep gateway credentials in Vercel Environment Variables.
module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const base = process.env.OMNIROUTE_BASE_URL;
  const key = process.env.OMNIROUTE_API_KEY;
  const model = process.env.OMNIROUTE_MODEL || "auto";
  if (!base || !key) {
    return res.status(503).json({
      error: "AI backend is not configured yet. Add OMNIROUTE_BASE_URL and OMNIROUTE_API_KEY in the Vercel project settings."
    });
  }
  const messages = req.body && req.body.messages;
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > 24) {
    return res.status(400).json({ error: "Send between 1 and 24 chat messages." });
  }
  const clean = messages.map((m) => {
    if (!m || !["user", "assistant"].includes(m.role) || typeof m.content !== "string") {
      throw new Error("Invalid message format.");
    }
    return { role: m.role, content: m.content.slice(0, 12000) };
  });
  const endpoint = base.replace(/\/+$/, "") + "/v1/chat/completions";
  try {
    const upstream = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + key,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: "You are ORION, a concise and capable personal AI assistant. Match the user's language, including Roman Urdu and English. Be honest about your capabilities." },
          ...clean
        ],
        stream: false
      })
    });
    const payload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return res.status(502).json({
        error: payload.error?.message || payload.message || "OmniRoute returned an upstream error (" + upstream.status + ")."
      });
    }
    const reply = payload.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) {
      return res.status(502).json({ error: "OmniRoute returned no text response." });
    }
    return res.status(200).json({ reply });
  } catch (error) {
    return res.status(502).json({ error: error.message || "Could not reach the OmniRoute gateway." });
  }
};