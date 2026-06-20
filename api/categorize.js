const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

function parseJsonFromText(text) {
  const cleanedText = text
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  return JSON.parse(cleanedText);
}

function normalizeCategory(value) {
  return Array.isArray(value)
    ? value.filter((item) => typeof item === "string" && item.trim())
    : [];
}

export default async function handler(request, response) {
  if (request.method !== "POST") {
    return response.status(405).json({ error: "Only POST requests are allowed." });
  }

  if (!process.env.OPENROUTER_API_KEY) {
    return response.status(500).json({
      error: "Missing OPENROUTER_API_KEY. Add it to your environment variables.",
    });
  }

  const { brainDump } = request.body || {};

  if (!brainDump || typeof brainDump !== "string" || !brainDump.trim()) {
    return response.status(400).json({ error: "Please send a brainDump string." });
  }

  try {
    const openRouterResponse = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://brain-clutter-organizer.local",
        "X-Title": "Brain Clutter Organizer",
      },
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || "google/gemma-4-31b-it:free",
        temperature: 0.2,
        max_tokens: 600,
        messages: [
          {
            role: "system",
            content:
              "You sort messy thoughts into three categories. Return only valid JSON with exactly these keys: today, later, ignore. Each key must be an array of short strings. today means urgent, important, or quick action. later means delegate, postpone, someday, or non-urgent. ignore means worries, low-control thoughts, or things not worth attention.",
          },
          {
            role: "user",
            content: `Categorize this brain dump:\n\n${brainDump}`,
          },
        ],
      }),
    });

    const data = await openRouterResponse.json();

    if (!openRouterResponse.ok) {
      return response.status(openRouterResponse.status).json({
        error: data?.error?.message || "OpenRouter request failed.",
      });
    }

    const content = data?.choices?.[0]?.message?.content;

    if (!content) {
      return response.status(502).json({ error: "OpenRouter returned no content." });
    }

    const parsed = parseJsonFromText(content);

    return response.status(200).json({
      today: normalizeCategory(parsed.today),
      later: normalizeCategory(parsed.later),
      ignore: normalizeCategory(parsed.ignore),
    });
  } catch (error) {
    return response.status(500).json({
      error: "The AI response could not be processed. Please try again.",
    });
  }
}
