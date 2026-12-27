// Reads control.json from the public repository. The terminal command and the web page write that file.
const CONTROL = "https://raw.githubusercontent.com/riewekai/Motivational-Widget/main/control.json";
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));
const FULL = { maxWidth: "infinity", maxHeight: "infinity" }, LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const INK = "#FFFFFF", GRAY = { light: "#FFFFFFC7", dark: "#FFFFFFB8" }, GOLD = "#FFD57B", DEEP = "#5A000B", GROUND = { light: "#9E0117", dark: "#69040D" };
const t = (s, font, weight = "regular", o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });
const FOLLOW = "Web and terminal", CHOICES = { "Bible verses": "bible", "Motivation": "motivation" };

// Shown until the first load.
const FIRST = [
  { kind: "bible", title: "Psalm 23:1", text: "The LORD is my shepherd; I shall not want." },
  { kind: "motivation", title: "Small steps", text: "One small step still moves you forward." },
  { kind: "bible", title: "Psalm 56:3", text: "What time I am afraid, I will trust in thee." },
  { kind: "motivation", title: "Steady", text: "Go slowly if you must, but keep going." },
];

const kindOf = ctx => CHOICES[settingsOf(ctx).category] ?? ctx.state.show;
const poolOf = ctx => {
  const kind = kindOf(ctx);
  return ctx.state.enabled ? ctx.state.messages.filter(m => kind === "mixed" || m.kind === kind) : [];
};
const span = ctx => ctx.state.every * 60000;
const shift = ms => new Date(ms).getTimezoneOffset() * 60000;
const slotOf = ctx => Math.floor((ctx.now - shift(ctx.now)) / span(ctx));
const startOf = (ctx, slot) => { const guess = slot * span(ctx) + shift(ctx.now); return slot * span(ctx) + shift(guess); };
const at = (ctx, pool, k = 0) => pool[(slotOf(ctx) + ctx.state.skip + k) % pool.length];
// All sizes show the same message. Where it is too long for a small size, that size takes the next one that fits whole.
const SMALL = 62, LOCK = 44;
const fitting = (ctx, pool, limit) => { for (let k = 0; k < pool.length; k++) if (at(ctx, pool, k).text.length <= limit) return at(ctx, pool, k); return at(ctx, pool); };
const when = (ctx, ms) => {
  const hour = { hour: "numeric", minute: "2-digit", hour12: ctx.units?.hours !== 24 };
  const sameDay = new Date(ms).toDateString() === new Date(ctx.now).toDateString();
  return new Intl.DateTimeFormat(ctx.locale, sameDay ? hour : { weekday: "short", ...hour }).format(new Date(ms));
};

const ribbon = h => Path({ d: [["M", 0, 0], ["L", 1, 0], ["L", 1, 1], ["L", 0.5, 1 - 10 / h], ["L", 0, 1], ["Z"]], fill: GOLD, width: 36, height: h });
const key = (icon, label, action, color) => Button({ action }, Icon(icon, { label, font: 28, weight: "semibold", color, width: 36, height: 36 }));
const empty = ctx => VStack({ align: "leading", spacing: 6, ...FULL, frameAlign: "topLeading" },
  t(ctx.state.enabled ? "No messages" : "Paused", 20, "bold"),
  t(ctx.state.enabled ? "None approved yet" : "Messages are off", 15, "regular", { color: GRAY, lineLimit: 2 }));

const hero = (m, size, lines, o = {}) => VStack({ align: "leading", spacing: 6, maxWidth: "infinity", frameAlign: "topLeading", ...o },
  t(m.title, 15, "regular", { color: GRAY, minScale: 0.7, ...LEFT }),
  t(m.text, size, "bold", { lineLimit: lines, accentable: true, ...LEFT }));

const upNext = (ctx, pool, row, refresh) => ZStack({ align: "topTrailing", ...FULL }, List({ id: "next", spacing: 0 },
  Header({ height: 32, padding: { trailing: refresh ? 32 : 0 } }, t("Up next", 17, "semibold", LEFT)),
  Array.from({ length: Math.min(pool.length - 1, 40) }, (_, i) => {
    const m = at(ctx, pool, i + 1);
    return HStack({ id: "n" + i, spacing: 8, height: row, maxWidth: "infinity" },
      t(m.title, 15, "semibold", { minScale: 0.6, ...LEFT }),
      t(when(ctx, startOf(ctx, slotOf(ctx) + i + 1)), 15, "regular", { color: GRAY, fixedSize: true }));
  })),
  refresh && Button({ action: "refresh" }, Icon("arrow-clockwise", { label: "Refresh", font: 17, color: GRAY, width: 32, height: 32, frameAlign: "trailing" })));

const mix = (ctx, width) => {
  const all = ctx.state.messages, bible = all.filter(m => m.kind === "bible").length, other = all.length - bible;
  const room = width - 4, left = all.length ? Math.max(12, Math.min(room - 12, room * bible / all.length)) : room / 2;
  return VStack({ align: "leading", spacing: 8, ...LEFT },
    t("Approved messages", 17, "semibold", LEFT),
    HStack({ spacing: 4 }, Capsule({ fill: GOLD, width: left, height: 12 }), Capsule({ fill: { color: INK, opacity: 0.45 }, width: room - left, height: 12 })),
    HStack({ spacing: 8 }, t(bible + " Bible", 15, "regular", LEFT), t(other + " motivation", 15, "regular", { maxWidth: "infinity", frameAlign: "trailing" })));
};

widget = {
  layout: 2,
  settings: { category: { title: "Category", type: "list", choices: [FOLLOW, ...Object.keys(CHOICES)], default: FOLLOW } },
  initialState: { enabled: true, show: "mixed", every: 240, messages: FIRST, skip: 0 },
  refreshMinutes: 30,
  leftOut: { small: ["refresh"] },
  async load(ctx) {
    const r = await fetch(CONTROL);
    if (!r.ok) throw new Error("HTTP " + r.status + " for the control file: " + (await r.text()).slice(0, 200));
    const c = await r.json();
    if (!Array.isArray(c?.messages)) throw new Error("The control file has no messages");
    ctx.state.enabled = c.enabled !== false;
    ctx.state.show = ["bible", "motivation"].includes(c.show) ? c.show : "mixed";
    ctx.state.every = Math.min(10080, Math.max(15, Math.round(Number(c.changeEveryMinutes)) || 240));
    ctx.state.messages = c.messages.filter(m => m && m.approved === true && typeof m.text === "string" && m.text).slice(0, 200)
      .map(m => ({ kind: m.kind === "bible" ? "bible" : "motivation", title: String(m.title || "Motivation").slice(0, 24), text: m.text.slice(0, 110) }));
  },
  actions: {
    next(ctx) {
      const pool = poolOf(ctx), limit = ctx.family === "small" ? SMALL : 999;
      if (!pool.length) return;
      const before = fitting(ctx, pool, limit);
      for (let k = 0; k < pool.length; k++) {
        ctx.state.skip = (ctx.state.skip + 1) % pool.length;
        if (fitting(ctx, pool, limit) !== before) return;
      }
    },
    async refresh(ctx) { await widget.load(ctx); },
  },
  timeline(ctx) {
    const slot = slotOf(ctx);
    return [1, 2, 3, 4, 5, 6].map(k => ({ at: startOf(ctx, slot + k) + 1000, state: {} })).filter(e => e.at > ctx.now);
  },
  render(ctx) {
    const f = ctx.family, small = f === "small", medium = f === "medium", wide = f === "extraWide", xl = f === "extraLarge";
    const pool = poolOf(ctx), m = pool.length ? fitting(ctx, pool, small ? SMALL : 999) : null, n = m ? m.text.length : 0;
    const h = small || medium ? 58 : 76;
    const page = body => ZStack({ fullBleed: true, padding: 0, ...FULL, align: "topTrailing", containerBackground: { linear: [GROUND, GROUND] }, tint: GOLD, color: INK, design: "rounded", lineGap: 0 },
      VStack({ padding: { trailing: 18 }, height: ctx.height, frameAlign: "top" }, ribbon(h)),
      VStack({ padding: 20, ...FULL, frameAlign: "topLeading" }, body),
      VStack({ padding: { top: 16, bottom: 16, trailing: 18 }, align: "trailing", spacing: 0, height: ctx.height },
        m ? key("caret-right", "Next message", "next", DEEP) : key("arrow-clockwise", "Refresh", "refresh", DEEP),
        Spacer(),
        (medium || wide) && m ? VStack({ margin: { bottom: 4, trailing: 2 } }, Button({ action: "refresh" }, Icon("arrow-clockwise", { label: "Refresh", font: 17, color: GRAY, width: 32, height: 32, frameAlign: "bottomTrailing" }))) : null));
    if (!m) return page(VStack({ padding: { trailing: 40 }, ...FULL, frameAlign: "topLeading" }, empty(ctx)));

    if (small) return page(VStack({ align: "leading", spacing: 0, ...FULL, frameAlign: "topLeading" },
      VStack({ height: 40, ...LEFT, frameAlign: "topLeading", padding: { trailing: 38 } }, t(m.title, 13, "regular", { color: GRAY, lineLimit: 2, minScale: 0.7, ...LEFT })),
      Spacer({ minLength: 0 }),
      t(m.text, 13, "bold", { lineLimit: n > SMALL ? 7 : 5, minScale: n > SMALL ? 0.6 : 1, height: 80, frameAlign: "bottomLeading", accentable: true, maxWidth: "infinity" })));
    if (medium) return page(VStack({ align: "leading", spacing: 0, ...FULL, padding: { trailing: 52 } },
      hero(m, n <= 44 ? 20 : n <= 58 ? 17 : n <= 90 ? 15 : 13, n <= 58 ? 3 : 4), Spacer({ minLength: 4 }),
      pool.length > 1 ? t("Next at " + when(ctx, startOf(ctx, slotOf(ctx) + 1)) + ": " + at(ctx, pool, 1).title, 13, "regular", { color: GRAY, minScale: 0.7, ...LEFT }) : null));

    const size = wide ? (n <= 42 ? 34 : n <= 80 ? 28 : 20) : n <= 42 ? 28 : n <= 80 ? 20 : 17;
    const top = (height, trailing = 52) => hero(m, size, 6, { height, padding: { trailing } });
    const list = pool.length > 1 ? upNext(ctx, pool, wide ? (ctx.height - 72) / 7 : xl ? (ctx.height - 323) / 7 : 32, !wide) : VStack({ ...FULL, frameAlign: "topLeading" }, t("Only one message approved", 15, "regular", { color: GRAY, ...LEFT }));
    if (wide) return page(HStack({ spacing: 32, align: "top", ...FULL },
      VStack({ align: "leading", spacing: 16, ...FULL, frameAlign: "topLeading" }, top(200, 0), Spacer(), mix(ctx, 335)),
      VStack({ ...FULL, padding: { trailing: 52 } }, list)));
    return page(VStack({ align: "leading", spacing: 12, ...FULL, frameAlign: "topLeading" },
      top(xl ? 160 : 146),
      list,
      xl ? mix(ctx, 302) : null));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const p = poolOf(ctx), m = p.length ? at(ctx, p) : null; return Icon(m?.kind === "bible" ? "book-open" : m ? "sun-horizon" : "pause", { font: 28, label: "Daily encouragement" }); },
    rectangular: ctx => {
      const p = poolOf(ctx), m = p.length ? fitting(ctx, p, LOCK) : null;
      return VStack({ align: "leading", spacing: 0, ...LEFT }, m ? Text(m.text, { font: 15, weight: "semibold", lineLimit: m.text.length > LOCK ? 5 : 3, minScale: m.text.length > LOCK ? 0.6 : 1, ...LEFT }) : Text("Messages paused", { font: 15, weight: "semibold", lineLimit: 1 }));
    },
    inline: ctx => { const p = poolOf(ctx), m = p.length ? at(ctx, p) : null; return Text(m ? m.title : "Messages paused"); },
  },
};
