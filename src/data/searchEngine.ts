import { mightContain, queryTrigrams } from './trigrams';
import type { FilterState, RepoRecord, SortKey } from '../types/catalog';
import type { LoadedCatalog, SearchTextChunk } from './loadCatalog';
import { safeHttpUrl } from './safeUrl';
import { parseSearchQuery } from './searchQuery';
import { countCandidate, createFacetCounts, facetMatcher, type FacetCounts } from './facets';

export const SYNONYM_GROUPS: string[][] = [
  // Algebra & number theory
  ['abstract algebra', '抽象代数'],
  ['group theory', '群论', 'permutation group', '置换群'],
  ['representation theory', '表示论'],
  ['lie algebra', '李代数', 'lie group', '李群'],
  ['commutative algebra', '交换代数'],
  ['homological algebra', '同调代数'],
  ['ring theory', '环论'],
  ['number theory', '数论'],
  ['algebraic number theory', '代数数论', 'number field', '数域'],
  ['prime', 'primes', '素数', '质数'],
  ['integer factorization', '整数分解', '因数分解'],
  ['modular form', 'modular forms', '模形式'],
  ['elliptic curve', 'elliptic curves', '椭圆曲线'],
  ['l-function', 'l-functions', 'l函数'],
  ['finite field', 'finite fields', 'galois field', '有限域', '伽罗瓦域'],
  ['lattice reduction', 'lll', '格约化', '格基约化'],
  ['geometric algebra', 'clifford algebra', '几何代数', '克利福德代数'],
  ['quaternion', 'quaternions', '四元数'],
  ['category theory', '范畴论'],
  ['arbitrary precision', 'multiprecision', 'multiple precision', 'bignum', 'big integer', '任意精度', '多精度', '高精度'],
  // Symbolic computation
  ['computer algebra', 'computer algebra system', '计算机代数', '符号计算'],
  ['symbolic', '符号运算'],
  ['groebner', 'gröbner', 'grobner', 'gröbner basis', 'groebner basis', '格罗布纳基', 'gröbner 基'],
  ['polynomial system', 'polynomial systems', '多项式方程组', '多项式系统'],
  ['homotopy continuation', '同伦延拓'],
  ['polynomial', 'polynomials', '多项式'],
  ['symbolic integration', '符号积分'],
  ['expression parser', 'math parser', '表达式解析', '公式解析'],
  ['term rewriting', 'rewriting', '项重写', '重写系统'],
  // Geometry & topology
  ['geometry', '几何'],
  ['computational geometry', '计算几何'],
  ['algebraic geometry', '代数几何'],
  ['differential geometry', '微分几何'],
  ['riemannian', 'riemannian manifold', '黎曼流形', '黎曼几何'],
  ['manifold', 'manifolds', '流形'],
  ['convex hull', '凸包'],
  ['delaunay', 'delaunay triangulation', '德劳内三角剖分', '三角剖分'],
  ['voronoi', 'voronoi diagram', '沃罗诺伊图', 'voronoi 图'],
  ['mesh generation', 'meshing', '网格生成', '网格剖分'],
  ['geometry processing', 'mesh processing', '几何处理', '网格处理'],
  ['polytope', 'polyhedra', 'polyhedron', '多面体'],
  ['tiling', 'tilings', 'tessellation', '镶嵌', '密铺'],
  ['topology', 'topological', '拓扑', '拓扑学'],
  ['algebraic topology', '代数拓扑'],
  ['persistent homology', '持续同调', '持久同调'],
  ['topological data analysis', 'tda', '拓扑数据分析'],
  ['knot', 'knots', 'knot theory', '纽结', '纽结理论'],
  ['3-manifold', '3-manifolds', 'three-manifold', '三维流形'],
  ['homology', '同调'],
  // Analysis & special functions
  ['analysis', '分析学'],
  ['real analysis', '实分析'],
  ['complex analysis', '复分析', 'conformal mapping', '共形映射'],
  ['fourier', 'fft', 'fast fourier transform', '傅里叶', '快速傅里叶变换'],
  ['wavelet', 'wavelets', '小波'],
  ['harmonic analysis', '调和分析'],
  ['special function', 'special functions', '特殊函数'],
  ['bessel', 'bessel function', '贝塞尔函数'],
  ['hypergeometric', '超几何函数'],
  ['fractal', 'fractals', 'mandelbrot', '分形'],
  ['calculus', '微积分'],
  ['functional analysis', '泛函分析'],
  // Differential equations & dynamics
  ['differential equation', 'differential equations', '微分方程'],
  ['ordinary differential equation', 'ordinary differential equations', 'odeint', '常微分方程'],
  ['partial differential equation', 'partial differential equations', 'pde', 'pdes', '偏微分方程'],
  ['stochastic differential equation', 'stochastic differential equations', '随机微分方程'],
  ['delay differential equation', 'delay differential equations', '时滞微分方程'],
  ['fractional differential', 'fractional calculus', '分数阶微分', '分数阶'],
  ['finite element', 'finite elements', 'fem', '有限元'],
  ['finite difference', '有限差分'],
  ['finite volume', '有限体积'],
  ['spectral method', 'spectral methods', '谱方法'],
  ['boundary element', '边界元'],
  ['dynamical system', 'dynamical systems', '动力系统'],
  ['chaos', 'chaotic', '混沌'],
  ['nonlinear dynamics', '非线性动力学'],
  ['bifurcation', '分岔', '分叉'],
  ['continuation', 'numerical continuation', '数值延拓'],
  ['conservation law', 'conservation laws', 'hyperbolic', '守恒律', '双曲方程'],
  // Numerical analysis & linear algebra
  ['numerical analysis', 'numerical methods', '数值分析', '数值方法', '数值计算'],
  ['linear algebra', '线性代数'],
  ['matrix', 'matrices', '矩阵'],
  ['sparse matrix', 'sparse matrices', 'sparse linear', '稀疏矩阵'],
  ['eigenvalue', 'eigenvalues', 'eigensolver', '特征值'],
  ['linear solver', 'linear system', 'linear systems', '线性方程组', '线性求解器'],
  ['iterative method', 'krylov', '迭代法', 'krylov 子空间'],
  ['multigrid', 'algebraic multigrid', '多重网格'],
  ['blas', 'lapack', '基础线性代数'],
  ['tensor', 'tensors', '张量'],
  ['tensor decomposition', '张量分解'],
  ['interpolation', '插值'],
  ['approximation', 'function approximation', '逼近', '函数逼近'],
  ['spline', 'splines', 'b-spline', '样条'],
  ['quadrature', 'numerical integration', 'cubature', '数值积分', '求积'],
  ['root finding', 'root-finding', '求根'],
  ['nonlinear solver', 'nonlinear equations', '非线性方程'],
  ['automatic differentiation', 'autodiff', 'algorithmic differentiation', '自动微分'],
  ['interval arithmetic', '区间算术', '区间运算'],
  ['floating point', 'floating-point', '浮点', '浮点数'],
  ['verified numerics', 'validated numerics', 'rigorous numerics', '验证数值', '严格数值'],
  ['high performance computing', 'hpc', '高性能计算'],
  ['gpu', 'cuda', 'gpu 加速'],
  // Optimization & operations research
  ['optimization', 'optimisation', '优化', '最优化'],
  ['convex optimization', 'convex programming', '凸优化'],
  ['linear programming', 'linear program', 'simplex', '线性规划', '单纯形法'],
  ['integer programming', 'mixed-integer', 'mixed integer', 'milp', 'minlp', '整数规划', '混合整数'],
  ['quadratic programming', '二次规划'],
  ['semidefinite programming', 'semidefinite', 'sdp', '半定规划'],
  ['conic optimization', '锥优化', '锥规划'],
  ['nonlinear programming', 'nonlinear optimization', '非线性规划', '非线性优化'],
  ['global optimization', '全局优化'],
  ['derivative-free', 'derivative free', 'blackbox optimization', '无导数优化', '黑箱优化'],
  ['bayesian optimization', '贝叶斯优化'],
  ['evolutionary', 'evolutionary algorithm', 'genetic algorithm', '进化算法', '遗传算法'],
  ['metaheuristic', 'metaheuristics', '元启发式', '启发式算法'],
  ['multi-objective', 'multiobjective', '多目标优化'],
  ['particle swarm', 'pso', '粒子群'],
  ['operations research', '运筹学'],
  ['combinatorial optimization', '组合优化'],
  ['vehicle routing', 'vrp', '车辆路径'],
  ['traveling salesman', 'travelling salesman', 'tsp', '旅行商'],
  ['scheduling', '排程', '调度'],
  ['constraint programming', 'constraint solver', '约束规划', '约束求解'],
  ['optimal transport', 'wasserstein', '最优传输'],
  ['optimal control', '最优控制'],
  ['model predictive control', 'mpc', '模型预测控制'],
  ['control theory', 'control systems', '控制理论', '控制系统'],
  ['least squares', '最小二乘'],
  ['modeling language', 'algebraic modeling', '建模语言'],
  // Probability & statistics
  ['probability', '概率', '概率论'],
  ['statistics', 'statistical', '统计', '统计学'],
  ['bayesian', 'bayesian inference', '贝叶斯', '贝叶斯推断'],
  ['mcmc', 'markov chain monte carlo', '马尔可夫链蒙特卡洛'],
  ['monte carlo', '蒙特卡洛', '蒙特卡罗'],
  ['probabilistic programming', '概率编程'],
  ['stochastic process', 'stochastic processes', '随机过程'],
  ['markov chain', 'markov chains', '马尔可夫链'],
  ['hidden markov', 'hmm', '隐马尔可夫'],
  ['gaussian process', 'gaussian processes', '高斯过程'],
  ['regression', '回归'],
  ['mixed model', 'mixed-effects', '混合效应模型'],
  ['time series', 'time-series', '时间序列'],
  ['forecasting', '预测'],
  ['kalman', 'kalman filter', '卡尔曼滤波'],
  ['survival analysis', '生存分析'],
  ['causal inference', '因果推断'],
  ['uncertainty quantification', '不确定性量化'],
  ['sensitivity analysis', '敏感性分析'],
  ['random number', 'random number generator', 'rng', 'prng', '随机数'],
  ['econometrics', '计量经济'],
  ['structural equation', '结构方程'],
  ['queueing', 'queueing theory', '排队论'],
  ['extreme value', '极值'],
  ['kriging', 'geostatistics', '克里金', '地统计'],
  // Discrete math & graphs
  ['combinatorics', 'combinatorial', '组合数学', '组合学'],
  ['graph theory', '图论'],
  ['network analysis', 'network science', '网络分析', '复杂网络'],
  ['graph partitioning', '图划分'],
  ['integer sequence', 'integer sequences', 'oeis', '整数数列'],
  ['permutation', 'permutations', '置换', '排列'],
  ['sat solver', 'sat solving', 'boolean satisfiability', 'sat 求解'],
  ['cellular automaton', 'cellular automata', 'game of life', '元胞自动机', '生命游戏'],
  // Logic & formal proof
  ['theorem proving', 'theorem prover', 'theorem provers', '定理证明', '定理证明器'],
  ['proof assistant', 'interactive theorem', '证明助手', '交互式定理证明'],
  ['automated theorem proving', 'automated reasoning', '自动定理证明', '自动推理'],
  ['formalization', 'formalized', 'formalisation', 'formal proof', 'formal proofs', '形式化', '形式化证明'],
  ['formal verification', '形式验证', '形式化验证'],
  ['smt solver', 'smt solvers', 'satisfiability modulo', 'smt 求解'],
  ['type theory', 'dependent types', 'dependently typed', '类型论', '依赖类型'],
  ['homotopy type theory', 'hott', 'univalent', '同伦类型论'],
  ['lean4', 'lean 4'],
  ['coq', 'rocq'],
  ['logic', 'mathematical logic', '逻辑', '数理逻辑'],
  ['set theory', '集合论'],
  ['model checking', '模型检测'],
  ['proof', 'proofs', '证明'],
  // Cryptography & coding theory
  ['cryptography', 'crypto', '密码学', '密码'],
  ['post-quantum', 'lattice-based', '后量子密码', '格密码'],
  ['homomorphic encryption', 'fhe', '同态加密'],
  ['zero-knowledge', 'zk-snark', 'snark', '零知识证明'],
  ['pairing', 'pairing-based', '双线性对', '配对'],
  ['coding theory', 'error-correcting', 'error correcting', '编码理论', '纠错码'],
  ['reed-solomon', 'reed solomon', '里德-所罗门码'],
  ['ldpc', '低密度奇偶校验'],
  ['information theory', 'entropy', '信息论', '熵'],
  ['signal processing', '信号处理'],
  ['inverse problem', 'inverse problems', '反问题'],
  ['tomography', '断层成像', '层析成像'],
  // Applied & interdisciplinary mathematics
  ['mathematical modeling', 'mathematical modelling', '数学建模'],
  ['epidemic', 'epidemiology', 'sir model', 'seir', '传染病模型', '流行病'],
  ['systems biology', '系统生物学'],
  ['quantitative finance', '量化金融', '金融数学'],
  ['option pricing', '期权定价'],
  ['portfolio optimization', 'portfolio', '投资组合'],
  ['actuarial', '精算'],
  ['game theory', '博弈论'],
  ['nash equilibrium', '纳什均衡'],
  ['social choice', 'voting', '社会选择', '投票'],
  ['fair division', '公平分配'],
  // AI for mathematics
  ['mathematical reasoning', 'math reasoning', '数学推理'],
  ['math word problem', 'word problems', '数学应用题'],
  ['olympiad', '奥数', '数学奥林匹克'],
  ['autoformalization', '自动形式化'],
  ['neural theorem proving', '神经定理证明'],
  ['symbolic regression', '符号回归'],
  ['physics-informed', 'pinn', '物理信息神经网络'],
  ['neural operator', '神经算子'],
  ['scientific machine learning', 'sciml', '科学机器学习'],
  ['llm', 'large language model', '大语言模型', '大模型'],
  ['benchmark', '基准', '评测'],
  ['dataset', 'datasets', '数据集'],
  // Visualization, education & typesetting
  ['visualization', 'visualisation', 'plotting', '可视化', '绘图'],
  ['function plot', 'graphing', 'graphing calculator', '函数绘图', '图形计算器'],
  ['animation', 'manim', '动画'],
  ['dynamic geometry', 'interactive geometry', 'geogebra', '动态几何', '交互几何'],
  ['calculator', '计算器'],
  ['latex', '排版'],
  ['math typesetting', 'math rendering', 'mathml', '公式排版', '公式渲染'],
  ['math ocr', 'formula recognition', '公式识别'],
  ['education', 'teaching', 'tutorial', 'course', '教育', '教学', '教程', '课程'],
  ['textbook', 'lecture notes', '教材', '讲义'],
  ['competition', 'contest', '竞赛'],
  ['awesome list', 'awesome', '资源列表'],
];

const SYNONYM_MAP = new Map<string, string[]>();
for (const group of SYNONYM_GROUPS) {
  for (const term of group) {
    const existing = SYNONYM_MAP.get(term) || [];
    for (const peer of group) {
      if (peer !== term && !existing.includes(peer)) existing.push(peer);
    }
    SYNONYM_MAP.set(term, existing);
  }
}

export const DEFAULT_FILTERS: FilterState = {
  q: '',
  domain: '',
  sub: '',
  platform: '',
  preset: 'all',
  lang: '',
  stars: 'all',
  freshness: 'all',
  hideArchived: true,
  source: '',
  license: '',
  sort: 'quality',
  viewMode: 'list',
  page: 1,
  pageSize: 30,
};

interface CompiledTermGroup {
  /** Variants left after dropping any that contain a shorter variant */
  minimal: string[];
  textHit: Uint8Array;
  domBits: number;
  subHit: Uint8Array;
  anySub: boolean;
  platHit: Uint8Array;
  anyPlat: boolean;
  srcBits: number;
  langHit: Uint8Array;
  anyLang: boolean;
  /** False when no field, subfield, platform, registry or language label matched: only textHit counts */
  anyLabel: boolean;
}

// Short ASCII terms (ode, sat, fft, lean, sage) only match whole words: as substrings they would hit
// "code", "satellite", "clean" and "usage". A trailing plural "s" still matches (odes, pdes).
const SHORT_TERM_RE = /^[a-z0-9]{1,4}$/;

function isWordCode(code: number): boolean {
  return (code >= 48 && code <= 57) || (code >= 97 && code <= 122);
}

function isWholeWordAt(text: string, pos: number, len: number): boolean {
  if (pos > 0 && isWordCode(text.charCodeAt(pos - 1))) return false;
  const after = pos + len;
  if (!isWordCode(text.charCodeAt(after))) return true;
  return text.charCodeAt(after) === 115 && !isWordCode(text.charCodeAt(after + 1));
}

/** True when every record matching `longer` also matches `shorter`, under the same matching rules. */
function coveredBy(longer: string, shorter: string): boolean {
  if (!SHORT_TERM_RE.test(shorter)) return longer.includes(shorter);
  for (let pos = longer.indexOf(shorter); pos !== -1; pos = longer.indexOf(shorter, pos + 1)) {
    if (isWholeWordAt(longer, pos, shorter.length)) return true;
  }
  return false;
}

/** Sets out[id] = 1 for every record whose own text contains needle: one native scan per chunk. */
function markTextHits(chunks: SearchTextChunk[], needle: string, out: Uint8Array): void {
  const wideNeedle = /[^\u0000-\u00ff]/.test(needle);
  const wholeWord = SHORT_TERM_RE.test(needle);
  const grams = queryTrigrams(needle);
  for (let c = 0; c < chunks.length; c++) {
    const { wide, trigrams } = chunks[c];
    if (wideNeedle && !wide) continue;
    if (trigrams && !mightContain(trigrams, grams)) continue;
    const { text, starts, ids } = chunks[c];
    const last = starts.length - 1;
    let pos = text.indexOf(needle);
    while (pos !== -1) {
      if (wholeWord && !isWholeWordAt(text, pos, needle.length)) {
        pos = text.indexOf(needle, pos + 1);
        continue;
      }
      let lo = 0;
      let hi = last;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (starts[mid] <= pos) lo = mid;
        else hi = mid - 1;
      }
      out[ids[lo]] = 1;
      if (lo === last) break;
      pos = text.indexOf(needle, starts[lo + 1]);
    }
  }
}

function anyVariantIn(label: string, variants: string[]): boolean {
  for (let v = 0; v < variants.length; v++) {
    if (coveredBy(label, variants[v])) return true;
  }
  return false;
}

/** Record id's own text, as a slice of its chunk (no copy in V8). */
function recordTextOf(catalog: LoadedCatalog, id: number): string {
  const chunk = catalog.searchText[catalog.textChunk[id]];
  const k = catalog.textSlot[id];
  const end = k + 1 < chunk.starts.length ? chunk.starts[k + 1] - 1 : chunk.text.length;
  return chunk.text.slice(chunk.starts[k], end);
}

// Reuse completed terms while the user adds words, changes facets, or backspaces.
// Only full scans are reusable. Snapshot identity keeps preview hits isolated
// from the full catalog. Bound the text bitmaps by both count and bytes.
const termCache = new WeakMap<LoadedCatalog, Map<string, CompiledTermGroup>>();
const MAX_CACHED_TERMS = 32;
const TERM_CACHE_BYTES = 4 * 1024 * 1024;

function compileTermGroup(
  variants: string[],
  catalog: LoadedCatalog,
  candidates: Int32Array | null,
): CompiledTermGroup {
  // An English term and its Chinese equivalent can share the bitmap only
  // when the full set of variants agrees. Ranking still uses the typed term.
  const key = variants.length === 1 ? variants[0] : [...variants].sort().join('\0');
  const cache = termCache.get(catalog);
  const hit = cache?.get(key);
  if (cache && hit) {
    cache.delete(key);
    cache.set(key, hit);
    return hit;
  }
  const labels = catalog.searchLabels;
  // A variant that contains another variant only matches records the shorter one already matches
  const minimal = variants.filter((v, i) => !variants.some((u, j) => j !== i && u !== v && coveredBy(v, u)));
  const textHit = new Uint8Array(catalog.repos.length);
  if (candidates === null) {
    for (const v of minimal) markTextHits(catalog.searchText, v, textHit);
  } else if (minimal.length === 1) {
    const needle = minimal[0];
    const isWide = /[^\u0000-\u00ff]/.test(needle);
    const isShort = SHORT_TERM_RE.test(needle);
    const chunks = catalog.searchText;
    const textChunk = catalog.textChunk;
    const textSlot = catalog.textSlot;
    if (!isShort) {
      for (let c = 0; c < candidates.length; c++) {
        const id = candidates[c];
        const chunk = chunks[textChunk[id]];
        if (isWide && !chunk.wide) continue;
        const k = textSlot[id];
        const end = k + 1 < chunk.starts.length ? chunk.starts[k + 1] - 1 : chunk.text.length;
        if (chunk.text.slice(chunk.starts[k], end).includes(needle)) textHit[id] = 1;
      }
    } else {
      for (let c = 0; c < candidates.length; c++) {
        const id = candidates[c];
        const chunk = chunks[textChunk[id]];
        if (isWide && !chunk.wide) continue;
        const k = textSlot[id];
        const end = k + 1 < chunk.starts.length ? chunk.starts[k + 1] - 1 : chunk.text.length;
        const text = chunk.text.slice(chunk.starts[k], end);
        for (let pos = text.indexOf(needle); pos !== -1; pos = text.indexOf(needle, pos + 1)) {
          if (isWholeWordAt(text, pos, needle.length)) {
            textHit[id] = 1;
            break;
          }
        }
      }
    }
  } else {
    const isWide = minimal.map((v) => /[^\u0000-\u00ff]/.test(v));
    const isShort = minimal.map((v) => SHORT_TERM_RE.test(v));
    const chunks = catalog.searchText;
    const textChunk = catalog.textChunk;
    const textSlot = catalog.textSlot;
    for (let c = 0; c < candidates.length; c++) {
      const id = candidates[c];
      const chunk = chunks[textChunk[id]];
      const k = textSlot[id];
      const end = k + 1 < chunk.starts.length ? chunk.starts[k + 1] - 1 : chunk.text.length;
      const text = chunk.text.slice(chunk.starts[k], end);
      for (let v = 0; v < minimal.length; v++) {
        if (isWide[v] && !chunk.wide) continue;
        const needle = minimal[v];
        if (!isShort[v]) {
          if (text.includes(needle)) {
            textHit[id] = 1;
            break;
          }
        } else {
          let found = false;
          for (let pos = text.indexOf(needle); pos !== -1; pos = text.indexOf(needle, pos + 1)) {
            if (isWholeWordAt(text, pos, needle.length)) {
              found = true;
              break;
            }
          }
          if (found) {
            textHit[id] = 1;
            break;
          }
        }
      }
    }
  }
  let domBits = 0;
  for (let i = 0; i < labels.domains.length; i++) {
    if (anyVariantIn(labels.domains[i], variants)) domBits |= 1 << i;
  }
  const subHit = new Uint8Array(labels.subs.length);
  let anySub = false;
  for (let i = 0; i < labels.subs.length; i++) {
    if (anyVariantIn(labels.subs[i], variants)) {
      subHit[i] = 1;
      anySub = true;
    }
  }
  const platHit = new Uint8Array(labels.platforms.length);
  let anyPlat = false;
  for (let i = 0; i < labels.platforms.length; i++) {
    if (anyVariantIn(labels.platforms[i], variants)) {
      platHit[i] = 1;
      anyPlat = true;
    }
  }
  let srcBits = 0;
  for (let i = 0; i < labels.registrySources.length; i++) {
    const entry = labels.registrySources[i];
    if (anyVariantIn(entry.token, variants)) srcBits |= entry.bit;
  }
  const langHit = new Uint8Array(labels.langs.length);
  let anyLang = false;
  for (let i = 0; i < labels.langs.length; i++) {
    if (anyVariantIn(labels.langs[i], variants)) {
      langHit[i] = 1;
      anyLang = true;
    }
  }
  const anyLabel = domBits !== 0 || anySub || srcBits !== 0 || anyPlat || anyLang;
  const group = { minimal, textHit, domBits, subHit, anySub, platHit, anyPlat, srcBits, langHit, anyLang, anyLabel };
  if (!candidates && key.length <= 256 && textHit.byteLength <= TERM_CACHE_BYTES) {
    const entries = cache ?? new Map<string, CompiledTermGroup>();
    if (entries.size >= MAX_CACHED_TERMS || (entries.size + 1) * textHit.byteLength > TERM_CACHE_BYTES) {
      const first = entries.keys().next();
      if (!first.done) entries.delete(first.value);
    }
    entries.set(key, group);
    if (!cache) termCache.set(catalog, entries);
  }
  return group;
}

// Relevance weights, on the same 0-100 scale as quality (see the quality-sort branch of filterAndSortRepos)
const EXACT_NAME_BONUS = 60;
const PHRASE_IN_NAME_BONUS = 40;
const TERM_IN_NAME_BONUS = 10;
const OWN_TEXT_BONUS = 15;
const NAME_SEPARATORS_RE = /[-_.]+/g;

/** "lean:openai/foo" -> "openai/foo": the registry prefix says where a record lives, not what it is called. */
function nameWithoutRegistry(fullNameLower: string): string {
  const colon = fullNameLower.indexOf(':');
  if (colon <= 0) return fullNameLower;
  const slash = fullNameLower.indexOf('/');
  return slash < 0 || colon < slash ? fullNameLower.slice(colon + 1) : fullNameLower;
}

/** Short terms must start a word of the name: "ode" names "ode-solvers", not "vscode". */
function nameHasTerm(name: string, term: string): boolean {
  if (!SHORT_TERM_RE.test(term)) return name.includes(term);
  for (let at = name.indexOf(term); at >= 0; at = name.indexOf(term, at + 1)) {
    if (at === 0 || !isWordCode(name.charCodeAt(at - 1))) return true;
  }
  return false;
}

// Narrow to candidate records once they are under 1/6 of the catalog: per-record tests beat a full scan there
const NARROW_SCAN_RATIO = 6;
// Only defer near-miss facet counting when near-miss candidates exceed this floor (avoids async flicker on tiny catalogs)
const DEFER_FACET_THRESHOLD = 1024;

// Search runs synchronously. None of these working buffers escape into the
// result set or the term cache. Reuse them across keystrokes and snapshots.
const SORT_CACHE_THRESHOLD = 1024;
type CachedSortKey = Exclude<SortKey, 'quality'>;
const sortOrderCache = new WeakMap<LoadedCatalog, Partial<Record<CachedSortKey, Int32Array>>>();
let sortMaskScratch = new Uint8Array(0);
function getSortMaskBuffer(len: number): Uint8Array {
  if (sortMaskScratch.length < len) sortMaskScratch = new Uint8Array(len);
  return sortMaskScratch;
}

function compareRecords(a: RepoRecord, b: RepoRecord, sort: CachedSortKey): number {
  if (sort === 'stars' || sort === 'citations' || sort === 'likes') {
    // A zero in the chosen unit still sorts above records measured in a different unit.
    const va = a.metric === sort ? a.stars : -1;
    const vb = b.metric === sort ? b.stars : -1;
    return vb - va || b.quality - a.quality;
  }
  if (sort === 'pushed') {
    return a.pushedDays - b.pushedDays || b.stars - a.stars;
  }
  if (sort === 'rising') {
    return b.starsDelta - a.starsDelta || a.pushedDays - b.pushedDays || b.stars - a.stars;
  }
  if (sort === 'created') {
    return b.createdDateNum - a.createdDateNum || b.stars - a.stars;
  }
  if (sort === 'name') {
    // Plain code-unit order: localeCompare costs ~100+ ms on large catalogs
    return a.fullNameLower < b.fullNameLower ? -1 : a.fullNameLower > b.fullNameLower ? 1 : 0;
  }
  return 0;
}

function getSortedOrder(catalog: LoadedCatalog, sort: CachedSortKey): Int32Array {
  let byMode = sortOrderCache.get(catalog);
  const cached = byMode?.[sort];
  if (cached) return cached;
  const list = catalog.repos;
  const order = new Int32Array(list.length);
  for (let i = 0; i < list.length; i++) order[i] = i;
  order.sort((a, b) => compareRecords(list[a], list[b], sort) || a - b);
  if (!byMode) {
    byMode = {};
    sortOrderCache.set(catalog, byMode);
  }
  byMode[sort] = order;
  return order;
}

let candidateScratch = new Int32Array(0);
let scoreScratch = new Float64Array(0);
let facetScratch = new Uint16Array(0);
function getCandidateBuffer(len: number): Int32Array {
  if (candidateScratch.length < len) candidateScratch = new Int32Array(len);
  return candidateScratch;
}

/** A record matches a term group through a label (field, subfield, platform, registry, language) or its text. */
function groupMatches(cg: CompiledTermGroup, r: RepoRecord): boolean {
  if (cg.textHit[r.id] === 1) return true;
  if (cg.domBits !== 0 && (cg.domBits & (r.domMask !== 0 ? r.domMask : 1 << r.primaryDomIdx)) !== 0) return true;
  if (cg.anyPlat && cg.platHit[r.platformIdx] === 1) return true;
  if (cg.srcBits !== 0 && (cg.srcBits & r.srcMask) !== 0) return true;
  if (cg.anyLang && cg.langHit[r.langIdx] === 1) return true;
  if (cg.anySub) {
    for (let k = 0; k < r.subIdxs.length; k++) {
      if (cg.subHit[r.subIdxs[k]] === 1) return true;
    }
  }
  return false;
}

// A literal phrase has to occur inside a single original field. Joined text
// chunks alone would let "foo bar" match a name ending in foo and a description
// starting with bar, or two unrelated topic tags.
function containsPhrase(r: RepoRecord, value: string, catalog: LoadedCatalog): boolean {
  return r.fullNameLower.includes(value) || r.descLower.includes(value)
    || (r.topicsLower.includes(value) && r.topics.some(topic => topic.toLowerCase().includes(value)))
    || !!catalog.descZhMap[r.fullNameLower]?.toLowerCase().includes(value);
}

type ParsedQuery = ReturnType<typeof parseSearchQuery>;

export interface FilteredRepos {
  /** Matching record IDs in catalog order (pre-sorted by quality desc). */
  ids: Int32Array;
  /** Compiled term groups for quality relevance scoring. */
  compiled: CompiledTermGroup[];
  /** Primary query terms (one per term group) for quality relevance scoring. */
  primaryTerms: string[];
  /** True when near-miss retention for disjunctive facet counts would defeat NARROW_SCAN_RATIO. */
  deferFacetCounts: boolean;
}

const EMPTY_IDS = new Int32Array(0);
const EMPTY_COMPILED: CompiledTermGroup[] = [];
const EMPTY_TERMS: string[] = [];

function applyTextFilters(
  catalog: LoadedCatalog,
  pq: ParsedQuery,
  ids: Int32Array,
  count: number,
  compiled: CompiledTermGroup[] | null,
): number {
  const list = catalog.repos;
  // Tighten candidates after every term; broad groups use joined chunk scans.
  // Selective groups only examine survivors and must not enter the full-hit cache.
  for (const variants of pq.termGroups) {
    const narrow = count * NARROW_SCAN_RATIO < list.length;
    const group = compileTermGroup(variants, catalog, narrow ? ids.subarray(0, count) : null);
    if (compiled) compiled.push(group);
    let kept = 0;
    for (let i = 0; i < count; i++) {
      const id = ids[i];
      if (group.anyLabel ? groupMatches(group, list[id]) : group.textHit[id] === 1) ids[kept++] = id;
    }
    if (!kept) return 0;
    count = kept;
  }

  for (const { value, negated } of pq.phrases) {
    let kept = 0;
    for (let i = 0; i < count; i++) {
      const id = ids[i];
      if (containsPhrase(list[id], value, catalog) !== negated) ids[kept++] = id;
    }
    if (!kept) return 0;
    count = kept;
  }

  if (pq.negTerms.length) {
    let kept = 0;
    if (count * NARROW_SCAN_RATIO < list.length) {
      for (let i = 0; i < count; i++) {
        const id = ids[i];
        if (!anyVariantIn(recordTextOf(catalog, id), pq.negTerms)) ids[kept++] = id;
      }
    } else {
      const negHit = new Uint8Array(list.length);
      for (const term of pq.negTerms) markTextHits(catalog.searchText, term, negHit);
      for (let i = 0; i < count; i++) {
        const id = ids[i];
        if (!negHit[id]) ids[kept++] = id;
      }
    }
    count = kept;
  }

  return count;
}

function sortCandidateIds(
  catalog: LoadedCatalog,
  ids: Int32Array,
  count: number,
  compiled: CompiledTermGroup[],
  primaryTerms: string[],
  sort: SortKey,
): RepoRecord[] {
  if (!count) return [];
  const list = catalog.repos;
  if (sort !== 'quality' && count > SORT_CACHE_THRESHOLD) {
    const order = getSortedOrder(catalog, sort);
    const out: RepoRecord[] = new Array(count);
    if (count === list.length) {
      for (let i = 0; i < order.length; i++) out[i] = list[order[i]];
      return out;
    }
    const mask = getSortMaskBuffer(list.length);
    mask.fill(0, 0, list.length);
    for (let i = 0; i < count; i++) mask[ids[i]] = 1;
    for (let i = 0, k = 0; i < order.length; i++) {
      const id = order[i];
      if (mask[id]) out[k++] = list[id];
    }
    return out;
  }

  const out: RepoRecord[] = new Array(count);
  for (let i = 0; i < count; i++) out[i] = list[ids[i]];

  // Sort
  if (sort === 'quality') {
    const termGroupCount = primaryTerms.length;
    if (termGroupCount === 0) {
      // Already pre-sorted by quality desc
      return out;
    }
    // One relevance score per match (O(M)), then a plain numeric sort.
    // score = quality + name evidence x quality/100 + own-text bonus. A name that repeats the query
    // is cheap to have: a 2-star "computer-algebra-system" must not outrank SymPy, so a name match
    // counts in proportion to the record's quality instead of ranking ahead of it.
    const qJoined = primaryTerms.join(' ');
    const slashQ = `/${qJoined}`;
    // Replacing separators can only affect a match that contains a space
    // or one of the separators. Most single-word queries need no allocation.
    const normalizeName = /[ ._-]/.test(qJoined);
    if (scoreScratch.length < list.length) scoreScratch = new Float64Array(list.length);
    const score = scoreScratch; // Every survivor's slot is overwritten before sorting.
    for (let i = 0; i < out.length; i++) {
      const r = out[i];
      const name = nameWithoutRegistry(r.fullNameLower);
      // Names with spaces are paper or record titles (Zenodo, swMATH): a hit there is not a name hit
      const titleLike = name.includes(' ');
      let nameEvidence = 0;
      let nameHits = 0;
      let directAll = true;
      // Synonyms count as direct hits: a Lean library described as "theorem proving" ranks for 定理证明
      for (let t = 0; t < termGroupCount; t++) {
        const cg = compiled[t];
        let inName = false;
        for (let v = 0; v < cg.minimal.length && !titleLike; v++) {
          if (nameHasTerm(name, cg.minimal[v])) {
            inName = true;
            break;
          }
        }
        if (inName) {
          nameHits++;
        } else if (cg.textHit[r.id] !== 1 && cg.langHit[r.langIdx] !== 1) {
          directAll = false;
        }
      }
      if (!titleLike) {
        const spaced = normalizeName ? name.replace(NAME_SEPARATORS_RE, ' ') : name;
        if (name === qJoined || name.endsWith(slashQ) || spaced === qJoined || spaced.endsWith(slashQ)) {
          nameEvidence += EXACT_NAME_BONUS;
        } else if (spaced.includes(qJoined)) {
          nameEvidence += PHRASE_IN_NAME_BONUS;
        }
        nameEvidence += Math.min(3, nameHits) * TERM_IN_NAME_BONUS;
      }
      const trust = r.quality / 100;
      score[r.id] = r.quality + nameEvidence * trust * trust + (directAll ? OWN_TEXT_BONUS : 0);
    }
    out.sort((a, b) => score[b.id] - score[a.id] || b.stars - a.stars);
  } else {
    out.sort((a, b) => compareRecords(a, b, sort));
  }

  return out;
}

/** Strict filtering (mask === 0 only) so selective single-facet filters stay below NARROW_SCAN_RATIO. */
export function filterRepos(catalog: LoadedCatalog, filters: FilterState): FilteredRepos {
  const pq = parseSearchQuery(filters.q, catalog, SYNONYM_MAP);
  const { misses } = facetMatcher(catalog, filters);
  const list = catalog.repos;
  const ids = getCandidateBuffer(list.length);
  const hasTextWork = pq.termGroups.length > 0 || pq.phrases.length > 0 || pq.negTerms.length > 0;
  let count = 0;
  let nearMissCount = 0;
  nextRecord: for (let i = 0; i < list.length; i++) {
    const r = list[i];
    const mask = misses(r);
    if (mask) {
      if (hasTextWork && (mask & (mask - 1)) === 0) nearMissCount++;
      continue;
    }
    for (const test of pq.metadata) {
      if (!test(r)) continue nextRecord;
    }
    ids[count++] = r.id;
  }
  const nearMissTotal = count + nearMissCount;
  const deferFacetCounts = hasTextWork
    && count * NARROW_SCAN_RATIO < list.length
    && nearMissTotal * NARROW_SCAN_RATIO >= list.length
    && nearMissTotal > DEFER_FACET_THRESHOLD;
  if (!count) {
    return { ids: EMPTY_IDS, compiled: EMPTY_COMPILED, primaryTerms: EMPTY_TERMS, deferFacetCounts };
  }

  const compiled: CompiledTermGroup[] = [];
  count = applyTextFilters(catalog, pq, ids, count, compiled);
  if (!count) {
    return { ids: EMPTY_IDS, compiled: EMPTY_COMPILED, primaryTerms: EMPTY_TERMS, deferFacetCounts };
  }

  return {
    ids: ids.slice(0, count),
    compiled,
    primaryTerms: pq.termGroups.map((g) => g[0]),
    deferFacetCounts,
  };
}

/** Sort an already-filtered result set without rerunning filtering or facet counting. */
export function sortFilteredRepos(catalog: LoadedCatalog, filtered: FilteredRepos, sort: SortKey): RepoRecord[] {
  return sortCandidateIds(
    catalog,
    filtered.ids,
    filtered.ids.length,
    filtered.compiled,
    filtered.primaryTerms,
    sort,
  );
}

/** Compute exact disjunctive facet counts independently of strict filtering and sorting. */
export function computeFacetCounts(
  catalog: LoadedCatalog,
  filters: FilterState,
  target: FacetCounts = createFacetCounts(catalog),
): FacetCounts {
  const pq = parseSearchQuery(filters.q, catalog, SYNONYM_MAP);
  const { misses, inField } = facetMatcher(catalog, filters);
  const list = catalog.repos;
  const ids = getCandidateBuffer(list.length);
  if (facetScratch.length < list.length) facetScratch = new Uint16Array(list.length);
  const failed = facetScratch;
  let count = 0;
  nextRecord: for (let i = 0; i < list.length; i++) {
    const r = list[i];
    const mask = misses(r);
    if (mask && (mask & (mask - 1))) continue;
    failed[i] = mask;
    for (const test of pq.metadata) {
      if (!test(r)) continue nextRecord;
    }
    ids[count++] = r.id;
  }
  if (!count) return target;

  count = applyTextFilters(catalog, pq, ids, count, null);
  for (let i = 0; i < count; i++) {
    const id = ids[i];
    const r = list[id];
    countCandidate(target, r, failed[id], inField(r));
  }
  return target;
}

export function filterAndSortRepos(catalog: LoadedCatalog, filters: FilterState, counts?: FacetCounts): RepoRecord[] {
  if (!counts) {
    return sortFilteredRepos(catalog, filterRepos(catalog, filters), filters.sort);
  }
  const pq = parseSearchQuery(filters.q, catalog, SYNONYM_MAP);
  const { misses, inField } = facetMatcher(catalog, filters);
  const list = catalog.repos;
  const ids = getCandidateBuffer(list.length);
  // For live counts, keep candidates that could match if exactly one facet
  // changed. The same text, phrase and operator tests apply to those candidates.
  if (facetScratch.length < list.length) facetScratch = new Uint16Array(list.length);
  const failed = facetScratch;
  let count = 0;
  nextRecord: for (let i = 0; i < list.length; i++) {
    const r = list[i];
    const mask = misses(r);
    if (mask && (mask & (mask - 1))) continue;
    failed[i] = mask;
    for (const test of pq.metadata) {
      if (!test(r)) continue nextRecord;
    }
    ids[count++] = r.id;
  }
  if (!count) return [];

  const compiled: CompiledTermGroup[] = [];
  count = applyTextFilters(catalog, pq, ids, count, compiled);
  if (!count) return [];

  let matched = 0;
  for (let i = 0; i < count; i++) {
    const id = ids[i];
    const r = list[id];
    countCandidate(counts, r, failed[id], inField(r));
    if (!failed[id]) ids[matched++] = id;
  }
  if (!matched) return [];

  return sortCandidateIds(
    catalog,
    ids,
    matched,
    compiled,
    pq.termGroups.map((g) => g[0]),
    filters.sort,
  );
}

// Build posting lists lazily. Most users never request related tools, and a
// preview catalog must not contribute candidates to the full catalog.
interface RelatedIndex {
  domains: number[][];
  subs: number[][];
}
const relatedIndexes = new WeakMap<LoadedCatalog, RelatedIndex>();

function relatedIndex(catalog: LoadedCatalog): RelatedIndex {
  const cached = relatedIndexes.get(catalog);
  if (cached) return cached;
  const domains: number[][] = [];
  const subs: number[][] = [];
  for (const r of catalog.repos) {
    (domains[r.primaryDomIdx] ??= []).push(r.id);
    for (const sub of r.subIdxs) (subs[sub] ??= []).push(r.id);
  }
  const index = { domains, subs };
  relatedIndexes.set(catalog, index);
  return index;
}

/** Keep a bounded top list, using shared topics and subfields before quality. */
export function findSimilarRepos(catalog: LoadedCatalog, target: RepoRecord, limit = 6): RepoRecord[] {
  if (!Number.isFinite(limit) || limit < 1) return [];
  limit = Math.floor(limit);

  const { domains, subs } = relatedIndex(catalog);
  const overlap = new Uint8Array(catalog.repos.length);
  const ids: number[] = [];
  for (const sub of new Set(target.subIdxs)) {
    for (const id of subs[sub] ?? []) {
      if (overlap[id]++ === 0) ids.push(id);
    }
  }
  for (const id of domains[target.primaryDomIdx] ?? []) {
    if (!overlap[id]) ids.push(id);
  }

  const tags = new Set(target.topics.filter(t => t !== target.langLower && t !== target.platformId));
  const top: { repo: RepoRecord; score: number }[] = [];
  for (const id of ids) {
    const r = catalog.repos[id];
    if (r.id === target.id || r.isArchived) continue;

    let shared = 0;
    if (tags.size) {
      for (const tag of r.topics) if (tags.has(tag)) shared++;
    }
    // Saturate overlap so heavily tagged projects do not dominate the list.
    const score = (r.primaryDomIdx === target.primaryDomIdx ? 4 : 0)
      + Math.min(3, overlap[id]) * 6 + Math.min(4, shared) * 3
      + (target.langLower !== 'other' && r.langLower === target.langLower ? 1 : 0) + r.quality / 100;
    if (top.length === limit && score < top[limit - 1].score) continue;
    if (r.fullNameLower === target.fullNameLower || (target.url && r.url === target.url)) continue;
    let at = top.length;
    while (at > 0 && score > top[at - 1].score) at--;
    if (at === limit) continue;
    top.splice(at, 0, { repo: r, score });
    if (top.length > limit) top.pop();
  }
  return top.map(hit => hit.repo);
}

/**
 * CSV for spreadsheets. Descriptions and names are crawled third-party text, so a cell that starts
 * with = + - @ (or a tab/CR) is prefixed with ' to stop Excel/Sheets from running it as a formula.
 * A UTF-8 BOM makes Excel read Chinese and other non-ASCII text correctly.
 * Keep the original column order and put each counter in its own unit. A blank
 * cell means that metric does not apply, whereas a recorded zero stays zero.
 */
export function exportReposAsCsv(catalog: LoadedCatalog, repos: RepoRecord[]): string {
  const esc = (raw: string) => {
    const v = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return `"${v.replace(/"/g, '""')}"`;
  };
  const lines = [
    'full_name,platform,url,stars,forks,language,license,primary_domain,release_tag,install_cmd,pushed_days_ago,description,metric,citations,likes',
  ];
  for (const r of repos) {
    const dom = catalog.domainIdByIdx[r.primaryDomIdx] || '';
    lines.push(
      [
        esc(r.fullName),
        esc(r.platformId),
        esc(safeHttpUrl(r.url)),
        r.metric === 'stars' ? r.stars : '',
        r.forks,
        esc(r.language),
        esc(r.license),
        esc(dom),
        esc(r.releaseTag),
        esc(r.installCmd),
        r.pushedDays,
        esc(r.desc),
        r.metric,
        r.metric === 'citations' ? r.stars : '',
        r.metric === 'likes' ? r.stars : '',
      ].join(',')
    );
  }
  return '\uFEFF' + lines.join('\r\n');
}
