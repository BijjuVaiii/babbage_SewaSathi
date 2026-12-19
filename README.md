
Team Name: Babbage

Team Members:
  1. Bijay  Rouniyar
  2. Hemant Kumar Sah
  3. Prasan Singh


**Sewa Sathi (सेवा साथी)**: AI guide for government, tax, banking and bill services in Nepal

**Live Site**: https://babbagesewasathi-public.vercel.app/

**Problem**: Paperwork in Nepal is scattered across offices, portals, banks and utilities. One missing document or unknown fee means repeat trips, late fees and reliance on middlemen, especially for people outside Kathmandu or less comfortable with English.

**Solution**: A case-based guide, not a generic chatbot. It asks short follow-up questions (first-time or renewal, lost document), then builds a personalized checklist: documents, fees, deadlines, the right office or portal and the order of steps, as a PDF. It handles chained cases like "I lost my citizenship and need a PAN and bank account." Every answer shows a source and "last verified" date.

**Coverage**: citizenship, passport, national ID, voter ID, driving license, NRN card, police clearance, birth/death/divorce registration, PAN and income tax filing, bank account (KYC), Demat and Meroshare, SSF, and electricity and water bills, plus WhatsApp reminders for deadlines.

**Features**: Nepali, English and Romanized Nepali chat, voice input, an "Am I ready?" document check, and a WhatsApp bot with buttons, voice notes and PDFs.

**How it works**: Facts come from a verified dataset plus RAG over official documents; the LLM only explains and personalizes. One API serves web and WhatsApp, and new services are added as data, not code.

**Safety**: It guides only: no payments, logins or filing for users, and it never asks for passwords, OTPs or ID and card numbers.

**Business model**: Free for citizens; paid by municipalities (branded version, dashboard), banks and utilities (labeled partner services), premium reminders and grants. We never sell personal data.

**Impact**: Fewer wasted trips, less dependence on middlemen, better access for Nepali-first users.

**Future Vision**: Official integration in NAGARIK app for quicker and easier access

**"We don't tell Nepalis what the law says. We tell them exactly what to do next, from the ward office to the bank to the electricity bill."**

---

## Web dashboard

Web chat dashboard for Sewa Sathi, powered by the Google Gemini API. The server has no npm dependencies.

### Run

```bash
cp .env.example .env      # then put your key in GEMINI_API_KEY
npm start                 # http://localhost:3000
```

Needs Node.js 22 or newer. Get a Gemini API key at https://aistudio.google.com/apikey. The key stays on the server and is never sent to the browser.

### Deploy on Vercel

Import the repo in Vercel with the default settings (Framework: **Other**, no build command). Vercel serves `public/` as the website and runs `api/chat.js` as the chat function. Add `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`, `MAX_OUTPUT_TOKENS`) under **Settings → Environment Variables**, then redeploy.

### Strict rules

| Rule | Where |
| --- | --- |
| **Strict system prompt.** All of `services.json` is placed in the system prompt, and the model must answer only from it. | `SYSTEM_PROMPT` in `lib/sewa-sathi.js` |
| **Fixed refusal message.** For off-topic questions the model returns the `OUT_OF_SCOPE` token. The server replaces it with the fixed `REFUSAL_MESSAGE`, so the wording is always the same. Blocked or empty replies get the same message. | `REFUSAL_MESSAGE` in `lib/sewa-sathi.js` |
| **Short output limit.** `maxOutputTokens` (default 300, set by `MAX_OUTPUT_TOKENS`), a 1200-character cap on replies, and a 500-character cap on questions keep messages WhatsApp-sized. | `lib/sewa-sathi.js` |

All rules for the WhatsApp bot, with the full system prompt, are in [WHATSAPP_BOT_RULES.md](WHATSAPP_BOT_RULES.md). It is generated, so after changing services or rules run `npm run rules`.

### Files

- `lib/sewa-sathi.js`: system prompt, rules and Gemini call (shared by local server and Vercel)
- `api/chat.js`: Vercel serverless function for `/api/chat`
- `server.js`: local server for `npm start`
- `public/services.json`: data for all 17 services. To add a service, add an entry here (and optionally an icon in `public/app.js`); the prompt, sidebar service list, search and portal links update automatically.
- `public/`: chat UI (full-screen chat with a sidebar for services, how it works, safety and portals)
- `WHATSAPP_BOT_RULES.md`: every rule and message in one file, ready to add to the WhatsApp bot (built by `scripts/build-whatsapp-rules.js`)

> The fees and timelines in `public/services.json` are prototype data. Verify them with official sources before a public launch.
