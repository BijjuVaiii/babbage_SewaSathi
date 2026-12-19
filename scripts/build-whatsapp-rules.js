// Builds WHATSAPP_BOT_RULES.md from lib/sewa-sathi.js and public/services.json.
// Run after changing services or rules: npm run rules
import { readFileSync, writeFileSync } from "node:fs";
import { REFUSAL_MESSAGE, SYSTEM_RULES, services } from "../lib/sewa-sathi.js";

const template = readFileSync(new URL("./whatsapp-rules.template.md", import.meta.url), "utf8");
const categories = [...new Set(services.services.map((s) => s.category))];

const values = {
  SYSTEM_PROMPT: `${SYSTEM_RULES}\n\nSERVICES DATA (JSON):\n${JSON.stringify(services, null, 2)}`,
  REFUSAL_MESSAGE,
  REFUSAL_MESSAGE_JS: JSON.stringify(REFUSAL_MESSAGE),
  LAST_VERIFIED: services.meta.last_verified,
  CATEGORY_BUTTONS: categories.map((c) => `“${c}”`).join(", "),
};

const output = template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
  if (!(key in values)) throw new Error(`Unknown placeholder ${match}`);
  return values[key];
});

writeFileSync(new URL("../WHATSAPP_BOT_RULES.md", import.meta.url), output);
console.log(`WHATSAPP_BOT_RULES.md updated (${services.services.length} services).`);
