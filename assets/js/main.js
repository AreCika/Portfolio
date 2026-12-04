/* Amirul Ariff Portfolio: shared interactions (vanilla JS, no build step) */
(function () {
  "use strict";
  var root = document.documentElement;
  root.classList.remove("no-js");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  function store(key, val) {
    try { if (val === undefined) return localStorage.getItem(key); localStorage.setItem(key, val); } catch (e) { return null; }
  }

  /* ---------- Toast ---------- */
  var toastEl = $(".toast");
  var toastTimer;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.querySelector("span").textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2600);
  }

  /* ---------- Theme toggle ---------- */
  var themeBtn = $("[data-theme-toggle]");
  function applyTheme(t) {
    root.setAttribute("data-theme", t);
    if (themeBtn) {
      themeBtn.setAttribute("aria-pressed", t === "dark" ? "true" : "false");
      themeBtn.querySelector(".tooltip").textContent = t === "dark" ? "Light mode" : "Dark mode";
    }
  }
  applyTheme(root.getAttribute("data-theme") || "light");
  if (themeBtn) themeBtn.addEventListener("click", function () {
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next); store("theme", next);
    toast(next === "dark" ? "Dark mode on" : "Light mode on");
  });

  /* ---------- Header: scrolled state, progress bar, back to top ---------- */
  var header = $(".site-header");
  var bar = $(".progress-bar");
  var topBtn = $(".to-top");
  var ring = topBtn ? topBtn.querySelector(".ring circle") : null;
  var C = ring ? 2 * Math.PI * 26 : 0;
  if (ring) { ring.style.strokeDasharray = C; }
  function onScroll() {
    var y = window.scrollY;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var p = max > 0 ? y / max : 0;
    if (header) header.classList.toggle("is-scrolled", y > 20);
    if (bar) bar.style.transform = "scaleX(" + p + ")";
    if (topBtn) topBtn.classList.toggle("show", y > 500);
    if (ring) ring.style.strokeDashoffset = C * (1 - p);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  if (topBtn) topBtn.addEventListener("click", function () { if (window.__lenis) window.__lenis.scrollTo(0); else window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }); });

  /* ---------- Mobile menu ---------- */
  var toggle = $(".nav-toggle");
  var menu = $("#mobile-menu");
  if (toggle && menu) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      menu.classList.toggle("open", !open);
      if (!open) { var first = menu.querySelector("a"); if (first) first.focus(); }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menu.classList.contains("open")) { toggle.click(); toggle.focus(); }
    });
  }

  /* ---------- Reveal on scroll + counters ---------- */
  function countUp(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var decimals = (el.getAttribute("data-count").split(".")[1] || "").length;
    var suffix = el.getAttribute("data-suffix") || "";
    if (reduceMotion) { el.textContent = target.toFixed(decimals) + suffix; return; }
    var start = null, dur = 1400;
    function step(ts) {
      if (!start) start = ts;
      var t = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - t, 3);
      el.textContent = (target * eased).toFixed(decimals) + suffix;
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function fillRing(el) {
    var target = parseFloat(el.getAttribute("data-ring"));
    if (reduceMotion) { el.style.setProperty("--p", target); return; }
    var start = null;
    function step(ts) {
      if (!start) start = ts;
      var t = Math.min((ts - start) / 1400, 1);
      el.style.setProperty("--p", target * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        el.classList.add("in");
        if (el.hasAttribute("data-count")) countUp(el);
        if (el.hasAttribute("data-ring")) fillRing(el);
        io.unobserve(el);
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
    $$(".reveal, [data-count], [data-ring]").forEach(function (el) { io.observe(el); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- Typed role in hero ---------- */
  var typed = $("[data-typed]");
  if (typed && !reduceMotion) {
    var words = JSON.parse(typed.getAttribute("data-typed"));
    var wi = 0, ci = words[0].length, deleting = false;
    setTimeout(function tick() {
      var w = words[wi];
      ci += deleting ? -1 : 1;
      typed.textContent = w.slice(0, ci);
      var delay = deleting ? 45 : 85;
      if (!deleting && ci === w.length) { deleting = true; delay = 2200; }
      else if (deleting && ci === 0) { deleting = false; wi = (wi + 1) % words.length; delay = 300; }
      setTimeout(tick, delay);
    }, 2600);
  }

  /* ---------- Hero CTA glass pill: active follows hover ---------- */
  $$(".hero-cta a").forEach(function (a) {
    a.addEventListener("mouseenter", function () { $$(".hero-cta a").forEach(function (x) { x.classList.toggle("on", x === a); }); });
  });

  /* ---------- Carousels (buttons, dots, swipe, keyboard) ---------- */
  $$("[data-carousel]").forEach(function (wrap) {
    var track = wrap.querySelector(".carousel-track");
    var slides = $$(".slide", track);
    var dotsWrap = wrap.parentElement.querySelector(".dots");
    var caption = wrap.parentElement.querySelector(".carousel-caption");
    var index = 0;
    if (dotsWrap) {
      slides.forEach(function (s, i) {
        var b = document.createElement("button");
        b.type = "button";
        b.setAttribute("aria-label", "Go to slide " + (i + 1) + " of " + slides.length);
        b.addEventListener("click", function () { go(i); });
        dotsWrap.appendChild(b);
      });
    }
    function setActive(i) {
      index = i;
      if (dotsWrap) $$("button", dotsWrap).forEach(function (d, j) { d.setAttribute("aria-current", j === i ? "true" : "false"); });
      if (caption) {
        var s = slides[i];
        caption.querySelector("[data-cap-title]").textContent = s.getAttribute("data-title");
        caption.querySelector("[data-cap-text]").textContent = s.getAttribute("data-text");
        caption.querySelector("[data-cap-link]").setAttribute("href", s.getAttribute("data-href"));
        caption.querySelector("[data-cap-link]").setAttribute("aria-label", "Open " + s.getAttribute("data-title"));
        var chips = caption.querySelector("[data-cap-tags]");
        chips.innerHTML = "";
        s.getAttribute("data-tags").split(",").forEach(function (t) {
          var c = document.createElement("span"); c.className = "chip"; c.textContent = t.trim(); chips.appendChild(c);
        });
      }
    }
    function go(i) {
      i = (i + slides.length) % slides.length;
      track.scrollTo({ left: slides[i].offsetLeft - track.offsetLeft - 4, behavior: reduceMotion ? "auto" : "smooth" });
      setActive(i);
    }
    var prev = wrap.querySelector(".prev"), next = wrap.querySelector(".next");
    if (prev) prev.addEventListener("click", function () { go(index - 1); });
    if (next) next.addEventListener("click", function () { go(index + 1); });
    track.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); go(index + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(index - 1); }
    });
    var scrollT;
    track.addEventListener("scroll", function () {
      clearTimeout(scrollT);
      scrollT = setTimeout(function () {
        var best = 0, bestD = Infinity;
        slides.forEach(function (s, i) {
          var d = Math.abs(s.offsetLeft - track.offsetLeft - track.scrollLeft);
          if (d < bestD) { bestD = d; best = i; }
        });
        if (best !== index) setActive(best);
      }, 90);
    }, { passive: true });
    slides.forEach(function (s, i) {
      s.addEventListener("click", function () { if (i === index) window.location.href = s.getAttribute("data-href"); else go(i); });
      s.addEventListener("keydown", function (e) { if (e.key === "Enter") s.click(); });
    });
    setActive(0);
    // autoplay, paused on hover/focus and for reduced motion
    if (!reduceMotion && wrap.hasAttribute("data-autoplay")) {
      var paused = false;
      ["mouseenter", "focusin", "touchstart"].forEach(function (ev) { wrap.addEventListener(ev, function () { paused = true; }, { passive: true }); });
      ["mouseleave", "focusout"].forEach(function (ev) { wrap.addEventListener(ev, function () { paused = false; }); });
      setInterval(function () { if (!paused && !document.hidden) go(index + 1); }, 5000);
    }
  });

  /* ---------- Horizontal scroller dots (services on mobile) ---------- */
  $$("[data-scroller]").forEach(function (sc) {
    var items = $$(":scope > *", sc);
    var dots = sc.parentElement.querySelector(".dots");
    if (!dots) return;
    items.forEach(function (it, i) {
      var b = document.createElement("button"); b.type = "button";
      b.setAttribute("aria-label", "Show card " + (i + 1));
      b.addEventListener("click", function () { sc.scrollTo({ left: it.offsetLeft - sc.offsetLeft, behavior: "smooth" }); });
      dots.appendChild(b);
    });
    function update() {
      var best = 0, bestD = Infinity;
      items.forEach(function (it, i) { var d = Math.abs(it.offsetLeft - sc.offsetLeft - sc.scrollLeft); if (d < bestD) { bestD = d; best = i; } });
      $$("button", dots).forEach(function (d, j) { d.setAttribute("aria-current", j === best ? "true" : "false"); });
      items.forEach(function (it, j) { it.classList.toggle("is-active", j === best); });
    }
    sc.addEventListener("scroll", update, { passive: true });
    update();

    // Touch: follow the finger only after the swipe is clearly sideways, then settle on a card.
    // Up/down swipes are left to the page, so scrolling down over the cards scrolls the website.
    var sx = 0, sy = 0, startLeft = 0, axis = null, lastX = 0, lastT = 0, vel = 0;
    function nearest(left) {
      var best = 0, bestD = Infinity;
      items.forEach(function (it, i) { var d = Math.abs(it.offsetLeft - sc.offsetLeft - left); if (d < bestD) { bestD = d; best = i; } });
      return best;
    }
    sc.addEventListener("touchstart", function (e) {
      var t = e.touches[0]; sx = lastX = t.clientX; sy = t.clientY; startLeft = sc.scrollLeft; axis = null; vel = 0; lastT = e.timeStamp;
    }, { passive: true });
    sc.addEventListener("touchmove", function (e) {
      var t = e.touches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (!axis && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) axis = Math.abs(dx) > Math.abs(dy) * 1.2 ? "x" : "y";
      if (axis !== "x") return;
      var dt = Math.max(1, e.timeStamp - lastT); vel = (t.clientX - lastX) / dt; lastX = t.clientX; lastT = e.timeStamp;
      sc.scrollLeft = startLeft - dx;
    }, { passive: true });
    // one small nudge the first time the row comes into view on a phone, so people see it swipes
    if (!reduceMotion && "IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting || sc.scrollWidth <= sc.clientWidth + 4) return;
        io.disconnect();
        setTimeout(function () {
          if (sc.scrollLeft > 0) return;
          sc.scrollTo({ left: 70, behavior: "smooth" });
          setTimeout(function () { if (sc.scrollLeft <= 72) sc.scrollTo({ left: 0, behavior: "smooth" }); }, 650);
        }, 700);
      }, { threshold: 0.6 });
      io.observe(sc);
    }
    sc.addEventListener("touchend", function () {
      if (axis !== "x") return;
      var i = nearest(sc.scrollLeft), cur = nearest(startLeft);
      if (i === cur && Math.abs(vel) > 0.3) i = cur + (vel < 0 ? 1 : -1);
      i = Math.max(0, Math.min(items.length - 1, i));
      sc.scrollTo({ left: items[i].offsetLeft - sc.offsetLeft, behavior: reduceMotion ? "auto" : "smooth" });
    }, { passive: true });
  });

  /* ---------- Tabs ---------- */
  $$("[role=tablist]").forEach(function (list) {
    var tabs = $$("[role=tab]", list);
    function select(t, focus) {
      tabs.forEach(function (x) {
        var on = x === t;
        x.setAttribute("aria-selected", on ? "true" : "false");
        x.tabIndex = on ? 0 : -1;
        document.getElementById(x.getAttribute("aria-controls")).hidden = !on;
      });
      if (focus) t.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(t); });
      t.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight") select(tabs[(i + 1) % tabs.length], true);
        if (e.key === "ArrowLeft") select(tabs[(i - 1 + tabs.length) % tabs.length], true);
      });
    });
  });

  /* ---------- Lightbox ---------- */
  var lb = $("#lightbox");
  if (lb) {
    var lbImg = $("img", lb), lbCap = $("figcaption", lb), group = [], gi = 0;
    function show(i) {
      gi = (i + group.length) % group.length;
      var b = group[gi];
      lbImg.src = b.getAttribute("data-full");
      lbImg.alt = b.querySelector("img").alt;
      lbCap.textContent = b.getAttribute("data-caption") + "  (" + (gi + 1) + " / " + group.length + ")";
    }
    $$("[data-lightbox]").forEach(function (b) {
      b.addEventListener("click", function () {
        group = $$("[data-lightbox]", b.closest("[data-gallery]") || document);
        show(group.indexOf(b));
        lb.showModal();
      });
    });
    $(".lb-prev", lb).addEventListener("click", function () { show(gi - 1); });
    $(".lb-next", lb).addEventListener("click", function () { show(gi + 1); });
    lb.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") show(gi + 1);
      if (e.key === "ArrowLeft") show(gi - 1);
    });
  }
  // close any dialog on backdrop click / close button
  $$("dialog").forEach(function (d) {
    d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
    $$("[data-close]", d).forEach(function (b) { b.addEventListener("click", function () { d.close(); }); });
  });

  /* ---------- Project filters + modal ---------- */
  var filterBtns = $$("[data-filter]");
  var cards = $$(".project-card");
  if (filterBtns.length) {
    filterBtns.forEach(function (b) {
      var f = b.getAttribute("data-filter");
      var n = f === "all" ? cards.length : cards.filter(function (c) { return c.getAttribute("data-cat").indexOf(f) > -1; }).length;
      var cnt = b.querySelector(".count"); if (cnt) cnt.textContent = n;
      b.addEventListener("click", function () { applyFilter(f, true); });
    });
    function applyFilter(f, push) {
      var shown = 0;
      filterBtns.forEach(function (x) { x.setAttribute("aria-pressed", x.getAttribute("data-filter") === f ? "true" : "false"); });
      cards.forEach(function (c) {
        var show = f === "all" || c.getAttribute("data-cat").indexOf(f) > -1;
        c.classList.toggle("is-hidden", !show);
        c.classList.remove("fade-in");
        if (show) { void c.offsetWidth; c.classList.add("fade-in"); shown++; }
      });
      var live = $("#filter-status"); if (live) live.textContent = shown + " project" + (shown === 1 ? "" : "s") + " shown";
      var empty = $(".empty-state"); if (empty) empty.style.display = shown ? "none" : "block";
      if (push && history.replaceState) history.replaceState(null, "", f === "all" ? location.pathname : "?type=" + f);
    }
    var q = new URLSearchParams(location.search).get("type");
    if (q && filterBtns.some(function (b) { return b.getAttribute("data-filter") === q; })) applyFilter(q, false);
  }
  var pm = $("#project-modal");
  if (pm) {
    function openProject(card) {
      var tpl = card.querySelector("template");
      $(".modal-card", pm).innerHTML = "";
      $(".modal-card", pm).appendChild(tpl.content.cloneNode(true));
      pm.showModal();
      if (history.replaceState) history.replaceState(null, "", "#" + card.id);
    }
    cards.forEach(function (c) { c.addEventListener("click", function () { openProject(c); }); });
    pm.addEventListener("click", function (e) { if (e.target.closest("[data-close-modal]")) pm.close(); });
    pm.addEventListener("close", function () { if (history.replaceState) history.replaceState(null, "", location.pathname + location.search); });
    if (location.hash) { var target = document.getElementById(location.hash.slice(1)); if (target && target.classList.contains("project-card")) openProject(target); }
  }

  /* ---------- Flip cards (tap on touch) ---------- */
  $$(".flip").forEach(function (f) { f.addEventListener("click", function () { f.classList.toggle("is-flipped"); }); });

  /* ---------- Copy to clipboard ---------- */
  $$("[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () {
      var v = b.getAttribute("data-copy");
      var done = function () { toast("Email copied to clipboard"); b.textContent = "Copied"; setTimeout(function () { b.textContent = "Copy"; }, 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(v).then(done, function () { toast(v); });
      else toast(v);
    });
  });

  /* ---------- Email bars: hand the email over to the contact page ---------- */
  $$("[data-email-handoff]").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var input = form.querySelector("input[type=email]");
      if (!input.checkValidity()) { input.reportValidity(); return; }
      window.location.href = "contact.html?email=" + encodeURIComponent(input.value) + "#message";
    });
  });

  /* ---------- Contact form: validation + Netlify Forms AJAX submit ---------- */
  var cf = $("#contact-form");
  if (cf) {
    var pre = new URLSearchParams(location.search).get("email");
    if (pre) cf.querySelector("[name=email]").value = pre;
    var msg = cf.querySelector("[name=message]"), hint = cf.querySelector("[data-char-count]");
    if (msg && hint) msg.addEventListener("input", function () { hint.textContent = msg.value.length + " / 1000"; });
    function validate(field) {
      var wrap = field.closest(".field"); if (!wrap) return true;
      var err = wrap.querySelector(".err");
      var ok = field.checkValidity();
      var m = "";
      if (!ok) {
        if (field.validity.valueMissing) m = "Please fill in this field.";
        else if (field.validity.typeMismatch) m = "Please enter a valid email address.";
        else if (field.validity.tooShort) m = "Please write at least " + field.minLength + " characters.";
      }
      wrap.classList.toggle("invalid", !ok);
      field.setAttribute("aria-invalid", ok ? "false" : "true");
      if (err) err.textContent = m;
      return ok;
    }
    $$("input, textarea, select", cf).forEach(function (f) {
      if (f.closest(".hp") || f.type === "radio") return;
      f.addEventListener("blur", function () { validate(f); });
      f.addEventListener("input", function () { if (f.closest(".field.invalid")) validate(f); });
    });
    cf.addEventListener("submit", function (e) {
      e.preventDefault();
      var fields = $$("input:not([type=radio]):not([type=hidden]), textarea", cf).filter(function (f) { return !f.closest(".hp"); });
      var firstBad = null;
      fields.forEach(function (f) { if (!validate(f) && !firstBad) firstBad = f; });
      if (firstBad) { firstBad.focus(); toast("Please check the highlighted fields"); return; }
      var btn = cf.querySelector("button[type=submit]");
      btn.disabled = true; btn.querySelector("span").textContent = "Sending...";
      var data = new URLSearchParams(new FormData(cf)).toString();
      fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: data })
        .then(function (r) { if (!r.ok) throw new Error(r.status); cf.classList.add("sent"); toast("Message sent. Thank you!"); cf.querySelector(".form-success").focus(); })
        .catch(function () { toast("Could not send right now. Please email me directly."); btn.disabled = false; btn.querySelector("span").textContent = "Send message"; });
    });
  }

  /* ---------- Command palette (Ctrl/Cmd + K) ---------- */
  var pal = $("#palette");
  if (pal) {
    var input = $("input", pal), items = $$("li", pal), sel = 0;
    function visible() { return items.filter(function (li) { return !li.hidden; }); }
    function mark() {
      var v = visible();
      items.forEach(function (li) { li.setAttribute("aria-selected", "false"); });
      if (v[sel]) { v[sel].setAttribute("aria-selected", "true"); v[sel].scrollIntoView({ block: "nearest" }); input.setAttribute("aria-activedescendant", v[sel].id); }
    }
    function filter() {
      var q = input.value.toLowerCase().trim();
      items.forEach(function (li) { li.hidden = q && li.textContent.toLowerCase().indexOf(q) === -1; });
      sel = 0; mark();
    }
    function openPal() { input.value = ""; filter(); pal.showModal(); input.focus(); }
    input.addEventListener("input", filter);
    input.addEventListener("keydown", function (e) {
      var v = visible();
      if (e.key === "ArrowDown") { e.preventDefault(); sel = Math.min(sel + 1, v.length - 1); mark(); }
      if (e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(sel - 1, 0); mark(); }
      if (e.key === "Enter" && v[sel]) { e.preventDefault(); v[sel].querySelector("a").click(); }
    });
    items.forEach(function (li, i) {
      li.addEventListener("mousemove", function () { var v = visible(); var k = v.indexOf(li); if (k !== sel) { sel = k; mark(); } });
      var a = li.querySelector("a");
      if (a.hasAttribute("data-action")) a.addEventListener("click", function (e) {
        e.preventDefault(); pal.close();
        var act = a.getAttribute("data-action");
        if (act === "theme" && themeBtn) themeBtn.click();
        if (act === "copy") { if (navigator.clipboard) navigator.clipboard.writeText("mrlariff@gmail.com"); toast("Email copied to clipboard"); }
      });
    });
    document.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); pal.open ? pal.close() : openPal(); }
      if (e.key === "/" && !/input|textarea|select/i.test(document.activeElement.tagName) && !pal.open) { e.preventDefault(); openPal(); }
    });
    $$("[data-open-palette]").forEach(function (b) { b.addEventListener("click", openPal); });
  }

  /* ---------- Year ---------- */
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
