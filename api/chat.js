// Vercel serverless function: POST /api/chat
import { handleChatPayload } from "../lib/sewa-sathi.js";

async function readJson(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") return JSON.parse(req.body);
  let data = "";
  for await (const chunk of req) {
    data += chunk;
    if (data.length > 20_000) throw new Error("Body too large");
  }
  return JSON.parse(data);
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }
  let payload;
  try {
    payload = await readJson(req);
  } catch {
    return res.status(400).json({ error: "Invalid request body." });
  }
  const { status, body } = await handleChatPayload(payload);
  res.status(status).json(body);
}
