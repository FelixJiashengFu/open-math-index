import type { LoadedCatalog } from './loadCatalog';
import type { RepoRecord } from '../types/catalog';

export interface BilingualDesc {
  zh: string;
  en: string;
  hasCuratedZh: boolean;
  originalIsZh: boolean;
}

const CJK_RE = /[\u4e00-\u9fff]/;

// Mathematics glossary ordered roughly by specificity for clean Chinese phrase enrichment
const MATH_GLOSSARY: [RegExp, string][] = [
  [/\binteractive theorem|\bproof assistant|\blean ?4?\b|\bmathlib|\bcoq\b|\brocq|\bisabelle|\bagda\b|\bhol4|\bhol light/i, '交互式定理证明与形式化'],
  [/\bautomated theorem|\bautomated reasoning|\bsuperposition|\bresolution prover|\bvampire\b|\beprover/i, '自动定理证明'],
  [/\bsmt\b|\bsatisfiability modulo|\bz3\b|\bcvc5|\bsat solver|\bcdcl\b|\bboolean satisfiab/i, 'SAT/SMT 求解'],
  [/\btype theory|\bdependent type|\bhomotopy type|\bunivalen|\bcubical/i, '类型论与同伦类型论'],
  [/\bformaliz|\bformalis|\bformal proof|\bformal verification|\bblueprint/i, '数学形式化与形式验证'],
  [/\bgroebner|\bgr[oö]bner|\bcommutative algebra|\bideal\b|\bsyzyg|\bhilbert series/i, '交换代数与 Gröbner 基'],
  [/\bcomputer algebra|\bsymbolic|\bcas\b|\bsimplif|\bsymbolic integration/i, '计算机代数与符号计算'],
  [/\bpolynomial system|\bhomotopy continuation|\bpolynomial root|\bresultant/i, '多项式方程组求解'],
  [/\bgroup theory|\bpermutation group|\bfinite group|\brepresentation theory|\blie algebra|\blie group|\bcharacter table/i, '群论与表示论'],
  [/\bnumber theory|\bprime|\bfactori[sz]|\bmodular form|\belliptic curve|\bl-function|\bnumber field|\bdiophantine/i, '计算数论'],
  [/\bfinite field|\bgalois field|\blattice reduction|\blll\b|\bbkz\b|\bgeometric algebra|\bclifford|\bquaternion/i, '有限域、格与几何代数'],
  [/\bcategory theory|\bcategorical|\bfunctor|\bmonoidal|\bstring diagram|\boperad/i, '范畴论'],
  [/\barbitrary.precision|\bmulti.?precision|\bbignum|\bbig ?int|\bbigdecimal|\bdecimal arithmetic|\brational number/i, '任意精度算术'],
  [/\bcomputational geometry|\bconvex hull|\bdelaunay|\bvoronoi|\btriangulat|\bpolygon clipping|\brobust predicate/i, '计算几何'],
  [/\bmesh generation|\bmeshing|\bmesh processing|\bgeometry processing|\bsurface mesh|\btetrahedral/i, '网格生成与几何处理'],
  [/\balgebraic geometry|\bvariet(?:y|ies)\b|\btropical|\bsheaf|\bscheme theory/i, '代数几何'],
  [/\bdifferential geometry|\briemannian|\bmanifold|\bgeodesic|\bcurvature|\blie group/i, '微分几何与流形'],
  [/\bpolytope|\bpolyhedr|\blattice point|\bconvex geometry|\btoric|\btiling|\btessellat/i, '多面体与离散几何'],
  [/\bpersistent homology|\btopological data|\btda\b|\bripser|\bmapper algorithm|\bpersistence diagram/i, '拓扑数据分析'],
  [/\bknot|\b3-manifold|\bhyperbolic manifold|\bbraid|\bmapping class|\bhomology|\bcohomology|\balgebraic topology/i, '代数拓扑与低维拓扑'],
  [/\bfourier|\bfft\b|\bwavelet|\bharmonic analysis|\bspherical harmonic|\bnufft/i, '傅里叶与小波分析'],
  [/\bspecial function|\bbessel|\bgamma function|\bhypergeometric|\belliptic integral|\bzeta function|\borthogonal polynomial/i, '特殊函数'],
  [/\bcomplex analysis|\bconformal map|\bcomplex function|\briemann surface/i, '复分析'],
  [/\bfractal|\bmandelbrot|\bjulia set|\bstrange attractor/i, '分形与混沌图形'],
  [/\bordinary differential|\bode solver|\bodes\b|\bode\b|\binitial value problem|\bstiff\b|\bdifferential.algebraic/i, '常微分方程数值求解'],
  [/\bpartial differential|\bpdes?\b|\bfinite element|\bfem\b|\bfinite difference|\bfinite volume|\bspectral method|\bboundary element|\bgalerkin/i, '偏微分方程数值方法'],
  [/\bstochastic differential|\bsdes?\b|\bdelay differential|\bfractional differential|\bfractional calculus/i, '随机、时滞与分数阶微分方程'],
  [/\bdynamical system|\bchaos|\bnonlinear dynamic|\bbifurcation|\blyapunov|\bcontinuation|\battractor/i, '动力系统与分岔分析'],
  [/\blinear algebra|\bmatrix|\bmatrices|\bblas\b|\blapack|\beigen(?:value|solver|vector)|\bsvd\b|\bfactorization/i, '数值线性代数'],
  [/\bsparse|\biterative solver|\bkrylov|\bmultigrid|\bpreconditioner|\bconjugate gradient|\bgmres/i, '稀疏矩阵与迭代求解'],
  [/\btensor|\beinsum|\btensor decomposition|\btensor network/i, '张量计算'],
  [/\binterpolat|\bapproximation|\bspline|\bchebyshev|\bradial basis|\bquadrature|\bnumerical integration|\bcubature/i, '函数逼近、插值与数值积分'],
  [/\bautomatic differentiation|\bautodiff|\balgorithmic differentiation|\bgradient computation|\bbackprop/i, '自动微分'],
  [/\binterval arithmetic|\bvalidated numeric|\bverified numeric|\brigorous|\bfloating.point|\bieee 754|\brounding error/i, '浮点与可验证数值计算'],
  [/\bconvex optimi[sz]|\bconic|\bsemidefinite|\bsdp\b|\bsocp\b|\bquadratic program|\bqp solver|\bproximal|\badmm\b/i, '凸优化与锥规划'],
  [/\blinear program|\binteger program|\bmixed.integer|\bmilp\b|\bminlp\b|\bbranch.and.(?:bound|cut|price)|\bsimplex/i, '线性与整数规划'],
  [/\bnonlinear optimi[sz]|\bnonlinear program|\binterior.point|\bnewton method|\bquasi.newton|\bl-bfgs|\bgradient descent|\bleast squares/i, '非线性优化'],
  [/\bglobal optimi[sz]|\bderivative.free|\bblack.?box optimi[sz]|\bbayesian optimi[sz]|\bhyperparameter/i, '全局与无导数优化'],
  [/\bevolutionary|\bgenetic algorithm|\bmetaheuristic|\bparticle swarm|\bsimulated annealing|\bcma-es|\bmulti.objective|\bnsga/i, '进化计算与元启发式'],
  [/\boperations research|\bvehicle routing|\btraveling salesman|\btsp\b|\bvrp\b|\bscheduling|\bconstraint programming|\bcombinatorial optimi[sz]/i, '运筹学与组合优化'],
  [/\boptimal transport|\bwasserstein|\bsinkhorn/i, '最优传输'],
  [/\boptimal control|\bmodel predictive|\bmpc\b|\bcontrol system|\bsystem identification|\breachability|\bkalman/i, '控制理论与系统辨识'],
  [/\bmodeling language|\balgebraic modeling|\bjump\b|\bpyomo|\bampl\b|\bgams\b/i, '优化建模语言'],
  [/\bbayesian|\bmcmc\b|\bmarkov chain monte carlo|\bhamiltonian monte carlo|\bnested sampling|\bprobabilistic programming|\bvariational inference/i, '贝叶斯推断与概率编程'],
  [/\bstatistic|\bregression|\bhypothesis test|\banova\b|\bmixed.effects|\bglm\b|\bsurvival analysis|\bcausal inference|\beconometric/i, '统计建模与推断'],
  [/\btime series|\bforecast|\barima\b|\bgarch\b|\bchange.?point|\bstate space model/i, '时间序列分析与预测'],
  [/\bstochastic process|\bmarkov chain|\bhidden markov|\bgaussian process|\brandom walk|\bqueue|\bpoisson process/i, '随机过程'],
  [/\brandom number|\bprng\b|\brng\b|\bpseudorandom|\bquasi.monte carlo|\bsobol sequence/i, '随机数生成'],
  [/\buncertainty quantification|\bsensitivity analysis|\bpolynomial chaos|\bcopula|\bextreme value/i, '不确定性量化与敏感性分析'],
  [/\bgraph theory|\bgraph algorithm|\bnetwork analysis|\bnetwork science|\bshortest path|\bgraph isomorphism|\bplanar graph|\bgraph partition/i, '图论与网络分析'],
  [/\bcombinatori|\bpermutation|\benumerat|\binteger sequence|\boeis\b|\bpartition function|\bgenerating function/i, '组合数学'],
  [/\bcellular automat|\bgame of life|\bbusy beaver|\bturing machine/i, '元胞自动机与可计算性'],
  [/\bcryptograph|\belliptic curve crypt|\bpairing|\bpost.quantum|\blattice.based|\bhomomorphic|\bzero.knowledge|\bsnark|\bstark\b/i, '密码学数学'],
  [/\berror.correct|\bcoding theory|\breed.solomon|\bldpc\b|\bfountain code|\berasure cod|\bturbo code|\bpolar code/i, '编码理论与纠错码'],
  [/\binformation theory|\bentropy|\bmutual information|\btransfer entropy|\bkolmogorov complexity/i, '信息论'],
  [/\binverse problem|\btomograph|\bimage reconstruction|\bcompressed sensing|\bsparse recovery|\bsignal processing/i, '反问题与信号处理'],
  [/\bepidemic|\bepidemiolog|\bsir\b|\bseir\b|\bsystems biology|\bpopulation genetic|\bmathematical biology/i, '数学生物学与流行病模型'],
  [/\bquantitative finance|\boption pricing|\bderivative pricing|\bportfolio|\bactuarial|\brisk management|\bfixed income/i, '金融数学与精算'],
  [/\bgame theory|\bnash equilibri|\bmechanism design|\bsocial choice|\bvoting|\bfair division|\bmatching market/i, '博弈论与社会选择'],
  [/\bmath(?:ematical)? reasoning|\bmath word problem|\bolympiad|\bgsm8k|\bminif2f|\bautoformaliz|\bneural theorem|\bprover model/i, 'AI 数学推理与定理证明'],
  [/\bsymbolic regression|\bequation discovery|\bsindy\b|\bgenetic programming/i, '符号回归与方程发现'],
  [/\bphysics.informed|\bpinn\b|\bneural operator|\bfno\b|\bdeeponet|\bneural ode|\bscientific machine learning/i, '科学机器学习与神经微分方程'],
  [/\blatex\b|\bmathml|\bmathjax|\bkatex|\bmath typesetting|\bmath rendering|\bequation editor|\bformula/i, '数学公式排版与渲染'],
  [/\bplot|\bvisuali[sz]|\banimation|\bmanim\b|\bgraphing|\bdynamic geometry|\binteractive geometry/i, '数学可视化与动画'],
  [/\bcalculator|\bexpression (?:parser|evaluator)|\bmath parser|\bunit conversion/i, '计算器与表达式求值'],
  [/\beducation|\bcourse|\blecture|\bteaching|\btextbook|\btutorial|\bexercise|\bcompetition|\bcontest/i, '数学教育与学习资源'],
  [/\bdataset|\bbenchmark|\bcorpus\b|\bdatabase\b|\blibrary of instances|\btest problems/i, '数学数据集与评测基准'],
];

function detectToolKindZh(text: string, isAwesome: boolean): string {
  if (isAwesome) return '精选数学开源资源导航清单';
  if (/\b(dataset|benchmark|corpus)\b/i.test(text)) return '开源数据集与评测基准';
  if (/\b(model|weights|checkpoint|pretrained|llm|transformer)\b/i.test(text)) return '预训练模型与 AI 推理工具';
  if (/\b(desktop|gui|app|workbench|interface|studio|editor|viewer)\b/i.test(text)) return '交互式桌面/网页应用工具';
  if (/\b(web|browser|react|vue|canvas|webgl|space)\b/i.test(text)) return '网页交互工具与在线应用';
  if (/\b(parser|converter|reader|writer|format|extractor|import|export)\b/i.test(text)) return '数据格式解析与转换工具';
  if (/\b(workflow|pipeline|automation|aiida|snakemake|nextflow)\b/i.test(text)) return '自动化计算与分析工作流';
  if (/\b(plugin|extension|add-on|addon|node)\b/i.test(text)) return '扩展插件与生态组件';
  if (/\b(prover|proof assistant|theorem)\b/i.test(text)) return '定理证明与形式化工具';
  if (/\b(simulator|simulation|solver|engine)\b/i.test(text)) return '数值求解器与计算引擎';
  return '开源数学软件与工具库';
}

function getPlatformContextZh(repo: RepoRecord): string {
  switch (repo.platformId) {
    case 'gitlab':
      return '托管于 GitLab 的';
    case 'huggingface':
      return '发布在 Hugging Face 的';
    case 'zenodo':
      return '归档于 Zenodo/Figshare (带 DOI) 的';
    case 'swmath':
      return 'swMATH/zbMATH 数学软件索引收录的';
    case 'formal-libs':
      return '形式化数学库 (Isabelle AFP/Lean Reservoir/Rocq opam) 收录的';
    case 'cas-packages':
      return '计算机代数系统 (GAP/Macaulay2) 程序包生态的';
    case 'netlib':
      return 'Netlib/ACM TOMS 数值算法库收录的';
    case 'conda-pypi':
      return 'PyPI/CRAN/Conda 等包生态的';
    case 'journals':
      return '数学软件期刊 (TOMS/MPC/JSS 等) 发表的';
    case 'sourceforge':
      return 'SourceForge 经典开源';
    case 'julia-matlab':
      return `${repo.language || 'Julia/MATLAB'} 生态的`;
    case 'academic-web':
      return '研究所/官方主页发布的';
    default:
      return repo.language && repo.language !== 'Other' ? `基于 ${repo.language} 的` : '';
  }
}

const cacheByCatalog = new WeakMap<LoadedCatalog, Map<number, BilingualDesc>>();

export function getBilingualDescription(
  repo: RepoRecord,
  catalog: LoadedCatalog,
  curatedZh?: Record<string, string>
): BilingualDesc {
  let map = cacheByCatalog.get(catalog);
  if (!map) {
    map = new Map<number, BilingualDesc>();
    cacheByCatalog.set(catalog, map);
  }
  const hit = map.get(repo.id);
  if (hit) return hit;

  const curated = curatedZh?.[repo.fullNameLower];
  const rawDesc = repo.desc.trim();

  if (curated) {
    const res: BilingualDesc = {
      zh: curated,
      en: rawDesc,
      hasCuratedZh: true,
      originalIsZh: false,
    };
    map.set(repo.id, res);
    return res;
  }

  if (rawDesc && CJK_RE.test(rawDesc)) {
    const res: BilingualDesc = {
      zh: rawDesc,
      en: '',
      hasCuratedZh: false,
      originalIsZh: true,
    };
    map.set(repo.id, res);
    return res;
  }

  // Synthesize crisp scholarly Chinese summary from domain, subcategory, platform & glossary hits
  const combined = `${repo.fullName} ${rawDesc} ${repo.topicsLower}`;
  const dom = catalog.meta.domains[repo.primaryDomIdx];
  const domZh = dom ? dom.name_zh : '计算数学';
  const sub = repo.subIdxs.length > 0 ? catalog.subcategories[repo.subIdxs[0]] : undefined;
  const subZh = sub ? sub.name_zh : '';

  const matchedTerms: string[] = [];
  for (let i = 0; i < MATH_GLOSSARY.length; i++) {
    const [re, label] = MATH_GLOSSARY[i];
    if (re.test(combined) && !matchedTerms.includes(label)) {
      matchedTerms.push(label);
      if (matchedTerms.length >= 3) break;
    }
  }

  const ctxZh = getPlatformContextZh(repo);
  const kindZh = detectToolKindZh(combined, repo.isAwesome);
  const scopeZh = subZh ? `${domZh}（${subZh}）` : domZh;
  const focusZh =
    matchedTerms.length > 0
      ? `，涵盖${matchedTerms.join('、')}`
      : rawDesc
      ? ''
      : '，用于数学研究与计算';

  const zh = `${ctxZh}${scopeZh}领域${kindZh}${focusZh}。`;
  const en = rawDesc || `${dom?.name_en || 'Mathematics'}${sub ? ` · ${sub.name_en}` : ''} open-source tool.`;

  const res: BilingualDesc = {
    zh,
    en,
    hasCuratedZh: false,
    originalIsZh: false,
  };
  map.set(repo.id, res);
  return res;
}
