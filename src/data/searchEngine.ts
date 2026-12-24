import type { FilterState, RepoRecord } from '../types/catalog';
import type { LoadedCatalog, SearchTextChunk } from './loadCatalog';
import { safeHttpUrl } from './safeUrl';

const SYSTEMS_LANGS = new Set(['rust', 'julia', 'c++', 'c', 'zig', 'fortran']);

const SYNONYM_GROUPS: string[][] = [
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

interface ParsedQuery {
  termGroups: string[][];
  negTerms: string[];
  opLang: string;
  opLicense: string;
  opPlatform: string;
  opDomainBit: number;
  opDomainImpossible: boolean;
  starsMin: number;
  starsMax: number;
  excludeArchivedOp: boolean;
}

function parseSearchQuery(rawQ: string, catalog: LoadedCatalog): ParsedQuery {
  const parsed: ParsedQuery = {
    termGroups: [],
    negTerms: [],
    opLang: '',
    opLicense: '',
    opPlatform: '',
    opDomainBit: 0,
    opDomainImpossible: false,
    starsMin: -1,
    starsMax: Infinity,
    excludeArchivedOp: false,
  };
  const trimmed = rawQ.trim();
  if (!trimmed) return parsed;

  const tokens: string[] = [];
  const tokenRe = /"([^"]+)"|(\S+)/g;
  let m: RegExpExecArray | null;
  while ((m = tokenRe.exec(trimmed)) !== null) {
    const val = (m[1] ?? m[2] ?? '').trim().toLowerCase();
    if (val) tokens.push(val);
  }

  for (const tok of tokens) {
    if (tok === '-archived' || tok === 'is:unarchived') {
      parsed.excludeArchivedOp = true;
      continue;
    }
    const colonIdx = tok.indexOf(':');
    if (colonIdx > 0 && !tok.startsWith('-')) {
      const op = tok.slice(0, colonIdx);
      const val = tok.slice(colonIdx + 1);
      if (val) {
        if (op === 'lang' || op === 'language') {
          parsed.opLang = val === 'cpp' ? 'c++' : val === 'js' ? 'javascript' : val === 'ts' ? 'typescript' : val;
          continue;
        }
        if (op === 'license' || op === 'lic') {
          parsed.opLicense = val;
          continue;
        }
        if (op === 'platform' || op === 'plat') {
          parsed.opPlatform = val;
          continue;
        }
        if (op === 'domain' || op === 'dom') {
          let domIdx = catalog.domainIdxById[val];
          if (domIdx === undefined) {
            const found = catalog.meta.domains.find(
              (d) => d.id.includes(val) || d.name_en.toLowerCase().includes(val) || d.name_zh.toLowerCase().includes(val),
            );
            if (found) domIdx = catalog.domainIdxById[found.id];
          }
          if (domIdx !== undefined) {
            parsed.opDomainBit = 1 << domIdx;
          } else {
            parsed.opDomainImpossible = true;
          }
          continue;
        }
        if (op === 'stars' || op === 'star') {
          const sm = /^(>=|<=|>|<)?(\d+)$/.exec(val);
          if (sm) {
            const cmp = sm[1] || '>=';
            const n = Number(sm[2]);
            if (cmp === '>') parsed.starsMin = Math.max(parsed.starsMin, n + 1);
            else if (cmp === '>=') parsed.starsMin = Math.max(parsed.starsMin, n);
            else if (cmp === '<') parsed.starsMax = Math.min(parsed.starsMax, n - 1);
            else if (cmp === '<=') parsed.starsMax = Math.min(parsed.starsMax, n);
            continue;
          }
        }
      }
    }

    if (tok.startsWith('-') && tok.length > 1) {
      parsed.negTerms.push(tok.slice(1));
      continue;
    }

    const syns = SYNONYM_MAP.get(tok);
    parsed.termGroups.push(syns ? [tok, ...syns] : [tok]);
  }

  return parsed;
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
  for (let c = 0; c < chunks.length; c++) {
    const { text, starts, ids, wide } = chunks[c];
    if (wideNeedle && !wide) continue;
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

/**
 * candidates: record ids that already match every earlier term group. When given, only their text is
 * tested; records outside the set fail an earlier group anyway, so their textHit stays 0.
 */
function compileTermGroup(
  variants: string[],
  catalog: LoadedCatalog,
  candidates: Int32Array | null,
): CompiledTermGroup {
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
  return { minimal, textHit, domBits, subHit, anySub, platHit, anyPlat, srcBits, langHit, anyLang, anyLabel };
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

let candidateScratch = new Int32Array(0);
function getCandidateBuffer(len: number): Int32Array {
  if (candidateScratch.length < len) candidateScratch = new Int32Array(len);
  return candidateScratch;
}

function collectMetadataCandidates(
  list: RepoRecord[],
  buf: Int32Array,
  excludeArchived: boolean,
  hasOtherMetaFilter: boolean,
  domBit: number,
  opDomainBit: number,
  subIdx: number | undefined,
  platIdx: number | undefined,
  opPlatIdx: number | undefined,
  srcBit: number,
  langFilterIdx: number,
  langFilterStr: string,
  opLang: string,
  licFilter: string,
  opLicense: string,
  hasStarOp: boolean,
  starsMin: number,
  starsMax: number,
  preset: FilterState['preset'],
  starsBucket: FilterState['stars'],
  maxPushed: number,
): number {
  let n = 0;
  if (!hasOtherMetaFilter) {
    for (let i = 0; i < list.length; i++) {
      if (!list[i].isArchived) buf[n++] = i;
    }
    return n;
  }
  for (let i = 0; i < list.length; i++) {
    const r = list[i];
    if (excludeArchived && r.isArchived) continue;
    if (domBit && (r.domMask & domBit) === 0) continue;
    if (opDomainBit && (r.domMask & opDomainBit) === 0) continue;
    if (subIdx !== undefined && !r.subIdxs.includes(subIdx)) continue;
    if (platIdx !== undefined && r.platformIdx !== platIdx) continue;
    if (opPlatIdx !== undefined && r.platformIdx !== opPlatIdx) continue;
    if (srcBit && (r.srcMask & srcBit) === 0) continue;
    if (langFilterIdx >= 0 && r.langIdx !== langFilterIdx) continue;
    if (langFilterStr && r.langLower !== langFilterStr) continue;
    if (opLang && (opLang.length < 3 ? r.langLower !== opLang : !r.langLower.includes(opLang))) continue;
    if (licFilter && r.licenseLower !== licFilter) continue;
    if (opLicense && r.licenseLower !== opLicense && !r.licenseLower.includes(opLicense)) continue;
    if (hasStarOp && (r.stars < starsMin || r.stars > starsMax)) continue;
    if (preset !== 'all') {
      switch (preset) {
        case 'beyond-github':
          if (!r.isNonGithub) continue;
          break;
        case 'niche':
          if (!r.isNicheGem) continue;
          break;
        case 'new':
          if (!r.isNew) continue;
          break;
        case 'active90':
          if (r.pushedDays > 90 || r.isArchived) continue;
          break;
        case 'joss':
          if (!r.isJoss) continue;
          break;
        case 'systems':
          if (!SYSTEMS_LANGS.has(r.langLower)) continue;
          break;
        case 'awesome':
          if (!r.isAwesome) continue;
          break;
      }
    }
    if (starsBucket !== 'all') {
      switch (starsBucket) {
        case '500+':
          if (r.stars < 500) continue;
          break;
        case '100-499':
          if (r.stars < 100 || r.stars > 499) continue;
          break;
        case '20-99':
          if (r.stars < 20 || r.stars > 99) continue;
          break;
        case '1-19':
          if (r.stars < 1 || r.stars > 19) continue;
          break;
      }
    }
    if (r.pushedDays > maxPushed) continue;
    buf[n++] = r.id;
  }
  return n;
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

export function filterAndSortRepos(catalog: LoadedCatalog, filters: FilterState): RepoRecord[] {
  const pq = parseSearchQuery(filters.q, catalog);
  if (pq.opDomainImpossible) return [];

  const domIdx = filters.domain ? catalog.domainIdxById[filters.domain] : undefined;
  const domBit = domIdx !== undefined ? 1 << domIdx : 0;

  const subIdx = filters.sub ? catalog.subIdxById[filters.sub] : undefined;

  let platIdx: number | undefined;
  if (filters.platform) {
    platIdx = catalog.platformIdxById[filters.platform];
    if (platIdx === undefined) return [];
  }

  let opPlatIdx: number | undefined;
  if (pq.opPlatform) {
    opPlatIdx = catalog.platformIdxById[pq.opPlatform];
    if (opPlatIdx === undefined) {
      const matchedPlat = catalog.platforms.find((p) => p.id.includes(pq.opPlatform));
      if (matchedPlat) opPlatIdx = catalog.platformIdxById[matchedPlat.id];
      else return [];
    }
  }

  const srcIdx = filters.source ? catalog.sourceIdxById[filters.source] : undefined;
  const srcBit = srcIdx !== undefined ? 1 << srcIdx : 0;

  const langFilter = filters.lang ? filters.lang.toLowerCase() : '';
  let langFilterIdx = -1;
  let langFilterStr = '';
  if (langFilter) {
    const langs = catalog.searchLabels.langs;
    const idx = langs.indexOf(langFilter);
    if (idx === -1) {
      if (langFilter !== 'other') return [];
      langFilterStr = langFilter;
    } else if (langFilter !== 'other' && langs.lastIndexOf(langFilter) === idx) {
      langFilterIdx = idx;
    } else {
      langFilterStr = langFilter;
    }
  }
  const licFilter = filters.license ? filters.license.toLowerCase() : '';

  const out: RepoRecord[] = [];
  const list = catalog.repos;
  const termGroupCount = pq.termGroups.length;
  const negCount = pq.negTerms.length;
  const hasStarOp = pq.starsMin >= 0 || pq.starsMax < Infinity;
  const excludeArchived = filters.hideArchived || pq.excludeArchivedOp;
  const hasOtherMetaFilter =
    domBit !== 0 ||
    pq.opDomainBit !== 0 ||
    subIdx !== undefined ||
    platIdx !== undefined ||
    opPlatIdx !== undefined ||
    srcBit !== 0 ||
    langFilter !== '' ||
    pq.opLang !== '' ||
    licFilter !== '' ||
    pq.opLicense !== '' ||
    hasStarOp ||
    filters.preset !== 'all' ||
    filters.stars !== 'all' ||
    filters.freshness !== 'all';
  const hasMetaFilter = excludeArchived || hasOtherMetaFilter;

  const compiled: CompiledTermGroup[] = [];
  const maxPushed =
    filters.freshness === '30d' ? 30 : filters.freshness === '180d' ? 180 : filters.freshness === '365d' ? 365 : Infinity;
  if (termGroupCount === 0 && negCount === 0) {
    if (!hasMetaFilter) {
      for (let i = 0; i < list.length; i++) out.push(list[i]);
    } else {
      const buf = getCandidateBuffer(list.length);
      const n = collectMetadataCandidates(
        list, buf, excludeArchived, hasOtherMetaFilter, domBit, pq.opDomainBit, subIdx, platIdx, opPlatIdx, srcBit,
        langFilterIdx, langFilterStr, pq.opLang, licFilter, pq.opLicense, hasStarOp, pq.starsMin, pq.starsMax,
        filters.preset, filters.stars, maxPushed,
      );
      for (let i = 0; i < n; i++) out.push(list[buf[i]]);
    }
  } else {
    let candidates: Int32Array | null = null;
    const deferredArchiveOnly = excludeArchived && !hasOtherMetaFilter;
    if (hasOtherMetaFilter) {
      const buf = getCandidateBuffer(list.length);
      const n = collectMetadataCandidates(
        list, buf, excludeArchived, hasOtherMetaFilter, domBit, pq.opDomainBit, subIdx, platIdx, opPlatIdx, srcBit,
        langFilterIdx, langFilterStr, pq.opLang, licFilter, pq.opLicense, hasStarOp, pq.starsMin, pq.starsMax,
        filters.preset, filters.stars, maxPushed,
      );
      if (n === 0) return [];
      candidates = buf.subarray(0, n);
    } else if (deferredArchiveOnly) {
      let anyActive = false;
      for (let i = 0; i < list.length; i++) {
        if (!list[i].isArchived) {
          anyActive = true;
          break;
        }
      }
      if (!anyActive) return [];
    }

    // Compile term groups in order. Once the candidate set (from metadata prefiltering or earlier
    // term groups) is a small share of the catalog, test only candidate text slices instead of
    // scanning every searchText chunk.
    for (let g = 0; g < termGroupCount; g++) {
      const narrow = candidates !== null && candidates.length * NARROW_SCAN_RATIO < list.length;
      const cg = compileTermGroup(pq.termGroups[g], catalog, narrow ? candidates : null);
      compiled.push(cg);
      if (candidates === null) {
        const buf = getCandidateBuffer(list.length);
        let n = 0;
        if (!cg.anyLabel) {
          // Text-only match: the candidates are exactly the text hits
          const hit = cg.textHit;
          if (deferredArchiveOnly) {
            for (let id = 0; id < hit.length; id++) {
              if (hit[id] === 1 && !list[id].isArchived) buf[n++] = id;
            }
          } else {
            for (let id = 0; id < hit.length; id++) {
              if (hit[id] === 1) buf[n++] = id;
            }
          }
        } else if (deferredArchiveOnly) {
          for (let i = 0; i < list.length; i++) {
            const r = list[i];
            if (!r.isArchived && groupMatches(cg, r)) buf[n++] = r.id;
          }
        } else {
          for (let i = 0; i < list.length; i++) {
            if (groupMatches(cg, list[i])) buf[n++] = list[i].id;
          }
        }
        if (n === 0) return [];
        candidates = buf.subarray(0, n);
      } else {
        let n = 0;
        if (!cg.anyLabel) {
          const hit = cg.textHit;
          for (let c = 0; c < candidates.length; c++) {
            const id = candidates[c];
            if (hit[id] === 1) candidates[n++] = id;
          }
        } else {
          for (let c = 0; c < candidates.length; c++) {
            const id = candidates[c]; // hydrateCatalog assigns id = index in repos
            if (groupMatches(cg, list[id])) candidates[n++] = id;
          }
        }
        if (n === 0) return [];
        candidates = candidates.subarray(0, n);
      }
    }

    if (negCount > 0) {
      if (candidates !== null && candidates.length * NARROW_SCAN_RATIO < list.length) {
        const negShort = pq.negTerms.map((v) => SHORT_TERM_RE.test(v));
        let n = 0;
        for (let c = 0; c < candidates.length; c++) {
          const id = candidates[c];
          const text = recordTextOf(catalog, id);
          let excluded = false;
          for (let k = 0; k < negCount; k++) {
            const neg = pq.negTerms[k];
            if (!negShort[k]) {
              if (text.includes(neg)) {
                excluded = true;
                break;
              }
            } else {
              for (let pos = text.indexOf(neg); pos !== -1; pos = text.indexOf(neg, pos + 1)) {
                if (isWholeWordAt(text, pos, neg.length)) {
                  excluded = true;
                  break;
                }
              }
              if (excluded) break;
            }
          }
          if (!excluded) candidates[n++] = id;
        }
        if (n === 0) return [];
        candidates = candidates.subarray(0, n);
      } else {
        const negHit = new Uint8Array(list.length);
        for (const neg of pq.negTerms) markTextHits(catalog.searchText, neg, negHit);
        if (candidates !== null) {
          let n = 0;
          for (let c = 0; c < candidates.length; c++) {
            const id = candidates[c];
            if (negHit[id] !== 1) candidates[n++] = id;
          }
          if (n === 0) return [];
          candidates = candidates.subarray(0, n);
        } else if (deferredArchiveOnly) {
          for (let i = 0; i < list.length; i++) {
            const r = list[i];
            if (negHit[r.id] !== 1 && !r.isArchived) out.push(r);
          }
        } else {
          for (let i = 0; i < list.length; i++) {
            const r = list[i];
            if (negHit[r.id] !== 1) out.push(r);
          }
        }
      }
    }

    if (candidates !== null) {
      for (let c = 0; c < candidates.length; c++) {
        out.push(list[candidates[c]]);
      }
    }
  }

  // Sort
  if (filters.sort === 'quality') {
    if (termGroupCount === 0) {
      // Already pre-sorted by quality desc
      return out;
    }
    // One relevance score per match (O(M)), then a plain numeric sort.
    // score = quality + name evidence x quality/100 + own-text bonus. A name that repeats the query
    // is cheap to have: a 2-star "computer-algebra-system" must not outrank SymPy, so a name match
    // counts in proportion to the record's quality instead of ranking ahead of it.
    const primaryTerms = pq.termGroups.map((g) => g[0]);
    const qJoined = primaryTerms.join(' ');
    const slashQ = `/${qJoined}`;
    const score = new Float64Array(list.length);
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
        const spaced = name.replace(NAME_SEPARATORS_RE, ' ');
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
  } else if (filters.sort === 'stars') {
    out.sort((a, b) => b.stars - a.stars || b.quality - a.quality);
  } else if (filters.sort === 'pushed') {
    out.sort((a, b) => a.pushedDays - b.pushedDays || b.stars - a.stars);
  } else if (filters.sort === 'rising') {
    out.sort((a, b) => b.starsDelta - a.starsDelta || a.pushedDays - b.pushedDays || b.stars - a.stars);
  } else if (filters.sort === 'created') {
    out.sort((a, b) => b.createdDateNum - a.createdDateNum || b.stars - a.stars);
  } else if (filters.sort === 'name') {
    // Plain code-unit order: localeCompare costs ~100+ ms on large catalogs
    out.sort((a, b) => (a.fullNameLower < b.fullNameLower ? -1 : a.fullNameLower > b.fullNameLower ? 1 : 0));
  }

  return out;
}

export function findSimilarRepos(catalog: LoadedCatalog, target: RepoRecord, limit = 6): RepoRecord[] {
  const targetSubSet = new Set(target.subIdxs);
  const scored: { repo: RepoRecord; sim: number }[] = [];

  for (const r of catalog.repos) {
    if (r.id === target.id) continue;
    let sim = 0;
    if (r.primaryDomIdx === target.primaryDomIdx) sim += 3;
    for (const s of r.subIdxs) {
      if (targetSubSet.has(s)) sim += 4;
    }
    if (sim > 0) {
      scored.push({ repo: r, sim: sim * 10 + Math.min(10, Math.log10(r.stars + 1) * 2) });
    }
  }

  scored.sort((a, b) => b.sim - a.sim);
  return scored.slice(0, limit).map((x) => x.repo);
}

/**
 * CSV for spreadsheets. Descriptions and names are crawled third-party text, so a cell that starts
 * with = + - @ (or a tab/CR) is prefixed with ' to stop Excel/Sheets from running it as a formula.
 * A UTF-8 BOM makes Excel read Chinese and other non-ASCII text correctly.
 */
export function exportReposAsCsv(catalog: LoadedCatalog, repos: RepoRecord[]): string {
  const esc = (raw: string) => {
    const v = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return `"${v.replace(/"/g, '""')}"`;
  };
  const lines = [
    'full_name,platform,url,stars,forks,language,license,primary_domain,release_tag,install_cmd,pushed_days_ago,description',
  ];
  for (const r of repos) {
    const dom = catalog.domainIdByIdx[r.primaryDomIdx] || '';
    lines.push(
      [
        esc(r.fullName),
        esc(r.platformId),
        esc(safeHttpUrl(r.url)),
        r.stars,
        r.forks,
        esc(r.language),
        esc(r.license),
        esc(dom),
        esc(r.releaseTag),
        esc(r.installCmd),
        r.pushedDays,
        esc(r.desc),
      ].join(',')
    );
  }
  return '\uFEFF' + lines.join('\r\n');
}
