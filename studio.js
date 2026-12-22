/* Erza Studio: language switch, screenshot lightbox, home page puzzle. No dependencies, no network. */
(function () {
  "use strict";
  var root = document.documentElement;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var isPl = function () { return root.getAttribute("data-lang") === "pl"; };

  /* language: browser language first; a click on the switch is remembered on this device */
  function setLang(l) {
    root.setAttribute("data-lang", l);
    root.lang = l;
    $$(".lang button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-set") === l)); });
    $$("[data-al-pl]").forEach(function (el) { el.setAttribute("aria-label", el.getAttribute("data-al-" + l)); });
    var t = $("title");
    if (!t.getAttribute("data-en")) t.setAttribute("data-en", t.textContent);
    t.textContent = t.getAttribute("data-" + l) || t.getAttribute("data-en");
    $$("meta[data-pl]").forEach(function (m) { m.setAttribute("content", m.getAttribute("data-" + l)); });
    document.dispatchEvent(new Event("erza:lang"));
  }
  var saved = null;
  try { saved = localStorage.getItem("lang"); } catch (e) { /* storage blocked */ }
  setLang(saved === "pl" || saved === "en" ? saved : /^pl/i.test(navigator.language || "") ? "pl" : "en");
  $$(".lang button").forEach(function (b) {
    b.addEventListener("click", function () {
      setLang(b.getAttribute("data-set"));
      try { localStorage.setItem("lang", b.getAttribute("data-set")); } catch (e) { /* storage blocked */ }
    });
  });

  /* screenshot lightbox: any .frame button opens its visible (current-language) image full size */
  var frames = $$(".frame");
  if (frames.length) {
    var dlg = document.createElement("dialog"); dlg.className = "lb";
    dlg.innerHTML = '<button type="button">✕</button><img alt=""><p></p>';
    document.body.appendChild(dlg);
    $("button", dlg).addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    frames.forEach(function (f) {
      f.addEventListener("click", function () {
        var img = $$("img", f).filter(function (i) { return i.offsetParent !== null; })[0];
        if (!img) return;
        var big = $("img", dlg);
        big.src = img.currentSrc || img.src; big.alt = img.alt; $("p", dlg).textContent = img.alt;
        $("button", dlg).setAttribute("aria-label", isPl() ? "Zamknij" : "Close");
        dlg.showModal();
      });
    });
  }

  var puzzle = $(".puzzle");
  if (puzzle) initPuzzle(puzzle);

  /* A small Flaskle level. Each color is a project; a full bottle turns into its link.
     The HTML ships the solved state, so without JavaScript the shelf is a plain list of links. */
  function initPuzzle(box) {
    var CAP = 3;
    var P = {
      f: ["Flaskle", "flaskle/", "żółty", "yellow"], s: ["Sippo", "sippo/", "turkusowy", "teal"], p: ["PlayTape", "playtape/", "fioletowy", "violet"],
      e: ["FrameHub", "framehub/", "pomarańczowy", "orange"], b: ["PCO", "pco/", "niebieski", "blue"], a: ["Affix", "affix/", "kremowy", "cream"]
    };
    var level = box.getAttribute("data-level").split(",");
    var solved = Object.keys(P).map(function (k) { return k + k + k; }).concat("", "");
    var shelf = $(".shelf", box), bar = $(".puzzle-bar", box), status = $("[role=status]", box);
    var state = solved.slice(), picked = -1, busy = false, played = false;

    while (shelf.children.length < level.length) shelf.appendChild(shelf.children[0].cloneNode(true));
    var items = $$("li", shelf), flasks = items.map(function (li) { return $("button", li); });

    var full = function (b) { return b.length === CAP && b === b[0] + b[0] + b[0]; };
    var done = function () { return state.every(function (b) { return !b || full(b); }); };
    function pourable(from, to) {
      var a = state[from], b = state[to], c = a[a.length - 1];
      if (from === to || !a || full(a) || b.length === CAP || (b && b[b.length - 1] !== c)) return 0;
      var run = 0;
      while (a[a.length - 1 - run] === c) run++;
      return Math.min(run, CAP - b.length);
    }

    function render(fresh, count) {
      var pl = isPl();
      items.forEach(function (li, i) {
        var b = state[i], btn = flasks[i], link = $("a", li), ok = full(b);
        btn.innerHTML = b.split("").map(function (c, n) { return '<i class="c-' + c + (i === fresh && n >= b.length - count ? " new" : "") + '"></i>'; }).join("");
        btn.disabled = ok;
        btn.classList.toggle("up", i === picked);
        btn.setAttribute("aria-pressed", String(i === picked));
        btn.setAttribute("aria-label", (pl ? "Butelka " : "Bottle ") + (i + 1) + ": " +
          (b ? b.split("").map(function (c) { return P[c][pl ? 2 : 3]; }).join(", ") + (pl ? " (od dołu)" : " (from the bottom)") : pl ? "pusta" : "empty"));
        link.hidden = !ok;
        if (ok) { link.textContent = P[b[0]][0]; link.href = P[b[0]][1]; }
      });
      status.textContent = done()
        ? (pl ? (played ? "Ułożone! Wybierz butelkę i zobacz projekt." : "Wybierz butelkę i zobacz projekt.") : (played ? "Sorted! Pick a bottle to see its project." : "Pick a bottle to see its project."))
        : (pl ? "Dotknij butelki, potem drugiej, żeby przelać. Pełna butelka to jeden projekt." : "Tap a bottle, then another one to pour. A full bottle is one project.");
    }
    function set(next) { state = next.slice(); picked = -1; played = false; render(); }

    function pour(from, to, n) {
      var move = function () {
        var c = state[from].slice(-n);
        state[from] = state[from].slice(0, -n);
        state[to] += c;
        picked = -1; played = true;
        render(to, n);
      };
      if (reduce) { move(); return; }
      busy = true;
      var a = flasks[from], r = a.getBoundingClientRect(), q = flasks[to].getBoundingClientRect();
      var right = q.left >= r.left, tilt = right ? 62 : -62;
      var over = "translate(" + (q.left - r.left + (right ? -1 : 1) * r.height * .52) + "px," + (q.top - r.top - r.height * .52) + "px) rotate(" + tilt + "deg)";
      a.style.zIndex = 2;
      a.animate([{ transform: "translateY(-18px)" }, { transform: over }], { duration: 300, easing: "ease-in-out", fill: "forwards" }).finished.then(function (first) {
        move();
        return a.animate([{ transform: over }, { transform: over, offset: .35 }, { transform: "none" }], { duration: 480, easing: "ease-in-out" }).finished.then(function () { first.cancel(); });
      }).finally(function () { a.style.zIndex = ""; busy = false; });
    }

    flasks.forEach(function (btn, i) {
      btn.addEventListener("click", function () {
        if (busy) return;
        if (picked < 0) { if (state[i]) { picked = i; render(); } return; }
        var n = pourable(picked, i);
        if (n) { pour(picked, i, n); return; }
        picked = picked === i || !state[i] ? -1 : i;
        render();
      });
    });
    $("[data-reset]", box).addEventListener("click", function () { if (!busy) set(level); });
    $("[data-solve]", box).addEventListener("click", function () { if (!busy) set(solved); });
    document.addEventListener("erza:lang", function () { render(); });

    /* visitors first see which color is which project, then the colors get mixed */
    bar.hidden = false;
    render();
    busy = true;
    setTimeout(function () { busy = false; set(level); }, reduce ? 0 : 1600);
  }
})();
