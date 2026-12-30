# 方法论、数理基础与系统架构

[English](METHODOLOGY_AND_ARCHITECTURE.md) · **简体中文** · [← 返回 README](../README.zh-CN.md)

OpenMathIndex 是一个确定性的数学软件发现、去重与检索系统，覆盖 **13 个托管平台**、**{{sources_n}} 条发现通道**、**{{domains_n}} 大数学学科**与 **{{subs_n}} 个子方向**。排序不依赖 GitHub 原始星标数，也不依赖单一话题检索。[`public/data/repos.json`](../public/data/repos.json) 中的每条记录都通过了 [`scripts/`](../scripts/) 与 [`src/`](../src/) 实现的统计、位掩码与去重不变量。

下文所有公式、阈值与实测数据都由 [`scripts/verify_methodology.py`](../scripts/verify_methodology.py) 的 **21 项自动核验**检查；[`scripts/check_math.mjs`](../scripts/check_math.mjs) 用 MathJax 解析每一个数学表达式。

---

## 目录

1. [发现拓扑与 {{sources_n}} 通道捕获-再捕获](#1-发现拓扑与-{{sources_n}}-通道捕获-再捕获)
2. [抗同名词的相关度评分（`score_math_relevance`）](#2-抗同名词的相关度评分score_math_relevance)
3. [多标签位掩码分类、香农熵与学科交叉（`classify_repo`）](#3-多标签位掩码分类香农熵与学科交叉classify_repo)
4. [归一化质量评分、对数饱和与指数衰减（`compute_quality_and_flags`）](#4-归一化质量评分对数饱和与指数衰减compute_quality_and_flags)
5. [星标长尾集中度（洛伦兹曲线、基尼系数）与小众宝藏](#5-星标长尾集中度洛伦兹曲线基尼系数与小众宝藏)
6. [规范身份与跨平台去重（`merge_all_platforms`）](#6-规范身份与跨平台去重merge_all_platforms)
7. [列式位掩码编码与前端检索（`loadCatalog.ts`、`searchEngine.ts`）](#7-列式位掩码编码与前端检索loadcatalogtssearchenginets)
8. [容错的每周自动化与「理论 ↔ 代码 ↔ 核验」对照表](#8-容错的每周自动化与理论--代码--核验对照表)

---

## 1. 发现拓扑与 {{sources_n}} 通道捕获-再捕获

数学软件分散在多类托管平台上：

- 通用代码平台：`github`、`gitlab`、`sourceforge`
- `gitlab.inria.fr`、PLMlab (CNRS)、KDE、ONELAB、DUNE、Framagit、Codeberg 等研究机构与社区代码平台（归入 `gitlab`）
- 以文献为依据的软件索引 `swmath`（zbMATH Open，按 MSC 2020 分类）
- 形式化证明档案库：Isabelle AFP、Lean Reservoir 与 Rocq opam 仓库（`formal-libs`）
- 计算机代数程序包生态：GAP 与 Macaulay2（`cas-packages`）
- 经评审的数值算法：Netlib 与 ACM TOMS 算法集（`netlib`）
- 编程语言软件包仓库：`conda-pypi`（PyPI、conda-forge、CRAN 任务视图、Spack、Debian Science）与 `julia-matlab`
- 存档与 AI 平台：`zenodo`、`huggingface`
- 同行评审软件期刊：`journals`
- 研究所官网与数学数据库：`academic-web`

每条已核验记录 $`r_i \in \mathcal{C}`$ 都带有 {{sources_n}} 位来源掩码 $`\sigma_i \in [1, 2^{ {{sources_n}} }-1]`$，各位记录哪些发现通道 $`s \in \mathcal{S}`$（`len(SOURCES) == {{sources_n}}`）找到了它：

```math
\sigma_i = \sum_{k=0}^{|\mathcal{S}|-1} \mathbf{1}_{\{s_k \text{ recalled } r_i\}}\,2^k,
\qquad
c_i = \operatorname{popcount}(\sigma_i) \ge 1.
```

当前目录共有 **{{total}}** 个已核验工具：GitHub 上 **{{gh}}** 个，GitHub 之外 **{{non_gh}}** 个。捕获-再捕获重数 $`c_i`$ 衡量各通道的互补程度：

- **{{ch1}} 个工具（`{{ch1_pct}}%`）** 只被单一通道发现（$`c_i = 1`$），少了这个通道就会漏掉。例如只在 AFP 中的证明开发、ACM TOMS 算法、GAP 与 Macaulay2 程序包，以及只被 swMATH 收录的研究代码。
- **{{ch_multi}} 个工具（`{{ch_multi_pct}}%`）** 被两个或更多通道确认：$`c_i=2`$ 的 {{ch2}} 个，$`c_i=3`$ 的 {{ch3}} 个，$`c_i \ge 4`$ 的 {{ch4p}} 个。

外部爬虫找到的 GitHub 链接还会回流给 GitHub 爬虫（`channel_external_links`）。因此被 swMATH、Lean Reservoir、PyPI 或 Zenodo 链接的 GitHub 仓库，会在其规范卡片上保留这些来源位。

---

## 2. 抗同名词的相关度评分（`score_math_relevance`）

数学词汇经常与无关软件撞名：

- `matrix` 聊天服务器（Matrix/Element）、LED 点阵与"数字雨"特效
- `prime` UI 组件库（PrimeNG、PrimeFaces）与 `pi` 项目（Pi-hole、树莓派）
- `sigma` 检测规则与图可视化库、`lean` 精益管理与"六西格玛"
- `stats` 主页统计卡片、体育看板与网站流量分析
- 图片、打包与 SEO 的 `optimization`；图形、数据库、GraphQL、操作系统与网络里的 `vector`、`graph`、`kernel`、`topology`
- 游戏向量数学、玩具计算器与刷题算法合集

[`score_math_relevance`](../scripts/taxonomy.py) 累加几类证据：

- 种子直通（`120` 分）与 fork 扣分（`-50` 分）
- 负边界谓词（`TRAP_RE` 加上游戏、计算器、统计产品、非数学优化、Matrix 协议、精益管理与刷题合集等上下文守卫）。推翻守卫需要至少两个不同的强数学术语，或一个具体的严格数学话题。
- 数学专用登记库（AFP、Lean、Rocq、GAP/Macaulay2、Netlib）加 `35` 分，swMATH 与研究所官网加 `30` 分；托管在可信数学平台（`TRUSTED_MATH_HOSTS`：PLMlab、`pari.math.u-bordeaux.fr`、`isa-afp.org`……）上的仓库再加 `25` 分
- 每个严格数学话题加 `30` 分（上限 `60`），每个不同的强数学术语加 `15` 分（上限 `45`），另有 MSC 与 arXiv `math.*` 话题提示
- 被数学或统计类 CRAN 任务视图收录视为人工证据（加 `15` 分），并按视图归入对应子方向
- 通用软件包仓库对上传几乎不设门槛，因此独立的 npm、PyPI、crates.io、NuGet、Hackage、RubyGems、Maven 或 Go 包还须有使用证据：仓库至少 10 星，或下载量达到下限（npm 每月 500 次、PyPI 每月 300 次，crates.io、NuGet、RubyGems 累计 5,000 次，Hackage 累计 500 次）。名称占位包（"security holding package"）与教程练习包直接排除。
- 不足 2 星（通常只有作者本人的星）的 GitHub 仓库，也须有通道为其背书：种子、数学组织、JOSS、awesome 列表、arXiv、精确 README 检索，或人工登记库（swMATH、形式化档案库、计算机代数包、Netlib、Zenodo、OpenAlex、CRAN、Julia、conda-forge、Spack、Debian、MATLAB）。仅有话题标签，或只登记在 PyPI、npm、crates.io、Hugging Face 这类接受任意上传的仓库，都不够。话题检索对最大的几个话题也采用同样的星标下限。

```math
S_{\mathrm{rel}}(r) = \sum_{s \in \sigma(r)} w_s + w_{\mathrm{org}}\mathbf{1}_{\mathrm{org}} + w_{\mathrm{host}}\mathbf{1}_{\mathrm{trusted\ host}} + w_{\mathrm{topic}}\bigl(\lvert T \cap T_{\mathrm{strict}}\rvert\bigr) + w_{\mathrm{math}}\bigl(\lvert U_{\mathrm{math}}\rvert\bigr) + w_{\mathrm{meta}}(r).
```

`FORBIDDEN_TRAPS` 中的每个仓库都必须不在目录里，包括 `matrix-org/synapse`、`element-hq/element-web`、`primefaces/primeng`、`SigmaHQ/sigma`、`jacomyal/sigma.js`、`pi-hole/pi-hole`、`anuraghazra/github-readme-stats` 与 `TheAlgorithms/Python`。单元测试（[`test_taxonomy.py`](../scripts/tests/test_taxonomy.py)）与目录门禁（[`verify_catalog.py`](../scripts/verify_catalog.py)，以及 [`verify_methodology.py`](../scripts/verify_methodology.py) 第 14 项）负责保证这一点。

---

## 3. 多标签位掩码分类、香农熵与学科交叉（`classify_repo`）

数学工具经常跨越学科边界。例如 `sagemath/sage` 同属 `computer-algebra`、`algebra-number-theory` 与 `geometry-topology`，`lululxvi/deepxde` 同属 `ai4math` 与 `differential-equations`。OpenMathIndex 用 {{domains_n}} 位掩码 $`m_i^{\mathrm{dom}}`$ 加主学科索引 $`d_i^{\star}`$ 表示学科归属，二者满足成员不变量：

```math
m_i^{\mathrm{dom}} = \sum_{d \in D_i} 2^d \neq 0,
\qquad
\bigl(m_i^{\mathrm{dom}} \mathbin{\&} 2^{d_i^\star}\bigr) \neq 0.
```

全部 **{{total}}** 条记录与 **{{subs_n}} 个子方向**中，学科归属总数为 $`\sum_{d} N_d = {{dom_assign_tex}}`$，即平均每个工具 **{{avg_doms}}** 个学科。记学科占比 $`p_d = N_d / \sum_{k} N_k`$，香农熵为：

```math
H(D) = -\sum_{d} p_d \log_2 p_d = {{entropy}}\text{ bits}
\qquad
\left(\frac{H(D)}{\log_2 {{domains_n}}} = {{entropy_pct}}\%\text{ of maximum uniformity}\right).
```

归一化熵达到 $`{{entropy_pct}}\%`$，说明各学科覆盖均衡：从代数、数论与计算机代数，到几何、拓扑、分析、微分方程、数值分析、最优化、概率统计、组合与图论、逻辑与形式化证明、编码与密码、应用建模、数学 AI，再到教育与可视化。

---

## 4. 归一化质量评分、对数饱和与指数衰减（`compute_quality_and_flags`）

AFP 条目、swMATH 记录、ACM TOMS 算法、Zenodo DOI、Hugging Face 模型与 GitHub 旗舰库积累的热度信号差别很大。[`compute_quality_and_flags`](../scripts/taxonomy.py) 把它们统一映射到有界评分 $`Q(r) \in [1.0, 100.0]`$：

```math
Q(r) = \operatorname{clip}_{[1,100]}\!\Bigl(I_p(s, d) + R(\Delta t) + H_{\mathrm{hyg}}(r) + P_{\mathrm{prov}}(r) - 18\,\mathbf{1}_{\mathrm{archived}}\Bigr).
```

### 4.1 按平台压缩的影响力 $`I_p(s, d) \in [0, 45]`$

对有 $`s \ge 0`$ 颗星的 GitHub 仓库，影响力按对数增长，在 $`45.0`$ 分处饱和：

```math
I_{\mathrm{GH}}(s) = \min\!\bigl(45.0,\; 13.5\log_{10}(s + 1)\bigr),
\qquad
s^{\star} = 10^{45/13.5} - 1 \approx 2{,}153.43\text{ stars}.
```

超过饱和点 $`s^{\star} \approx 2{,}153`$ 星后，更多星标不再增加影响力分，这样超高人气仓库不会淹没 $`200\text{–}2{,}000`$ 星的学科关键代码。其他平台把星标或点赞与对数下载量（$`\log_{10}(d+1)`$）结合，并设有人工登记库保底分：种子 `26–28` 分，形式化档案库、计算机代数包、Netlib 与研究所官网 `20` 分，Zenodo `16` 分。swMATH 的 $`d`$ 是引用该软件的 zbMATH Open 文献数，因此 $`I_{\mathrm{swMATH}} = \min(45, \max(20, 15\log_{10}(d+1) + 12))`$。

### 4.2 指数活跃度衰减 $`R(\Delta t) \in [0, 22]`$

维护活跃分随 $`\Delta t \ge 0`$（距最近一次提交或发布的天数）平滑衰减：

```math
R(\Delta t) = 22.0 \exp\!\left(-\frac{\Delta t}{365}\right),
\qquad
t_{1/2} = 365\ln 2 \approx 253.00\text{ days},
\qquad
R(365) = \frac{22}{e} \approx 8.093.
```

### 4.3 工程规范度、来源分与归档扣分

- **规范度 $`H_{\mathrm{hyg}} \in [0, 20]`$**：有正式发布标签（`release_tag`）得 `8` 分，有明确 SPDX 许可证得 `6` 分，描述不少于 15 个字符得 `6` 分。
- **来源分 $`P_{\mathrm{prov}} \in [0, 13]`$**：$`\min(13.0, S_{\mathrm{rel}} / 10.0)`$。
- **归档扣分**：`is_archived` 为真时扣 `18.0` 分，第 4 项核验检查该值是否精确。

全部 {{total}} 条记录的质量分范围为 $`[{{q_min}}, {{q_max}}]`$，中位数 **{{q_median}}**，均值 **{{q_mean}}**。

---

## 5. 星标长尾集中度（洛伦兹曲线、基尼系数）与小众宝藏

把 GitHub 仓库按星标从小到大排列为 $`s_{(1)} \le s_{(2)} \le \dots \le s_{(N)}`$（$`N = {{gh_tex}}`$），基尼系数为：

```math
G = \frac{\sum_{i=1}^{N} (2i - N - 1)\,s_{(i)}}{N \sum_{i=1}^{N} s_{(i)}} = {{gini}}.
```

分布极度偏斜（$`G = {{gini}}`$）：**前 1% 的仓库拥有 {{top1_pct}}% 的星标**，而 **{{lt60_pct}}% 的 GitHub 数学仓库不足 60 星**。因此 OpenMathIndex 设有**小众宝藏**识别（`flags & 4`）：

```math
\begin{aligned}
\mathrm{IsNicheGem}(r) \iff\; & \neg \mathrm{archived} \;\land\; s < 60 \;\land\; \bigl(\Delta t \le 365 \lor \mathrm{has\_release}\bigr) \\
& \land\; \bigl(S_{\mathrm{rel}} \ge 35 \lor \mathrm{curated\ signal}\bigr).
\end{aligned}
```

人工信号指种子、JOSS 论文、数学组织成员身份或 arXiv 代码链接。对 GitHub 之外的记录，活跃窗口放宽到 $`\Delta t \le 540`$ 天；swMATH、形式化档案库、计算机代数包、Netlib 与 Zenodo 等人工登记库视为活跃；下载量须低于 $`d < 50{,}000`$。当前目录中共有 **{{niche}} 个工具（`{{niche_pct}}%`）** 属于活跃小众宝藏。

---

## 6. 规范身份与跨平台去重（`merge_all_platforms`）

[`merge_all_platforms.py`](../scripts/merge_all_platforms.py) 合并各爬虫结果与种子时不会产生重复卡片，它使用两层身份：

1. **GitHub 仓库名**：[`extract_github_slug`](../scripts/normalizers.py) 把任意 GitHub URL（`https://www.github.com/sympy/sympy.git`、`/releases/...`）映射为小写 `owner/repo` 键，并忽略非仓库路径（`topics`、`orgs`、`marketplace`）。PyPI、conda、CRAN、Spack、Zenodo、swMATH、Lean 或 Rocq 记录指向已有仓库时，会并入该 GitHub 记录，其来源位（`src_mask`）、安装命令（`prefer_install_cmd`）、主页与同行评审位（`flags & 8`）一并保留。
2. **DOI、URL 与主页**：其他记录还按以下键去重：
   - 规范化 DOI（[`extract_doi`](../scripts/normalizers.py)）
   - 规范 URL（`https://host/path`）
   - 研究所或项目的专属主页
   - `(platform, id)` 二元组

   [`normalizers.py`](../scripts/normalizers.py) 还会规范 SPDX 许可证（不区分大小写）、语言别名与 URL。因此全部 $`{{total_tex}}`$ 条记录中 **`full_name` 重复数为零**（第 15 项核验）。

---

## 7. 列式位掩码编码与前端检索（`loadCatalog.ts`、`searchEngine.ts`）

浏览器无需后端服务器即可即时筛选全部 {{total}} 条记录。`public/data/repos.json` 把每条记录压成 **{{fields_n}} 元组**：语言（`langIdx`）、许可证（`licIdx`）与主题（`topics`，通过顶层 `topicsVocab` 字典索引）用字典编码，`flags`、`domMask`、`srcMask` 是整数位掩码。在当前目录上实测：

- 列式 `repos.json` 为 **`{{repos_mb}} MB`**，键值对象 JSON 则为 **`{{keyed_mb}} MB`**，压缩比 **{{compression}}×**（体积减少 **{{savings_pct}}%**，gzip 传输约 `{{repos_gz_mb}} MB`）。
- 前端加载（[`hydrateCatalog`](../src/data/catalogHydration.ts)）依次完成：
  - 一次性转小写
  - 把每条记录自身的文本（名称、简介、话题、人工中文简介）按每组至多 32 条打包。含中日韩或其他宽字符的记录单独成组，其余文本在 V8 中保持单字节存储
  - 清洗 URL（`safeHttpUrl`）
  - 缓存掩码展开结果
  - 合并 `public/data/desc_zh.json`（`{{desc_zh_n}}` 条人工中文简介）
- 查询（[`filterAndSortRepos`](../src/data/searchEngine.ts)）解析 `lang:`、`license:`、`platform:`、`domain:`、`stars:>`、`-排除词`、`"精确短语"` 等结构化运算符，展开 200 余组中英数学同义词（定理证明 ↔ theorem proving、凸优化 ↔ convex optimization、拓扑数据分析 ↔ topological data analysis……），再执行按位 `AND` 过滤（`domMask & domBit`、`srcMask & srcBit`）。每个检索词每次查询只编译一次：命中学科、子方向、平台、登记源与语言标签的部分转成位掩码；在通过预筛的文本分组中使用原生 `indexOf` 查找实际匹配。若某个同义词包含另一个更短的同义词，其命中必为子集，直接跳过。多词查询中，一旦同时命中前面所有词的记录少于全库的六分之一，后续检索词就只检查这些记录的文本，不再重扫全部分组。
- 相关度排序（默认排序）给每条命中记录一个分数 $`s = Q + (Q/100)^2 \cdot N + 15 \cdot D`$。其中 $`Q`$ 是 0–100 的质量分；所有检索词都出现在记录自身文本中（而不只是命中标签）时 $`D = 1`$。$`N`$ 是名称证据：名称等于查询时记 60（名称包含整个查询时记 40），名称中每出现一个检索词再加 10，最多计 3 个。计算前先去掉 `pypi:`、`lean:` 这类登记源前缀；不超过 4 个字符的检索词必须位于名称中某个词的开头。仓库名可以随意取，平方项让名称命中只对成熟项目起明显作用：一个 2 星、名为 `computer-algebra-system` 的仓库不会再排在 SymPy 前面。
- [`verify_frontend.mjs`](../scripts/verify_frontend.mjs) 检查多词检索中旗舰工具排在前列，并为每条基准查询与学科过滤计时，任何单次查询达到 60 ms 即判构建失败。

### 跳过不可能命中的文本组

每组记录在内存中构建一个 2 KiB 的[三元组过滤器](../src/data/trigrams.ts)，用 16,384 个二进制位记录连续三个 UTF-16 代码单元的特征。只要检索词中有一个被检查的三元组在该组中缺失，就可以跳过整组。特征碰撞只会增加需要精确核对的候选组。每个检索词最多检查 64 个三元组，不足三个代码单元的词直接进入原有匹配流程。公开目录的文件格式保持不变。

### 联动计数与领域交集

[`facets.ts`](../src/data/facets.ts) 给每组独立筛选分配一个二进制位。切换领域也会清除子方向。需要计算各选项的匹配数量时，先排除同时不满足两组及以上条件的记录。剩余记录仍须通过完整的文本检索，包括排除词和引号短语。满足全部条件的记录进入列表，并计入各组统计。只差一个条件的记录仅计入该组的候选项，这样就能显示其他条件不变时切换每个选项能得到多少结果。

[`fieldOverlap.ts`](../src/data/fieldOverlap.ts) 在打开地图时对分页前的全部匹配项统计领域共现次数。图中两个领域的重叠比例使用雅卡尔指数 $`J(A,B)=|A\cap B|/|A\cup B|`$。并集为空时显示短横线，格子的颜色按交集数量的平方根映射。打开某一对领域会在原查询上增加相应条件。[检索测试](../scripts/test_search.mjs) 会逐对核对地图计数和实际检索结果。

60 ms 门槛用于预热后的检索基准。首次查询、浏览器渲染、联动计数和数据载入可能耗时更长。同一快照中，完整同义词集合相同的查询可复用文本命中位图，缓存最多 32 组，文本位图合计不超过 4 MiB。

---

## 8. 容错的每周自动化与「理论 ↔ 代码 ↔ 核验」对照表

每周一 `03:00 UTC`，[`.github/workflows/weekly-sync.yml`](../.github/workflows/weekly-sync.yml) 依次执行：

1. 备份 `public/data/{meta,repos}.json`。
2. 运行外部爬虫：
   - [`crawl_science_ai.py`](../scripts/crawl_science_ai.py)：swMATH、Isabelle AFP、Lean Reservoir、Rocq opam、GAP、Macaulay2、ACM TOMS、Zenodo、Hugging Face、OpenAlex
   - [`crawl_forges_pkgs.py`](../scripts/crawl_forges_pkgs.py)：GitLab、Codeberg、研究机构代码平台、SourceForge
   - [`crawl_ecosystems_ext.py`](../scripts/crawl_ecosystems_ext.py)：PyPI、conda、CRAN 任务视图、Octave、Spack、Debian、Julia、MATLAB

   每个连接器独立失败；遇到外部故障时保留上一份已核验快照。
3. 运行 [`crawl_github_math.py`](../scripts/crawl_github_math.py)，其中包含外部链接通道。
4. 用 `merge_all_platforms.py` 合并（完整模式加 `--reclassify`）。如果目录规模将跌破上一版的 85%，熔断器会中止同步。
5. 强制通过 `verify_catalog.py` 与 `verify_methodology.py`。
6. 重新生成确定性 SVG 与 README 数字，用 [`render_social_preview.py`](../scripts/render_social_preview.py) 把分享预览 SVG 渲染成 PNG，重建 Vite 应用并部署到 GitHub Pages。

| 概念 / 不变量 | 表达式 / 定义 | 实现 | 自动核验 |
|---|---|---|---|
| 来源位掩码 | $`\sigma_i = \sum_{k} \mathbf{1}_k 2^k`$，$`\operatorname{popcount}(\sigma_i)\ge 1`$ | [`taxonomy.py`](../scripts/taxonomy.py) | [`verify_methodology.py`](../scripts/verify_methodology.py) #10、#18 |
| 同名词守卫 | 负向正则 + 游戏/计算器/统计产品/优化/Matrix/精益/刷题守卫 + 可信平台 | [`taxonomy.py`](../scripts/taxonomy.py) | [`test_taxonomy.py`](../scripts/tests/test_taxonomy.py)、#14 |
| 多标签位掩码 | $`m_i^{\mathrm{dom}} \neq 0`$，$`(m_i^{\mathrm{dom}} \mathbin{\&} 2^{d_i^\star}) \neq 0`$ | [`taxonomy.py`](../scripts/taxonomy.py) | [`verify_methodology.py`](../scripts/verify_methodology.py) #9、#17 |
| 影响力饱和 | $`I_{\mathrm{GH}} = \min(45, 13.5\log_{10}(s+1))`$（$`s^\star = 2{,}153`$） | [`taxonomy.py`](../scripts/taxonomy.py) | [`verify_methodology.py`](../scripts/verify_methodology.py) #1、#3 |
| 活跃度半衰期 | $`R(\Delta t) = 22 e^{-\Delta t/365}`$（$`t_{1/2} = 253\text{ d}`$） | [`taxonomy.py`](../scripts/taxonomy.py) | [`verify_methodology.py`](../scripts/verify_methodology.py) #2、#4 |
| 星标洛伦兹曲线与基尼系数 | $`G = \frac{\sum (2i-N-1)s_{(i)}}{N\sum s_{(i)}} = {{gini}}`$ | [`InsightsView.tsx`](../src/components/InsightsView.tsx) | [`verify_methodology.py`](../scripts/verify_methodology.py) #11、#12 |
| 划分守恒 | 平台 = 语言 = 许可证 = $`{{total_tex}}`$ | [`merge_all_platforms.py`](../scripts/merge_all_platforms.py) | [`verify_methodology.py`](../scripts/verify_methodology.py) #5–#7、#15 |
| 规范去重 | `extract_github_slug` + DOI + 规范 URL/主页 | [`normalizers.py`](../scripts/normalizers.py)、[`merge_all_platforms.py`](../scripts/merge_all_platforms.py) | [`test_merge_dedup.py`](../scripts/tests/test_merge_dedup.py)、#13 |
| 列式检索 | {{fields_n}} 列元组（`{{compression}}×`），运算符 + 位掩码过滤（单次 < 60 ms） | [`catalogHydration.ts`](../src/data/catalogHydration.ts)、[`searchEngine.ts`](../src/data/searchEngine.ts) | [`verify_frontend.mjs`](../scripts/verify_frontend.mjs)、#19 |
