> Raw report from a sub-agent, 2026-12-02. Source material for `docs/WORKFLOW_REVIEW.md`, which wins where they differ.

# Forming-primitive spike: can real wires be reduced to a small set of bends and formers?

Scratch code: <scratch>/primitives/ (dump.test.ts exports kitWires for 3 patterns x 3 levels; analyse.mjs does all analysis; tables.txt is the raw output). Patterns: 11, 13, 15 (levels L04 = sqrt(0.4) default, L15 = sqrt(1.5), L30 = sqrt(3.0)). Repo untouched.

## Method and ASSUMED thresholds (everything else is measured)
- Resample 0.1 mm, Gaussian sigma 0.2 mm. Fold = local peak of turn angle over +-0.6 mm above 55 deg (my detector finds fewer folds than kit `folds`, which counts pathMetrics corners; both shown).
- Straight = curvature radius > 15 mm. Arcs: runs of one curvature sign, split further until a circle fit deviates > 0.12 mm; runs < 0.8 mm absorbed. Arcs sweeping < 20 deg count as straight only for the naming rules.
- ops = arcs + folds (straights are free). ops* = folds + arcs with centre-line R <= 10 mm (things you could do on a post).
- Inside radius = centre-line R - 0.14. Posts: 1,1.5,2,3,4,5,6,8,10,12,16,20 mm dia. Tolerance 15 % of post radius (10 % / 25 % shown).
- Loop shape classes by fold count + solidity + aspect (rules in analyse.mjs classifyLoop). Distinct former = greedy clustering, symmetric Hausdorff after best rotation (6 deg steps), mirror and translation, on 64-point resample, and perimeter within 30 %.
- Open-wire named shapes: rules in classifyOpen.
- Tiers: A = touches frame, or closed loop > 25 mm, or >= 2 other wire ends meet it (through or end-to-end); C = under 5 mm; B = rest.
- Sensitivity: segmentation tolerance. FIT_TOL 0.25 / MIN_RUN 1.5 lowers total ops by 20-30 % and the median recipe length by about 1, but not the conclusions.

### 1. Wire census

| pattern/level | wires | total mm | <3 | 3-5 | 5-10 | 10-20 | >20 | closed | open | free-kind | end on frame | butts on wire (any end) | through-butt wires | both ends free | folds (kit) | folds (mine) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 11_L04 | 67 | 595.2 | 17 | 12 | 21 | 9 | 8 | 13 | 54 | 0 | 3 | 52 | 52 | 0 | 59 | 32 |
| 11_L15 | 32 | 431.6 | 6 | 4 | 7 | 9 | 6 | 2 | 30 | 0 | 3 | 28 | 28 | 0 | 29 | 16 |
| 11_L30 | 16 | 330.6 | 0 | 1 | 3 | 6 | 6 | 1 | 15 | 0 | 2 | 13 | 13 | 0 | 22 | 14 |
| 13_L04 | 30 | 433.5 | 3 | 3 | 10 | 7 | 7 | 2 | 28 | 6 | 6 | 25 | 25 | 2 | 43 | 30 |
| 13_L15 | 25 | 416.0 | 0 | 2 | 8 | 8 | 7 | 2 | 23 | 6 | 5 | 19 | 19 | 3 | 42 | 28 |
| 13_L30 | 23 | 387.9 | 0 | 2 | 8 | 6 | 7 | 1 | 22 | 6 | 5 | 18 | 18 | 3 | 42 | 28 |
| 15_L04 | 51 | 515.7 | 8 | 8 | 16 | 14 | 5 | 6 | 45 | 10 | 11 | 39 | 39 | 5 | 74 | 50 |
| 15_L15 | 29 | 392.9 | 3 | 2 | 8 | 11 | 5 | 3 | 26 | 10 | 7 | 19 | 19 | 6 | 56 | 34 |
| 15_L30 | 17 | 306.9 | 0 | 1 | 4 | 8 | 4 | 1 | 16 | 9 | 5 | 8 | 8 | 6 | 48 | 26 |

### 2. Bend recipes (ops = arcs + folds; straights are free; ops* = only mandrel-able bends: folds + arcs R<=10)

| pattern/level | median | p90 | max | share 0 | 1 | 2-3 | 4-6 | >6 | total ops | total ops* | median ops* | p90 ops* | arcs | folds | straights | median prims incl. S |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 11_L04 | 2 | 7 | 17 | 7% | 37% | 27% | 15% | 13% | 193 | 192 | 2 | 7 | 161 | 32 | 22 | 2 |
| 11_L15 | 2 | 10 | 19 | 3% | 25% | 34% | 16% | 22% | 135 | 133 | 2 | 10 | 119 | 16 | 14 | 3 |
| 11_L30 | 5 | 14 | 14 | 0% | 0% | 44% | 13% | 44% | 97 | 95 | 5 | 14 | 83 | 14 | 12 | 8 |
| 13_L04 | 5 | 9 | 19 | 0% | 13% | 23% | 40% | 23% | 153 | 146 | 4 | 9 | 123 | 30 | 51 | 6 |
| 13_L15 | 5 | 11 | 19 | 0% | 8% | 20% | 40% | 32% | 146 | 139 | 5 | 11 | 118 | 28 | 50 | 6 |
| 13_L30 | 5 | 11 | 19 | 0% | 9% | 17% | 39% | 35% | 142 | 136 | 5 | 11 | 114 | 28 | 47 | 7 |
| 15_L04 | 3 | 8 | 24 | 2% | 16% | 35% | 31% | 16% | 220 | 213 | 3 | 8 | 170 | 50 | 57 | 4 |
| 15_L15 | 4 | 9 | 24 | 0% | 10% | 31% | 34% | 24% | 158 | 149 | 4 | 9 | 124 | 34 | 42 | 6 |
| 15_L30 | 5 | 11 | 33 | 0% | 6% | 29% | 29% | 35% | 130 | 121 | 5 | 11 | 104 | 26 | 35 | 6 |

### 3. Mandrel coverage (post dia list 1,1.5,2,3,4,5,6,8,10,12,16,20; inside radius = centre-line R - 0.14)

| pattern/level | arcs | arc mm | R<0.5 (tight) mm | R 0.5-10 mm | R>10 (gentle) mm | in-range mm covered @10% | @15% | @25% | share of ALL arc mm @15% | share arcs(in-range, by count) @15% | covered@15% + gentle(freehand) share of all |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 11_L04 | 161 | 417.8 | 1.5 | 415.4 | 0.9 | 79% | 97% | 100% | 97% | 95% | 97% |
| 11_L15 | 119 | 311.3 | 0.8 | 304.3 | 6.3 | 80% | 98% | 100% | 95% | 97% | 97% |
| 11_L30 | 83 | 215.9 | 1.6 | 208.1 | 6.2 | 82% | 98% | 100% | 94% | 95% | 97% |
| 13_L04 | 123 | 266.1 | 1.7 | 228.8 | 35.6 | 77% | 95% | 100% | 82% | 95% | 95% |
| 13_L15 | 118 | 258.9 | 0.9 | 226.1 | 31.9 | 79% | 97% | 100% | 84% | 95% | 97% |
| 13_L30 | 114 | 251.4 | 0.9 | 220.6 | 29.9 | 79% | 97% | 100% | 85% | 95% | 97% |
| 15_L04 | 170 | 316.1 | 3.6 | 295.7 | 16.7 | 75% | 94% | 100% | 88% | 91% | 93% |
| 15_L15 | 124 | 228.6 | 1.2 | 207.9 | 19.5 | 74% | 93% | 100% | 85% | 90% | 93% |
| 15_L30 | 104 | 181.2 | 1.2 | 163.2 | 16.8 | 72% | 90% | 100% | 81% | 87% | 90% |

Arc length (mm) by centre-line radius, pooled over the three patterns, per level:
| level | 0-0.5 | 0.5-0.75 | 0.75-1 | 1-1.5 | 1.5-2 | 2-3 | 3-4 | 4-6 | 6-8 | 8-10 | 10-15 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| L04 | 6.8 | 26.2 | 29.4 | 99.0 | 101.8 | 195.9 | 187.2 | 177.6 | 66.9 | 56.0 | 53.2 |
| L15 | 2.9 | 21.6 | 32.2 | 90.7 | 89.2 | 133.9 | 161.1 | 121.9 | 46.3 | 41.4 | 57.6 |
| L30 | 3.7 | 20.6 | 28.5 | 88.4 | 56.3 | 106.0 | 114.4 | 102.3 | 31.7 | 43.9 | 52.9 |

Arc count by centre-line radius (same bins): 
| L04 | 8 | 25 | 19 | 60 | 50 | 88 | 66 | 75 | 27 | 21 | 15 |
| L15 | 4 | 20 | 21 | 48 | 43 | 63 | 54 | 54 | 21 | 15 | 18 |
| L30 | 5 | 19 | 21 | 48 | 28 | 52 | 37 | 47 | 13 | 14 | 17 |

Post sizes actually used (arcs in range, within 15%), pooled per level: dia -> arc count
L04: {"1":16,"2":28,"3":54,"4":41,"5":46,"6":46,"8":62,"10":35,"12":23,"16":22,"20":12,"none":29,"1.5":17}
L15: {"1":14,"2":25,"3":46,"4":27,"5":34,"6":41,"8":44,"10":26,"12":16,"16":20,"20":7,"1.5":19,"none":20}
L30: {"1":14,"2":26,"3":32,"4":23,"5":26,"6":30,"8":30,"10":24,"12":15,"16":16,"20":5,"1.5":17,"none":21}

Greedy minimum number of post diameters (any value) to cover in-range arc length within +-15% of inside radius, per pattern/level:
11_L04: 7 posts for 90% -> dia 5.3, 8.0, 3.7, 11.1, 2.7, 17.8, 2.0
11_L15: 8 posts for 90% -> dia 5.6, 7.9, 3.1, 2.2, 4.2, 11.6, 17.2, 1.3
11_L30: 7 posts for 90% -> dia 5.6, 7.9, 10.0, 2.2, 4.0, 16.7, 3.0
13_L04: 8 posts for 90% -> dia 6.3, 9.1, 2.8, 4.1, 16.7, 2.0, 12.5, 1.5
13_L15: 9 posts for 90% -> dia 9.1, 6.3, 2.5, 16.5, 4.1, 1.8, 11.6, 5.5, 7.6
13_L30: 8 posts for 90% -> dia 8.3, 5.5, 2.5, 17.4, 11.6, 4.1, 1.8, 6.2
15_L04: 9 posts for 90% -> dia 7.5, 3.0, 4.7, 16.9, 10.7, 2.2, 1.4, 14.7, 0.9
15_L15: 8 posts for 90% -> dia 7.7, 2.6, 4.8, 10.9, 16.9, 3.6, 1.4, 0.9
15_L30: 8 posts for 90% -> dia 2.6, 10.9, 7.7, 16.9, 4.8, 0.9, 1.4, 3.9

### 4. Closed loops as wrap-round formers

| pattern/level | loops | perimeter min/med/max | inside width (cl-0.28) min/med/max | oriented bbox med (WxH) | compactness med | circle | ellipse | eye | teardrop | crescent | star | triangle | irregular | distinct @0.25 | @0.5 | @1.0 | by size+shape class (x1.25) | inside width <1.2 | cl width <1.6 (kit small_loop) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 11_L04 | 13 | 4.5/6.4/12.7 | 0.4/1.1/3.3 | 2.1x1.6 | 0.63 | 1 | 0 | 3 | 0 | 1 | 2 | 0 | 6 | 7 | 4 | 3 | 8 | 10 | 10 |
| 11_L15 | 2 | 12.0/12.7/12.7 | 1.8/1.9/1.9 | 3.2x3.1 | 0.49 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 1 | 1 | 1 | 1 | 0 | 0 |
| 11_L30 | 1 | 12.0/12.0/12.0 | 1.9/1.9/1.9 | 3.0x3.0 | 0.49 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 1 | 1 | 1 | 1 | 0 | 0 |
| 13_L04 | 2 | 11.5/32.4/32.4 | 1.1/5.6/5.6 | 9.5x9.0 | 0.61 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 2 | 2 | 2 | 2 | 1 | 1 |
| 13_L15 | 2 | 11.5/32.4/32.4 | 1.1/5.6/5.6 | 9.5x9.0 | 0.61 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 2 | 2 | 2 | 2 | 1 | 1 |
| 13_L30 | 1 | 32.4/32.4/32.4 | 5.6/5.6/5.6 | 9.5x9.0 | 0.61 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 1 | 1 | 1 | 1 | 0 | 0 |
| 15_L04 | 6 | 3.2/8.3/12.2 | 0.2/1.1/1.9 | 3.1x1.7 | 0.61 | 0 | 0 | 1 | 2 | 0 | 0 | 0 | 3 | 6 | 5 | 4 | 6 | 4 | 4 |
| 15_L15 | 3 | 8.3/9.3/10.6 | 1.7/1.8/2.8 | 3.1x2.4 | 0.90 | 1 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 3 | 2 | 1 | 3 | 0 | 0 |
| 15_L30 | 1 | 10.6/10.6/10.6 | 2.8/2.8/2.8 | 3.4x3.1 | 0.99 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 1 | 1 | 1 | 0 | 0 |

### 5. Open wires: named shapes (share of open wires / share of open wire length)

| pattern/level | open | straight n (%n / %mm) | arc/crescent n (%n / %mm) | hook (straight+arc) n (%n / %mm) | S-curve n (%n / %mm) | V/claw (1 fold) n (%n / %mm) | zigzag/flame (>=3 alt folds) n (%n / %mm) | compound n (%n / %mm) |
|---|---|---|---|---|---|---|---|---|
| 11_L04 | 54 | 9 (17% / 2%) | 14 (26% / 10%) | 3 (6% / 2%) | 6 (11% / 6%) | 2 (4% / 2%) | 0 (0% / 0%) | 20 (37% / 78%) |
| 11_L15 | 30 | 2 (7% / 1%) | 6 (20% / 5%) | 3 (10% / 4%) | 1 (3% / 1%) | 1 (3% / 1%) | 0 (0% / 0%) | 17 (57% / 89%) |
| 11_L30 | 15 | 0 (0% / 0%) | 0 (0% / 0%) | 1 (7% / 2%) | 1 (7% / 1%) | 1 (7% / 4%) | 0 (0% / 0%) | 12 (80% / 92%) |
| 13_L04 | 28 | 0 (0% / 0%) | 4 (14% / 5%) | 0 (0% / 0%) | 2 (7% / 2%) | 3 (11% / 5%) | 2 (7% / 13%) | 17 (61% / 76%) |
| 13_L15 | 23 | 0 (0% / 0%) | 2 (9% / 3%) | 0 (0% / 0%) | 1 (4% / 1%) | 2 (9% / 5%) | 2 (9% / 13%) | 16 (70% / 78%) |
| 13_L30 | 22 | 0 (0% / 0%) | 2 (9% / 3%) | 0 (0% / 0%) | 1 (5% / 1%) | 2 (9% / 5%) | 2 (9% / 14%) | 15 (68% / 77%) |
| 15_L04 | 45 | 3 (7% / 4%) | 5 (11% / 3%) | 6 (13% / 11%) | 1 (2% / 1%) | 7 (16% / 9%) | 0 (0% / 0%) | 23 (51% / 73%) |
| 15_L15 | 26 | 1 (4% / 4%) | 2 (8% / 1%) | 3 (12% / 8%) | 0 (0% / 0%) | 4 (15% / 10%) | 0 (0% / 0%) | 16 (62% / 77%) |
| 15_L30 | 16 | 1 (6% / 4%) | 0 (0% / 0%) | 1 (6% / 6%) | 1 (6% / 2%) | 2 (13% / 5%) | 0 (0% / 0%) | 11 (69% / 83%) |

Compound wires: count, fold-count histogram, median ops, median length
11_L04: {"n":20,"folds":{"0":14,"1":4,"2":2},"medOps":5,"medL":16.505219894819223}
11_L15: {"n":17,"folds":{"0":11,"1":5,"2":1},"medOps":5,"medL":18.471135449701002}
11_L30: {"n":12,"folds":{"0":6,"1":4,"2":1,"3":1},"medOps":8,"medL":23.47185220367237}
13_L04: {"n":17,"folds":{"0":7,"1":8,"2":2},"medOps":5,"medL":12.454325726066678}
13_L15: {"n":16,"folds":{"0":6,"1":9,"2":1},"medOps":6,"medL":14.59611917707536}
13_L30: {"n":15,"folds":{"0":5,"1":8,"2":1,"3":1},"medOps":6,"medL":12.454325726066678}
15_L04: {"n":23,"folds":{"0":8,"1":8,"2":4,"3":1,"4":1,"9":1},"medOps":5,"medL":11.236494290593583}
15_L15: {"n":16,"folds":{"0":5,"1":6,"2":2,"3":1,"5":1,"9":1},"medOps":6,"medL":16.33902919212295}
15_L30: {"n":11,"folds":{"0":3,"1":5,"2":1,"8":1,"9":1},"medOps":7,"medL":16.33902919212295}

Whole-card named-shape coverage incl. loops that classify as named (loops excluded above). Open wires with <=1 ops (trivial) share:
11_L04: open wires with ops<=1: 24/54
11_L15: open wires with ops<=1: 9/30
11_L30: open wires with ops<=1: 0/15
13_L04: open wires with ops<=1: 4/28
13_L15: open wires with ops<=1: 2/23
13_L30: open wires with ops<=1: 2/22
15_L04: open wires with ops<=1: 9/45
15_L15: open wires with ops<=1: 3/26
15_L30: open wires with ops<=1: 1/16

### Open-wire former reuse (shape clustering, rotation+mirror+translation, Hausdorff tol)

| pattern/level | open wires with 1..3 ops* | distinct shapes @0.25 | @0.5 | @1.0 |
|---|---|---|---|---|
| 11_L04 | 23 | 23 | 19 | 13 |
| 11_L15 | 14 | 14 | 14 | 10 |
| 11_L30 | 7 | 7 | 7 | 6 |
| 13_L04 | 8 | 8 | 8 | 7 |
| 13_L15 | 7 | 7 | 7 | 6 |
| 13_L30 | 6 | 6 | 6 | 5 |
| 15_L04 | 15 | 15 | 15 | 13 |
| 15_L15 | 7 | 7 | 7 | 6 |
| 15_L30 | 5 | 5 | 5 | 5 |

### 6. Buildability tiers (A structural / B formable / C tiny)

| pattern/level | A n | A mm | A %mm | B n | B mm | B %mm | C n | C mm | C %mm | A+B n | A mm (structural-only jig holds) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 11_L04 | 19 | 357.5 | 60% | 20 | 170.1 | 29% | 28 | 67.6 | 11% | 39 | 357.5 |
| 11_L15 | 11 | 278.9 | 65% | 12 | 130.4 | 30% | 9 | 22.3 | 5% | 23 | 278.9 |
| 11_L30 | 9 | 267.3 | 81% | 6 | 60.2 | 18% | 1 | 3.0 | 1% | 15 | 267.3 |
| 13_L04 | 11 | 260.6 | 60% | 15 | 159.8 | 37% | 4 | 13.1 | 3% | 26 | 260.6 |
| 13_L15 | 10 | 261.4 | 63% | 13 | 145.0 | 35% | 2 | 9.6 | 2% | 23 | 261.4 |
| 13_L30 | 9 | 244.8 | 63% | 12 | 133.6 | 34% | 2 | 9.6 | 2% | 21 | 244.8 |
| 15_L04 | 20 | 266.2 | 52% | 18 | 205.9 | 40% | 13 | 43.6 | 8% | 38 | 266.2 |
| 15_L15 | 11 | 193.6 | 49% | 14 | 184.2 | 47% | 4 | 15.1 | 4% | 25 | 193.6 |
| 15_L30 | 6 | 146.5 | 48% | 11 | 160.4 | 52% | 0 | 0.0 | 0% | 17 | 146.5 |

### 7. Whole-card forming workload estimate

| pattern/level | wires | total ops* (mandrel bends+folds) | wires needing >=1 mandrel op | distinct loop formers @0.25 / @0.5 | distinct open formers (1-3 ops) @0.25 / @0.5 | post sizes used (std set, 15%) | ops* in A+B only |
|---|---|---|---|---|---|---|---|
| 11_L04 | 67 | 192 | 62 | 7 / 4 | 23 / 19 | 12 | 159 |
| 11_L15 | 32 | 133 | 31 | 1 / 1 | 14 / 14 | 12 | 124 |
| 11_L30 | 16 | 95 | 16 | 1 / 1 | 7 / 7 | 12 | 93 |
| 13_L04 | 30 | 146 | 30 | 2 / 2 | 8 / 8 | 12 | 138 |
| 13_L15 | 25 | 139 | 25 | 2 / 2 | 7 / 7 | 12 | 136 |
| 13_L30 | 23 | 136 | 23 | 1 / 1 | 6 / 6 | 12 | 133 |
| 15_L04 | 51 | 213 | 48 | 6 / 5 | 15 / 15 | 12 | 189 |
| 15_L15 | 29 | 149 | 28 | 3 / 2 | 7 / 7 | 12 | 140 |
| 15_L30 | 17 | 121 | 16 | 1 / 1 | 5 / 5 | 12 | 121 |

## Sensitivity of recipe length to the segmentation (total ops, FIT_TOL/MIN_RUN)
Base 0.12/0.8: 11_L04 193, 13_L04 153, 15_L04 220, 11_L30 97, 13_L30 142, 15_L30 130. At 0.25/0.8: 175, 149, 215, 85, 138, 127. At 0.25/1.5: 152, 123, 179, 71, 116, 103.

## Conclusions
Measured:
- Decomposition into arcs and folds works mechanically, but recipes are long: median 2-5 bends per wire, p90 7-14, max 14-33 (hand-drawn organic curves, not geometric primitives). Only 8-25 % of wires at the default level have a single bend; 30-44 % need 4-6 or more. Higher detail level removes short wires (so the share of long recipes rises) but cuts the card total from 150-220 to 95-135 bends.
- Radii are not the obstacle: 90-98 % of in-range arc length is within 15 % of the 12-size post set (72-82 % at 10 %, 100 % at 25 %). Caveat: the set is spaced about 1.3-1.5x, so 15 % tolerance nearly guarantees a hit; the 10 % column is the honest one. Tight arcs (R < 0.5) are 0.4-1 % of arc length; gentle arcs (R > 10) are under 1 % on 11, 8-14 % on 13 and 5-6 % on 15. A greedy fit needs 7-9 custom diameters for 90 % coverage, so the standard set is not tuned to these drawings.
- Closed loops are few (13 / 2 / 6 at default, 1-3 at L30). Distinct wrap-round formers at 0.25 mm: 7 / 2 / 6 default, 1 / 1 / 1 at L30. But at default 10 of 13 (pattern 11) and 4 of 6 (pattern 15) have inside width under 1.2 mm: too small to print a former. Loops are a minor part of the problem.
- Open-wire named shapes do NOT cover the cards: compound is 37-80 % of open wires and 73-92 % of open wire length (51-70 % of wires on 13/15). Named arc/hook/S/V shapes are mostly short stubs. Open wires essentially never repeat shapes: 23 of 23 1-3-bend wires are distinct at 0.25 mm on 11_L04, 5-7 of 5-7 at L30 (clusters only merge at 1 mm tolerance, which is looser than the wire width).
- Tiers: structural wires (tier A) are 48-81 % of wire length with 6-20 wires; A+B is 15-39 wires. Tier C (under 5 mm) is 28 of 67 wires on 11_L04 but 0-4 at L15-L30.

Judgement (assumption-laden):
- A primitive-based toolkit of standard posts is realistic for individual bends but NOT for whole wires: expect roughly 100-200 bend operations per card (95-135 at L30), 20-50 wires each with its own recipe, and no meaningful former sharing for open wires. "Pattern-specific printed formers" would therefore be about 1-7 loop formers plus one per open wire, i.e. a former per wire, which is as much printing as the groove jig. Formers only pay off for closed loops.
- A reasonable target: level L15 or L30 (16-32 wires, 95-150 bends). Level L04 gives 30-67 wires and 150-220 bends: too many.
- Practical design: a pin grid plus standard posts used as bend guides from a printed 1:1 sheet with per-wire recipes (post size, position, sweep, direction), and manual placement; structural-only fixture (tier A, 6-20 wires) for the jig.
- Exporter should compute per wire: ordered primitives (type, start arc-length, length, centre-line radius, signed sweep, fold angle and direction), nearest standard post and its percentage error, flags (too tight, freehand), recipe length, loop shape class with inside width and printability, tier, and a straight-line pre-cut length. Also the 0.28 mm offset for inside radius.
