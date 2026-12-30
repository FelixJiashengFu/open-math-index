"""
OpenMathIndex 14-Domain Mathematics Taxonomy, Disambiguator & Quality Scorer.

Classifies open-source mathematical software across 14 domains and 69 subfields, while
filtering out the many products that merely borrow mathematical words: the Matrix chat
protocol, Lean manufacturing, "proof of work" chains, Sigma detection rules, PrimeVue/PrimeNG,
Raspberry Pi, toy calculator apps, GitHub-statistics widgets, SEO/image "optimization",
network "topology" diagrams, LeetCode dumps, trading bots and game-only vector maths.
"""

from __future__ import annotations

import math
import re
from datetime import datetime, timezone
from typing import Any

# ---------------------------------------------------------------------------
# 14 Primary Mathematics Domains + 69 Subfields
# ---------------------------------------------------------------------------

DOMAINS: list[dict[str, Any]] = [
    {
        "id": "algebra-number-theory",
        "name_zh": "代数与数论",
        "name_en": "Algebra & Number Theory",
        "desc_zh": "群论与表示论、环论与交换/同调代数、计算数论、有限域与格，以及范畴论与高阶代数。",
        "desc_en": "Group & representation theory, rings with commutative & homological algebra, computational number theory, finite fields & lattices, category theory & higher algebra.",
        "icon": "Hash",
        "subcategories": [
            {"id": "group-representation", "name_zh": "群论、李理论与表示论", "name_en": "Groups, Lie Theory & Representations"},
            {"id": "rings-commutative-homological", "name_zh": "环论、交换代数与同调代数", "name_en": "Rings, Commutative & Homological Algebra"},
            {"id": "number-theory", "name_zh": "计算数论、素数与模形式", "name_en": "Computational Number Theory & Modular Forms"},
            {"id": "finite-fields-lattices", "name_zh": "有限域、格与几何代数", "name_en": "Finite Fields, Lattices & Geometric Algebra"},
            {"id": "category-higher-algebra", "name_zh": "范畴论与高阶代数", "name_en": "Category Theory & Higher Algebra"},
        ],
    },
    {
        "id": "computer-algebra",
        "name_zh": "计算机代数与符号计算",
        "name_en": "Computer Algebra & Symbolic Computation",
        "desc_zh": "通用计算机代数系统、多项式系统与 Gröbner 基、符号微积分与求和、任意精度与精确算术。",
        "desc_en": "General-purpose CAS, polynomial systems & Gröbner bases, symbolic calculus & summation, arbitrary-precision & exact arithmetic.",
        "icon": "Variable",
        "subcategories": [
            {"id": "cas-systems", "name_zh": "通用计算机代数系统", "name_en": "General-Purpose Computer Algebra Systems"},
            {"id": "polynomial-systems", "name_zh": "多项式系统、Gröbner 基与同伦延拓", "name_en": "Polynomial Systems, Gröbner Bases & Homotopy Continuation"},
            {"id": "symbolic-calculus", "name_zh": "符号微积分、表达式化简与求和", "name_en": "Symbolic Calculus, Simplification & Summation"},
            {"id": "exact-arithmetic", "name_zh": "任意精度、大整数与精确算术", "name_en": "Arbitrary-Precision, Bignum & Exact Arithmetic"},
        ],
    },
    {
        "id": "geometry-topology",
        "name_zh": "几何与拓扑",
        "name_en": "Geometry & Topology",
        "desc_zh": "代数几何、计算几何、微分几何与几何处理、凸几何与多面体、低维拓扑与纽结、拓扑数据分析。",
        "desc_en": "Algebraic geometry, computational geometry, differential geometry & geometry processing, convex geometry & polytopes, low-dimensional topology & knots, topological data analysis.",
        "icon": "Shapes",
        "subcategories": [
            {"id": "algebraic-geometry", "name_zh": "代数几何与热带几何", "name_en": "Algebraic & Tropical Geometry"},
            {"id": "computational-geometry", "name_zh": "计算几何与网格", "name_en": "Computational Geometry & Meshes"},
            {"id": "differential-geometry", "name_zh": "微分几何、流形与几何处理", "name_en": "Differential Geometry, Manifolds & Geometry Processing"},
            {"id": "convex-polytopes", "name_zh": "凸几何、多面体与镶嵌", "name_en": "Convex Geometry, Polytopes & Tilings"},
            {"id": "topology-knots", "name_zh": "拓扑、纽结与三维流形", "name_en": "Topology, Knots & 3-Manifolds"},
            {"id": "tda", "name_zh": "拓扑数据分析与持续同调", "name_en": "Topological Data Analysis & Persistent Homology"},
        ],
    },
    {
        "id": "analysis",
        "name_zh": "分析学",
        "name_en": "Analysis",
        "desc_zh": "实分析与复分析、傅里叶/调和分析与小波、特殊函数与渐近、分形与复动力系统。",
        "desc_en": "Real & complex analysis, Fourier & harmonic analysis with wavelets, special functions & asymptotics, fractals & complex dynamics.",
        "icon": "Infinity",
        "subcategories": [
            {"id": "real-complex-analysis", "name_zh": "实分析、复分析与微积分", "name_en": "Real & Complex Analysis, Calculus"},
            {"id": "harmonic-wavelets", "name_zh": "傅里叶、调和分析与小波", "name_en": "Fourier & Harmonic Analysis, Wavelets"},
            {"id": "special-functions", "name_zh": "特殊函数、正交多项式与渐近", "name_en": "Special Functions, Orthogonal Polynomials & Asymptotics"},
            {"id": "fractals-complex-dynamics", "name_zh": "分形与复动力系统", "name_en": "Fractals & Complex Dynamics"},
        ],
    },
    {
        "id": "differential-equations",
        "name_zh": "微分方程与动力系统",
        "name_en": "Differential Equations & Dynamical Systems",
        "desc_zh": "常微分方程求解器、偏微分方程离散化（有限元/谱方法）、动力系统与混沌、分岔与数值延拓、随机/时滞/分数阶方程。",
        "desc_en": "ODE solvers, PDE discretization (FEM, spectral, FD/FV), dynamical systems & chaos, bifurcation & numerical continuation, stochastic, delay & fractional equations.",
        "icon": "Waves",
        "subcategories": [
            {"id": "ode-solvers", "name_zh": "常微分方程与时间积分", "name_en": "ODE Solvers & Time Integration"},
            {"id": "pde-methods", "name_zh": "偏微分方程与有限元/谱方法", "name_en": "PDEs, Finite Elements & Spectral Methods"},
            {"id": "dynamical-systems-chaos", "name_zh": "动力系统、混沌与遍历理论", "name_en": "Dynamical Systems, Chaos & Ergodic Theory"},
            {"id": "bifurcation-continuation", "name_zh": "分岔分析与数值延拓", "name_en": "Bifurcation Analysis & Numerical Continuation"},
            {"id": "stochastic-delay-de", "name_zh": "随机、时滞与分数阶微分方程", "name_en": "Stochastic, Delay & Fractional Differential Equations"},
        ],
    },
    {
        "id": "numerical-analysis",
        "name_zh": "数值分析与科学计算",
        "name_en": "Numerical Analysis & Scientific Computing",
        "desc_zh": "稠密线性代数与 BLAS/LAPACK、稀疏矩阵与迭代法、逼近插值与数值积分、自动微分与数组计算、区间与验证数值。",
        "desc_en": "Dense linear algebra & BLAS/LAPACK, sparse matrices & iterative solvers, approximation, interpolation & quadrature, automatic differentiation & array computing, interval & validated numerics.",
        "icon": "Calculator",
        "subcategories": [
            {"id": "dense-linear-algebra", "name_zh": "稠密线性代数、BLAS/LAPACK 与矩阵分解", "name_en": "Dense Linear Algebra, BLAS/LAPACK & Factorizations"},
            {"id": "sparse-iterative", "name_zh": "稀疏矩阵、迭代法与预条件", "name_en": "Sparse Matrices, Iterative Methods & Preconditioning"},
            {"id": "approximation-quadrature", "name_zh": "逼近、插值、样条与数值积分", "name_en": "Approximation, Interpolation, Splines & Quadrature"},
            {"id": "autodiff-arrays", "name_zh": "自动微分、张量与数组计算", "name_en": "Automatic Differentiation, Tensors & Array Computing"},
            {"id": "validated-numerics", "name_zh": "区间算术、浮点与验证数值", "name_en": "Interval Arithmetic, Floating Point & Validated Numerics"},
        ],
    },
    {
        "id": "optimization-or",
        "name_zh": "最优化与运筹学",
        "name_en": "Optimization & Operations Research",
        "desc_zh": "线性与混合整数规划、凸优化与锥规划、非线性与全局优化、元启发式与进化算法、建模语言与求解器接口、组合优化与调度路径。",
        "desc_en": "LP & mixed-integer programming, convex & conic optimization, nonlinear & global optimization, metaheuristics & evolutionary algorithms, modeling languages & solver interfaces, combinatorial optimization, scheduling & routing.",
        "icon": "Target",
        "subcategories": [
            {"id": "lp-mip", "name_zh": "线性规划与混合整数规划", "name_en": "Linear & Mixed-Integer Programming"},
            {"id": "convex-conic", "name_zh": "凸优化、锥规划与半定规划", "name_en": "Convex, Conic & Semidefinite Optimization"},
            {"id": "nonlinear-global", "name_zh": "非线性、无导数与全局优化", "name_en": "Nonlinear, Derivative-Free & Global Optimization"},
            {"id": "metaheuristics", "name_zh": "元启发式与进化计算", "name_en": "Metaheuristics & Evolutionary Computation"},
            {"id": "modeling-languages", "name_zh": "优化建模语言与求解器接口", "name_en": "Modeling Languages & Solver Interfaces"},
            {"id": "combinatorial-scheduling", "name_zh": "组合优化、调度与车辆路径", "name_en": "Combinatorial Optimization, Scheduling & Routing"},
        ],
    },
    {
        "id": "probability-statistics",
        "name_zh": "概率论与数理统计",
        "name_en": "Probability & Statistics",
        "desc_zh": "统计计算与推断、贝叶斯统计与 MCMC、随机过程与随机模拟、时间序列与状态空间、概率分布与随机数、多元统计与试验设计。",
        "desc_en": "Statistical computing & inference, Bayesian statistics & MCMC, stochastic processes & simulation, time series & state-space models, distributions & random numbers, multivariate statistics & design of experiments.",
        "icon": "Dices",
        "subcategories": [
            {"id": "statistical-computing", "name_zh": "统计计算、检验与回归", "name_en": "Statistical Computing, Testing & Regression"},
            {"id": "bayesian-mcmc", "name_zh": "贝叶斯统计、MCMC 与概率编程", "name_en": "Bayesian Statistics, MCMC & Probabilistic Programming"},
            {"id": "stochastic-processes", "name_zh": "随机过程、马尔可夫链与蒙特卡洛", "name_en": "Stochastic Processes, Markov Chains & Monte Carlo"},
            {"id": "time-series", "name_zh": "时间序列与状态空间模型", "name_en": "Time Series & State-Space Models"},
            {"id": "distributions-rng", "name_zh": "概率分布、随机数与准蒙特卡洛", "name_en": "Distributions, Random Numbers & Quasi-Monte Carlo"},
            {"id": "multivariate-doe", "name_zh": "多元统计、生存分析与试验设计", "name_en": "Multivariate, Survival & Design of Experiments"},
        ],
    },
    {
        "id": "discrete-combinatorics",
        "name_zh": "离散数学、组合与图论",
        "name_en": "Discrete Mathematics, Combinatorics & Graphs",
        "desc_zh": "图论与网络算法、计数与代数组合、整数序列与实验数学、SAT 与约束求解。",
        "desc_en": "Graph theory & network algorithms, enumerative & algebraic combinatorics, integer sequences & experimental mathematics, SAT & constraint solving.",
        "icon": "Network",
        "subcategories": [
            {"id": "graph-theory", "name_zh": "图论、网络与图算法", "name_en": "Graph Theory, Networks & Graph Algorithms"},
            {"id": "enumerative-combinatorics", "name_zh": "计数组合、代数组合与组合设计", "name_en": "Enumerative & Algebraic Combinatorics, Designs"},
            {"id": "integer-sequences", "name_zh": "整数序列、猜想与实验数学", "name_en": "Integer Sequences, Conjectures & Experimental Math"},
            {"id": "sat-constraint", "name_zh": "SAT、约束满足与组合搜索", "name_en": "SAT, Constraint Satisfaction & Combinatorial Search"},
        ],
    },
    {
        "id": "logic-formal",
        "name_zh": "数理逻辑与形式化数学",
        "name_en": "Logic & Formalized Mathematics",
        "desc_zh": "证明助手与类型论、形式化数学库、自动定理证明与 SMT、数理逻辑、集合论与可计算性。",
        "desc_en": "Proof assistants & type theory, formalized mathematics libraries, automated theorem proving & SMT, mathematical logic, set theory & computability.",
        "icon": "BadgeCheck",
        "subcategories": [
            {"id": "proof-assistants", "name_zh": "证明助手与依赖类型论", "name_en": "Proof Assistants & Dependent Type Theory"},
            {"id": "formal-libraries", "name_zh": "形式化数学库与证明归档", "name_en": "Formalized Mathematics Libraries & Proof Archives"},
            {"id": "atp-smt", "name_zh": "自动定理证明与 SMT 求解", "name_en": "Automated Theorem Proving & SMT"},
            {"id": "logic-computability", "name_zh": "数理逻辑、λ 演算与可计算性", "name_en": "Mathematical Logic, Lambda Calculus & Computability"},
        ],
    },
    {
        "id": "coding-crypto",
        "name_zh": "编码、信息论与密码数学",
        "name_en": "Coding, Information & Cryptographic Mathematics",
        "desc_zh": "纠错码与编码理论、信息论与熵、椭圆曲线/配对/格/同源等密码学中的数学。",
        "desc_en": "Error-correcting codes & coding theory, information theory & entropy, the mathematics of cryptography: elliptic curves, pairings, lattices and isogenies.",
        "icon": "KeyRound",
        "subcategories": [
            {"id": "coding-theory", "name_zh": "纠错码与编码理论", "name_en": "Error-Correcting Codes & Coding Theory"},
            {"id": "information-theory", "name_zh": "信息论、熵与复杂度", "name_en": "Information Theory, Entropy & Complexity"},
            {"id": "cryptographic-math", "name_zh": "密码学数学：椭圆曲线、格与同源", "name_en": "Cryptographic Math: Curves, Lattices & Isogenies"},
        ],
    },
    {
        "id": "applied-modeling",
        "name_zh": "应用数学与数学建模",
        "name_en": "Applied Mathematics & Modeling",
        "desc_zh": "控制论与系统辨识、反问题与信号/图像数学、数学生物学与流行病模型、金融数学与精算、博弈论与社会选择、数学建模竞赛。",
        "desc_en": "Control theory & system identification, inverse problems & signal/image mathematics, mathematical biology & epidemic models, financial & actuarial mathematics, game theory & social choice, mathematical modeling contests.",
        "icon": "Workflow",
        "subcategories": [
            {"id": "control-systems", "name_zh": "控制理论、最优控制与系统辨识", "name_en": "Control Theory, Optimal Control & System ID"},
            {"id": "inverse-signal", "name_zh": "反问题、压缩感知与信号/图像数学", "name_en": "Inverse Problems, Compressed Sensing & Signal Math"},
            {"id": "math-biology", "name_zh": "数学生物学与流行病模型", "name_en": "Mathematical Biology & Epidemic Models"},
            {"id": "financial-math", "name_zh": "金融数学、定价与精算", "name_en": "Financial Mathematics, Pricing & Actuarial Science"},
            {"id": "game-theory", "name_zh": "博弈论、机制设计与社会选择", "name_en": "Game Theory, Mechanism Design & Social Choice"},
            {"id": "math-modeling", "name_zh": "数学建模与建模竞赛", "name_en": "Mathematical Modeling & Modeling Contests"},
        ],
    },
    {
        "id": "ai4math",
        "name_zh": "数学 AI 与智能推理",
        "name_en": "AI for Mathematics & Reasoning",
        "desc_zh": "神经定理证明与自动形式化、数学推理大模型、数学基准与数据集、机器学习辅助数学发现、神经数值方法。",
        "desc_en": "Neural theorem proving & autoformalization, math-reasoning LLMs, math benchmarks & datasets, machine learning for mathematical discovery, neural numerical methods.",
        "icon": "Sparkles",
        "subcategories": [
            {"id": "neural-theorem-proving", "name_zh": "神经定理证明与自动形式化", "name_en": "Neural Theorem Proving & Autoformalization"},
            {"id": "math-reasoning-llm", "name_zh": "数学推理大模型与解题", "name_en": "Math-Reasoning LLMs & Problem Solving"},
            {"id": "math-benchmarks", "name_zh": "数学基准与数据集", "name_en": "Math Benchmarks & Datasets"},
            {"id": "ml-discovery", "name_zh": "机器学习辅助数学发现与符号回归", "name_en": "ML for Mathematical Discovery & Symbolic Regression"},
            {"id": "neural-numerics", "name_zh": "神经微分方程与算子学习", "name_en": "Neural Differential Equations & Operator Learning"},
        ],
    },
    {
        "id": "general-education",
        "name_zh": "通用数学、教育与可视化",
        "name_en": "General Math, Education & Visualization",
        "desc_zh": "数学动画与可视化、动态几何与交互数学、数学排版与公式识别、课程讲义与竞赛题解、资源导航，以及通用数学库。",
        "desc_en": "Math animation & visualization, dynamic geometry & interactive math, math typesetting & formula OCR, courses, notes & competition problems, curated lists, and general math libraries.",
        "icon": "BookOpen",
        "subcategories": [
            {"id": "math-animation-viz", "name_zh": "数学动画、绘图与可视化", "name_en": "Math Animation, Plotting & Visualization"},
            {"id": "interactive-geometry", "name_zh": "动态几何、图形计算器与交互数学", "name_en": "Dynamic Geometry, Graphing Calculators & Interactive Math"},
            {"id": "math-typesetting", "name_zh": "数学排版、公式渲染与识别", "name_en": "Math Typesetting, Rendering & Formula OCR"},
            {"id": "courses-problems", "name_zh": "课程讲义、教材与竞赛题解", "name_en": "Courses, Textbooks & Competition Problems"},
            {"id": "awesome-math", "name_zh": "资源导航与学习清单", "name_en": "Awesome Lists & Learning Resources"},
            {"id": "general-math", "name_zh": "通用数学库与工具", "name_en": "General Mathematics Libraries & Tools"},
        ],
    },
]

DOMAIN_INDEX = {d["id"]: i for i, d in enumerate(DOMAINS)}
SUBCATEGORY_LIST: list[dict[str, str]] = []
SUBCATEGORY_INDEX: dict[str, int] = {}
for _dom in DOMAINS:
    for _sub in _dom["subcategories"]:
        SUBCATEGORY_INDEX[_sub["id"]] = len(SUBCATEGORY_LIST)
        SUBCATEGORY_LIST.append({**_sub, "domain_id": _dom["id"]})

GENERIC_SUBCATEGORIES = {"general-math"}
FALLBACK_DOMAIN = "general-education"
FALLBACK_SUBCATEGORY = "general-math"

# ---------------------------------------------------------------------------
# 13 Platforms & 28 Discovery Sources (29-bit safe for JS bitwise ops)
# ---------------------------------------------------------------------------

PLATFORMS: list[dict[str, str]] = [
    {"id": "github", "name_zh": "GitHub", "name_en": "GitHub"},
    {"id": "gitlab", "name_zh": "GitLab（含 Inria/PLMlab 等机构）", "name_en": "GitLab & Institutional Forges"},
    {"id": "swmath", "name_zh": "swMATH / zbMATH 数学软件", "name_en": "swMATH / zbMATH Open"},
    {"id": "formal-libs", "name_zh": "形式化证明库 (AFP/Lean/Rocq)", "name_en": "Formal Proof Archives (AFP, Lean, Rocq)"},
    {"id": "cas-packages", "name_zh": "计算机代数包 (GAP/Macaulay2)", "name_en": "CAS Package Ecosystems (GAP, Macaulay2)"},
    {"id": "netlib", "name_zh": "Netlib 与 ACM TOMS 算法库", "name_en": "Netlib & ACM TOMS (CALGO)"},
    {"id": "conda-pypi", "name_zh": "PyPI / Conda / CRAN / Spack / Debian", "name_en": "PyPI, Conda, CRAN, Spack & Debian"},
    {"id": "julia-matlab", "name_zh": "Julia / MATLAB / Octave 生态", "name_en": "Julia, MATLAB & Octave"},
    {"id": "zenodo", "name_zh": "Zenodo / Figshare 归档", "name_en": "Zenodo & Figshare"},
    {"id": "huggingface", "name_zh": "Hugging Face 数学模型/数据集", "name_en": "Hugging Face Hub"},
    {"id": "journals", "name_zh": "同行评议软件期刊", "name_en": "Peer-Reviewed Journals"},
    {"id": "sourceforge", "name_zh": "SourceForge 经典软件", "name_en": "SourceForge"},
    {"id": "academic-web", "name_zh": "学术官网与独立软件", "name_en": "Academic & Standalone"},
]

PLATFORM_INDEX: dict[str, int] = {p["id"]: i for i, p in enumerate(PLATFORMS)}

PLATFORM_ALIASES: dict[str, str] = {
    "codeberg": "gitlab",
    "bitbucket": "gitlab",
    "gitlab-inst": "gitlab",
    "plmlab": "gitlab",
    "inria-gitlab": "gitlab",
    "framagit": "gitlab",
    "heptapod": "gitlab",
    "hf": "huggingface",
    "figshare": "zenodo",
    "conda": "conda-pypi",
    "conda-forge": "conda-pypi",
    "pypi": "conda-pypi",
    "spack": "conda-pypi",
    "debian": "conda-pypi",
    "cran": "conda-pypi",
    "crates": "conda-pypi",
    "npm": "conda-pypi",
    "afp": "formal-libs",
    "isabelle": "formal-libs",
    "lean": "formal-libs",
    "reservoir": "formal-libs",
    "rocq": "formal-libs",
    "coq": "formal-libs",
    "opam": "formal-libs",
    "agda": "formal-libs",
    "cas": "cas-packages",
    "gap": "cas-packages",
    "macaulay2": "cas-packages",
    "singular": "cas-packages",
    "sage": "cas-packages",
    "toms": "netlib",
    "calgo": "netlib",
    "gams": "netlib",
    "zbmath": "swmath",
    "openalex": "journals",
    "journal": "journals",
    "julia": "julia-matlab",
    "matlab": "julia-matlab",
    "octave": "julia-matlab",
    "academic": "academic-web",
    "standalone": "academic-web",
}

SOURCES: list[str] = [
    "topic", "readme", "org", "awesome", "joss", "crates", "npm", "seed", "arxiv",
    "gitlab", "swmath", "afp", "lean", "rocq", "cas", "netlib",
    "conda", "pypi", "cran", "spack", "debian", "julia", "matlab",
    "zenodo", "huggingface", "openalex", "sourceforge", "academic",
]

SOURCE_BIT: dict[str, int] = {s: (1 << i) for i, s in enumerate(SOURCES)}

SOURCE_ALIASES: dict[str, str] = {
    "codeberg": "gitlab",
    "bitbucket": "gitlab",
    "plmlab": "gitlab",
    "framagit": "gitlab",
    "conda-forge": "conda",
    "ecosystems": "pypi",
    "zbmath": "swmath",
    "isabelle": "afp",
    "reservoir": "lean",
    "mathlib": "lean",
    "coq": "rocq",
    "opam": "rocq",
    "gap": "cas",
    "macaulay2": "cas",
    "singular": "cas",
    "sage": "cas",
    "toms": "netlib",
    "calgo": "netlib",
    "juliahub": "julia",
    "octave": "matlab",
    "figshare": "zenodo",
    "hf": "huggingface",
    "non_github_seed": "seed",
    "curated": "seed",
}


def normalize_platform(platform: str | None) -> str:
    p = (platform or "github").strip().lower()
    if p in PLATFORM_INDEX:
        return p
    return PLATFORM_ALIASES.get(p, "academic-web")


def normalize_source(source: str | None) -> str | None:
    if not source:
        return None
    base = source.strip().lower().split(":")[0]
    if base in SOURCE_BIT:
        return base
    return SOURCE_ALIASES.get(base)


# ---------------------------------------------------------------------------
# Strict Topics vs Ambiguous Topics & False-Positive Traps
# ---------------------------------------------------------------------------

STRICT_MATH_TOPICS = {
    # General
    "mathematics", "math", "maths", "mathematical", "pure-mathematics", "applied-mathematics", "applied-math",
    "computational-mathematics", "mathematical-software", "math-library", "mathematical-modeling",
    "mathematical-modelling", "mathematical-programming", "recreational-mathematics", "experimental-mathematics",
    "discrete-mathematics", "discrete-math",
    # Algebra & number theory
    "algebra", "abstract-algebra", "linear-algebra", "group-theory", "ring-theory", "galois-theory",
    "representation-theory", "lie-algebra", "lie-groups", "commutative-algebra", "homological-algebra",
    "category-theory", "number-theory", "computational-number-theory", "algebraic-number-theory",
    "analytic-number-theory", "prime-numbers", "primes", "primality-test", "integer-factorization", "modular-forms",
    "elliptic-curves", "p-adic", "diophantine-equations", "finite-fields", "galois-field", "lattice-reduction",
    "quaternions", "octonions", "clifford-algebra", "geometric-algebra", "universal-algebra", "permutation-groups",
    # Computer algebra
    "computer-algebra", "computer-algebra-system", "symbolic-computation", "symbolic-math", "symbolic-mathematics",
    "symbolic-algebra", "symbolic-differentiation", "symbolic-integration", "sympy", "sagemath", "maxima",
    "mathematica", "wolfram-language", "wolfram-mathematica", "giac", "pari-gp", "gap-system", "macaulay2",
    "arbitrary-precision", "multiple-precision", "bignum", "big-integer", "exact-arithmetic", "rational-numbers",
    "groebner-basis", "grobner-basis", "polynomials", "polynomial-solver", "special-functions", "hypergeometric",
    "gamma-function", "mpmath",
    # Geometry & topology
    "computational-geometry", "geometry-processing", "algebraic-geometry", "differential-geometry", "discrete-differential-geometry",
    "riemannian-geometry", "riemannian-manifold", "manifolds", "hyperbolic-geometry", "projective-geometry",
    "euclidean-geometry", "convex-geometry", "convex-hull", "voronoi", "delaunay-triangulation", "polytopes",
    "polyhedra", "algebraic-topology", "topological-data-analysis", "persistent-homology", "knot-theory",
    "low-dimensional-topology", "3-manifolds", "simplicial-complex", "homology", "cohomology", "cgal",
    "tropical-geometry", "non-euclidean-geometry", "tilings", "penrose-tiling", "aperiodic-tiling",
    # Analysis
    "real-analysis", "complex-analysis", "functional-analysis", "harmonic-analysis", "fourier-analysis",
    "fourier-transform", "fft", "wavelets", "wavelet-transform", "measure-theory", "calculus",
    "multivariable-calculus", "vector-calculus", "tensor-calculus", "fractional-calculus", "asymptotic-analysis",
    "approximation-theory", "orthogonal-polynomials", "fractal", "fractals", "mandelbrot", "mandelbrot-set",
    "julia-set", "complex-dynamics", "conformal-mapping", "riemann-zeta", "riemann-hypothesis",
    # Differential equations
    "differential-equations", "ordinary-differential-equations", "ode", "odes", "ode-solver",
    "partial-differential-equations", "pde", "pdes", "pde-solver", "sde", "stochastic-differential-equations",
    "delay-differential-equations", "dynamical-systems", "chaos-theory", "bifurcation", "bifurcation-analysis",
    "numerical-continuation", "nonlinear-dynamics", "lyapunov-exponents", "finite-element-method", "finite-elements",
    "fenics", "finite-difference", "finite-volume", "spectral-methods", "boundary-element-method",
    "discontinuous-galerkin", "integral-equations",
    # Numerical analysis
    "numerical-analysis", "numerical-methods", "numerical-computation", "numerical-computing",
    "numerical-linear-algebra", "blas", "lapack", "eigenvalues", "svd", "matrix-factorization", "matrix-computations",
    "sparse-matrix", "sparse-linear-systems", "sparse-matrices", "linear-solvers", "iterative-methods", "krylov",
    "multigrid", "preconditioner", "numerical-integration", "quadrature", "splines", "b-splines", "chebyshev",
    "radial-basis-function", "root-finding", "automatic-differentiation", "autodiff", "algorithmic-differentiation",
    "interval-arithmetic", "validated-numerics", "tensor-decomposition", "tensor-algebra", "numerical-optimization",
    # Optimization & OR
    "mathematical-optimization", "optimization-algorithms", "linear-programming", "integer-programming", "mixed-integer-programming", "milp",
    "convex-optimization", "nonlinear-optimization", "nonlinear-programming", "global-optimization",
    "constrained-optimization", "quadratic-programming", "semidefinite-programming", "conic-optimization",
    "operations-research", "combinatorial-optimization", "metaheuristics", "metaheuristic", "genetic-algorithm",
    "evolutionary-algorithms", "evolutionary-computation", "particle-swarm-optimization", "simulated-annealing",
    "differential-evolution", "cma-es", "derivative-free-optimization", "black-box-optimization",
    "multi-objective-optimization", "stochastic-optimization", "robust-optimization", "optimal-transport",
    "vehicle-routing-problem", "traveling-salesman-problem", "knapsack-problem", "bin-packing", "pyomo", "cvxpy",
    "or-tools", "linear-programming-solver", "branch-and-bound", "column-generation", "benders-decomposition",
    "constraint-programming",
    # Probability & statistics
    "probability", "probability-theory", "probability-distributions", "mathematical-statistics",
    "statistical-inference", "statistical-computing", "bayesian-statistics", "bayesian-inference", "mcmc",
    "markov-chain-monte-carlo", "hamiltonian-monte-carlo", "stan", "pymc", "probabilistic-programming",
    "stochastic-processes", "stochastic-simulation", "markov-chain", "markov-chains", "random-walk",
    "brownian-motion", "monte-carlo", "monte-carlo-simulation", "quasi-monte-carlo", "random-number-generators",
    "prng", "arima", "survival-analysis", "hypothesis-testing", "nonparametric-statistics", "multivariate-statistics",
    "extreme-value-theory", "copula", "design-of-experiments", "kernel-density-estimation", "queueing-theory",
    "random-matrix-theory", "gaussian-processes", "point-processes", "stochastic-calculus",
    # Discrete
    "combinatorics", "graph-theory", "graph-algorithms", "spectral-graph-theory", "graph-coloring",
    "graph-isomorphism", "combinatorial-designs", "enumerative-combinatorics", "algebraic-combinatorics",
    "permutations", "integer-partitions", "generating-functions", "oeis", "integer-sequences", "collatz",
    "collatz-conjecture", "ramsey-theory", "sat-solver", "satisfiability", "sat-solving", "constraint-satisfaction",
    "constraint-satisfaction-problem", "exact-cover", "dancing-links", "matroids", "hypergraphs", "latin-squares",
    "magic-squares", "boolean-algebra",
    # Logic & formal mathematics
    "theorem-proving", "theorem-prover", "interactive-theorem-proving", "automated-theorem-proving",
    "proof-assistant", "formalization", "formal-mathematics", "formalized-mathematics", "lean4", "lean-prover",
    "mathlib", "coq", "rocq", "coq-library", "isabelle", "isabelle-hol", "agda", "hol4", "hol-light", "metamath",
    "mizar", "type-theory", "homotopy-type-theory", "hott", "univalent-foundations", "lambda-calculus",
    "combinatory-logic", "mathematical-logic", "first-order-logic", "propositional-logic", "modal-logic",
    "set-theory", "proof-theory", "model-theory", "computability", "computability-theory", "turing-machine",
    "smt-solver", "z3", "cvc5", "automated-reasoning", "sequent-calculus", "natural-deduction", "proof-checker",
    "busy-beaver", "ssreflect", "mathcomp",
    # AI for math
    "ai-for-math", "ai4math", "math-reasoning", "mathematical-reasoning", "math-word-problems", "math-word-problem",
    "neural-theorem-proving", "autoformalization", "gsm8k", "math-dataset", "minif2f", "symbolic-regression",
    # Applied
    "control-theory", "optimal-control", "model-predictive-control", "system-identification", "kalman-filter",
    "compressed-sensing", "inverse-problems", "game-theory", "nash-equilibrium", "mechanism-design", "social-choice",
    "epidemic-model", "sir-model", "compartmental-models", "mathematical-biology", "population-dynamics",
    "financial-mathematics", "mathematical-finance", "option-pricing", "black-scholes", "stochastic-volatility",
    "actuarial-science", "actuarial", "quantlib", "mcm", "mcm-icm",
    # Coding & crypto math
    "coding-theory", "error-correcting-codes", "error-correction-codes", "ldpc", "reed-solomon", "polar-codes",
    "information-theory", "pairing-cryptography", "lattice-cryptography", "lattice-based-crypto", "isogeny",
    "isogeny-based-cryptography", "finite-field-arithmetic", "number-theoretic-transform",
    # Visualization & education
    "manim", "manimgl", "math-animation", "math-visualization", "mathematical-visualization", "3blue1brown",
    "geogebra", "desmos", "graphing-calculator", "function-plotter", "mathjax", "katex", "mathml", "asciimath",
    "math-rendering", "math-formula", "latex-ocr", "math-ocr", "math-education", "mathematics-education",
    "math-olympiad", "competitive-math", "putnam", "math-problems", "math-puzzles", "awesome-math",
    "awesome-mathematics",
}

AMBIGUOUS_TOPICS = {
    "statistics", "optimization", "matrix", "graph", "geometry", "topology", "lean", "logic", "solver", "sat",
    "smt", "cas", "maple", "singular", "oscar", "flint", "gmp", "mpfr", "polynomial", "eigen", "interpolation",
    "time-series", "time-series-analysis", "state-space-models", "signal-processing", "control-systems",
    "epidemiology", "quantitative-finance", "cryptography", "elliptic-curve-cryptography", "homomorphic-encryption",
    "zero-knowledge-proofs", "entropy", "cellular-automata", "network-science", "formal-verification",
    "formal-methods", "dependent-types", "idris", "latex", "tikz", "pgfplots", "calculator", "scientific-calculator",
    "olympiad", "imo", "project-euler", "projecteuler", "conjecture", "triangulation", "tda", "floating-point",
    "high-precision", "bigdecimal", "statistical-analysis", "bayesian", "image-reconstruction", "tsp", "mip",
    "scheduling-problem", "random", "vector", "vectors", "algorithms", "simulation", "scientific-computing",
}

MEGA_NON_MATH_ORGS = {
    "bytedance", "google-deepmind", "facebookresearch", "google", "google-research", "microsoft",
    "facebook", "meta", "openai", "anthropic", "ollama", "langchain-ai", "vllm-project",
    "paddlepaddle", "sindresorhus", "vinta", "karpathy", "nvidia", "adobe", "apache", "aws",
    "amazon", "aws-samples", "apple", "ibm", "intel", "huggingface", "pytorch", "tensorflow",
    "keras-team", "significant-gravitas", "run-llama", "ocornut", "geerlingguy", "practical-tutorials",
    "awesomedata", "josephmisiti", "fffaraz", "vsouza", "kde", "gnome", "electron", "mozilla",
    "unity-technologies", "godotengine", "epicgames", "valvesoftware", "dotnet", "azure", "azure-samples",
    "googlecloudplatform", "kubernetes", "hashicorp", "vercel", "jetbrains", "github", "deepseek-ai",
    "qwenlm", "thealgorithms", "trekhleb", "kamranahmedse", "donnemartin", "jwasham", "freecodecamp",
    "public-apis", "codecrafters-io", "labuladong", "azl397985856", "doocs", "youngyangyang04", "halfrost",
    "neetcode-gh", "keon", "matrix-org", "element-hq", "vector-im", "primefaces", "sigmahq", "prometheus",
    "grafana", "elastic", "mongodb", "redis", "home-assistant",
}

HARD_BLOCKED_REPOS = {
    "matrix-org/synapse", "element-hq/synapse", "element-hq/element-web", "vector-im/element-web",
    "matrix-org/matrix-react-sdk", "matrix-org/dendrite", "primefaces/primeng", "primefaces/primereact",
    "primefaces/primevue", "sigmahq/sigma", "anuraghazra/github-readme-stats", "pi-hole/pi-hole",
    "jacomyal/sigma.js", "lean-dojo/leandojo-old", "statamic/cms", "spectralops/teller",
    "stoplightio/spectral", "eigenlayer/eigenlayer-contracts", "layr-labs/eigenlayer-contracts",
    "gammaio/gamma", "axiomhq/axiom", "deltaio/delta", "delta-io/delta", "delta-io/delta-rs",
    "newtonsoft/newtonsoft.json", "jamesnk/newtonsoft.json", "infinite-scroll/infinite-scroll",
    "metafizzy/infinite-scroll", "cmatrix/cmatrix", "abishekvashok/cmatrix", "magma/magma",
    "hpcng/singularity", "sylabs/singularity", "apptainer/apptainer",
}

TRAP_KEYWORDS = [
    # Content farms: API directory profiles and lottery predictors
    "third-party profile of a public api", "lottery prediction", "lottery predictor", "lotto",
    # Matrix chat protocol & LED matrices
    "matrix.org", "matrix protocol", "matrix homeserver", "matrix client", "matrix bot", "matrix-bot",
    "matrix chat", "matrix bridge", "matrix-bridge", "element web", "element-web", "matrix synapse",
    "matrix rain", "digital rain", "led matrix", "rgb matrix", "matrix display", "dot matrix", "matrix keyboard",
    "keypad matrix", "neopixel matrix",
    # String templating and UI tweening (not numerical interpolation)
    "string interpolation", "string-interpolation", "string templating", "es6-tween", "es6tween", "tweening",
    # Lean manufacturing / startups
    "lean startup", "lean canvas", "lean six sigma", "six sigma", "lean manufacturing",
    # Proof-of-X chains and exploits
    "proof of concept", "proof-of-concept", "poc exploit", "proof of work", "proof-of-work", "proof of stake",
    "proof-of-stake", "proof of authority", "proof of history",
    # Sigma detection rules, PrimeFaces, Raspberry Pi
    "sigma rules", "sigma rule", "sigma-rules", "sigmahq", "detection rules", "siem", "primevue", "primeng",
    "primereact", "primeicons", "primefaces", "prime video", "amazon prime", "raspberry pi", "raspberrypi",
    "pi-hole", "pihole", "pi zero", "pi pico", "rpi pico",
    # Statistics widgets & dashboards
    "github stats", "github-stats", "readme stats", "readme-stats", "github readme", "profile readme",
    "wakatime", "coding stats", "contribution graph", "github contributions", "covid dashboard",
    "covid-19 dashboard", "covid tracker", "covid-19 tracker", "corona tracker", "football statistics",
    "fantasy football", "fantasy premier league", "nba stats", "player stats", "player statistics",
    "game stats", "server stats", "discord stats", "steam stats", "spotify stats", "valorant", "league of legends",
    "pubg", "fortnite", "web analytics", "google analytics", "website analytics", "self-hosted analytics",
    "privacy-friendly analytics", "usage statistics dashboard",
    # Non-mathematical "optimization"
    "search engine optimization", "seo", "image optimization", "image optimizer", "optimize images",
    "compress images", "image compression tool", "web performance", "performance optimization",
    "bundle size", "windows optimization", "windows optimizer", "pc optimizer", "game booster", "fps boost",
    "fps booster", "debloat", "debloater", "battery optimization", "ram cleaner", "conversion rate optimization",
    "query optimization", "database optimization", "sql optimization",
    # Non-mathematical topology / graph / vector / series
    "network topology", "topology diagram", "topology viewer", "kubernetes topology", "graph database",
    "graphql", "knowledge graph", "neo4j", "vector database", "vector db", "vector search", "vector store",
    "vector graphics", "vector icons", "svg icons", "vector tiles", "vectorizer", "vector embeddings",
    "time series database", "time-series database", "tsdb", "metrics database", "tv series", "series tracker",
    # Toy calculators & quiz apps
    "calculator app", "simple calculator", "basic calculator", "tip calculator", "bmi calculator",
    "age calculator", "loan calculator", "mortgage calculator", "emi calculator", "gpa calculator",
    "cgpa calculator", "calorie calculator", "salary calculator", "tax calculator", "currency converter",
    "calculator using html", "calculator using javascript", "calculator in javascript", "calculator using python",
    "calculator with html", "javascript calculator", "react calculator", "android calculator", "ios calculator",
    "calculator project", "calculator website", "calculator made with", "quiz app", "trivia game", "flashcard app",
    # CS interview / competitive programming dumps
    "leetcode", "leet code", "hackerrank", "codeforces", "codechef", "atcoder", "geeksforgeeks", "interview questions",
    "coding interview", "interview preparation", "interview prep", "data structures and algorithms", "dsa",
    "100 days of code", "100daysofcode", "coding challenge", "coding challenges", "daily coding problem",
    # Finance & crypto products
    "trading bot", "crypto trading", "algorithmic trading", "quant trading", "quantitative trading",
    "stock prediction", "stock price prediction", "forex", "backtesting", "trading strategy", "trading strategies",
    "cryptocurrency", "blockchain", "erc20", "solidity", "ethereum", "defi", "web3", "bitcoin", "solana", "nft",
    "smart contract", "airdrop", "memecoin", "eigenlayer", "restaking",
    # Product homonyms
    "sage 50", "sage accounting", "sage x3", "sage intacct", "maple story", "maplestory", "singularity container",
    "apptainer", "4g lte", "5g core", "mobile core network", "gamma correction", "gamma.app", "delta lake",
    "deltalake", "delta sharing", "infinite scroll", "infinite-scroll", "newtonsoft", "json.net", "rate limit",
    "rate limiter", "rate-limit", "rate-limiter", "random password", "password generator", "random quote",
    "random joke", "random name picker", "random user generator", "dice roller", "dnd", "d&d", "tabletop rpg",
    "geometry dash", "axiom.co", "cap theorem", "lemmatization", "lemmatizer", "lemmatize", "algebraic data types",
    "algebraic effects", "openapi linter", "stoplight spectral", "lattice fpga", "ice40", "fractal client",
    "tensorrt", "tensorboard", "tensorflow.js", "integral ui", "monte carlo tree search", "mcts",
    # Games, web apps & generic software
    "game engine", "game-engine", "gamedev", "game development", "unity3d", "unity game", "unreal engine",
    "godot", "phaser", "pygame game", "platformer", "sprite", "love2d", "roblox", "minecraft", "fivem", "gta v",
    "game jam", "video game", "rpg maker", "monogame", "wordpress", "shopify", "woocommerce", "discord bot",
    "telegram bot", "chrome extension", "browser extension", "vscode theme", "vscode-theme", "icon pack",
    "wallpaper", "ui kit", "react components", "ui components", "css framework", "tailwind template",
    "landing page", "portfolio website", "personal website", "resume template", "cv template", "spotify",
    "music player", "audio plugin", "vst plugin", "speech recognition", "text-to-speech", "voice assistant",
    "microservices", "spring boot", "spring-boot", "kubernetes operator", "helm chart", "mlops", "llm agent",
    "agent framework", "rag pipeline", "chatbot", "prompt engineering", "coding agent", "coding agents",
    "agent orchestrator", "copilot", "stable diffusion webui", "comfyui", "lora training", "torrent",
    "bittorrent", "manga", "anime", "jira", "scrum", "webpack", "babel preset", "airflow", "chaos engineering",
    "chaos-engineering", "chaos monkey", "chaos mesh", "fault injection", "tachiyomi",
]

STRONG_MATH_TERMS_RE = re.compile(
    r"\b("
    r"mathematics|mathematical(?! (?:symbols? (?:font|keyboard)))|maths|math (?:library|libraries|lib|olympiad|competitions?|education|"
    r"animations?|visuali[sz]ations?|expressions?|formulas?|formulae|parser|rendering|typesetting|ocr|problems?|reasoning|"
    r"word problems?|proofs?|functions?|notation|research|software|toolkit|toolbox|engine|kernel|benchmark\w*|dataset\w*|"
    r"exercises?|tutoring|curriculum|courses?|notes|homework)|"
    r"theorem\w*(?! of cap)|lemmas?(?!ti[sz]\w*)|corollar\w*|conjectures?|proof assistants?|formal proofs?|formali[sz](?:ed|ation) (?:of |mathematics|proofs?)|"
    r"autoformali[sz]\w*|lean ?4|lean prover|lean theorem|mathlib\w*|coq|rocq|isabelle(?:/hol)?|agda|hol ?light|hol4|metamath|mizar|"
    r"type theory|homotopy type|univalen\w*|dependent types?|lambda calculus|combinatory logic|category theory|categorical (?:algebra|semantics)|"
    r"(?:abstract|linear|multilinear|commutative|homological|universal|boolean|clifford|geometric|lie|exterior|tensor|computer|symbolic|"
    r"differential|polynomial|operator|banach|hopf|von neumann|c\*-) algebras?|"
    r"algebraic (?:geometry|topology|number theory|combinatorics|structures?|varieties|variety|curves?|surfaces?|groups?|graph theory|statistics|multigrid)|"
    r"group theory|groups? (?:actions?|representations?|cohomology)|finite groups?|permutation groups?|lie groups?|representation theory|"
    r"rings? theory|galois (?:theory|groups?|fields?|representations?)|field extensions?|number fields?|"
    r"number theory|prime numbers?|primality|prime factori[sz]ation|integer factori[sz]ation|sieve of eratosthenes|modular (?:forms?|arithmetic|curves?|symbols?)|"
    r"elliptic curves?|l-functions?|zeta functions?|riemann (?:zeta|hypothesis|surfaces?|mapping)|diophantine|p-adic|continued fractions?|"
    r"finite fields?|lattice (?:reduction|basis|bases|points|polytopes?)|lll algorithm|quaternions?|octonions?|"
    r"gr(?:oe|[oö])bner|polynomial (?:systems?|equations?|arithmetic|factori[sz]ation|rings?|ideals?|identities|interpolation|roots?|solv\w*)|resultants?|"
    r"hilbert (?:series|polynomials?|spaces?|functions?)|"
    r"homotopy continuation|symbolic (?:computation|math\w*|integration|differentiation|algebra|regression|manipulation|summation|tensors?)|"
    r"computer algebra|arbitrary[- ]precision|multiple[- ]precision|multiprecision|exact (?:arithmetic|real arithmetic)|big ?nums?|"
    r"interval arithmetic|validated numerics|rigorous numerics|floating[- ]point (?:arithmetic|error|precision|formats?)|"
    r"homolog\w*|cohomolog\w*|homotop\w*|persistent homology|topological (?:data analysis|spaces?|invariants?|manifolds?)|"
    r"simplicial (?:complex\w*|sets?)|knot (?:theory|invariants?|polynomials?|diagrams?)|knots and links|braid groups?|3-manifolds?|"
    r"(?:smooth|riemannian|hyperbolic|differentiable|symplectic|kähler|kahler) (?:manifolds?|geometry)|manifolds?|riemannian|"
    r"differential (?:geometry|forms?|equations?|topology|algebra)|discrete differential|geodesic distance|curvature flow|"
    r"computational geometry|convex (?:hulls?|polytopes?|geometry|analysis|sets?|optimi[sz]ation|functions?|programming)|polytopes?|polyhedra|polyhedral|"
    r"voronoi|delaunay|triangulations?|tropical geometry|toric (?:varieties|geometry)|projective (?:geometry|planes?|spaces?)|"
    r"hyperbolic (?:geometry|plane|tilings?)|non-euclidean|euclidean geometry|penrose tilings?|aperiodic|tessellations?|"
    r"(?:real|complex|functional|harmonic|fourier|numerical|convex|nonsmooth|stochastic|asymptotic|spectral|matrix|tensor|"
    r"multivariate|bayesian|survival|regression|time series|topological|combinatorial|dimensional|error|stability|sensitivity) analysis|"
    r"fourier (?:transforms?|series|coefficients)|fast fourier|wavelets?|harmonic functions?|special functions?|bessel functions?|"
    r"hypergeometric|gamma function|elliptic (?:integrals?|functions?)|orthogonal polynomials?|legendre polynomials?|chebyshev|"
    r"fractals?|mandelbrot|julia sets?|complex dynamics|conformal (?:maps?|mappings?)|measure theory|lebesgue|"
    r"calculus|integrals?|integration (?:by parts|of functions?)|derivatives? of|taylor series|power series|limits? of|"
    r"(?:ordinary|partial|stochastic|delay|fractional|algebraic|integro)[- ]differential equations?|odes?|pdes?|sdes?|"
    r"initial value problems?|boundary value problems?|dynamical systems?|chaos theory|chaotic (?:systems?|dynamics|attractors?|maps?)|"
    r"bifurcations?|lyapunov|strange attractors?|lorenz (?:system|attractor)|ergodic|numerical continuation|"
    r"finite elements?|finite differences?|finite volumes?|spectral (?:methods?|elements?|collocation)|galerkin|"
    r"boundary element|integral equations?|numerical (?:analysis|methods?|linear algebra|integration|solutions?|computation|"
    r"approximation|schemes?|simulation|optimization|differentiation|stability|quadrature)|"
    r"eigenvalues?|eigenvectors?|eigen ?(?:solvers?|decomposition|problems?)|singular value decomposition|svd|"
    r"matri(?:x|ces) (?:factori[sz]ation|decompositions?|computations?|algebra|multiplication|inversion|exponential|functions?|equations?|completion|theory)|"
    r"sparse (?:matri(?:x|ces)|linear|solvers?|direct)|linear (?:systems?|solvers?|equations?|programming|algebra|least squares)|"
    r"blas|lapack|scalapack|krylov|conjugate gradients?|gmres|multigrid|preconditioner\w*|least squares|"
    r"interpolation|extrapolation|approximation theory|splines?|b-splines?|nurbs|quadrature|cubature|root[- ]finding|newton'?s method|"
    r"automatic differentiation|algorithmic differentiation|autodiff|dual numbers|"
    r"(?:mathematical|convex|linear|integer|mixed[- ]integer|nonlinear|quadratic|semidefinite|conic|cone|global|combinatorial|"
    r"discrete|stochastic|robust|multi-objective|multiobjective|derivative-free|black-box|constrained|unconstrained|bilevel|"
    r"dynamic|geometric|numerical|continuous) (?:optimi[sz]ation|programming)|"
    r"operations research|optimi[sz]ation (?:solvers?|problems?|algorithms?|models?|modeling|modelling|methods?|theory)|"
    r"lp solvers?|mip solvers?|milp|minlp|simplex (?:method|algorithm)|interior[- ]point|branch[- ]and[- ](?:bound|cut|price)|"
    r"column generation|lagrangian (?:relaxation|duality|dual)|augmented lagrangian|metaheuristics?|genetic algorithms?|"
    r"evolutionary (?:algorithms?|computation|strateg\w*)|simulated annealing|particle swarm|differential evolution|cma-es|tabu search|"
    r"ant colony|travell?ing salesman|vehicle routing|knapsack|bin packing|job[- ]shop|flow[- ]shop|scheduling problems?|"
    r"optimal transport|wasserstein|"
    r"probability (?:theory|distributions?|density|measures?|spaces?|generating)|probabilistic (?:programming|models?|inference)|"
    r"stochastic (?:processes?|calculus|simulation|models?|integrals?|volatility|optimi[sz]ation)|markov (?:chains?|processes?|decision processes?|models?)|"
    r"monte carlo|quasi-monte carlo|mcmc|metropolis[- ]hastings|gibbs sampl\w*|hamiltonian monte carlo|"
    r"bayesian (?:inference|statistics|models?|modell?ing|networks?|optimi[sz]ation|hierarchical)|"
    r"statistical (?:inference|computing|models?|modell?ing|tests?|testing|methods?|learning theory|software|package|distributions?|physics)|"
    r"mathematical statistics|hypothesis test\w*|confidence intervals?|maximum likelihood|likelihood (?:functions?|ratio)|"
    r"(?:linear|logistic|nonparametric|quantile|bayesian|polynomial|ridge|lasso|kernel) regression|regression models?|"
    r"generali[sz]ed linear models?|mixed[- ]effects? models?|time series (?:analysis|models?|forecasting)|arima|garch|"
    r"state[- ]space models? (?:for|in) (?:statistics|time series)|kalman filter\w*|survival analysis|extreme value|copulas?|"
    r"random (?:variables?|matri(?:x|ces)|graphs?|walks?|number generators?|fields?|processes?|sampling)|brownian motion|"
    r"point process\w*|queu(?:e|ei)ng theory|design of experiments|experimental design|kernel density|"
    r"graph theory|graph algorithms?|graph (?:coloring|colouring|isomorphism|invariants?|polynomials?|spectra|enumeration|drawing)|"
    r"spectral graph|planar graphs?|hamiltonian (?:cycles?|paths?)|eulerian|shortest paths?|minimum spanning|max(?:imum)?[- ]flow|"
    r"network flows?|matchings? in graphs|combinatori\w*|permutations?|partitions? of (?:integers?|sets?)|integer partitions?|"
    r"generating functions?|integer sequences?|oeis|collatz|ramsey|young tableaux|symmetric functions?|posets?|matroids?|hypergraphs?|"
    r"latin squares?|magic squares?|block designs?|exact cover|dancing links|"
    r"sat solvers?|satisfiability|smt solvers?|cdcl|constraint (?:satisfaction|programming|solvers?|solving)|"
    r"automated (?:reasoning|theorem prov\w*|deduction)|theorem prov\w*|first[- ]order logic|propositional logic|modal logic|"
    r"predicate logic|sequent calculus|natural deduction|resolution (?:prover|calculus)|superposition calculus|"
    r"set theory|zfc|ordinals?|cardinals?|model theory|proof theory|computability|turing machines?|recursive functions|busy beaver|"
    r"game theory|nash equilibri\w*|mechanism design|social choice|voting (?:theory|rules?|methods?)|cooperative games?|"
    r"control theory|optimal control|model predictive control|system identification|lqr|h-infinity|"
    r"inverse problems?|compressed sensing|compressive sensing|sparse recovery|tomographic reconstruction|regulari[sz]ation (?:methods?|theory|parameter)|"
    r"mathematical (?:biology|epidemiology|finance|economics|physics|modell?ing|models?|programming|olympiad|reasoning|logic|software)|"
    r"epidemic models?|compartmental models?|sir models?|seir|population dynamics|lotka-volterra|predator-prey|"
    r"option pricing|black-scholes|stochastic volatility|heston model|derivatives pricing|quantlib|actuarial|"
    r"information theory|shannon entropy|mutual information|kolmogorov complexity|channel capacity|"
    r"error[- ]correcting codes?|coding theory|reed[- ]solomon|ldpc|polar codes|bch codes?|hamming codes?|convolutional codes|"
    r"elliptic curve (?:cryptography|arithmetic|groups?|pairings?)|bilinear pairings?|isogen\w*|lattice-based|learning with errors|"
    r"number[- ]theoretic transform|modular exponentiation|"
    r"neural theorem prov\w*|math(?:ematical)? reasoning|math word problems?|minif2f|gsm8k|proofnet|putnambench|"
    r"symbolic regression|neural (?:odes?|operators?|differential equations?)|physics-informed neural|"
    r"manim|3blue1brown|geogebra|desmos|mathjax|katex|mathml|asciimath|latex (?:math|equations?|formulas?|formulae|ocr)|"
    r"(?:math|mathematical|equation|formula) (?:editor|input|keyboard|recognition|renderer)|graphing calculators?|function plott\w*|"
    r"olympiad|putnam|imo problems?|project euler|sagemath|sympy|maxima|pari/gp|gap system|macaulay2|singular cas|mathematica|"
    r"wolfram (?:language|mathematica|alpha)|maple cas|octave|scilab|matlab|julia language"
    r")\b",
    re.IGNORECASE,
)

TRAP_RE = re.compile(
    r"(?<![a-z0-9])(?:" + "|".join(re.escape(k) for k in TRAP_KEYWORDS) + r")(?![a-z0-9])",
    re.IGNORECASE,
)

GAME_CONTEXT_RE = re.compile(
    r"\b(game\w*|unity|unreal|godot|phaser|sprite\w*|platformer|pygame|love2d|monogame|"
    r"babylon\.?js|webgl game|cocos|roblox|minecraft|bevy|raylib|sfml|libgdx|shader toy)\b",
    re.IGNORECASE,
)

SCIENTIFIC_CONTEXT_RE = re.compile(
    r"\b(research|scientific|paper|arxiv|doi|journal|numerical|theorem\w*|proofs?|"
    r"solver|equation\w*|algebra\w*|geometr\w*|topolog\w*|combinatori\w*|game theory|nash|"
    r"probabilit\w*|statistic\w*|optimi[sz]ation|matri(?:x|ces)|lattice|polynomial\w*|"
    r"olympiad|education\w*|teach\w*|learn\w*)\b",
    re.IGNORECASE,
)

# Topics so generic that a game/graphics repo can carry them without being mathematical software
GENERIC_MATH_TOPICS = {
    "math", "maths", "mathematics", "mathematical", "linear-algebra", "algebra", "calculus", "quaternions",
    "probability", "permutations", "fractal", "fractals", "monte-carlo", "random-walk", "boolean-algebra",
}

# Code hosted on a mathematics institution's own forge is mathematical software by provenance
TRUSTED_MATH_HOSTS = {
    "plmlab.math.cnrs.fr", "pari.math.u-bordeaux.fr", "git.sagemath.org", "gitlab.math.ethz.ch",
    "gitlab.math.tu-dresden.de", "gitlab.mis.mpg.de", "git.math.uzh.ch", "foss.heptapod.net/isa-afp",
    "gitlab.mpi-sws.org", "isa-afp.org", "www.isa-afp.org", "coq.inria.fr", "rocq-prover.org",
}


def _url_host(url: str) -> str:
    m = re.match(r"https?://([^/]+)(/[^/]+)?", (url or "").strip().lower())
    if not m:
        return ""
    host = m.group(1)
    if host in ("bitbucket.org", "foss.heptapod.net") and m.group(2):
        return f"{host}{m.group(2)}"
    return host


def _norm_text(repo: dict[str, Any]) -> str:
    parts = [
        repo.get("full_name") or "",
        repo.get("description") or "",
        " ".join(repo.get("topics") or []),
        repo.get("readme_snippet") or "",
    ]
    return " ".join(parts).lower()


_CALC_RE = re.compile(r"(?<![a-z])calc(?:ulator)?s?(?![a-z])")
_CALC_KEEP_RE = re.compile(
    r"computer algebra|symbolic|graphing|arbitrary[- ]precision|cas\b|programmable|rpn|reverse polish|"
    r"matrix|complex numbers|unit conversion engine|interval|numworks|ti-8\d|hp-?\d\d|scientific calculator engine",
    re.IGNORECASE,
)
_STATS_PRODUCT_RE = re.compile(
    r"\b(github|readme|profile|dashboard|discord|telegram|twitch|youtube|instagram|twitter|player|players|football|soccer|"
    r"basketball|nba|nfl|cricket|covid\w*|corona\w*|server|website|analytics|wakatime|spotify|steam|bot|game|games|"
    r"fps|ping|traffic|visitors?|commits?|contributions?|leaderboard)\b",
    re.IGNORECASE,
)
_OPT_PRODUCT_RE = re.compile(
    r"\b(seo|images?|png|jpe?g|webp|svg|gif|bundle|webpack|vite|windows|pc|booster|fps|performance|database|query|sql|"
    r"compiler|bytecode|wasm|css|html|react|vue|website|webpage|android|battery|ram|startup|boot|registry|gpu driver)\b",
    re.IGNORECASE,
)
_MATRIX_PRODUCT_RE = re.compile(
    r"\b(matrix\.org|synapse|element|homeserver|chat|messag\w*|bot|bridge|led|leds|rgb|keyboard|keypad|rain|neopixel|"
    r"arduino|esp32|esp8266|display|e2ee|federation)\b",
    re.IGNORECASE,
)
_LEAN_PRODUCT_RE = re.compile(r"\b(startup|six sigma|manufacturing|kanban|agile|canvas|lean ux|lean coffee)\b", re.IGNORECASE)
_EXERCISE_MARKER_RE = re.compile(
    r"(?<![a-z])(?:leetcode|leet[ -]code|leecode|hackerrank|codeforces|codechef|atcoder|geeksforgeeks|"
    r"interview[ -](?:questions?|prep(?:aration)?|guide)|coding[ -]interviews?|competitive[ -]programming|"
    r"compititive[ -]programming|cp[ -]algorithms)(?![a-z])"
)
# Formal-proof and SAT datasets built from exercise sites are mathematics in their own right
_EXERCISE_EXEMPT_TOPICS = frozenset({
    "theorem-proving", "lean4", "lean", "coq", "rocq", "isabelle", "agda", "autoformalization",
    "formal-verification", "sat-solver", "satisfiability",
})
_CS_EXERCISE_RE = re.compile(
    r"\b(leetcode|leet code|hackerrank|codeforces|codechef|atcoder|geeksforgeeks|interview|dsa|"
    r"data structures (?:and|&) algorithms|competitive programming|coding challenges?|100 ?days ?of ?code)\b",
    re.IGNORECASE,
)


# Registry placeholders: npm name-squat holders, tutorial uploads and smoke-test packages
_PLACEHOLDER_DESC_RE = re.compile(
    r"^\s*(?:security holding package|an? example (?:of creating an? )?(?:npm |python )?package|example (?:function|module)|"
    r"test ?package|testing package|test deploy\w*|my (?:first|second) (?:npm |python )?(?:package|module|library)|"
    r"moj (?:prvi|drugi) modul|hello,? world)\b",
    re.IGNORECASE,
)

# General-purpose package registries publish anything; a standalone record from one needs evidence
# of use. Monthly downloads for npm/PyPI (ecosyste.ms), lifetime downloads for the others.
# Maven and Go report no downloads, so only repository stars count there.
REGISTRY_USAGE_FLOORS: dict[str, int | None] = {
    "npm": 500, "pypi": 300, "cargo": 5000, "nuget": 5000, "hackage": 500, "rubygems": 5000,
    "maven": None, "go": None,
}
REGISTRY_STAR_FLOOR = 10

# A GitHub repo with 0-1 stars (usually only its author's) is kept only when a curated channel vouches
# for it. General registries (PyPI, npm, crates.io, Hugging Face) accept any upload, so they do not count.
GITHUB_MIN_STARS = 2
VOUCHING_SIGNALS = frozenset({
    "seed", "org", "joss", "awesome", "arxiv", "readme", "afp", "lean", "rocq", "cas", "netlib", "swmath",
    "academic", "zenodo", "openalex", "cran", "julia", "spack", "debian", "conda", "matlab",
})


# From this many stars up, a GitHub repository linked only from swMATH needs mathematical evidence of its own
SWMATH_GITHUB_TRUST_MAX_STARS = 1000


def _registry_prefix(lower_name: str) -> str:
    return lower_name.split(":", 1)[0] if ":" in lower_name else ""


# PyPI, npm and crates.io let an author attach any keyword, so one keyword can be all the mathematics a package
# has: a weather client tagged "katex", string templates tagged "interpolation", a prompt tool tagged "pde".
# The rule acts only on keywords that have such an everyday sense, only when the name, description and other
# keywords hold no mathematical vocabulary, and only when they name the product the package really is.
EVERYDAY_MATH_KEYWORDS = frozenset({
    "katex", "mathjax", "mathml", "fft", "interpolation", "pde", "ode", "quadrature",
    "math", "maths", "mathematics", "algebra", "probability",
})
_PRODUCT_WORDS_RE = re.compile(
    r"\b(?:markdown|docx|html5?|xhtml|dom|xml|svg|css|wysiwyg|rich-?text|editors?|blogs?|blogging|cms|comments|cdn|"
    r"chat\w*|e?mails?|smtp|mailer|templat(?:es?|ing)|gettext|i18n|l10n|internationali[sz]ation|locali[sz]ation|"
    r"translations?|knockout|shell|macros?|tween\w*|easing|animations?|shaders?|glsl\w*|gradients?|colou?rs?|palettes?|"
    r"audio\w*|sound\w*|music|lyrics|podcasts?|speech|whistle|alarms?|homekit|homebridge|weather|osgi|eclipse|prompts?|"
    r"encoders?|slides?|presentations?|pdf|epub|themes?|vscode|vs ?code|obsidian|claude|chatgpt|ai agents?)\b"
)
_MATH_VOCAB_RE = re.compile(
    r"\b(?:math(?!ml|jax)\w*|numer\w*|numbers?|digits?|arithmetics?|algebra\w*|geometr\w*|topolog\w*|calcul\w*|"
    r"matri(?:x|ces)|vectors?|tensors?|polynom\w*|equations?|formulas?|theor\w*|proofs?|statistic\w*|distributions?|"
    r"probabilit\w*|stochastic|random\w*|bayes\w*|regression|estimat\w*|optimi[sz]\w*|solvers?|graphs?|algorithms?|"
    r"fourier|fftw?|wavelets?|dsp|signals?|spectrogra\w*|mfcc|cepstr\w*|differential|integrals?|integrators?|quadrature|"
    r"resampl\w*|imputation|approximat\w*|splines?|b[e\u00e9]zier|curves?|manifolds?|mesh(?:es)?|polygons?|triangul\w*|"
    r"lattices?|primes?|factori\w*|combinator\w*|permutations?|monte|markov|dynamical|chaos|fractals?|simulat\w*|"
    r"scientific|decimals?|big-?ints?|precision|quaternions?|physics|quantum|sparse-?grids?|ndarrays?|scijs|numpy|scipy)\b"
    r"|\u516c\u5f0f|\u6570\u5b66"  # formula, mathematics
)


def keyword_only_product(repo: dict[str, Any], signals: set[str]) -> str | None:
    """The lone keyword that let a non-mathematical registry package in, else None."""
    full_name = str(repo.get("full_name") or "").strip().lower()
    if _registry_prefix(full_name) not in REGISTRY_USAGE_FLOORS:
        return None
    if {ns for s in signals if (ns := normalize_source(s))} - {"pypi", "npm", "crates"}:
        return None  # a curated or scholarly channel lists it too
    name = full_name.split(":", 1)[1]
    desc = str(repo.get("description") or "").lower()
    topics = {str(t).lower() for t in repo.get("topics") or []}
    evidence = {m.lower() for m in STRONG_MATH_TERMS_RE.findall(_norm_text(repo))} | (topics & STRICT_MATH_TOPICS)
    if len(evidence) != 1 or not evidence <= EVERYDAY_MATH_KEYWORDS or STRONG_MATH_TERMS_RE.search(f"{name} {desc}"):
        return None
    keyword = next(iter(evidence))
    rest = re.sub(r"[_/@.]", " ", f"{name} {desc} {' '.join(sorted(topics - {keyword}))}")
    return keyword if _PRODUCT_WORDS_RE.search(rest) and not _MATH_VOCAB_RE.search(rest) else None


def score_math_relevance(
    repo: dict[str, Any],
    signals: set[str],
    seed_entry: dict[str, Any] | None = None,
    math_orgs: set[str] | None = None,
) -> tuple[bool, int, str]:
    """
    Decide whether a repo/tool from any platform is genuinely mathematical software.
    Returns (accepted, score, reason).
    """
    full_name = (repo.get("full_name") or "").strip()
    lower_name = full_name.lower()
    unprefixed_name = lower_name.split(":", 1)[1] if ":" in lower_name else lower_name
    owner = unprefixed_name.split("/")[0] if "/" in unprefixed_name else ""
    platform = normalize_platform(repo.get("platform") or "github")
    norm_signals = {ns for s in signals if (ns := normalize_source(s))}

    if lower_name in HARD_BLOCKED_REPOS or unprefixed_name in HARD_BLOCKED_REPOS:
        return False, -100, "hard_blocked"

    if seed_entry is not None:
        return True, 120, "seed"

    if repo.get("is_fork"):
        return False, -50, "fork"

    desc = (repo.get("description") or "").strip()
    topics = {t.lower() for t in (repo.get("topics") or [])}
    stars = int(repo.get("stars") or 0)
    downloads = int(repo.get("downloads") or 0)
    has_release = bool(repo.get("release_tag"))

    text = _norm_text(repo)
    head_text = f"{lower_name} {desc.lower()} {' '.join(sorted(topics))}"

    if _PLACEHOLDER_DESC_RE.search(desc):
        return False, -30, "placeholder"

    registry = _registry_prefix(lower_name)
    if platform != "github" and registry in REGISTRY_USAGE_FLOORS and not (
        norm_signals & {"afp", "lean", "rocq", "cas", "netlib", "swmath", "academic", "joss", "openalex"}
    ):
        floor = REGISTRY_USAGE_FLOORS[registry]
        if stars < REGISTRY_STAR_FLOOR and (floor is None or downloads < floor):
            return False, -20, "registry_low_usage"
    if platform != "github" and (keyword := keyword_only_product(repo, norm_signals)):
        return False, -20, f"keyword_only:{keyword}"

    trap_hits = TRAP_RE.findall(text)
    head_trap_hits = TRAP_RE.findall(head_text)
    math_hits = STRONG_MATH_TERMS_RE.findall(text)
    unique_math_hits = {m.lower() for m in math_hits}
    strict_topic_hits = topics & STRICT_MATH_TOPICS
    specific_topic_hits = strict_topic_hits - GENERIC_MATH_TOPICS
    # swMATH lists every package cited in the mathematical literature, compilers, web frameworks and
    # reverse-engineering suites included (TypeScript, gRPC, Ghidra). For a popular GitHub repository a
    # swMATH link says "some paper used this", not "this is mathematical software", so it does not stand
    # in for mathematical evidence there. Small research repositories, which swMATH mostly links because a
    # paper published them, keep it, and so do standalone swMATH records: they have nothing else to go on.
    vertical_signals = (
        norm_signals - {"swmath"}
        if platform == "github" and stars >= SWMATH_GITHUB_TRUST_MAX_STARS
        else norm_signals
    )
    curated_vertical = bool(vertical_signals & {"afp", "lean", "rocq", "cas", "netlib", "swmath", "academic"})

    # Homonym traps unless counterbalanced by strong mathematical evidence
    if trap_hits and len(unique_math_hits) < 2 and not strict_topic_hits and not curated_vertical:
        return False, -40, f"trap:{trap_hits[0].lower()}"
    if head_trap_hits and len(unique_math_hits) < 3 and not specific_topic_hits and not curated_vertical:
        # Product-like traps in the name/description/topics beat a lone generic "math" topic
        return False, -45, f"trap:{head_trap_hits[0].lower()}"

    # Game-only vector maths and math toys for games
    if GAME_CONTEXT_RE.search(head_text) and not SCIENTIFIC_CONTEXT_RE.search(head_text) and stars < 300:
        if len(unique_math_hits) < 2 and not specific_topic_hits:
            return False, -35, "trap:game_math"

    # Toy calculator apps (keep CAS, graphing, RPN and arbitrary-precision calculators)
    if _CALC_RE.search(head_text) and not _CALC_KEEP_RE.search(text) and stars < 150 and not curated_vertical:
        if len(unique_math_hits) < 2 and not (specific_topic_hits - {"graphing-calculator"}):
            return False, -35, "trap:toy_calculator"

    # LeetCode / interview / competitive-programming dumps
    if _CS_EXERCISE_RE.search(head_text) and len(unique_math_hits) < 2 and not specific_topic_hits:
        return False, -35, "trap:cs_exercises"
    # Explicit exercise or interview-prep collections stay out whatever vocabulary they use, unless curated
    if (
        _EXERCISE_MARKER_RE.search(head_text)
        and not re.search(r"project[ -]?euler", head_text)
        and not (topics & _EXERCISE_EXEMPT_TOPICS)
        and not (norm_signals & (VOUCHING_SIGNALS - {"readme"}))
        and not (owner and owner in {o.lower() for o in (math_orgs or set())})
    ):
        return False, -35, "trap:cs_exercises"

    # "statistics" products: GitHub/README stats cards, sports or COVID dashboards
    if (topics & {"statistics", "stats", "statistic"} or re.search(r"(?<![a-z])stats?(?![a-z])|statistics", lower_name)) and not (
        specific_topic_hits & {
            "mathematical-statistics", "statistical-inference", "statistical-computing", "bayesian-statistics",
            "bayesian-inference", "hypothesis-testing", "survival-analysis", "probability", "probability-theory",
            "probability-distributions", "mcmc", "stan", "pymc", "probabilistic-programming", "time-series-analysis",
            "multivariate-statistics", "nonparametric-statistics", "design-of-experiments", "stochastic-processes",
        }
    ):
        if _STATS_PRODUCT_RE.search(head_text) and len(unique_math_hits) < 2:
            return False, -40, "trap:stats_product"

    # Non-mathematical "optimization"
    if (topics & {"optimization", "optimizer", "optimize"} or re.search(r"optimi[sz]\w*", lower_name)) and not specific_topic_hits:
        if _OPT_PRODUCT_RE.search(head_text) and len(unique_math_hits) < 2:
            return False, -40, "trap:non_math_optimization"

    # Matrix protocol / LED matrices / Matrix digital rain
    if ("matrix" in topics or re.search(r"(?<![a-z])matrix(?![a-z])", lower_name)) and not specific_topic_hits:
        if _MATRIX_PRODUCT_RE.search(head_text) and len(unique_math_hits) < 2:
            return False, -40, "trap:matrix_homonym"

    # Lean manufacturing / Lean startup
    if ("lean" in topics or re.search(r"(?<![a-z])lean(?![a-z0-9])", lower_name)) and _LEAN_PRODUCT_RE.search(head_text):
        if len(unique_math_hits) < 2:
            return False, -40, "trap:lean_management"

    score = 0
    pure_math_orgs = ({o.lower() for o in math_orgs} - MEGA_NON_MATH_ORGS) if math_orgs else set()
    is_trusted_math_org = bool(owner and owner in pure_math_orgs)
    if is_trusted_math_org:
        score += 35
    if "org" in norm_signals and owner not in MEGA_NON_MATH_ORGS:
        score += 15
    if "joss" in norm_signals:
        score += 15
    if "awesome" in norm_signals:
        score += 15
    if "readme" in norm_signals:
        score += 15
    if "arxiv" in norm_signals:
        score += 20

    # Multi-platform provenance weights (mathematics-dedicated registries vs general platforms)
    if norm_signals & {"afp", "lean", "rocq", "cas", "netlib"}:
        score += 35
    if "academic" in norm_signals:
        score += 30
    if "swmath" in norm_signals:
        score += 30
    if "openalex" in norm_signals:
        score += 30 if (unique_math_hits or strict_topic_hits) else 10
    if norm_signals & {"julia", "matlab", "spack", "debian", "cran"}:
        score += 15
    if norm_signals & {"gitlab", "zenodo", "sourceforge", "conda", "pypi", "huggingface", "crates", "npm"}:
        score += 10

    ambig_topic_hits = topics & AMBIGUOUS_TOPICS
    score += min(60, len(strict_topic_hits) * 30)
    if ambig_topic_hits and not strict_topic_hits:
        score += 10

    score += min(45, len(unique_math_hits) * 15)

    trusted_verticals = {"afp", "lean", "rocq", "cas", "netlib", "academic", "swmath"}
    has_trusted_vertical = bool(vertical_signals & trusted_verticals)
    hint_topics = {t for t in topics if t in _ARXIV_TOPIC_TO_SUB or t in _MSC_TOPIC_TO_SUB}
    if hint_topics and owner not in MEGA_NON_MATH_ORGS and not (stars >= 3000 and not unique_math_hits and not strict_topic_hits):
        has_trusted_vertical = True
        score += 10
    if CRAN_VIEW_TOPIC in topics and "cran" in norm_signals and topics & set(_CRAN_VIEW_TO_SUB):
        # Listed in a curated CRAN Task View for mathematics or statistics
        has_trusted_vertical = True
        score += 15
    if _url_host(str(repo.get("url") or "")) in TRUSTED_MATH_HOSTS and not trap_hits:
        has_trusted_vertical = True
        score += 25
    has_clean_math_org = is_trusted_math_org and bool(desc) and not trap_hits

    # Reject generic awesome lists lacking explicit mathematical evidence
    if (
        ("awesome" in norm_signals or "awesome" in lower_name)
        and not unique_math_hits
        and not strict_topic_hits
        and not has_clean_math_org
    ):
        return False, score, "awesome_non_math"

    # Require explicit mathematical evidence unless from a math-dedicated vertical or a clean math org
    if not unique_math_hits and not strict_topic_hits and not has_trusted_vertical and not has_clean_math_org:
        reason = "non_github_no_math_evidence" if platform != "github" else "no_math_evidence"
        return False, score, reason

    # Topic-only "math" homework dumps with nothing else to go on
    if (
        platform == "github"
        and stars == 0
        and not desc
        and not has_release
        and not (norm_signals & {"org", "joss", "awesome", "seed", "arxiv"} | trusted_verticals)
    ):
        return False, 0, "empty_zero_star"

    if platform != "github" and stars == 0 and downloads == 0 and not desc and not has_trusted_vertical:
        return False, 0, "empty_record"

    if (
        platform == "github"
        and stars < GITHUB_MIN_STARS
        and not (norm_signals & VOUCHING_SIGNALS)
        and not has_trusted_vertical
        and not is_trusted_math_org
    ):
        return False, score, "low_signal"

    if score >= 25:
        return True, score, "accepted"

    return False, score, "insufficient_evidence"


# Back-compat alias (merge/crawler code ported from OpenChemIndex/OpenMathIndex)
score_relevance = score_math_relevance


# ---------------------------------------------------------------------------
# Multi-Domain & Subfield Classification Rules
# ---------------------------------------------------------------------------

SUBCATEGORY_RULES: dict[str, list[str]] = {
    # 1. Algebra & Number Theory
    "group-representation": ["group theory", "group-theory", "finite groups", "finite group", "permutation groups", "permutation group", "permutation-groups", "gap-system", "gap system", "gap package", "character table", "character tables", "representation theory", "representation-theory", "representations", "lie algebra", "lie algebras", "lie-algebra", "lie group", "lie groups", "lie-groups", "root system", "root systems", "weyl group", "coxeter group", "coxeter groups", "braid group", "symmetric group", "matrix groups", "group cohomology", "group actions", "cayley graph", "presentations of groups", "coset enumeration", "todd-coxeter", "nilpotent groups", "solvable groups", "p-groups", "small groups", "atlas of group representations", "meataxe", "modular representations", "quantum groups", "hopf algebras", "kac-moody", "crystal bases", "lie theory", "atlas of lie groups"],
    "rings-commutative-homological": ["ring theory", "ring-theory", "commutative algebra", "commutative-algebra", "homological algebra", "homological-algebra", "abstract algebra", "abstract-algebra", "universal algebra", "universal-algebra", "rings", "ideals", "modules over", "free resolution", "free resolutions", "syzygies", "syzygy", "local cohomology", "noncommutative algebra", "non-commutative algebra", "associative algebras", "algebraic structures", "monoids", "semigroups", "semigroup", "quasigroups", "boolean algebras", "homalg", "derived categories", "chain complexes", "spectral sequences", "galois theory", "galois-theory", "field extensions", "algebra", "algebraic"],
    "number-theory": ["number theory", "number-theory", "computational number theory", "computational-number-theory", "algebraic number theory", "algebraic-number-theory", "analytic number theory", "analytic-number-theory", "prime numbers", "prime-numbers", "primes", "prime", "primality", "primality test", "primality-test", "primality testing", "prime sieve", "sieve of eratosthenes", "integer factorization", "integer-factorization", "factorization", "number field sieve", "quadratic sieve", "elliptic curve method", "ecm", "cado-nfs", "pari", "pari-gp", "pari/gp", "modular forms", "modular-forms", "elliptic curves", "elliptic-curves", "l-functions", "l-function", "lmfdb", "zeta function", "riemann zeta", "riemann-zeta", "riemann hypothesis", "riemann-hypothesis", "dirichlet characters", "diophantine", "diophantine-equations", "diophantine equations", "p-adic", "p-adic numbers", "continued fractions", "number fields", "class groups", "class field theory", "abelian varieties", "hecke", "nemo", "goldbach", "twin primes", "mersenne", "mersenne primes", "perfect numbers", "arithmetic functions", "modular arithmetic", "chinese remainder theorem", "quadratic forms", "theta functions"],
    "finite-fields-lattices": ["finite fields", "finite-fields", "finite field", "galois field", "galois-field", "gf(2)", "galois fields", "lattice reduction", "lattice-reduction", "lll", "fplll", "bkz", "shortest vector problem", "closest vector problem", "integer lattices", "lattice basis", "geometric algebra", "geometric-algebra", "clifford algebra", "clifford-algebra", "quaternions", "quaternion", "octonions", "octonion", "dual quaternions", "exterior algebra", "grassmann algebra", "hypercomplex numbers", "polynomials over finite fields", "irreducible polynomials", "primitive polynomials", "linear algebra over finite fields", "m4ri"],
    "category-higher-algebra": ["category theory", "category-theory", "categorical", "applied category theory", "monoidal categories", "string diagrams", "topos", "topos theory", "functors", "natural transformations", "adjunctions", "operads", "higher category theory", "infinity categories", "simplicial sets", "catlab", "algebraicjulia", "globular", "homotopy theory", "model categories", "sheaves", "sheaf theory"],
    # 2. Computer Algebra & Symbolic Computation
    "cas-systems": ["computer algebra", "computer-algebra", "computer algebra system", "computer-algebra-system", "cas", "sympy", "sagemath", "sage", "maxima", "wxmaxima", "giac", "xcas", "fricas", "axiom", "reduce", "reduce algebra", "mathics", "yacas", "symengine", "mathematica", "wolfram", "wolfram-language", "wolfram language", "wolfram-mathematica", "maple", "magma", "singular", "macaulay2", "cocoa", "gap", "oscar", "oscar-system", "form", "cadabra", "ginac", "symbolics.jl", "symbolics", "diofant", "mathpiper", "math kernel", "algebra system", "symbolic engine", "symbolic math", "symbolic-math", "symbolic mathematics", "symbolic-mathematics", "symbolic computation", "symbolic-computation", "symbolic algebra", "symbolic-algebra", "cas engine"],
    "polynomial-systems": ["groebner basis", "groebner-basis", "gröbner basis", "grobner basis", "grobner-basis", "groebner bases", "gröbner bases", "polynomial system", "polynomial systems", "polynomial solver", "polynomial-solver", "polynomial equations", "polynomial system solving", "homotopy continuation", "numerical algebraic geometry", "bertini", "phcpack", "homotopycontinuation.jl", "msolve", "resultant", "resultants", "triangular sets", "regular chains", "cylindrical algebraic decomposition", "cad", "real algebraic geometry", "quantifier elimination", "sum of squares", "sos programming", "polynomial optimization", "polynomial", "polynomials", "multivariate polynomials", "polynomial factorization", "polynomial arithmetic", "f4 algorithm", "f5 algorithm", "buchberger"],
    "symbolic-calculus": ["symbolic differentiation", "symbolic-differentiation", "symbolic integration", "symbolic-integration", "risch algorithm", "rubi", "rule-based integration", "integration rules", "antiderivative", "antiderivatives", "indefinite integrals", "symbolic summation", "holonomic functions", "creative telescoping", "hypergeometric summation", "recurrence relations", "difference equations", "expression simplification", "simplification", "term rewriting", "rewriting system", "expression trees", "expression parser", "math expression", "math expressions", "math parser", "expression evaluator", "formula parser", "derivative calculator", "integral calculator", "limit calculator", "series expansion", "taylor series", "asymptotic expansion", "symbolic tensors", "e-graphs", "egg"],
    "exact-arithmetic": ["arbitrary precision", "arbitrary-precision", "multiple precision", "multiple-precision", "multiprecision", "bignum", "big integer", "big-integer", "bigint", "bigdecimal", "big decimal", "big number", "big numbers", "gmp", "gmplib", "mpfr", "mpc", "flint", "arb", "arblib", "calcium", "mpmath", "gmpy2", "boost multiprecision", "exact arithmetic", "exact-arithmetic", "exact real arithmetic", "rational numbers", "rational-numbers", "fractions", "decimal arithmetic", "decimal floating point", "posit arithmetic", "unum", "fixed-point arithmetic", "modular integers", "number formatting", "high precision", "high-precision"],
    # 3. Geometry & Topology
    "algebraic-geometry": ["algebraic geometry", "algebraic-geometry", "algebraic varieties", "algebraic variety", "schemes", "toric varieties", "toric geometry", "tropical geometry", "tropical-geometry", "gfan", "intersection theory", "chow rings", "schubert calculus", "moduli spaces", "sheaf cohomology", "hodge theory", "birational geometry", "plane curves", "algebraic curves", "riemann surfaces", "elliptic surfaces", "enumerative geometry", "macaulay2 package", "singular library"],
    "computational-geometry": ["computational geometry", "computational-geometry", "cgal", "geos", "convex hull", "convex-hull", "voronoi", "voronoi diagram", "delaunay", "delaunay triangulation", "delaunay-triangulation", "triangulation", "polygon triangulation", "constrained delaunay", "mesh generation", "meshing", "tetrahedral mesh", "tetgen", "triangle mesh", "polygon clipping", "boolean operations on polygons", "clipper", "geometric predicates", "robust predicates", "exact geometric computation", "point location", "kd-tree", "range searching", "line segment intersection", "minkowski sum", "alpha shapes", "medial axis", "straight skeleton", "polygon offsetting", "geometry library", "2d geometry", "3d geometry", "spatial algorithms", "euclidean geometry", "euclidean-geometry", "geometry", "geometric algorithms", "shapely"],
    "differential-geometry": ["differential geometry", "differential-geometry", "discrete differential geometry", "discrete-differential-geometry", "riemannian geometry", "riemannian-geometry", "riemannian manifold", "riemannian-manifold", "riemannian manifolds", "manifolds", "manifold", "manifold optimization", "optimization on manifolds", "manopt", "pymanopt", "geomstats", "geoopt", "geodesics", "geodesic", "curvature", "gaussian curvature", "mean curvature", "differential forms", "exterior calculus", "discrete exterior calculus", "tensor calculus", "tensor-calculus", "christoffel symbols", "sagemanifolds", "geometry processing", "geometry-processing", "libigl", "geometry-central", "polyscope", "surface parameterization", "conformal geometry", "minimal surfaces", "information geometry", "symplectic geometry", "hyperbolic geometry", "hyperbolic-geometry", "non-euclidean", "non-euclidean-geometry", "projective geometry", "projective-geometry", "spherical geometry"],
    "convex-polytopes": ["polytopes", "polytope", "polyhedra", "polyhedron", "polyhedral", "polymake", "normaliz", "latte", "lattice points", "ehrhart", "4ti2", "convex geometry", "convex-geometry", "convex polytopes", "zonotopes", "hyperplane arrangements", "oriented matroids", "topcom", "cdd", "cddlib", "vertex enumeration", "facet enumeration", "tilings", "tiling", "penrose tiling", "penrose-tiling", "aperiodic tiling", "aperiodic-tiling", "tessellation", "tessellations", "wallpaper groups", "crystallographic groups", "sphere packing", "packing problems", "kissing number", "lattice polytopes", "minkowski", "mixed volumes"],
    "topology-knots": ["topology", "algebraic topology", "algebraic-topology", "knot theory", "knot-theory", "knots", "knot invariants", "jones polynomial", "khovanov homology", "knot floer", "low-dimensional topology", "low-dimensional-topology", "3-manifolds", "3-manifold", "hyperbolic 3-manifolds", "snappy", "regina", "normal surfaces", "triangulated manifolds", "simplicial complex", "simplicial-complex", "simplicial complexes", "homology", "cohomology", "homotopy groups", "fundamental group", "covering spaces", "cw complex", "kenzo", "effective homology", "surfaces", "mapping class group", "braids", "links", "4-manifolds", "general topology", "point-set topology", "topological spaces"],
    "tda": ["topological data analysis", "topological-data-analysis", "tda", "persistent homology", "persistent-homology", "persistence diagrams", "persistence diagram", "persistence landscapes", "barcodes", "gudhi", "ripser", "dionysus", "giotto-tda", "scikit-tda", "kepler mapper", "mapper algorithm", "mapper", "vietoris-rips", "cech complex", "alpha complex", "witness complex", "zigzag persistence", "multiparameter persistence", "discrete morse theory", "javaplex", "phat", "eirene", "perseus"],
    # 4. Analysis
    "real-complex-analysis": ["real analysis", "real-analysis", "complex analysis", "complex-analysis", "complex numbers", "complex functions", "complex function plot", "domain coloring", "domain colouring", "conformal mapping", "conformal-mapping", "conformal maps", "schwarz-christoffel", "riemann mapping", "analytic continuation", "residue theorem", "measure theory", "measure-theory", "lebesgue", "functional analysis", "functional-analysis", "operator theory", "banach spaces", "hilbert spaces", "calculus", "multivariable calculus", "multivariable-calculus", "vector calculus", "vector-calculus", "limits", "derivatives", "integrals", "integration", "sequences and series", "convergence", "inequalities", "convex analysis", "nonsmooth analysis", "potential theory", "harmonic functions", "several complex variables", "complex variables"],
    "harmonic-wavelets": ["fourier analysis", "fourier-analysis", "fourier transform", "fourier-transform", "fourier series", "fft", "fast fourier transform", "fftw", "pocketfft", "nfft", "non-uniform fft", "nufft", "finufft", "discrete fourier transform", "dft", "harmonic analysis", "harmonic-analysis", "wavelets", "wavelet", "wavelet transform", "wavelet-transform", "pywavelets", "pywt", "shearlets", "curvelets", "frames", "time-frequency analysis", "short-time fourier transform", "stft", "gabor", "spherical harmonics", "hankel transform", "laplace transform", "z-transform", "mellin transform", "radon transform", "hilbert transform", "convolution", "sparse fft", "sampling theory", "uncertainty principle"],
    "special-functions": ["special functions", "special-functions", "bessel functions", "bessel function", "gamma function", "gamma-function", "beta function", "hypergeometric", "hypergeometric functions", "elliptic functions", "elliptic integrals", "jacobi elliptic", "polylogarithm", "lambert w", "orthogonal polynomials", "orthogonal-polynomials", "legendre polynomials", "hermite polynomials", "laguerre polynomials", "jacobi polynomials", "chebyshev polynomials", "airy functions", "error function", "erf", "zeta functions", "struve", "mathieu functions", "spheroidal", "dlmf", "cephes", "specfun", "asymptotic analysis", "asymptotic-analysis", "asymptotics", "asymptotic expansions", "special function library", "boost.math", "scipy.special"],
    "fractals-complex-dynamics": ["fractal", "fractals", "mandelbrot", "mandelbrot set", "mandelbrot-set", "julia set", "julia sets", "julia-set", "burning ship", "newton fractal", "fractal explorer", "fractal renderer", "fractal generator", "deep zoom", "iterated function system", "ifs fractal", "l-system", "l-systems", "lindenmayer", "sierpinski", "koch snowflake", "barnsley fern", "fractal dimension", "box counting", "complex dynamics", "complex-dynamics", "holomorphic dynamics", "kleinian groups", "buddhabrot", "chaos game", "flame fractal"],
    # 5. Differential Equations & Dynamical Systems
    "ode-solvers": ["ordinary differential equations", "ordinary-differential-equations", "ode", "odes", "ode solver", "ode-solver", "ode solvers", "differential equations", "differential-equations", "differentialequations.jl", "sciml", "initial value problem", "initial value problems", "runge-kutta", "runge kutta", "rk4", "adams-bashforth", "bdf", "stiff equations", "stiff solvers", "implicit methods", "symplectic integrator", "symplectic integrators", "geometric integration", "exponential integrators", "time integration", "time integrators", "time stepping", "boundary value problem", "boundary value problems", "shooting method", "collocation", "dae", "differential-algebraic equations", "differential algebraic equations", "sundials", "cvode", "odepack", "lsoda", "scipy.integrate", "diffrax", "torchdiffeq", "solve_ivp"],
    "pde-methods": ["partial differential equations", "partial-differential-equations", "pde", "pdes", "pde solver", "pde-solver", "pde solvers", "finite element", "finite elements", "finite-elements", "finite element method", "finite-element-method", "fem", "fenics", "fenicsx", "dolfinx", "firedrake", "deal.ii", "dealii", "mfem", "ngsolve", "netgen", "freefem", "freefem++", "getfem", "dune", "dune-fem", "feel++", "gridap", "scikit-fem", "sfepy", "libmesh", "moose", "finite difference", "finite differences", "finite-difference", "finite volume", "finite-volume", "spectral methods", "spectral-methods", "spectral method", "spectral element", "pseudospectral", "chebfun", "dedalus", "shenfun", "boundary element method", "boundary-element-method", "bem", "bempp", "discontinuous galerkin", "discontinuous-galerkin", "galerkin", "weak formulation", "variational formulation", "heat equation", "wave equation", "poisson equation", "laplace equation", "helmholtz equation", "navier-stokes equations", "reaction-diffusion", "conservation laws", "hyperbolic pdes", "elliptic pdes", "parabolic pdes", "integral equations", "integral-equations", "isogeometric analysis", "adaptive mesh refinement", "a posteriori error", "method of lines", "level set method"],
    "dynamical-systems-chaos": ["dynamical systems", "dynamical-systems", "dynamical system", "dynamicalsystems.jl", "chaos theory", "chaos-theory", "chaos", "chaotic systems", "chaotic", "lorenz attractor", "lorenz system", "strange attractor", "strange attractors", "lyapunov exponents", "lyapunov-exponents", "lyapunov exponent", "poincare map", "poincaré section", "phase portrait", "phase portraits", "phase space", "nonlinear dynamics", "nonlinear-dynamics", "ergodic theory", "ergodic", "logistic map", "henon map", "standard map", "symbolic dynamics", "cellular automata", "cellular-automata", "game of life", "conway's game of life", "attractor reconstruction", "time-delay embedding", "recurrence plots", "koopman", "koopman operator", "dynamic mode decomposition", "hamiltonian systems", "kam theory", "billiards", "synchronization", "kuramoto", "coupled oscillators", "double pendulum", "n-body problem", "three-body problem", "dynamical billiards"],
    "bifurcation-continuation": ["bifurcation", "bifurcations", "bifurcation analysis", "bifurcation-analysis", "bifurcation diagram", "bifurcation diagrams", "numerical continuation", "numerical-continuation", "continuation methods", "pseudo-arclength", "auto-07p", "auto07p", "matcont", "pydstool", "bifurcationkit", "bifurcationkit.jl", "pde2path", "coco continuation", "hopf bifurcation", "saddle-node", "periodic orbits", "limit cycles", "limit cycle", "normal forms", "center manifold", "invariant manifolds", "stability analysis", "linear stability", "floquet"],
    "stochastic-delay-de": ["stochastic differential equations", "stochastic-differential-equations", "sde", "sdes", "stochastic differential equation", "euler-maruyama", "milstein", "ito calculus", "itô", "stochastic calculus", "stochastic-calculus", "stochastic pde", "spde", "delay differential equations", "delay-differential-equations", "dde", "ddes", "fractional differential equations", "fractional calculus", "fractional-calculus", "fractional derivatives", "caputo", "riemann-liouville", "jump diffusion", "levy processes", "fokker-planck", "feynman-kac", "random differential equations", "stochastic integrators"],
    # 6. Numerical Analysis & Scientific Computing
    "dense-linear-algebra": ["linear algebra", "linear-algebra", "numerical linear algebra", "numerical-linear-algebra", "blas", "lapack", "openblas", "blis", "atlas", "libflame", "scalapack", "elpa", "magma", "slate", "eigen", "armadillo", "blaze", "xtensor", "gsl", "gnu scientific library", "matrix", "matrices", "matrix library", "matrix operations", "matrix multiplication", "gemm", "matrix factorization", "matrix-factorization", "matrix decomposition", "matrix computations", "matrix-computations", "lu decomposition", "qr decomposition", "cholesky", "svd", "singular value decomposition", "eigenvalues", "eigenvalue", "eigenvectors", "eigensolver", "eigenvalue problems", "matrix functions", "matrix exponential", "low-rank approximation", "randomized linear algebra", "randomized svd", "linear equations", "linear systems", "least squares", "least-squares", "pseudoinverse", "determinant", "vector math", "vectors and matrices", "glm", "linmath", "cglm", "mathfu", "simd math", "nalgebra", "gonum", "ejml", "la4j", "mtl4", "flens"],
    "sparse-iterative": ["sparse matrix", "sparse-matrix", "sparse matrices", "sparse-matrices", "sparse linear systems", "sparse-linear-systems", "sparse linear algebra", "sparse solver", "sparse direct solver", "suitesparse", "umfpack", "cholmod", "superlu", "mumps", "pardiso", "strumpack", "pastix", "hypre", "trilinos", "petsc", "slepc", "arpack", "arpack-ng", "primme", "iterative methods", "iterative-methods", "iterative solvers", "krylov", "krylov subspace", "conjugate gradient", "conjugate gradients", "gmres", "bicgstab", "minres", "lanczos", "arnoldi", "multigrid", "algebraic multigrid", "amg", "pyamg", "amgcl", "preconditioner", "preconditioners", "preconditioning", "domain decomposition", "linear solvers", "linear-solvers", "graph partitioning", "metis", "scotch", "fill-reducing ordering", "sparse tensor", "csr format", "spmv", "ginkgo", "cusparse", "matrix market", "suitesparse matrix collection"],
    "approximation-quadrature": ["approximation theory", "approximation-theory", "function approximation", "polynomial approximation", "rational approximation", "minimax approximation", "remez", "chebyshev", "chebyshev approximation", "approxfun", "interpolation", "polynomial interpolation", "barycentric interpolation", "lagrange interpolation", "spline", "splines", "b-splines", "b-spline", "nurbs", "cubic splines", "spline interpolation", "radial basis function", "radial-basis-function", "rbf interpolation", "scattered data", "kriging", "numerical integration", "numerical-integration", "quadrature", "gauss quadrature", "gaussian quadrature", "cubature", "adaptive quadrature", "quadpack", "sparse grids", "smolyak", "root finding", "root-finding", "nonlinear equations", "newton's method", "newton method", "bisection method", "numerical differentiation", "extrapolation", "richardson extrapolation", "series acceleration", "pade approximants", "numerical methods", "numerical-methods", "numerical analysis", "numerical-analysis", "numerical computation", "numerical-computation", "numerical computing", "numerical-computing", "numerical recipes", "netlib", "toms algorithm", "slatec", "minpack", "fitpack", "dierckx", "numerical library", "scientific computing", "scientific-computing"],
    "autodiff-arrays": ["automatic differentiation", "automatic-differentiation", "autodiff", "algorithmic differentiation", "algorithmic-differentiation", "dual numbers", "forward mode", "reverse mode", "adjoint", "jax", "enzyme", "zygote", "forwarddiff", "reversediff", "cppad", "adol-c", "tapenade", "codipack", "autograd", "micrograd", "tensor", "tensors", "tensor library", "tensor algebra", "tensor-algebra", "tensor decomposition", "tensor-decomposition", "tensor decompositions", "tensorly", "tucker decomposition", "cp decomposition", "tensor train", "einsum", "array programming", "ndarray", "n-dimensional arrays", "multidimensional arrays", "numpy", "array library", "apl", "differentiable programming", "higher-order derivatives", "hessian", "jacobian", "taylor mode"],
    "validated-numerics": ["interval arithmetic", "interval-arithmetic", "interval analysis", "validated numerics", "validated-numerics", "verified computing", "rigorous numerics", "computer-assisted proof", "computer assisted proofs", "intlab", "intervalarithmetic.jl", "mpfi", "ball arithmetic", "affine arithmetic", "taylor models", "floating point", "floating-point", "floating point arithmetic", "ieee 754", "rounding errors", "rounding error analysis", "error-free transformations", "compensated summation", "kahan summation", "double-double", "quad-double", "herbie", "fpbench", "numerical accuracy", "numerical stability", "precision tuning", "ryu", "correctly rounded", "crlibm", "core-math", "elementary functions", "libm"],
    # 7. Optimization & OR
    "lp-mip": ["linear programming", "linear-programming", "linear program", "lp solver", "lp solvers", "linear-programming-solver", "simplex method", "simplex algorithm", "dual simplex", "interior point method", "interior-point", "integer programming", "integer-programming", "mixed integer programming", "mixed-integer programming", "mixed-integer-programming", "milp", "mip", "mip solver", "minlp", "highs", "scip", "cbc", "clp", "glpk", "lp_solve", "lpsolve", "soplex", "gurobi", "cplex", "xpress", "copt", "branch and bound", "branch-and-bound", "branch and cut", "branch-and-price", "cutting planes", "column generation", "column-generation", "benders decomposition", "benders-decomposition", "lagrangian relaxation", "dantzig-wolfe", "presolve", "network simplex", "transportation problem", "assignment problem", "hungarian algorithm", "integer linear programming", "ilp", "mps format"],
    "convex-conic": ["convex optimization", "convex-optimization", "convex programming", "cvxpy", "cvx", "cvxopt", "cvxr", "convex.jl", "disciplined convex programming", "conic optimization", "conic-optimization", "conic programming", "second-order cone", "socp", "semidefinite programming", "semidefinite-programming", "sdp", "sdpa", "sedumi", "sdpt3", "scs", "ecos", "clarabel", "osqp", "mosek", "cosmo", "hypatia", "quadratic programming", "quadratic-programming", "qp solver", "qp", "proximal algorithms", "proximal operators", "admm", "first-order methods", "operator splitting", "monotone operators", "sparse optimization", "moment relaxations", "sum-of-squares", "sos relaxations", "duality", "kkt conditions"],
    "nonlinear-global": ["nonlinear optimization", "nonlinear-optimization", "nonlinear programming", "nonlinear-programming", "nlp solver", "ipopt", "knitro", "snopt", "nlopt", "optim.jl", "scipy.optimize", "ceres solver", "ceres", "levenberg-marquardt", "gauss-newton", "trust region", "line search", "quasi-newton", "bfgs", "l-bfgs", "l-bfgs-b", "gradient descent", "global optimization", "global-optimization", "baron", "couenne", "bonmin", "derivative-free optimization", "derivative-free-optimization", "derivative free", "nelder-mead", "pattern search", "black-box optimization", "black-box-optimization", "bayesian optimization", "surrogate optimization", "constrained optimization", "constrained-optimization", "unconstrained optimization", "numerical optimization", "numerical-optimization", "mathematical optimization", "mathematical-optimization", "optimization solver", "optimization solvers", "optimization algorithms", "optimization-algorithms", "stochastic optimization", "stochastic-optimization", "robust optimization", "robust-optimization", "bilevel optimization", "optimal transport", "optimal-transport", "wasserstein", "sinkhorn", "optimization"],
    "metaheuristics": ["metaheuristics", "metaheuristic", "genetic algorithm", "genetic-algorithm", "genetic algorithms", "evolutionary algorithms", "evolutionary-algorithms", "evolutionary algorithm", "evolutionary computation", "evolutionary-computation", "evolution strategies", "cma-es", "cmaes", "differential evolution", "differential-evolution", "particle swarm", "particle swarm optimization", "particle-swarm-optimization", "pso", "ant colony", "ant colony optimization", "aco", "simulated annealing", "simulated-annealing", "tabu search", "harmony search", "grey wolf optimizer", "whale optimization", "firefly algorithm", "cuckoo search", "bat algorithm", "artificial bee colony", "swarm intelligence", "nature-inspired", "multi-objective optimization", "multi-objective-optimization", "multiobjective", "nsga-ii", "nsga2", "nsga-iii", "moea", "pareto front", "pymoo", "deap", "jmetal", "pagmo", "pygmo", "inspyred", "mealpy", "nevergrad", "optuna", "hyperopt", "memetic algorithm", "local search", "hill climbing", "iterated local search", "variable neighborhood search", "large neighborhood search", "genetic programming", "estimation of distribution"],
    "modeling-languages": ["algebraic modeling language", "modeling language", "optimization modeling", "jump", "jump.jl", "pyomo", "pulp", "ampl", "gams", "zimpl", "minizinc", "casadi", "gekko", "linopy", "pyscipopt", "highspy", "gurobipy", "docplex", "python-mip", "or-tools", "ortools", "google or-tools", "optaplanner", "timefold", "choco solver", "gecode", "solver interface", "solver interfaces", "mathoptinterface", "mathopt", "modeling layer", "lp format", "nl format"],
    "combinatorial-scheduling": ["combinatorial optimization", "combinatorial-optimization", "operations research", "operations-research", "traveling salesman", "travelling salesman", "traveling-salesman-problem", "tsp", "concorde", "lkh", "vehicle routing", "vehicle routing problem", "vehicle-routing-problem", "vrp", "cvrp", "vrptw", "pyvrp", "hgs-cvrp", "scheduling", "job shop", "job-shop", "flow shop", "scheduling problem", "scheduling-problem", "timetabling", "rostering", "nurse rostering", "bin packing", "bin-packing", "knapsack", "knapsack problem", "knapsack-problem", "cutting stock", "set cover", "facility location", "network design", "max cut", "maximum independent set", "quadratic assignment", "constraint programming", "constraint-programming", "cp-sat", "supply chain optimization", "inventory optimization", "dynamic programming", "approximation algorithms"],
    # 8. Probability & Statistics
    "statistical-computing": ["statistics", "statistical", "statistical computing", "statistical-computing", "statistical inference", "statistical-inference", "statistical analysis", "statistical-analysis", "mathematical statistics", "mathematical-statistics", "statistical tests", "hypothesis testing", "hypothesis-testing", "statistical hypothesis testing", "p-values", "confidence intervals", "bootstrap", "bootstrapping", "resampling", "permutation tests", "regression", "linear regression", "regression analysis", "generalized linear models", "glm", "mixed models", "mixed-effects models", "lme4", "statsmodels", "scipy.stats", "r package", "r-package", "cran", "nonparametric", "nonparametric statistics", "nonparametric-statistics", "robust statistics", "quantile regression", "maximum likelihood", "estimation", "estimators", "descriptive statistics", "anova", "effect size", "power analysis", "multiple testing", "false discovery rate", "causal inference", "econometrics", "biostatistics", "statistical learning", "statistical software", "stata", "jasp", "jamovi", "pingouin", "statistical methods"],
    "bayesian-mcmc": ["bayesian", "bayesian statistics", "bayesian-statistics", "bayesian inference", "bayesian-inference", "bayesian modeling", "bayesian modelling", "bayesian hierarchical", "mcmc", "markov chain monte carlo", "markov-chain-monte-carlo", "hamiltonian monte carlo", "hamiltonian-monte-carlo", "hmc", "nuts", "no-u-turn", "gibbs sampling", "gibbs sampler", "metropolis-hastings", "metropolis", "slice sampling", "sequential monte carlo", "smc", "particle filter", "particle filters", "variational inference", "stan", "pystan", "cmdstan", "rstan", "brms", "pymc", "pymc3", "numpyro", "pyro", "turing.jl", "turing", "emcee", "blackjax", "nimble", "jags", "bugs", "winbugs", "openbugs", "probabilistic programming", "probabilistic-programming", "ppl", "arviz", "posterior", "prior", "bayes factor", "approximate bayesian computation", "nested sampling", "gaussian processes", "gaussian-processes", "gaussian process", "gpytorch", "gpflow"],
    "stochastic-processes": ["stochastic processes", "stochastic-processes", "stochastic process", "stochastic simulation", "stochastic-simulation", "markov chain", "markov chains", "markov-chain", "markov-chains", "markov process", "markov processes", "hidden markov", "random walk", "random-walk", "random walks", "brownian motion", "brownian-motion", "wiener process", "poisson process", "point processes", "point-processes", "point process", "hawkes process", "birth-death process", "branching processes", "queueing theory", "queueing-theory", "queuing theory", "queues", "renewal theory", "martingales", "percolation", "random graphs", "random matrix", "random matrix theory", "random-matrix-theory", "monte carlo", "monte-carlo", "monte carlo simulation", "monte-carlo-simulation", "monte carlo methods", "gillespie", "gillespie algorithm", "stochastic simulation algorithm", "large deviations", "rare event simulation", "importance sampling", "coupling from the past", "mixing times", "probability theory", "probability-theory", "probability", "probabilistic"],
    "time-series": ["time series", "time-series", "time series analysis", "time-series-analysis", "arima", "sarima", "arma", "garch", "vector autoregression", "state space", "state-space", "state space models", "kalman smoother", "exponential smoothing", "holt-winters", "periodogram", "autocorrelation", "stationarity", "unit root", "cointegration", "changepoint detection", "change point detection", "seasonal decomposition", "forecasting", "statsforecast", "prophet", "tsa", "functional data analysis", "empirical mode decomposition", "singular spectrum analysis"],
    "distributions-rng": ["probability distributions", "probability-distributions", "distributions", "distribution functions", "random number generator", "random number generators", "random-number-generators", "rng", "prng", "pseudorandom", "pseudo-random", "mersenne twister", "pcg random", "xoshiro", "xorshift", "philox", "randomness tests", "testu01", "dieharder", "practrand", "quasi-monte carlo", "quasi-monte-carlo", "qmc", "low-discrepancy", "sobol sequence", "sobol", "halton", "lattice rules", "random variates", "sampling algorithms", "inverse transform sampling", "rejection sampling", "alias method", "distributions.jl", "copula", "copulas", "extreme value theory", "extreme-value-theory", "heavy-tailed", "characteristic functions", "moment generating", "dice probability", "probability calculator", "combinatorial probability"],
    "multivariate-doe": ["multivariate statistics", "multivariate-statistics", "multivariate analysis", "principal component analysis", "pca", "factor analysis", "canonical correlation", "discriminant analysis", "cluster analysis", "correspondence analysis", "multidimensional scaling", "structural equation modeling", "sem", "survival analysis", "survival-analysis", "kaplan-meier", "cox regression", "lifelines", "reliability analysis", "design of experiments", "design-of-experiments", "experimental design", "doe", "factorial design", "response surface", "latin hypercube", "optimal design", "orthogonal arrays", "survey sampling", "kernel density estimation", "kernel-density-estimation", "density estimation", "compositional data", "directional statistics", "spatial statistics", "geostatistics"],
    # 9. Discrete Mathematics, Combinatorics & Graphs
    "graph-theory": ["graph theory", "graph-theory", "graph algorithms", "graph-algorithms", "graph algorithm", "networkx", "igraph", "graph-tool", "lemon graph", "boost graph library", "jgrapht", "graphs.jl", "nauty", "traces", "bliss", "saucy", "graph isomorphism", "graph-isomorphism", "graph automorphism", "canonical labeling", "graph coloring", "graph-coloring", "chromatic number", "chromatic polynomial", "spectral graph theory", "spectral-graph-theory", "graph spectra", "laplacian matrix", "planar graphs", "planarity", "graph minors", "treewidth", "tree decomposition", "cliques", "maximum clique", "independent set", "vertex cover", "dominating set", "matching", "maximum matching", "network flow", "max flow", "min cut", "shortest path", "shortest paths", "dijkstra", "spanning tree", "minimum spanning tree", "hamiltonian cycle", "hamiltonian path", "eulerian path", "graph drawing", "graph layout", "graph generation", "house of graphs", "graph invariants", "network science", "network-science", "complex networks", "network analysis", "graph", "graphs", "hypergraphs", "hypergraph", "digraphs", "tournaments", "extremal graph theory", "ramsey"],
    "enumerative-combinatorics": ["combinatorics", "combinatorial", "enumerative combinatorics", "enumerative-combinatorics", "algebraic combinatorics", "algebraic-combinatorics", "permutations", "permutation", "combinations", "partitions", "integer partitions", "integer-partitions", "set partitions", "young tableaux", "young diagrams", "symmetric functions", "schur functions", "generating functions", "generating-functions", "catalan numbers", "stirling numbers", "bell numbers", "binomial coefficients", "pascal's triangle", "lattice paths", "dyck paths", "posets", "poset", "lattice theory", "matroids", "matroid", "combinatorial designs", "combinatorial-designs", "block designs", "latin squares", "latin-squares", "magic squares", "magic-squares", "steiner systems", "finite geometry", "design theory", "species", "bijective combinatorics", "combinatorial species", "gray codes", "de bruijn sequences", "necklaces", "polya enumeration", "burnside lemma", "combinatorics on words", "permutation patterns"],
    "integer-sequences": ["integer sequences", "integer-sequences", "integer sequence", "oeis", "on-line encyclopedia of integer sequences", "sequence", "sequences", "fibonacci", "fibonacci numbers", "lucas numbers", "collatz", "collatz conjecture", "collatz-conjecture", "3n+1", "goldbach conjecture", "experimental mathematics", "experimental-mathematics", "recreational mathematics", "recreational-mathematics", "conjecture", "conjectures", "open problems", "erdos problems", "erdős problems", "ramsey numbers", "busy beaver numbers", "aliquot sequences", "happy numbers", "digits of pi", "pi digits", "pi computation", "computing pi", "y-cruncher", "euler's number", "golden ratio", "number puzzles", "integer relation", "pslq", "inverse symbolic calculator", "ramanujan machine"],
    "sat-constraint": ["sat solver", "sat-solver", "sat solvers", "sat solving", "sat-solving", "satisfiability", "boolean satisfiability", "cdcl", "dpll", "minisat", "glucose", "cadical", "kissat", "cryptominisat", "lingeling", "maxsat", "max-sat", "pseudo-boolean", "#sat", "model counting", "knowledge compilation", "bdd", "binary decision diagrams", "constraint satisfaction", "constraint-satisfaction", "constraint satisfaction problem", "constraint-satisfaction-problem", "csp", "constraint solver", "constraint solving", "exact cover", "exact-cover", "dancing links", "dancing-links", "algorithm x", "backtracking search", "combinatorial search", "n-queens", "sudoku solver", "sat encoding", "pysat", "boolean algebra", "boolean-algebra", "boolean functions", "logic minimization", "karnaugh", "quine-mccluskey"],
    # 10. Logic & Formalized Mathematics
    "proof-assistants": ["proof assistant", "proof-assistant", "proof assistants", "interactive theorem proving", "interactive-theorem-proving", "interactive theorem prover", "theorem prover", "theorem-prover", "theorem proving", "theorem-proving", "lean", "lean4", "lean 4", "lean-prover", "lean prover", "coq", "rocq", "coq-library", "isabelle", "isabelle-hol", "isabelle/hol", "agda", "hol4", "hol light", "hol-light", "idris", "idris2", "f*", "fstar", "twelf", "matita", "acl2", "pvs", "nuprl", "metamath", "mizar", "naproche", "arend", "redprl", "cubical agda", "dependent types", "dependent-types", "dependent type theory", "type theory", "type-theory", "homotopy type theory", "homotopy-type-theory", "hott", "univalent foundations", "univalent-foundations", "calculus of constructions", "martin-löf", "proof checker", "proof-checker", "proof kernel", "tactics", "tactic", "tactic framework", "ssreflect", "elpi", "ltac", "proof general"],
    "formal-libraries": ["mathlib", "mathlib4", "formal mathematics", "formal-mathematics", "formalized mathematics", "formalized-mathematics", "formalization", "formalisation", "formalized", "formalised", "formal proof", "formal proofs", "mathematical components", "mathcomp", "math-comp", "unimath", "hott library", "archive of formal proofs", "afp", "afp entry", "isabelle afp", "set.mm", "flyspeck", "four color theorem", "odd order theorem", "fermat's last theorem", "flt", "liquid tensor experiment", "sphere eversion", "polynomial freiman-ruzsa", "pfr", "equational theories", "formal conjectures", "lean blueprint", "blueprint", "coq-community", "formal abstracts", "formalization project", "formalizing", "verified mathematics", "lean library", "coq library", "agda library", "agda-stdlib"],
    "atp-smt": ["automated theorem proving", "automated-theorem-proving", "automated theorem prover", "automated reasoning", "automated-reasoning", "atp", "first-order prover", "vampire", "e prover", "eprover", "spass", "prover9", "mace4", "otter", "iprover", "leo-iii", "satallax", "zipperposition", "waldmeister", "twee", "superposition", "resolution", "tableaux", "connection calculus", "leancop", "tptp", "smt", "smt solver", "smt-solver", "smt solvers", "smt-lib", "smtlib", "z3", "z3py", "cvc4", "cvc5", "yices", "boolector", "bitwuzla", "mathsat", "alt-ergo", "verit", "dreal", "sledgehammer", "hammer", "why3", "model checking", "bounded model checking", "first-order logic", "first-order-logic", "equational reasoning", "rewriting", "knuth-bendix", "unification", "quantifier elimination", "decision procedures", "presburger arithmetic"],
    "logic-computability": ["mathematical logic", "mathematical-logic", "logic", "propositional logic", "propositional-logic", "predicate logic", "modal logic", "modal-logic", "temporal logic", "intuitionistic logic", "linear logic", "fuzzy logic", "many-valued logic", "sequent calculus", "sequent-calculus", "natural deduction", "natural-deduction", "proof theory", "proof-theory", "model theory", "model-theory", "set theory", "set-theory", "zfc", "ordinals", "cardinal arithmetic", "forcing", "lambda calculus", "lambda-calculus", "combinatory logic", "combinatory-logic", "ski combinators", "church encoding", "computability", "computability-theory", "computability theory", "recursion theory", "turing machine", "turing-machine", "turing machines", "busy beaver", "busy-beaver", "halting problem", "automata theory", "finite automata", "pushdown automata", "formal languages", "kolmogorov", "godel", "gödel", "incompleteness", "truth tables", "logic puzzles", "syllogisms", "curry-howard", "pi-calculus", "process calculus"],
    # 11. Coding, Information & Cryptographic Mathematics
    "coding-theory": ["coding theory", "coding-theory", "error correcting codes", "error-correcting codes", "error-correcting-codes", "error-correction-codes", "error correction codes", "forward error correction", "fec", "reed-solomon", "reed solomon", "ldpc", "ldpc codes", "polar codes", "polar-codes", "turbo codes", "bch codes", "bch", "hamming code", "hamming codes", "golay code", "convolutional codes", "viterbi", "goppa codes", "algebraic geometry codes", "linear codes", "cyclic codes", "erasure codes", "erasure coding", "fountain codes", "raptor codes", "network coding", "list decoding", "belief propagation decoding", "quantum codes", "aff3ct", "sionna", "guava", "codes over finite fields", "minimum distance", "weight enumerator"],
    "information-theory": ["information theory", "information-theory", "shannon entropy", "entropy", "entropy estimation", "mutual information", "transfer entropy", "kl divergence", "kullback-leibler", "channel capacity", "rate-distortion", "source coding", "huffman coding", "arithmetic coding", "data compression theory", "kolmogorov complexity", "algorithmic information theory", "minimum description length", "fisher information", "dit", "pyinform", "jidt", "complexity measures", "lempel-ziv complexity", "permutation entropy", "sample entropy", "integrated information"],
    "cryptographic-math": ["elliptic curve", "elliptic curve cryptography", "elliptic-curve-cryptography", "ecc arithmetic", "pairing", "pairings", "bilinear pairings", "pairing-cryptography", "pairing-friendly curves", "bls12-381", "bn254", "isogeny", "isogenies", "isogeny-based-cryptography", "sidh", "csidh", "sqisign", "lattice cryptography", "lattice-cryptography", "lattice-based-crypto", "lattice-based cryptography", "learning with errors", "lwe", "ring-lwe", "module-lwe", "ntru", "lattice estimator", "finite field arithmetic", "finite-field-arithmetic", "montgomery multiplication", "modular exponentiation", "number theoretic transform", "number-theoretic-transform", "ntt", "polynomial commitments", "fri protocol", "homomorphic encryption", "fully homomorphic", "secret sharing", "shamir secret sharing", "discrete logarithm", "rsa", "diffie-hellman", "cryptanalysis", "lattice attacks", "coppersmith", "hyperelliptic curves", "cryptographic mathematics", "arkworks"],
    # 12. Applied Mathematics & Modeling
    "control-systems": ["control theory", "control-theory", "control systems", "control-systems", "optimal control", "optimal-control", "model predictive control", "model-predictive-control", "mpc", "lqr", "lqg", "h-infinity", "robust control", "nonlinear control", "feedback control", "pid control", "pid tuning", "state feedback", "observer design", "kalman filter", "kalman-filter", "extended kalman filter", "unscented kalman", "system identification", "system-identification", "transfer functions", "bode plot", "nyquist", "root locus", "controllability", "observability", "lyapunov stability", "python-control", "control toolbox", "acados", "do-mpc", "pontryagin", "hamilton-jacobi-bellman", "reachability analysis", "hybrid systems"],
    "inverse-signal": ["inverse problems", "inverse-problems", "inverse problem", "regularization", "tikhonov", "total variation", "compressed sensing", "compressed-sensing", "compressive sensing", "sparse recovery", "sparse representation", "dictionary learning", "basis pursuit", "image reconstruction", "image-reconstruction", "tomographic reconstruction", "odl", "operator discretization library", "deconvolution", "denoising", "mathematical imaging", "image processing mathematics", "signal processing", "signal-processing", "digital signal processing", "dsp", "filter design", "filters", "sampling", "phase retrieval", "super-resolution", "matrix completion", "low-rank recovery", "data assimilation", "parameter estimation", "uncertainty quantification", "bayesian inverse problems"],
    "math-biology": ["mathematical biology", "mathematical-biology", "biomathematics", "theoretical biology", "epidemic model", "epidemic-model", "epidemic models", "epidemiological model", "sir model", "sir-model", "seir", "seir model", "sis model", "compartmental models", "compartmental-models", "compartmental model", "epidemiology", "population dynamics", "population-dynamics", "lotka-volterra", "predator-prey", "logistic growth", "reaction-diffusion models", "turing patterns", "pattern formation", "chemical reaction networks", "mass-action kinetics", "systems biology modeling", "pharmacokinetics", "pkpd", "tumor growth model", "neural field", "hodgkin-huxley", "fitzhugh-nagumo", "evolutionary game theory", "population genetics", "wright-fisher", "coalescent", "r0"],
    "financial-math": ["financial mathematics", "financial-mathematics", "mathematical finance", "mathematical-finance", "quantitative finance", "quantitative-finance", "quantlib", "option pricing", "option-pricing", "options pricing", "black-scholes", "black scholes", "binomial tree", "heston", "heston model", "stochastic volatility", "stochastic-volatility", "local volatility", "sabr", "implied volatility", "volatility surface", "greeks", "derivatives pricing", "exotic options", "american options", "monte carlo pricing", "interest rate models", "yield curve", "term structure", "hull-white", "credit risk", "value at risk", "var", "expected shortfall", "risk measures", "portfolio optimization", "portfolio theory", "markowitz", "mean-variance", "kelly criterion", "actuarial", "actuarial-science", "actuarial science", "life tables", "mortality models", "insurance mathematics", "loss reserving", "chain ladder", "ruin theory"],
    "game-theory": ["game theory", "game-theory", "nash equilibrium", "nash-equilibrium", "nash equilibria", "gambit", "nashpy", "open spiel", "openspiel", "extensive form games", "normal form games", "bimatrix games", "zero-sum games", "evolutionary game theory", "repeated games", "prisoner's dilemma", "axelrod", "cooperative game theory", "shapley value", "bargaining", "auctions", "auction theory", "mechanism design", "mechanism-design", "social choice", "social-choice", "voting theory", "voting rules", "voting methods", "condorcet", "ranked choice", "apportionment", "fair division", "cake cutting", "stable matching", "gale-shapley", "matching markets", "combinatorial game theory", "sprague-grundy", "nim", "surreal numbers", "cfr", "counterfactual regret", "mean field games"],
    "math-modeling": ["mathematical modeling", "mathematical-modeling", "mathematical modelling", "mathematical-modelling", "math modeling", "math modelling", "mathematical models", "mathematical model", "mcm", "icm", "mcm-icm", "mcm/icm", "comap", "cumcm", "modeling contest", "modelling competition", "mathematical contest in modeling", "数学建模", "建模", "国赛", "美赛", "applied mathematics", "applied-mathematics", "applied math", "applied-math", "industrial mathematics", "modeling and simulation", "differential equation models", "decision analysis", "analytic hierarchy process", "ahp", "topsis", "grey relational analysis", "entropy weight method", "multi-criteria decision"],
    # 13. AI for Mathematics
    "neural-theorem-proving": ["neural theorem proving", "neural-theorem-proving", "neural theorem prover", "llm theorem proving", "theorem proving with llms", "autoformalization", "autoformalisation", "auto-formalization", "leandojo", "lean dojo", "reprover", "lean copilot", "llmstep", "deepseek-prover", "kimina-prover", "goedel-prover", "hypertree proof search", "proof search", "premise selection", "tactic prediction", "proof synthesis", "coqgym", "tactician", "coqhammer", "proverbot", "copra", "draft sketch prove", "alphaproof", "lean gym", "lean-gym", "pisa", "formal reasoning", "step-prover", "bfs-prover", "seed-prover"],
    "math-reasoning-llm": ["math reasoning", "math-reasoning", "mathematical reasoning", "mathematical-reasoning", "math llm", "math llms", "math language model", "mathematical language model", "deepseek-math", "deepseekmath", "qwen2.5-math", "qwen-math", "internlm-math", "llemma", "minerva", "wizardmath", "mammoth", "tora", "tool-integrated reasoning", "program-aided", "pal", "chain-of-thought math", "math word problems", "math-word-problems", "math word problem", "math-word-problem", "mwp", "math solver", "math problem solver", "solve math problems", "process reward model", "prm", "math verifier", "math tutor", "math tutoring", "step-by-step solutions", "olympiad reasoning", "alphageometry", "geometry problem solving", "inter-gps", "math agents"],
    "math-benchmarks": ["math benchmark", "math benchmarks", "mathematics benchmark", "math dataset", "math-dataset", "math datasets", "mathematics dataset", "gsm8k", "gsm-8k", "math-500", "minif2f", "mini-f2f", "proofnet", "putnambench", "frontiermath", "omni-math", "olympiadbench", "mathvista", "mathverse", "math-vision", "theoremqa", "mathqa", "svamp", "asdiv", "aqua-rat", "numinamath", "openwebmath", "proof-pile", "proofpile", "naturalproofs", "lean workbook", "leanworkbook", "mathematical dataset", "math corpus", "math evaluation", "math eval"],
    "ml-discovery": ["machine learning for mathematics", "ml for math", "ai for math", "ai-for-math", "ai4math", "ai for mathematics", "mathematical discovery", "conjecture generation", "conjecturing", "funsearch", "patternboost", "ramanujan machine", "deep learning for symbolic mathematics", "symbolic mathematics with transformers", "transformers for math", "neural symbolic", "symbolic regression", "symbolic-regression", "pysr", "sindy", "pysindy", "equation discovery", "eureqa", "gplearn", "operon", "ai feynman", "integer sequence prediction", "learning to prove", "reinforcement learning for combinatorics", "murmurations", "cap sets"],
    "neural-numerics": ["neural ode", "neural odes", "neural ordinary differential equations", "neural differential equations", "neural sde", "neural operator", "neural operators", "neuraloperator", "fourier neural operator", "fno", "deeponet", "operator learning", "physics-informed neural networks", "physics-informed", "pinn", "pinns", "deepxde", "neuralpde", "learned solvers", "neural pde solvers", "deep ritz", "deep galerkin", "scientific machine learning", "scientific-machine-learning", "universal differential equations", "learning dynamical systems", "kolmogorov-arnold networks", "kan", "deep learning for pdes"],
    # 14. General Math, Education & Visualization
    "math-animation-viz": ["manim", "manimgl", "manimce", "manim community", "3blue1brown", "3b1b", "math animation", "math-animation", "mathematical animation", "math animations", "math visualization", "math-visualization", "mathematical visualization", "mathematical-visualization", "visualizing mathematics", "math art", "mathematical art", "function plotting", "plot functions", "function plotter", "function-plotter", "surface plots", "3d plotting", "complex plots", "vector field plots", "slope fields", "direction fields", "mathbox", "visual proofs", "proofs without words", "animated proofs", "math videos", "explorable explanations", "interactive explanations", "plotting library", "plotting", "data visualization"],
    "interactive-geometry": ["geogebra", "desmos", "dynamic geometry", "interactive geometry", "jsxgraph", "cindyjs", "cinderella", "kig", "carmetal", "geometry construction", "ruler and compass", "straightedge and compass", "graphing calculator", "graphing-calculator", "graphing calculators", "graph plotter", "online graphing", "interactive math", "interactive mathematics", "math playground", "math explorer", "math sandbox", "math notebook", "mathematical notebook", "numworks", "ti-84", "ti-83", "ti-nspire", "hp prime", "calculator firmware", "rpn calculator", "qalculate", "speedcrunch", "scientific calculator", "scientific-calculator", "calculator", "math app", "mathematics app"],
    "math-typesetting": ["mathjax", "katex", "mathml", "asciimath", "latex math", "latex equations", "latex formulas", "math rendering", "math-rendering", "math formula", "math-formula", "math formulas", "equation editor", "formula editor", "math editor", "mathlive", "mathquill", "temml", "math input", "math keyboard", "typst math", "texmacs", "lyx", "tikz", "pgfplots", "asymptote", "metapost", "commutative diagrams", "quiver", "tikz-cd", "xypic", "latex ocr", "latex-ocr", "math ocr", "math-ocr", "formula recognition", "im2latex", "pix2tex", "texify", "nougat", "mathpix", "handwritten math", "handwritten mathematical expression", "crohme", "unicode math", "math fonts", "stix", "latex", "tex", "mathematical typesetting", "markdown math", "math in markdown", "speech rule engine", "accessible math"],
    "courses-problems": ["math education", "math-education", "mathematics education", "mathematics-education", "math course", "math courses", "mathematics course", "lecture notes", "course notes", "textbook", "textbooks", "open textbook", "math textbook", "exercises", "problem sets", "homework", "solutions", "solution manual", "math olympiad", "math-olympiad", "olympiad", "imo", "international mathematical olympiad", "putnam", "putnam competition", "aime", "competition math", "competitive-math", "math competition", "math competitions", "project euler", "project-euler", "projecteuler", "euler problems", "math problems", "math-problems", "math puzzles", "math-puzzles", "brain teasers", "kids math", "math practice", "math worksheets", "mental math", "arithmetic practice", "khan academy", "openstax", "undergraduate mathematics", "graduate mathematics", "university mathematics", "高等数学", "线性代数", "概率论", "数学分析", "考研数学", "math tutorial", "math tutorials", "learn math", "mathematics for machine learning", "math for ml", "math notes", "study notes", "cheat sheet", "cheatsheet", "formula sheet"],
    "awesome-math": ["awesome-math", "awesome math", "awesome-mathematics", "awesome mathematics", "awesome-theorem-proving", "awesome-lean", "awesome-coq", "awesome-agda", "awesome-isabelle", "awesome-optimization", "awesome-statistics", "awesome-graph-theory", "awesome-category-theory", "awesome-tda", "awesome-math-ai", "awesome-ai4math", "awesome-math-reasoning", "awesome-scientific-computing", "curated list", "awesome list", "resource list", "reading list", "list of resources", "math resources", "mathematics resources", "free math books", "math books"],
    "general-math": ["mathematics", "math", "maths", "mathematical", "math library", "math-library", "math libraries", "mathematical library", "mathematical software", "mathematical-software", "math utilities", "math utils", "math functions", "math toolkit", "math toolbox", "math package", "mathematical tools", "math engine", "pure mathematics", "pure-mathematics", "computational mathematics", "computational-mathematics", "mathematical computing", "math research", "research mathematics", "mathematician", "mathematicians", "math.js", "mathjs", "math.net", "commons-math", "apache commons math", "scipy", "matlab", "octave", "gnu octave", "scilab", "julia"],
}

_TOKEN_RE = re.compile(r"[a-z0-9]+")
_ASCII_ALNUM = frozenset("abcdefghijklmnopqrstuvwxyz0123456789")


def _build_subcategory_patterns() -> dict[str, list[tuple[str, re.Pattern[str]]]]:
    return {
        sub_id: [
            (kw, re.compile(rf"(?<![a-z0-9]){re.escape(kw)}(?![a-z0-9])"))
            for kw in keywords
        ]
        for sub_id, keywords in SUBCATEGORY_RULES.items()
    }


def __getattr__(name: str) -> Any:
    if name == "SUBCATEGORY_PATTERNS":
        patterns = _build_subcategory_patterns()
        globals()["SUBCATEGORY_PATTERNS"] = patterns
        return patterns
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")

# Keywords that are only trusted as exact topics or in the repo name (too generic for free-text matching)
TOPIC_ONLY_KEYWORDS = {
    "algebra", "algebraic", "rings", "ideals", "representations", "prime", "primes", "factorization", "ecm", "pari",
    "nemo", "hecke", "lll", "bkz", "quaternion", "categorical", "functors", "sheaves", "globular", "cas", "sage",
    "reduce", "axiom", "form", "gap", "oscar", "magma", "singular", "maple", "wolfram", "cocoa", "polynomial",
    "polynomials", "cad", "resultant", "simplification", "egg", "e-graphs", "flint", "arb", "calcium", "gmp",
    "mpc", "bigint", "fractions", "rational numbers", "schemes", "geometry", "triangulation", "meshing", "clipper",
    "geos", "shapely", "manifold", "manifolds", "geodesic", "geodesics", "curvature", "polyscope", "normaliz",
    "latte", "cdd", "tiling", "tilings", "minkowski", "topology", "knots", "regina", "snappy", "surfaces", "braids",
    "links", "homology", "cohomology", "mapper", "barcodes", "phat", "eirene", "perseus", "tda", "calculus", "limits",
    "derivatives", "integrals", "integration", "convergence", "inequalities", "convolution", "frames", "dft", "stft",
    "gabor", "erf", "fft", "fractal", "fractals", "sequence", "sequences", "ode", "odes", "dae", "bdf", "collocation",
    "pde", "pdes", "fem", "bem", "dune", "moose", "petsc", "chaos", "chaotic", "billiards", "synchronization",
    "sde", "dde", "matrix", "matrices", "eigen", "atlas", "gsl", "glm", "slate", "blaze", "armadillo",
    "determinant", "amg", "lanczos", "arnoldi", "metis", "scotch", "ginkgo", "interpolation", "spline", "splines",
    "kriging", "extrapolation", "jax", "enzyme", "zygote", "autograd", "tensor", "tensors", "ndarray", "numpy",
    "apl", "adjoint", "hessian", "jacobian", "floating point", "floating-point", "ryu", "libm", "highs", "scip",
    "cbc", "clp", "glpk", "copt", "ilp", "mip", "qp", "sdp", "scs", "ecos", "cosmo", "admm", "duality", "ceres",
    "bfgs", "baron", "optimization", "pso", "aco", "deap", "moea", "optuna", "hyperopt", "local search",
    "hill climbing", "jump", "pulp", "ampl", "gams", "gekko", "casadi", "tsp", "vrp", "scheduling", "knapsack",
    "lkh", "concorde", "statistics", "statistical", "bootstrap", "regression", "estimation", "cran",
    "r package", "r-package", "anova", "stata", "jasp", "jamovi", "bayesian", "hmc", "nuts", "smc", "stan", "pyro",
    "turing", "nimble", "jags", "bugs", "ppl", "posterior", "prior", "queues", "percolation", "probability",
    "probabilistic", "monte carlo", "monte-carlo", "time series", "time-series", "state space", "state-space",
    "forecasting", "prophet", "tsa", "distributions", "rng", "prng", "qmc", "sobol", "halton", "copula", "pca",
    "sem", "doe", "graph", "graphs", "traces", "bliss", "saucy", "matching", "cliques", "dijkstra", "ramsey",
    "combinatorics", "combinatorial", "permutation", "permutations", "combinations", "partitions", "posets",
    "poset", "matroid", "species", "fibonacci", "conjecture", "conjectures", "golden ratio", "csp", "bdd",
    "n-queens", "sudoku solver", "glucose", "lean", "idris", "f*", "fstar", "tactic", "tactics", "elpi", "ltac",
    "blueprint", "afp", "flt", "pfr", "formalized", "formalised", "formalizing", "atp", "vampire", "spass", "otter",
    "smt", "superposition", "resolution", "tableaux", "rewriting", "unification", "hammer", "logic", "forcing",
    "ordinals", "gödel", "godel", "kolmogorov", "fec", "bch", "viterbi", "dit", "entropy", "pairing", "pairings",
    "isogeny", "ntru", "lwe", "ntt", "rsa", "fri protocol", "lqr", "lqg", "pid control", "odl",
    "filters", "sampling", "denoising", "deconvolution", "regularization", "dsp", "seir", "r0", "epidemiology",
    "heston", "sabr", "greeks", "var", "markowitz", "gambit", "axelrod", "nim", "cfr", "auctions", "bargaining",
    "mcm", "icm", "comap", "cumcm", "建模", "国赛", "美赛", "ahp", "topsis", "pal", "prm", "mwp", "tora",
    "minerva", "mammoth", "copra", "pisa", "aime", "kan", "fno", "pinn", "operon", "eureqa", "plotting",
    "data visualization", "calculator", "kig", "numworks", "latex", "tex", "tikz", "lyx", "stix", "quiver",
    "nougat", "texify", "exercises", "homework", "solutions", "olympiad", "imo", "textbook", "textbooks",
    "cheat sheet", "cheatsheet", "study notes", "math", "maths", "mathematics", "mathematical", "scipy", "matlab",
    "octave", "scilab", "julia", "proof search", "rewriting system", "number formatting",
    "high precision", "high-precision", "mesh generation", "2d geometry", "3d geometry",
    "complex numbers", "approximation algorithms", "dynamic programming", "graph partitioning", "network analysis",
    "sampling theory", "random graphs", "importance sampling", "pi computation", "computing pi", "digits of pi",
    "pi digits", "plotting library", "signal processing", "signal-processing", "control systems",
    "control-systems", "tensor library", "tensor algebra", "differentiable programming", "elliptic curve",
    "sobol sequence", "mpc", "nonparametric", "posterior", "markov process", "markov chain", "markov chains",
}


def _build_subcategory_index(
    rules: dict[str, list[str]],
    topic_only: set[str] | frozenset[str],
    *,
    lowercase_patterns: bool,
) -> tuple[
    dict[str, list[tuple[int, str, str, int, int, bool, bool]]],
    list[tuple[int, str, re.Pattern[str], bool]],
    list[tuple[int, str, re.Pattern[str], bool]],
    dict[str, list[tuple[int, str]]],
]:
    """Build first-token inverted index, ASCII/non-ASCII fallback lists, and O(1) topic map."""
    token_index: dict[str, list[tuple[int, str, str, int, int, bool, bool]]] = {}
    ascii_fallback_entries: list[tuple[int, str, re.Pattern[str], bool]] = []
    non_ascii_fallback_entries: list[tuple[int, str, re.Pattern[str], bool]] = []
    topic_to_entries: dict[str, list[tuple[int, str]]] = {}

    entry_id = 0
    for sub_id, keywords in rules.items():
        for kw in keywords:
            pat_kw = kw.lower() if lowercase_patterns else kw
            is_topic_only = kw in topic_only
            if kw == kw.lower():
                topic_to_entries.setdefault(kw, []).append((entry_id, sub_id))

            m = _TOKEN_RE.search(pat_kw)
            if m is None:
                pat = re.compile(rf"(?<![a-z0-9]){re.escape(pat_kw)}(?![a-z0-9])")
                entry = (entry_id, sub_id, pat, is_topic_only)
                if pat_kw.isascii():
                    ascii_fallback_entries.append(entry)
                else:
                    non_ascii_fallback_entries.append(entry)
            else:
                first_token = m.group(0)
                token_offset = m.start()
                kw_len = len(pat_kw)
                is_single_token = token_offset == 0 and len(first_token) == kw_len
                token_index.setdefault(first_token, []).append(
                    (entry_id, sub_id, pat_kw, token_offset, kw_len, is_topic_only, is_single_token)
                )
            entry_id += 1

    return token_index, ascii_fallback_entries, non_ascii_fallback_entries, topic_to_entries


(
    _SUBCATEGORY_TOKEN_INDEX,
    _SUBCATEGORY_ASCII_FALLBACK_ENTRIES,
    _SUBCATEGORY_NON_ASCII_FALLBACK_ENTRIES,
    _TOPIC_TO_ENTRIES,
) = _build_subcategory_index(
    SUBCATEGORY_RULES, TOPIC_ONLY_KEYWORDS, lowercase_patterns=False
)
_SUBCATEGORY_FALLBACK_ENTRIES = (
    _SUBCATEGORY_ASCII_FALLBACK_ENTRIES + _SUBCATEGORY_NON_ASCII_FALLBACK_ENTRIES
)


def _scan_field(
    text: str,
    matched: set[int],
    sub_scores: dict[str, float],
    weight: float,
    *,
    allow_topic_only: bool = False,
    topic_only_weight: float = 0.0,
) -> None:
    if not text:
        return
    token_index = _SUBCATEGORY_TOKEN_INDEX
    ascii_alnum = _ASCII_ALNUM
    text_len = len(text)
    for m in _TOKEN_RE.finditer(text):
        candidates = token_index.get(m.group(0))
        if not candidates:
            continue
        tok_start = m.start()
        for entry_id, sub_id, kw_pat, token_offset, kw_len, is_topic_only, is_single_token in candidates:
            if entry_id in matched:
                continue
            if is_topic_only and not allow_topic_only:
                continue
            if not is_single_token:
                start = tok_start - token_offset
                end = start + kw_len
                if start < 0 or end > text_len:
                    continue
                if text[start:end] != kw_pat:
                    continue
                if start > 0 and text[start - 1] in ascii_alnum:
                    continue
                if end < text_len and text[end] in ascii_alnum:
                    continue
            matched.add(entry_id)
            pts = topic_only_weight if is_topic_only else weight
            sub_scores[sub_id] = sub_scores.get(sub_id, 0.0) + pts

    if _SUBCATEGORY_ASCII_FALLBACK_ENTRIES:
        for entry_id, sub_id, pat, is_topic_only in _SUBCATEGORY_ASCII_FALLBACK_ENTRIES:
            if entry_id in matched:
                continue
            if is_topic_only and not allow_topic_only:
                continue
            if pat.search(text):
                matched.add(entry_id)
                pts = topic_only_weight if is_topic_only else weight
                sub_scores[sub_id] = sub_scores.get(sub_id, 0.0) + pts

    if _SUBCATEGORY_NON_ASCII_FALLBACK_ENTRIES and not text.isascii():
        for entry_id, sub_id, pat, is_topic_only in _SUBCATEGORY_NON_ASCII_FALLBACK_ENTRIES:
            if entry_id in matched:
                continue
            if is_topic_only and not allow_topic_only:
                continue
            if pat.search(text):
                matched.add(entry_id)
                pts = topic_only_weight if is_topic_only else weight
                sub_scores[sub_id] = sub_scores.get(sub_id, 0.0) + pts


def _score_subcategories(
    topic_set: set[str],
    name_text: str,
    desc: str,
    query_hints: str,
    readme: str,
) -> dict[str, float]:
    matched: set[int] = set()
    sub_scores: dict[str, float] = {}
    topic_to_entries = _TOPIC_TO_ENTRIES

    for t in topic_set:
        entries = topic_to_entries.get(t)
        if entries:
            for entry_id, sub_id in entries:
                if entry_id not in matched:
                    matched.add(entry_id)
                    sub_scores[sub_id] = sub_scores.get(sub_id, 0.0) + 5.0

    _scan_field(name_text, matched, sub_scores, 4.0, allow_topic_only=True, topic_only_weight=2.0)
    _scan_field(desc, matched, sub_scores, 3.0)
    _scan_field(query_hints, matched, sub_scores, 3.0)
    _scan_field(readme, matched, sub_scores, 1.5)

    for sub_id in list(sub_scores):
        if sub_id in GENERIC_SUBCATEGORIES:
            sub_scores[sub_id] *= 0.4

    return sub_scores

_FALLBACK_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    ("logic-formal", re.compile(r"(?<![a-z0-9])(theorem\w*|lemma|proofs?|formali[sz]\w*|axiom\w*|logic\w*)(?![a-z0-9])")),
    ("algebra-number-theory", re.compile(r"(?<![a-z0-9])(algebra\w*|prime\w*|integers?|modular|group\w*|rings?|fields?)(?![a-z0-9])")),
    ("geometry-topology", re.compile(r"(?<![a-z0-9])(geometr\w*|topolog\w*|polygon\w*|triangle\w*|manifold\w*|surface\w*)(?![a-z0-9])")),
    ("analysis", re.compile(r"(?<![a-z0-9])(calculus|integral\w*|derivative\w*|fourier|series|fractal\w*|analysis)(?![a-z0-9])")),
    ("differential-equations", re.compile(r"(?<![a-z0-9])(differential equation\w*|dynamical|odes?|pdes?)(?![a-z0-9])")),
    ("numerical-analysis", re.compile(r"(?<![a-z0-9])(matri(?:x|ces)|vectors?|linear|numerical|solver\w*|approximat\w*)(?![a-z0-9])")),
    ("optimization-or", re.compile(r"(?<![a-z0-9])(optimi[sz]\w*|minimi[sz]\w*|heuristic\w*|scheduling|routing)(?![a-z0-9])")),
    ("probability-statistics", re.compile(r"(?<![a-z0-9])(statistic\w*|probabilit\w*|random\w*|stochastic|bayes\w*|distribution\w*)(?![a-z0-9])")),
    ("discrete-combinatorics", re.compile(r"(?<![a-z0-9])(graphs?|combinator\w*|permutation\w*|discrete|sequence\w*|puzzle\w*)(?![a-z0-9])")),
    ("coding-crypto", re.compile(r"(?<![a-z0-9])(cipher\w*|crypt\w*|codes|coding theory|entropy)(?![a-z0-9])")),
    ("applied-modeling", re.compile(r"(?<![a-z0-9])(model\w*|simulat\w*|control|epidemic\w*|financ\w*|games?)(?![a-z0-9])")),
    ("ai4math", re.compile(r"(?<![a-z0-9])(neural network\w*|deep learning|machine learning|llms?|language models?)(?![a-z0-9])")),
]


# arXiv primary categories (kept as "arxiv-<cat>" pseudo-topics on records found via paper abstracts)
ARXIV_SUBCATEGORY: dict[str, str] = {
    "math.AC": "rings-commutative-homological", "math.AG": "algebraic-geometry", "math.AP": "pde-methods",
    "math.AT": "topology-knots", "math.CA": "real-complex-analysis", "math.CO": "enumerative-combinatorics",
    "math.CT": "category-higher-algebra", "math.CV": "real-complex-analysis", "math.DG": "differential-geometry",
    "math.DS": "dynamical-systems-chaos", "math.FA": "real-complex-analysis", "math.GM": "general-math",
    "math.GN": "topology-knots", "math.GR": "group-representation", "math.GT": "topology-knots",
    "math.HO": "courses-problems", "math.IT": "information-theory", "math.KT": "rings-commutative-homological",
    "math.LO": "logic-computability", "math.MG": "convex-polytopes", "math.NA": "approximation-quadrature",
    "math.NT": "number-theory", "math.OA": "real-complex-analysis", "math.OC": "nonlinear-global",
    "math.PR": "stochastic-processes", "math.QA": "group-representation", "math.RA": "rings-commutative-homological",
    "math.RT": "group-representation", "math.SG": "differential-geometry", "math.SP": "harmonic-wavelets",
    "math.ST": "statistical-computing", "cs.LO": "logic-computability", "cs.SC": "cas-systems",
    "cs.CG": "computational-geometry", "cs.DM": "graph-theory", "cs.GT": "game-theory", "cs.MS": "general-math",
    "stat.CO": "statistical-computing", "stat.ME": "statistical-computing", "q-fin.MF": "financial-math",
    "q-fin.CP": "financial-math", "q-bio.PE": "math-biology", "eess.SY": "control-systems",
}


def arxiv_topic(category: str) -> str:
    return "arxiv-" + category.strip().lower().replace(".", "-")


_ARXIV_TOPIC_TO_SUB = {arxiv_topic(k): v for k, v in ARXIV_SUBCATEGORY.items()}


# Mathematics Subject Classification (2-digit) → subfield; swMATH records carry "msc-XX" pseudo-topics
MSC_SUBCATEGORY: dict[str, str] = {
    "00": "general-math", "01": "courses-problems", "03": "logic-computability", "05": "enumerative-combinatorics",
    "06": "rings-commutative-homological", "08": "rings-commutative-homological", "11": "number-theory",
    "12": "finite-fields-lattices", "13": "rings-commutative-homological", "14": "algebraic-geometry",
    "15": "dense-linear-algebra", "16": "rings-commutative-homological", "17": "group-representation",
    "18": "category-higher-algebra", "19": "rings-commutative-homological", "20": "group-representation",
    "22": "group-representation", "26": "real-complex-analysis", "28": "real-complex-analysis",
    "30": "real-complex-analysis", "31": "real-complex-analysis", "32": "real-complex-analysis",
    "33": "special-functions", "34": "ode-solvers", "35": "pde-methods", "37": "dynamical-systems-chaos",
    "39": "symbolic-calculus", "40": "real-complex-analysis", "41": "approximation-quadrature",
    "42": "harmonic-wavelets", "43": "harmonic-wavelets", "44": "harmonic-wavelets", "45": "pde-methods",
    "46": "real-complex-analysis", "47": "real-complex-analysis", "49": "control-systems",
    "51": "computational-geometry", "52": "convex-polytopes", "53": "differential-geometry",
    "54": "topology-knots", "55": "topology-knots", "57": "topology-knots", "58": "differential-geometry",
    "60": "stochastic-processes", "62": "statistical-computing", "65": "approximation-quadrature",
    "68": "general-math", "90": "nonlinear-global", "91": "game-theory", "92": "math-biology",
    "93": "control-systems", "94": "information-theory", "97": "courses-problems",
}

# Human-readable MSC names, used in synthesized swMATH descriptions
MSC_NAMES: dict[str, str] = {
    "00": "general mathematics", "01": "history of mathematics", "03": "mathematical logic and foundations",
    "05": "combinatorics", "06": "order, lattices and ordered algebraic structures", "08": "general algebraic systems",
    "11": "number theory", "12": "field theory and polynomials", "13": "commutative algebra",
    "14": "algebraic geometry", "15": "linear and multilinear algebra", "16": "associative rings and algebras",
    "17": "nonassociative rings and algebras", "18": "category theory and homological algebra", "19": "K-theory",
    "20": "group theory", "22": "topological groups and Lie groups", "26": "real functions", "28": "measure and integration",
    "30": "functions of a complex variable", "31": "potential theory", "32": "several complex variables",
    "33": "special functions", "34": "ordinary differential equations", "35": "partial differential equations",
    "37": "dynamical systems and ergodic theory", "39": "difference and functional equations",
    "40": "sequences, series and summability", "41": "approximations and expansions", "42": "harmonic analysis",
    "43": "abstract harmonic analysis", "44": "integral transforms", "45": "integral equations",
    "46": "functional analysis", "47": "operator theory", "49": "calculus of variations and optimal control",
    "51": "geometry", "52": "convex and discrete geometry", "53": "differential geometry", "54": "general topology",
    "55": "algebraic topology", "57": "manifolds and cell complexes", "58": "global analysis on manifolds",
    "60": "probability theory and stochastic processes", "62": "statistics", "65": "numerical analysis",
    "68": "computer science", "90": "operations research and mathematical programming",
    "91": "game theory, economics and finance", "92": "biology and other natural sciences",
    "93": "systems theory and control", "94": "information and communication theory", "97": "mathematics education",
}


def msc_topic(code: str) -> str:
    return f"msc-{code.strip()[:2]}"


_MSC_TOPIC_TO_SUB = {msc_topic(k): v for k, v in MSC_SUBCATEGORY.items()}

# CRAN Task Views (crawl_ecosystems_ext.CRAN_VIEWS, hyphenated) -> subfield. Applied only to records
# tagged "cran-task-view", so the same words as plain GitHub topics carry no extra weight.
CRAN_VIEW_TOPIC = "cran-task-view"
_CRAN_VIEW_TO_SUB = {
    "numerical-mathematics": "approximation-quadrature", "optimization": "nonlinear-global",
    "differential-equations": "ode-solvers", "distributions": "distributions-rng", "bayesian": "bayesian-mcmc",
    "time-series": "time-series", "cluster": "multivariate-doe", "experimental-design": "multivariate-doe",
    "extreme-value": "distributions-rng", "functional-data": "statistical-computing",
    "graphical-models": "statistical-computing", "missing-data": "statistical-computing",
    "mixed-models": "statistical-computing", "robust": "statistical-computing", "survival": "statistical-computing",
    "causal-inference": "statistical-computing", "compositional-data": "multivariate-doe",
    "meta-analysis": "statistical-computing", "psychometrics": "statistical-computing",
    "teaching-statistics": "courses-problems", "network-analysis": "graph-theory", "finance": "financial-math",
    "actuarial-science": "financial-math",
}


# When no keyword fires, a mathematics-specific host says more than the generic fallback does
_PLATFORM_PRIORS: list[tuple[str, tuple[str, str]]] = [
    ("afp:", ("logic-formal", "formal-libraries")),
    ("lean:", ("logic-formal", "formal-libraries")),
    ("rocq:", ("logic-formal", "formal-libraries")),
    ("coq:", ("logic-formal", "formal-libraries")),
    ("gap:", ("algebra-number-theory", "group-representation")),
    ("m2:", ("computer-algebra", "polynomial-systems")),
    ("macaulay2:", ("computer-algebra", "polynomial-systems")),
    ("toms:", ("numerical-analysis", "approximation-quadrature")),
    ("netlib:", ("numerical-analysis", "approximation-quadrature")),
    ("cran:", ("probability-statistics", "statistical-computing")),
]


def _platform_prior(full_name: str, url: str) -> tuple[str, str] | None:
    for prefix, prior in _PLATFORM_PRIORS:
        if full_name.startswith(prefix):
            return prior
    host = _url_host(url)
    if host in ("isa-afp.org", "www.isa-afp.org"):
        return ("logic-formal", "formal-libraries")
    if host in ("www.netlib.org", "netlib.org", "calgo.acm.org"):
        return ("numerical-analysis", "approximation-quadrature")
    return None


def classify_repo(
    repo: dict[str, Any],
    signals: set[str],
    seed_entry: dict[str, Any] | None = None,
) -> tuple[str, list[str], list[str], bool]:
    """
    Assign (primary_domain, domains_list, subcategories_list, is_awesome_list).
    """
    full_name = (repo.get("full_name") or "").lower()
    desc = (repo.get("description") or "").lower()
    topics = [t.lower() for t in (repo.get("topics") or [])]
    topic_set = set(topics)
    readme = (repo.get("readme_snippet") or "").lower()
    query_hints = " ".join(s for s in signals if ":" in s).lower()

    text = f"{full_name} {desc} {' '.join(topics)} {readme} {query_hints}"

    if seed_entry:
        doms = [d for d in (seed_entry.get("domains") or []) if d in DOMAIN_INDEX]
        subs = [s for s in (seed_entry.get("subcategories") or []) if s in SUBCATEGORY_INDEX]
        if doms:
            is_awesome = "awesome" in full_name or "awesome-math" in subs
            return doms[0], doms[:3], subs[:4], is_awesome

    # Names split on separators so "awesome-lean" and "lean4_mathlib" match word-wise
    name_text = re.sub(r"[/_.:-]", " ", full_name)

    sub_scores = _score_subcategories(topic_set, name_text, desc, query_hints, readme)

    for t in topic_set:
        hint_sub = _ARXIV_TOPIC_TO_SUB.get(t) or _MSC_TOPIC_TO_SUB.get(t)
        if hint_sub:
            sub_scores[hint_sub] = sub_scores.get(hint_sub, 0) + (1.2 if hint_sub in GENERIC_SUBCATEGORIES else 3.0)
    if CRAN_VIEW_TOPIC in topic_set:
        for t in topic_set:
            view_sub = _CRAN_VIEW_TO_SUB.get(t)
            if view_sub:
                sub_scores[view_sub] = sub_scores.get(view_sub, 0) + 3.0

    dom_scores: dict[str, float] = {}
    for sub_id, pts in sub_scores.items():
        dom_id = SUBCATEGORY_LIST[SUBCATEGORY_INDEX[sub_id]]["domain_id"]
        dom_scores[dom_id] = dom_scores.get(dom_id, 0) + pts

    # Generic-only matches defer to a platform prior, then a domain-specific fallback pattern
    only_generic = bool(sub_scores) and set(sub_scores) <= GENERIC_SUBCATEGORIES
    if not dom_scores or only_generic:
        prior = _platform_prior(full_name, str(repo.get("url") or ""))
        if prior:
            dom_scores[prior[0]] = dom_scores.get(prior[0], 0) + 2.5
            sub_scores[prior[1]] = sub_scores.get(prior[1], 0) + 2.5
        else:
            for dom_id, pat in _FALLBACK_PATTERNS:
                if pat.search(text):
                    dom_scores[dom_id] = dom_scores.get(dom_id, 0) + 2.5
                    break
        if not dom_scores:
            dom_scores[FALLBACK_DOMAIN] = 1
            sub_scores[FALLBACK_SUBCATEGORY] = 1

    sorted_doms = sorted(dom_scores.items(), key=lambda kv: (-kv[1], kv[0]))
    sorted_subs = sorted(sub_scores.items(), key=lambda kv: (-kv[1], kv[0]))

    # Keep secondary domains only when they carry real weight relative to the primary
    top_score = sorted_doms[0][1]
    domains_out = [d for d, s in sorted_doms[:3] if s >= max(2.0, top_score * 0.34)] or [sorted_doms[0][0]]
    primary_dom = domains_out[0]
    subs_out = [s for s, _ in sorted_subs if SUBCATEGORY_LIST[SUBCATEGORY_INDEX[s]]["domain_id"] in domains_out][:4]
    if not subs_out or SUBCATEGORY_LIST[SUBCATEGORY_INDEX[subs_out[0]]]["domain_id"] != primary_dom:
        # A fallback-pattern domain has no subfield score yet: lead with its broadest member
        dom = DOMAINS[DOMAIN_INDEX[primary_dom]]
        lead = dom["subcategories"][-1]["id"] if primary_dom == FALLBACK_DOMAIN else dom["subcategories"][0]["id"]
        subs_out = [lead] + [s for s in subs_out if s != lead][:3]

    is_awesome = "awesome" in full_name or "awesome-math" in subs_out or (
        "awesome" in desc and ("curated" in desc or "list" in desc or "resources" in desc)
    )
    if is_awesome and "general-education" not in domains_out:
        domains_out = (domains_out + ["general-education"])[:3]
        if "awesome-math" not in subs_out:
            subs_out = (subs_out + ["awesome-math"])[:4]

    return primary_dom, domains_out, subs_out, is_awesome


CURATED_REGISTRY_PLATFORMS = ("swmath", "formal-libs", "cas-packages", "netlib")


def compute_quality_and_flags(
    repo: dict[str, Any],
    relevance_score: int,
    pushed_days_ago: int,
    created_days_ago: int,
    signals: set[str],
    is_awesome: bool,
) -> tuple[float, int]:
    """
    Return (quality_score, flags_bitmask).
    flags_bitmask:
      bit 0 (1): archived
      bit 1 (2): is_new (created <= 14d OR newly discovered in weekly sync)
      bit 2 (4): is_niche_gem (stars < 60, active <= 365d or released, relevance >= 35)
      bit 3 (8): peer-reviewed (JOSS, OpenAlex journal paper, AFP entry, ACM TOMS algorithm, or curated flag)
      bit 4 (16): is_awesome_list
      bit 5 (32): is_non_github (platform != "github")
    """
    platform = normalize_platform(repo.get("platform") or "github")
    norm_signals = {ns for s in signals if (ns := normalize_source(s))}
    stars = int(repo.get("stars") or 0)
    downloads = int(repo.get("downloads") or 0)
    archived = bool(repo.get("is_archived"))
    has_release = bool(repo.get("release_tag"))
    has_license = bool(repo.get("license"))
    has_desc = len((repo.get("description") or "").strip()) >= 15
    is_seed = "seed" in norm_signals

    # Normalized multi-platform impact score (0..45)
    if platform == "github":
        impact_pts = min(45.0, math.log10(stars + 1) * 13.5)
    elif platform in ("gitlab", "sourceforge"):
        star_sig = math.log10(stars + 1) * 15.0
        dl_sig = math.log10(downloads + 1) * 7.5 if downloads > 0 else 0.0
        seed_floor = 26.0 if is_seed else 0.0
        impact_pts = min(45.0, max(star_sig, dl_sig, seed_floor))
    elif platform == "huggingface":
        like_sig = math.log10(stars + 1) * 16.0
        dl_sig = math.log10(downloads + 1) * 8.0 if downloads > 0 else 0.0
        bonus = 4.0 if (stars > 0 and downloads > 0) else 0.0
        impact_pts = min(45.0, max(like_sig, dl_sig) + bonus)
    elif platform in ("conda-pypi", "julia-matlab"):
        star_sig = math.log10(stars + 1) * 13.5
        dl_sig = math.log10(downloads + 1) * 7.2 if downloads > 0 else 0.0
        curated_floor = 28.0 if is_seed else (18.0 if (stars == 0 and downloads == 0) else 14.0)
        impact_pts = min(45.0, max(star_sig, dl_sig, curated_floor))
    elif platform == "journals":
        # stars holds OpenAlex cited_by_count
        impact_pts = min(45.0, math.log10(stars + 1) * 16.0 + 10.0)
    elif platform == "swmath":
        # downloads holds the number of zbMATH Open articles that cite the software
        curated_floor = 28.0 if is_seed else 20.0
        impact_pts = min(45.0, max(curated_floor, math.log10(downloads + 1) * 15.0 + 12.0))
    elif platform in ("formal-libs", "cas-packages", "netlib"):
        # Refereed or community-maintained registries: a floor plus any star/download signal
        curated_floor = 28.0 if is_seed else 20.0
        star_dl = max(
            math.log10(stars + 1) * 14.0,
            math.log10(downloads + 1) * 7.5 if downloads > 0 else 0.0,
        )
        impact_pts = min(45.0, max(curated_floor, star_dl))
    else:
        # zenodo, academic-web
        curated_floor = 28.0 if is_seed else (20.0 if platform == "academic-web" else 16.0)
        star_dl = max(
            math.log10(stars + 1) * 14.0,
            math.log10(downloads + 1) * 7.5 if downloads > 0 else 0.0,
        )
        impact_pts = min(45.0, max(curated_floor, star_dl))

    if pushed_days_ago >= 9999 and platform != "github":
        recency_pts = 10.0 if (is_seed or platform in CURATED_REGISTRY_PLATFORMS + ("academic-web", "journals")) else 6.0
    else:
        recency_pts = max(0.0, 22.0 * math.exp(-pushed_days_ago / 365.0))

    hygiene_pts = (8.0 if has_release else 0.0) + (6.0 if has_license else 0.0) + (6.0 if has_desc else 0.0)
    provenance_pts = min(13.0, relevance_score / 10.0)
    archive_penalty = 18.0 if archived else 0.0

    quality = round(min(100.0, max(1.0, impact_pts + recency_pts + hygiene_pts + provenance_pts - archive_penalty)), 1)

    is_new = created_days_ago <= 14 or bool(repo.get("newly_discovered"))
    is_non_github = platform != "github"
    if not is_non_github:
        is_niche_gem = (
            not archived
            and stars < 60
            and (pushed_days_ago <= 365 or has_release)
            and (relevance_score >= 35 or is_seed or "joss" in norm_signals or "org" in norm_signals or "arxiv" in norm_signals)
        )
    else:
        is_niche_gem = (
            not archived
            and stars < 60
            and downloads < 50_000
            and (
                pushed_days_ago <= 540
                or has_release
                or is_seed
                or platform in CURATED_REGISTRY_PLATFORMS + ("zenodo",)
            )
            and (relevance_score >= 35 or is_seed)
        )

    is_peer = bool(norm_signals & {"joss", "openalex", "afp"}) or bool(repo.get("is_peer_reviewed"))

    flags = 0
    if archived:
        flags |= 1
    if is_new:
        flags |= 2
    if is_niche_gem:
        flags |= 4
    if is_peer:
        flags |= 8
    if is_awesome:
        flags |= 16
    if is_non_github:
        flags |= 32

    return quality, flags


def days_since(iso_ts: str | None, now: datetime | None = None) -> int:
    if not iso_ts:
        return 9999
    now = now or datetime.now(timezone.utc)
    try:
        raw = iso_ts.strip()
        if len(raw) == 10 and raw[4] == "-" and raw[7] == "-":
            dt = datetime.fromisoformat(raw).replace(tzinfo=timezone.utc)
        else:
            dt = datetime.fromisoformat(raw.replace("Z", "+00:00"))
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=timezone.utc)
        return max(0, (now - dt).days)
    except Exception:
        return 9999
