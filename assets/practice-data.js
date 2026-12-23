/* 原创挑战题：用于练习板块补充，均明确标注为原创题。 */
window.PRACTICE_EXTRAS = {
  high: [
    {
      id: 'hp-origin-1',
      source: '原创题 · 函数与导数',
      real: false,
      original: true,
      difficulty: '挑战',
      moduleId: 'derivative',
      title: '三次函数图像与方程根的个数',
      question: '已知函数 f(x)=x^3−3x。若关于 x 的方程 f(x)=m 有三个不相等的实数根，求实数 m 的取值范围。',
      answer: '−2<m<2',
      point: '导数判断极值、函数图像与方程根个数',
      steps: [
        '求导得 f\'(x)=3x^2−3=3(x−1)(x+1)，所以 f(x) 在 (−∞,−1) 上递增，在 (−1,1) 上递减，在 (1,+∞) 上递增。',
        '极大值为 f(−1)=−1+3=2，极小值为 f(1)=1−3=−2。',
        '三次函数两端分别趋向 −∞ 和 +∞。水平直线 y=m 要与图像有三个不同交点，必须位于极小值与极大值之间，即 −2<m<2。',
        '当 m=±2 时，直线与图像在极值点相切，只产生两个不同交点，因此端点不能取。'
      ]
    },
    {
      id: 'hp-origin-2',
      source: '原创题 · 数列与递推',
      real: false,
      original: true,
      difficulty: '适中',
      moduleId: 'sequence',
      title: '一阶线性递推求通项与前 n 项和',
      question: '已知数列 {a_n} 满足 a_1=1，a_{n+1}=2a_n+1。求 a_n，并求前 n 项和 S_n。',
      answer: 'a_n=2^n−1，S_n=2^{n+1}−n−2',
      point: '构造等比数列、分组求和',
      steps: [
        '把递推式写成 a_{n+1}+1=2(a_n+1)，令 b_n=a_n+1，则 {b_n} 是首项 b_1=2、公比 2 的等比数列。',
        '所以 b_n=2·2^{n−1}=2^n，从而 a_n=2^n−1。',
        'S_n=(2^1+2^2+…+2^n)−n=2(2^n−1)/(2−1)−n=2^{n+1}−n−2。',
        '当 n=1 时，a_1=2−1=1，S_1=4−1−2=1，与已知一致。'
      ]
    },
    {
      id: 'hp-origin-3',
      source: '原创题 · 三角函数',
      real: false,
      original: true,
      difficulty: '适中',
      moduleId: 'trig',
      title: '闭区间上的三角函数值域',
      question: '已知函数 f(x)=2sin(2x+π/6)+1，x∈[0,π/2]，求 f(x) 的最大值和最小值。',
      answer: '最大值 3，最小值 0',
      point: '三角函数整体换元与区间值域',
      steps: [
        '令 t=2x+π/6。由 0≤x≤π/2，得 π/6≤t≤2×π/2+π/6=7π/6。',
        '在区间 [π/6,7π/6] 上，sin t 先增到 1（t=π/2），再减到最小值 −1/2（t=7π/6）。',
        '因此 sin t∈[−1/2,1]，所以 f(x)=2sin t+1∈[0,3]。',
        '最大值为 3，在 t=π/2 即 x=π/6 时取得；最小值为 0，在 t=7π/6 即 x=π/2 时取得。'
      ]
    },
    {
      id: 'hp-origin-4',
      source: '原创题 · 立体几何',
      real: false,
      original: true,
      difficulty: '挑战',
      moduleId: 'solid',
      title: '正方体中点到平面的距离',
      question: '在棱长为 2 的正方体 ABCD-A_1B_1C_1D_1 中，求点 B_1 到平面 AEC 的距离，其中 E 为棱 CC_1 的中点。',
      answer: '√2',
      point: '空间建系、平面法向量与点到平面距离',
      steps: [
        '以 A 为原点，AB、AD、AA_1 分别为 x、y、z 轴建系：A(0,0,0)，C(2,2,0)，E(2,2,1)，B_1(2,0,2)。',
        '平面 AEC 内有向量 AC=(2,2,0)，AE=(2,2,1)。一个法向量可取 n=(1,−1,0)，因为 n·AC=0，n·AE=0。',
        '点 B_1 到平面的距离 d=|AB_1·n|/|n|=|(2,0,2)·(1,−1,0)|/√2=2/√2=√2。',
        '所以点 B_1 到平面 AEC 的距离为 √2。'
      ]
    },
    {
      id: 'hp-origin-5',
      source: '原创题 · 解析几何',
      real: false,
      original: true,
      difficulty: '适中',
      moduleId: 'conic',
      title: '直线与椭圆有两个公共点',
      question: '已知椭圆 x^2/4+y^2=1，直线 y=x+m 与椭圆有两个不同的公共点，求 m 的取值范围。',
      answer: '−√5<m<√5',
      point: '直线与椭圆联立、判别式',
      steps: [
        '把 y=x+m 代入 x^2/4+y^2=1，得 x^2+4(x+m)^2=4。',
        '整理为 5x^2+8mx+4m^2−4=0。',
        '两个不同公共点要求 Δ>0：Δ=(8m)^2−4×5×(4m^2−4)=64m^2−80m^2+80=80−16m^2>0。',
        '解得 m^2<5，即 −√5<m<√5。'
      ]
    },
    {
      id: 'hp-origin-6',
      source: '原创题 · 概率',
      real: false,
      original: true,
      difficulty: '挑战',
      moduleId: 'prob-stat',
      title: '三局两胜制的获胜概率',
      question: '甲、乙两人比赛，每局甲获胜的概率为 2/3，各局结果相互独立，先赢两局者获胜。求甲最终获胜的概率。',
      answer: '20/27',
      point: '独立重复试验、分类加法与分步乘法',
      steps: [
        '甲以 2:0 获胜：前两局都赢，概率为 (2/3)^2=4/9。',
        '甲以 2:1 获胜：前两局一胜一负，第三局甲赢，概率为 C_2^1×(2/3)×(1/3)×(2/3)=8/27。',
        '两种方式互斥，所以 P(甲获胜)=4/9+8/27=12/27+8/27=20/27。'
      ]
    }
  ],
  junior: [
    {
      id: 'jp-origin-1',
      source: '原创题 · 分式与整体代入',
      real: false,
      original: true,
      difficulty: '适中',
      moduleId: 'j-real',
      title: '由一元二次方程求对称式',
      question: '已知 x^2−3x+1=0，求 x^2+1/x^2 的值。',
      answer: '7',
      point: '分式变形、整体代入',
      steps: [
        '若 x=0，代入方程得 1=0，不成立，所以 x≠0。',
        '方程两边同除以 x，得 x−3+1/x=0，即 x+1/x=3。',
        '两边平方：x^2+2+1/x^2=9，所以 x^2+1/x^2=7。'
      ]
    },
    {
      id: 'jp-origin-2',
      source: '原创题 · 二次函数应用',
      real: false,
      original: true,
      difficulty: '适中',
      moduleId: 'j-function',
      title: '矩形周长为定值时的最大面积',
      question: '一个矩形的周长为 20 cm，设一边长为 x cm，求矩形面积 S 关于 x 的函数关系式，并求最大面积。',
      answer: 'S=−x^2+10x（0<x<10），最大面积 25 cm^2',
      point: '二次函数建模与顶点最值',
      steps: [
        '周长为 20，所以相邻两边之和为 10。设一边为 x，则另一边为 10−x。',
        '因为边长都为正，所以 0<x<10，面积 S=x(10−x)=−x^2+10x。',
        '配方得 S=−(x−5)^2+25，对称轴 x=5 在 0<x<10 内。',
        '所以当 x=5，即矩形为边长 5 的正方形时，最大面积为 25 cm^2。'
      ]
    },
    {
      id: 'jp-origin-3',
      source: '原创题 · 正方形与三角函数',
      real: false,
      original: true,
      difficulty: '适中',
      moduleId: 'j-transform',
      title: '正方形中的线段与正弦值',
      question: '正方形 ABCD 的边长为 4，E 是 BC 的中点。连接 AE，求 sin∠EAB。',
      answer: '√5/5',
      point: '勾股定理、锐角三角函数',
      steps: [
        '在直角三角形 ABE 中，AB=4，BE=2，AE^2=4^2+2^2=20，所以 AE=2√5。',
        '∠EAB 的对边是 BE=2，斜边是 AE=2√5。',
        'sin∠EAB=BE/AE=2/(2√5)=1/√5=√5/5。'
      ]
    },
    {
      id: 'jp-origin-4',
      source: '原创题 · 圆与直角三角形',
      real: false,
      original: true,
      difficulty: '适中',
      moduleId: 'j-quad-circle',
      title: '垂径定理与正切值',
      question: '⊙O 的半径为 5，弦 AB=8，M 为 AB 的中点。连接 OM、OA，求 tan∠OAB。',
      answer: '3/4',
      point: '垂径定理、勾股定理、锐角三角函数',
      steps: [
        '因为 M 是弦 AB 的中点，由垂径定理得 OM⊥AB，且 AM=AB/2=4。',
        '在 Rt△OAM 中，OA=5，AM=4，所以 OM=√(5^2−4^2)=3。',
        '∠OAB 的对边是 OM=3，邻边是 AM=4，因此 tan∠OAB=3/4。'
      ]
    },
    {
      id: 'jp-origin-5',
      source: '原创题 · 概率',
      real: false,
      original: true,
      difficulty: '适中',
      moduleId: 'j-stat',
      title: '不放回摸球中同色的概率',
      question: '袋中有 3 个红球和 2 个白球，除颜色外都相同。从中不放回地依次摸出 2 个球，求两次摸到的球颜色相同的概率。',
      answer: '2/5',
      point: '两步不放回试验、分类概率',
      steps: [
        '两次同色包括“红红”和“白白”两种情况，二者互斥。',
        'P(红红)=3/5×2/4=6/20；P(白白)=2/5×1/4=2/20。',
        '所以 P(同色)=6/20+2/20=8/20=2/5。'
      ]
    },
    {
      id: 'jp-origin-6',
      source: '原创题 · 一次函数与面积最值',
      real: false,
      original: true,
      difficulty: '挑战',
      moduleId: 'j-comprehensive',
      title: '直线上动点构成的矩形最大面积',
      question: '直线 y=−x+4 与 x 轴、y 轴分别交于 A、B 两点，P 在线段 AB 上，过 P 分别作坐标轴的平行线，与坐标轴围成矩形。设 P 的横坐标为 x，求矩形面积的最大值。',
      answer: '4',
      point: '一次函数、矩形面积、二次函数最值',
      steps: [
        'A(4,0)，B(0,4)，线段 AB 上点 P 的坐标为 (x,−x+4)，其中 0<x<4。',
        '矩形两边长分别为 x 和 4−x，所以面积 S=x(4−x)=−x^2+4x。',
        '配方得 S=−(x−2)^2+4，对称轴 x=2 在 0<x<4 内。',
        '因此当 x=2 时，面积取得最大值 4。'
      ]
    }
  ]
};
