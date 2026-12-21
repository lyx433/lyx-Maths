window.MATH_MODULES = window.MATH_MODULES || [];

window.MATH_MODULES.push({
  id: 'trig',
  title: '三角函数与解三角形',
  short: '三角函数',
  book: '必修第一册第5章 + 必修第二册第6章',
  priority: 'core',
  tags: ['公式多', '约8天', '解答题常客'],
  exam: '1道选填 + 1道解答，约18–20分',
  summary: '三角函数图象性质、恒等变换、解三角形，是解答题前两道的高频主角。',
  keywords: ['三角', 'sin', 'cos', 'tan', '正弦', '余弦', '正切', '弧度', '扇形', '解三角形', '余弦定理', '正弦定理', '二倍角', '诱导公式', '周期', '相位', '恒等变换'],
  knowledge: [
    {
      id: 'trig-def',
      title: '弧度制与三角函数定义',
      body: '180°=π rad。设角 α 的终边上一点 P(x,y)，r=√(x²+y²)，则 sinα=y/r，cosα=x/r，tanα=y/x。同角基本关系：sin²α+cos²α=1，tanα=sinα/cosα。',
      formulas: ['l=|α|r，S=½lr=½|α|r²', 'sin²α+cos²α=1', 'tanα=sinα/cosα'],
      memory: '换算：180°=π，90°=π/2，60°=π/3，45°=π/4，30°=π/6。'
    },
    {
      id: 'trig-transform',
      title: '诱导公式与恒等变换',
      body: '诱导公式口诀“奇变偶不变，符号看象限”。两角和差、二倍角公式是恒等变换核心；辅助角公式把 a sinx+b cosx 合并成一个正弦。',
      formulas: ['sin(α±β)=sinα cosβ ± cosα sinβ', 'cos(α±β)=cosα cosβ ∓ sinα sinβ', 'sin2α=2sinα cosα', 'cos2α=cos²α−sin²α=2cos²α−1=1−2sin²α', 'a sinx+b cosx=√(a²+b²)·sin(x+φ)'],
      trap: '二倍角公式有三个版本，选哪个看题目给的是 sin 还是 cos。'
    },
    {
      id: 'trig-graph',
      title: '三角函数图象与性质',
      body: 'y=sinx：周期 2π，奇函数，增区间 [−π/2+2kπ, π/2+2kπ]；y=cosx：周期 2π，偶函数；y=tanx：周期 π，奇函数，定义域 x≠π/2+kπ。y=A sin(ωx+φ)：振幅 |A|，周期 T=2π/|ω|，相位 ωx+φ。',
      formulas: ['T=2π/|ω|（正余弦），T=π/|ω|（正切）', '正弦对称轴 x=π/2+kπ，对称中心 (kπ,0)', '余弦对称轴 x=kπ，对称中心 (π/2+kπ,0)'],
      memory: '五点法画图：一个周期内五个关键点，先算周期再算相位。'
    },
    {
      id: 'trig-triangle',
      title: '解三角形',
      body: '正弦定理：a/sinA=b/sinB=c/sinC=2R（R 为外接圆半径）。余弦定理：a²=b²+c²−2bc cosA。面积公式 S=½ab sinC。三角形内角和 A+B+C=π，所以 sin(A+B)=sinC，cos(A+B)=−cosC。',
      formulas: ['a/sinA=b/sinB=c/sinC=2R', 'a²=b²+c²−2bc cosA', 'cosA=(b²+c²−a²)/(2bc)', 'S=½ab sinC'],
      trap: '正弦定理求角时可能有两解，要用“大边对大角”检验取舍。'
    }
  ],
  examples: [
    {
      id: 'ex1',
      title: '二倍角求值',
      question: '已知 sinα=3/5，α∈(π/2,π)，求 sin2α、cos2α。',
      steps: [
        'α 在第二象限，cosα<0，所以 cosα=−√(1−sin²α)=−4/5。',
        'sin2α=2sinα cosα=2·(3/5)·(−4/5)=−24/25。',
        'cos2α=1−2sin²α=1−18/25=7/25。'
      ],
      answer: 'sin2α=−24/25，cos2α=7/25',
      point: '同角关系、二倍角公式、象限符号'
    },
    {
      id: 'ex2',
      title: '正弦定理取舍',
      question: '在 △ABC 中，a=√3，b=1，A=60°，求角 B 和边 c。',
      steps: [
        '由正弦定理 sinB=b sinA/a=1·(√3/2)/√3=1/2。',
        'B=30° 或 150°；因为 b<a，所以 B<A=60°，只能取 B=30°。',
        'C=180°−60°−30°=90°，c=√(a²+b²)=√(3+1)=2。'
      ],
      answer: 'B=30°，c=2',
      point: '正弦定理、大边对大角'
    },
    {
      id: 'ex3',
      title: '辅助角与单调区间',
      question: '求函数 f(x)=sinx+√3 cosx 的最小正周期和单调递增区间。',
      steps: [
        'f(x)=2(½sinx+√3/2 cosx)=2sin(x+π/3)。',
        '周期 T=2π。',
        '令 −π/2+2kπ≤x+π/3≤π/2+2kπ，得 −5π/6+2kπ≤x≤π/6+2kπ。',
        '递增区间为 [−5π/6+2kπ, π/6+2kπ]（k∈Z）。'
      ],
      answer: 'T=2π；递增区间 [−5π/6+2kπ, π/6+2kπ]（k∈Z）',
      point: '辅助角公式、整体代换求单调区间'
    }
  ],
  questions: [
    {
      id: 'q1',
      source: '2021·新高考Ⅰ卷 第8题',
      real: true,
      title: '切化弦与二倍角',
      question: '若 tanθ=−2，则 sinθ(1+sin2θ)/(sinθ+cosθ)=（ ）',
      options: ['A. −6/5', 'B. −2/5', 'C. 2/5', 'D. 6/5'],
      answer: 'C',
      steps: [
        '注意到 1+sin2θ=(sinθ+cosθ)²。',
        '原式=sinθ(1+sin2θ)/(sinθ+cosθ)=sinθ(sinθ+cosθ)=sin²θ+sinθ cosθ。',
        '分子分母同除 cos²θ（cosθ≠0）：=(tan²θ+tanθ)/(1+tan²θ)。',
        '代入 tanθ=−2：=(4−2)/(1+4)=2/5，选 C。'
      ],
      point: '二倍角、同角关系、齐次式化 tan'
    },
    {
      id: 'q2',
      source: '真题改编 · 解三角形',
      real: false,
      title: '面积最大值',
      question: '在 △ABC 中，角 A、B、C 的对边分别为 a、b、c，已知 b²+c²−a²=bc。求角 A；若 a=√3，求 △ABC 面积的最大值。',
      answer: 'A=π/3；面积最大值 3√3/4',
      steps: [
        '由余弦定理 cosA=(b²+c²−a²)/(2bc)=bc/(2bc)=1/2，所以 A=π/3。',
        '又 a²=b²+c²−bc=3。由 b²+c²≥2bc 得 3≥bc，所以 bc≤3，当且仅当 b=c=√3 时取等。',
        'S=½bc sinA≤½·3·(√3/2)=3√3/4。'
      ],
      point: '余弦定理、基本不等式、面积公式'
    },
    {
      id: 'q3',
      source: '真题改编 · 三角图象',
      real: false,
      title: '图象平移',
      question: '将函数 y=sin2x 的图象向右平移 π/6 个单位，所得函数解析式为____。',
      answer: 'y=sin(2x−π/3)',
      steps: [
        '向右平移 φ 个单位：x 替换为 x−φ。',
        'y=sin2(x−π/6)=sin(2x−π/3)。'
      ],
      point: '三角函数图象平移'
    }
  ]
});

window.MATH_MODULES.push({
  id: 'vector-complex',
  title: '平面向量与复数',
  short: '向量与复数',
  book: '必修第二册 · 第6、7章',
  priority: 'must',
  tags: ['送分题', '约6天'],
  exam: '各1道选填，共10分左右',
  summary: '向量与复数是全卷最容易被低估的送分模块，套路固定，几天就能见效。',
  keywords: ['向量', '平面向量', '数量积', '坐标', '共线', '垂直', '夹角', '复数', '虚数', '共轭', '复平面', 'i²', '模'],
  knowledge: [
    {
      id: 'vec-operation',
      title: '平面向量的运算',
      body: '向量有大小和方向。加减法用三角形或平行四边形法则；数乘 λa：λ>0 同向，λ<0 反向，|λa|=|λ||a|。共线定理：a∥b（b≠0）⇔ 存在实数 λ 使 a=λb。坐标形式：a=(x₁,y₁)，b=(x₂,y₂)，a±b=(x₁±x₂, y₁±y₂)，λa=(λx₁, λy₁)。',
      formulas: ['a=(x,y)，|a|=√(x²+y²)', 'a∥b ⇔ x₁y₂−x₂y₁=0'],
      memory: '平行看交叉积为零，垂直看对应积之和为零。'
    },
    {
      id: 'vec-dot',
      title: '数量积',
      body: 'a·b=|a||b|cosθ（θ 为夹角）。坐标形式 a·b=x₁x₂+y₁y₂。垂直：a⊥b ⇔ a·b=0 ⇔ x₁x₂+y₁y₂=0。夹角公式 cosθ=a·b/(|a||b|)。',
      formulas: ['a·b=x₁x₂+y₁y₂', 'a⊥b ⇔ x₁x₂+y₁y₂=0', 'cosθ=(x₁x₂+y₁y₂)/(√(x₁²+y₁²)·√(x₂²+y₂²))', '|a|²=a·a'],
      memory: '平行是交叉相乘相减，垂直是对应相乘相加。',
      trap: '数量积不满足结合律；a·b 是一个数，不是向量。'
    },
    {
      id: 'complex-concept',
      title: '复数的概念与几何意义',
      body: 'z=a+bi（a,b∈R），实部 a，虚部 b，i²=−1。共轭复数 z̄=a−bi，模 |z|=√(a²+b²)。复平面内 z 对应点 (a,b)，对应向量 OZ=(a,b)。',
      formulas: ['z=a+bi，z̄=a−bi', '|z|=√(a²+b²)', 'z·z̄=|z|²'],
      trap: '纯虚数要求 a=0 且 b≠0；虚部是 b，不是 bi。'
    },
    {
      id: 'complex-calc',
      title: '复数的四则运算',
      body: '加减法合并同类项；乘法按多项式展开并用 i²=−1；除法分子分母同乘分母的共轭复数，把分母实数化。',
      formulas: ['(a+bi)(c+di)=(ac−bd)+(ad+bc)i', '(a+bi)/(c+di)=(a+bi)(c−di)/(c²+d²)'],
      memory: '除法想共轭，分母实数化；求模先平方再开方。'
    }
  ],
  examples: [
    {
      id: 'ex1',
      title: '向量平行与垂直',
      question: '已知 a=(1,2)，b=(−2,m)。(1) 若 a⊥b，求 m；(2) 若 a∥b，求 m。',
      steps: [
        'a⊥b ⇔ a·b=0：1×(−2)+2m=0，m=1。',
        'a∥b ⇔ x₁y₂−x₂y₁=0：1·m−2·(−2)=0，m=−4。'
      ],
      answer: '(1) m=1；(2) m=−4',
      point: '数量积、向量共线与垂直的坐标条件'
    },
    {
      id: 'ex2',
      title: '复数除法',
      question: '计算 z=(1+2i)/(1−i)，并求 |z|。',
      steps: [
        '分母有理化，分子分母同乘 1+i：z=(1+2i)(1+i)/((1−i)(1+i))。',
        '分子 =1+i+2i+2i²=−1+3i；分母 =1−i²=2。',
        'z=−1/2+3/2 i。',
        '|z|=√((−1/2)²+(3/2)²)=√10/2；也可用 |z|=|1+2i|/|1−i|=√5/√2=√10/2。'
      ],
      answer: 'z=−1/2+3/2 i；|z|=√10/2',
      point: '复数除法、共轭复数、模'
    }
  ],
  questions: [
    {
      id: 'q1',
      source: '2021·新高考Ⅰ卷 第2题',
      real: true,
      title: '复数乘法与共轭',
      question: '已知 z=2−i，则 z(z̄+i)=（ ）',
      options: ['A. 6−2i', 'B. 6+2i', 'C. 4−2i', 'D. 4+2i'],
      answer: 'B',
      steps: [
        'z̄=2+i，所以 z̄+i=2+2i。',
        'z(z̄+i)=(2−i)(2+2i)=4+4i−2i−2i²。',
        '因为 i²=−1，所以 −2i²=2，原式=6+2i，选 B。'
      ],
      point: '共轭复数、复数乘法'
    },
    {
      id: 'q2',
      source: '真题改编 · 向量夹角',
      real: false,
      title: '求夹角',
      question: '已知 a=(1,1)，b=(1,−1)，求 a 与 b 的夹角。',
      answer: 'π/2',
      steps: [
        'a·b=1×1+1×(−1)=0。',
        '两个非零向量数量积为 0，所以互相垂直，夹角为 π/2。'
      ],
      point: '数量积求夹角'
    },
    {
      id: 'q3',
      source: '真题改编 · 复平面',
      real: false,
      title: '复数对应点',
      question: '复数 z=(1+2i)i 在复平面内对应的点位于第几象限？',
      answer: '第二象限',
      steps: [
        'z=(1+2i)i=i+2i²=−2+i。',
        '实部 −2，虚部 1，对应点 (−2,1)，位于第二象限。'
      ],
      point: '复数乘法、复平面几何意义'
    }
  ]
});

window.MATH_MODULES.push({
  id: 'solid',
  title: '立体几何与空间向量',
  short: '立体几何',
  book: '必修第二册第8章 + 选择性必修第一册第1章',
  priority: 'core',
  tags: ['解答题常客', '约8天'],
  exam: '1道选填 + 1道解答，约18–20分',
  summary: '证明平行垂直 + 空间向量算角与距离，是高考最容易拿满的大题之一。',
  keywords: ['立体', '空间', '线面', '面面', '平行', '垂直', '体积', '表面积', '球', '棱锥', '棱柱', '法向量', '二面角', '线面角', '空间向量', '正方体'],
  knowledge: [
    {
      id: 'solid-volume',
      title: '几何体的表面积与体积',
      body: '柱体体积 V=Sh，锥体 V=⅓Sh，台体 V=⅓(S₁+√(S₁S₂)+S₂)h，球表面积 S=4πR²，体积 V=4πR³/3。圆柱侧面积 2πrh，圆锥侧面积 πrl（l 为母线）。',
      formulas: ['V锥=⅓Sh', 'V台=⅓(S₁+√(S₁S₂)+S₂)h', 'S球=4πR²，V球=4πR³/3', 'S圆锥侧=πrl'],
      memory: '锥体、台体都带 1/3；球是 4πR² 和 4πR³/3。'
    },
    {
      id: 'solid-prove',
      title: '平行与垂直的判定',
      body: '线面平行：平面外一条直线与平面内一条直线平行，则线面平行。线面垂直：一条直线与平面内两条相交直线都垂直，则线面垂直。面面垂直：一个平面经过另一个平面的一条垂线，则两面垂直。',
      formulas: ['线线平行 ⇒ 线面平行 ⇒ 面面平行', '线线垂直（两条相交直线）⇒ 线面垂直 ⇒ 面面垂直'],
      memory: '要证线面垂直，就在平面里找两条相交直线都垂直；要证线面平行，就在平面里找一条平行线。',
      trap: '线面垂直找的必须是两条相交直线，平行线不行。'
    },
    {
      id: 'solid-vector',
      title: '空间向量与坐标法',
      body: '建立空间直角坐标系，把点写成坐标。设直线方向向量 a，平面法向量 n。线面角 θ：sinθ=|cos⟨a,n⟩|=|a·n|/(|a||n|)。二面角：|cosθ|=|n₁·n₂|/(|n₁||n₂|)。点到平面距离 d=|PA·n|/|n|。',
      formulas: ['sinθ=|a·n|/(|a||n|)（线面角）', '|cosθ|=|n₁·n₂|/(|n₁||n₂|)（二面角）', 'd=|PA·n|/|n|（点面距）'],
      memory: '线面角用 sin，二面角用 |cos|，算完再看锐钝。',
      trap: '求平面法向量：设法向量 n=(x,y,z)，解两个点积为 0 的方程，取一个非零解即可。'
    }
  ],
  examples: [
    {
      id: 'ex1',
      title: '圆锥体积与侧面积',
      question: '圆锥底面半径 r=3，高 h=4，求它的体积和侧面积。',
      steps: [
        '母线 l=√(r²+h²)=√(9+16)=5。',
        '体积 V=⅓πr²h=⅓π·9·4=12π。',
        '侧面积 S=πrl=π·3·5=15π。'
      ],
      answer: 'V=12π，S侧=15π',
      point: '圆锥母线、体积与侧面积'
    },
    {
      id: 'ex2',
      title: '正方体中的线面角',
      question: '在棱长为 1 的正方体 ABCD−A₁B₁C₁D₁ 中，求直线 A₁C 与平面 ABCD 所成角的正弦值。',
      steps: [
        '以 A 为原点，AB、AD、AA₁ 分别为 x、y、z 轴建系：A(0,0,0)，C(1,1,0)，A₁(0,0,1)。',
        'A₁C=(1,1,−1)，平面 ABCD 的法向量 n=(0,0,1)。',
        'sinθ=|A₁C·n|/(|A₁C||n|)=1/(√3·1)=√3/3。'
      ],
      answer: '√3/3',
      point: '空间向量求线面角'
    },
    {
      id: 'ex3',
      title: '线面垂直的证明',
      question: '在正方体 ABCD−A₁B₁C₁D₁ 中，证明 BD⊥平面 ACC₁A₁。',
      steps: [
        '正方形 ABCD 中，对角线 BD⊥AC。',
        'AA₁⊥平面 ABCD，所以 AA₁⊥BD。',
        'AC、AA₁ 是平面 ACC₁A₁ 内两条相交直线，且都垂直于 BD。',
        '所以 BD⊥平面 ACC₁A₁。'
      ],
      answer: '证明见步骤',
      point: '线面垂直判定定理'
    }
  ],
  questions: [
    {
      id: 'q1',
      source: '真题改编 · 正四棱锥',
      real: false,
      title: '求体积',
      question: '已知正四棱锥的底面边长为 2，侧棱长为 √6，求它的体积。',
      answer: '8/3',
      steps: [
        '底面是边长为 2 的正方形，中心到底面顶点距离为 √(1²+1²)=√2。',
        '高 h=√(侧棱²−中心到顶点距离²)=√(6−2)=2。',
        'V=⅓Sh=⅓·4·2=8/3。'
      ],
      point: '正棱锥的高与体积'
    },
    {
      id: 'q2',
      source: '真题改编 · 法向量',
      real: false,
      title: '二面角的余弦',
      question: '在棱长为 1 的正方体 ABCD−A₁B₁C₁D₁ 中，求平面 A₁BD 与平面 ABCD 所成二面角的余弦值。',
      answer: '√3/3',
      steps: [
        '建系：A(0,0,0)，B(1,0,0)，D(0,1,0)，A₁(0,0,1)。',
        '平面 ABCD 法向量 n₁=(0,0,1)。设平面 A₁BD 法向量 n₂=(x,y,z)，A₁B=(1,0,−1)，A₁D=(0,1,−1)，由 n₂·A₁B=0、n₂·A₁D=0 得 x=z、y=z，取 n₂=(1,1,1)。',
        '|cosθ|=|n₁·n₂|/(|n₁||n₂|)=1/(1·√3)=√3/3。二面角为锐角，余弦值为 √3/3。'
      ],
      point: '空间向量求二面角'
    }
  ]
});

window.MATH_MODULES.push({
  id: 'conic',
  title: '直线、圆与圆锥曲线',
  short: '解析几何',
  book: '选择性必修第一册 · 第2、3章',
  priority: 'core',
  tags: ['计算量大', '约10天'],
  exam: '选填 + 解答题第一问，约10–17分',
  summary: '直线与圆、椭圆双曲线抛物线的定义与基本量，先拿基础分，压轴计算放到最后。',
  keywords: ['直线', '斜率', '圆', '弦长', '椭圆', '双曲线', '抛物线', '离心率', '焦点', '准线', '渐近线', '圆锥曲线', '韦达', '中点弦', '焦距'],
  knowledge: [
    {
      id: 'conic-line',
      title: '直线与距离',
      body: '斜率 k=(y₂−y₁)/(x₂−x₁)=tanα（α≠90°）。平行：k₁=k₂（斜率不存在要单独讨论）；垂直：k₁k₂=−1（一条斜率为 0、一条不存在也垂直）。直线方程：点斜式、斜截式、一般式 Ax+By+C=0。',
      formulas: ['|AB|=√((x₂−x₁)²+(y₂−y₁)²)', '点 (x₀,y₀) 到直线 Ax+By+C=0 的距离 d=|Ax₀+By₀+C|/√(A²+B²)', '两平行线 Ax+By+C₁=0 与 Ax+By+C₂=0 的距离 d=|C₁−C₂|/√(A²+B²)'],
      memory: '设直线先想斜率存不存在，这是解析几何第一分类讨论。'
    },
    {
      id: 'conic-circle',
      title: '圆的方程与直线和圆',
      body: '标准方程 (x−a)²+(y−b)²=r²，圆心 (a,b)，半径 r。一般方程 x²+y²+Dx+Ey+F=0（D²+E²−4F>0），圆心 (−D/2,−E/2)。直线与圆：圆心到直线距离 d 与 r 比较：d<r 相交，d=r 相切，d>r 相离。弦长 l=2√(r²−d²)。',
      formulas: ['(x−a)²+(y−b)²=r²', '弦长 l=2√(r²−d²)', '过圆上一点 (x₀,y₀) 的切线：(x₀−a)(x−a)+(y₀−b)(y−b)=r²'],
      memory: '直线与圆优先用“圆心到直线距离”，比联立判别式快得多。'
    },
    {
      id: 'conic-ellipse',
      title: '椭圆与双曲线',
      body: '椭圆 x²/a²+y²/b²=1（a>b>0）：c²=a²−b²，离心率 e=c/a∈(0,1)，定义 |PF₁|+|PF₂|=2a。双曲线 x²/a²−y²/b²=1：c²=a²+b²，e=c/a>1，定义 ||PF₁|−|PF₂||=2a，渐近线 y=±(b/a)x。',
      formulas: ['椭圆：c²=a²−b²，e=c/a', '双曲线：c²=a²+b²，e=c/a', '双曲线渐近线 y=±(b/a)x'],
      memory: '椭圆 a 最大（a²=b²+c²），双曲线 c 最大（c²=a²+b²）；椭圆“和”，双曲线“差”。'
    },
    {
      id: 'conic-parabola',
      title: '抛物线',
      body: 'y²=2px（p>0）：焦点 (p/2,0)，准线 x=−p/2，定义 |PF|=x₀+p/2（P(x₀,y₀) 在抛物线上）。x²=2py 开口向上，焦点 (0,p/2)，准线 y=−p/2。',
      formulas: ['y²=2px：焦点 (p/2,0)，准线 x=−p/2', '焦半径 |PF|=x₀+p/2', 'x²=2py：焦点 (0,p/2)，准线 y=−p/2'],
      memory: '抛物线求焦半径，先化成标准形式 2p，再看开口方向。'
    },
    {
      id: 'conic-intersect',
      title: '直线与圆锥曲线',
      body: '联立直线与曲线消元得一元二次方程，用判别式 Δ 判断位置关系，用韦达定理 x₁+x₂=−b/a，x₁x₂=c/a。弦长 |AB|=√(1+k²)|x₁−x₂|。中点弦用“点差法”。',
      formulas: ['|AB|=√(1+k²)·√((x₁+x₂)²−4x₁x₂)', '点差法：椭圆中点弦满足 k·kOM=−b²/a²'],
      trap: '联立后别忘 Δ>0；设直线时注意斜率是否存在。'
    }
  ],
  examples: [
    {
      id: 'ex1',
      title: '直线截圆弦长',
      question: '求圆 (x−1)²+(y−2)²=4 被直线 3x+4y−5=0 截得的弦长。',
      steps: [
        '圆心 (1,2)，半径 r=2。',
        '圆心到直线距离 d=|3×1+4×2−5|/√(3²+4²)=6/5。',
        '弦长 l=2√(r²−d²)=2√(4−36/25)=2√(64/25)=16/5。'
      ],
      answer: '16/5',
      point: '直线与圆、弦长公式'
    },
    {
      id: 'ex2',
      title: '椭圆基本量',
      question: '求椭圆 x²/25+y²/9=1 的长轴长、短轴长、焦距和离心率。',
      steps: [
        'a²=25，b²=9，所以 a=5，b=3。',
        'c²=a²−b²=16，c=4。',
        '长轴长 2a=10，短轴长 2b=6，焦距 2c=8，离心率 e=c/a=4/5。'
      ],
      answer: '10，6，8，4/5',
      point: '椭圆 a、b、c 关系与离心率'
    },
    {
      id: 'ex3',
      title: '抛物线焦半径',
      question: '抛物线 y²=8x 上一点 P 的横坐标为 3，求 P 到焦点的距离。',
      steps: [
        '2p=8，p=4，焦点 (2,0)，准线 x=−2。',
        '由抛物线定义，|PF|=P 到准线的距离=3−(−2)=5。'
      ],
      answer: '5',
      point: '抛物线定义、焦半径'
    }
  ],
  questions: [
    {
      id: 'q1',
      source: '真题改编 · 离心率',
      real: false,
      title: '求椭圆方程',
      question: '已知椭圆 x²/a²+y²/b²=1（a>b>0）的长轴长为 4，离心率为 1/2，求椭圆方程。',
      answer: 'x²/4+y²/3=1',
      steps: [
        '2a=4，a=2。',
        'e=c/a=1/2，c=1。',
        'b²=a²−c²=4−1=3。',
        '椭圆方程为 x²/4+y²/3=1。'
      ],
      point: '椭圆基本量'
    },
    {
      id: 'q2',
      source: '真题改编 · 双曲线',
      real: false,
      title: '焦距与渐近线',
      question: '求双曲线 x²/4−y²/12=1 的焦距和渐近线方程。',
      answer: '焦距 8；渐近线 y=±√3 x',
      steps: [
        'a²=4，b²=12，c²=a²+b²=16，c=4。',
        '焦距 2c=8。',
        '渐近线 y=±(b/a)x=±(2√3/2)x=±√3 x。'
      ],
      point: '双曲线 c²=a²+b²、渐近线'
    },
    {
      id: 'q3',
      source: '真题改编 · 抛物线',
      real: false,
      title: '焦点弦长',
      question: '过抛物线 y²=4x 的焦点作斜率为 1 的直线，求直线被抛物线截得的弦长。',
      answer: '8',
      steps: [
        '2p=4，p=2，焦点 (1,0)，直线 y=x−1。',
        '代入 y²=4x：(x−1)²=4x，x²−6x+1=0，x₁+x₂=6，x₁x₂=1。',
        '弦长 |AB|=√(1+k²)·√((x₁+x₂)²−4x₁x₂)=√2·√(36−4)=√2·√32=8。'
      ],
      point: '直线与抛物线、弦长公式'
    }
  ]
});
