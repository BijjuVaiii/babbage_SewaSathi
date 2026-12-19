const ICONS = {
  citizenship: "🪪", passport: "🛂", national_id: "🆔", voter_id: "🗳️", driving_license: "🚗", nrn: "🌏",
  police_clearance: "👮", birth_certificate: "👶", death_certificate: "🕊️", divorce_certificate: "📜",
  pan: "🧾", tax_filing: "📊", bank_account: "🏦", demat: "📈", ssf: "🛡️", electricity_bill: "💡", water_bill: "🚰",
};
const SUGGESTIONS = [
  "I lost my citizenship, what should I do?",
  "Driving license kasari banaune?",
  "जन्म दर्ता गर्न के के चाहिन्छ?",
  "How much does a passport cost?",
];

const $ = (id) => document.getElementById(id);
const app = $("app");
const messagesEl = $("messages");
const input = $("input");
const sendBtn = $("sendBtn");
const mobile = window.matchMedia("(max-width: 860px)");

let history = [];
let services = null;
let busy = false;

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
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
      return /^(- )?source:/i.test(line.trim()) ? `<span class="source">✔ ${html.replace(/^- /, "")}</span>` : html;
    })
    .join("\n");
}

/* ---------- Chat ---------- */

function thread() {
  let inner = messagesEl.querySelector(".thread-inner");
  if (!inner) {
    inner = document.createElement("div");
    inner.className = "thread-inner";
    messagesEl.appendChild(inner);
  }
  return inner;
}

function addMessage(role, text, variant = "") {
  const wrap = document.createElement("div");
  wrap.className = `msg ${role} ${variant}`.trim();
  const body = role === "user" ? escapeHtml(text) : formatReply(text);
  wrap.innerHTML = `${role === "bot" ? '<img class="avatar" src="/logo.png" alt="" />' : ""}<div class="body">${body}</div>`;
  thread().appendChild(wrap);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return wrap;
}

function showTyping() {
  const el = addMessage("bot", "");
  el.querySelector(".body").innerHTML = '<span class="typing"><span></span><span></span><span></span></span>';
  return el;
}

function resetChat() {
  history = [];
  messagesEl.innerHTML = "";
  app.classList.remove("chatting");
  input.value = "";
  updateComposer();
  input.focus();
}

async function send(text) {
  const message = text.trim();
  if (!message || busy) return;
  busy = true;
  sendBtn.disabled = true;
  app.classList.add("chatting");
  input.value = "";
  updateComposer();
  addMessage("user", message);
  const typing = showTyping();

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, history }),
    });
    const data = await res.json().catch(() => ({ error: "The server sent an unexpected response. Please try again." }));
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

function updateComposer() {
  $("counter").textContent = `${input.value.length}/${input.maxLength}`;
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, 200)}px`;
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

/* ---------- Sidebar ---------- */

function toggleSidebar(open) {
  if (mobile.matches) app.classList.toggle("sidebar-open", open ?? !app.classList.contains("sidebar-open"));
  else app.classList.toggle("collapsed", open === undefined ? undefined : !open);
}

function renderServiceList() {
  const query = $("serviceSearch").value.trim().toLowerCase();
  const groups = new Map();
  for (const s of services.services) {
    const haystack = [s.name, s.name_ne, s.category, ...s.cases].join(" ").toLowerCase();
    if (query && !haystack.includes(query)) continue;
    if (!groups.has(s.category)) groups.set(s.category, []);
    groups.get(s.category).push(s);
  }
  const list = $("serviceList");
  list.innerHTML = "";
  for (const [category, items] of groups) {
    const title = document.createElement("div");
    title.className = "cat-title";
    title.textContent = category;
    list.appendChild(title);
    for (const s of items) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "side-item";
      btn.title = `${s.name} · ${s.name_ne}`;
      btn.innerHTML = `<span aria-hidden="true">${ICONS[s.id] || "📄"}</span><span class="name">${escapeHtml(s.name)}</span>`;
      btn.onclick = () => openService(s);
      list.appendChild(btn);
    }
  }
  $("serviceEmpty").hidden = groups.size > 0;
}

/* ---------- Dialogs ---------- */

function list(items, ordered = false) {
  const tag = ordered ? "ol" : "ul";
  return `<${tag}>${items.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</${tag}>`;
}

function openDialog(html) {
  $("dialogBody").innerHTML = html;
  if (mobile.matches) toggleSidebar(false);
  $("dialog").showModal();
}

function openService(service) {
  const portal = `<a href="${escapeHtml(service.portal)}" target="_blank" rel="noopener noreferrer">${escapeHtml(service.portal)}</a>`;
  openDialog(`
    <header><h3>${ICONS[service.id] || "📄"} ${escapeHtml(service.name)}</h3><p>${escapeHtml(service.name_ne)} · ${escapeHtml(service.category)}</p></header>
    <div class="content">
      <h4>Cases covered</h4><div class="tags">${service.cases.map((c) => `<span class="tag">${escapeHtml(c)}</span>`).join("")}</div>
      <h4>Documents checklist</h4>${list(service.documents)}
      <h4>Fees</h4>${list(Object.values(service.fees))}
      ${service.fees_source ? `<p class="fee-source">Fee source: ${formatReply(service.fees_source)}</p>` : ""}
      <h4>Steps</h4>${list(service.steps, true)}
      <h4>Where to go</h4><p>${escapeHtml(service.where)}<br />${portal}</p>
      <h4>Processing time</h4><p>${escapeHtml(service.processing_time)}</p>
      <p class="note">Source: ${escapeHtml(service.source)} · Last verified: ${escapeHtml(services.meta.last_verified)}<br />${escapeHtml(services.meta.disclaimer)}</p>
      <button class="ask" type="button" id="askBtn">Ask Sewa Sathi about this</button>
    </div>`);
  $("askBtn").onclick = () => {
    $("dialog").close();
    send(`Help me with ${service.name}. What should I do first?`);
  };
}

const INFO = {
  how: () => `
    <header><h3>🧭 How it works</h3><p>कसरी काम गर्छ</p></header>
    <div class="content">
      <ol class="steps">
        <li><b>1</b><div><strong>Ask your question</strong><br />Type in English, नेपाली or Romanized Nepali. Say if it is first-time, renewal or a lost document.</div></li>
        <li><b>2</b><div><strong>Get your checklist</strong><br />See the documents, fees, processing time and the correct order of steps for your case.</div></li>
        <li><b>3</b><div><strong>Go once, fully prepared</strong><br />Visit the right office or portal with everything ready. Confirm details with the office before you go.</div></li>
      </ol>
      <p class="note">Every answer comes from Sewa Sathi's verified service data and shows its official source.</p>
    </div>`,
  safety: () => `
    <header><h3>🔒 Safety tips</h3><p>सुरक्षित रहनुहोस्</p></header>
    <div class="content">
      <ul>
        <li>Never share your <strong>PIN, OTP, password</strong>, card or account number in any chat.</li>
        <li>Pay only through official portals, your bank app or licensed wallets.</li>
        <li>Banks, NEA and government offices will never ask for your OTP by phone or message.</li>
        <li>Be careful with links in SMS or social media that ask you to "verify" your account.</li>
        <li>Official fees are paid at the office, bank or official portal, never to an agent's personal account.</li>
      </ul>
    </div>`,
  portals: () => {
    const seen = new Map();
    for (const s of services.services) {
      const host = new URL(s.portal).hostname.replace(/^www\./, "");
      if (!seen.has(host)) seen.set(host, { url: s.portal, name: s.source.split(/[;(]/)[0].trim() });
    }
    const items = [...seen.entries()]
      .map(([host, p]) => `<li><a href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer"><span>${escapeHtml(p.name)}</span><small>${escapeHtml(host)} ↗</small></a></li>`)
      .join("");
    return `
      <header><h3>🏛️ Official portals</h3><p>Government departments and providers we cite</p></header>
      <div class="content"><ul class="portal-list">${items}</ul></div>`;
  },
  about: () => `
    <header><h3>ℹ️ About Sewa Sathi</h3><p>सधैँ तपाईंको साथमा · Always by your side</p></header>
    <div class="content">
      <p>Sewa Sathi is an independent civic guidance service for Nepal. It tells you which documents to bring, what it costs, where to go and in what order.</p>
      <p>It is <strong>not a government website</strong> and is not affiliated with any government office, bank, depository or utility. It gives guidance only: it does not make payments, log in to accounts or submit applications.</p>
      <h4>Our principles</h4>
      <ul>
        <li>We never sell personal data</li>
        <li>We never act as a paid middleman</li>
        <li>Sponsors never influence official answers</li>
      </ul>
      <p class="note">${escapeHtml(services.meta.disclaimer)}</p>
    </div>`,
};

/* ---------- Init ---------- */

async function loadServices() {
  services = await (await fetch("/services.json")).json();
  const verified = new Date(services.meta.last_verified).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  $("verified").textContent = `Information last verified: ${verified}`;
  $("serviceCount").textContent = services.services.length;
  renderServiceList();
}

$("chatForm").addEventListener("submit", (e) => {
  e.preventDefault();
  send(input.value);
});
input.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    send(input.value);
  }
});
input.addEventListener("input", updateComposer);
$("newChat").addEventListener("click", () => {
  resetChat();
  if (mobile.matches) toggleSidebar(false);
});
$("toggleSidebar").addEventListener("click", () => toggleSidebar());
$("closeSidebar").addEventListener("click", () => toggleSidebar(false));
$("scrim").addEventListener("click", () => toggleSidebar(false));
$("serviceSearch").addEventListener("input", renderServiceList);
document.querySelectorAll("[data-info]").forEach((btn) => {
  btn.addEventListener("click", () => services && openDialog(INFO[btn.dataset.info]()));
});

renderSuggestions();
updateComposer();
loadServices();
input.focus();
