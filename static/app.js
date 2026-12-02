var ROOT = new URL("..", document.currentScript ? document.currentScript.src : location.href).href; /* site root, works in any sub-folder */
/* HyLife Home concept: jump box, directory, site filters, profile. Data comes from /data.js (window.HY). */
(function () {
  const HY = window.HY;
  if (!HY) return;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const initials = n => { const p = n.split(" "); return (p[0][0] + p[p.length - 1][0]).toUpperCase(); };
  const P = HY.people.map(a => ({ id: a[0], name: a[1], title: a[2], team: a[3], site: a[4], mgr: a[5], start: a[6], bday: a[7], shift: a[8], real: !!a[9] }));
  const byId = new Map(P.map(p => [p.id, p]));
  const team = i => HY.teams[i] || null;
  const site = i => HY.sites[i];
  const portrait = (p, size = "sm") => `<span class="portrait portrait-${size}" aria-hidden="true">${esc(initials(p.name))}</span>`;
  const purl = p => `${ROOT}profile.html?id=${p.id}`;
  const metaFor = p => p.real ? p.title : `${p.title}, ${site(p.site)[1]}`;
  const personRow = (p, meta) => `<li><a class="row" href="${purl(p)}">${portrait(p)}<span class="row-main"><span class="row-title">${esc(p.name)}</span><span class="row-meta">${esc(meta || metaFor(p))}</span></span><span class="row-trail"></span></a></li>`;

  /* ---------- jump box: people, sites, teams; "/" focuses it ---------- */
  const jump = $("#jump"), list = $("#jump-list");
  const index = [
    ...HY.teams.map(t => ({ l: t[1], s: "Team", u: `${ROOT}teams/${t[0]}.html` })),
    ...HY.sites.map(s => ({ l: s[1], s: `${HY.types[s[2]]}, ${s[3]}`, u: `${ROOT}sites/${s[0]}.html` })),
    ...P.map(p => ({ l: p.name, s: p.title, u: purl(p) })),
  ].map(x => ({ ...x, k: (x.l + " " + x.s).toLowerCase() }));
  let hits = [], sel = 0;
  const draw = () => {
    list.innerHTML = hits.length ? hits.map((h, i) => `<a class="jump-item" role="option" id="j${i}" aria-selected="${i === sel}" href="${h.u}"><span class="jl">${esc(h.l)}</span><span class="js">${esc(h.s)}</span></a>`).join("")
      : `<p class="jump-empty">No person, site or team matches.</p>`;
    list.hidden = false; jump.setAttribute("aria-expanded", "true");
    if (hits.length) jump.setAttribute("aria-activedescendant", "j" + sel);
  };
  const close = () => { list.hidden = true; jump.setAttribute("aria-expanded", "false"); jump.removeAttribute("aria-activedescendant"); };
  jump.addEventListener("input", () => {
    const q = jump.value.trim().toLowerCase();
    if (!q) return close();
    const words = q.split(/\s+/);
    // ponytail: linear scan of ~2,300 entries per keystroke is instant; add a prefix index if the list grows 10x
    hits = index.filter(x => words.every(w => x.k.includes(w))).sort((a, b) => (b.l.toLowerCase().startsWith(q) - a.l.toLowerCase().startsWith(q))).slice(0, 8);
    sel = 0; draw();
  });
  jump.addEventListener("keydown", ev => {
    if (list.hidden) return;
    if (ev.key === "ArrowDown" || ev.key === "ArrowUp") { ev.preventDefault(); sel = (sel + (ev.key === "ArrowDown" ? 1 : hits.length - 1)) % Math.max(hits.length, 1); draw(); }
    else if (ev.key === "Enter" && hits[sel]) { ev.preventDefault(); location.href = hits[sel].u; }
    else if (ev.key === "Escape") { close(); }
  });
  document.addEventListener("click", ev => { if (!ev.target.closest(".jump")) close(); });
  document.addEventListener("keydown", ev => {
    if (ev.key === "/" && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { ev.preventDefault(); jump.focus(); }
  });

  /* ---------- directory: search, team and site filters, 50 per page ---------- */
  const dir = $("#dir-list");
  if (dir) {
    const q = $("#dir-q"), tSel = $("#dir-team"), sSel = $("#dir-site"), count = $("#dir-count"), prev = $("#dir-prev"), next = $("#dir-next");
    const params = new URLSearchParams(location.search);
    q.value = params.get("q") || ""; tSel.value = params.get("team") || ""; sSel.value = params.get("site") || "";
    const teamIx = slug => HY.teams.findIndex(t => t[0] === slug);
    const siteIx = id => HY.sites.findIndex(s => s[0] === id);
    const sorted = [...P].sort((a, b) => (b.real - a.real) || a.name.localeCompare(b.name));
    let pageNo = 0;
    const render = () => {
      const words = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      const ti = tSel.value ? teamIx(tSel.value) : null, si = sSel.value ? siteIx(sSel.value) : null;
      const rows = sorted.filter(p => (ti === null || p.team === ti) && (si === null || p.site === si) &&
        words.every(w => (p.name + " " + p.title).toLowerCase().includes(w)));
      const pages = Math.max(1, Math.ceil(rows.length / 50));
      pageNo = Math.min(pageNo, pages - 1);
      const from = pageNo * 50;
      dir.innerHTML = rows.slice(from, from + 50).map(p => {
        const t = team(p.team);
        return `<li><a class="row people-row" href="${purl(p)}">${portrait(p)}<span class="row-main"><span class="row-title">${esc(p.name)}</span><span class="row-meta">${esc(p.title)}</span></span>` +
          `<span class="col">${esc(t ? t[1] : HY.divisions[HY.leaderDiv[p.id]] || "Executive team")}</span><span class="row-trail">${esc(site(p.site)[1])}</span></a></li>`;
      }).join("");
      $("#dir-empty").hidden = rows.length > 0;
      count.textContent = rows.length ? `Showing ${(from + 1).toLocaleString()} to ${Math.min(from + 50, rows.length).toLocaleString()} of ${rows.length.toLocaleString()}` : "No matches";
      prev.disabled = pageNo === 0; next.disabled = pageNo >= pages - 1;
      const u = new URLSearchParams();
      if (q.value) u.set("q", q.value); if (tSel.value) u.set("team", tSel.value); if (sSel.value) u.set("site", sSel.value);
      history.replaceState(null, "", u.toString() ? "?" + u : location.pathname);
    };
    [q, tSel, sSel].forEach(el => el.addEventListener(el === q ? "input" : "change", () => { pageNo = 0; render(); }));
    prev.addEventListener("click", () => { pageNo--; render(); });
    next.addEventListener("click", () => { pageNo++; render(); });
    render();
  }

  /* ---------- sites: type tabs, region, search; counts follow the filters ---------- */
  const siteList = $("#site-list");
  if (siteList) {
    const items = [...siteList.children], q = $("#site-q"), region = $("#site-region"), tabs = [...document.querySelectorAll(".tab[data-type]")];
    let type = "";
    const apply = () => {
      const words = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      const base = items.filter(li => (!region.value || li.dataset.region === region.value) && words.every(w => li.dataset.text.includes(w)));
      const counts = {}; base.forEach(li => { counts[li.dataset.type] = (counts[li.dataset.type] || 0) + 1; });
      tabs.forEach(t => { const k = t.dataset.type; t.querySelector(".count").textContent = k ? (counts[k] || 0) : base.length; t.setAttribute("aria-pressed", String(k === type)); });
      const match = base.filter(li => !type || li.dataset.type === type);
      const pages = Math.max(1, Math.ceil(match.length / 50));
      pageNo = Math.min(pageNo, pages - 1);
      const from = pageNo * 50, onPage = new Set(match.slice(from, from + 50));
      items.forEach(li => { li.hidden = !onPage.has(li); });
      $("#site-count").textContent = match.length ? `Showing ${from + 1} to ${Math.min(from + 50, match.length)} of ${match.length}` : "No matches";
      $("#site-empty").hidden = match.length > 0;
      prev.disabled = pageNo === 0; next.disabled = pageNo >= pages - 1;
    };
    let pageNo = 0;
    const prev = $("#site-prev"), next = $("#site-next");
    const reset = () => { pageNo = 0; apply(); };
    prev.addEventListener("click", () => { pageNo--; apply(); });
    next.addEventListener("click", () => { pageNo++; apply(); });
    tabs.forEach(t => t.addEventListener("click", () => { type = t.dataset.type; reset(); }));
    q.addEventListener("input", reset); region.addEventListener("change", reset);
    apply();
  }

  /* ---------- profile ---------- */
  const prof = $("#profile");
  if (prof) {
    const p = byId.get(Number(new URLSearchParams(location.search).get("id"))) || byId.get(HY.viewer);
    const s = site(p.site), t = team(p.team), x = HY.extra[p.id] || {};
    const first = p.name.split(" ")[0];
    const mgr = byId.get(p.mgr);
    const reports = P.filter(r => r.mgr === p.id);
    const mates = t ? P.filter(r => r.team === p.team && r.site === p.site && r.id !== p.id).slice(0, 8) : [];
    document.title = `${p.name} · HyLife Home`;
    const today = new Date(HY.today + "T12:00");
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const tenure = start => { const d = new Date(start + "T12:00"); const y = (today - d) / 3.156e10; return y < 1 ? "Joined this year" : `${Math.floor(y)} year${y >= 2 ? "s" : ""} at HyLife`; };
    const section = (id, title, body) => `<section class="section" aria-labelledby="h-${id}"><div class="section-head"><h2 class="section-title" id="h-${id}">${title}</h2></div>${body}</section>`;
    const email = p.name.toLowerCase().replace(/[^a-z ]/g, "").replace(" ", ".") + "@hylife.example";
    const where = p.real ? (HY.divisions[HY.leaderDiv[p.id]] || "Executive team") : (t ? `<a href="${ROOT}teams/${t[0]}.html">${esc(t[1])}</a>` : "");
    const main = p.real
      ? section("about", "About", `<p class="prose" style="margin-top: var(--head-gap)">${esc(p.name)} is listed as ${esc(p.title)} on HyLife's 2018 management team page. This concept shows public titles only for real people.</p>
          <p class="source more"><a href="${HY.src.company[1]}" rel="noopener">${esc(HY.src.company[0])}</a></p>`)
      : (x.ask ? section("ask", `Ask ${esc(first)} about`, `<ul class="tags" style="margin-top: var(--head-gap)">${x.ask.map(a => `<li><span class="tag">${esc(a)}</span></li>`).join("")}</ul>`) : "") +
        (x.how ? section("how", `How ${esc(first)} works`, `<div class="prose" style="margin-top: var(--head-gap)"><p>${esc(x.how)}</p></div>`) : "") +
        (x.bio ? section("bio", "About", `<div class="prose" style="margin-top: var(--head-gap)"><p>${esc(x.bio)}</p></div>`) : "") +
        (mates.length ? section("mates", `Also on ${esc(t[1])} at this site`, `<ul class="rows">${mates.map(r => personRow(r, r.title + (r.shift && r.shift !== "Day" ? ", " + r.shift : ""))).join("")}</ul>`) : "") +
        (!x.ask && !x.how && !mates.length ? section("about", "About", `<div class="empty"><p>${esc(first)} hasn't added anything about how they work yet.</p></div>`) : "");
    const details = p.real ? "" : `<dl class="facts"><dt>Email</dt><dd>${esc(email)}</dd><dt>Phone</dt><dd class="num">ext. ${4000 + (p.id % 5000)}</dd>
        <dt>Site</dt><dd><a href="${ROOT}sites/${s[0]}.html">${esc(s[1])}</a></dd>${p.shift ? `<dt>Shift</dt><dd>${esc(p.shift)}</dd>` : ""}
        <dt>Joined</dt><dd>${months[+p.start.slice(5, 7) - 1]} ${p.start.slice(0, 4)}<br><span class="muted">${tenure(p.start)}</span></dd>
        <dt>Birthday</dt><dd>${months[+p.bday.slice(0, 2) - 1]} ${+p.bday.slice(3)}</dd></dl>`;
    const repHtml = reports.length ? `<p class="label" style="margin: var(--head-gap) 0 2px">Reports <span class="num">${reports.length.toLocaleString()}</span></p>
        <ul class="rows">${reports.slice(0, 10).map(r => personRow(r)).join("")}</ul>${reports.length > 10 ? `<p class="hint more">and ${(reports.length - 10).toLocaleString()} more</p>` : ""}` : "";
    const mgrHtml = mgr ? `<p class="label" style="margin: var(--head-gap) 0 2px">Manager</p><ul class="rows">${personRow(mgr, mgr.title)}</ul>` : "";
    prof.innerHTML = `<a class="back" href="${ROOT}people.html">&lsaquo; People</a>
      <header class="profile-head"><div class="profile-photo">${portrait(p, "xl")}</div><div class="profile-id">
        <h1 class="profile-name">${esc(p.name)}</h1><p class="profile-role">${esc(p.title)}${where ? `<span class="sep"></span>${where}` : ""}</p>
        <ul class="profile-now" aria-label="Where and when">${p.real ? "" : `<li>${esc(s[1])}</li>${p.shift ? `<li>${esc(p.shift)}${p.shift === "Day" ? " shift" : ""}</li>` : ""}`}</ul>
        ${p.real ? "" : `<div class="profile-actions"><a class="btn btn-primary" href="mailto:${esc(email)}">Email ${esc(first)}</a></div>`}
      </div></header>
      <div class="two-col"><div class="mainc">${main}</div><aside class="side" aria-label="Details">
        ${details ? section("details", "Details", details) : ""}
        ${section("org", "Reporting", (mgrHtml + repHtml) || `<div class="empty"><p>Reporting lines between the named executives are not shown.</p></div>`)}
      </aside></div>`;
  }
})();
