# Sewa Sathi (सेवा साथी) – WhatsApp Bot Rules

All rules used by the Sewa Sathi web dashboard, in one file. Copy each section into your WhatsApp bot.

> Generated from `lib/sewa-sathi.js` and `public/services.json` (last verified: {{LAST_VERIFIED}}). Do not edit by hand: after changing services, run `npm run rules`.

---

## 1. System prompt

Send this exactly as the Gemini `systemInstruction`. The services data is already included.

```text
{{SYSTEM_PROMPT}}
```

---

## 2. Gemini request settings

| Setting | Value |
|---|---|
| Model | `gemini-3.5-flash-lite` |
| `maxOutputTokens` | `300` |
| `temperature` | `0.2` |
| `thinkingConfig` | `{ "thinkingLevel": "minimal" }` for Gemini 3 models, or `{ "thinkingBudget": 0 }` for Gemini 2.5 models |

Thinking uses the same output-token budget, so keep it minimal or replies get cut short.

Example request body:

```json
{
  "systemInstruction": { "parts": [{ "text": "<SYSTEM PROMPT FROM SECTION 1>" }] },
  "contents": [
    { "role": "user", "parts": [{ "text": "<earlier user message>" }] },
    { "role": "model", "parts": [{ "text": "<earlier bot reply>" }] },
    { "role": "user", "parts": [{ "text": "<new user message>" }] }
  ],
  "generationConfig": {
    "maxOutputTokens": 300,
    "temperature": 0.2,
    "thinkingConfig": { "thinkingLevel": "minimal" }
  }
}
```

Endpoint: `POST https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent` with header `x-goog-api-key: <GEMINI_API_KEY>`.

---

## 3. Server-side rules (your bot code must enforce these)

| # | Rule | Value |
|---|---|---|
| 1 | **Fixed refusal:** if the reply contains `OUT_OF_SCOPE`, is empty, or Gemini blocks the prompt (`promptFeedback.blockReason`), send the refusal message (Section 4) instead. | – |
| 2 | **Reply length cap:** cut longer replies at the last line break and add `…` | 1,200 characters |
| 3 | **Input length cap:** reject longer messages with “Please keep your question under 500 characters.” | 500 characters |
| 4 | **Chat memory:** send only the most recent exchanges as history, stored per phone number | Last 6 exchanges (12 messages) |
| 5 | **Error message:** if the Gemini call fails, send the error message (Section 4) and log the real error | – |
| 6 | **API key:** keep it on the server only, never in client code | `GEMINI_API_KEY` |
| 7 | **Privacy:** delete stored chat history after the session ends or a period of no activity | – |

Reference logic (JavaScript):

```js
const REFUSAL_MESSAGE = {{REFUSAL_MESSAGE_JS}};
const MAX_REPLY_CHARS = 1200;
const MAX_INPUT_CHARS = 500;
const MAX_HISTORY_TURNS = 6;

function finalizeReply(geminiResponse) {
  if (geminiResponse?.promptFeedback?.blockReason) return REFUSAL_MESSAGE;
  const text = (geminiResponse?.candidates?.[0]?.content?.parts || [])
    .map((p) => p.text || "").join("").trim();
  if (!text || text.includes("OUT_OF_SCOPE")) return REFUSAL_MESSAGE;
  if (text.length <= MAX_REPLY_CHARS) return text;
  const cut = text.slice(0, MAX_REPLY_CHARS);
  const lastBreak = cut.lastIndexOf("\n");
  return (lastBreak > 200 ? cut.slice(0, lastBreak) : cut) + "\n…";
}
```

---

## 4. Fixed messages

**Welcome message** (first message the bot sends, or the reply to “hi”):

```text
*नमस्ते! I'm Sewa Sathi.* 🙏
I can guide you on:
- 🪪 Citizenship, passport, national ID, voter ID, driving license, NRN card, police report
- 👶 Birth, death and divorce registration
- 🧾 PAN and income tax filing
- 🏦 Bank account, Demat and SSF
- 💡 Electricity and water bills

Ask in English or नेपाली. Never share your PIN, OTP or passwords here.
```

**Refusal message** (off-topic questions):

```text
{{REFUSAL_MESSAGE}}
```

**Error message:**

```text
Sewa Sathi could not reach the AI service. Please try again.
```

**Input too long:**

```text
Please keep your question under 500 characters.
```

**Disclaimer** (optional, for a menu or “about” reply):

```text
Sewa Sathi gives guidance only. It does not make payments or submit applications. It is an independent service, not a government website. Please confirm with the office, bank or NEA before you go.
```

---

## 5. WhatsApp notes

- `*text*` is WhatsApp bold, so replies render correctly as they are.
- WhatsApp allows 4,096 characters per text message; the 1,200-character cap stays well under it.
- Suggested quick-reply buttons (one per category): {{CATEGORY_BUTTONS}}.
