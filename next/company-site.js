/* Company website: shared behaviour. No dependencies. */
(function () {
  "use strict";

  var DEFAULT_COMPANY = "Wildcard";
  var DATA = window.CLAUDE_COMPANY_DATA || null;
  var SVGNS = "http://www.w3.org/2000/svg";
  var THEME_KEY = "company-theme";
  var DRAFT_KEY = "company-feedback-draft";
  var DEG = String.fromCharCode(176);
  var MIDDOT = String.fromCharCode(183);
  var NDASH = String.fromCharCode(8211);
  var MINUS = String.fromCharCode(8722);
  var PLUSMN = String.fromCharCode(177);
  var TIMES = String.fromCharCode(215);

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function storeGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function storeSet(k, v) { try { window.localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function storeDel(k) { try { window.localStorage.removeItem(k); return true; } catch (e) { return false; } }
  function svg(name, attrs, text) {
    var n = document.createElementNS(SVGNS, name), k;
    for (k in attrs) { if (Object.prototype.hasOwnProperty.call(attrs, k)) { n.setAttribute(k, attrs[k]); } }
    if (text !== undefined) { n.textContent = text; }
    return n;
  }
  function signed(v, digits) { return (v < 0 ? MINUS : "+") + Math.abs(v).toFixed(digits); }
  function fire(name) {
    var ev;
    try { ev = new window.Event(name); } catch (e) { ev = document.createEvent("Event"); ev.initEvent(name, false, false); }
    document.dispatchEvent(ev);
  }
  function reducedMotion() { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function onResize(el, fn) {
    var last = -1;
    function run() { var w = el.clientWidth; if (w && w !== last) { last = w; fn(w); } }
    if (window.ResizeObserver) { new window.ResizeObserver(run).observe(el); } else { window.addEventListener("resize", run); }
    run();
  }

  /* ---------- theme ---------- */

  function currentTheme() {
    var t = document.documentElement.getAttribute("data-theme");
    if (t === "dark" || t === "light") { return t; }
    return (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light";
  }
  function initTheme() {
    var btn = $("[data-theme-toggle]");
    function label() { if (btn) { btn.setAttribute("aria-label", currentTheme() === "dark" ? "Switch to light theme" : "Switch to dark theme"); } }
    if (btn) {
      btn.addEventListener("click", function () {
        var next = currentTheme() === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", next);
        storeSet(THEME_KEY, next);
        label();
        fire("company-theme");
      });
    }
    label();
    if (window.matchMedia) {
      var mq = window.matchMedia("(prefers-color-scheme: dark)");
      var h = function () { label(); fire("company-theme"); };
      if (mq.addEventListener) { mq.addEventListener("change", h); } else if (mq.addListener) { mq.addListener(h); }
    }
  }

  /* ---------- navigation ---------- */

  function initNav() {
    var btn = $("[data-menu]"), nav = $("#site-nav");
    if (!btn || !nav) { return; }
    function set(open) {
      nav.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }
    btn.addEventListener("click", function () { set(!nav.classList.contains("open")); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) { set(false); btn.focus(); }
    });
    nav.addEventListener("click", function (e) { if (e.target && e.target.closest && e.target.closest("a")) { set(false); } });

    document.addEventListener("click", function (e) {
      if (!btn.contains(e.target) && !nav.contains(e.target)) { set(false); }
    });
  }

  /* ---------- appear on scroll ---------- */

  function countUp(el) {
    var target = Number(el.getAttribute("data-count")), t0 = null, dur = 1300;
    if (!isFinite(target) || reducedMotion()) { return; }
    function fmt(v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
    function tick(ts) {
      if (t0 === null) { t0 = ts; }
      var p = clamp((ts - t0) / dur, 0, 1), eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(target * eased);
      if (p < 1) { window.requestAnimationFrame(tick); }
    }
    el.textContent = "0";
    window.requestAnimationFrame(tick);
  }

  /* An element appears once its top edge has come above a line in the window. Anything the reader
     has already scrolled past is therefore shown too: nothing can stay hidden above the fold. */
  function initReveal() {
    var pending = $$(".reveal, .watch");
    function show(el) {
      el.classList.add("in");
      $$("[data-count]", el).forEach(countUp);
    }
    function check() {
      if (!pending.length) { return; }
      var h = window.innerHeight || document.documentElement.clientHeight, rest = [];
      pending.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (!r.width && !r.height) { rest.push(el); return; }
        var line = el.classList.contains("reveal") ? h * 0.93 : h * 0.66;
        if (r.top < line) { show(el); } else { rest.push(el); }
      });
      pending = rest;
      if (!pending.length) {
        window.removeEventListener("scroll", check);
        window.removeEventListener("resize", check);
      }
    }
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    window.addEventListener("load", check);
    document.addEventListener("toggle", check, true);
    document.addEventListener("company-view", check);
    check();
  }

  /* ---------- operator configuration: company name and public destinations ---------- */

  var titleTemplate = document.title;
  var activeConfig = { company: DEFAULT_COMPANY, downloadUrl: null, contactEmail: null };

  function cleanConfig(cfg) {
    cfg = cfg || {};
    var out = { company: DEFAULT_COMPANY, downloadUrl: null, contactEmail: null };
    if (typeof cfg.company === "string" && cfg.company.trim()) { out.company = cfg.company.trim(); }
    if (typeof cfg.downloadUrl === "string" && /^https?:\/\/[^\s]+$/i.test(cfg.downloadUrl.trim())) { out.downloadUrl = cfg.downloadUrl.trim(); }
    if (typeof cfg.contactEmail === "string" && /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(cfg.contactEmail.trim())) { out.contactEmail = cfg.contactEmail.trim(); }
    return out;
  }

  function applyConfig(cfg) {
    var c = cleanConfig(cfg);
    activeConfig = c;
    $$("[data-company]").forEach(function (n) { n.textContent = c.company; });
    document.title = titleTemplate.split(DEFAULT_COMPANY).join(c.company);
    var flags = {
      "download-set": !!c.downloadUrl, "download-unset": !c.downloadUrl,
      "contact-set": !!c.contactEmail, "contact-unset": !c.contactEmail
    };
    $$("[data-when]").forEach(function (n) { n.hidden = !flags[n.getAttribute("data-when")]; });
    $$("[data-download-link]").forEach(function (a) {
      if (c.downloadUrl) { a.setAttribute("href", c.downloadUrl); } else { a.removeAttribute("href"); }
    });
    $$("[data-download-address]").forEach(function (n) { n.textContent = c.downloadUrl || ""; });
    $$("[data-contact-link]").forEach(function (a) {
      if (c.contactEmail) { a.setAttribute("href", "mailto:" + c.contactEmail); a.textContent = c.contactEmail; }
      else { a.removeAttribute("href"); a.textContent = ""; }
    });
    fire("company-config");
    return c;
  }

  /* ---------- figure: recorded step responses ---------- */

  var TRACE_NOTES = { "11/50/0": "slow", "3/200/0": "overshoots", "3/130/0": "from Identify" };

  function initStepExplorer(root) {
    var host = $("[data-plot]", root), seg = $("[data-seg]", root), readout = $("[data-readout]", root), hover = $("[data-hover]", root);
    if (!DATA || !host) { return; }
    var series = DATA.stepTraces.map(function (g) {
      var y0 = g.sp[0], m = null, i;
      for (i = 0; i < DATA.stepMetrics.length; i++) {
        var r = DATA.stepMetrics[i];
        if (r.round === g.round && r.gains === g.gains && r.step === g.step) { m = r; break; }
      }
      return { g: g, yaw: g.yaw.map(function (v) { return v - y0; }), sp: g.sp.map(function (v) { return v - y0; }), m: m };
    });
    var sel = series.length - 1, width = 0, geo = null, cursor = null;
    var lo = 0, hi = 0;
    series.forEach(function (s) { s.yaw.forEach(function (v) { if (v < lo) { lo = v; } if (v > hi) { hi = v; } }); });
    var yMin = Math.floor(lo) - 2, yMax = Math.ceil(hi) + 2, tMin = series[0].g.t[0], tMax = series[0].g.t[series[0].g.t.length - 1];
    var target = series[0].g.step;

    if (seg) {
      series.forEach(function (s, i) {
        var b = document.createElement("button");
        b.type = "button";
        b.textContent = s.g.gains.split("/").join(" / ") + (TRACE_NOTES[s.g.gains] ? "  " + MIDDOT + "  " + TRACE_NOTES[s.g.gains] : "");
        b.setAttribute("aria-pressed", i === sel ? "true" : "false");
        b.addEventListener("click", function () { sel = i; update(); });
        seg.appendChild(b);
      });
    }

    function path(vals, t) {
      var d = "", i;
      for (i = 0; i < vals.length; i++) { d += (i ? "L" : "M") + geo.x(t[i]).toFixed(1) + " " + geo.y(vals[i]).toFixed(1); }
      return d;
    }

    function draw() {
      var w = width;
      var h = Math.round(clamp(w * 0.54, 220, 350));
      var m = { l: 40, r: 14, t: 12, b: 28 };
      geo = {
        x: function (t) { return m.l + (t - tMin) / (tMax - tMin) * (w - m.l - m.r); },
        y: function (v) { return m.t + (yMax - v) / (yMax - yMin) * (h - m.t - m.b); },
        t: function (px) { return tMin + (px - m.l) / (w - m.l - m.r) * (tMax - tMin); }
      };
      while (host.firstChild) { host.removeChild(host.firstChild); }
      var s = svg("svg", { "class": "plot", width: w, height: h, viewBox: "0 0 " + w + " " + h, role: "img",
        "aria-label": "Recorded yaw response to a " + target + " degree setpoint step for three gain sets. Selected: " + series[sel].g.gains + "." });
      s.appendChild(svg("rect", { "class": "band", x: m.l, y: geo.y(target + 1), width: w - m.l - m.r, height: geo.y(target - 1) - geo.y(target + 1) }));
      var v, tx;
      for (v = 0; v <= yMax; v += 10) {
        s.appendChild(svg("line", { "class": "gridline", x1: m.l, x2: w - m.r, y1: geo.y(v), y2: geo.y(v) }));
        s.appendChild(svg("text", { x: m.l - 7, y: geo.y(v) + 4, "text-anchor": "end" }, v + DEG));
      }
      for (tx = 0; tx <= tMax + 1e-9; tx += 0.5) {
        s.appendChild(svg("line", { "class": "gridline", x1: geo.x(tx), x2: geo.x(tx), y1: m.t, y2: h - m.b }));
        s.appendChild(svg("text", { x: geo.x(tx), y: h - 9, "text-anchor": "middle" }, tx === 0 ? "step" : tx.toFixed(1) + " s"));
      }
      s.appendChild(svg("text", { x: w - m.r - 4, y: geo.y(target + 1) - 5, "text-anchor": "end" }, PLUSMN + "1" + DEG + " band"));
      s.appendChild(svg("line", { "class": "axis", x1: m.l, x2: w - m.r, y1: h - m.b, y2: h - m.b }));
      series.forEach(function (sr, i) { if (i !== sel) { s.appendChild(svg("path", { "class": "trace", d: path(sr.yaw, sr.g.t) })); } });
      s.appendChild(svg("path", { "class": "setpoint", d: path(series[sel].sp, series[sel].g.t) }));
      s.appendChild(svg("path", { "class": "trace on", d: path(series[sel].yaw, series[sel].g.t) }));
      cursor = { line: svg("line", { "class": "cursor", y1: m.t, y2: h - m.b, visibility: "hidden" }),
                 dot: svg("circle", { "class": "dot-m on", r: 4, visibility: "hidden" }) };
      s.appendChild(cursor.line); s.appendChild(cursor.dot);
      var hit = svg("rect", { x: m.l, y: m.t, width: w - m.l - m.r, height: h - m.t - m.b, fill: "transparent" });
      s.appendChild(hit);
      function move(e) {
        var box = s.getBoundingClientRect(), t = geo.t(e.clientX - box.left), sr = series[sel];
        var i = clamp(Math.round((t - tMin) / (tMax - tMin) * (sr.g.t.length - 1)), 0, sr.g.t.length - 1);
        var px = geo.x(sr.g.t[i]);
        cursor.line.setAttribute("x1", px); cursor.line.setAttribute("x2", px); cursor.line.setAttribute("visibility", "visible");
        cursor.dot.setAttribute("cx", px); cursor.dot.setAttribute("cy", geo.y(sr.yaw[i])); cursor.dot.setAttribute("visibility", "visible");
        if (hover) {
          hover.textContent = "t " + signed(sr.g.t[i], 2) + " s    yaw " + signed(sr.yaw[i], 2) + DEG + "    setpoint " + signed(sr.sp[i], 0) + DEG + "    (relative to the start)";
        }
      }
      function leave() {
        cursor.line.setAttribute("visibility", "hidden"); cursor.dot.setAttribute("visibility", "hidden");
        if (hover) { hover.textContent = "Move over the plot to read a sample."; }
      }
      hit.addEventListener("pointermove", move);
      hit.addEventListener("pointerdown", move);
      hit.addEventListener("pointerleave", leave);
      host.appendChild(s);
    }

    function update() {
      if (seg) { $$("button", seg).forEach(function (b, i) { b.setAttribute("aria-pressed", i === sel ? "true" : "false"); }); }
      var m = series[sel].m;
      if (readout && m) {
        readout.innerHTML = "";
        [["Rise to 90 %", m.rise.toFixed(2) + " s"], ["Overshoot", m.over.toFixed(1) + " %"],
         ["Within 1" + DEG, m.settle.toFixed(2) + " s"], ["Final error", signed(m.err, 2) + DEG]].forEach(function (p) {
          var d = document.createElement("div"), dt = document.createElement("dt"), dd = document.createElement("dd");
          dt.textContent = p[0]; dd.textContent = p[1]; d.appendChild(dt); d.appendChild(dd); readout.appendChild(d);
        });
      }
      if (hover) { hover.textContent = "Move over the plot to read a sample."; }
      if (width) { draw(); }
    }

    onResize(host, function (w) { width = w; draw(); });
    update();
    root.setAttribute("data-ready", "1");
  }

  /* ---------- figure: all 44 measured steps ---------- */

  function initStepDots(root) {
    var host = $("[data-plot]", root);
    if (!DATA || !host) { return; }
    var rows = [], byKey = {};
    DATA.stepMetrics.forEach(function (m) {
      var k = m.round + " " + m.gains;
      if (!byKey[k]) { byKey[k] = { round: m.round, gains: m.gains, steps: [] }; rows.push(byKey[k]); }
      byKey[k].steps.push(m);
    });
    var HILITE = "3/130/0";

    function draw(w) {
      while (host.firstChild) { host.removeChild(host.firstChild); }
      var labelW = w < 520 ? 100 : 150, gap = w < 520 ? 22 : 44, padR = 10, top = 34, rowH = 26, bottom = 26;
      var panelW = (w - labelW - gap - padR) / 2, h = top + rows.length * rowH + bottom;
      var panels = [
        { title: "Within 1" + DEG + ", s", x0: labelW, max: 3, ticks: [0, 1, 2, 3], get: function (m) { return m.settle; }, unit: " s" },
        { title: "Overshoot, %", x0: labelW + panelW + gap, max: 40, ticks: [0, 20, 40], get: function (m) { return m.over; }, unit: " %" }
      ];
      var s = svg("svg", { "class": "plot", width: w, height: h, viewBox: "0 0 " + w + " " + h, role: "img",
        "aria-label": "Settling time and overshoot of all 44 measured steps, one row per gain set and round. The same numbers are in the table below." });
      rows.forEach(function (r, i) {
        var y = top + i * rowH, on = r.gains === HILITE;
        if (on) { s.appendChild(svg("rect", { "class": "rowband", x: 0, y: y, width: w, height: rowH, rx: 4 })); }
        s.appendChild(svg("text", { "class": "rowlabel" + (on ? " on" : ""), x: 6, y: y + rowH / 2 + 4 }, r.round + "  " + r.gains));
      });
      panels.forEach(function (p) {
        s.appendChild(svg("text", { x: p.x0, y: 14, "class": "rowlabel" }, p.title));
        p.ticks.forEach(function (t) {
          var x = p.x0 + t / p.max * panelW;
          s.appendChild(svg("line", { "class": "gridline", x1: x, x2: x, y1: top - 6, y2: top + rows.length * rowH }));
          s.appendChild(svg("text", { x: x, y: h - 8, "text-anchor": t === 0 ? "start" : (t === p.max ? "end" : "middle") }, String(t)));
        });
        rows.forEach(function (r, i) {
          var yc = top + i * rowH + rowH / 2, on = r.gains === HILITE;
          r.steps.forEach(function (m, k) {
            var c = svg("circle", { "class": "dot-m" + (on ? " on" : ""), r: 4, cx: p.x0 + Math.min(p.get(m), p.max) / p.max * panelW, cy: yc + (k - 1.5) * 2.4 });
            c.appendChild(svg("title", {}, r.round + " " + r.gains + ", step " + signed(m.step, 0) + DEG + ": " + p.get(m) + p.unit));
            s.appendChild(c);
          });
        });
      });
      host.appendChild(s);
    }
    onResize(host, draw);

    var tbody = $("[data-step-table]", root.parentNode || document) || $("[data-step-table]");
    if (tbody) {
      rows.forEach(function (r) {
        var tr = document.createElement("tr");
        function range(get, digits) {
          var lo = Infinity, hi = -Infinity;
          r.steps.forEach(function (m) { var v = get(m); if (v < lo) { lo = v; } if (v > hi) { hi = v; } });
          return lo === hi ? lo.toFixed(digits) : lo.toFixed(digits) + NDASH + hi.toFixed(digits);
        }
        if (r.gains === HILITE) { tr.className = "on"; }
        [[r.round, ""], [r.gains, ""],
         [range(function (m) { return m.rise; }, 2), "num"], [range(function (m) { return m.over; }, 1), "num"],
         [range(function (m) { return m.settle; }, 2), "num"]].forEach(function (c) {
          var td = document.createElement("td"); td.textContent = c[0]; if (c[1]) { td.className = c[1]; } tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
    }
    root.setAttribute("data-ready", "1");
  }

  /* ---------- table: each task's share of time and number of runs in the task-switch recording ---------- */

  function initRtosStats(tbody) {
    if (!DATA || !DATA.rtos || tbody.firstChild) { return; }
    var R = DATA.rtos, W = R.windowUs;
    R.tasks.forEach(function (t) {
      var a = R.stats[0][String(t.id)], b = R.stats[1][String(t.id)];
      if (!a && !b) { return; }
      var tr = document.createElement("tr"), name = document.createElement("td"), sw = document.createElement("span");
      sw.className = "sw"; sw.style.background = t.color; name.appendChild(sw); name.appendChild(document.createTextNode(t.name)); tr.appendChild(name);
      [String(t.priority), a ? (a.us / W * 100).toFixed(2) + " %" : NDASH, a ? String(a.spans) : NDASH,
       b ? (b.us / W * 100).toFixed(2) + " %" : NDASH, b ? String(b.spans) : NDASH].forEach(function (v) {
        var td = document.createElement("td"); td.className = "num"; td.textContent = v; tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
  }

  /* ---------- feedback: a draft is not a sent message ---------- */

  function initFeedback(form) {
    var fields = { topic: $("[name='topic']", form), message: $("[name='message']", form), reply: $("[name='reply']", form) };
    var err = $("[data-error]", form), msg = $("[data-draft-msg]"), lampDraft = $("[data-lamp='draft']"), lampSent = $("[data-lamp='sent']");
    var preview = $("[data-draft-preview]"), sentNote = $("[data-sent-note]");

    function compose() {
      var lines = ["Note for " + activeConfig.company + " - Embedded Workflow",
        "Topic: " + fields.topic.options[fields.topic.selectedIndex].text, "", fields.message.value.trim(), ""];
      if (fields.reply.value.trim()) { lines.push("Reply to: " + fields.reply.value.trim()); }
      lines.push("Written: " + new Date().toString());
      return lines.join("\n");
    }
    function say(text) { if (msg) { msg.textContent = text; } }
    function lamp(saved) {
      if (lampDraft) { lampDraft.classList.toggle("on", saved); }
      if (sentNote) {
        sentNote.textContent = activeConfig.contactEmail
          ? "This page never sends anything itself. Your mail program sends the message when you press Send there."
          : "This page sends nothing. Copy the text or save it as a file to pass it on yourself.";
      }
    }
    function valid() {
      if (fields.message.value.trim()) { err.textContent = ""; fields.message.removeAttribute("aria-invalid"); return true; }
      err.textContent = "Write a message first. An empty note is not saved.";
      fields.message.setAttribute("aria-invalid", "true");
      fields.message.focus();
      return false;
    }
    function refreshPreview() { if (preview) { preview.textContent = fields.message.value.trim() ? compose() : "(nothing written yet)"; } }
    function topicFromAddress() {
      var m = /[?&]topic=([a-z]+)/.exec(window.location.search || "");
      if (m) { fields.topic.value = m[1]; if (fields.topic.selectedIndex < 0) { fields.topic.selectedIndex = 0; } }
    }

    function restore() {
      var raw = storeGet(DRAFT_KEY), d = null;
      if (raw) { try { d = JSON.parse(raw); } catch (e) { d = null; } }
      if (d && typeof d.message === "string") {
        fields.message.value = d.message;
        if (typeof d.reply === "string") { fields.reply.value = d.reply; }
        if (typeof d.topic === "string") { fields.topic.value = d.topic; if (fields.topic.selectedIndex < 0) { fields.topic.selectedIndex = 0; } }
        lamp(true);
        say("A draft saved in this browser" + (d.savedAt ? " on " + d.savedAt : "") + " was restored. It has not been sent.");
      } else {
        topicFromAddress();
        lamp(false);
        say("No draft yet. Nothing has been sent.");
      }
      refreshPreview();
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!valid()) { return; }
      var when = new Date().toLocaleString();
      var ok = storeSet(DRAFT_KEY, JSON.stringify({ topic: fields.topic.value, message: fields.message.value, reply: fields.reply.value, savedAt: when }));
      lamp(ok);
      say(ok ? "Draft saved in this browser at " + when + ". It has not been sent to anyone."
             : "This browser does not allow saving here. Use Copy text or Download .txt to keep your note. Nothing has been sent.");
      refreshPreview();
    });
    ["input", "change"].forEach(function (evName) {
      form.addEventListener(evName, function () {
        if (fields.message.value.trim()) { err.textContent = ""; fields.message.removeAttribute("aria-invalid"); }
        if (lampDraft && lampDraft.classList.contains("on")) { say("Edited since the last save. The saved draft is the earlier text. Nothing has been sent."); }
        refreshPreview();
      });
    });

    function fallbackCopy(text) {
      var ta = document.createElement("textarea"), ok = false;
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      return ok;
    }

    $$("[data-fb]").forEach(function (b) {
      b.addEventListener("click", function () {
        var act = b.getAttribute("data-fb");
        if (act === "clear") {
          storeDel(DRAFT_KEY); form.reset(); err.textContent = ""; fields.message.removeAttribute("aria-invalid");
          lamp(false); say("Draft removed from this browser. Nothing was sent."); refreshPreview(); return;
        }
        if (!valid()) { return; }
        var text = compose();
        if (act === "copy") {
          var done = function (ok) { say(ok ? "Text copied to the clipboard. Paste it wherever you want to send it. This page sent nothing." : "Copying was not allowed here. Select the text in the preview and copy it by hand."); };
          if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallbackCopy(text)); }); }
          else { done(fallbackCopy(text)); }
        } else if (act === "download") {
          try {
            var url = window.URL.createObjectURL(new window.Blob([text + "\n"], { type: "text/plain" }));
            var a = document.createElement("a"); a.href = url; a.download = "feedback-draft.txt"; document.body.appendChild(a); a.click(); document.body.removeChild(a);
            window.setTimeout(function () { window.URL.revokeObjectURL(url); }, 2000);
            say("Saved as feedback-draft.txt through your browser. The file stays on your computer. Nothing was sent.");
          } catch (e) { say("This browser could not create the file. Use Copy text instead. Nothing was sent."); }
        } else if (act === "mail" && activeConfig.contactEmail) {
          window.location.href = "mailto:" + activeConfig.contactEmail + "?subject=" + encodeURIComponent("Embedded Workflow feedback") + "&body=" + encodeURIComponent(text);
          say("Handed to your mail program. It is sent only when you send it there. This page cannot confirm delivery.");
        }
      });
    });

    document.addEventListener("company-config", function () { lamp(lampDraft ? lampDraft.classList.contains("on") : false); refreshPreview(); });
    restore();
    form.setAttribute("data-ready", "1");
  }

  /* ---------- pictures: a click opens the picture larger, over the page ---------- */

  /* Without this script, or in a browser without a modal dialog, the link opens the picture file itself. */
  function initZoom() {
    var links = $$(".shot a[href], a[data-zoom]");
    var dlg = null, stage, img, cap, sizeBtn;
    if (!links.length || !window.HTMLDialogElement || !window.HTMLDialogElement.prototype.showModal) { return; }

    function setFull(on) {
      dlg.classList[on ? "add" : "remove"]("full");
      sizeBtn.textContent = on ? "Fit to window" : "Actual size";
    }
    /* "Actual size" is offered only when the picture does not fit the window at its own size. */
    function measure() {
      var pad = 32;
      var can = img.naturalWidth > stage.clientWidth - pad || img.naturalHeight > stage.clientHeight - pad;
      if (!img.naturalWidth) { can = false; }
      dlg.classList[can ? "add" : "remove"]("can");
      sizeBtn.hidden = !can;
      if (!can) { setFull(false); }
    }
    function toggle() {
      if (!dlg.classList.contains("can")) { return; }
      setFull(!dlg.classList.contains("full"));
    }
    function build() {
      var bar = document.createElement("div"), close = document.createElement("button");
      dlg = document.createElement("dialog");
      dlg.className = "zoom";
      dlg.setAttribute("aria-label", "Enlarged picture");
      bar.className = "zoom-bar";
      cap = document.createElement("span");
      cap.className = "zoom-cap";
      sizeBtn = document.createElement("button");
      sizeBtn.type = "button";
      sizeBtn.className = "zoom-size";
      close.type = "button";
      close.className = "zoom-close";
      close.setAttribute("aria-label", "Close");
      close.textContent = TIMES;
      stage = document.createElement("div");
      stage.className = "zoom-stage";
      img = document.createElement("img");
      bar.appendChild(cap); bar.appendChild(sizeBtn); bar.appendChild(close);
      stage.appendChild(img);
      dlg.appendChild(bar); dlg.appendChild(stage);
      document.body.appendChild(dlg);
      close.addEventListener("click", function () { dlg.close(); });
      sizeBtn.addEventListener("click", toggle);
      img.addEventListener("click", toggle);
      img.addEventListener("load", measure);
      stage.addEventListener("click", function (e) { if (e.target === stage) { dlg.close(); } });
      dlg.addEventListener("close", function () { document.documentElement.style.overflow = ""; img.removeAttribute("src"); });
      window.addEventListener("resize", function () { if (dlg.open) { measure(); } });
    }
    function open(a) {
      var fig = a.closest("figure"), lead = fig ? $("figcaption b", fig) : null, thumb = $("img", a);
      if (!dlg) { build(); }
      setFull(false);
      dlg.classList.remove("can");
      sizeBtn.hidden = true;
      cap.textContent = a.getAttribute("data-zoom") || (lead ? lead.textContent : "");
      img.alt = thumb ? thumb.alt : (a.getAttribute("aria-label") || "");
      img.src = a.href;
      document.documentElement.style.overflow = "hidden";
      dlg.showModal();
    }
    links.forEach(function (a) {
      a.addEventListener("click", function (e) {
        /* a click with a modifier or another button keeps the browser's own behaviour */
        if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) { return; }
        e.preventDefault();
        open(a);
      });
    });
  }

  /* ---------- the product demo: one click plays the recording where it is ---------- */

  /* Without this script the video keeps its own controls and the link jumps to it. */
  function initDemo() {
    var fig = $("figure.demo"), video = fig ? $("video", fig) : null;
    if (!video) { return; }
    /* the large button starts the recording; the browser's own controls appear once it plays */
    video.controls = false;
    function play(e) {
      var r = fig.getBoundingClientRect(), h = window.innerHeight || document.documentElement.clientHeight, p;
      if (e) { e.preventDefault(); }
      fig.classList.add("playing");
      video.controls = true;
      if (r.top < 70 || r.bottom > h) { fig.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: r.height > h - 70 ? "start" : "center" }); }
      try { video.focus({ preventScroll: true }); } catch (err) { /* focus is a convenience only */ }
      p = video.play();
      if (p && p.then) { p.then(null, function () { fig.classList.remove("playing"); }); }
    }
    $$("[data-demo-play]").forEach(function (b) { b.addEventListener("click", play); });
    video.addEventListener("play", function () { fig.classList.add("playing"); video.controls = true; });
  }

  /* A link always names the same project, recipe or view, including on a direct visit. */
  function initCollections() {
    var index = $("[data-index]"), entries = $$("[data-entry]"), decks = $$("[data-deck]");
    if (!index && !decks.length) { return; }
    function select(event) {
      var target = document.getElementById(location.hash.slice(1));
      var entry = target && target.closest("[data-entry]");
      if (index) {
        index.hidden = !!entry;
        entries.forEach(function (item) { item.hidden = item !== entry; });
      }
      var anchor = entry || (index && target);
      decks.forEach(function (deck) {
        var panels = $$("[data-pane]", deck);
        var selected = target && deck.contains(target) && target.closest("[data-pane]");
        if (!selected && target !== deck && event) { return; }
        selected = selected || panels[0];
        panels.forEach(function (panel) { panel.hidden = panel !== selected; });
        $$(".choices a", deck).forEach(function (link) {
          if (link.hash === "#" + selected.id) { link.setAttribute("aria-current", "true"); }
          else { link.removeAttribute("aria-current"); }
        });
        if (target && selected.contains(target)) {
          anchor = target === selected ? $(".choices", deck) : target;
        }
      });
      if (target && target !== entry && entry) { anchor = target; }
      if (anchor) {
        if (event && index) {
          anchor.tabIndex = -1;
          anchor.focus({ preventScroll: true });
        }
        anchor.scrollIntoView({ behavior: "instant", block: "start" });
      }
      document.dispatchEvent(new Event("company-view"));
    }
    select();
    window.addEventListener("hashchange", select);
  }

  /* ---------- start ---------- */

  function start() {
    document.documentElement.classList.add("js");
    initTheme();
    initNav();
    initZoom();
    initDemo();
    initCollections();
    $$("[data-step-explorer]").forEach(initStepExplorer);
    $$("[data-step-dots]").forEach(initStepDots);
    $$("[data-rtos-stats]").forEach(initRtosStats);
    $$("[data-feedback]").forEach(initFeedback);
    applyConfig(window.CLAUDE_COMPANY_CONFIG);
    initReveal();
    document.documentElement.setAttribute("data-js", "1");
  }

  window.ClaudeCompanySite = { applyConfig: applyConfig };
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", start); } else { start(); }
})();

/* Home illustrations use simulated data. Stop drawing off screen. */
(function homeIllustrations() {
'use strict'
if (!document.querySelector('.ew-showcase')) return
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const rect=(x,y,w,h,r,c,s='',sw=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${s||'none'}" stroke-width="${sw}"/>`
const dot=(x,y,r,c,s='',sw=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${s||'none'}" stroke-width="${sw}"/>`

function stack(){
 // Board coordinates lie in the PCB plane. Heights are projected vertically.
 const X=(x,y)=>224+.708*x-.54*y, Y=(x,y)=>269+.255*x+.348*y
 const plane=(x,y,z,s)=>`<g transform="matrix(.708 .255 -.54 .348 ${X(x,y)} ${Y(x,y)-z})">${s}</g>`
 const front=(x,y,z,s)=>`<g transform="matrix(-.54 .348 0 1 ${X(x,y)} ${Y(x,y)-z})">${s}</g>`
 const side=(x,y,z,s)=>`<g transform="matrix(.708 .255 0 1 ${X(x,y)} ${Y(x,y)-z})">${s}</g>`
 const label=(x,y,size,txt,col='#c2e5ef')=>`<text x="${x}" y="${y}" font-size="${size}" font-family="Consolas,monospace" font-weight="bold" fill="${col}" letter-spacing=".7">${txt}</text>`
 const path=(d,c,w=1)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`
 const block=(x,y,w,d,h,top,left='#131a25',right='#060c18',inside='',z=0)=>
  front(x,y,z+h,rect(0,0,d,h,0,left))+side(x,y+d,z+h,rect(0,0,w,h,0,right))+
  plane(x,y,z+h,rect(0,0,w,d,1,top)+inside)
 const cap=(x,y,w=11,c='#b58b56')=>block(x,y,w,6,3,'#d2d9d7','#728a96','#444c53',rect(2,0,w-4,6,.4,c))
 const chip=(x,y,w,d,n)=>plane(x,y,0,repeat(n,i=>rect(2+(w-4)*i/n,-6,(w-4)*.56/n,d+12,.4,'#bed0d2')))+
  block(x,y,w,d,5,'url(#silicon)',undefined,undefined,dot(5,5,1.9,'#798799')+rect(8,d*.45,w*.64,1.6,0,'#536273'))
 const hole=(x,y)=>dot(x,y,14,'#162641','#8cb9c7',1.3)+dot(x,y,11,'url(#gold)')+dot(x,y,6.7,'#050b12','#bb8844',1.4)
 const pinStrip=(x,y,n)=>block(x,y,n*10,20,10,'#263142','#101624','#090d19',
  repeat(n,i=>repeat(2,j=>rect(2+i*10,2+10*j,6,6,.6,'#01050b','#718297',.7)+rect(3+i*10,3+10*j,4,1.2,0,'#f1c479'))))
 const pins=(x,y,cols,rows)=>block(x,y,cols*10,rows*10,5,'#162031')+
  repeat(rows,j=>repeat(cols,i=>block(x+3+i*10,y+3+j*10,3.5,3.5,11,'#fff0ba','#ffe096','#ae7230','',5)))
 const can=(x,y,r,h)=>repeat(h,i=>plane(x,y,i,dot(0,0,r,'url(#barrel)')))+
  plane(x,y,h,dot(0,0,r,'#b8ccdb','#e4f3ff',1)+path('M-7 0h14M0 -7v14','#687984',1.6))
 const ethernet=()=>{
  const x=-10,y=114,w=92,d=78,h=48
  const shell=block(x,y,w,d,h,'url(#metal)','#91a5b6','url(#edge)',
   rect(3,2,5,74,1,'#c3d0dc')+rect(11,2,1.3,74,0,'#6a8493')+
   repeat(2,i=>rect(25,10+i*48,33,9,2,'#556875')+rect(28,11+i*48,30,7,1,'#c2cbd2'))+
   path('M73 6v66M78 6v66','#8295a8',1.3))
  return shell+front(x,y,h,
    rect(1,1,d-2,h-2,2,'#9eb2bf','#f4f8ff',2)+rect(6,6,66,38,2,'#1c2836')+
    rect(12,9,54,27,1,'#040913')+rect(28,34,22,8,0,'#040913')+
    repeat(8,i=>rect(21+4.6*i,10,2.6,9,0,'#e5b55c'))+
    rect(4,37,14,8,1,'#72ffc9','#466d69')+rect(60,37,14,8,1,'#ffb14d','#85642f'))+
    side(x,y+d,h,rect(9,4,2,h-9,0,'#71899e')+rect(30,14,26,6,1,'#516474')+rect(32,15,24,4,1,'#92acbc'))
 }
 const usb=(y)=>block(-7,y,52,49,15,'url(#metal)','#cfdae3','#657e91',
   rect(20,6,11,7,1,'#536574')+rect(20,36,11,7,1,'#536574'))+
   front(-7,y,15,rect(0,0,49,15,6,'#1a2535','#e0e5eb',2.6)+rect(6,6,37,3,1.5,'#657887'))
 const key=(x,y,c)=>block(x,y,29,29,6,'#b7c6cb','#576b7d','#384858',
   repeat(4,i=>dot(4+21*(i%2),4+21*Math.floor(i/2),2,'#364054'))+dot(14.5,14.5,11,'#26354a'))+
   plane(x+14.5,y+14.5,10,dot(0,0,9,c))
 const copper=repeat(15,i=>path(`M${125+i*11} 28v${19+i*1.8}l${42-i*2} ${42-i*2}V140 M${169+i*6} 195v${30-i}l${-53+i*5} ${53-i*5}V296 M270 ${109+i*6}h${22+i*2}l29 29h92`,'#4097ab91',1.45))+
 repeat(7,i=>path(`M60 ${116+i*6}h53l${32-i*3} ${32-i*3}h44 M303 ${219+6*i}h62l24 -24h34`,'#7ed1d485',1.25))
 const main=plane(225,154,0,repeat(4,k=>`<g transform="rotate(${k*90})">`+
   repeat(25,i=>rect(-48+4*i,-65,2.3,18,.5,'#d2d9cc')+rect(-48+4*i,-58,2.3,4,.2,'#738697'))+'</g>'))+
  block(173,102,104,104,6,'url(#silicon)','#172439','#0a1020',
    rect(3,3,98,98,3,'none','#556575',1)+dot(10,10,3,'#97a8af')+
    path('M52 36v32M38 44l28 16M38 60l28 -16','#edfdff',4)+label(27,84,9,'EW · MCU','#a6b9c8'))
 const face='M10 0H450L460 10V310L450 320H10L0 310V10Z'
 const outline=c=>`<path d="${face}" fill="${c}"/>`
 const base=repeat(9,i=>plane(0,0,9-i,outline(i===2?'#41738b':'#09253d')))+
  plane(0,0,0,outline('url(#pcb)')+path(face,'#78acbf',2)+copper+
   rect(6,6,448,308,8,'none','#5191a5',1)+hole(23,23)+hole(437,23)+hole(23,297)+hole(437,297)+
   rect(154,83,142,142,3,'none','#a4cddd',1.3)+label(118,77,10,'JTAG')+label(308,62,10,'SDRAM')+label(93,141,10,'ETH')+
   label(310,281,10,'RESET   USER')+label(198,280,12,'WILDCARD')+label(63,274,10,'USB')+
   repeat(15,i=>dot(150+i*9,43,1.7,'#d4b674'))+
   repeat(11,i=>dot(82+i*5,256,1.65,'#d4b674')))
 const rear=pins(98,10,23,2)+pinStrip(344,11,6)+
    block(43,43,36,31,13,'#536678',undefined,undefined,label(6,20,12,'4R7'))+
    can(99,57,11,16)+can(72,86,10,15)+pins(136,48,5,2)+
    repeat(6,i=>cap(200+15*i,59))+repeat(4,i=>cap(312+i*16,42,12,'#27334a'))+
    repeat(2,i=>chip(310,80+i*53,74,37,16))+
    pins(420,65,2,15)+repeat(2,i=>repeat(6,j=>cap(390+i*13,80+15*j,9)))
 const mid=chip(93,94,37,32,8)+ethernet()+repeat(6,i=>cap(140,102+i*14))+
    main+chip(320,199,49,30,10)+pins(384,198,2,5)+
    repeat(4,i=>block(301+17*i,178,10,6,3,['#85ffc2','#ffd47c','#608e80','#ff8d68'][i]))+
    repeat(6,i=>cap(171+i*19,232,13))
 const near=usb(218)+repeat(3,i=>cap(60,197+13*i))+
    chip(91,199,43,36,9)+block(120,159,19,33,5,'url(#metal)','#a4b1b4','#5c7883')+
    pinStrip(58,291,12)+pinStrip(197,291,11)+pins(331,290,7,2)+
    key(309,239,'#eb6648')+key(353,239,'#45bbfc')+block(415,238,43,28,11,'#e2e7e0','#acb6bd','#798793',
       rect(8,5,31,18,1,'#697f88')+repeat(4,i=>rect(12+7*i,10,3,10,0,'#f9d27b')))
 $('#board').innerHTML=`<defs>
 <linearGradient id="pcb" x2=".45" y2="1"><stop stop-color="#175378"/><stop offset=".54" stop-color="#14507a"/><stop offset="1" stop-color="#0b3354"/></linearGradient>
 <linearGradient id="silicon" x2=".65" y2="1"><stop stop-color="#394654"/><stop offset="1" stop-color="#0d121f"/></linearGradient>
 <linearGradient id="metal" x2="1" y2=".35"><stop stop-color="#91acbf"/><stop offset=".42" stop-color="#f1f6fb"/><stop offset="1" stop-color="#94a9ba"/></linearGradient>
 <linearGradient id="edge" x2="0" y2="1"><stop stop-color="#aab9c3"/><stop offset="1" stop-color="#526678"/></linearGradient>
 <linearGradient id="gold"><stop stop-color="#bc8538"/><stop offset=".5" stop-color="#ffde92"/><stop offset="1" stop-color="#dfac57"/></linearGradient>
 <linearGradient id="barrel"><stop stop-color="#4f6779"/><stop offset=".35" stop-color="#e7ebec"/><stop offset="1" stop-color="#5e7285"/></linearGradient>
 </defs>`+base+rear+mid+near
 // Start each trace on the top face of a pin in the rear expansion header.
 return [15,17,19].map(i=>{
  const x=X(102.75+i*10,14.75), y=Y(102.75+i*10,14.75)-16
  return [[x,y],[x,y-25],[x-42,y-67],[x-42,230]]
 })
}
const traces=stack()

const {cos,sin,PI,exp}=Math, TAU=2*PI
const names=['Oscilloscope','Spectrum','3D orientation','Device control','Task timeline']
const colors=['#50f6df','#ffae53','#81caff','#ffa278','#bd9bff']
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let visible=true, paused=motion.matches, index=-1, t=0, previous=0, raf=0
const cycle=4.6
const targets=[$('#threads'),$('#stream'),$('#instrument')]
const [back,beam,screen]=targets.map(el=>el.getContext('2d'))
function fit(){
 targets.forEach((el,i)=>{
  const f=Math.min(2.5,Math.max(1.5,devicePixelRatio||1))
  el.width=Math.round(el.clientWidth*f);el.height=Math.round(el.clientHeight*f)
  el.getContext('2d').setTransform(el.width/[840,600,440][i],0,0,el.height/[524,524,142][i],0,0)
 })
 render()
}
function line(ctx,points,col,weight=1){
 ctx.beginPath()
 for(const p of points)ctx.lineTo(p[0],p[1])
 ctx.strokeStyle=col;ctx.lineWidth=weight;ctx.stroke()
}
function circle(ctx,x,y,r,fill){
 ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()
}
function ribbon(s){
 back.clearRect(0,0,840,524)
 const g=back.createLinearGradient(0,0,840,0)
 ;['#3552ff','#20aeff','#26f5d9','#64d2fc','#ffaf58','#ff5872','#953ffe'].forEach((c,i)=>g.addColorStop(i/6,c))
 back.save()
 back.globalCompositeOperation='lighter'
 back.strokeStyle=g;back.lineWidth=1
 for(let i=0;i<32;i++){
  const v=i/31
  back.beginPath()
  for(let j=0;j<=215;j++){
   const u=j/215,d=u-.5,lift=exp(-((Math.abs(d)-.31)**2)/.009)
   const wave=sin(21*u+s*.92-v*4.4)+.44*sin(38*u-v*6-s*.65)
   const y=341+(.5-v)*59+(17+29*lift)*wave-49*lift
   back.lineTo(840*u,y)
  }
  back.globalAlpha=.17+.33*(.5+.5*cos(v*13+s))**5;back.stroke()
 }
 back.restore()
 beam.clearRect(0,0,600,524)
 beam.save()
 beam.lineJoin='round'
 traces.forEach((points,i)=>{
  const [x,y]=points[0]
  const color=['#68dfff','#74f5db','#ffbc76'][i]
  beam.setLineDash([])
  line(beam,points,'#0a2034bb',3.8)
  line(beam,points,color+'91',1.65)
  circle(beam,x,y,3.2,'#112131')
  circle(beam,x,y,2.1,color)
  beam.setLineDash([11,143])
  beam.lineDashOffset=-s*72+i*48
  line(beam,points,color,2.8)
 })
 beam.restore()
}
const C=screen
function box(x,y,w,h,r,col){
 C.fillStyle=col;C.beginPath();C.roundRect(x,y,w,h,r);C.fill()
}
function grid(){
 for(let y=11;y<=131;y+=24)line(C,[[0,y],[440,y]],'#86bdec20')
 for(let x=10;x<=430;x+=30)line(C,[[x,0],[x,142]],'#86bdec20')
}
function plot(fn,col,w=3,x0=0,x1=440){
 const p=[]
 for(let x=x0;x<=x1;x++)p.push([x,fn((x-x0)/(x1-x0))])
 C.save()
 C.shadowColor=col;C.shadowBlur=10;C.lineJoin='round';line(C,p,col,w)
 C.restore()
}
function scope(s){
 grid()
 const f=u=>u*TAU*3-s*1.55
 const y=u=>71-37*sin(f(u))-14*sin(3*f(u)+.85)-7*cos(7*f(u)-.45)
 plot(u=>71-23*sin(f(u)-1.1), '#ff995a',2.5)
 plot(y,colors[0],3.5)
 let pos=.52+.27*sin(s*.67)
 line(C,[[440*pos,0],[440*pos,142]],'#ccfcff88',1.4)
 circle(C,440*pos,y(pos),5,'#eefffa')
}
function spectrum(s){
 grid()
 const g=C.createLinearGradient(0,0,0,137)
 g.addColorStop(0,'#ffe087');g.addColorStop(.43,'#ff8741');g.addColorStop(1,'#e34463')
 for(let i=0;i<72;i++){
  const a=119*exp(-((i-9)**2)*.31)+48*exp(-((i-27)**2)*.36)+24*exp(-((i-63)**2)*.44)
  const h=3+6*(1+sin(i*1.3+s*1.5))*.5+a*(.94+.055*sin(s*2+i*.15))
  box(5+6*i,134-h,4.5,h,2,g)
 }
}
function attitude(s){
 const roll=.43*sin(s*1.34),yaw=.64*sin(s*.94),pitch=.25+.12*cos(s*1.4)
 const projection=([x,y,z])=>{
  const a=x*cos(roll)-y*sin(roll), b=x*sin(roll)+y*cos(roll)
  const c=a*cos(yaw)+z*sin(yaw),d=z*cos(yaw)-a*sin(yaw)
  const v=b*cos(pitch)-d*sin(pitch),depth=d*cos(pitch)+b*sin(pitch)
  const k=500/(500-depth)
  return [220+c*k,72-v*k,depth]
 }
 for(let i=-2;i<=2;i++){
  const points=[]
  for(let j=0;j<=90;j++){
   let a=j*TAU/90
   points.push(projection([132*cos(a),17*i,116*sin(a)]))
  }
  line(C,points,'#68ccff30',1.2)
 }
 const faces=[]
 function face(color,...vertices){
  const p=vertices.map(projection)
  faces.push({color,p,z:p.reduce((sum,v)=>sum+v[2],0)/p.length})
 }
 const nose=[0,0,95],tail=[0,5,-110],ridge=[0,19,13]
 for(let sign of [-1,1]){
  const root=[14*sign,-3,16], rear=[8*sign,0,-88],tip=[126*sign,5,-43],end=[123*sign,5,-60]
  face('#93b6cb',root,tip,end,[9*sign,0,-44])
  face('#e1f7ff',root,[101*sign,2,-43],tip)
  face('#ff8456',[108*sign,3,-35],tip,end,[108*sign,3,-56])
  face('#c0dfea',tail,[46*sign,9,-103],[7*sign,0,-73])
  face(sign===1?'#63899e':'#edfaff',nose,ridge,root)
  face('#a4d5ef',root,ridge,tail,rear)
  face('#143b53',[0,14,35],[10*sign,7,19],[0,19,9])
 }
 face('#ff9a51',tail,[0,43,-107],[0,11,-53])
 faces.sort((a,b)=>a.z-b.z)
 for(const {color,p} of faces){
  C.beginPath();p.forEach(([x,y])=>C.lineTo(x,y));C.closePath();C.fillStyle=color;C.fill()
 }
}
function controls(s){
 const u=(s%cycle)/cycle
 const p=u<.48?.76:.35
 for(let i=0;i<3;i++){
  const value=[p,.49,.24][i], y=29+42*i
  C.fillStyle='#cce2f1';C.font='600 18px Segoe UI, sans-serif';C.fillText(['Kp','Ki','Kd'][i],8,y+5)
  box(46,y-4,112,8,4,'#345066');box(46,y-4,112*value,8,4,'#ffa278');circle(C,46+112*value,y,9,'#fff5e7')
 }
 C.save();C.beginPath();C.rect(186,0,254,142);C.clip();grid()
 line(C,[[186,53],[440,53]],'#ffad6eaa',2)
 const a=(u<.48?.19:.48), phase=u<.48?u:u-.48
 plot(v=>{let x=Math.max(0,(v-.09)*15);return 53+65*exp(-x*a)*(cos(x)+a*sin(x))},'#72f4e4',3,187,Math.min(440,188+Math.round(phase*930)))
 C.restore()
}
function timeline(s){
 const tags=['Radio','Timer','Idle'], palette=['#bf98ff','#5ee6de','#ffad69']
 const seq=[[0,5],[2,18],[1,8],[2,11],[0,10],[1,5],[2,21],[0,8],[2,14]]
 C.font='600 17px Segoe UI, sans-serif'
 for(let i=0;i<3;i++){
  const y=i*43+14
  C.fillStyle='#cfdfed';C.fillText(tags[i],4,y+19);box(66,y,370,27,4,'#1c3345')
 }
 C.save();C.beginPath();C.rect(66,0,370,142);C.clip()
 let x=66-(s*28)%400
 for(let i=0;i<2;i++)for(const [row,len] of seq){
  box(x,14+row*43,len*4-1,27,3,palette[row]);x+=len*4
 }
 line(C,[[298,3],[298,139]],'#ffffffc0',1.8)
 C.restore()
}

const scenes=[scope,spectrum,attitude,controls,timeline]
$('.instruments').innerHTML=names.map(name=>'<button aria-label="'+name+'" title="'+name+'"></button>').join('')
const dots=all('.instruments button')
function render(){
 const n=Math.floor(t/cycle)%names.length
 if(index!==n){
  index=n
  $('#title').textContent=names[n]
  $('.panel').style.setProperty('--tint',colors[n])
  dots.forEach((d,i)=>d.setAttribute('aria-current',n===i))
 }
 ribbon(t)
 C.clearRect(0,0,440,142)
 box(0,0,440,142,7,'#081525')
 const phase=t%cycle
 C.globalAlpha=paused?1:Math.min(1,.25+Math.min(phase,cycle-phase)*4)
 scenes[n](t);C.globalAlpha=1
}
function loop(now){
 if(!visible||paused||document.hidden)return
 if(now-previous>=32){
  t+=Math.min(.08,(now-previous)/1000)
  previous=now;render()
 }
 raf=requestAnimationFrame(loop)
}
function start(){
 cancelAnimationFrame(raf)
 const player=$('.player')
 player.setAttribute('aria-label',paused?'Play animation':'Pause animation')
 player.innerHTML='<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="'+(paused?'M5 2L18 10L5 18Z':'M4 3h4v14H4zM12 3h4v14h-4z')+'"/></svg>'
 previous=performance.now()
 render()
 if(visible&&!paused&&!document.hidden)raf=requestAnimationFrame(loop)
}
dots.forEach((d,i)=>d.onclick=()=>{t=i*cycle+(i===3?.38:.7);render()})
$('.player').onclick=()=>{paused=!paused;start()}
motion.addEventListener('change',()=>{paused=motion.matches;start()})
document.addEventListener('visibilitychange',start)
if ('IntersectionObserver' in window) {
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;start()}).observe($('.art'))
}
addEventListener('resize',fit)
t=.36
fit();start()

function fan(){
$('#fan').innerHTML=`<defs>
<linearGradient id="casing" x2=".45" y2="1"><stop stop-color="#626267"/><stop offset=".28" stop-color="#383a3f"/><stop offset=".89" stop-color="#181a1d"/><stop offset="1" stop-color="#33363a"/></linearGradient>
<linearGradient id="blade" x2="1" y2=".7"><stop stop-color="#ffce84"/><stop offset=".38" stop-color="#ff8c36"/><stop offset=".85" stop-color="#bc441e"/><stop offset="1" stop-color="#732611"/></linearGradient>
<radialGradient id="rim"><stop offset=".82" stop-color="#08090a"/><stop offset=".96" stop-color="#141415"/><stop offset=".99" stop-color="#77716a"/><stop offset="1" stop-color="#18191c"/></radialGradient>
<radialGradient id="hub" cx=".35" cy=".18" r=".9"><stop stop-color="#515358"/><stop offset="1" stop-color="#141517"/></radialGradient></defs>`+
rect(21,21,258,258,25,'#080808')+rect(21,18,258,258,25,'url(#casing)','#65656b')+dot(150,147,122,'url(#rim)')+
repeat(4,i=>`<g transform="rotate(${i*90} 150 147)">`+dot(43,40,12,'#121316')+dot(43,40,8,'#777a7a')+'<path d="M39 36L47 44M39 44L47 36" stroke="#1a1c1d" stroke-width="3"/></g>')+
'<g id="rotor">'+repeat(7,i=>`<g transform="rotate(${360*i/7} 150 147)"><path d="M126 118C87 73 140 30 182 41Q203 46 208 60C161 62 178 105 163 123Z" fill="url(#blade)" stroke="#ffad641f"/><path d="M126 118C87 73 140 30 182 41" fill="none" stroke="#ffce8a" stroke-width="1.7"/></g>`)+'</g>'+
dot(150,147,41,'#111316','#292d2f',2)+dot(150,147,36,'url(#hub)','#616263')+
`<path d="M150 128v38M134 137l32 20M134 157l32-20" stroke="#ff984a" stroke-linecap="round" stroke-width="5"/>`
}
fan()
const drive=$('#drive'), reduce=matchMedia('(prefers-reduced-motion:reduce)')
let speed=0,angle=0,historyData=[]
function power(){
let v=drive.value
$('#duty').value=v+'%'
drive.style.setProperty('--pct',v+'%')
drive.setAttribute('aria-valuetext',v+' percent')
}
power()
function simulate(dt){
let target=24*Number(drive.value)
speed+=(target-speed)*(1-Math.exp(-dt/(speed<target?.51:.96)))
if(!reduce.matches)angle=(angle+speed*6*dt/36)%360
}
for(let i=0;i<=180;i++){if(i>38)simulate(1/30);historyData.push(speed)}
function paintFan(){
$('#rpm').textContent=Math.round(speed).toLocaleString('en-US')
const path=historyData.map((r,i)=>(i?'L':'M')+(i*210/180).toFixed(1)+' '+(113-r*108/2400).toFixed(2)).join('')
$('#trace').setAttribute('d',path)
$('#area').setAttribute('d',path+'V113H0Z')
$('#end').setAttribute('cy',113-historyData[180]*108/2400)
$('#end').setAttribute('cx',210)
}
paintFan()

let running=false, last=0, acc=0, frame=0
function update(now){
 if(!running||document.hidden)return
 let dt=Math.min((now-last)/1000,.08)
 if(dt>=.031){
  last=now
  acc+=dt
  while(acc>=1/30){simulate(1/30);historyData.shift();historyData.push(speed);acc-=1/30}
  $('#rotor').setAttribute('transform','rotate('+angle+' 150 147)')
  paintFan()
 }
 if(!reduce.matches || Math.abs(speed-24*drive.value)>.1 || historyData.some(v=>Math.abs(v-speed)>.1)){
  frame=requestAnimationFrame(update)
 }
}
function wake(){
 cancelAnimationFrame(frame)
 last=performance.now()
 if(running&&!document.hidden) frame=requestAnimationFrame(update)
}
drive.oninput=()=>{power();wake()}
reduce.addEventListener('change',wake)
document.addEventListener('visibilitychange',wake)
if('IntersectionObserver' in window){
 new IntersectionObserver(([entry])=>{running=entry.isIntersecting;wake()}).observe($('.rig'))
}else{running=true;wake()}
})();
