/**
 * Main UI controller for MoST Project Page:
 *   - Bilingual EN / ZH toggle
 *   - Smart GitHub CODE / DATABASE link resolver + local preview modal
 *   - Interactive 4-stage method stepper & equations
 *   - Benchmark Table 1 paradigm filtering
 *   - Image lightbox zoom & BibTeX copy
 *   - Sticky nav scrollspy
 */
(function () {
  "use strict";

  const METHOD_FORMULAS = [
    {
      prefix: "m.s1_",
      html: `
        <div><strong>R</strong><sub>corr</sub> = <strong>I</strong><sub>3</sub> + [<em>v</em>]<sub>×</sub> + <span style="white-space:nowrap;">1 / (1 + <em>c</em>)</span> · [<em>v</em>]<sub>×</sub><sup>2</sup>, &nbsp; <em>v</em> = n̂<sub>j</sub><sup>c</sup> × n<sub>tgt</sub></div>
        <div style="margin-top:8px;">γ<sub>k</sub> = median<sub>n ∈ I<sub>gnd</sub></sub> ( (<em>X</em><sub>1,n</sub> − Δ<strong>R</strong><sub>k</sub> <em>X</em><sub>0,n</sub>)<sup>⊤</sup> Δ<strong>v̂</strong><sub>k</sub> ), &nbsp; <em>h</em><sub>c</sub> ≡ 1</div>
      `,
    },
    {
      prefix: "m.s2_",
      html: `
        <div><em>J</em>(Θ, 𝒜) = ln <em>p</em>(<em>h</em><sub>c</sub>) + ℒ<sub>GP-MPP</sub>(Θ, 𝒜) + ln <em>p</em><sub>void</sub>(x̂<sub>b</sub>) + ln <em>p</em><sub>path</sub>(x̂<sub>b</sub>)</div>
        <div style="margin-top:8px;"><strong>K</strong><sub>VO</sub>(ξ, ξ′) = σ<sub>drift</sub><sup>2</sup> <em>k</em><sub>BM</sub>(ξ, ξ′)<strong>I</strong><sub>2</sub> + Σ<sub>r=1..R</sub> σ<sub>turn</sub><sup>2</sup> <strong>φ</strong><sub>r</sub>(ξ)<strong>φ</strong><sub>r</sub>(ξ′)<sup>⊤</sup></div>
        <div style="margin-top:8px;">x̂<sub>b</sub>(ξ) = <em>a</em>·<em>z</em>(ξ) + <em>b</em> + <strong>k</strong><sub>VO</sub>(ξ, 𝒜) <strong>Σ</strong><sub>𝒜</sub><sup>−1</sup> <strong>r</strong><sub>𝒜</sub></div>
      `,
    },
    {
      prefix: "m.s3_",
      html: `
        <div><em>p</em><sub>1,b</sub> = Σ<sub>m ∈ 𝒩<sub>agg</sub></sub> <em>w</em><sub>m</sub>, &nbsp; <em>w</em><sub>m</sub> = softmax(<em>J</em>(Θ̂<sub>m</sub>))</div>
        <div style="margin-top:8px;">Δ<em>J</em><sub>cor,b</sub> = ln ( <em>p</em><sub>1,b</sub> / (1 − <em>p</em><sub>1,b</sub>) )</div>
      `,
    },
    {
      prefix: "m.s4_",
      html: `
        <div>τ<sub>t+1</sub> = Π<sub>[0, τ<sub>max</sub>(α)]</sub>( τ<sub>t</sub> + η·(α<sub>tgt</sub> − r̂<sub>t</sub>) ), &nbsp; α<sub>tgt</sub> = (2/3)α</div>
        <div style="margin-top:8px;">(1 / <em>T</em>) Σ<sub>t=1..T</sub> ℙ(<em>E</em><sub>t</sub>) ≤ α<sub>tgt</sub> (1 + 1 / (η<em>T</em>)) + ε<sub>cal</sub></div>
      `,
    },
  ];

  let activeMethodStep = 0;

  function getLang() {
    return window.__mostLang || "en";
  }

  function t(key) {
    const dict = (window.MOST_I18N && window.MOST_I18N[getLang()]) || {};
    return dict[key] || key;
  }

  function applyLanguage(lang) {
    window.__mostLang = lang === "zh" ? "zh" : "en";
    document.documentElement.lang = window.__mostLang === "zh" ? "zh-CN" : "en";
    document.title = t("meta.title");

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.lang === window.__mostLang);
    });

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      const val = t(key);
      if (val && val !== key) {
        el.textContent = val;
      }
    });

    renderMethodStep(activeMethodStep);
    window.dispatchEvent(new CustomEvent("most:langchange", { detail: { lang: window.__mostLang } }));
  }

  function renderMethodStep(stepIdx) {
    activeMethodStep = stepIdx;
    const cfg = METHOD_FORMULAS[stepIdx] || METHOD_FORMULAS[0];
    const p = cfg.prefix;

    document.querySelectorAll(".method-tab").forEach((btn, idx) => {
      const active = idx === stepIdx;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });

    const titleEl = document.getElementById("method-panel-title");
    const descEl = document.getElementById("method-panel-desc");
    const bulletsEl = document.getElementById("method-panel-bullets");
    const flabelEl = document.getElementById("method-formula-label");
    const fmathEl = document.getElementById("method-formula-math");
    const fnoteEl = document.getElementById("method-formula-note");

    if (titleEl) titleEl.textContent = t(`${p}title`);
    if (descEl) descEl.textContent = t(`${p}desc`);
    if (bulletsEl) {
      bulletsEl.innerHTML = `
        <li>${t(`${p}b1`)}</li>
        <li>${t(`${p}b2`)}</li>
        <li>${t(`${p}b3`)}</li>
      `;
    }
    if (flabelEl) flabelEl.textContent = t(`${p}flabel`);
    if (fmathEl) fmathEl.innerHTML = cfg.html;
    if (fnoteEl) fnoteEl.textContent = t(`${p}fnote`);
  }

  function setupRepoLinksAndModal() {
    const links = window.resolveMostRepoLinks ? window.resolveMostRepoLinks() : { isRemoteGitHub: false };
    const modal = document.getElementById("release-modal");
    const modalTitle = document.getElementById("release-modal-title");
    const modalBody = document.getElementById("release-modal-body");
    const modalClose = document.getElementById("release-modal-close");

    function openReleaseModal(kind) {
      const isZh = getLang() === "zh";
      if (kind === "code") {
        modalTitle.textContent = t("modal.code_title");
        modalBody.innerHTML = isZh
          ? `
            <p><strong>开源状态：</strong>论文审稿中 —— <strong>完整代码将在论文被接收后正式开源</strong>（对应仓库文件：<code>CODE/README.md</code>）。</p>
            <p>录用后将开放以下核心模块与复现脚本：</p>
            <ul>
              <li><code>scripts/vo/</code>：双向光流、五点法本质矩阵与零扭转 Rodrigues 路面稳姿</li>
              <li><code>scripts/segmentation/</code> &amp; <code>scripts/arrow/</code>：PP-LiteSeg 语义分割与 C4 旋转增强 BEVArrowNet</li>
              <li><code>scripts/localization/</code>：GP-MPP 概率配准（布朗核 + 转弯铰链核）、两步变分 GP-EM 与 OBRC 流式风险锁定</li>
              <li><code>scripts/evaluation/</code>：300 条轨迹基准评估、同覆盖消融与高度扰动测试脚本</li>
            </ul>
            <p style="color:var(--muted);font-size:0.83rem;">提示：部署至任意匿名 GitHub Pages 后，本按钮将自动直链至仓库内的 <code>CODE/README.md</code>。</p>
          `
          : `
            <p><strong>Release Status:</strong> Under review — <strong>the full source code will be publicly open-sourced upon paper acceptance</strong> (repository file: <code>CODE/README.md</code>).</p>
            <p>Planned public modules upon acceptance:</p>
            <ul>
              <li><code>scripts/vo/</code>: Bidirectional LK optical flow, 5-point Essential matrix &amp; zero-twist Rodrigues leveling</li>
              <li><code>scripts/segmentation/</code> &amp; <code>scripts/arrow/</code>: Frozen PP-LiteSeg &amp; C4-equivariant BEVArrowNet</li>
              <li><code>scripts/localization/</code>: GP-MPP drift marginalization (Brownian + Turn-Hinge), 2-step GP-EM &amp; OBRC locking</li>
              <li><code>scripts/evaluation/</code>: Full 300-trajectory benchmark, matched-coverage ablation &amp; height stress scripts</li>
            </ul>
            <p style="color:var(--muted);font-size:0.83rem;">Note: Once hosted on GitHub Pages, this button automatically opens <code>CODE/README.md</code> in the repository.</p>
          `;
      } else {
        modalTitle.textContent = t("modal.db_title");
        modalBody.innerHTML = isZh
          ? `
            <p><strong>开源状态：</strong>论文审稿中 —— <strong>实测基准数据集与二维 OSM 矢量地图将在论文被接收后正式开源</strong>（对应仓库文件：<code>DATABASE/README.md</code>）。</p>
            <p>数据规格概览：</p>
            <ul>
              <li><strong>场地规模：</strong>约 68,000 m²（298.4 × 244.2 m）、1,397 个车位、A/B/C/D 四分区在营大型地下车库</li>
              <li><strong>测试轨迹：</strong>300 条无重复实采轨迹，累计 71,835 帧、总里程 15.92 km（5 Hz、960×540 单目流）</li>
              <li><strong>矢量先验：</strong>0.96 MB 二维 OSM 矢量底图（658 根立柱、201 处斑马线、239 枚七类有向箭头、89 条道路中心线）</li>
              <li><strong>隐私合规：</strong>公开发布前完成车牌与行人隐私脱敏处理</li>
            </ul>
            <p style="color:var(--muted);font-size:0.83rem;">提示：部署至任意匿名 GitHub Pages 后，本按钮将自动直链至仓库内的 <code>DATABASE/README.md</code>。</p>
          `
          : `
            <p><strong>Release Status:</strong> Under review — <strong>the underground parking benchmark dataset and 2D OSM vector map will be open-sourced upon paper acceptance</strong> (repository file: <code>DATABASE/README.md</code>).</p>
            <p>Benchmark specifications:</p>
            <ul>
              <li><strong>Facility:</strong> ~68,000 m² (298.4 × 244.2 m), 1,397 parking stalls across 4 zones (A, B, C, D)</li>
              <li><strong>Trajectories:</strong> 300 non-overlapping real trajectories, 71,835 frames, 15.92 km (5 Hz 960×540 monocular stream)</li>
              <li><strong>2D OSM Prior:</strong> 0.96 MB vector blueprint (658 pillars, 201 zebra crossings, 239 directional arrows, 89 road centerlines)</li>
              <li><strong>Privacy:</strong> Privacy-sanitized release (license plates and faces anonymized)</li>
            </ul>
            <p style="color:var(--muted);font-size:0.83rem;">Note: Once hosted on GitHub Pages, this button automatically opens <code>DATABASE/README.md</code> in the repository.</p>
          `;
      }
      modal.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
    }

    function closeReleaseModal() {
      modal.classList.remove("open");
      modal.setAttribute("aria-hidden", "true");
    }

    document.querySelectorAll(".js-code-link").forEach((a) => {
      if (links.isRemoteGitHub) {
        a.href = links.codeUrl;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      } else {
        a.addEventListener("click", (e) => {
          e.preventDefault();
          openReleaseModal("code");
        });
      }
    });

    document.querySelectorAll(".js-db-link").forEach((a) => {
      if (links.isRemoteGitHub) {
        a.href = links.databaseUrl;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      } else {
        a.addEventListener("click", (e) => {
          e.preventDefault();
          openReleaseModal("database");
        });
      }
    });

    if (modalClose) modalClose.addEventListener("click", closeReleaseModal);
    if (modal) {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) closeReleaseModal();
      });
    }
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeReleaseModal();
        const lb = document.getElementById("lightbox-modal");
        if (lb) {
          lb.classList.remove("open");
          lb.setAttribute("aria-hidden", "true");
        }
      }
    });
  }

  function setupBenchmarkFilter() {
    const bar = document.getElementById("benchmark-filters");
    const table = document.getElementById("benchmark-table");
    if (!bar || !table) return;
    const rows = Array.from(table.querySelectorAll("tbody tr"));

    bar.querySelectorAll(".filter-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        bar.querySelectorAll(".filter-pill").forEach((p) => p.classList.remove("active"));
        pill.classList.add("active");
        const cat = pill.dataset.filter || "all";
        rows.forEach((tr) => {
          const match = cat === "all" || tr.dataset.cat === cat || (cat !== "all" && tr.dataset.cat === "ours");
          tr.classList.toggle("is-hidden", !match);
        });
      });
    });
  }

  function setupLightbox() {
    const lb = document.getElementById("lightbox-modal");
    const lbImg = document.getElementById("lightbox-img");
    const lbCap = document.getElementById("lightbox-caption");
    if (!lb || !lbImg) return;

    document.querySelectorAll(".js-lightbox-img").forEach((img) => {
      img.addEventListener("click", () => {
        lbImg.src = img.src;
        lbImg.alt = img.alt;
        if (lbCap) lbCap.textContent = img.dataset.caption || img.alt || "";
        lb.classList.add("open");
        lb.setAttribute("aria-hidden", "false");
      });
    });

    lb.addEventListener("click", () => {
      lb.classList.remove("open");
      lb.setAttribute("aria-hidden", "true");
    });
  }

  function setupBibtexCopy() {
    const btn = document.getElementById("btn-copy-bibtex");
    const pre = document.getElementById("bibtex-code");
    if (!btn || !pre) return;
    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(pre.textContent.trim());
      } catch (_) {
        const range = document.createRange();
        range.selectNodeContents(pre);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        document.execCommand("copy");
        sel.removeAllRanges();
      }
      btn.textContent = t("bib.copied");
      setTimeout(() => {
        btn.textContent = t("bib.copy");
      }, 1800);
    });
  }

  function setupScrollSpy() {
    const navLinks = Array.from(document.querySelectorAll(".nav-links a"));
    const sections = navLinks
      .map((a) => document.querySelector(a.getAttribute("href")))
      .filter(Boolean);
    if (!sections.length) return;

    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = "#" + entry.target.id;
            navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === id));
          }
        });
      },
      { rootMargin: "-25% 0px -65% 0px", threshold: 0 }
    );
    sections.forEach((s) => obs.observe(s));
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => applyLanguage(btn.dataset.lang));
    });

    document.querySelectorAll(".method-tab").forEach((btn) => {
      btn.addEventListener("click", () => renderMethodStep(Number(btn.dataset.methodStep || 0)));
    });

    applyLanguage("en");
    setupRepoLinksAndModal();
    setupBenchmarkFilter();
    setupLightbox();
    setupBibtexCopy();
    setupScrollSpy();
  });
})();
