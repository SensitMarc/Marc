// marc-ai: tiny Cloudflare Worker that lets marcdupuis.ca use Cloudflare's small language model (Workers AI).
//
// Routes (all public, no accounts, no free text accepted from visitors):
//   GET|POST /barks -> { lines: { start:[..], stomp:[..], bone:[..], steak:[..], hurt:[..], die:[..], win:[..] }, source: "ai" | "default" }
//
// How it stays cheap and safe:
//   - Visitors never send text. The game asks for a fixed set of event names, so there is nothing to inject into the prompt.
//   - One model call (the 1B Llama, about 300 output tokens) produces a whole batch of lines. The batch is cached at the edge for a day and
//     shared by every visitor in that data centre, so the model runs a handful of times a day at most.
//   - Every line from the model is validated (length, no links, blocked words). Anything unusable is replaced with a hand-written default.
//   - If the model fails, the hand-written defaults are returned, so the game never depends on the model.

const ORIGINS = ["https://www.marcdupuis.ca", "https://marcdupuis.ca"];
const MODEL = "@cf/meta/llama-3.2-1b-instruct";   // smallest Llama on Workers AI: cheapest in neurons
const BATCH_MINUTES = 24 * 60;                     // one generated batch is reused for a day
const FAIL_MINUTES = 10;                           // after a failure, serve defaults this long before trying the model again
const PER_EVENT = 4;                               // lines kept per event

const EVENTS = {
  start: "the adventure begins and she is excited to run",
  stomp: "she just bounced on top of an angry squirrel or crow",
  bone: "she grabbed a tasty bone",
  steak: "she found a juicy steak and feels strong and fluffy",
  hurt: "she got bumped and the steak power wore off",
  die: "she tumbled and lost a life but will try again",
  win: "she reached her cosy doghouse and made it home",
};

const DEFAULTS = {
  start: ["Let's go!", "Zoomies time!", "Home is that way!", "Adventure awaits!", "Ears up, paws ready!"],
  stomp: ["Squirrel? Nope!", "Boing!", "Not today, fuzzy!", "Bounce bounce!", "Sorry, not sorry!"],
  bone: ["Yum!", "Bone appetit!", "Crunchy!", "Mine now!", "Treat time!"],
  steak: ["Steak! Yes!", "Fluffy and mighty!", "Best day ever!", "Power snack!", "Now we're talking!"],
  hurt: ["Oof!", "Ouch! Still going.", "That tickled?", "Shake it off!", "Rude!"],
  die: ["Oops, again!", "Whoopsie!", "One more try!", "Ruff luck!", "Nap first, then go!"],
  win: ["Home sweet home!", "I did it!", "Best. Walk. Ever.", "Snack and snooze time!", "Good dog, me!"],
};

const SYSTEM = [
  "You write tiny speech-bubble lines for Maya, a cheerful, playful Shih Tzu hero in a family-friendly platformer game.",
  "Write in first person, in Maya's voice: warm, funny, a little cheeky. Dog puns are welcome.",
  "Each line is 2 to 6 words and under 32 characters. No emojis, no hashtags, no links, no quotation marks.",
  "Never mention violence, death, blood or anything scary. Squirrels and crows are just grumpy neighbours.",
  "Write exactly " + PER_EVENT + " different lines for each event. Use this exact format, one line per row: event | line",
  "Output only those rows. No numbering, no headings, no extra words.",
].join(" ");

const BAD = /https?:|www\.|@|#|\b(damn|hell|shit|fuck|crap|kill\w*|die[sd]?|dead|death|blood\w*|murder\w*|hate|stupid|idiot)\b/i;
const clean = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);

function parseLines(raw) {
  const out = {};
  const re = new RegExp("^\\s*(?:\\d+[.)]\\s*|[-*]\\s*)?\\**\\s*(" + Object.keys(EVENTS).join("|") + ")\\s*\\**\\s*[|:]\\s*(.+?)\\s*$", "i");
  for (const row of String(raw || "").split("\n")) {
    const m = re.exec(row);
    if (!m) continue;
    const ev = m[1].toLowerCase();
    const line = clean(m[2].replace(/^["“']+|["”']+$/g, ""), 40);
    if (line.length < 3 || line.length > 32 || BAD.test(line)) continue;
    const list = out[ev] || (out[ev] = []);
    if (!list.some((x) => x.toLowerCase() === line.toLowerCase()) && list.length < PER_EVENT) list.push(line);
  }
  return out;
}

// Keep only good AI lines, then top up each event with the hand-written defaults.
function merge(ai) {
  const lines = {};
  let used = false;
  for (const ev of Object.keys(EVENTS)) {
    const got = (ai && ai[ev]) || [];
    if (got.length) used = true;
    lines[ev] = got.concat(DEFAULTS[ev].filter((d) => !got.includes(d))).slice(0, PER_EVENT + 2);
  }
  return { lines, source: used ? "ai" : "default" };
}

async function generate(env) {
  if (!env.AI) return merge(null);
  try {
    const events = Object.keys(EVENTS).map((k) => k + ": " + EVENTS[k]).join("\n");
    const res = await env.AI.run(env.AI_MODEL || MODEL, {
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: "Events:\n" + events + "\n\nWrite the lines now." },
      ],
      max_tokens: 300,
      temperature: 0.8,
    });
    const raw = res && (res.response || (res.choices && res.choices[0] && res.choices[0].message && res.choices[0].message.content));
    return merge(parseLines(raw));
  } catch (e) {
    console.error("barks model error:", e && e.message);
    return merge(null);
  }
}

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get("Origin") || "";
    const cors = {
      "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin",
    };
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    const url = new URL(request.url);
    if (url.pathname !== "/barks" || (request.method !== "GET" && request.method !== "POST")) {
      return new Response(JSON.stringify({ error: "not_found" }), { status: 404, headers: { "Content-Type": "application/json", ...cors } });
    }
    const key = new Request(url.origin + "/barks?v=1");
    const cache = typeof caches !== "undefined" ? caches.default : null;
    if (cache) {
      const hit = await cache.match(key);
      if (hit) return new Response(hit.body, { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=300", ...cors } });
    }
    const data = await generate(env);
    const body = JSON.stringify(data);
    // Cache failures too, briefly, so a broken model is not asked again on every request.
    const ttl = (data.source === "ai" ? BATCH_MINUTES : FAIL_MINUTES) * 60;
    if (cache) ctx.waitUntil(cache.put(key, new Response(body, { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=" + ttl } })));
    return new Response(body, { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=300", ...cors } });
  },
};
