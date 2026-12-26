# MoST: Zero-Shot Monocular Semantic Topological Localization in Underground Parking Lots

> **Release Notice / 开源声明**
> Source code and benchmark database will be publicly released upon acceptance of the paper.
> 本项目完整源代码与地下车库基准数据集将在论文被接收后正式开源。

---

## Project Page

This repository hosts the interactive project website and release placeholders for **MoST**, a visual-database-free monocular streaming global initialization framework operating solely on a monocular image sequence, known camera intrinsics **K**, and a lightweight 2D OpenStreetMap (OSM) vector map.

- **Interactive Project Website**: Hosted from [`web/`](./web/) via GitHub Pages (supports one-click **EN / 中文** switching and synchronized monocular input + semantic perception + OSM localization playback).
- **Source Code**: See [`CODE/README.md`](./CODE/README.md) *(will be open-sourced upon paper acceptance)*.
- **Benchmark Database & OSM Vector Prior**: See [`DATABASE/README.md`](./DATABASE/README.md) *(will be open-sourced upon paper acceptance)*.

---

## Headline Highlights

| Metric | MoST Result | Setting |
| :--- | :---: | :--- |
| **Gated Recall** ($\mathrm{ATE} \le 5\,\text{m},\; \Delta\psi \le 15^\circ$) | **80.0%** | 300 real underground parking trajectories |
| **Precision / False-Lock Rate (FL)** | **89.2% / 9.7%** | Online Bayes-Risk Control (OBRC) |
| **All-300 Median Terminal Pose Error** | **1.25 m / 1.69°** | Unified 300-trajectory denominator |
| **Edge Runtime Footprint** | **13.95 FPS / 6.0% GPU** | GTX 1660 6 GB, 0.96 MB OSM, 0.25 GB VRAM |

---

## Repository Structure

```text
.
├── .github/workflows/deploy-pages.yml   # Automated GitHub Pages deployment
├── CODE/
│   └── README.md                        # Code release notice & module roadmap
├── DATABASE/
│   └── README.md                        # Dataset & OSM map release notice
├── web/                                 # Static GitHub Pages project website
│   ├── index.html
│   ├── styles.css
│   ├── presentation.css
│   ├── site-config.js
│   ├── i18n.js
│   ├── demo-player.js
│   ├── script.js
│   ├── assets/                          # Paper figures & icons
│   ├── data/                            # Synchronized OSM & batch localization telemetry
│   └── videos/                          # Synchronized monocular input & semantic perception clips
└── README.md
```
