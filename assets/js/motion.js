/* Amirul Ariff Portfolio: motion layer.
   Preloader, page transitions, smooth scroll, custom cursor, magnetic buttons,
   split-text reveals, parallax, 3D tilt, image wipes, scroll-velocity marquee
   and a self-drawing timeline. Everything is skipped for prefers-reduced-motion. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var root = document.documentElement;
  var lerp = function (a, b, t) { return a + (b - a) * t; };

  if (reduce) { root.classList.add("motion-off"); return; }
  root.classList.add("motion-on");

  /* ---------- Preloader (once per browser session) ---------- */
  var pre = $(".preloader");
  var seen = false;
  try { seen = sessionStorage.getItem("seenIntro") === "1"; } catch (e) {}
  function startPage() { root.classList.add("is-ready"); }
  if (pre && !seen) {
    var num = $(".preloader-count", pre), n = 0;
    var t0 = performance.now();
    (function count(ts) {
      var p = Math.min((ts - t0) / 1400, 1);
      n = Math.round(100 * (1 - Math.pow(1 - p, 3)));
      num.textContent = n;
      if (p < 1) requestAnimationFrame(count);
      else {
        pre.classList.add("done");
        try { sessionStorage.setItem("seenIntro", "1"); } catch (e) {}
        setTimeout(startPage, 250);
        setTimeout(function () { pre.remove(); }, 1300);
      }
    })(t0);
  } else {
    if (pre) pre.remove();
    requestAnimationFrame(startPage);
  }

  /* ---------- Page transition curtain ---------- */
  var curtain = $(".curtain");
  document.addEventListener("click", function (e) {
    var a = e.target.closest("a[href]");
    if (!a || !curtain) return;
    var href = a.getAttribute("href");
    if (a.target === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey || a.hasAttribute("download")) return;
    if (/^(mailto:|tel:|#|https?:)/.test(href) || a.hasAttribute("data-action")) return;
    var url = new URL(a.href, location.href);
    if (url.pathname === location.pathname && url.search === location.search) return; // same page, hash only
    e.preventDefault();
    try { sessionStorage.setItem("nav", "1"); } catch (err) {}
    curtain.classList.remove("leave");
    curtain.classList.add("enter");
    setTimeout(function () { location.href = a.href; }, 520);
  });
  window.addEventListener("pageshow", function (ev) { if (ev.persisted && curtain) { curtain.classList.remove("enter"); } });

  /* ---------- Smooth scroll (Lenis, if it loaded) ---------- */
  var lenis = null;
  // let dialogs (project popup, lightbox, quick search) scroll on their own
  $$("dialog").forEach(function (d) { d.setAttribute("data-lenis-prevent", ""); });
  if (window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true, anchors: { offset: -110 } });
    window.__lenis = lenis;
    (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
    // pause page scroll while any dialog is open
    $$("dialog").forEach(function (d) {
      new MutationObserver(function () { d.open ? lenis.stop() : lenis.start(); }).observe(d, { attributes: true, attributeFilter: ["open"] });
    });
  }

  /* ---------- Split text: word-by-word reveal ---------- */
  function split(el) {
    var walk = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (ch) {
        if (ch.nodeType === 3) {
          var frag = document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach(function (w) {
            if (!w) return;
            if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; }
            var o = document.createElement("span"); o.className = "w";
            var i = document.createElement("span"); i.className = "wi"; i.textContent = w;
            o.appendChild(i); frag.appendChild(o);
          });
          ch.parentNode.replaceChild(frag, ch);
        } else if (ch.nodeType === 1 && !ch.hasAttribute("data-typed") && !ch.classList.contains("typed-caret") && ch.tagName !== "BR" && ch.tagName !== "svg") {
          walk(ch);
        }
      });
    };
    walk(el);
    $$(".wi", el).forEach(function (w, i) { w.style.transitionDelay = (i * 0.06) + "s"; });
    el.classList.add("split");
  }
  $$(".hero h1, .page-hero h1, .section-title, .why h2, .cta h2, .footer-top h2, .about-copy h2, .highlight-panel h2").forEach(function (h) {
    h.classList.remove("reveal");
    split(h);
  });
  var splitIO = new IntersectionObserver(function (es) {
    es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("words-in"); splitIO.unobserve(en.target); } });
  }, { threshold: 0.2 });
  $$(".split").forEach(function (h) { splitIO.observe(h); });

  /* ---------- Image wipe reveal ---------- */
  // a fully clipped element never "intersects", so watch its parent instead
  var wipeIO = new IntersectionObserver(function (es) {
    es.forEach(function (en) {
      if (!en.isIntersecting) return;
      $$(":scope > .wipe", en.target).forEach(function (w, i) { w.style.transitionDelay = (i * 0.08) + "s"; w.classList.add("wiped"); });
      wipeIO.unobserve(en.target);
    });
  }, { threshold: 0.1 });
  $$(".post-card .thumb, .service-shot, .gallery button, .slide, .portrait-card").forEach(function (el) { el.classList.add("wipe"); wipeIO.observe(el.parentElement); });

  /* ---------- Custom cursor ---------- */
  var mouse = { x: innerWidth / 2, y: innerHeight / 2 };
  if (finePointer) {
    var dot = document.createElement("div"); dot.className = "cursor-dot";
    var ring = document.createElement("div"); ring.className = "cursor-ring"; ring.innerHTML = "<span></span>";
    document.body.appendChild(ring); document.body.appendChild(dot);
    root.classList.add("has-cursor");
    // dialogs sit in the browser's top layer, above the custom cursor, so switch
    // back to the normal cursor while any dialog is open
    var syncCursor = function () {
      var open = $$("dialog").some(function (d) { return d.open; });
      root.classList.toggle("has-cursor", !open);
      dot.style.visibility = ring.style.visibility = open ? "hidden" : "";
    };
    $$("dialog").forEach(function (d) { new MutationObserver(syncCursor).observe(d, { attributes: true, attributeFilter: ["open"] }); });
    // a popup can already be open when the page loads (links like projects.html#kadjemput)
    syncCursor(); window.addEventListener("load", syncCursor);
    var rx = mouse.x, ry = mouse.y;
    window.addEventListener("mousemove", function (e) {
      mouse.x = e.clientX; mouse.y = e.clientY;
      dot.style.transform = "translate(" + mouse.x + "px," + mouse.y + "px)";
    }, { passive: true });
    (function loop() {
      rx = lerp(rx, mouse.x, 0.18); ry = lerp(ry, mouse.y, 0.18);
      ring.style.transform = "translate(" + rx + "px," + ry + "px)";
      requestAnimationFrame(loop);
    })();
    document.addEventListener("mouseover", function (e) {
      var lbl = e.target.closest("[data-cursor]");
      var hot = e.target.closest("a, button, summary, label, input, textarea, select, [role=tab]");
      ring.classList.toggle("label", !!lbl);
      ring.querySelector("span").textContent = lbl ? lbl.getAttribute("data-cursor") : "";
      ring.classList.toggle("hover", !!hot && !lbl);
      dot.classList.toggle("hide", !!lbl);
    });
    document.addEventListener("mousedown", function () { ring.classList.add("down"); });
    document.addEventListener("mouseup", function () { ring.classList.remove("down"); });
    document.addEventListener("mouseleave", function () { ring.style.opacity = dot.style.opacity = 0; });
    document.addEventListener("mouseenter", function () { ring.style.opacity = dot.style.opacity = ""; });
    $$(".project-card, .slide").forEach(function (el) { el.setAttribute("data-cursor", "Open"); });
    $$(".gallery button").forEach(function (el) { el.setAttribute("data-cursor", "Zoom"); });
    $$(".post-card:not(.project-card)").forEach(function (el) { el.setAttribute("data-cursor", "Read"); });
    $$(".flip").forEach(function (el) { el.setAttribute("data-cursor", "Flip"); });
  }

  /* ---------- Magnetic buttons ---------- */
  if (finePointer) {
    $$(".btn, .icon-btn, .nav-link, .brand, .dock button, .socials a, .hero-cta").forEach(function (el) {
      var strength = el.classList.contains("hero-cta") ? 0.12 : 0.3;
      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) * strength, y = (e.clientY - r.top - r.height / 2) * strength;
        el.style.setProperty("--mx", x + "px"); el.style.setProperty("--my", y + "px");
        el.classList.add("magnet");
      });
      el.addEventListener("mouseleave", function () { el.style.setProperty("--mx", "0px"); el.style.setProperty("--my", "0px"); });
    });
  }

  /* ---------- 3D tilt cards ---------- */
  if (finePointer) {
    $$(".service-card, .glass-card, .edu-card, .project-card .thumb, .cert, .journey li, .why-photo, .portrait-card").forEach(function (el) {
      el.classList.add("tilt");
      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        el.style.transition = "transform .15s ease-out";
        el.style.setProperty("--rx", (-py * 8).toFixed(2) + "deg");
        el.style.setProperty("--ry", (px * 10).toFixed(2) + "deg");
        el.style.setProperty("--gx", ((px + 0.5) * 100).toFixed(1) + "%");
        el.style.setProperty("--gy", ((py + 0.5) * 100).toFixed(1) + "%");
      });
      el.addEventListener("mouseleave", function () { el.style.transition = "transform .6s cubic-bezier(.2,.8,.2,1)"; el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); });
    });
  }

  /* ---------- Scroll-driven effects: parallax, marquee velocity, timeline draw, hero ---------- */
  var parallax = $$("[data-speed]");
  var heroPhoto = $(".hero-photo"), heroArc = $(".hero-arc"), heroH1 = $(".hero h1");
  var tracks = $$(".marquee-track");
  var timelines = $$(".timeline");
  var blobs = $$(".blob");
  var lastY = window.scrollY, vel = 0, mqX = 0, mqDir = -1;
  var mxs = 0, mys = 0;
  window.addEventListener("mousemove", function (e) { mxs = e.clientX / innerWidth - 0.5; mys = e.clientY / innerHeight - 0.5; }, { passive: true });
  var bx = 0, by = 0;
  function frame() {
    var y = window.scrollY, vh = innerHeight;
    var dy = y - lastY; lastY = y;
    vel = lerp(vel, dy, 0.12);

    parallax.forEach(function (el) {
      var r = el.getBoundingClientRect();
      var c = (r.top + r.height / 2 - vh / 2) / vh;
      el.style.setProperty("--py", (c * parseFloat(el.getAttribute("data-speed")) * -100).toFixed(1) + "px");
    });

    if (heroPhoto && y < vh * 1.2) {
      heroPhoto.style.setProperty("--hy", (y * 0.12).toFixed(1) + "px");
      if (heroArc) heroArc.style.setProperty("--as", (1 + y / 2500).toFixed(3));
      if (heroH1) { heroH1.style.setProperty("--ty", (y * -0.18).toFixed(1) + "px"); heroH1.style.opacity = Math.max(0, 1 - y / (vh * 0.8)).toFixed(3); }
    }

    if (tracks.length) {
      if (Math.abs(vel) > 0.4) mqDir = vel > 0 ? -1 : 1;
      mqX += mqDir * (0.6 + Math.min(Math.abs(vel) * 0.35, 14));
      tracks.forEach(function (t) {
        var w = t.scrollWidth / 2;
        if (mqX <= -w) mqX += w; if (mqX > 0) mqX -= w;
        t.style.transform = "translate3d(" + mqX.toFixed(1) + "px,0,0) skewX(" + Math.max(-8, Math.min(8, -vel * 0.4)).toFixed(2) + "deg)";
      });
    }

    timelines.forEach(function (tl) {
      var r = tl.getBoundingClientRect();
      var p = Math.min(Math.max((vh * 0.65 - r.top) / r.height, 0), 1);
      tl.style.setProperty("--draw", p.toFixed(3));
    });

    bx = lerp(bx, mxs, 0.05); by = lerp(by, mys, 0.05);
    blobs.forEach(function (b, i) {
      var k = (i % 2 ? -1 : 1) * 40;
      b.style.translate = (bx * k).toFixed(1) + "px " + (by * k).toFixed(1) + "px";
    });

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* ---------- Hero: mouse-reactive depth ---------- */
  var stage = $(".hero-stage");
  if (stage && finePointer) {
    var hx = 0, hy = 0;
    (function heroLoop() {
      hx = lerp(hx, mxs, 0.06); hy = lerp(hy, mys, 0.06);
      if (heroPhoto) heroPhoto.style.setProperty("--hx", (hx * 18).toFixed(1) + "px");
      if (heroArc) heroArc.style.setProperty("--ax", (hx * -10).toFixed(1) + "px");
      $$(".hero-side").forEach(function (s, i) { s.style.translate = (hx * (i ? -22 : 22)).toFixed(1) + "px " + (hy * 14).toFixed(1) + "px"; });
      requestAnimationFrame(heroLoop);
    })();
  }

  /* ---------- Stagger children of grids as they enter ---------- */
  var staggerIO = new IntersectionObserver(function (es) {
    es.forEach(function (en) {
      if (!en.isIntersecting) return;
      $$(":scope > *", en.target).forEach(function (c, i) { c.style.setProperty("--i", i); });
      en.target.classList.add("stagger-in");
      staggerIO.unobserve(en.target);
    });
  }, { threshold: 0.1 });
  $$(".chips, .skill-cloud, .filters, .trust, .stats, .contact-list, .footer-main ul").forEach(function (g) { g.classList.add("stagger"); staggerIO.observe(g); });
})();
