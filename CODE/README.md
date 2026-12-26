# MoST — Source Code

> **Status: Pending Paper Acceptance / 论文审稿中**
>
> **English**: The complete source code of **MoST** (frontend semantic-topological extraction, GP-MPP non-rigid probabilistic registration, two-step variational GP-EM multi-hypothesis solver, OBRC online Bayes-risk locking, and frozen perception weights) **will be publicly open-sourced in this directory upon paper acceptance**.
>
> **中文说明**：**MoST** 的完整实现代码（含前端无尺度语义拓扑构建、GP-MPP 非刚性概率配准、两步变分 GP-EM 多假设求解器、OBRC 在线贝叶斯风险控制锁定机制以及冻结感知模型权重）**将在论文被接收后正式开源发布于本目录**。

---

## Planned Open-Source Architecture

Once the paper is accepted, the full release under `CODE/` will be organized into modular, reproducible packages:

```text
CODE/
├── configs/
│   └── default.yaml                 # Frozen empirical-Bayes physical parameters & OBRC defaults
├── assets/
│   └── models/
│       ├── seg_ppliteseg/           # Frozen PP-LiteSeg static semantic segmentation weights
│       └── arrow_cls_bev/           # Frozen BEVArrowNet (SE-ResNet + C4 TTA) directional classifier
├── scripts/
│   ├── vo/                          # Bidirectional LK optical flow, 5-pt Essential, Rodrigues leveling
│   ├── segmentation/                # Paddle Inference wrapper for road/pillar/arrow/zebra masks
│   ├── arrow/                       # Ground-plane BEV rectification & C4 rotation-equivariant inference
│   ├── topology/                    # Scale-free local semantic topology builder & landmark fusion
│   ├── osm/                         # 2D OSM vector loader, augmented road network & k-NN density prior
│   ├── localization/
│   │   ├── gp_mpp_relocalizer.py    # GP-MPP marginal likelihood, Brownian + Turn-Hinge kernel, 2-step GP-EM
│   │   └── obrc_stopping.py         # Dual-branch early/terminal locking & projected dual budget update
│   ├── pipeline/
│   │   └── most_pipeline.py         # End-to-end streaming 5 Hz monocular localization runner
│   └── evaluation/                  # 300-trajectory benchmark evaluator, ablations & height-stress test
└── requirements.txt
```

---

## Runtime & Hardware Profile (Reported in Paper)

| Resource Item | Specification / Measured Usage |
| :--- | :--- |
| **Evaluated Edge Platform** | NVIDIA GTX 1660 (6 GB) · Intel Core i9-12900K · 32 GB RAM |
| **Input Stream** | 5 Hz monocular RGB ($960 \times 540$), known intrinsics $\mathbf{K}$, 2D OSM vector map |
| **Throughput / Latency** | **13.95 FPS** ($71.7\,\text{ms}$ average end-to-end latency per frame) |
| **Compute Utilization** | **12.0% CPU** · **6.0% GPU** · **0.25 GB peak VRAM** |
| **Model & Map Footprint** | **39.27 MB** frozen perception weights + **0.96 MB** 2D OSM vector map |

---

## Release Checklist

- [x] Interactive project page with synchronized real-sequence localization demos
- [ ] Clean release of full Python/Paddle inference codebase (upon acceptance)
- [ ] Frozen `PP-LiteSeg` and `BEVArrowNet` checkpoints (upon acceptance)
- [ ] One-command reproduction scripts for Table 1, Table 2, OBRC sweeps, and height stress tests (upon acceptance)
