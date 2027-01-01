<!-- GENERATED FILE: edit docs/templates/README.zh-CN.md.tpl and run `python scripts/render_docs.py`. Numbers are recomputed from public/data on every weekly sync. -->

<div align="center">

<img src="docs/assets/logo.svg" width="96" alt="OpenMathIndex logo">

<h1>OpenMathIndex · 全球多平台开源数学软件图谱</h1>

<p><b>每周自动更新的开源数学软件全景图谱：代数与数论、计算机代数、几何与拓扑、微分方程、数值分析、最优化、概率统计、组合与图论、形式化证明、密码数学与数学 AI</b><br>
108,163 条索引记录 · 13 大平台 · 28 条发现通道 · 14 大数学学科 · 69 个子方向 · 中英双语检索 · 24 个精选专题</p>

<p>
  <a href="https://felixjiashengfu.github.io/open-math-index/"><img alt="在线图谱 108,163 工具" src="https://img.shields.io/badge/%E5%9C%A8%E7%BA%BF%E5%9B%BE%E8%B0%B1-108%2C163%20%E5%B7%A5%E5%85%B7-7c3aed?style=flat-square"></a>
  <a href="#生态全景13-大代码与数学平台"><img alt="平台与通道" src="https://img.shields.io/badge/%E8%A6%86%E7%9B%96%E5%B9%B3%E5%8F%B0-13%20%C2%B7%2028%20%E9%80%9A%E9%81%93-0f766e?style=flat-square"></a>
  <a href="#14-大数学学科"><img alt="学科与子方向" src="https://img.shields.io/badge/%E6%95%B0%E5%AD%A6%E5%AD%A6%E7%A7%91-14%20%C2%B7%2069%20%E5%AD%90%E6%96%B9%E5%90%91-ea580c?style=flat-square"></a>
  <a href="docs/METHODOLOGY_AND_ARCHITECTURE.zh-CN.md"><img alt="21 项数理核验" src="https://img.shields.io/badge/%E6%95%B0%E7%90%86%E6%A0%B8%E9%AA%8C-21%20%E9%A1%B9-15803d?style=flat-square"></a>
  <a href=".github/workflows/ci.yml"><img alt="CI 自动化验证" src="https://img.shields.io/badge/CI-Python%20%2B%20MathJax%20%2B%20Vite-2563eb?style=flat-square"></a>
  <a href="LICENSE"><img alt="MIT 开源协议" src="https://img.shields.io/badge/%E5%8D%8F%E8%AE%AE-MIT-4f46e5?style=flat-square"></a>
</p>

<p><a href="README.md">English</a> · <b>简体中文</b></p>

<p align="center"><a href="https://github.com/FelixJiashengFu/open-math-index#start-of-content" title="打开仓库后，点击右上角的 Star"><img src=".github/star-zh.svg" width="182" height="36" alt="在 GitHub 点星 · open-math-index"></a></p>

<p>
  <a href="https://felixjiashengfu.github.io/open-math-index/"><strong>▶ 在线网页图谱</strong></a> ·
  <a href="#项目简介">项目简介</a> ·
  <a href="#生态全景13-大代码与数学平台">生态全景</a> ·
  <a href="#14-大数学学科">学科分类</a> ·
  <a href="#数理模型与核心算法">数理与方法论</a> ·
  <a href="#系统架构与每周自动同步">架构与流水线</a> ·
  <a href="#快速开始与编程调用">快速开始</a> ·
  <a href="#自动化校验ci-与开源协议">校验与协议</a>
</p>

<img src="docs/assets/hero-preview.zh.svg" width="920" alt="各学科的收录量和学科交集。条形图列出 14 个学科的数量与占比，热图显示每对学科共有的条目数。">

<sub>图 A 的占比以全库 108,163 条记录为分母，同一条记录可归入多个学科。图 B 的行列沿用图 A 的学科编号，斜线表示同一学科。</sub>

</div>

---

## 项目简介

大量核心数学软件并不挂在 GitHub 的 `mathematics` 话题下，很多甚至根本不在 GitHub 上：

- **形式化证明档案库**：Isabelle 形式证明档案库 (AFP)、Lean Reservoir 包索引与 Rocq (Coq) opam 仓库收录了数千个经评审或有版本管理的证明库。
- **计算机代数生态**：GAP 程序包与 Macaulay2 程序包随系统分发，`PARI/GP`、`GMP`、`MPFR`、`CoCoA`、`Giac` 等从各自官网发布。
- **swMATH 与 Netlib**：zbMATH Open 收录数学文献中引用的软件；Netlib 保存 ACM TOMS 算法集 (CALGO) 和经典 Fortran 库（`SLATEC`、`QUADPACK`、`ODEPACK`、`MINPACK`）。
- **研究机构代码平台**：`CADO-NFS`、`Why3`、`GMP-ECM`、`Flocq`、`Coquelicot`、`Sollya` 在 `gitlab.inria.fr`；`Eigen` 与 `PETSc` 在 GitLab.com；`Gmsh` 在 ONELAB；`graph-tool` 在自建平台。
- **软件包仓库**：PyPI、conda-forge、CRAN 任务视图、Spack、Debian Science、Octave 包与 Julia General 注册表各占相当比例。
- **数据与模型平台**：论文配套代码以 Zenodo DOI 存档，数学推理模型与数据集发布在 Hugging Face。

那些低星标的专业 GitHub 仓库，按星标排序的清单也看不到。

**`OpenMathIndex`** 把以上来源汇成一个去重、每周同步的图谱，提供中英双语简介、结构化检索运算符、200 余组中英数学同义词与位掩码过滤，以及有公开文档的排序公式。

<table>
  <tr>
    <td align="center" width="25%"><h3>108,163</h3><sub>数学软件及相关记录<br>80,973 个 GitHub · 27,190 个 GitHub 之外</sub></td>
    <td align="center" width="25%"><h3>13 × 28</h3><sub>有收录的平台<br>× 发现通道</sub></td>
    <td align="center" width="25%"><h3>41,691</h3><sub>活跃小众宝藏（&lt;60★）<br>来自 G = 0.9027 的长尾</sub></td>
    <td align="center" width="25%"><h3>&lt; 60 ms</h3><sub>CI 预热后检索延迟门槛<br>27.40 MB 列式索引（1.88×）</sub></td>
  </tr>
</table>

| 你想做什么 | 入口 | 能得到什么 |
|---|---|---|
| **交互式浏览并筛选全部 108,163 个工具** | [**在线网页图谱**](https://felixjiashengfu.github.io/open-math-index/)（`src/`） | 支持 `lang:`、`license:`、`platform:`、`stars:>`、`-排除词`；中英同义词（如 定理证明 ↔ theorem proving）；14 大学科、13 个平台；洛伦兹曲线与可靠性分析；CSV/JSON 导出 |
| **阅读 8 章数理与架构说明** | [`docs/METHODOLOGY_AND_ARCHITECTURE.zh-CN.md`](docs/METHODOLOGY_AND_ARCHITECTURE.zh-CN.md) | 从 28 位来源掩码、基尼系数 $`G=0.9027`$ 到 $`s^\star=2{,}153\star`$ 饱和点的推导，附 21 项核验 |
| **在代码中查询紧凑索引** | [`public/data/repos.json`](public/data/repos.json) · [`meta.json`](public/data/meta.json) | 21 列字典/位掩码结构（比键值 JSON 小 `1.88×`），外加 1,098 条人工撰写的 [`desc_zh.json`](public/data/desc_zh.json) 中文简介 |
| **推荐遗漏的数学工具或本地同步** | [提交 Issue](https://github.com/FelixJiashengFu/open-math-index/issues/new?template=submit-repo.yml) · [`scripts/sync_refresh.py`](scripts/sync_refresh.py) | 接受来自 13 个代码平台或注册表的推荐，并支持批量 GraphQL 刷新 |

三项工程保证：

1. **拒绝数学同名词误收**：数学词汇常与无关软件撞名，如 `matrix`（Matrix 聊天服务器）、`prime`（PrimeNG、PrimeFaces）、`sigma`（Sigma 检测规则、sigma.js）、`pi`（Pi-hole、树莓派）、`vector`（矢量图形与向量数据库）、`graph`（GraphQL）、`kernel`（操作系统内核）、`topology`（网络拓扑）以及 `stats`（主页统计卡片）。每个候选都要经过 [`score_math_relevance`](scripts/taxonomy.py) 的负边界守卫，刷题算法合集与通用大模型框架同样会被拒收；可信数学组织、形式化档案库与计算机代数生态优先。单元测试与目录门禁会检查这一点。
2. **每个工具只出现一次**：当 PyPI、conda、CRAN、Spack、Zenodo、swMATH、AFP、Lean 或 Rocq 记录与其他记录共享 GitHub 仓库名、DOI 或专属主页时，`merge_all_platforms.py` 把它并入同一张卡片，来源位、规范化许可证、安装命令与同行评审标记一并保留。全部 108,163 条记录中 **`full_name` 重复数为零**。
3. **数量守恒、输出确定**：平台、语言、许可证三种划分各自精确加总为 $`108{,}163`$；`scripts/gen_visuals.py` 每次运行都生成逐字节相同的 SVG 图。

---

## 找工具与做对比

**[下载当前离线版 ZIP](https://felixjiashengfu.github.io/open-math-index/OpenMathIndex-offline.zip)** · [版本说明](CHANGELOG.md)

### 从一个问题开始

| 想解决的问题 | 可以这样试 |
|---|---|
| 微分方程有哪些数值计算工具？ | 点「交叉探索」，或直接打开[微分方程与数值分析的交集](https://felixjiashengfu.github.io/open-math-index/?q=domain%3Adifferential-equations+domain%3Anumerical-analysis&ui=zh)。选择任意两个领域，预览代表工具后进入列表。 |
| 怎样传播测量误差，或找出最重要的模型参数？ | 打开[测量不确定度与灵敏度](https://felixjiashengfu.github.io/open-math-index/?tab=collections&set=uncertainty&ui=zh)，点「对比本组」，再用「仅看差异」隐藏相同字段。 |
| 哪些 Python 线性代数库列出了许可信息？ | 试试 [`topic:linear-algebra lang:Python has:license`](https://felixjiashengfu.github.io/open-math-index/?q=topic%3Alinear-algebra+lang%3APython+has%3Alicense&ui=zh)。点击单个条件即可移除它。 |
| 换电脑后怎样保留笔记？ | 在「收藏」中点「备份收藏（含笔记）」。在另一台设备导入这个私人 JSON 文件，先预览新增数量，再确认合并。笔记冲突时保留本机内容。 |

<div align="center">
<img src="docs/assets/field-map.zh.png" width="940" alt="交叉领域地图展示微分方程与数值分析的共同工具数、交集占并集的比例和示例。">
</div>

截图采用 2026-12-17 的目录快照。地图统计分页前的全部匹配项。手机上可先选领域 A，再展开按交集大小排序的列表选择领域 B。查看交集时会保留当前关键词和其他筛选条件。

**检索与筛选。** 按 **Ctrl/⌘ + K**，输入 `lang:` 或 `domain:`，用方向键和回车选择建议。`"linear algebra"` 要求完整短语出现在同一字段中。`name:numpy` 限定名称，`source:swmath` 限定收录来源，`-lang:java` 排除一种语言。还可以用 `has:zh`、`has:release`、`has:license`、`has:homepage`、`has:topics` 和 `has:install` 检查信息是否齐全。

侧栏数字表示保留其他条件、切换这一项后能得到多少结果。可搜索全部 449 种语言标注和 88 种许可标注。遇到空结果时，如果放宽一个筛选就能找到匹配项，页面会给出可恢复的数量。

**对比与分享。** 24 个双语专题收录 96 个工具，可按任务或项目名搜索，例如[反问题与图像重建](https://felixjiashengfu.github.io/open-math-index/?tab=collections&set=inverse-imaging&ui=zh)和[从数据发现方程](https://felixjiashengfu.github.io/open-math-index/?tab=collections&set=equation-discovery&ui=zh)。可以跨专题和检索结果选择最多四项对比。网页上的「复制链接」支持查询、工具详情、专题和对比。接收者看到的内容取决于打开链接时的目录快照。使用前请核对上游项目的现行版本和许可。

**指标与隐私。** `stars:>=500`、`likes:>=20` 和 `citations:>10` 分别限定星标、点赞和论文引用次数。导出文件的 `metric` 标明适用的指标，其余指标在 CSV 中留空、在 JSON 中设为 `null`。普通工具导出和分享链接不含笔记。单独生成的收藏备份含明文笔记、搜索条件和收藏列表，请妥善保管。

## 生态全景（13 大代码与数学平台）

<div align="center">
<img src="docs/assets/ecosystem-panorama.zh.svg" width="920" alt="各平台收录量（对数刻度），以及最常见的十种语言和许可证标注。25.1% 的条目来自 GitHub 之外。">
</div>

<!-- oci:sort-rows col=4 -->

| # | 平台 ID | 集成来源与覆盖范围 | 工具数 | 占比 |
|---:|---|---|---:|---:|
| 0 | `github` | 463 个严格话题、97 条 README 查询、207 个数学组织、14 个 awesome 清单、JOSS、arXiv 代码链接、crates.io、npm、800 个人工种子 | **80,973** | 74.9% |
| 1 | `swmath` | zbMATH Open 中的 swMATH：数学文献引用的软件，按 MSC 2020 分类 | **16,146** | 14.9% |
| 2 | `conda-pypi` | 经 ecosyste.ms 汇总的 PyPI、conda-forge、CRAN 任务视图、Spack 与 Debian Science 软件包 | **5,273** | 4.9% |
| 3 | `sourceforge` | 经典开源数学工具（`Maxima`、`REDUCE`、`lp_solve`、`msieve`、`MatCont`、`JAGS`、`gnuplot`） | **1,142** | 1.1% |
| 4 | `zenodo` | Zenodo 上带 DOI 的科研软件存档 | **1,090** | 1.0% |
| 5 | `formal-libs` | Isabelle 形式证明档案库 (AFP)、Lean Reservoir 与 Rocq/Coq opam 仓库 | **776** | 0.7% |
| 6 | `journals` | 经 OpenAlex 收录的软件论文（`ACM TOMS`、`Mathematical Programming Computation`、`Journal of Statistical Software`、`Journal of Software for Algebra and Geometry`）。可选：需要 `OPENALEX_API_KEY` | **711** | 0.7% |
| 7 | `huggingface` | 数学推理与定理证明模型、数学数据集（`MATH`、`GSM8K`、`miniF2F`、`NuminaMath`）与 Spaces | **624** | 0.6% |
| 8 | `netlib` | Netlib 与 ACM TOMS 算法集 (CALGO)：经评审的数值算法与经典 Fortran 库 | **583** | 0.5% |
| 9 | `cas-packages` | GAP 程序包发行版与 Macaulay2 程序包（含认证包标记） | **314** | 0.3% |
| 10 | `julia-matlab` | Julia General 注册表、Octave 包与 MATLAB File Exchange | **262** | 0.2% |
| 11 | `gitlab` | GitLab.com、Framagit、Codeberg 与研究机构代码平台：`gitlab.inria.fr`、PLMlab (CNRS)、斯特拉斯堡、马普所马格德堡、KDE、ONELAB、DUNE（`Eigen`、`PETSc`、`CADO-NFS`、`Why3`、`Gmsh`） | **213** | 0.2% |
| 12 | `academic-web` | 研究所官网与数学数据库（`GMP`、`MPFR`、`PARI/GP`、`nauty`、`Mizar`、`TPTP`、`MIPLIB`、`OEIS`、`DLMF`） | **56** | 0.1% |

<!-- /oci:sort-rows -->

---

## 14 大数学学科

每条记录带有 14 位学科掩码（`domMask`）和指向 69 个子方向的索引列表（`subIdxs`）。全部 108,163 条记录共有 **148,117** 次学科归属，平均 **每个工具 1.369 个学科**。香农熵 $`H = 3.573\text{ bits}`$，为 $`\log_2 14`$ 的 **93.8%**：

<!-- oci:sort-rows col=5 -->

| # | 学科 ID | 中英文范围 | 子方向 | 收录工具 | 代表性旗舰 |
|---:|---|---|---:|---:|---|
| 1 | `probability-statistics` | 概率论与数理统计 · Probability & Statistics | 6 | **23,083** | `Stan`、`PyMC`、`statsmodels`、`R`、`lme4`、`emcee`、`GPyTorch` |
| 2 | `numerical-analysis` | 数值分析与科学计算 · Numerical Analysis & Scientific Computing | 5 | **17,347** | `NumPy`、`SciPy`、`LAPACK`、`OpenBLAS`、`Eigen`、`PETSc`、`SuiteSparse` |
| 3 | `general-education` | 通用数学、教育与可视化 · General Math, Education & Visualization | 6 | **16,704** | `manim`、`GeoGebra`、`MathJax`、`KaTeX`、`Mathigon`、awesome 清单 |
| 4 | `optimization-or` | 最优化与运筹学 · Optimization & Operations Research | 6 | **16,640** | `CVXPY`、`JuMP`、`OR-Tools`、`HiGHS`、`SCIP`、`Ipopt`、`Pyomo` |
| 5 | `applied-modeling` | 应用数学与数学建模 · Applied Mathematics & Modeling | 6 | **13,943** | `QuantLib`、`python-control`、`Gambit`、`Covasim`、`COPASI`、`PyPortfolioOpt` |
| 6 | `logic-formal` | 数理逻辑与形式化数学 · Logic & Formalized Mathematics | 4 | **11,737** | `Lean 4`、`Mathlib`、`Rocq`、`Isabelle/AFP`、`Agda`、`Z3`、`cvc5` |
| 7 | `differential-equations` | 微分方程与动力系统 · Differential Equations & Dynamical Systems | 5 | **9,442** | `DifferentialEquations.jl`、`SUNDIALS`、`FEniCSx`、`deal.II`、`Dedalus`、`DynamicalSystems.jl` |
| 8 | `algebra-number-theory` | 代数与数论 · Algebra & Number Theory | 5 | **8,070** | `GAP`、`FLINT`、`PARI/GP`、`Hecke.jl`、`LMFDB`、`fplll`、`galois` |
| 9 | `discrete-combinatorics` | 离散数学、组合与图论 · Discrete Mathematics, Combinatorics & Graphs | 4 | **7,807** | `NetworkX`、`igraph`、`nauty`、`Graphs.jl`、`Kissat`、`OEIS` |
| 10 | `analysis` | 分析学 · Analysis | 4 | **6,919** | `FFTW`、`mpmath`、`Boost.Math`、`PyWavelets`、`Chebfun`、`FINUFFT` |
| 11 | `geometry-topology` | 几何与拓扑 · Geometry & Topology | 6 | **6,223** | `CGAL`、`GUDHI`、`SnapPy`、`Regina`、`polymake`、`libigl`、`geomstats` |
| 12 | `computer-algebra` | 计算机代数与符号计算 · Computer Algebra & Symbolic Computation | 4 | **5,088** | `SymPy`、`SageMath`、`Singular`、`Macaulay2`、`OSCAR`、`Maxima`、`msolve` |
| 13 | `coding-crypto` | 编码、信息论与密码数学 · Coding, Information & Cryptographic Mathematics | 3 | **3,025** | `AFF3CT`、`Microsoft SEAL`、`OpenFHE`、`arkworks`、`lattice-estimator`、`dit` |
| 14 | `ai4math` | 数学 AI 与智能推理 · AI for Mathematics & Reasoning | 5 | **2,089** | `LeanDojo`、`DeepSeek-Prover`、`MATH`、`miniF2F`、`PySR`、`AlphaGeometry` |

<!-- /oci:sort-rows -->

---

## 数理模型与核心算法

> **完整方法论**：[**`docs/METHODOLOGY_AND_ARCHITECTURE.zh-CN.md`**](docs/METHODOLOGY_AND_ARCHITECTURE.zh-CN.md)（[English](docs/METHODOLOGY_AND_ARCHITECTURE.md)）推导了全部排序公式、同名陷阱守卫、去重规则与前端检索复杂度上界，并由 [`scripts/verify_methodology.py`](scripts/verify_methodology.py) 的 **21 项自动核验**支撑。

<div align="center">
<img src="docs/assets/analytics-math-panels.zh.svg" width="920" alt="GitHub 星标集中度（基尼系数 0.9027）、来源数量、影响力与活跃度得分。前 1% 的 GitHub 仓库占全部星标的 53.7%。">
</div>

### 1. 归一化综合质量评分（`compute_quality_and_flags`）

13 个平台的热度信号各不相同，统一映射到有界评分 $`Q(r) \in [1.0, 100.0]`$，由以下几项组成：

- 按平台校准的影响力 $`I_p`$
- 随时间指数衰减的维护活跃度 $`R(\Delta t)`$
- 工程规范度 $`H_{\mathrm{hyg}} \in [0, 20]`$
- 来源可信度 $`P_{\mathrm{prov}} \in [0, 13]`$
- 已归档仓库固定扣 `18` 分

```math
Q(r) = \operatorname{clip}_{[1,100]}\!\Bigl(I_p(s, d) + 22\,e^{-\Delta t/365} + H_{\mathrm{hyg}}(r) + \min\!\bigl(13, \tfrac{1}{10}S_{\mathrm{rel}}\bigr) - 18\,\mathbf{1}_{\mathrm{arch}}\Bigr).
```

GitHub 影响力在 $`s^{\star} = 10^{45/13.5} - 1 \approx 2{,}153.43`$ 星处饱和，$`I_{\mathrm{GH}}(s) = \min(45,\, 13.5\log_{10}(s+1))`$；活跃度每 $`t_{1/2} = 365\ln 2 \approx 253.00`$ 天减半。经评审的 AFP 条目、认证的 Macaulay2 包、已接收的 GAP 包、ACM TOMS 算法，以及被至少三篇论文引用的 swMATH 软件，均记为同行评审。

### 2. 星标集中度（基尼系数 $`G`$）与小众宝藏识别

把全部 $`N = 80{,}973`$ 个 GitHub 数学仓库按星标排序，基尼系数显示出极强的偏斜：

```math
G = \frac{\sum_{i=1}^{N}(2i - N - 1)\,s_{(i)}}{N\sum_{i=1}^{N} s_{(i)}} = 0.9027 \qquad (\text{top }1\% = 53.7\%\text{ of stars},\;\; s < 60\text{ accounts for }88.6\%).
```

只按星标排序会埋没专业研究代码。OpenMathIndex 用下面的规则找出 **41,691 个活跃小众宝藏**（占全库 `38.5%`）：

```math
\mathrm{IsNicheGem}(r) \iff \neg\mathrm{archived} \;\land\; s < 60 \;\land\; (\Delta t \le 365 \lor \mathrm{has\_release}) \;\land\; S_{\mathrm{rel}} \ge 35.
```

### 3. 通道重叠（捕获-再捕获）

每条记录带有 28 位来源掩码 $`\sigma_i`$：

- **94,553 条（`87.4%`）** 只被一个通道发现（$`\operatorname{popcount}(\sigma_i)=1`$）。
- **13,610 条（`12.6%`）** 被 2 至 10 个独立通道交叉确认：2 个通道 `10,739` 条、3 个通道 `1,944` 条、4 个及以上 `927` 条。

---

## 系统架构与每周自动同步

<div align="center">
<img src="docs/assets/architecture-pipeline.zh.svg" width="920" alt="每周数据流：13 个平台的数据经去重、分类与校验，生成目录、元数据、中文简介与更新日志。">
</div>

| 路径 | 作用与内容 |
|---|---|
| [`scripts/taxonomy.py`](scripts/taxonomy.py) | 14 大学科、69 个子方向、MSC 2020 映射、13 个平台、28 条来源、同名陷阱守卫、可信数学代码平台与质量评分 |
| [`scripts/crawl_github_math.py`](scripts/crawl_github_math.py) | GitHub 爬虫：按创建日期分片的话题检索、README 查询、组织、awesome 清单、JOSS、arXiv 代码链接、crates/npm，以及外部爬虫发现的链接 |
| [`scripts/crawl_science_ai.py`](scripts/crawl_science_ai.py) · [`crawl_forges_pkgs.py`](scripts/crawl_forges_pkgs.py) · [`crawl_ecosystems_ext.py`](scripts/crawl_ecosystems_ext.py) | swMATH、Isabelle AFP、Lean Reservoir、Rocq opam、GAP、Macaulay2、ACM TOMS、Zenodo、Hugging Face、OpenAlex；GitLab、Codeberg 与研究机构代码平台、SourceForge；PyPI、conda、CRAN 任务视图、Octave、Spack、Debian Science、Julia 与 MATLAB |
| [`scripts/merge_all_platforms.py`](scripts/merge_all_platforms.py) · [`normalizers.py`](scripts/normalizers.py) | 跨平台仓库名/DOI/主页去重，SPDX/语言/URL 规范化，生成 21 列 JSON |
| [`scripts/verify_catalog.py`](scripts/verify_catalog.py) · [`verify_methodology.py`](scripts/verify_methodology.py) | 结构、规范度与基准门禁，以及 21 项数学、守恒与实证核验 |
| [`scripts/gen_visuals.py`](scripts/gen_visuals.py) · [`render_social_preview.py`](scripts/render_social_preview.py) · [`render_docs.py`](scripts/render_docs.py) · [`check_math.mjs`](scripts/check_math.mjs) | 确定性中英文 SVG 图（`docs/assets/`）、分享预览 PNG、从模板渲染 README、MathJax 与链接检查 |
| [`data/`](data/) · [`public/data/`](public/data/) | 800 个 GitHub 种子、109 个非 GitHub 种子、463 个严格话题、`repos.json`（`27.40 MB`）、`meta.json`、`desc_zh.json`（`1,098` 条人工中文简介） |
| [`src/`](src/) | React 19 + TypeScript + Tailwind v4 网页图谱（数学符号马赛克首屏、洞察视图、洛伦兹曲线与许可证分析、结构化与中英同义词检索）；WebGL2 玻璃控件来自 [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass)（MIT，见 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)） |
| [`.github/workflows/`](.github/workflows/) | [`ci.yml`](.github/workflows/ci.yml)（Python、MathJax、SVG 与 Vite 校验）和 [`weekly-sync.yml`](.github/workflows/weekly-sync.yml)（每周一 `03:00 UTC` 同步并部署 Pages） |

---

## 快速开始与编程调用

### 本地运行网页图谱

```bash
git clone https://github.com/FelixJiashengFu/open-math-index.git
cd open-math-index
npm ci
npm run dev      # 本地 Vite 开发服务器
npm run build    # 生产构建 -> dist/
```

### 单文件离线版

每次 Pages 部署都会同时生成同一快照的离线 ZIP，解压后打开 `OpenMathIndex-offline.html`。本地安装依赖后运行 `npm run offline`，双击 `.cache/open-math-index-offline.html` 即可断网检索。这份快照内嵌完整目录和界面。访问外部项目需要网络，离线版隐藏了分享链接按钮。浏览器可能限制本地文件保存收藏。使用 Node.js 和 Python 3 运行 `npm run build:pages` 可在 `dist/` 中复现站点和离线 ZIP。

每周同步会从目录中选取前 200 条未归档记录供网页预览。首页加载完整目录时只展示少量预览，带查询条件的链接跳过预览。运行 `npm test` 验证构建、加载、搜索与本地收藏，运行 `python scripts/check_collections.py --strict` 核对专题中的所有项目。

### 完整多平台爬取（需 `gh auth login` 或 `GITHUB_TOKEN`）

```bash
python3 -u scripts/crawl_science_ai.py --mode full        # swMATH、AFP、Lean、Rocq、GAP、Macaulay2、TOMS、Zenodo、HF ...
python3 -u scripts/crawl_forges_pkgs.py --mode full       # GitLab、Codeberg、研究机构代码平台、SourceForge
python3 -u scripts/crawl_ecosystems_ext.py --mode full    # PyPI、conda、CRAN、Octave、Spack、Debian、Julia、MATLAB
python3 -u scripts/crawl_github_math.py --mode full       # GitHub 各通道 + 外部链接
python3 -u scripts/merge_all_platforms.py --mode full --reclassify
python3 scripts/verify_catalog.py && python3 scripts/verify_methodology.py
python3 scripts/gen_visuals.py && python3 scripts/render_docs.py
```

可选环境变量：`OPENALEX_API_KEY` 启用期刊连接器；`ZENODO_TOKEN` 提高 Zenodo 每页条数；`CRAWLER_USER_AGENT` 覆盖默认的通用爬虫 UA。

### 用 Python 直接读取 `public/data/repos.json`

```python
import json

meta = json.load(open("public/data/meta.json", encoding="utf-8"))
raw = json.load(open("public/data/repos.json", encoding="utf-8"))
fields = raw["fields"]  # 21 个紧凑列

logic_bit = 1 << next(i for i, d in enumerate(meta["domains"]) if d["id"] == "logic-formal")
provers = sorted(
    (dict(zip(fields, row)) for row in raw["rows"] if row[10] & logic_bit),
    key=lambda r: -r["quality"],
)
print(f"数理逻辑/形式化证明工具 {len(provers)} 个；第一名：{provers[0]['fullName']}（Q={provers[0]['quality']}）")
```

---

## 自动化校验、CI 与开源协议

```bash
# 1. Python 分类、陷阱守卫、连接器、去重与种子单元测试
python3 -m unittest discover -s scripts/tests -v

# 2. 目录完整性与跨平台基准门禁
python3 scripts/verify_catalog.py

# 3. 21 项数学、守恒、基尼系数与种子召回核验
python3 scripts/verify_methodology.py

# 3b. 本 README 中的所有数字都由 docs/templates/*.tpl + public/data 渲染
python3 scripts/render_docs.py --check

# 4. 确定性 SVG 生成与 MathJax/链接检查
python3 scripts/gen_visuals.py
(cd scripts && npm ci) && node scripts/check_math.mjs README.md README.zh-CN.md docs/METHODOLOGY_AND_ARCHITECTURE.md docs/METHODOLOGY_AND_ARCHITECTURE.zh-CN.md

# 5. TypeScript 构建与前端检索延迟基准（单次查询 < 60 ms）
npm run build && node scripts/verify_frontend.mjs
```

* **开源协议**：[MIT License](LICENSE)。目录条目链接到各上游项目，上游项目保留各自的许可证。
* **作者**：**Fe**（[@FelixJiashengFu](https://github.com/FelixJiashengFu)）· 姊妹项目 [OpenChemIndex](https://github.com/FelixJiashengFu/open-chem-index) 与 [OpenPhysIndex](https://github.com/FelixJiashengFu/open-phys-index)。
