(function () {
  // Footer year
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Mobile nav toggle
  var navToggle = document.getElementById("navToggle");
  var navLinks = document.getElementById("navLinks");
  if (navToggle && navLinks) {
    navToggle.addEventListener("click", function () {
      navLinks.classList.toggle("open");
    });
    navLinks.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { navLinks.classList.remove("open"); });
    });
  }

  // Per-character reveal for the hero name
  function buildChars(elId, text, delayStep) {
    var el = document.getElementById(elId);
    if (!el) return;
    var html = "";
    for (var i = 0; i < text.length; i++) {
      var ch = text[i] === " " ? "&nbsp;" : text[i];
      html += '<span class="char-mask"><span class="char-unit" style="animation-delay:' + (i * delayStep) + 'ms">' + ch + "</span></span>";
    }
    el.innerHTML = html;
  }
  buildChars("line1", "Salah", 30);
  buildChars("line2", "Asfan", 30);

  // Word-by-word reveal for the lede
  function buildWords(elId, text, delayStep, accentWords) {
    var el = document.getElementById(elId);
    if (!el) return;
    var words = text.split(" ");
    var html = "";
    words.forEach(function (w, i) {
      var cls = accentWords.indexOf(w.replace(/[.,]/g, "")) !== -1 ? "word-mask accent-word" : "word-mask";
      html += '<span class="' + cls + '"><span class="word-unit" style="animation-delay:' + (i * delayStep) + 'ms">' + w + "</span></span> ";
    });
    el.innerHTML = html;
  }
  buildWords("lede", "I build secure, full-stack software: from database systems to on-device AI.", 45, ["full-stack", "AI"]);

  // Skills marquee
  var marqueeItems = ["Full-Stack Development", "Artificial Intelligence", "Database Engineering", "Automation Engineering", "Cloud Infrastructure", "Business Intelligence", "Cybersecurity", "Digital Transformation"];
  var m = document.getElementById("marquee");
  if (m) {
    var row = marqueeItems.map(function (t) { return "<span>" + t + "</span>"; }).join("");
    m.innerHTML = row + row;
  }

  // Trailing cursor glow
  var glow = document.getElementById("cursorGlow");
  if (glow && window.matchMedia("(pointer: fine)").matches) {
    var gx = 0, gy = 0, tx = 0, ty = 0, shown = false;
    window.addEventListener("mousemove", function (e) {
      tx = e.clientX; ty = e.clientY;
      if (!shown) { shown = true; glow.style.opacity = "1"; gx = tx; gy = ty; }
    });
    (function loop() {
      gx += (tx - gx) * 0.16;
      gy += (ty - gy) * 0.16;
      glow.style.transform = "translate(" + gx + "px," + gy + "px)";
      requestAnimationFrame(loop);
    })();
  }

  // Hover preview image, follows cursor, swaps per work row
  var preview = document.getElementById("hoverPreview");
  var previewImg = document.getElementById("hoverImg");
  if (preview && previewImg && window.matchMedia("(pointer: fine)").matches) {
    var px = 0, py = 0, ptx = 0, pty = 0;
    document.querySelectorAll(".work-row[data-img]").forEach(function (row) {
      row.addEventListener("mouseenter", function () {
        previewImg.src = row.getAttribute("data-img");
        preview.classList.add("show");
      });
      row.addEventListener("mouseleave", function () {
        preview.classList.remove("show");
      });
    });
    window.addEventListener("mousemove", function (e) {
      ptx = e.clientX; pty = e.clientY;
    });
    (function ploop() {
      px += (ptx - px) * 0.2;
      py += (pty - py) * 0.2;
      preview.style.left = px + "px";
      preview.style.top = py + "px";
      requestAnimationFrame(ploop);
    })();
  }

  // Merged contribution calendar. Uses the contributions-data branch, which the
  // daily workflow writes when it is set up, or else the copy in assets.
  function getJson(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
  }
  function showContributions(data) {
    var DAY = 86400000, start = Date.parse(data.start + "T00:00:00Z");
    var grid = document.getElementById("contribGrid"), months = document.getElementById("contribMonths");
    var note = document.getElementById("contribNote"), scroll = document.getElementById("contribScroll");
    var fmt = function (t) {
      return new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
    };
    var active = data.counts.filter(Boolean).sort(function (a, b) { return a - b; });
    var cut = [0.25, 0.5, 0.75].map(function (q) { return active[Math.floor(q * active.length)]; });
    var offset = new Date(start).getUTCDay();
    var summary = "Active on " + active.length + " days. Updated " + fmt(Date.parse(data.updated + "T00:00:00Z")) + ".";
    var labels = [], lastMonth = -1;

    data.counts.forEach(function (n, i) {
      var cell = document.createElement("i"), date = new Date(start + i * DAY);
      if (i === 0) cell.style.gridRowStart = offset + 1;
      if (n) cell.dataset.l = 1 + cut.filter(function (c) { return n >= c; }).length;
      cell.dataset.t = (n || "No") + (n === 1 ? " contribution" : " contributions") + " on " + fmt(date);
      grid.appendChild(cell);
      var col = Math.floor((i + offset) / 7) + 1;
      if (date.getUTCMonth() !== lastMonth) {
        lastMonth = date.getUTCMonth();
        labels.push({ col: col, text: date.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }) });
      }
    });
    labels.forEach(function (l, i) {
      if (labels[i + 1] && labels[i + 1].col - l.col < 3) return;
      var s = document.createElement("span");
      s.textContent = l.text; s.style.gridColumn = l.col;
      months.appendChild(s);
    });

    var weeks = Math.ceil((data.counts.length + offset) / 7);
    scroll.style.setProperty("--weeks", weeks);
    document.getElementById("contribTotal").textContent = data.total.toLocaleString("en-GB");
    grid.setAttribute("aria-label", data.total.toLocaleString("en-GB") + " contributions in the last year. " + summary);
    note.textContent = summary;
    grid.addEventListener("mouseover", function (e) { if (e.target.dataset.t) note.textContent = e.target.dataset.t; });
    grid.addEventListener("click", function (e) { if (e.target.dataset.t) note.textContent = e.target.dataset.t; });
    grid.addEventListener("mouseleave", function () { note.textContent = summary; });
    document.getElementById("contributions").hidden = false;
    scroll.scrollLeft = scroll.scrollWidth;
  }
  getJson("https://raw.githubusercontent.com/salahasfan02/salahasfan02.github.io/contributions-data/contributions.json")
    .catch(function () { return getJson("assets/contributions.json"); })
    .then(showContributions)
    .catch(function () { /* the section stays hidden */ });

  // Reveal-on-scroll
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    });
  }, { threshold: 0.15 });
  document.querySelectorAll(".reveal").forEach(function (el) { io.observe(el); });
})();
