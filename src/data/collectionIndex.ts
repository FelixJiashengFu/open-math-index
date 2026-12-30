// Lightweight collection headers for synchronous search suggestions so the full
// collections.json payload stays inside the lazy Collections / CompareView chunk.
export interface CollectionHeader {
  readonly id: string;
  readonly zh: string;
  readonly en: string;
}

export const COLLECTION_INDEX: readonly CollectionHeader[] = [
  { id: 'visual-math', zh: '数学图形与动画', en: 'Math in motion' },
  { id: 'math-typesetting', zh: '公式输入与排版', en: 'Writing equations' },
  { id: 'symbolic-math', zh: '符号计算', en: 'Symbolic expressions' },
  { id: 'matrix-computing', zh: '矩阵与线性方程组', en: 'Matrix computation' },
  { id: 'interpolation', zh: '插值与曲线拟合', en: 'Interpolation and fitting' },
  { id: 'numerical-integration', zh: '数值积分', en: 'Numerical integration' },
  { id: 'ode-solvers', zh: '常微分方程', en: 'ODE solvers' },
  { id: 'finite-elements', zh: '有限元建模', en: 'Finite elements' },
  { id: 'automatic-differentiation', zh: '自动微分', en: 'Automatic differentiation' },
  { id: 'optimization', zh: '优化建模与求解', en: 'Optimization models' },
  { id: 'regression', zh: '回归与不确定性', en: 'Regression models' },
  { id: 'forecasting', zh: '时间序列预测', en: 'Time series forecasting' },
  { id: 'frequency-analysis', zh: '频谱与小波', en: 'Spectra and wavelets' },
  { id: 'network-analysis', zh: '网络与图分析', en: 'Network analysis' },
  { id: 'geometry', zh: '平面、曲面与网格', en: 'Geometric computing' },
  { id: 'formal-proofs', zh: '交互式证明', en: 'Interactive proofs' },
  { id: 'uncertainty', zh: '测量不确定度与灵敏度', en: 'Uncertainty and sensitivity' },
  { id: 'bayesian-workflow', zh: '贝叶斯推断与诊断', en: 'Bayesian inference and diagnostics' },
  { id: 'gaussian-processes', zh: '高斯过程回归', en: 'Gaussian process regression' },
  { id: 'inverse-imaging', zh: '反问题与图像重建', en: 'Inverse problems and imaging' },
  { id: 'polynomial-systems', zh: '多项式方程组', en: 'Polynomial systems' },
  { id: 'topological-data', zh: '拓扑数据分析', en: 'Topological data analysis' },
  { id: 'validated-numerics', zh: '区间算术与验证计算', en: 'Validated numerics' },
  { id: 'equation-discovery', zh: '从数据发现方程', en: 'Equation discovery' },
];
