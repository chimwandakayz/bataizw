const OPENAI_API_URL = "https://api.openai.com/v1/chat/completions";

const LANGUAGE_NAMES = {
  en: "English",
  sn: "ChiShona",
  nd: "IsiNdebele"
};

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers: { "Allow": "POST", "Content-Type": "application/json" },
      body: JSON.stringify({ error: "Method not allowed" })
    };
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return {
      statusCode: 503,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ error: "ChatGPT is not configured" })
    };
  }

  let payload;
  try {
    payload = JSON.parse(event.body || "{}");
  } catch {
    return {
      statusCode: 400,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ error: "Invalid JSON" })
    };
  }

  const messages = Array.isArray(payload.messages) ? payload.messages : [];
  const normalizedMessages = messages
    .slice(-12)
    .filter(m =>
      m &&
      (m.role === "user" || m.role === "assistant") &&
      typeof m.content === "string" &&
      m.content.trim()
    )
    .map(m => ({
      role: m.role,
      content: m.content.trim().slice(0, 800)
    }));

  if (normalizedMessages.length === 0) {
    return {
      statusCode: 400,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ error: "A message is required" })
    };
  }

  const languageName = LANGUAGE_NAMES[payload.language] || "English";
  const systemPrompt = `You are BataiAI, a multilingual Zimbabwean community safety and recovery assistant.
Reply primarily in ${languageName}. Be concise, factual, culturally appropriate, and clearly distinguish confirmed guidance from general advice.
Never claim to be ZRP or another emergency authority. Never accuse an identifiable person of crime without official verification.
For immediate danger, advise the user to call Zimbabwe emergency numbers 995 or 112. Encourage official ZRP or medical follow-up for legal, medical, domestic violence, sexual assault, fraud, or evidence matters.
Do not collect or repeat full National ID numbers, passports, IMEI numbers, account numbers, passwords, or precise live locations.`;

  try {
    const response = await fetch(OPENAI_API_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          ...normalizedMessages
        ],
        temperature: 0.3,
        max_tokens: 500
      })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const upstreamMessage =
        data.error?.message ||
        data.message ||
        "OpenAI request failed";
      return {
        statusCode: response.status === 429 ? 429 : 502,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ error: upstreamMessage })
      };
    }

    const message = data.choices?.[0]?.message?.content?.trim();
    if (!message) {
      return {
        statusCode: 502,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ error: "OpenAI returned no message" })
      };
    }

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message })
    };
  } catch (error) {
    return {
      statusCode: 502,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        error: "Unable to reach ChatGPT"
      })
    };
  }
};
