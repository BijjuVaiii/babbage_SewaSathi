const ICONS = { passport: "🛂", pan: "🧾", bank_account: "🏦", electricity_bill: "💡" };
const SUGGESTIONS = [
  "What documents do I need for a new passport?",
  "PAN kasari banaune?",
  "बैंक खाता खोल्न के के चाहिन्छ?",
  "My electricity bill is too high, what should I do?",
];

const $ = (id) => document.getElementById(id);
const messagesEl = $("messages");
const form = $("chatForm");
const input = $("input");
const sendBtn = $("sendBtn");

let history = [];
let services = null;
let busy = false;

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

// Minimal, safe formatting: WhatsApp-style *bold*, links, and a highlighted source line.
function formatReply(text) {
  return escapeHtml(text)
    .split("\n")
    .map((line) => {
      const html = line
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/\*(.+?)\*/g, "<strong>$1</strong>")
        .replace(/(https?:\/\/[^\s)]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
      return /^source:/i.test(line.trim()) ? `<span class="source">${html}</span>` : html;
    })
    .join("\n");
}

function time() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function addMessage(role, text, variant = "") {
  const wrap = document.createElement("div");
  wrap.className = `msg ${role} ${variant}`.trim();
  const body = role === "user" ? escapeHtml(text) : formatReply(text);
  wrap.innerHTML = `${role === "bot" ? '<img class="avatar" src="/logo.png" alt="" />' : ""}<div class="bubble">${body}<span class="meta">${time()}${role === "user" ? " ✓✓" : ""}</span></div>`;
  messagesEl.appendChild(wrap);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return wrap;
}

function showTyping() {
  const el = addMessage("bot", "");
  el.querySelector(".bubble").innerHTML = '<span class="typing"><span></span><span></span><span></span></span>';
  return el;
}

function welcome() {
  messagesEl.innerHTML = "";
  addMessage(
    "bot",
    "*नमस्ते! I'm Sewa Sathi.* 🙏\nI can guide you on:\n- 🛂 Passport\n- 🧾 PAN registration & tax filing basics\n- 🏦 Bank account opening (KYC)\n- 💡 NEA electricity bill\n\nAsk in English or नेपाली. Never share your PIN, OTP or passwords here."
  );
}

function renderSuggestions() {
  for (const text of SUGGESTIONS) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip";
    chip.textContent = text;
    chip.onclick = () => send(text);
    $("suggestions").appendChild(chip);
  }
}

async function send(text) {
  const message = text.trim();
  if (!message || busy) return;
  busy = true;
  sendBtn.disabled = true;
  input.value = "";
  updateCounter();
  addMessage("user", message);
  const typing = showTyping();

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, history }),
    });
    const data = await res.json();
    typing.remove();
    if (!res.ok) throw new Error(data.error || "Something went wrong.");
    addMessage("bot", data.reply, data.refused ? "refused" : "");
    history.push({ role: "user", text: message }, { role: "model", text: data.reply });
    history = history.slice(-12);
  } catch (err) {
    typing.remove();
    addMessage("bot", `⚠️ ${err.message}`, "error");
  } finally {
    busy = false;
    sendBtn.disabled = false;
    input.focus();
  }
}

function updateCounter() {
  $("counter").textContent = `${input.value.length}/${input.maxLength}`;
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, 120)}px`;
}

function list(items, ordered = false) {
  const tag = ordered ? "ol" : "ul";
  return `<${tag}>${items.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</${tag}>`;
}

function openService(service) {
  const portal = service.portal.startsWith("http")
    ? `<a href="${escapeHtml(service.portal)}" target="_blank" rel="noopener noreferrer">${escapeHtml(service.portal)}</a>`
    : escapeHtml(service.portal);
  $("dialogBody").innerHTML = `
    <header><h3>${ICONS[service.id] || "📄"} ${escapeHtml(service.name)}</h3><p>${escapeHtml(service.name_ne)} · ${escapeHtml(service.category)}</p></header>
    <div class="content">
      <h4>Cases covered</h4><div class="tags">${service.cases.map((c) => `<span class="tag">${escapeHtml(c)}</span>`).join("")}</div>
      <h4>Documents checklist</h4>${list(service.documents)}
      <h4>Fees</h4>${list(Object.values(service.fees).map(String))}
      <h4>Steps</h4>${list(service.steps, true)}
      <h4>Where to go</h4><p>${escapeHtml(service.where)}<br />${portal}</p>
      <h4>Processing time</h4><p>${escapeHtml(service.processing_time)}</p>
      <p class="verified">✅ Source: ${escapeHtml(service.source)} · Last verified: ${escapeHtml(services.meta.last_verified)}<br />${escapeHtml(services.meta.disclaimer)}</p>
      <button class="ask" type="button" id="askBtn">Ask Sewa Sathi about this</button>
    </div>`;
  $("askBtn").onclick = () => {
    $("serviceDialog").close();
    send(`Help me with ${service.name}. What should I do first?`);
  };
  $("serviceDialog").showModal();
}

async function loadServices() {
  services = await (await fetch("/services.json")).json();
  const verified = new Date(services.meta.last_verified).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  $("verifiedTop").textContent = `Information last verified: ${verified}`;

  for (const s of services.services) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "service-card card";
    btn.innerHTML = `<span class="icon">${ICONS[s.id] || "📄"}</span>
      <span class="cat">${escapeHtml(s.category)}</span>
      <strong>${escapeHtml(s.name)}</strong>
      <small>${escapeHtml(s.name_ne)}</small>
      <span class="more">View checklist →</span>`;
    btn.onclick = () => openService(s);
    $("serviceList").appendChild(btn);

    const li = document.createElement("li");
    li.textContent = s.name.split(" (")[0];
    $("footerServices").appendChild(li);
  }
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  send(input.value);
});
input.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    send(input.value);
  }
});
input.addEventListener("input", updateCounter);
$("clearBtn").addEventListener("click", () => {
  history = [];
  welcome();
});

$("year").textContent = new Date().getFullYear();
welcome();
renderSuggestions();
updateCounter();
loadServices();
