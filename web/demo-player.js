/**
 * Interactive Localization Studio Engine for MoST
 * Synchronizes dual-view monocular+semantic MP4 video with:
 *   1. Real-time scale-free local semantic topology canvas
 *   2. Real-time OBRC primary corridor posterior & height recovery canvas
 *   3. High-DPI interactive 2D OSM vector blueprint + GP-MPP localization canvas
 */
(function () {
  "use strict";

  const SPEEDS = [0.5, 1.0, 1.5];
  const GRAD_STOPS = [
    [0.0, [22, 163, 74]],   // #16A34A green
    [0.3, [101, 163, 13]],  // #65A30D lime
    [0.55, [234, 179, 8]],  // #EAB308 yellow
    [0.8, [234, 88, 12]],   // #EA580C orange
    [1.0, [220, 38, 38]],   // #DC2626 red
  ];

  function gradColor(t) {
    const c = Math.max(0, Math.min(1, t));
    for (let i = 0; i < GRAD_STOPS.length - 1; i++) {
      const [t0, c0] = GRAD_STOPS[i];
      const [t1, c1] = GRAD_STOPS[i + 1];
      if (c >= t0 && c <= t1) {
        const f = (c - t0) / Math.max(t1 - t0, 1e-6);
        const r = Math.round(c0[0] + (c1[0] - c0[0]) * f);
        const g = Math.round(c0[1] + (c1[1] - c0[1]) * f);
        const b = Math.round(c0[2] + (c1[2] - c0[2]) * f);
        return `rgb(${r},${g},${b})`;
      }
    }
    return "rgb(220,38,38)";
  }

  function tr(key, fallback) {
    const lang = window.__mostLang || "en";
    const dict = (window.MOST_I18N && window.MOST_I18N[lang]) || {};
    return dict[key] || fallback || key;
  }

  class LocalizationStudio {
    constructor() {
      this.cases = [];
      this.activeIdx = 1; // Default to Case B (tid=275, dual 90-deg sharp turn GP warp)
      this.speedIdx = 1;
      this.isScrubbing = false;
      this.videoBlobCache = {};
      this.selectSeq = 0;
      this.layers = {
        vo: true,
        gt: true,
        topo: true,
        modes: true,
        warp: true,
      };
      this.rafId = null;

      this.els = {
        tabs: document.getElementById("scenario-tabs"),
        viewport: document.getElementById("video-viewport"),
        video: document.getElementById("demo-video"),
        btnPlay: document.getElementById("btn-play-pause"),
        iconPlay: document.getElementById("icon-play"),
        iconPause: document.getElementById("icon-pause"),
        scrubber: document.getElementById("demo-scrubber"),
        batchMarkers: document.getElementById("batch-markers"),
        timeReadout: document.getElementById("time-readout"),
        btnSpeed: document.getElementById("btn-speed"),
        stageStrip: document.getElementById("stage-strip"),
        localCanvas: document.getElementById("local-topo-canvas"),
        localLmBadge: document.getElementById("local-lm-badge"),
        obrcCanvas: document.getElementById("obrc-canvas"),
        batchBadge: document.getElementById("batch-badge"),
        statP1: document.getElementById("stat-p1"),
        statDj: document.getElementById("stat-dj"),
        statHeight: document.getElementById("stat-height"),
        osmCanvas: document.getElementById("osm-map-canvas"),
        lockBadge: document.getElementById("lock-badge"),
        hudMostAte: document.getElementById("hud-most-ate"),
        hudVoAte: document.getElementById("hud-vo-ate"),
        hudMatched: document.getElementById("hud-matched"),
        hudLen: document.getElementById("hud-len"),
        layerToggles: document.getElementById("layer-toggles"),
      };
    }

    async init() {
      if (!this.els.video || !this.els.osmCanvas) return;
      try {
        const res = await fetch("data/localization_demos.json");
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        this.cases = data.cases || [];
      } catch (err) {
        console.error("[MoST Studio] Failed to load localization_demos.json:", err);
        return;
      }

      if (!this.cases.length) return;
      this.bindEvents();
      this.renderScenarioTabs();
      this.selectCase(Math.min(this.activeIdx, this.cases.length - 1), true);
      this.startLoop();

      window.addEventListener("most:langchange", () => {
        this.renderScenarioTabs();
        this.renderBatchMarkers();
        this.renderFrame();
      });

      window.addEventListener("resize", () => {
        this.layoutBatchMarkers();
        this.renderFrame();
      });
    }

    bindEvents() {
      const v = this.els.video;

      // View mode buttons (Split / Raw / Semantic)
      document.querySelectorAll(".view-mode-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          document.querySelectorAll(".view-mode-btn").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          this.els.viewport.setAttribute("data-view", btn.dataset.viewMode || "split");
        });
      });

      // Play/Pause
      this.els.btnPlay.addEventListener("click", () => {
        if (v.paused) {
          v.play().catch(() => {});
        } else {
          v.pause();
        }
      });

      v.addEventListener("play", () => this.syncPlayIcon());
      v.addEventListener("pause", () => this.syncPlayIcon());
      v.addEventListener("loadedmetadata", () => {
        v.playbackRate = SPEEDS[this.speedIdx];
        this.renderFrame();
      });

      // Scrubber
      this.els.scrubber.addEventListener("input", () => {
        this.isScrubbing = true;
        const c = this.currentCase();
        const dur = v.duration && isFinite(v.duration) ? v.duration : c.video.duration_s;
        const frac = Number(this.els.scrubber.value) / 1000;
        if (isFinite(dur) && dur > 0) {
          v.currentTime = frac * dur;
        }
        this.renderFrame();
      });
      this.els.scrubber.addEventListener("change", () => {
        this.isScrubbing = false;
      });

      // Speed toggle
      this.els.btnSpeed.addEventListener("click", () => {
        this.speedIdx = (this.speedIdx + 1) % SPEEDS.length;
        const spd = SPEEDS[this.speedIdx];
        v.playbackRate = spd;
        this.els.btnSpeed.textContent = `${spd.toFixed(1)}×`;
      });

      // Layer toggles
      this.els.layerToggles.querySelectorAll(".layer-chip").forEach((chip) => {
        chip.addEventListener("click", () => {
          const key = chip.dataset.layer;
          if (!key) return;
          this.layers[key] = !this.layers[key];
          chip.classList.toggle("active", this.layers[key]);
          this.renderFrame();
        });
      });
    }

    syncPlayIcon() {
      const paused = this.els.video.paused;
      this.els.iconPlay.style.display = paused ? "block" : "none";
      this.els.iconPause.style.display = paused ? "none" : "block";
    }

    currentCase() {
      return this.cases[this.activeIdx];
    }

    renderScenarioTabs() {
      const lang = window.__mostLang || "en";
      const letters = ["(a)", "(b)", "(c)"];
      this.els.tabs.innerHTML = "";
      this.cases.forEach((c, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "scenario-tab" + (idx === this.activeIdx ? " active" : "");
        btn.setAttribute("role", "tab");
        btn.setAttribute("aria-selected", idx === this.activeIdx ? "true" : "false");
        const title = lang === "zh" ? c.zh_title : c.en_title;
        const sub = lang === "zh" ? c.zh_subtitle : c.en_subtitle;
        btn.innerHTML = `
          <div class="scenario-tab-meta">
            <span>${letters[idx] || ""} ${c.zone} · L=${c.summary.path_len_m}m</span>
            <span>ATE ${c.summary.post_ate_m}m</span>
          </div>
          <strong>${title}</strong>
          <small>${sub}</small>
        `;
        btn.addEventListener("click", () => this.selectCase(idx, true));
        this.els.tabs.appendChild(btn);
      });
    }

    renderBatchMarkers() {
      const c = this.currentCase();
      if (!c) return;
      const nFr = Math.max(c.video.n_frames - 1, 1);
      const container = this.els.batchMarkers;
      container.innerHTML = "";
      this.batchMarkerItems = [];

      c.batches.forEach((b, bi) => {
        const frac = Math.min(1, Math.max(0, b.end_fi / nFr));

        const tick = document.createElement("span");
        tick.className = "batch-tick" + (b.locked_here ? " locked" : "");
        container.appendChild(tick);

        const el = document.createElement("span");
        el.className = "batch-marker" + (b.locked_here ? " locked" : "");
        el.textContent = b.locked_here ? `B${bi + 1}·LOCK` : `B${bi + 1}`;
        el.title = `Jump to Batch ${bi + 1} (frame ${b.end_fi})`;
        el.addEventListener("mouseenter", () => tick.classList.add("is-hovered"));
        el.addEventListener("mouseleave", () => tick.classList.remove("is-hovered"));
        el.addEventListener("click", () => {
          const v = this.els.video;
          const dur = v.duration && isFinite(v.duration) ? v.duration : c.video.duration_s;
          v.currentTime = frac * dur;
          this.renderFrame();
        });
        container.appendChild(el);

        this.batchMarkerItems.push({ frac, tick, el });
      });

      this.layoutBatchMarkers();
    }

    layoutBatchMarkers() {
      const container = this.els.batchMarkers;
      const items = this.batchMarkerItems;
      if (!container || !items || !items.length) return;

      const W = container.clientWidth;
      if (W <= 0) {
        requestAnimationFrame(() => this.layoutBatchMarkers());
        return;
      }

      const thumbPad = 7;
      const usableW = Math.max(W - thumbPad * 2, 1);
      const gap = 6;

      const widths = items.map((item) => Math.ceil(item.el.getBoundingClientRect().width || item.el.offsetWidth || 24));
      const tickXs = items.map((item) => thumbPad + item.frac * usableW);
      const lefts = tickXs.map((tx, i) => tx - widths[i] / 2);

      // Pack right-to-left so tightly spaced labels (e.g., B3 & B4·LOCK) never overlap or clip past the right edge
      const last = items.length - 1;
      lefts[last] = Math.min(lefts[last], W - widths[last]);
      for (let i = last - 1; i >= 0; i--) {
        const maxLeft = lefts[i + 1] - gap - widths[i];
        if (lefts[i] > maxLeft) lefts[i] = maxLeft;
      }

      // Clamp left-to-right so nothing overflows past the left edge on very narrow viewports
      if (lefts[0] < 0) lefts[0] = 0;
      for (let i = 1; i <= last; i++) {
        const minLeft = lefts[i - 1] + widths[i - 1] + gap;
        if (lefts[i] < minLeft) lefts[i] = minLeft;
      }

      items.forEach((item, i) => {
        item.tick.style.left = `${tickXs[i].toFixed(1)}px`;
        item.el.style.left = `${lefts[i].toFixed(1)}px`;
      });
    }

    async getPlayableVideoUrl(fileUrl) {
      if (this.videoBlobCache[fileUrl]) {
        return this.videoBlobCache[fileUrl];
      }
      try {
        const res = await fetch(fileUrl);
        if (res.ok) {
          const blob = await res.blob();
          const objUrl = URL.createObjectURL(blob);
          this.videoBlobCache[fileUrl] = objUrl;
          return objUrl;
        }
      } catch (_) {
        // Fallback to direct URL if fetch fails
      }
      return fileUrl;
    }

    async selectCase(idx, autoplay) {
      this.activeIdx = idx;
      const mySeq = ++this.selectSeq;
      this.renderScenarioTabs();
      this.renderBatchMarkers();

      const c = this.currentCase();
      const v = this.els.video;
      const srcUrl = await this.getPlayableVideoUrl(c.video.video_file);
      if (mySeq !== this.selectSeq) return;
      v.src = srcUrl;
      v.currentTime = 0;
      v.playbackRate = SPEEDS[this.speedIdx];
      if (autoplay) {
        v.play().catch(() => {
          this.syncPlayIcon();
        });
      }
      this.renderFrame();
    }

    startLoop() {
      const tick = () => {
        this.renderFrame();
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    getProgress() {
      const c = this.currentCase();
      const v = this.els.video;
      const dur = v.duration && isFinite(v.duration) && v.duration > 0 ? v.duration : c.video.duration_s;
      const t = isFinite(v.currentTime) ? v.currentTime : 0;
      const frac = Math.max(0, Math.min(1, dur > 0 ? t / dur : 0));
      return { frac, t, dur };
    }

    setupHiDPI(canvas) {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(10, Math.round(rect.width));
      const h = Math.max(10, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.round(w * dpr);
      const ph = Math.round(h * dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { ctx, w, h };
    }

    renderFrame() {
      const c = this.currentCase();
      if (!c) return;

      const { frac, t, dur } = this.getProgress();
      const nFr = Math.max(c.video.n_frames - 1, 1);
      const curFi = frac * nFr;

      if (!this.isScrubbing) {
        this.els.scrubber.value = String(Math.round(frac * 1000));
      }
      this.els.timeReadout.textContent = `${t.toFixed(1)}s / ${dur.toFixed(1)}s`;

      // Determine active incremental batch
      let curBatchIdx = 0;
      for (let bi = 0; bi < c.batches.length; bi++) {
        if (curFi >= c.batches[bi].end_fi * 0.65) {
          curBatchIdx = bi;
        }
      }
      const activeBatch = c.batches[curBatchIdx];
      const lockFi = c.summary.lock_fi;
      const isLockedNow = curFi >= lockFi * 0.92;

      // Update stage pills
      const stagePills = this.els.stageStrip.querySelectorAll(".stage-pill");
      let activeStage = 0;
      if (isLockedNow) activeStage = 3;
      else if (curBatchIdx >= 2) activeStage = 2;
      else if (curBatchIdx >= 1 || curFi >= c.batches[0].end_fi * 0.55) activeStage = 1;
      stagePills.forEach((pill, i) => {
        pill.classList.toggle("active", i === activeStage);
        pill.classList.toggle("done", i < activeStage || (isLockedNow && i === 3));
      });

      // Update badges & HUD readouts
      const lang = window.__mostLang || "en";
      this.els.batchBadge.textContent =
        lang === "zh"
          ? `批次 ${curBatchIdx + 1}/${c.batches.length}`
          : `Batch ${curBatchIdx + 1}/${c.batches.length}`;

      const lmCount = activeBatch.local_topo.lms.filter((lm) => lm.t <= Math.max(0.15, frac + 0.08)).length;
      this.els.localLmBadge.textContent =
        lang === "zh" ? `${lmCount} 个局部地标` : `${lmCount} landmarks`;

      this.els.statP1.textContent = `${(activeBatch.p1 * 100).toFixed(1)}%`;
      this.els.statDj.textContent = `${activeBatch.corridor_log_bf >= 0 ? "+" : ""}${activeBatch.corridor_log_bf.toFixed(2)}`;
      this.els.statHeight.textContent = `${activeBatch.scale_m.toFixed(2)} m`;

      // Lock badge
      this.els.lockBadge.classList.toggle("is-locked", isLockedNow);
      if (isLockedNow) {
        const key = c.summary.lock_mode === "early" ? "studio.status_early" : "studio.status_term";
        this.els.lockBadge.textContent = `● ${tr(key, "OBRC LOCKED")}`;
      } else {
        this.els.lockBadge.textContent = `◌ ${tr("studio.status_accum", "ACCUMULATING")}`;
      }

      this.els.hudMostAte.textContent = `${activeBatch.ate_mean.toFixed(2)} m / ${activeBatch.yaw_err.toFixed(1)}°`;
      this.els.hudVoAte.textContent = `${c.summary.rigid_ate_m.toFixed(2)} m`;
      this.els.hudMatched.textContent = `${activeBatch.n_matched} / ${activeBatch.n_rare}`;
      this.els.hudLen.textContent = `${(c.summary.path_len_m * frac).toFixed(1)} / ${c.summary.path_len_m.toFixed(1)} m`;

      this.drawLocalTopology(c, activeBatch, frac);
      this.drawObrcChart(c, curBatchIdx, isLockedNow);
      this.drawOsmMap(c, activeBatch, curFi, frac, isLockedNow);
    }

    drawLocalTopology(c, activeBatch, frac) {
      const { ctx, w, h } = this.setupHiDPI(this.els.localCanvas);
      ctx.fillStyle = "#fafbfd";
      ctx.fillRect(0, 0, w, h);

      // Clean architectural light grid
      ctx.strokeStyle = "rgba(15, 23, 42, 0.055)";
      ctx.lineWidth = 1;
      for (let x = 20; x < w; x += 24) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      for (let y = 20; y < h; y += 24) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }

      const fullTopo = c.batches[c.batches.length - 1].local_topo;
      const trajAll = fullTopo.traj;
      if (!trajAll || trajAll.length < 2) return;

      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      const allPts = trajAll.concat(fullTopo.lms.map((l) => [l.x, l.y]));
      for (const [x, y] of allPts) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
      const pad = 20;
      const spanX = Math.max(maxX - minX, 0.8);
      const spanY = Math.max(maxY - minY, 0.8);
      const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanY);
      const cx = 0.5 * (minX + maxX);
      const cy = 0.5 * (minY + maxY);
      const toPx = (x, y) => [w * 0.5 + (x - cx) * scale, h * 0.5 - (y - cy) * scale];

      const nShow = Math.max(2, Math.round(trajAll.length * Math.max(0.04, frac)));

      // Topological edges (subtle cool slate)
      const lms = activeBatch.local_topo.lms;
      const visibleMask = lms.map((lm) => lm.t <= Math.max(0.15, frac + 0.08));
      ctx.strokeStyle = "rgba(100, 116, 139, 0.34)";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      for (const [ei, ej] of activeBatch.local_topo.edges) {
        if (ei < lms.length && ej < lms.length && visibleMask[ei] && visibleMask[ej]) {
          const [x1, y1] = toPx(lms[ei].x, lms[ei].y);
          const [x2, y2] = toPx(lms[ej].x, lms[ej].y);
          ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        }
      }
      ctx.setLineDash([]);

      // Normalized local trajectory (Apple Optical Blue)
      ctx.strokeStyle = "#0066cc";
      ctx.lineWidth = 2.4;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      for (let i = 0; i < nShow; i++) {
        const [px, py] = toPx(trajAll[i][0], trajAll[i][1]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Current camera frustum cone (soft Apple Blue)
      const tip = trajAll[nShow - 1];
      const prev = trajAll[Math.max(0, nShow - 3)];
      const [tx, ty] = toPx(tip[0], tip[1]);
      const [px0, py0] = toPx(prev[0], prev[1]);
      const ang = Math.atan2(ty - py0, tx - px0);
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(ang);
      ctx.fillStyle = "rgba(0, 102, 204, 0.14)";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(22, -10);
      ctx.lineTo(22, 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#0066cc";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Landmarks (Restrained Slate + Muted Iris)
      lms.forEach((lm, idx) => {
        if (!visibleMask[idx]) return;
        const [lx, ly] = toPx(lm.x, lm.y);
        if (lm.c === "pillar") {
          ctx.fillStyle = "#475569";
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 1;
          ctx.fillRect(lx - 3.2, ly - 3.2, 6.4, 6.4);
          ctx.strokeRect(lx - 3.2, ly - 3.2, 6.4, 6.4);
        } else if (lm.c === "zebra") {
          ctx.fillStyle = "#64748b";
          ctx.beginPath();
          ctx.moveTo(lx, ly - 4.4);
          ctx.lineTo(lx + 4.4, ly + 3.4);
          ctx.lineTo(lx - 4.4, ly + 3.4);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillStyle = "#5e5ce6";
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(lx, ly, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          if (lm.h) {
            ctx.strokeStyle = "#5e5ce6";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(lx, ly);
            ctx.lineTo(lx + lm.h[0] * 11, ly - lm.h[1] * 11);
            ctx.stroke();
          }
        }
      });

      ctx.font = "600 9.5px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillStyle = "#64748b";
      ctx.textAlign = "left";
      ctx.fillText("hc ≡ 1 (Scale-Free)", 8, 14);
    }

    drawObrcChart(c, curBatchIdx, isLockedNow) {
      const { ctx, w, h } = this.setupHiDPI(this.els.obrcCanvas);
      ctx.fillStyle = "#fafbfd";
      ctx.fillRect(0, 0, w, h);

      const padL = 32, padR = 14, padT = 22, padB = 22;
      const cw = w - padL - padR;
      const ch = h - padT - padB;

      ctx.strokeStyle = "rgba(15, 23, 42, 0.08)";
      ctx.lineWidth = 1;
      ctx.font = "600 9px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillStyle = "#64748b";
      ctx.textAlign = "right";
      for (const v of [0, 0.5, 1.0]) {
        const y = padT + ch * (1 - v);
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
        ctx.fillText(`${Math.round(v * 100)}%`, padL - 5, y + 3);
      }

      // Early lock threshold line (1 - alpha_on = 0.95)
      const thrY = padT + ch * (1 - 0.95);
      ctx.strokeStyle = "rgba(20, 108, 56, 0.45)";
      ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(padL, thrY); ctx.lineTo(w - padR, thrY); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#146c38";
      ctx.textAlign = "left";
      ctx.fillText("1 − α_on (95%)", padL + 4, thrY - 6);

      const n = c.batches.length;
      const barW = Math.min(34, (cw / n) * 0.52);

      c.batches.forEach((b, bi) => {
        const cx = padL + ((bi + 0.5) / n) * cw;
        const bh = Math.max(3, b.p1 * ch);
        const y = padT + ch - bh;
        const isPastOrCur = bi <= curBatchIdx;

        let fill = "#e2e8f0";
        if (isPastOrCur) {
          fill = b.locked_here && isLockedNow
            ? "#146c38"
            : bi === curBatchIdx
              ? "#0066cc"
              : "rgba(0, 102, 204, 0.48)";
        }
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.roundRect(cx - barW / 2, y, barW, bh, [5, 5, 0, 0]);
        ctx.fill();

        if (isPastOrCur) {
          const insideBar = b.p1 >= 0.72 && bh >= 22;
          ctx.fillStyle = insideBar ? "#ffffff" : "#12131a";
          ctx.textAlign = "center";
          ctx.fillText(`${Math.round(b.p1 * 100)}%`, cx, insideBar ? y + 13 : y - 5);
        }

        ctx.fillStyle = bi === curBatchIdx ? "#12131a" : "#64748b";
        ctx.textAlign = "center";
        ctx.fillText(`B${bi + 1}`, cx, h - 6);
      });
    }

    drawOsmMap(c, activeBatch, curFi, frac, isLockedNow) {
      const { ctx, w, h } = this.setupHiDPI(this.els.osmCanvas);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);

      const [x0, x1] = c.viewport.xlim;
      const [y0, y1] = c.viewport.ylim;
      const spanX = x1 - x0;
      const spanY = y1 - y0;
      const scale = Math.min((w - 16) / spanX, (h - 16) / spanY);
      const offX = (w - spanX * scale) * 0.5;
      const offY = (h - spanY * scale) * 0.5;

      const toPx = (x, y) => [offX + (x - x0) * scale, h - (offY + (y - y0) * scale)];

      const drawPolys = (polys, fill, stroke, lw) => {
        if (!polys || !polys.length) return;
        ctx.beginPath();
        for (const poly of polys) {
          if (poly.length < 2) continue;
          const [sx, sy] = toPx(poly[0][0], poly[0][1]);
          ctx.moveTo(sx, sy);
          for (let i = 1; i < poly.length; i++) {
            const [px, py] = toPx(poly[i][0], poly[i][1]);
            ctx.lineTo(px, py);
          }
          if (fill) ctx.closePath();
        }
        if (fill) {
          ctx.fillStyle = fill;
          ctx.fill();
        }
        if (stroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = lw;
          ctx.stroke();
        }
      };

      // 1. Calm Architectural OSM Blueprint (Restrained Cool Neutrals)
      const osm = c.osm;
      drawPolys(osm.envelope, "#f8fafc", "#94a3b8", 1.0);
      drawPolys(osm.zone_block, "#f1f5f9", "#d8e0ea", 0.55);
      drawPolys(osm.struct_core, "#e6ecf3", "#b4c0cf", 0.75);
      drawPolys(osm.stall, "#ffffff", "#dde4ee", 0.5);
      drawPolys(osm.minor_line, null, "#dde4ee", 0.45);
      drawPolys(osm.pillar, "rgba(71, 85, 105, 0.55)", null, 0);
      drawPolys(osm.zebra, "rgba(148, 163, 184, 0.34)", null, 0);
      drawPolys(osm.arrow, "rgba(94, 92, 230, 0.24)", null, 0);

      // Compute current visible trajectory index synced to curFi
      const kfFis = c.kf_fis;
      let curIdx = 1;
      for (let i = 0; i < kfFis.length; i++) {
        if (kfFis[i] <= curFi) curIdx = i;
      }
      curIdx = Math.max(1, Math.min(c.post_r.length - 1, curIdx));

      // 2. Competing Multi-Hypothesis Modes (Calm Slate + Soft Apple Blue Primary)
      if (this.layers.modes && activeBatch.modes && activeBatch.modes.length) {
        const pulse = 0.75 + 0.25 * Math.sin(performance.now() * 0.005);
        activeBatch.modes.forEach((m, mi) => {
          if (m.x < x0 - 4 || m.x > x1 + 4 || m.y < y0 - 4 || m.y > y1 + 4) return;
          const [mx, my] = toPx(m.x, m.y);
          const rad = 5 + m.w * 13 * pulse;
          ctx.save();
          ctx.beginPath();
          ctx.arc(mx, my, rad, 0, Math.PI * 2);
          ctx.fillStyle = mi === 0
            ? `rgba(0, 102, 204, ${0.12 + m.w * 0.14})`
            : `rgba(100, 116, 139, ${0.10 + m.w * 0.20})`;
          ctx.fill();
          ctx.lineWidth = mi === 0 ? 1.5 : 1.0;
          ctx.strokeStyle = mi === 0 ? "rgba(0, 102, 204, 0.65)" : "rgba(100, 116, 139, 0.45)";
          ctx.stroke();
          ctx.restore();
        });
      }

      // 3. Matched Semantic Topology (Slate Pillars + Muted Iris Arrows)
      if (this.layers.topo) {
        if (activeBatch.topo_edges && activeBatch.topo_edges.length) {
          ctx.save();
          ctx.strokeStyle = "rgba(100, 116, 139, 0.55)";
          ctx.lineWidth = 1.15;
          ctx.setLineDash([4, 3]);
          for (const [p1, p2] of activeBatch.topo_edges) {
            const [ax, ay] = toPx(p1[0], p1[1]);
            const [bx, by] = toPx(p2[0], p2[1]);
            ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
          }
          ctx.restore();
        }
        if (activeBatch.matched_pts && activeBatch.matched_pts.length) {
          for (const [gx, gy, coarse] of activeBatch.matched_pts) {
            const [px, py] = toPx(gx, gy);
            if (coarse === "pillar") {
              ctx.fillStyle = "#475569";
              ctx.strokeStyle = "#ffffff";
              ctx.lineWidth = 1;
              ctx.fillRect(px - 3.6, py - 3.6, 7.2, 7.2);
              ctx.strokeRect(px - 3.6, py - 3.6, 7.2, 7.2);
            } else {
              ctx.fillStyle = "#5e5ce6";
              ctx.strokeStyle = "#ffffff";
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.arc(px, py, 4.6, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }
          }
        }
      }

      // 4. Rigid Sim(2) VO Drift Trajectory (Muted Editorial Coral Dotted)
      if (this.layers.vo && c.rigid_r.length > 1) {
        ctx.save();
        ctx.strokeStyle = "rgba(217, 83, 79, 0.85)";
        ctx.lineWidth = 2.1;
        ctx.setLineDash([3, 4.5]);
        ctx.lineCap = "round";
        ctx.beginPath();
        for (let i = 0; i <= curIdx; i++) {
          const [px, py] = toPx(c.rigid_r[i][0], c.rigid_r[i][1]);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }

      // 5. MoST GP-MPP Posterior Trajectory (Clean Apple Optical Blue Solid Curve)
      const nPost = c.post_r.length;
      ctx.save();
      ctx.strokeStyle = "#0066cc";
      ctx.lineWidth = 3.2;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      for (let i = 0; i <= curIdx; i++) {
        const [px, py] = toPx(c.post_r[i][0], c.post_r[i][1]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      // Start marker (clean Apple Blue ring)
      const [sx0, sy0] = toPx(c.post_r[0][0], c.post_r[0][1]);
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#0066cc";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(sx0, sy0, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 6. Ground Truth Trajectory (Crisp Graphite Dashed)
      if (this.layers.gt && c.gt_r.length > 1) {
        ctx.save();
        ctx.strokeStyle = "rgba(29, 29, 31, 0.82)";
        ctx.lineWidth = 1.7;
        ctx.setLineDash([5, 3.5]);
        ctx.beginPath();
        for (let i = 0; i <= curIdx; i++) {
          const [px, py] = toPx(c.gt_r[i][0], c.gt_r[i][1]);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }

      // 7. Muted Coral GP Warp Pull Arrows (VO -> MoST where drift > 1.15 m)
      if (this.layers.warp && this.layers.vo) {
        const fracs = [0.62, 0.78, 0.94];
        for (const f of fracs) {
          const ki = Math.min(curIdx, Math.floor((nPost - 1) * f));
          if (ki > curIdx || ki < 4) continue;
          const dx = c.post_r[ki][0] - c.rigid_r[ki][0];
          const dy = c.post_r[ki][1] - c.rigid_r[ki][1];
          if (Math.hypot(dx, dy) > 1.15) {
            const [vx, vy] = toPx(c.rigid_r[ki][0], c.rigid_r[ki][1]);
            const [px, py] = toPx(c.post_r[ki][0], c.post_r[ki][1]);
            this.drawArrow(ctx, vx, vy, px, py, "#c93b3b", 1.7);
          }
        }
      }

      // 8. Turn-hinge diamonds
      if (c.turn_pts && c.turn_pts.length) {
        for (const [tx, ty] of c.turn_pts) {
          const [px, py] = toPx(tx, ty);
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = "#ffffff";
          ctx.strokeStyle = "#1d1d1f";
          ctx.lineWidth = 1.5;
          ctx.fillRect(-4.3, -4.3, 8.6, 8.6);
          ctx.strokeRect(-4.3, -4.3, 8.6, 8.6);
          ctx.restore();
        }
      }

      // 9. Live Vehicle Heading Arrow (Apple Optical Blue)
      const tip = c.post_r[curIdx];
      const prev = c.post_r[Math.max(0, curIdx - 3)];
      const [vx, vy] = toPx(tip[0], tip[1]);
      const [px0, py0] = toPx(prev[0], prev[1]);
      const headAng = Math.atan2(vy - py0, vx - px0);
      ctx.save();
      ctx.translate(vx, vy);
      ctx.rotate(headAng);
      ctx.fillStyle = "#0066cc";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-6, -5.5);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-6, 5.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // 10. 10 m Scale Bar (bottom-right)
      const sbPx = 10.0 * scale;
      const sbX2 = w - 16;
      const sbX1 = sbX2 - sbPx;
      const sbY = h - 18;
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      ctx.fillRect(sbX1 - 8, sbY - 17, sbPx + 16, 25);
      ctx.strokeStyle = "#1d1d1f";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(sbX1, sbY); ctx.lineTo(sbX2, sbY);
      ctx.moveTo(sbX1, sbY - 4); ctx.lineTo(sbX1, sbY + 4);
      ctx.moveTo(sbX2, sbY - 4); ctx.lineTo(sbX2, sbY + 4);
      ctx.stroke();
      ctx.fillStyle = "#1d1d1f";
      ctx.font = "600 10px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("10 m", 0.5 * (sbX1 + sbX2), sbY - 5);

      // 11. Compact Floating Legend (bottom-left — 2-Tone + Graphite)
      const legItems = [
        { col: "#0066cc", lbl: "MoST GP-MPP" },
        { col: "#d9534f", lbl: "Rigid VO" },
        { col: "#1d1d1f", lbl: "GT" },
      ];
      ctx.fillStyle = "rgba(255,255,255,0.94)";
      ctx.strokeStyle = "rgba(18, 19, 26, 0.12)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(10, h - 34, 214, 24, 8);
      ctx.fill();
      ctx.stroke();
      let lx = 18;
      ctx.font = "600 10px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.textAlign = "left";
      for (const it of legItems) {
        ctx.fillStyle = it.col;
        ctx.fillRect(lx, h - 25, 11, 3.2);
        ctx.fillStyle = "#1d1d1f";
        ctx.fillText(it.lbl, lx + 15, h - 19);
        lx += it.lbl === "MoST GP-MPP" ? 90 : it.lbl === "Rigid VO" ? 66 : 36;
      }
    }

    drawArrow(ctx, x1, y1, x2, y2, color, lw) {
      const ang = Math.atan2(y2 - y1, x2 - x1);
      const head = 7;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2 - Math.cos(ang) * 4, y2 - Math.sin(ang) * 4);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - head * Math.cos(ang - 0.45), y2 - head * Math.sin(ang - 0.45));
      ctx.lineTo(x2 - head * Math.cos(ang + 0.45), y2 - head * Math.sin(ang + 0.45));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    const studio = new LocalizationStudio();
    window.__mostStudio = studio;
    studio.init();
  });
})();
