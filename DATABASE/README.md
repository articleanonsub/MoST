# MoST — Underground Parking Benchmark Database & 2D OSM Vector Map

> **Status: Pending Paper Acceptance / 论文审稿中**
>
> **English**: The real-world underground parking benchmark dataset (300 non-overlapping trajectories across 4 parking zones), lightweight 2D OpenStreetMap (OSM) vector map, and evaluation manifests **will be publicly open-sourced in this directory upon paper acceptance**.
>
> **中文说明**：本文在大型在营地下车库采集的实测基准数据集（涵盖 4 个分区、300 条无重复测试轨迹）、轻量化二维 OSM 矢量地图以及评测真值与清单文件**将在论文被接收后正式开源发布于本目录**。

---

## Benchmark Summary

| Attribute | Specification |
| :--- | :--- |
| **Facility Footprint** | $\approx 68{,}000\,\text{m}^2$ ($298.4\,\text{m} \times 244.2\,\text{m}$), 1,397 parking stalls, 4 zones (A, B, C, D) |
| **Test Trajectories** | **300** non-overlapping real trajectories |
| **Total Frames & Distance** | **71,835 frames** · **15.92 km** cumulative driving distance |
| **Sensor Setup** | Ackermann wheeled platform with ZED 2i (left monocular stream only during online localization), rigid mount height $h_0 \approx 1.48\,\text{m}$ |
| **Online Stream Spec** | $5\,\text{Hz}$ monocular RGB, $960 \times 540$ resolution (no depth, LiDAR, IMU, or wheel odometry used online) |
| **Visual & Structural Challenges** | Severe lighting alternation, low-light motion blur, specular floor reflections, parked/moving vehicle occlusions, periodic pillar grids, symmetric parallel aisles |
| **2D OSM Vector Map** | **0.96 MB** lightweight vector asset: **658** pillars, **201** zebra crossings, **239** directional arrows (7 classes), **89** road centerlines |
| **Reference Ground Truth** | Independently generated via high-precision offline LiDAR-inertial SLAM and surveying reference pipeline |

---

## Planned Release Structure

```text
DATABASE/
├── osm_maps/
│   ├── parking_map.osm              # Standard 2D OSM XML architectural & semantic blueprint
│   └── semantic_arrow_map.json      # Parsed 0.96 MB semantic-topological vector prior
├── manifests/
│   ├── bench300_manifest.json       # 300-trajectory split metadata (train / val / holdout, zone tags)
│   └── intrinsics.yaml              # Calibrated monocular camera intrinsics K
├── ground_truth/
│   └── trajectories_osm.json        # Reference 2D OSM coordinates & heading ground truth
└── sequences/                       # Privacy-sanitized monocular sequences (download links upon acceptance)
```

---

## Privacy & Ethics Compliance

During online operation, **MoST** extracts only static structural semantics (road surface, pillars, directional ground arrows, and zebra crossings) locally without storing raw appearance databases. All public sequence assets released upon acceptance will undergo standard privacy sanitization (license plates and pedestrian faces anonymized).

---

## Release Checklist

- [x] Interactive web visualization of 3 representative real trajectories (`tid=287`, `tid=275`, `tid=253`) on the exact OSM vector blueprint
- [ ] 0.96 MB 2D OSM vector map & semantic JSON release (upon acceptance)
- [ ] Full 300-trajectory benchmark manifest, reference trajectories, and sanitized image sequences (upon acceptance)
