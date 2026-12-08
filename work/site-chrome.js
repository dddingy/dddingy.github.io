/* Shared header + footer behaviour: chapters placed on the ruler where they really start,
   a cursor that reads how far through the article you are, live px on the footer DING!, and its dot drop. */
(function () {
  var head = document.querySelector(".sc-head");
  var ruler = head && head.querySelector(".sc-ruler");
  if (ruler) {
    head.classList.add("sc-js");
    var links = [].slice.call(ruler.querySelectorAll("a[href^='#']"));
    var secs = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });
    var fill = document.createElement("span"); fill.className = "sc-fill";
    var cur = document.createElement("span"); cur.className = "sc-cur"; cur.innerHTML = "<em></em>";
    ruler.appendChild(fill); ruler.appendChild(cur);
    var em = cur.firstChild, starts = [], o = 0;
    // the ruler starts at the first chapter (01 sits at the left end), not the page top

    var endSel = ruler.getAttribute("data-end"), endEl = endSel && document.querySelector(endSel);  // opt-in: 100% when this element reaches the top
    var span = function () {  // with data-end: 100% once that element's top enters the bottom of the view (measured live, images load late)
      var end = endEl ? endEl.getBoundingClientRect().top + scrollY - innerHeight : document.documentElement.scrollHeight - innerHeight;
      return Math.max(1, end - o);
    };
    var place = function () {
      var w = ruler.clientWidth, H = head.offsetHeight, prev = -Infinity;
      starts = secs.map(function (s) { return s ? Math.max(0, s.getBoundingClientRect().top + scrollY - H - 24) : 0; });
      o = starts[0] || 0;
      links.forEach(function (a, i) {
        var x = Math.max(prev + 22, Math.min(1, (starts[i] - o) / span()) * (w - 24));  // ticks keep at least 22px apart
        a.style.left = x + "px"; prev = x;
        a.classList.toggle("sc-endl", x > w * .7);  // hover names near the right edge open to the left
      });
      move();
    };
    var move = function () {
      var p = Math.min(1, Math.max(0, (scrollY - o) / span())), w = ruler.clientWidth, on = 0;
      fill.style.width = cur.style.left = (p * w) + "px";
      cur.classList.toggle("sc-flip", p > .72);
      starts.forEach(function (s, i) { if (scrollY >= s - 4) on = i; });
      links.forEach(function (a, i) { a.classList.toggle("sc-at", i === on); a.classList.toggle("sc-done", i < on); });
      var a = links[on], pct = "<s>" + Math.round(p * 100) + "%</s>";
      em.innerHTML = a ? "<b>" + a.querySelector("i").textContent + " " + a.querySelector("span").textContent + "</b>" + pct : pct;
    };
    addEventListener("scroll", move, { passive: true });
    addEventListener("resize", place);
    if (window.ResizeObserver) new ResizeObserver(place).observe(document.body);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
    addEventListener("load", place);
    place();
  }

  var big = document.querySelector(".sc-big");
  if (big) {
    var mark = big.querySelector(".sc-sec"), lw = big.querySelector(".sc-w"), lh = big.querySelector(".sc-hh");
    var dims = function () {
      var r = mark.getBoundingClientRect();
      if (lw) lw.textContent = Math.round(r.width);
      if (lh) lh.textContent = Math.round(r.height);
    };
    addEventListener("resize", dims); dims();
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { dims(); big.classList.remove("sc-in-view"); void big.offsetWidth; big.classList.add("sc-in-view"); } });
      }, { threshold: .6 }).observe(big);
    }
  }

  // more work, as a focus row: the card nearest the centre is in full colour; the rest step back, grey out and fade by distance.
  // Opens with the case you are reading in the middle; a side card is brought to the centre on click, the centre one opens.
  var track = document.querySelector(".sc-track");
  if (track) {
    var pv = document.querySelector(".sc-nav .sc-pv"), nx = document.querySelector(".sc-nav .sc-nx");
    var cards = [].slice.call(track.querySelectorAll(".sc-card"));
    var here = Math.max(0, cards.findIndex(function (c) { return c.hasAttribute("aria-current"); }));
    var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    var mid = function (c) { return c.offsetLeft + c.offsetWidth / 2; };
    var centre = function () { return track.scrollLeft + track.clientWidth / 2; };
    var nearest = function () {
      var c = centre(), best = 0;
      cards.forEach(function (k, i) { if (Math.abs(mid(k) - c) < Math.abs(mid(cards[best]) - c)) best = i; });
      return best;
    };
    var go = function (i, smooth) {
      i = Math.max(0, Math.min(cards.length - 1, i));
      track.scrollTo({ left: mid(cards[i]) - track.clientWidth / 2, behavior: smooth && !still ? "smooth" : "auto" });
    };
    var frame = 0;
    var paint = function () {
      frame = 0;
      var c = centre(), unit = cards[0].offsetWidth + 12;
      cards.forEach(function (k) {
        // flat focus: the centre card is the only one in full colour and full size; the rest sit a step back
        // (same small scale for all, so the gaps stay even), greyed, and fade with distance
        var a = Math.min(Math.abs((mid(k) - c) / unit), 3), f = Math.min(a, 1);
        k.style.transform = still ? "" : "scale(" + (1 - f * .06).toFixed(3) + ")";
        k.style.opacity = (1 - Math.max(0, a - .2) * .2).toFixed(3);
        // grey + soften in two steps only, so images are re-rasterised when a card crosses a step, not every frame
        var b = a < .5 ? 0 : a < 1.5 ? 1 : 2;
        if (k._b !== b) { k._b = b; k.style.filter = b === 0 ? "" : b === 1 ? "grayscale(1)" : "grayscale(1) blur(.6px)"; }
      });
      var n = nearest();
      if (pv) pv.disabled = n === 0;
      if (nx) nx.disabled = n === cards.length - 1;
    };
    var queue = function () { if (!frame) frame = requestAnimationFrame(paint); };
    track.addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", function () { go(nearest(), false); queue(); });
    if (pv) pv.onclick = function () { go(nearest() - 1, true); };
    if (nx) nx.onclick = function () { go(nearest() + 1, true); };
    track.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); go(nearest() + (e.key === "ArrowLeft" ? -1 : 1), true); }
    });
    go(here, false); paint();
    addEventListener("load", function () { go(here, false); paint(); });

    var down = null, moved = false;
    track.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      down = { x: e.clientX, left: track.scrollLeft }; moved = false;
    });
    addEventListener("pointermove", function (e) {
      if (!down) return;
      var dx = e.clientX - down.x;
      if (!moved && Math.abs(dx) > 4) { moved = true; track.classList.add("sc-drag"); }
      if (moved) track.scrollLeft = down.left - dx;
    });
    addEventListener("pointerup", function () {
      if (!down) return;
      down = null;
      if (moved) { track.classList.remove("sc-drag"); go(nearest(), true); }
    });
    track.addEventListener("click", function (e) {
      if (moved) { e.preventDefault(); moved = false; return; }
      var k = e.target.closest(".sc-card"); if (!k) return;
      var i = cards.indexOf(k);
      if (i !== nearest()) { e.preventDefault(); go(i, true); }
    }, true);
  }
})();
