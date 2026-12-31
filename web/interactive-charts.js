/**
 * MoST Interactive Vector Chart Engine (Figures 4, 5, 6, 7)
 * Zero-dependency HiDPI SVG engine backed by 100% real experimental data (data/paper_charts.json).
 *
 * Interactions:
 *   - Hover any curve, bar, point, or legend item -> spotlight target series, smoothly dim others
 *   - Click any curve, bar, point, or legend item -> pin/unpin multi-series comparison (click canvas to clear)
 *   - Dynamic Liquid Glass frosted tooltips with bilingual (EN/ZH) exact experimental readouts
 *   - Cross-widget sync with Table 1 paradigm filter bar (`most:paradigmfilter`) for Figs 4 & 5
 */
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";

  function el(tag, attrs, parent) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v !== undefined && v !== null) node.setAttribute(k, String(v));
      }
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function txt(content, attrs, parent) {
    const node = el("text", attrs, parent);
    node.textContent = content;
    return node;
  }

  function isZh() {
    return (window.__mostLang || "en") === "zh";
  }

  function paradigmLabel(cat) {
    const zh = isZh();
    const map = {
      ours: zh ? "本文 MoST" : "Ours",
      vdb: zh ? "视觉建库参照" : "Visual DB Ref.",
      bev: zh ? "鸟瞰匹配" : "BEV Matching",
      ray: zh ? "平面图射线" : "Floorplan Ray",
      topo: zh ? "语义拓扑" : "Semantic Topo.",
    };
    return map[cat] || cat;
  }

  // Geometric marker paths centered at (cx, cy) with radius r
  function addMarker(parent, shape, cx, cy, r, attrs) {
    const a = Object.assign({}, attrs);
    if (shape === "circle" || shape === "o") {
      return el("circle", Object.assign({ cx, cy, r }, a), parent);
    }
    if (shape === "square" || shape === "s") {
      return el("rect", Object.assign({ x: cx - r, y: cy - r, width: r * 2, height: r * 2, rx: 1.2 }, a), parent);
    }
    if (shape === "diamond" || shape === "D" || shape === "d") {
      const rx = shape === "d" ? r * 0.85 : r * 1.15;
      const ry = r * 1.18;
      const d = `M ${cx} ${cy - ry} L ${cx + rx} ${cy} L ${cx} ${cy + ry} L ${cx - rx} ${cy} Z`;
      return el("path", Object.assign({ d }, a), parent);
    }
    if (shape === "star" || shape === "*") {
      const pts = [];
      for (let i = 0; i < 10; i++) {
        const ang = -Math.PI / 2 + (i * Math.PI) / 5;
        const rad = i % 2 === 0 ? r * 1.38 : r * 0.58;
        pts.push(`${(cx + rad * Math.cos(ang)).toFixed(2)},${(cy + rad * Math.sin(ang)).toFixed(2)}`);
      }
      return el("polygon", Object.assign({ points: pts.join(" ") }, a), parent);
    }
    if (shape === "tri-up" || shape === "^") {
      const d = `M ${cx} ${cy - r * 1.2} L ${cx + r * 1.15} ${cy + r * 0.95} L ${cx - r * 1.15} ${cy + r * 0.95} Z`;
      return el("path", Object.assign({ d }, a), parent);
    }
    if (shape === "tri-down" || shape === "v") {
      const d = `M ${cx} ${cy + r * 1.2} L ${cx + r * 1.15} ${cy - r * 0.95} L ${cx - r * 1.15} ${cy - r * 0.95} Z`;
      return el("path", Object.assign({ d }, a), parent);
    }
    if (shape === "tri-left" || shape === "<") {
      const d = `M ${cx - r * 1.2} ${cy} L ${cx + r * 0.95} ${cy - r * 1.1} L ${cx + r * 0.95} ${cy + r * 1.1} Z`;
      return el("path", Object.assign({ d }, a), parent);
    }
    if (shape === "tri-right" || shape === ">") {
      const d = `M ${cx + r * 1.2} ${cy} L ${cx - r * 0.95} ${cy - r * 1.1} L ${cx - r * 0.95} ${cy + r * 1.1} Z`;
      return el("path", Object.assign({ d }, a), parent);
    }
    if (shape === "cross" || shape === "X") {
      const s = r * 0.9;
      const t = r * 0.36;
      const d = `M ${cx - s} ${cy - s + t} L ${cx - s + t} ${cy - s} L ${cx} ${cy - t} L ${cx + s - t} ${cy - s} L ${cx + s} ${cy - s + t} L ${cx + t} ${cy} L ${cx + s} ${cy + s - t} L ${cx + s - t} ${cy + s} L ${cx} ${cy + t} L ${cx - s + t} ${cy + s} L ${cx - s} ${cy + s - t} L ${cx - t} ${cy} Z`;
      return el("path", Object.assign({ d }, a), parent);
    }
    if (shape === "pentagon" || shape === "p") {
      const pts = [];
      for (let i = 0; i < 5; i++) {
        const ang = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
        pts.push(`${(cx + r * 1.15 * Math.cos(ang)).toFixed(2)},${(cy + r * 1.15 * Math.sin(ang)).toFixed(2)}`);
      }
      return el("polygon", Object.assign({ points: pts.join(" ") }, a), parent);
    }
    if (shape === "plus" || shape === "P") {
      const s = r * 1.05;
      const t = r * 0.36;
      const d = `M ${cx - t} ${cy - s} L ${cx + t} ${cy - s} L ${cx + t} ${cy - t} L ${cx + s} ${cy - t} L ${cx + s} ${cy + t} L ${cx + t} ${cy + t} L ${cx + t} ${cy + s} L ${cx - t} ${cy + s} L ${cx - t} ${cy + t} L ${cx - s} ${cy + t} L ${cx - s} ${cy - t} L ${cx - t} ${cy - t} Z`;
      return el("path", Object.assign({ d }, a), parent);
    }
    if (shape === "hex-v" || shape === "H") {
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const ang = -Math.PI / 2 + (i * Math.PI) / 3;
        pts.push(`${(cx + r * 1.15 * Math.cos(ang)).toFixed(2)},${(cy + r * 1.15 * Math.sin(ang)).toFixed(2)}`);
      }
      return el("polygon", Object.assign({ points: pts.join(" ") }, a), parent);
    }
    // hexagon ("h")
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const ang = (i * Math.PI) / 3;
      pts.push(`${(cx + r * 1.15 * Math.cos(ang)).toFixed(2)},${(cy + r * 1.15 * Math.sin(ang)).toFixed(2)}`);
    }
    return el("polygon", Object.assign({ points: pts.join(" ") }, a), parent);
  }

  // Exact marker maps matching gen_figs4567_largefont.py (HOLLOW_MARKERS for Fig 4, C.MARKERS for Fig 5)
  const FIG4_SHAPES = {
    MoST: "*",
    HLoc: "D",
    MixVPR: "d",
    MegaLoc: "X",
    OrienterNet: "s",
    OSMLoc: "o",
    F3Loc: "^",
    UnLoc: "v",
    "Semantic-MCL": "p",
    "TEASER++": "<",
    "X-View": ">",
    "MSG-Loc": "h",
  };

  const FIG5_SHAPES = {
    MoST: "*",
    HLoc: "D",
    MixVPR: "d",
    MegaLoc: "H",
    OrienterNet: "s",
    OSMLoc: "P",
    F3Loc: "^",
    UnLoc: "v",
    "Semantic-MCL": "o",
    "TEASER++": "X",
    "X-View": "h",
    "MSG-Loc": "p",
  };

  /* ==================== GLOBAL LIQUID GLASS TOOLTIP ==================== */
  class GlassTooltip {
    constructor() {
      this.node = document.createElement("div");
      this.node.className = "ic-tooltip";
      this.node.setAttribute("role", "status");
      this.node.setAttribute("aria-live", "polite");
      document.body.appendChild(this.node);
      this.visible = false;
    }

    show(clientX, clientY, html) {
      this.node.innerHTML = html;
      this.node.classList.add("is-visible");
      this.visible = true;
      this.move(clientX, clientY);
    }

    move(clientX, clientY) {
      if (!this.visible) return;
      const pad = 14;
      const offset = 16;
      const rect = this.node.getBoundingClientRect();
      let left = clientX + offset;
      let top = clientY - rect.height * 0.5;
      if (left + rect.width + pad > window.innerWidth) {
        left = clientX - rect.width - offset;
      }
      if (left < pad) left = pad;
      if (top < pad) top = pad;
      if (top + rect.height + pad > window.innerHeight) {
        top = window.innerHeight - rect.height - pad;
      }
      this.node.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`;
    }

    hide() {
      this.visible = false;
      this.node.classList.remove("is-visible");
    }
  }

  /* ==================== SHARED FOCUS / PIN CONTROLLER ==================== */
  class SeriesFocusController {
    constructor(svg) {
      this.svg = svg;
      this.hovered = null;
      this.pinned = new Set();
      this.externalFilterIds = null; // null = no external filter
    }

    setHover(id) {
      this.hovered = id;
      this.apply();
    }

    togglePin(id) {
      if (this.pinned.has(id)) {
        this.pinned.delete(id);
      } else {
        this.pinned.add(id);
      }
      this.apply();
    }

    clearPins() {
      if (this.pinned.size > 0) {
        this.pinned.clear();
        this.apply();
      }
    }

    setExternalFilter(idsOrNull) {
      this.externalFilterIds = idsOrNull;
      this.apply();
    }

    getActiveSet() {
      if (this.hovered) {
        const s = new Set(this.pinned);
        s.add(this.hovered);
        return s;
      }
      if (this.pinned.size > 0) {
        return new Set(this.pinned);
      }
      if (this.externalFilterIds && this.externalFilterIds.size > 0) {
        return new Set(this.externalFilterIds);
      }
      return null;
    }

    apply() {
      const active = this.getActiveSet();
      const hasFocus = Boolean(active && active.size > 0);
      this.svg.classList.toggle("ic-has-focus", hasFocus);

      this.svg.querySelectorAll(".ic-series").forEach((g) => {
        const id = g.dataset.series;
        const on = !hasFocus || active.has(id);
        g.classList.toggle("is-dimmed", !on);
        g.classList.toggle("is-focused", hasFocus && on);
        g.classList.toggle("is-hovered", this.hovered === id);
      });

      this.svg.querySelectorAll(".ic-legend-item").forEach((g) => {
        const id = g.dataset.series;
        const on = !hasFocus || active.has(id);
        g.classList.toggle("is-dimmed", !on);
        g.classList.toggle("is-pinned", this.pinned.has(id));
        g.classList.toggle("is-hovered", this.hovered === id);
      });

      // Dim passive annotations when a specific series is hovered or pinned
      const specificFocus = Boolean(this.hovered || this.pinned.size > 0);
      this.svg.querySelectorAll(".ic-ambient").forEach((n) => {
        n.classList.toggle("is-dimmed", specificFocus);
      });
    }
  }

  function interpCdf(pts, xVal) {
    if (!pts || !pts.length) return 0;
    if (xVal <= pts[0][0]) return pts[0][1];
    if (xVal >= pts[pts.length - 1][0]) return pts[pts.length - 1][1];
    let lo = 0;
    let hi = pts.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (pts[mid][0] <= xVal) lo = mid;
      else hi = mid;
    }
    const [x0, y0] = pts[lo];
    const [x1, y1] = pts[hi];
    const f = x1 > x0 ? (Math.log(xVal) - Math.log(x0)) / (Math.log(x1) - Math.log(x0)) : 0;
    return y0 + f * (y1 - y0);
  }

  /* ==================== FIGURE 4: CONVERGED-SET EMPIRICAL CDFs ==================== */
  function buildFig4(container, fig4Data, tooltip) {
    const W = 680;
    const H = 450;
    const svg = el("svg", {
      viewBox: `0 0 ${W} ${H}`,
      class: "ic-svg",
      role: "img",
      "aria-label": "Converged-set empirical CDFs of ATE and terminal heading error",
    });
    container.innerHTML = "";
    container.appendChild(svg);

    const ctrl = new SeriesFocusController(svg);
    const methods = fig4Data.methods;
    const byId = Object.fromEntries(methods.map((m) => [m.id, m]));

    // Click blank background to unpin
    svg.addEventListener("click", (e) => {
      if (!e.target.closest(".ic-series, .ic-legend-item")) {
        ctrl.clearPins();
        tooltip.hide();
      }
    });

    // Top 4x3 framed legend (paper-proportional scale)
    const legX = 10, legY = 6, legW = W - 20, legH = 96;
    el("rect", {
      x: legX, y: legY, width: legW, height: legH, rx: 11,
      fill: "rgba(255,255,255,0.95)", stroke: "#d4dce8", "stroke-width": 1,
    }, svg);

    const legendGrid = [
      ["MoST", "HLoc", "MixVPR", "MegaLoc"],
      ["OrienterNet", "OSMLoc", "F3Loc", "UnLoc"],
      ["Semantic-MCL", "TEASER++", "X-View", "MSG-Loc"],
    ];

    const colW = (legW - 16) / 4;
    const rowH = 29;
    legendGrid.forEach((row, ri) => {
      row.forEach((id, ci) => {
        const m = byId[id];
        if (!m) return;
        const x0 = legX + 10 + ci * colW;
        const y0 = legY + 21 + ri * rowH;
        const g = el("g", { class: "ic-legend-item", "data-series": id }, svg);
        el("rect", {
          x: x0 - 4, y: y0 - 13, width: colW - 6, height: 26, rx: 7,
          class: "ic-legend-bg",
        }, g);
        el("line", {
          x1: x0 + 2, y1: y0, x2: x0 + 28, y2: y0,
          stroke: m.color, "stroke-width": m.is_hero ? 3.1 : 2.3,
          "stroke-dasharray": m.dash || null,
        }, g);
        addMarker(g, FIG4_SHAPES[id] || "o", x0 + 15, y0, m.is_hero ? 5.8 : 4.7, {
          fill: "#ffffff", stroke: m.color, "stroke-width": 1.9,
        });
        txt(m.label, {
          x: x0 + 34, y: y0 + 5.2,
          class: m.is_hero ? "ic-legend-txt ic-legend-fig4 is-bold" : "ic-legend-txt ic-legend-fig4",
        }, g);

        g.addEventListener("mouseenter", (e) => {
          ctrl.setHover(id);
          tooltip.show(e.clientX, e.clientY, renderFig4MethodTip(m, null, null));
        });
        g.addEventListener("mousemove", (e) => tooltip.move(e.clientX, e.clientY));
        g.addEventListener("mouseleave", () => {
          ctrl.setHover(null);
          tooltip.hide();
        });
        g.addEventListener("click", (e) => {
          e.stopPropagation();
          ctrl.togglePin(id);
        });
      });
    });

    function renderFig4MethodTip(m, panelKind, xVal) {
      const zh = isZh();
      const extra =
        xVal !== null
          ? `<div class="ic-tip-row"><span>${
              panelKind === "ate"
                ? (zh ? `当前 ATE ≤ ${xVal.toFixed(1)} m` : `At ATE ≤ ${xVal.toFixed(1)} m`)
                : (zh ? `当前航向 ≤ ${xVal.toFixed(1)}°` : `At Yaw ≤ ${xVal.toFixed(1)}°`)
            }</span><strong>${interpCdf(panelKind === "ate" ? m.ate_pts : m.yaw_pts, xVal).toFixed(1)}%</strong></div>`
          : "";
      return `
        <div class="ic-tip-head">
          <span class="ic-tip-dot" style="background:${m.color}"></span>
          <strong>${m.label}</strong>
          <span class="ic-tip-badge">${paradigmLabel(m.cat)}</span>
        </div>
        ${extra}
        <div class="ic-tip-row"><span>${zh ? "ATE ≤ 5 m 收敛率" : "Converged ≤ 5 m"}</span><strong>${m.ate_at_5m.toFixed(1)}%</strong></div>
        <div class="ic-tip-row"><span>${zh ? "航向 ≤ 15° 收敛率" : "Converged ≤ 15°"}</span><strong>${m.yaw_at_15deg.toFixed(1)}%</strong></div>
      `;
    }

    const panels = [
      {
        kind: "ate",
        titleEn: "(a) Trajectory Error",
        titleZh: "(a) 轨迹误差 (ATE)",
        xLabelEn: "ATE (m)",
        xLabelZh: "轨迹绝对误差 ATE (m)",
        xMin: 0.4, xMax: 500.0,
        ticks: [0.5, 5, 50, 500],
        tickLabels: ["0.5", "5", "50", "500"],
        tol: 5.0, tolLabel: "5 m",
        px: 64, py: 134, pw: 280, ph: 260,
        showYLabels: true,
      },
      {
        kind: "yaw",
        titleEn: "(b) Heading Error",
        titleZh: "(b) 航向误差",
        xLabelEn: "Heading Error (°)",
        xLabelZh: "末端航向误差 (°)",
        xMin: 0.28, xMax: 360.0,
        ticks: [0.5, 3, 15, 90, 360],
        tickLabels: ["0.5", "3", "15", "90", "360"],
        tol: 15.0, tolLabel: "15°",
        px: 382, py: 134, pw: 280, ph: 260,
        showYLabels: false,
      },
    ];

    const yTicks = [0, 25, 50, 75, 100];
    const titleNodes = [];
    const xLabelNodes = [];
    let yLabelNode = null;

    panels.forEach((p) => {
      const logMin = Math.log10(p.xMin);
      const logMax = Math.log10(p.xMax);
      const xMap = (v) => p.px + ((Math.log10(v) - logMin) / (logMax - logMin)) * p.pw;
      const yMap = (v) => p.py + p.ph - (v / 104.0) * p.ph;
      const xInv = (px) => Math.pow(10, logMin + ((px - p.px) / p.pw) * (logMax - logMin));

      // Grid lines
      const gridG = el("g", { class: "ic-grid" }, svg);
      yTicks.forEach((yv) => {
        const yy = yMap(yv);
        el("line", { x1: p.px, y1: yy, x2: p.px + p.pw, y2: yy }, gridG);
        if (p.showYLabels) {
          txt(`${yv}`, { x: p.px - 9, y: yy + 4, "text-anchor": "end", class: "ic-tick" }, svg);
        }
      });
      p.ticks.forEach((tv, ti) => {
        const xx = xMap(tv);
        el("line", { x1: xx, y1: p.py, x2: xx, y2: p.py + p.ph }, gridG);
        el("line", { x1: xx, y1: p.py + p.ph, x2: xx, y2: p.py + p.ph + 4.5, stroke: "#64748b", "stroke-width": 1.1 }, svg);
        txt(p.tickLabels[ti], { x: xx, y: p.py + p.ph + 18, "text-anchor": "middle", class: "ic-tick" }, svg);
      });

      // Axes spines
      el("line", { x1: p.px, y1: p.py, x2: p.px, y2: p.py + p.ph, stroke: "#64748b", "stroke-width": 1.2 }, svg);
      el("line", { x1: p.px, y1: p.py + p.ph, x2: p.px + p.pw, y2: p.py + p.ph, stroke: "#64748b", "stroke-width": 1.2 }, svg);

      // Tolerance vertical dashed line
      const tx = xMap(p.tol);
      const tolG = el("g", { class: "ic-ambient" }, svg);
      el("line", {
        x1: tx, y1: p.py, x2: tx, y2: p.py + p.ph,
        stroke: "#C82829", "stroke-width": 1.6, "stroke-dasharray": "5,3.5",
      }, tolG);
      txt(p.tolLabel, {
        x: tx + 6, y: p.py + p.ph - 10,
        fill: "#C82829", class: "ic-annot-bold",
      }, tolG);

      // Interactive crosshair (hidden until mousemove over plot)
      const crossLine = el("line", {
        x1: p.px, y1: p.py, x2: p.px, y2: p.py + p.ph,
        class: "ic-crosshair", opacity: 0,
      }, svg);

      // Plot panel hover surface for crosshair scrub when not directly on a curve
      const panelHit = el("rect", {
        x: p.px, y: p.py, width: p.pw, height: p.ph,
        fill: "transparent", style: "cursor: crosshair;",
      }, svg);
      panelHit.addEventListener("mousemove", (e) => {
        const pt = svg.createSVGPoint();
        pt.x = e.clientX;
        pt.y = e.clientY;
        const local = pt.matrixTransform(svg.getScreenCTM().inverse());
        const cx = Math.max(p.px, Math.min(p.px + p.pw, local.x));
        const xv = xInv(cx);
        crossLine.setAttribute("x1", cx);
        crossLine.setAttribute("x2", cx);
        crossLine.setAttribute("opacity", "1");

        const focusIds = ctrl.pinned.size > 0
          ? Array.from(ctrl.pinned)
          : (ctrl.externalFilterIds ? Array.from(ctrl.externalFilterIds) : ["MoST", "MegaLoc", "OrienterNet", "Semantic-MCL"]);
        const rowsHtml = focusIds.slice(0, 6).map((fid) => {
          const mm = byId[fid];
          if (!mm) return "";
          const yv = interpCdf(p.kind === "ate" ? mm.ate_pts : mm.yaw_pts, xv);
          return `<div class="ic-tip-row"><span><i class="ic-tip-dot-sm" style="background:${mm.color}"></i>${mm.label}</span><strong>${yv.toFixed(1)}%</strong></div>`;
        }).join("");
        const hdr = p.kind === "ate"
          ? (isZh() ? `轨迹误差 ATE ≤ ${xv.toFixed(xv < 10 ? 2 : 1)} m` : `ATE ≤ ${xv.toFixed(xv < 10 ? 2 : 1)} m`)
          : (isZh() ? `航向误差 ≤ ${xv.toFixed(xv < 10 ? 2 : 1)}°` : `Heading ≤ ${xv.toFixed(xv < 10 ? 2 : 1)}°`);
        tooltip.show(e.clientX, e.clientY, `<div class="ic-tip-head"><strong>${hdr}</strong></div>${rowsHtml}`);
      });
      panelHit.addEventListener("mouseleave", () => {
        crossLine.setAttribute("opacity", "0");
        tooltip.hide();
      });
      panelHit.addEventListener("click", () => {
        ctrl.clearPins();
        tooltip.hide();
      });

      // Draw 12 curves (hero MoST last so it sits on top)
      const ordered = methods.slice().sort((a, b) => (a.is_hero ? 1 : b.is_hero ? -1 : 0));
      ordered.forEach((m, idx) => {
        const pts = p.kind === "ate" ? m.ate_pts : m.yaw_pts;
        const dPath = pts
          .map(([xv, yv], i) => `${i === 0 ? "M" : "L"}${xMap(xv).toFixed(1)},${yMap(yv).toFixed(1)}`)
          .join(" ");

        const g = el("g", { class: "ic-series", "data-series": m.id }, svg);
        el("path", {
          d: dPath, fill: "none", stroke: m.color,
          "stroke-width": m.is_hero ? 2.8 : 1.7,
          "stroke-dasharray": m.dash || null,
          "stroke-linejoin": "round", "stroke-linecap": "round",
          class: "ic-curve-stroke",
        }, g);

        // Place 4 evenly spaced hollow markers in log-X space
        const markerFracs = [0.16 + ((idx * 0.047) % 0.14), 0.42 + ((idx * 0.039) % 0.12), 0.68 + ((idx * 0.031) % 0.10), 0.88];
        markerFracs.forEach((mf) => {
          const mxVal = Math.pow(10, logMin + mf * (logMax - logMin));
          const myVal = interpCdf(pts, mxVal);
          addMarker(g, FIG4_SHAPES[m.id] || "o", xMap(mxVal), yMap(myVal), m.is_hero ? 4.8 : 3.5, {
            fill: "#ffffff", stroke: m.color, "stroke-width": m.is_hero ? 1.8 : 1.4,
          });
        });

        // Wide invisible hit-target stroke so hovering any curve is effortless
        const hit = el("path", {
          d: dPath, fill: "none", stroke: "transparent", "stroke-width": 12,
          style: "cursor: pointer; pointer-events: stroke;",
        }, g);

        const onCurveMove = (e) => {
          const pt = svg.createSVGPoint();
          pt.x = e.clientX;
          pt.y = e.clientY;
          const local = pt.matrixTransform(svg.getScreenCTM().inverse());
          const cx = Math.max(p.px, Math.min(p.px + p.pw, local.x));
          const xv = xInv(cx);
          crossLine.setAttribute("x1", cx);
          crossLine.setAttribute("x2", cx);
          crossLine.setAttribute("opacity", "1");
          ctrl.setHover(m.id);
          tooltip.show(e.clientX, e.clientY, renderFig4MethodTip(m, p.kind, xv));
        };
        hit.addEventListener("mouseenter", onCurveMove);
        hit.addEventListener("mousemove", onCurveMove);
        hit.addEventListener("mouseleave", () => {
          crossLine.setAttribute("opacity", "0");
          ctrl.setHover(null);
          tooltip.hide();
        });
        hit.addEventListener("click", (e) => {
          e.stopPropagation();
          ctrl.togglePin(m.id);
        });
      });

      // Titles & axis labels
      const tn = txt(isZh() ? p.titleZh : p.titleEn, {
        x: p.px + p.pw / 2, y: p.py - 12, "text-anchor": "middle", class: "ic-panel-title",
      }, svg);
      titleNodes.push({ node: tn, en: p.titleEn, zh: p.titleZh });

      const xn = txt(isZh() ? p.xLabelZh : p.xLabelEn, {
        x: p.px + p.pw / 2, y: p.py + p.ph + 39, "text-anchor": "middle", class: "ic-axis-label",
      }, svg);
      xLabelNodes.push({ node: xn, en: p.xLabelEn, zh: p.xLabelZh });

      if (p.showYLabels) {
        yLabelNode = txt(isZh() ? "收敛比例 (%)" : "Converged (%)", {
          x: 20, y: p.py + p.ph / 2,
          "text-anchor": "middle",
          transform: `rotate(-90 20 ${p.py + p.ph / 2})`,
          class: "ic-axis-label",
        }, svg);
      }
    });

    return {
      onLangChange() {
        const zh = isZh();
        titleNodes.forEach((t) => { t.node.textContent = zh ? t.zh : t.en; });
        xLabelNodes.forEach((t) => { t.node.textContent = zh ? t.zh : t.en; });
        if (yLabelNode) yLabelNode.textContent = zh ? "收敛比例 (%)" : "Converged (%)";
      },
      onParadigmFilter(cat) {
        if (!cat || cat === "all") {
          ctrl.setExternalFilter(null);
        } else {
          const ids = new Set(methods.filter((m) => m.cat === cat || m.cat === "ours").map((m) => m.id));
          ctrl.setExternalFilter(ids);
        }
      },
    };
  }

  /* ==================== FIGURE 5: EDGE F1-GPU & PER-FRAME LATENCY ==================== */
  function buildFig5(container, fig5Data, tooltip) {
    const W = 460;
    const H = 450;
    const svg = el("svg", {
      viewBox: `0 0 ${W} ${H}`,
      class: "ic-svg",
      role: "img",
      "aria-label": "Edge accuracy vs GPU utilization and MoST per-frame latency breakdown",
    });
    container.innerHTML = "";
    container.appendChild(svg);

    const scatterCtrl = new SeriesFocusController(svg);
    const methods = fig5Data.methods;
    const latency = fig5Data.latency;

    svg.addEventListener("click", (e) => {
      if (!e.target.closest(".ic-series, .ic-legend-item")) {
        scatterCtrl.clearPins();
        tooltip.hide();
      }
    });

    // --- TOP PANEL (a): Scatter F1 vs GPU% ---
    const px = 58, py = 30, pw = 384, ph = 200;
    const xMap = (v) => px + ((v - -6) / (105 - -6)) * pw;
    const yMap = (v) => py + ph - (v / 99) * ph;

    // Edge Budget band (<22% GPU)
    const edgeX0 = xMap(-6), edgeX1 = xMap(22);
    const ambientBand = el("g", { class: "ic-ambient" }, svg);
    el("rect", {
      x: edgeX0, y: py, width: edgeX1 - edgeX0, height: ph,
      fill: "#ECFDF5", "fill-opacity": 0.88,
    }, ambientBand);
    el("line", {
      x1: edgeX1, y1: py, x2: edgeX1, y2: py + ph,
      stroke: "#10B981", "stroke-width": 1.4, "stroke-dasharray": "2.5,3",
    }, ambientBand);
    const edgeLbl1 = txt("Edge Budget", { x: (edgeX0 + edgeX1) / 2, y: py + ph - 20, "text-anchor": "middle", fill: "#047857", class: "ic-edge-lbl" }, ambientBand);
    const edgeLbl2 = txt("(<22% GPU)", { x: (edgeX0 + edgeX1) / 2, y: py + ph - 7, "text-anchor": "middle", fill: "#047857", class: "ic-edge-lbl" }, ambientBand);

    // Grid
    const gridG = el("g", { class: "ic-grid" }, svg);
    [0, 20, 40, 60, 80].forEach((yv) => {
      const yy = yMap(yv);
      el("line", { x1: px, y1: yy, x2: px + pw, y2: yy }, gridG);
      txt(`${yv}`, { x: px - 8, y: yy + 4, "text-anchor": "end", class: "ic-tick" }, svg);
    });
    [0, 20, 40, 60, 80, 100].forEach((xv) => {
      const xx = xMap(xv);
      el("line", { x1: xx, y1: py, x2: xx, y2: py + ph }, gridG);
      el("line", { x1: xx, y1: py + ph, x2: xx, y2: py + ph + 4, stroke: "#64748b", "stroke-width": 1.1 }, svg);
      txt(`${xv}`, { x: xx, y: py + ph + 16, "text-anchor": "middle", class: "ic-tick" }, svg);
    });

    el("line", { x1: px, y1: py, x2: px, y2: py + ph, stroke: "#64748b", "stroke-width": 1.2 }, svg);
    el("line", { x1: px, y1: py + ph, x2: px + pw, y2: py + ph, stroke: "#64748b", "stroke-width": 1.2 }, svg);

    const titleA = txt(isZh() ? "(a) 定位精度 (F1) vs. 端侧 GPU 占用" : "(a) Accuracy vs. Edge GPU Utilization", {
      x: px + pw / 2, y: 18, "text-anchor": "middle", class: "ic-panel-title",
    }, svg);
    const xLblA = txt(isZh() ? "端侧 GPU 占用率 (%) ↓" : "Edge GPU Utilization (%) ↓", {
      x: px + pw / 2, y: py + ph + 34, "text-anchor": "middle", class: "ic-axis-label",
    }, svg);
    const yLblA = txt(isZh() ? "F1 分数 (%) ↑" : "F1 Score (%) ↑", {
      x: 18, y: py + ph / 2, "text-anchor": "middle", transform: `rotate(-90 18 ${py + ph / 2})`, class: "ic-axis-label",
    }, svg);

    // Carefully tuned non-overlapping label offsets in SVG pixel space
    const labelOffsets = {
      MoST: [14, 4, "start"],
      HLoc: [0, 19, "middle"],
      MixVPR: [-11, 4, "end"],
      MegaLoc: [11, 3, "start"],
      OrienterNet: [-8, -12, "middle"],
      OSMLoc: [-11, 4, "end"],
      F3Loc: [11, 4, "start"],
      UnLoc: [0, -13, "middle"],
      "Semantic-MCL": [-26, -18, "start"],
      "TEASER++": [15, -6, "start"],
      "X-View": [-4, 20, "middle"],
      "MSG-Loc": [14, 11, "start"],
    };

    const orderedMethods = methods.slice().sort((a, b) => (a.is_hero ? 1 : b.is_hero ? -1 : 0));
    orderedMethods.forEach((m) => {
      const cx = xMap(m.gpu_pct);
      const cy = yMap(m.f1_pct);
      const r = m.is_hero ? 9.5 : 4.2 + Math.sqrt(m.fps) * 0.9;
      const g = el("g", { class: "ic-series ic-scatter-node", "data-series": `m:${m.id}`, style: "cursor:pointer;" }, svg);

      // Soft focus halo
      el("circle", { cx, cy, r: r + 5.5, fill: m.color, "fill-opacity": 0.14, class: "ic-halo" }, g);
      addMarker(g, FIG5_SHAPES[m.id] || "o", cx, cy, r, {
        fill: m.color,
        stroke: m.is_hero ? "#111827" : "#ffffff",
        "stroke-width": m.is_hero ? 1.5 : 1.1,
      });

      const [dx, dy, anchor] = labelOffsets[m.id] || [10, 4, "start"];
      txt(m.label, {
        x: cx + dx, y: cy + dy, "text-anchor": anchor,
        fill: m.is_hero ? m.color : "#1e293b",
        class: m.is_hero ? "ic-scatter-lbl is-hero" : "ic-scatter-lbl",
      }, g);

      // Invisible generous hit circle
      el("circle", { cx, cy, r: Math.max(13, r + 5), fill: "transparent" }, g);

      const showTip = (e) => {
        const zh = isZh();
        tooltip.show(e.clientX, e.clientY, `
          <div class="ic-tip-head">
            <span class="ic-tip-dot" style="background:${m.color}"></span>
            <strong>${m.label}</strong>
            <span class="ic-tip-badge">${paradigmLabel(m.cat)}</span>
          </div>
          <div class="ic-tip-row"><span>${zh ? "F1 / 门控召回" : "F1 / Gated Recall"}</span><strong>${m.f1_pct.toFixed(1)}% / ${m.gated_pct.toFixed(1)}%</strong></div>
          <div class="ic-tip-row"><span>${zh ? "精确率 / 误锁率" : "Precision / FL"}</span><strong>${m.prec_pct.toFixed(1)}% / ${m.fl_pct.toFixed(1)}%</strong></div>
          <div class="ic-tip-row"><span>${zh ? "GPU / CPU 占用" : "GPU / CPU Load"}</span><strong>${m.gpu_pct.toFixed(1)}% / ${m.cpu_pct.toFixed(1)}%</strong></div>
          <div class="ic-tip-row"><span>${zh ? "实时帧率" : "Throughput"}</span><strong>${m.fps.toFixed(2)} FPS</strong></div>
        `);
      };
      g.addEventListener("mouseenter", (e) => {
        scatterCtrl.setHover(`m:${m.id}`);
        showTip(e);
      });
      g.addEventListener("mousemove", (e) => tooltip.move(e.clientX, e.clientY));
      g.addEventListener("mouseleave", () => {
        scatterCtrl.setHover(null);
        tooltip.hide();
      });
      g.addEventListener("click", (e) => {
        e.stopPropagation();
        scatterCtrl.togglePin(`m:${m.id}`);
      });
    });

    // --- BOTTOM PANEL (b): Per-Frame Latency Breakdown ---
    const bpx = 58, bpy = 302, bpw = 384, bph = 54;
    const bxMap = (ms) => bpx + (ms / 74.5) * bpw;

    const titleB = txt(isZh() ? "(b) 单帧运行耗时拆解" : "(b) Per-Frame Latency Breakdown", {
      x: bpx + bpw / 2, y: 291, "text-anchor": "middle", class: "ic-panel-title",
    }, svg);

    // X grid
    const bGrid = el("g", { class: "ic-grid" }, svg);
    [0, 10, 20, 30, 40, 50, 60, 70].forEach((ms) => {
      const xx = bxMap(ms);
      el("line", { x1: xx, y1: bpy, x2: xx, y2: bpy + bph }, bGrid);
      el("line", { x1: xx, y1: bpy + bph, x2: xx, y2: bpy + bph + 4, stroke: "#64748b", "stroke-width": 1.1 }, svg);
      txt(`${ms}`, { x: xx, y: bpy + bph + 16, "text-anchor": "middle", class: "ic-tick" }, svg);
    });
    el("line", { x1: bpx, y1: bpy, x2: bpx, y2: bpy + bph, stroke: "#64748b", "stroke-width": 1.2 }, svg);
    el("line", { x1: bpx, y1: bpy + bph, x2: bpx + bpw, y2: bpy + bph, stroke: "#64748b", "stroke-width": 1.2 }, svg);

    const xLblB = txt(isZh() ? "平均单帧耗时 (ms, 13.95 FPS)" : "Mean Latency per Frame (ms, 13.95 FPS)", {
      x: bpx + bpw / 2, y: bpy + bph + 33, "text-anchor": "middle", class: "ic-axis-label",
    }, svg);

    // Front-end / Back-end span brackets
    const feEnd = bxMap(latency.frontend_ms);
    const beEnd = bxMap(latency.total_ms);
    const brY = bpy + 16;
    const brG = el("g", { class: "ic-ambient" }, svg);
    el("line", { x1: bpx + 2, y1: brY, x2: feEnd - 2, y2: brY, stroke: "#334155", "stroke-width": 1.3 }, brG);
    el("path", { d: `M ${bpx + 7} ${brY - 3} L ${bpx + 2} ${brY} L ${bpx + 7} ${brY + 3}`, fill: "none", stroke: "#334155", "stroke-width": 1.3 }, brG);
    el("path", { d: `M ${feEnd - 7} ${brY - 3} L ${feEnd - 2} ${brY} L ${feEnd - 7} ${brY + 3}`, fill: "none", stroke: "#334155", "stroke-width": 1.3 }, brG);
    const feLbl = txt(isZh() ? `前端: ${latency.frontend_ms.toFixed(1)} ms` : `Front-end: ${latency.frontend_ms.toFixed(1)} ms`, {
      x: (bpx + feEnd) / 2, y: brY - 5, "text-anchor": "middle", fill: "#334155", class: "ic-annot-bold",
    }, brG);

    el("line", { x1: feEnd + 2, y1: brY, x2: beEnd - 2, y2: brY, stroke: "#5B21B6", "stroke-width": 1.3 }, brG);
    el("path", { d: `M ${feEnd + 7} ${brY - 3} L ${feEnd + 2} ${brY} L ${feEnd + 7} ${brY + 3}`, fill: "none", stroke: "#5B21B6", "stroke-width": 1.3 }, brG);
    el("path", { d: `M ${beEnd - 7} ${brY - 3} L ${beEnd - 2} ${brY} L ${beEnd - 7} ${brY + 3}`, fill: "none", stroke: "#5B21B6", "stroke-width": 1.3 }, brG);
    const beLbl = txt(isZh() ? `后端: ${latency.backend_ms.toFixed(1)} ms` : `Back-end: ${latency.backend_ms.toFixed(1)} ms`, {
      x: (feEnd + beEnd) / 2, y: brY - 5, "text-anchor": "middle", fill: "#5B21B6", class: "ic-annot-bold",
    }, brG);

    // Stacked bars
    let accMs = 0;
    const barY = bpy + 24;
    const barH = 26;
    const stageLegNodes = [];
    latency.stages.forEach((st) => {
      const x0 = bxMap(accMs);
      const x1 = bxMap(accMs + st.ms);
      const sid = `s:${st.id}`;
      const g = el("g", { class: "ic-series ic-bar-seg", "data-series": sid, style: "cursor:pointer;" }, svg);
      el("rect", {
        x: x0, y: barY, width: Math.max(1, x1 - x0), height: barH, rx: 2,
        fill: st.color, stroke: "#ffffff", "stroke-width": 1.2,
      }, g);
      const darkBg = ["seg", "arr_topo", "gpmpp_obrc"].includes(st.id);
      txt(st.ms.toFixed(1), {
        x: (x0 + x1) / 2, y: barY + 17, "text-anchor": "middle",
        fill: darkBg ? "#ffffff" : "#12131a", class: "ic-bar-val",
      }, g);

      const showStageTip = (e) => {
        const zh = isZh();
        const share = ((st.ms / latency.total_ms) * 100).toFixed(1);
        const grp = st.group === "frontend" ? (zh ? "前端感知与拓扑" : "Front-end") : (zh ? "后端概率配准与锁定" : "Back-end");
        tooltip.show(e.clientX, e.clientY, `
          <div class="ic-tip-head">
            <span class="ic-tip-dot" style="background:${st.color}"></span>
            <strong>${zh ? st.zh : st.en}</strong>
            <span class="ic-tip-badge">${grp}</span>
          </div>
          <div class="ic-tip-row"><span>${zh ? "平均单帧耗时" : "Mean Latency"}</span><strong>${st.ms.toFixed(2)} ms</strong></div>
          <div class="ic-tip-row"><span>${zh ? "占总耗时比例" : "Share of 71.7 ms"}</span><strong>${share}%</strong></div>
        `);
      };
      g.addEventListener("mouseenter", (e) => {
        scatterCtrl.setHover(sid);
        showStageTip(e);
      });
      g.addEventListener("mousemove", (e) => tooltip.move(e.clientX, e.clientY));
      g.addEventListener("mouseleave", () => {
        scatterCtrl.setHover(null);
        tooltip.hide();
      });
      g.addEventListener("click", (e) => {
        e.stopPropagation();
        scatterCtrl.togglePin(sid);
      });

      accMs += st.ms;
    });

    // Bottom 2-row interactive legend for latency stages (paper-proportional scale)
    const legRows = [
      [
        { st: latency.stages[0], x: 26, w: 96 },
        { st: latency.stages[1], x: 168, w: 96 },
        { st: latency.stages[2], x: 300, w: 146 },
      ],
      [
        { st: latency.stages[3], x: 16, w: 266 },
        { st: latency.stages[4], x: 290, w: 160 },
      ],
    ];
    legRows.forEach((row, ri) => {
      const ly = 411 + ri * 24;
      row.forEach(({ st, x, w }) => {
        const sid = `s:${st.id}`;
        const g = el("g", { class: "ic-legend-item", "data-series": sid }, svg);
        el("rect", { x: x - 4, y: ly - 11, width: w, height: 22, rx: 6, class: "ic-legend-bg" }, g);
        el("rect", { x, y: ly - 6, width: 15, height: 11, rx: 2.2, fill: st.color }, g);
        const tn = txt(isZh() ? st.zh : st.en, { x: x + 20, y: ly + 4.5, class: "ic-legend-txt ic-legend-fig5" }, g);
        stageLegNodes.push({ node: tn, en: st.en, zh: st.zh });

        g.addEventListener("mouseenter", (e) => {
          scatterCtrl.setHover(sid);
          const zh = isZh();
          const share = ((st.ms / latency.total_ms) * 100).toFixed(1);
          tooltip.show(e.clientX, e.clientY, `
            <div class="ic-tip-head"><span class="ic-tip-dot" style="background:${st.color}"></span><strong>${zh ? st.zh : st.en}</strong></div>
            <div class="ic-tip-row"><span>${zh ? "单帧耗时" : "Latency"}</span><strong>${st.ms.toFixed(2)} ms (${share}%)</strong></div>
          `);
        });
        g.addEventListener("mousemove", (e) => tooltip.move(e.clientX, e.clientY));
        g.addEventListener("mouseleave", () => {
          scatterCtrl.setHover(null);
          tooltip.hide();
        });
        g.addEventListener("click", (e) => {
          e.stopPropagation();
          scatterCtrl.togglePin(sid);
        });
      });
    });

    return {
      onLangChange() {
        const zh = isZh();
        titleA.textContent = zh ? "(a) 定位精度 (F1) vs. 端侧 GPU 占用" : "(a) Accuracy vs. Edge GPU Utilization";
        xLblA.textContent = zh ? "端侧 GPU 占用率 (%) ↓" : "Edge GPU Utilization (%) ↓";
        yLblA.textContent = zh ? "F1 分数 (%) ↑" : "F1 Score (%) ↑";
        edgeLbl1.textContent = zh ? "低算力区" : "Edge Budget";
        edgeLbl2.textContent = "(<22% GPU)";
        titleB.textContent = zh ? "(b) 单帧运行耗时拆解" : "(b) Per-Frame Latency Breakdown";
        xLblB.textContent = zh ? "平均单帧耗时 (ms, 13.95 FPS)" : "Mean Latency per Frame (ms, 13.95 FPS)";
        feLbl.textContent = zh ? `前端: ${latency.frontend_ms.toFixed(1)} ms` : `Front-end: ${latency.frontend_ms.toFixed(1)} ms`;
        beLbl.textContent = zh ? `后端: ${latency.backend_ms.toFixed(1)} ms` : `Back-end: ${latency.backend_ms.toFixed(1)} ms`;
        stageLegNodes.forEach((s) => { s.node.textContent = zh ? s.zh : s.en; });
      },
      onParadigmFilter(cat) {
        if (!cat || cat === "all") {
          scatterCtrl.setExternalFilter(null);
        } else {
          const ids = new Set(methods.filter((m) => m.cat === cat || m.cat === "ours").map((m) => `m:${m.id}`));
          // Keep latency bar stages visible while filtering scatter methods
          latency.stages.forEach((st) => ids.add(`s:${st.id}`));
          scatterCtrl.setExternalFilter(ids);
        }
      },
    };
  }

  /* ==================== FIGURE 6: MERGED OBRC BROKEN-Y ==================== */
  function buildFig6(container, fig6Data, tooltip) {
    const W = 572;
    const H = 450;
    const svg = el("svg", {
      viewBox: `0 0 ${W} ${H}`,
      class: "ic-svg",
      role: "img",
      "aria-label": "Five-tier OBRC recall gain over static 2-threshold baseline and natural vs. 50-permutation FL envelopes",
    });
    container.innerHTML = "";
    container.appendChild(svg);

    const ctrl = new SeriesFocusController(svg);
    const tiers = fig6Data.tiers;

    const F6 = {
      primary: "#6B62C9",
      primaryDark: "#4E46A6",
      mid: "#8B83D4",
      lav: "#DFDDF4",
      teal: "#0F766E",
      safe: "#166F52",
      risk: "#C93B3B",
      sec: "#525B6B",
      neut: "#94A3B8",
      muted: "#4B5563",
      spine: "#64748B",
    };

    svg.addEventListener("click", (e) => {
      if (!e.target.closest(".ic-series, .ic-legend-item")) {
        ctrl.clearPins();
        tooltip.hide();
      }
    });

    // Plot coordinates (Top Band: Gated Recall, Bottom Band: Empirical FL)
    const px = 66, pw = 486;
    const topY = 92, topH = 148;
    const botY = 258, botH = 134;

    const xMap = (a) => px + ((a - 2.0) / (28.8 - 2.0)) * pw;
    const yTop = (v) => topY + topH - ((v - 42.5) / (92.5 - 42.5)) * topH;
    const yBot = (v) => botY + botH - (v / 28.0) * botH;

    // Top 3x2 Interactive Legend Box (paper-proportional scale)
    const legX = 8, legY = 6, legW = W - 16, legH = 72;
    el("rect", {
      x: legX, y: legY, width: legW, height: legH, rx: 11,
      fill: "rgba(255,255,255,0.95)", stroke: "#d4dce8", "stroke-width": 1,
    }, svg);

    const seriesMeta = {
      obrc: {
        en: "OBRC (η=0.20, natural)",
        zh: "OBRC 在线对偶更新 (η=0.20)",
        color: F6.primary,
        tipEn: () => `Online Bayes-Risk Control lifts recall by +10.0 to +19.0 pp over static 2-thr while keeping empirical FL ≤ α across all 5 tiers (80.0% recall & 9.7% FL at α=20%).`,
        tipZh: () => `OBRC 在线对偶更新相比静态双阈提升 +10.0 至 +19.0 pp 召回率，同时五档实测误锁率全部严格低于目标风险界（α=20% 时召回 80.0%、误锁 9.7%）。`,
      },
      static_alpha: {
        en: "Static 2-Thr (τfin=α)",
        zh: "静态双阈 (τfin=α)",
        color: F6.sec,
        tipEn: () => `Static dual-threshold baseline with fallback threshold τ_fin = α (no online dual update): reaches 55.0%–66.7% recall across α = 5%–25%.`,
        tipZh: () => `关闭在线对偶更新、直接取保底阈值 τ_fin = α 的静态双阈基线：五档召回率为 55.0%–66.7%。`,
      },
      static_eta0: {
        en: "Static 2-Thr (η=0, ⅔α)",
        zh: "静态双阈 (η=0, ⅔α)",
        color: F6.neut,
        tipEn: () => `Conservative static baseline using the same internal budget ⅔α with dual step η=0: stays overly conservative (52.3%–62.7% recall).`,
        tipZh: () => `保持相同内部预算 ⅔α 但关闭对偶更新（η=0）的保守静态双阈基线：召回率仅 52.3%–62.7%，明显低于 OBRC。`,
      },
      target_bound: {
        en: "Target bound FL = α",
        zh: "目标风险上界 FL = α",
        color: F6.risk,
        tipEn: () => `Theoretical target false-lock ceiling FL = α (5%, 10%, 15%, 20%, 25%). Both OBRC natural order (1.3%–12.3%) and 50-perm worst case (1.7%–14.3%) remain strictly below this line.`,
        tipZh: () => `预设五档目标误锁风险上界 FL = α（5%–25%）。OBRC 自然序列（1.3%–12.3%）与 50 次随机重排最差包络（1.7%–14.3%）全程安全位于该红线下方。`,
      },
      internal_budget: {
        en: "Internal budget ⅔α",
        zh: "内部保底预算 ⅔α",
        color: F6.teal,
        tipEn: () => `Conservative internal dual target (⅔α: 3.3% to 16.7%) that absorbs finite-sample estimation variance so empirical FL never breaches α.`,
        tipZh: () => `OBRC 内部采用的保守预算目标（⅔α，3.3%–16.7%），为有限样本方差预留安全裕度，确保实测 FL 始终满足 FL ≤ α。`,
      },
      perm_band: {
        en: "50-perm worst (band)",
        zh: "50 次随机排列最差包络",
        color: F6.mid,
        tipEn: () => `Order-invariance envelope over 50 random trajectory arrival permutations: worst-case FL stays within 1.7%, 3.3%, 8.7%, 11.3%, 14.3% (all ≤ α).`,
        tipZh: () => `对 300 条轨迹顺序进行 50 次随机排列的误锁率包络区间：最差上界依次为 1.7%、3.3%、8.7%、11.3%、14.3%，证明算法对到达顺序不敏感。`,
      },
    };

    function seriesTipHtml(sid) {
      const m = seriesMeta[sid];
      const zh = isZh();
      return `
        <div class="ic-tip-head">
          <span class="ic-tip-dot" style="background:${m.color}"></span>
          <strong>${zh ? m.zh : m.en}</strong>
        </div>
        <div class="ic-tip-desc">${zh ? m.tipZh() : m.tipEn()}</div>
      `;
    }

    const legSpec = [
      // Row 0
      { sid: "obrc", col: 0, row: 0, kind: "line-dot" },
      { sid: "static_alpha", col: 1, row: 0, kind: "sq" },
      { sid: "static_eta0", col: 2, row: 0, kind: "dia" },
      // Row 1
      { sid: "target_bound", col: 0, row: 1, kind: "dash-red" },
      { sid: "internal_budget", col: 1, row: 1, kind: "dashdot-teal" },
      { sid: "perm_band", col: 2, row: 1, kind: "dot-tri" },
    ];
    const colXs = [legX + 10, legX + 206, legX + 382];
    const colWs = [192, 172, 170];

    legSpec.forEach((item) => {
      const x0 = colXs[item.col];
      const y0 = legY + 23 + item.row * 29;
      const m = seriesMeta[item.sid];
      const g = el("g", { class: "ic-legend-item", "data-series": item.sid }, svg);
      el("rect", { x: x0 - 4, y: y0 - 13, width: colWs[item.col], height: 26, rx: 7, class: "ic-legend-bg" }, g);

      if (item.kind === "line-dot") {
        el("line", { x1: x0 + 1, y1: y0, x2: x0 + 25, y2: y0, stroke: F6.primary, "stroke-width": 2.8 }, g);
        el("circle", { cx: x0 + 13, cy: y0, r: 5.0, fill: F6.primary, stroke: "#fff", "stroke-width": 1.4 }, g);
      } else if (item.kind === "sq") {
        addMarker(g, "s", x0 + 12, y0, 4.8, { fill: F6.sec, stroke: "#fff", "stroke-width": 1.2 });
      } else if (item.kind === "dia") {
        addMarker(g, "D", x0 + 12, y0, 5.2, { fill: F6.neut, stroke: "#fff", "stroke-width": 1.2 });
      } else if (item.kind === "dash-red") {
        el("line", { x1: x0 + 1, y1: y0, x2: x0 + 25, y2: y0, stroke: F6.risk, "stroke-width": 2.6, "stroke-dasharray": "6,3.2" }, g);
      } else if (item.kind === "dashdot-teal") {
        el("line", { x1: x0 + 1, y1: y0, x2: x0 + 25, y2: y0, stroke: F6.teal, "stroke-width": 2.4, "stroke-dasharray": "7,2.8,2,2.8" }, g);
      } else if (item.kind === "dot-tri") {
        el("line", { x1: x0 + 1, y1: y0, x2: x0 + 25, y2: y0, stroke: F6.mid, "stroke-width": 2.2, "stroke-dasharray": "2.4,2.4" }, g);
        addMarker(g, "^", x0 + 13, y0, 4.8, { fill: F6.mid, stroke: "#fff", "stroke-width": 1.1 });
      }
      txt(m.en, { x: x0 + 29, y: y0 + 4.5, class: "ic-legend-txt ic-legend-fig6" }, g);

      g.addEventListener("mouseenter", (e) => {
        ctrl.setHover(item.sid);
        tooltip.show(e.clientX, e.clientY, seriesTipHtml(item.sid));
      });
      g.addEventListener("mousemove", (e) => tooltip.move(e.clientX, e.clientY));
      g.addEventListener("mouseleave", () => {
        ctrl.setHover(null);
        tooltip.hide();
      });
      g.addEventListener("click", (e) => {
        e.stopPropagation();
        ctrl.togglePin(item.sid);
      });
    });

    // Gridlines (Top & Bottom)
    const gridG = el("g", { class: "ic-grid" }, svg);
    [50, 65, 80].forEach((yv) => {
      const yy = yTop(yv);
      el("line", { x1: px, y1: yy, x2: px + pw, y2: yy }, gridG);
      txt(`${yv}`, { x: px - 9, y: yy + 4, "text-anchor": "end", class: "ic-tick" }, svg);
    });
    [0, 10, 20].forEach((yv) => {
      const yy = yBot(yv);
      el("line", { x1: px, y1: yy, x2: px + pw, y2: yy }, gridG);
      txt(`${yv}`, { x: px - 9, y: yy + 4, "text-anchor": "end", class: "ic-tick" }, svg);
    });
    tiers.forEach((t) => {
      const xx = xMap(t.alpha_pct);
      el("line", { x1: xx, y1: topY, x2: xx, y2: topY + topH }, gridG);
      el("line", { x1: xx, y1: botY, x2: xx, y2: botY + botH }, gridG);
      el("line", { x1: xx, y1: botY + botH, x2: xx, y2: botY + botH + 4.5, stroke: F6.spine, "stroke-width": 1.1 }, svg);
      txt(`${t.alpha_pct}%`, { x: xx, y: botY + botH + 18, "text-anchor": "middle", class: "ic-tick" }, svg);
    });

    // Hoverable column highlight bands for the 5 α tiers
    const colBandG = el("g", {}, svg);
    tiers.forEach((t) => {
      const cx = xMap(t.alpha_pct);
      const cw = 68;
      const band = el("rect", {
        x: cx - cw / 2, y: topY, width: cw, height: botY + botH - topY, rx: 8,
        fill: "#0066cc", "fill-opacity": 0, style: "cursor:pointer; transition: fill-opacity 160ms ease;",
      }, colBandG);
      band.addEventListener("mouseenter", (e) => {
        band.setAttribute("fill-opacity", "0.055");
        const zh = isZh();
        tooltip.show(e.clientX, e.clientY, `
          <div class="ic-tip-head">
            <span class="ic-tip-dot" style="background:${F6.primary}"></span>
            <strong>${zh ? `目标风险水平 α = ${t.alpha_pct}%` : `Target Risk Level α = ${t.alpha_pct}%`}</strong>
          </div>
          <div class="ic-tip-row"><span>${zh ? "OBRC 门控召回" : "OBRC Gated Recall"}</span><strong>${t.obrc_gated.toFixed(1)}% (+${t.gain_pp.toFixed(1)} pp)</strong></div>
          <div class="ic-tip-row"><span>${zh ? "静态双阈 (τ_fin=α / η=0)" : "Static 2-Thr (α / η=0)"}</span><strong>${t.static_alpha_gated.toFixed(1)}% / ${t.static_eta0_gated.toFixed(1)}%</strong></div>
          <div class="ic-tip-row"><span>${zh ? "实测自然误锁率 FL" : "Empirical Natural FL"}</span><strong>${t.fl_nat.toFixed(1)}% ≤ ${t.alpha_pct}%</strong></div>
          <div class="ic-tip-row"><span>${zh ? "50 次随机排列区间" : "50-Perm FL Range"}</span><strong>${t.fl_pmin.toFixed(1)}% – ${t.fl_pmax.toFixed(1)}%</strong></div>
        `);
      });
      band.addEventListener("mousemove", (e) => tooltip.move(e.clientX, e.clientY));
      band.addEventListener("mouseleave", () => {
        band.setAttribute("fill-opacity", "0");
        tooltip.hide();
      });
      band.addEventListener("click", () => {
        ctrl.clearPins();
        tooltip.hide();
      });
    });

    // Axes spines + broken-Y diagonal slashes
    el("line", { x1: px, y1: topY, x2: px, y2: topY + topH, stroke: F6.spine, "stroke-width": 1.3 }, svg);
    el("line", { x1: px, y1: botY, x2: px, y2: botY + botH, stroke: F6.spine, "stroke-width": 1.3 }, svg);
    el("line", { x1: px, y1: botY + botH, x2: px + pw, y2: botY + botH, stroke: F6.spine, "stroke-width": 1.3 }, svg);
    el("line", { x1: px - 7, y1: topY + topH + 5, x2: px + 7, y2: topY + topH - 5, stroke: F6.spine, "stroke-width": 1.5 }, svg);
    el("line", { x1: px - 7, y1: botY + 5, x2: px + 7, y2: botY - 5, stroke: F6.spine, "stroke-width": 1.5 }, svg);

    const yLblTop = txt(isZh() ? "门控召回 (%)" : "Gated (%)", {
      x: 20, y: topY + topH / 2, "text-anchor": "middle", transform: `rotate(-90 20 ${topY + topH / 2})`, class: "ic-axis-label",
    }, svg);
    const yLblBot = txt(isZh() ? "误锁率 FL (%)" : "FL (%)", {
      x: 20, y: botY + botH / 2, "text-anchor": "middle", transform: `rotate(-90 20 ${botY + botH / 2})`, class: "ic-axis-label",
    }, svg);
    const xLbl = txt(isZh() ? "目标风险水平 α" : "Target Risk Level α", {
      x: px + pw / 2, y: botY + botH + 38, "text-anchor": "middle", class: "ic-axis-label",
    }, svg);

    // Helper to bind hover/pin to any Fig 6 series group
    function bindFig6Series(g, sid) {
      g.style.cursor = "pointer";
      g.addEventListener("mouseenter", (e) => {
        ctrl.setHover(sid);
        tooltip.show(e.clientX, e.clientY, seriesTipHtml(sid));
      });
      g.addEventListener("mousemove", (e) => tooltip.move(e.clientX, e.clientY));
      g.addEventListener("mouseleave", () => {
        ctrl.setHover(null);
        tooltip.hide();
      });
      g.addEventListener("click", (e) => {
        e.stopPropagation();
        ctrl.togglePin(sid);
      });
    }

    // --- SERIES 1: Target bound FL = α (Red dashed diagonal) ---
    const gTarget = el("g", { class: "ic-series", "data-series": "target_bound" }, svg);
    const tX0 = xMap(2.2), tY0 = yBot(2.2), tX1 = xMap(28.0), tY1 = yBot(28.0);
    el("line", {
      x1: tX0, y1: tY0, x2: tX1, y2: tY1,
      stroke: F6.risk, "stroke-width": 2.4, "stroke-dasharray": "7,4",
      class: "ic-curve-stroke",
    }, gTarget);
    el("line", {
      x1: tX0, y1: tY0, x2: tX1, y2: tY1,
      stroke: "transparent", "stroke-width": 16, style: "pointer-events:stroke;",
    }, gTarget);
    bindFig6Series(gTarget, "target_bound");

    // --- SERIES 2: Internal budget 2/3·α (Teal dash-dot) ---
    const gBudget = el("g", { class: "ic-series", "data-series": "internal_budget" }, svg);
    const bX0 = xMap(2.2), bY0 = yBot(2.2 * 2 / 3), bX1 = xMap(28.4), bY1 = yBot(28.4 * 2 / 3);
    el("line", {
      x1: bX0, y1: bY0, x2: bX1, y2: bY1,
      stroke: F6.teal, "stroke-width": 2.1, "stroke-dasharray": "8,3,2,3",
      class: "ic-curve-stroke",
    }, gBudget);
    el("line", {
      x1: bX0, y1: bY0, x2: bX1, y2: bY1,
      stroke: "transparent", "stroke-width": 15, style: "pointer-events:stroke;",
    }, gBudget);
    bindFig6Series(gBudget, "internal_budget");

    // --- SERIES 3: 50-perm worst (band + dashed upper curve + triangles) ---
    const gPerm = el("g", { class: "ic-series", "data-series": "perm_band" }, svg);
    const upperPts = tiers.map((t) => `${xMap(t.alpha_pct).toFixed(1)},${yBot(t.fl_pmax).toFixed(1)}`);
    const lowerPts = tiers.slice().reverse().map((t) => `${xMap(t.alpha_pct).toFixed(1)},${yBot(t.fl_pmin).toFixed(1)}`);
    el("polygon", {
      points: upperPts.concat(lowerPts).join(" "),
      fill: F6.lav, "fill-opacity": 0.9,
    }, gPerm);
    const permD = tiers.map((t, i) => `${i === 0 ? "M" : "L"}${xMap(t.alpha_pct).toFixed(1)},${yBot(t.fl_pmax).toFixed(1)}`).join(" ");
    el("path", {
      d: permD, fill: "none", stroke: F6.mid, "stroke-width": 2.0, "stroke-dasharray": "3,3",
      class: "ic-curve-stroke",
    }, gPerm);
    el("path", {
      d: permD, fill: "none", stroke: "transparent", "stroke-width": 14, style: "pointer-events:stroke;",
    }, gPerm);
    tiers.forEach((t) => {
      const cx = xMap(t.alpha_pct), cy = yBot(t.fl_pmax);
      addMarker(gPerm, "^", cx, cy, 4.6, { fill: F6.mid, stroke: "#ffffff", "stroke-width": 1.0 });
      txt(`${t.fl_pmax.toFixed(1)}%`, {
        x: cx, y: cy - 9, "text-anchor": "middle", fill: F6.primaryDark, class: "ic-val-bold",
      }, gPerm);
    });
    bindFig6Series(gPerm, "perm_band");

    // --- SERIES 4: OBRC (η=0.20, natural) — Top recall dots + lift arrows + Bottom FL curve ---
    const gObrc = el("g", { class: "ic-series", "data-series": "obrc" }, svg);
    tiers.forEach((t) => {
      const cx = xMap(t.alpha_pct);
      const y0 = yTop(t.static_eta0_gated);
      const ya = yTop(t.static_alpha_gated);
      const yo = yTop(t.obrc_gated);
      // Soft lift pillar
      el("line", {
        x1: cx, y1: y0, x2: cx, y2: yo,
        stroke: F6.lav, "stroke-width": 8, "stroke-linecap": "round",
      }, gObrc);
      // Upward arrow shaft + head
      el("line", { x1: cx, y1: y0 - 4, x2: cx, y2: yo + 9, stroke: F6.primary, "stroke-width": 2.2 }, gObrc);
      el("polygon", {
        points: `${cx},${yo + 4} ${cx - 4.2},${yo + 11.5} ${cx + 4.2},${yo + 11.5}`,
        fill: F6.primary,
      }, gObrc);
      // Top OBRC recall circle + value
      el("circle", { cx, cy: yo, r: 5.8, fill: F6.primary, stroke: "#ffffff", "stroke-width": 1.5 }, gObrc);
      el("circle", { cx, cy: yo, r: 12, fill: "transparent" }, gObrc);
      txt(`${t.obrc_gated.toFixed(1)}%`, {
        x: cx, y: yo - 11, "text-anchor": "middle", fill: F6.primaryDark, class: "ic-val-bold",
      }, gObrc);
      const yMid = 0.5 * (ya + yo) + (t.alpha_pct === 5 ? -2 : 0);
      txt(`+${t.gain_pp.toFixed(1)}`, {
        x: cx + 10, y: yMid + 4, "text-anchor": "start", fill: F6.primaryDark, class: "ic-val-bold",
      }, gObrc);
    });
    // Bottom OBRC natural FL curve
    const natD = tiers.map((t, i) => `${i === 0 ? "M" : "L"}${xMap(t.alpha_pct).toFixed(1)},${yBot(t.fl_nat).toFixed(1)}`).join(" ");
    el("path", {
      d: natD, fill: "none", stroke: F6.primary, "stroke-width": 3.0,
      "stroke-linecap": "round", "stroke-linejoin": "round", class: "ic-curve-stroke",
    }, gObrc);
    el("path", {
      d: natD, fill: "none", stroke: "transparent", "stroke-width": 14, style: "pointer-events:stroke;",
    }, gObrc);
    tiers.forEach((t) => {
      const cx = xMap(t.alpha_pct), cy = yBot(t.fl_nat);
      el("circle", { cx, cy, r: 5.0, fill: F6.primary, stroke: "#ffffff", "stroke-width": 1.5 }, gObrc);
      el("circle", { cx, cy, r: 11, fill: "transparent" }, gObrc);
    });
    bindFig6Series(gObrc, "obrc");

    // --- SERIES 5: Static 2-Thr (τ_fin=α) squares ---
    const gStatA = el("g", { class: "ic-series", "data-series": "static_alpha" }, svg);
    tiers.forEach((t) => {
      const cx = xMap(t.alpha_pct), cy = yTop(t.static_alpha_gated);
      addMarker(gStatA, "s", cx, cy, 4.6, { fill: F6.sec, stroke: "#ffffff", "stroke-width": 1.2 });
      el("circle", { cx, cy, r: 10, fill: "transparent" }, gStatA);
    });
    bindFig6Series(gStatA, "static_alpha");

    // --- SERIES 6: Static 2-Thr (η=0, 2/3·α) diamonds + bottom recall labels ---
    const gStat0 = el("g", { class: "ic-series", "data-series": "static_eta0" }, svg);
    tiers.forEach((t) => {
      const cx = xMap(t.alpha_pct), cy = yTop(t.static_eta0_gated);
      addMarker(gStat0, "D", cx, cy, 5.0, { fill: F6.neut, stroke: "#ffffff", "stroke-width": 1.2 });
      el("circle", { cx, cy, r: 10, fill: "transparent" }, gStat0);
      txt(`${t.static_eta0_gated.toFixed(1)}%`, {
        x: cx, y: cy + 18, "text-anchor": "middle", fill: F6.muted, class: "ic-val-muted",
      }, gStat0);
    });
    bindFig6Series(gStat0, "static_eta0");

    // Safe region annotation
    const safeAnnot = txt("Empirical FL ≤ α", {
      x: xMap(21.4), y: botY + botH - 10, "text-anchor": "middle",
      fill: F6.safe, class: "ic-annot-bold ic-ambient",
    }, svg);

    return {
      onLangChange() {
        const zh = isZh();
        yLblTop.textContent = zh ? "门控召回 (%)" : "Gated (%)";
        yLblBot.textContent = zh ? "误锁率 FL (%)" : "FL (%)";
        xLbl.textContent = zh ? "目标风险水平 α" : "Target Risk Level α";
        safeAnnot.textContent = zh ? "实测 FL ≤ α（全部达标）" : "Empirical FL ≤ α";
      },
      onParadigmFilter() {},
    };
  }

  /* ==================== FIGURE 7: PURE SCALE-BIAS VS COUPLED STRESS ==================== */
  function buildFig7(container, fig7Data, tooltip) {
    const W = 568;
    const H = 450;
    const svg = el("svg", {
      viewBox: `0 0 ${W} ${H}`,
      class: "ic-svg",
      role: "img",
      "aria-label": "Pure scale-bias vs physically coupled viewpoint stress tests",
    });
    container.innerHTML = "";
    container.appendChild(svg);

    const ctrl = new SeriesFocusController(svg);
    const scales = fig7Data.scales;

    const C2 = {
      barPure: "#7872C6",
      barPureAlpha: 0.56,
      barPureTxt: "#4A4496",
      barCoup: "#E5E3F6",
      barCoupEdge: "#A5A0DA",
      barCoupTxt: "#525866",
      fl20: "#C84B4B",
      fl20Alpha: 0.82,
      fl05: "#F4D4D4",
      fl05Edge: "#D79696",
      fl20Line: "#A63434",
      fl05Line: "#B56A6A",
      ideal: "#7B8494",
      pureLine: "#312E81",
      pureIqr: "#6366F1",
      coupMk: "#D97706",
      rightAx: "#312E81",
      tagEdge: "#C7C9EC",
    };

    svg.addEventListener("click", (e) => {
      if (!e.target.closest(".ic-series, .ic-legend-item")) {
        ctrl.clearPins();
        tooltip.hide();
      }
    });

    const px = 64, py = 92, pw = 424, ph = 284;
    const xMap = (idx) => px + ((idx - -0.52) / (4.92 - -0.52)) * pw;
    const yLeft = (v) => py + ph - ((v - -27.5) / (97.0 - -27.5)) * ph;
    const yRight = (v) => py + ph - ((v - 0.15) / (2.68 - 0.15)) * ph;
    const unitW = pw / (4.92 - -0.52);

    const seriesMeta = {
      pure_gated: {
        en: "Pure Gated (α=0.20)", zh: "纯尺度门控召回 (α=0.20)", color: C2.barPure,
        tipEn: "Gated recall under pure camera-height scale perturbation (0.6×–1.4×): peaks at 80.0% (1.0×) and stays 60.3%–75.7% across extreme ±40% scale offsets.",
        tipZh: "纯相机高度尺度偏置（0.6×–1.4×）下的门控召回率：1.0× 达 80.0%，极端 ±40% 偏置下仍维持 60.3%–75.7%。",
      },
      coup_gated: {
        en: "Coupled Gated (α=0.20)", zh: "物理耦合门控召回 (α=0.20)", color: C2.barCoupEdge,
        tipEn: "Gated recall under 3-seed physically coupled degradation (longitudinal noise + low-view occlusion + heading confusion): 55.7%–80.0%.",
        tipZh: "3 组随机种子物理耦合退化（纵向噪声 + 低视角遮挡 + 朝向混淆）下的门控召回率：55.7%–80.0%。",
      },
      coup_fl20: {
        en: "Coupled FL (α=0.20)", zh: "耦合退化误锁率 (α=0.20)", color: C2.fl20,
        tipEn: "Coupled stress false-lock rate at α=20%: 9.7% at nominal height and ≤ 19.0% even at extreme 0.6×/1.4× degradation (strictly within the 20% bound).",
        tipZh: "α=20% 下物理耦合退化的实测误锁率：正常高度 9.7%，极端 0.6×/1.4× 下最高 19.0%，全程严格未越过 20% 红线。",
      },
      coup_fl05: {
        en: "Coupled FL (α=0.05)", zh: "耦合退化误锁率 (α=0.05)", color: C2.fl05Edge,
        tipEn: "Coupled stress false-lock rate under strict α=5% risk budget: remains between 1.3% and 4.0% across all five height perturbations.",
        tipZh: "严格 α=5% 风险预算下的耦合退化误锁率：五档全区间稳定控制在 1.3%–4.0%（均低于 5%）。",
      },
      ideal_h: {
        en: "Ideal ĥc = hcᵉᵠ", zh: "理想高度真值 ĥc = hcᵉᵠ", color: C2.ideal,
        tipEn: "Reference diagonal where blind-recovered height matches the exact equivalent height (1.06 m to 2.46 m).",
        tipZh: "理想参考对角线：盲恢复高度完全等于等效物理高度（1.06 m 至 2.46 m）。",
      },
      pure_h: {
        en: "Pure ĥc (IQR)", zh: "纯尺度盲恢复高度 (中位与 IQR)", color: C2.pureLine,
        tipEn: "Student-t blind-recovered height median & interquartile range (Q25–Q75) under pure scale bias: tracks 1.07 m, 1.26 m, 1.47 m, 1.78 m, 2.38 m with tight spread.",
        tipZh: "纯尺度偏置下 Student-t 先验盲恢复高度中位数及四分位距（Q25–Q75）：1.07 m → 2.38 m 紧密贴合真值。",
      },
      coup_h: {
        en: "Coupled ĥc", zh: "物理耦合盲恢复高度", color: C2.coupMk,
        tipEn: "Median blind-recovered height under full physically coupled degradation: virtually identical to pure scale recovery (1.07 m – 2.38 m).",
        tipZh: "物理耦合退化下的盲恢复高度中位数（1.07 m – 2.38 m），几乎与纯尺度恢复完全重合，验证尺度估计的强鲁棒性。",
      },
    };

    function seriesTipHtml(sid) {
      const m = seriesMeta[sid];
      const zh = isZh();
      return `
        <div class="ic-tip-head">
          <span class="ic-tip-dot" style="background:${m.color}"></span>
          <strong>${zh ? m.zh : m.en}</strong>
        </div>
        <div class="ic-tip-desc">${zh ? m.tipZh : m.tipEn}</div>
      `;
    }

    // Framed 2-row Top Legend (paper-proportional scale)
    const legX = 8, legY = 6, legW = W - 16, legH = 72;
    el("rect", {
      x: legX, y: legY, width: legW, height: legH, rx: 11,
      fill: "rgba(255,255,255,0.95)", stroke: "#d4dce8", "stroke-width": 1,
    }, svg);

    const row1 = [
      { sid: "pure_gated", x: legX + 10, w: 174, kind: "patch", fill: C2.barPure, op: C2.barPureAlpha },
      { sid: "coup_gated", x: legX + 190, w: 194, kind: "patch", fill: C2.barCoup, stroke: C2.barCoupEdge },
      { sid: "coup_fl20", x: legX + 390, w: 156, kind: "patch", fill: C2.fl20, op: C2.fl20Alpha },
    ];
    const row2 = [
      { sid: "coup_fl05", x: legX + 10, w: 156, kind: "patch", fill: C2.fl05, stroke: C2.fl05Edge },
      { sid: "ideal_h", x: legX + 170, w: 126, kind: "dash", stroke: C2.ideal },
      { sid: "pure_h", x: legX + 300, w: 128, kind: "line-dot", stroke: C2.pureLine },
      { sid: "coup_h", x: legX + 432, w: 114, kind: "dia", stroke: C2.coupMk },
    ];

    [row1, row2].forEach((row, ri) => {
      const y0 = legY + 23 + ri * 29;
      row.forEach((it) => {
        const g = el("g", { class: "ic-legend-item", "data-series": it.sid }, svg);
        el("rect", { x: it.x - 4, y: y0 - 13, width: it.w, height: 26, rx: 7, class: "ic-legend-bg" }, g);
        if (it.kind === "patch") {
          el("rect", {
            x: it.x, y: y0 - 6, width: 16, height: 11.5, rx: 2.2,
            fill: it.fill, "fill-opacity": it.op ?? 1,
            stroke: it.stroke || "none", "stroke-width": it.stroke ? 1.2 : 0,
          }, g);
        } else if (it.kind === "dash") {
          el("line", { x1: it.x, y1: y0, x2: it.x + 21, y2: y0, stroke: it.stroke, "stroke-width": 2.5, "stroke-dasharray": "5.5,3" }, g);
        } else if (it.kind === "line-dot") {
          el("line", { x1: it.x, y1: y0, x2: it.x + 21, y2: y0, stroke: it.stroke, "stroke-width": 2.6 }, g);
          el("circle", { cx: it.x + 10.5, cy: y0, r: 4.5, fill: it.stroke, stroke: "#fff", "stroke-width": 1.3 }, g);
        } else if (it.kind === "dia") {
          addMarker(g, "D", it.x + 8, y0, 5.4, { fill: "none", stroke: it.stroke, "stroke-width": 2.3 });
        }
        const txOff = it.kind === "patch" ? 21 : (it.kind === "dia" ? 19 : 25);
        txt(seriesMeta[it.sid].en, { x: it.x + txOff, y: y0 + 4.5, class: "ic-legend-txt ic-legend-fig7" }, g);

        g.addEventListener("mouseenter", (e) => {
          ctrl.setHover(it.sid);
          tooltip.show(e.clientX, e.clientY, seriesTipHtml(it.sid));
        });
        g.addEventListener("mousemove", (e) => tooltip.move(e.clientX, e.clientY));
        g.addEventListener("mouseleave", () => {
          ctrl.setHover(null);
          tooltip.hide();
        });
        g.addEventListener("click", (e) => {
          e.stopPropagation();
          ctrl.togglePin(it.sid);
        });
      });
    });

    // Y Grid (Left axis)
    const gridG = el("g", { class: "ic-grid" }, svg);
    [-20, 0, 20, 40, 60, 80].forEach((yv) => {
      const yy = yLeft(yv);
      el("line", { x1: px, y1: yy, x2: px + pw, y2: yy }, gridG);
      txt(`${Math.abs(yv)}`, { x: px - 9, y: yy + 4, "text-anchor": "end", class: "ic-tick" }, svg);
    });

    // Right Y ticks
    [1.0, 1.5, 2.0, 2.5].forEach((hv) => {
      const yy = yRight(hv);
      el("line", { x1: px + pw, y1: yy, x2: px + pw + 4.5, y2: yy, stroke: C2.rightAx, "stroke-width": 1.2 }, svg);
      txt(hv.toFixed(1), { x: px + pw + 9, y: yy + 4, "text-anchor": "start", fill: C2.rightAx, class: "ic-tick" }, svg);
    });

    // Column hover bands for the 5 scale tiers
    const colG = el("g", {}, svg);
    scales.forEach((sc, idx) => {
      const cx = xMap(idx);
      const cw = unitW * 0.88;
      const band = el("rect", {
        x: cx - cw / 2, y: py, width: cw, height: ph, rx: 8,
        fill: "#0066cc", "fill-opacity": 0, style: "cursor:pointer; transition: fill-opacity 160ms ease;",
      }, colG);
      band.addEventListener("mouseenter", (e) => {
        band.setAttribute("fill-opacity", "0.055");
        const zh = isZh();
        tooltip.show(e.clientX, e.clientY, `
          <div class="ic-tip-head">
            <span class="ic-tip-dot" style="background:${C2.pureLine}"></span>
            <strong>${zh ? `等效高度 ${sc.eq_h.toFixed(2)} m (${sc.mult})` : `Equiv. Height ${sc.eq_h.toFixed(2)} m (${sc.mult})`}</strong>
          </div>
          <div class="ic-tip-row"><span>${zh ? "纯尺度 / 耦合召回" : "Pure / Coupled Gated"}</span><strong>${sc.pure_gated20.toFixed(1)}% / ${sc.coup_gated20.toFixed(1)}%</strong></div>
          <div class="ic-tip-row"><span>${zh ? "耦合误锁 (α=20% / 5%)" : "Coupled FL (20% / 5%)"}</span><strong>${sc.coup_fl20.toFixed(1)}% / ${sc.coup_fl05.toFixed(1)}%</strong></div>
          <div class="ic-tip-row"><span>${zh ? "恢复高度 ĥc (纯/耦合)" : "Recovered ĥc (Pure/Coup)"}</span><strong>${sc.pure_med.toFixed(2)} m / ${sc.coup_med.toFixed(2)} m</strong></div>
          <div class="ic-tip-row"><span>${zh ? "四分位距 IQR" : "Pure IQR (Q25–Q75)"}</span><strong>${sc.pure_q25.toFixed(2)} – ${sc.pure_q75.toFixed(2)} m</strong></div>
        `);
      });
      band.addEventListener("mousemove", (e) => tooltip.move(e.clientX, e.clientY));
      band.addEventListener("mouseleave", () => {
        band.setAttribute("fill-opacity", "0");
        tooltip.hide();
      });
      band.addEventListener("click", () => {
        ctrl.clearPins();
        tooltip.hide();
      });

      // X ticks & 2-line labels
      el("line", { x1: cx, y1: py + ph, x2: cx, y2: py + ph + 4.5, stroke: "#64748b", "stroke-width": 1.1 }, svg);
      txt(sc.eq_h.toFixed(2), { x: cx, y: py + ph + 17, "text-anchor": "middle", class: "ic-tick" }, svg);
      txt(`(${sc.mult})`, { x: cx, y: py + ph + 31, "text-anchor": "middle", class: "ic-tick-sub" }, svg);
    });

    function bindFig7Series(g, sid) {
      g.style.cursor = "pointer";
      g.addEventListener("mouseenter", (e) => {
        ctrl.setHover(sid);
        tooltip.show(e.clientX, e.clientY, seriesTipHtml(sid));
      });
      g.addEventListener("mousemove", (e) => tooltip.move(e.clientX, e.clientY));
      g.addEventListener("mouseleave", () => {
        ctrl.setHover(null);
        tooltip.hide();
      });
      g.addEventListener("click", (e) => {
        e.stopPropagation();
        ctrl.togglePin(sid);
      });
    }

    const bwPx = 0.35 * unitW;
    const gapPx = 0.032 * unitW;
    const yZero = yLeft(0);

    // Bars: Pure Gated
    const gPureBar = el("g", { class: "ic-series", "data-series": "pure_gated" }, svg);
    scales.forEach((sc, idx) => {
      const cx = xMap(idx) - (bwPx / 2 + gapPx / 2);
      const yTopV = yLeft(sc.pure_gated20);
      el("rect", {
        x: cx - bwPx / 2, y: yTopV, width: bwPx, height: yZero - yTopV, rx: 2,
        fill: C2.barPure, "fill-opacity": C2.barPureAlpha,
      }, gPureBar);
      txt(sc.pure_gated20.toFixed(1), {
        x: cx - 3, y: yTopV - 5, "text-anchor": "middle", fill: C2.barPureTxt, class: "ic-val-bold",
      }, gPureBar);
    });
    bindFig7Series(gPureBar, "pure_gated");

    // Bars: Coupled Gated
    const gCoupBar = el("g", { class: "ic-series", "data-series": "coup_gated" }, svg);
    scales.forEach((sc, idx) => {
      const cx = xMap(idx) + (bwPx / 2 + gapPx / 2);
      const yTopV = yLeft(sc.coup_gated20);
      el("rect", {
        x: cx - bwPx / 2, y: yTopV, width: bwPx, height: yZero - yTopV, rx: 2,
        fill: C2.barCoup, "fill-opacity": 0.94, stroke: C2.barCoupEdge, "stroke-width": 1,
      }, gCoupBar);
      txt(sc.coup_gated20.toFixed(1), {
        x: cx + 3, y: yTopV - 5, "text-anchor": "middle", fill: C2.barCoupTxt, class: "ic-val-bold",
      }, gCoupBar);
    });
    bindFig7Series(gCoupBar, "coup_gated");

    // Bars: Coupled FL α=20% + dashed α=20% ref line
    const gFl20 = el("g", { class: "ic-series", "data-series": "coup_fl20" }, svg);
    scales.forEach((sc, idx) => {
      const cx = xMap(idx) - (bwPx / 2 + gapPx / 2);
      const yBotV = yLeft(-sc.coup_fl20);
      el("rect", {
        x: cx - bwPx / 2, y: yZero, width: bwPx, height: yBotV - yZero, rx: 2,
        fill: C2.fl20, "fill-opacity": C2.fl20Alpha,
      }, gFl20);
    });
    const y20 = yLeft(-20);
    el("line", { x1: px, y1: y20, x2: px + pw, y2: y20, stroke: C2.fl20Line, "stroke-width": 1.6, "stroke-dasharray": "6,3.5" }, gFl20);
    txt("α=20%", { x: px + pw - 3, y: y20 - 4, "text-anchor": "end", fill: C2.fl20Line, class: "ic-val-bold" }, gFl20);
    bindFig7Series(gFl20, "coup_fl20");

    // Bars: Coupled FL α=5% + dotted α=5% ref line
    const gFl05 = el("g", { class: "ic-series", "data-series": "coup_fl05" }, svg);
    scales.forEach((sc, idx) => {
      const cx = xMap(idx) + (bwPx / 2 + gapPx / 2);
      const yBotV = yLeft(-sc.coup_fl05);
      el("rect", {
        x: cx - bwPx / 2, y: yZero, width: bwPx, height: yBotV - yZero, rx: 2,
        fill: C2.fl05, stroke: C2.fl05Edge, "stroke-width": 1,
      }, gFl05);
    });
    const y05 = yLeft(-5);
    el("line", { x1: px, y1: y05, x2: px + pw, y2: y05, stroke: C2.fl05Line, "stroke-width": 1.5, "stroke-dasharray": "2.5,3" }, gFl05);
    txt("α=5%", { x: px + pw - 3, y: y05 + 12, "text-anchor": "end", fill: C2.fl05Line, class: "ic-val-bold" }, gFl05);
    bindFig7Series(gFl05, "coup_fl05");

    // Zero baseline + axes spines
    el("line", { x1: px, y1: yZero, x2: px + pw, y2: yZero, stroke: "#111827", "stroke-width": 1.5 }, svg);
    el("line", { x1: px, y1: py, x2: px, y2: py + ph, stroke: "#64748b", "stroke-width": 1.2 }, svg);
    el("line", { x1: px, y1: py + ph, x2: px + pw, y2: py + ph, stroke: "#64748b", "stroke-width": 1.2 }, svg);
    el("line", { x1: px + pw, y1: py, x2: px + pw, y2: py + ph, stroke: C2.rightAx, "stroke-width": 1.4 }, svg);

    // Line: Ideal h_c = h_c^eq
    const gIdeal = el("g", { class: "ic-series", "data-series": "ideal_h" }, svg);
    const idealD = scales.map((sc, i) => `${i === 0 ? "M" : "L"}${xMap(i).toFixed(1)},${yRight(sc.eq_h).toFixed(1)}`).join(" ");
    el("path", { d: idealD, fill: "none", stroke: C2.ideal, "stroke-width": 2.2, "stroke-dasharray": "6,3.5", class: "ic-curve-stroke" }, gIdeal);
    el("path", { d: idealD, fill: "none", stroke: "transparent", "stroke-width": 15, style: "pointer-events:stroke;" }, gIdeal);
    bindFig7Series(gIdeal, "ideal_h");

    // Line + IQR + Value Pills: Pure h_c
    const gPureH = el("g", { class: "ic-series", "data-series": "pure_h" }, svg);
    scales.forEach((sc, i) => {
      const cx = xMap(i);
      el("line", {
        x1: cx, y1: yRight(sc.pure_q25), x2: cx, y2: yRight(sc.pure_q75),
        stroke: C2.pureIqr, "stroke-width": 5, "stroke-linecap": "round", "stroke-opacity": 0.72,
      }, gPureH);
    });
    const pureD = scales.map((sc, i) => `${i === 0 ? "M" : "L"}${xMap(i).toFixed(1)},${yRight(sc.pure_med).toFixed(1)}`).join(" ");
    el("path", { d: pureD, fill: "none", stroke: C2.pureLine, "stroke-width": 2.9, "stroke-linejoin": "round", class: "ic-curve-stroke" }, gPureH);
    el("path", { d: pureD, fill: "none", stroke: "transparent", "stroke-width": 15, style: "pointer-events:stroke;" }, gPureH);

    const tagOffsets = [-22, 24, 24, 24, -22];
    scales.forEach((sc, i) => {
      const cx = xMap(i), cy = yRight(sc.pure_med);
      el("circle", { cx, cy, r: 5.2, fill: C2.pureLine, stroke: "#ffffff", "stroke-width": 1.6 }, gPureH);
      const ty = cy + tagOffsets[i];
      el("rect", {
        x: cx - 23, y: ty - 9.5, width: 46, height: 18, rx: 5,
        fill: "rgba(255,255,255,0.96)", stroke: C2.tagEdge, "stroke-width": 1,
      }, gPureH);
      txt(`${sc.pure_med.toFixed(2)} m`, {
        x: cx, y: ty + 3.5, "text-anchor": "middle", fill: C2.pureLine, class: "ic-val-bold",
      }, gPureH);
    });
    bindFig7Series(gPureH, "pure_h");

    // Hollow Amber Diamonds: Coupled h_c
    const gCoupH = el("g", { class: "ic-series", "data-series": "coup_h" }, svg);
    scales.forEach((sc, i) => {
      const cx = xMap(i), cy = yRight(sc.coup_med);
      addMarker(gCoupH, "D", cx, cy, 6.8, { fill: "none", stroke: C2.coupMk, "stroke-width": 2.4 });
      el("circle", { cx, cy, r: 12, fill: "transparent" }, gCoupH);
    });
    bindFig7Series(gCoupH, "coup_h");

    // Axis Labels
    const yLblL = txt(isZh() ? "误锁 FL (%) | 召回 (%)" : "FL (%) | Gated (%)", {
      x: 19, y: py + ph / 2, "text-anchor": "middle", transform: `rotate(-90 19 ${py + ph / 2})`, class: "ic-axis-label",
    }, svg);
    const yLblR = txt(isZh() ? "盲恢复高度 ĥc (m)" : "Recovered ĥc (m)", {
      x: W - 16, y: py + ph / 2, "text-anchor": "middle", fill: C2.rightAx, transform: `rotate(-90 ${W - 16} ${py + ph / 2})`, class: "ic-axis-label",
    }, svg);
    const xLbl = txt(isZh() ? "等效高度 hc (m) / 尺度倍数 m" : "Equivalent Height hcᵉᵠ (m) / Scale m", {
      x: px + pw / 2, y: py + ph + 52, "text-anchor": "middle", class: "ic-axis-label",
    }, svg);

    return {
      onLangChange() {
        const zh = isZh();
        yLblL.textContent = zh ? "误锁 FL (%) | 召回 (%)" : "FL (%) | Gated (%)";
        yLblR.textContent = zh ? "盲恢复高度 ĥc (m)" : "Recovered ĥc (m)";
        xLbl.textContent = zh ? "等效高度 hc (m) / 尺度倍数 m" : "Equivalent Height hcᵉᵠ (m) / Scale m";
      },
      onParadigmFilter() {},
    };
  }

  /* ==================== BOOTSTRAP ==================== */
  async function initInteractiveCharts() {
    const el4 = document.getElementById("chart-fig4");
    const el5 = document.getElementById("chart-fig5");
    const el6 = document.getElementById("chart-fig6");
    const el7 = document.getElementById("chart-fig7");
    if (!el4 && !el5 && !el6 && !el7) return;

    let data;
    try {
      const res = await fetch("data/paper_charts.json?v=glass9");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      data = await res.json();
    } catch (err) {
      console.error("[MoST Charts] Failed to load paper_charts.json:", err);
      return;
    }

    const tooltip = new GlassTooltip();
    const instances = [];
    if (el4 && data.fig4) instances.push(buildFig4(el4, data.fig4, tooltip));
    if (el5 && data.fig5) instances.push(buildFig5(el5, data.fig5, tooltip));
    if (el6 && data.fig6) instances.push(buildFig6(el6, data.fig6, tooltip));
    if (el7 && data.fig7) instances.push(buildFig7(el7, data.fig7, tooltip));

    window.addEventListener("most:langchange", () => {
      instances.forEach((inst) => inst.onLangChange && inst.onLangChange());
    });

    window.addEventListener("most:paradigmfilter", (e) => {
      const cat = (e && e.detail && e.detail.cat) || "all";
      instances.forEach((inst) => inst.onParadigmFilter && inst.onParadigmFilter(cat));
    });
  }

  document.addEventListener("DOMContentLoaded", initInteractiveCharts);
})();
