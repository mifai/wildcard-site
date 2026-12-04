/* Company website preview: shared behaviour. Plain ES5-style script, no dependencies. */
(function () {
  "use strict";

  var DEFAULT_COMPANY = "Wildcard";
  var DATA = window.CLAUDE_COMPANY_DATA || null;
  var SVGNS = "http://www.w3.org/2000/svg";
  var THEME_KEY = "claude-company-theme";
  var DRAFT_KEY = "claude-company-feedback-draft";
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
        fire("claude-company-theme");
      });
    }
    label();
    if (window.matchMedia) {
      var mq = window.matchMedia("(prefers-color-scheme: dark)");
      var h = function () { label(); fire("claude-company-theme"); };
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

    /* Products: the list under one menu item. A pointer that can hover opens it by hovering;
       a click or the keyboard toggles it; leaving it, Escape or a click elsewhere closes it. */
    $$("[data-nav-group]", nav).forEach(function (group) {
      var top = $("button", group);
      var hovers = !!(window.matchMedia && window.matchMedia("(hover: hover)").matches);
      function show(on) {
        group.classList[on ? "add" : "remove"]("open");
        top.setAttribute("aria-expanded", on ? "true" : "false");
      }
      top.addEventListener("click", function (e) {
        /* a mouse click on a list that hovering already opened must not close it */
        if (hovers && e.detail) { show(true); } else { show(!group.classList.contains("open")); }
      });
      if (hovers) {
        group.addEventListener("mouseenter", function () { show(true); });
        group.addEventListener("mouseleave", function () { show(false); });
      }
      group.addEventListener("focusout", function (e) { if (!e.relatedTarget || !group.contains(e.relatedTarget)) { show(false); } });
      group.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && group.classList.contains("open")) { show(false); top.focus(); e.stopPropagation(); }
      });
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
    fire("claude-company-config");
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
      var lines = ["Feedback for " + activeConfig.company + " - Embedded Workflow preview",
        "Topic: " + fields.topic.options[fields.topic.selectedIndex].text, "", fields.message.value.trim(), ""];
      if (fields.reply.value.trim()) { lines.push("Reply to: " + fields.reply.value.trim()); }
      lines.push("Written: " + new Date().toString());
      return lines.join("\n");
    }
    function say(text) { if (msg) { msg.textContent = text; } }
    function lamp(saved) {
      if (lampDraft) { lampDraft.classList.toggle("on", saved); }
      if (lampSent) { lampSent.classList.add("off"); }
      if (sentNote) {
        sentNote.textContent = activeConfig.contactEmail
          ? "This page never sends anything itself. Your mail program sends the message when you press Send there."
          : "Not available. No destination is set in this preview, so nothing can leave this page.";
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
          window.location.href = "mailto:" + activeConfig.contactEmail + "?subject=" + encodeURIComponent("Embedded Workflow preview feedback") + "&body=" + encodeURIComponent(text);
          say("Handed to your mail program. It is sent only when you send it there. This page cannot confirm delivery.");
        }
      });
    });

    document.addEventListener("claude-company-config", function () { lamp(lampDraft ? lampDraft.classList.contains("on") : false); refreshPreview(); });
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

  /* ---------- start ---------- */

  function start() {
    document.documentElement.classList.add("js");
    initTheme();
    initNav();
    initZoom();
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
