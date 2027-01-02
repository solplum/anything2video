import fs from 'node:fs';
import {loadCatalog} from './catalog.mjs';

export const CAST_PROFILES = {
  chalkboard: {
    archetype: '课堂板书推演：绿黑板粉笔顺写入、粉笔灰与擦除重写',
    baseScore: 37,
    strongSignals: ['数学', '除数', '除法', '乘法', '分配律', '几何证明', '定理', '公式推导', '方程', '黑板', '粉笔', '板书', '算术', '小学', '高中', '微积分', 'arithmetic', 'algebra', 'chalkboard'],
    mediumSignals: ['原理', '推导', '计算', '步骤', '误解', '为什么', '解题', '课堂', '老师', '证明', 'math', 'proof', 'derivation'],
    supportSignals: ['规则', '概念', '教学', '教程', '习题', '分数'],
    antiSignals: ['战役', '战争', '之战', '赤壁', '三国', '兵力', '古画', '长卷', '黑色电影', '悬疑', '涡扇', '发动机', '游戏', '皮影', '沙盘', '节气', '传记', '考古', '科幻', '星海', '舰队', '系统流', '网文', '小说', '考研', '人生模拟', '剪影'],
    moodAffinity: ['knowledge'],
    motionSignature: '30fps 笔尖跟随书写 + 12fps 粉笔颗粒擦除重写 + SPRING 推拉板对比',
    rationale: '最适合靠分步板书、几何草图与「划掉误解重写」讲透数学/基础数理推导的课堂题材。',
  },
  'paper-collage': {
    archetype: '手工纸艺与木刻版画套印：多层撕边纸片、折页立体展开与 12fps 定格',
    baseScore: 42,
    strongSignals: ['纸艺', '拼贴', '版画', '木刻', '活字', '印刷', '剪纸', '寓言', '民俗故事', '书本', '手账', '排版史', 'riso', 'woodcut', 'collage', 'printmaking'],
    mediumSignals: ['编辑', '出版', '文化', '手工', '故事', '科普绘本', '分类', '层级', '杂志', '报纸'],
    supportSignals: ['对比', '演化', '起源', '工艺', '社会'],
    antiSignals: ['示波器', 'api', '代码', '涡扇', '矩阵', '特征值'],
    moodAffinity: ['calm', 'knowledge'],
    motionSignature: '12fps 定格纸片折页弹出叠合 30fps 平滑多平面巡航，无透明度幽灵淡出',
    rationale: '撕边纸感与套色版画天然适合人文科普、工艺文化、出版印刷史与绘本叙事。',
  },
  'popup-book': {
    archetype: 'Three.js 实拍级三维手工立体书：哑光纤维卡纸、折痕弹起、十字插接树、折叠纸亭与暖色移轴柔影',
    baseScore: 43,
    strongSignals: ['立体书', '翻页立体书', '手工立体书', '立体纸艺', '立体剪纸', '剪纸戏台', '纸雕', '折纸', '童话剧场', '志怪', '修仙', '武侠戏台', 'popup', 'pop-up', 'papercraft'],
    mediumSignals: ['立体舞台', '机关书', '折叠建筑', '纸偶', '微距剧场', '翻页', '故事书'],
    supportSignals: ['传说', '寓言', '故事', '戏剧', '手工', '剧场'],
    antiSignals: ['示波器', 'api', 'cli', '代码', '涡扇', '矩阵', '特征值', '黑色电影'],
    moodAffinity: ['epic', 'calm'],
    motionSignature: '折痕底部弹簧弹起 + 十字插接/双坡纸屋逐段展开 + 26° 长焦微距俯拍与暖色柔影',
    rationale: '有厚度与纤维纹理的立体书结构天然契合童话寓言、志怪武侠戏台、折叠空间剧场与手工故事叙事。',
  },
  guofeng: {
    archetype: '宣纸水墨长卷：毛笔湿边晕染、留白写意、墨云流转与朱砂印章定论',
    baseScore: 45,
    strongSignals: ['水墨', '国风', '宣纸', '节气', '清明', '诗词', '古诗', '唐诗', '宋词', '书法', '茶道', '禅意', '山水', '中医', '儒家', '道家', '古典美学', '农历', '太阳历'],
    mediumSignals: ['中国传统', '东方', '古人', '意境', '文人', '雅集', '笔墨', '流芳', '千古'],
    supportSignals: ['自然', '四季', '气候', '历史', '礼仪', '文化'],
    antiSignals: ['api', 'cli', 'saas', '芯片', '代码', '涡扇', '黑色电影', '机器人'],
    moodAffinity: ['epic', 'calm'],
    motionSignature: 'fbm1 宣纸墨云流淌 + 真实毛笔笔顺湿边洇开 + SPRING.stamp 朱砂落印',
    rationale: '用留白长卷与毛笔运腕墨韵承载节气天文、诗词意境、古典文化与东方哲学题材。',
  },
  'shadow-puppet': {
    archetype: '暖光皮影戏台：背光透雕驴皮偶、三根竹签与水袖物理滞后联动',
    baseScore: 43,
    strongSignals: ['皮影', '竹签', '戏台', '皮偶', '民间故事', '戏曲', '傀儡', '影子戏', '油灯', '影偶', 'lantern', 'puppet'],
    mediumSignals: ['杠杆', '支点', '联动', '幕后', '传统手艺', '古老剧种', '寓言'],
    supportSignals: ['故事', '戏剧', '民间', '光线', '投影'],
    antiSignals: ['代码', 'cli', '概率分布', '数据库', '量子', 'saas'],
    moodAffinity: ['epic', 'calm'],
    motionSignature: 'fbm1 油灯暖光呼吸 + 透雕水袖与弯曲竹签滞后跟随 + SPRING.gentle 扫灯投影',
    rationale: '透光染皮与杆偶关节天然契合杠杆联动机制、民间戏曲剧目及传统光学投影叙事。',
  },
  'mineral-scroll': {
    archetype: '青绿重彩绘卷：石青石绿矿物绘景、朱砂焦点、高速俯冲冲击与跨时代匹配剪辑',
    baseScore: 40,
    strongSignals: ['青绿重彩', '矿物重彩', '矿彩绘卷', '青绿绘卷', '重彩动画', '石青石绿', '青绿山水动画', '动势绘卷', 'mineral-scroll'],
    mediumSignals: ['精卫填海', '神话穿越', '山海奇观', '跨海大桥', '山海经动画', '文明奇观', '朱砂点睛', '时代蒙太奇'],
    supportSignals: ['俯冲', '巨浪', '振翅', '穿越', '神话', '海洋', '工程', '史诗'],
    antiSignals: ['淡墨', '留白写意', '宣纸水墨', '国漫人物PV', '瞳孔特写', '剪影剧场', '美术馆展廊', 'API', '微积分', '傅里叶'],
    moodAffinity: ['epic'],
    motionSignature: '非对称急加速俯冲 + 1.05x 冲击脉冲震颤 + 前景高速掠过/浪墙擦除 + 2.5D 透视走廊与水面倒影',
    rationale: '以石青石绿矿物绘景配高速动作与跨时代匹配剪辑，适合神话传说、山海奇观与超级工程史诗穿越。',
  },
  jojo: {
    archetype: '硬派漫画分镜：斜切撕裂构图、粗黑速度线、砸屏拟声词与反色戏剧冻结',
    baseScore: 39,
    strongSignals: ['漫画', '日漫', 'jojo', '对决', '名场面', '反常识冲击', '燃', '热血', '荒木', '拟声词', '速度线', '极限反转', 'battle', 'manga'],
    mediumSignals: ['博弈', '对抗', '陷阱', '拆穿', '惊人', '夸张', '冲突', '逆转'],
    supportSignals: ['心理', '机制', '反应', '规则'],
    antiSignals: ['医疗', '解剖', '清明上河图', '纪录片', '哀悼', '诗词', '茶道', '微积分'],
    moodAffinity: ['upbeat', 'epic'],
    motionSignature: 'SPRING.stamp/snappy 分镜砸入 + 8fps 手抖笔触 + 速度线与反色定格过冲',
    rationale: '高对比撞色与分镜张力适合激烈对决、反常识辟谣冲击、规则博弈与戏剧性反转题材。',
  },
  'pixel-rpg': {
    archetype: '16-bit SNES 像素 RPG 与系统流人生模拟器：整数像素格网、Bayer 抖动蒙太奇与实时倍率 HUD',
    baseScore: 42,
    strongSignals: ['a*', 'a星', '寻路', 'npc', '游戏', 'rpg', '像素', '迷宫', '走格', '状态机', '血条', '关卡', '寻宝', '算法', '最短路', '系统流', '人生模拟器', '网文', '倍率', '万分之一', '复利人生', '升级流', '金手指', '面板', 'pathfinding', 'pixel', 'dungeon'],
    mediumSignals: ['网格', '启发式', '搜索', '广度优先', '回溯', '策略', '规则', '队列', '属性', '打卡', '爽文', '世界纪录'],
    supportSignals: ['代码', '逻辑', '机制', '系统', '程序', '成长'],
    antiSignals: ['清明上河图', '赤壁', '黑色电影', '诗词', '古诗', '科幻舰队'],
    moodAffinity: ['upbeat', 'tech'],
    motionSignature: '4fps/6fps 瓦片步进与全屏 Bayer 4x4 抖动蒙太奇 + 1080p 原生系统数值滚涨 HUD',
    rationale: '将路径搜索、状态机及系统流网文/复利成长人生模拟转化为高反差 16-bit 像素舞台与数值面板。',
  },
  'cel-cartoon': {
    archetype: '手绘赛璐璐动画：十二法则挤压拉伸、预备过冲、12fps 沸腾描线与角色表演',
    baseScore: 44,
    strongSignals: ['十二法则', '挤压', '拉伸', '弹跳', '动画原理', '卡通', '赛璐璐', '橡皮球', '惯性', '预备动作', '面积守恒', 'animation', 'squash', 'stretch'],
    mediumSignals: ['趣味物理', '生物', '科普', '生理', '为什么会', '可爱', '拟人', '生活常识', '动作'],
    supportSignals: ['对比', '节奏', '反馈', '习惯', '运动'],
    antiSignals: ['赤壁', '档案', '黑色电影', '编译器', '微分几何'],
    moodAffinity: ['upbeat', 'knowledge'],
    motionSignature: 'SPRING.bouncy 弹跳回弹 + 12fps 双层手描沸腾墨线 + 角色表情眨眼与丝巾滞后',
    rationale: '用生动拟人角色与双色赛璐璐夸张形变解释物理直觉、动作机制与日常趣味科普。',
  },
  'kinetic-type': {
    archetype: '重音大字排版剧场：高反差词句卡点砸入、穿孔缩放与色带硬切推屏',
    baseScore: 34,
    strongSignals: ['大字排版', '金句', '宣言', '辩论', '观点交锋', '演讲', '口号', '排版', '修辞', '语言学', 'typography', 'manifesto'],
    mediumSignals: ['误区', '认知', '批判', '思考', '对比句', '反问', '趋势'],
    supportSignals: ['经济', '方法论', '效率', '原则'],
    antiSignals: ['发动机', '地图', '战役', '战争', '之战', '赤壁', '清明上河图', '建筑', '解剖', '游戏', '化学分子', '古画', '传记', '皮影', '科幻', '舰队', '系统流', '网文', '小说', '考研', '人生模拟', '剪影'],
    moodAffinity: ['upbeat'],
    motionSignature: 'SPRING.stamp 节拍硬切 + 字腔穿孔缩放 + 4fps/12fps 纸纹错切与微抖呼吸',
    rationale: '字面即主角，适合观点交锋、高密度金句论断与节奏强驱动的短平快议论文与快节奏短片。',
  },
  'sketch-plotter': {
    archetype: '工程制图纸绘图仪：双轴联动画笔、方格坐标单线生长、游标引线与荧光批注',
    baseScore: 42,
    strongSignals: ['绘图仪', '线稿', '等角投影', '尺规', '蓝图', '制图', '几何构造', '圆锥曲线', '公差', '投影', '轨迹曲线', '轨迹', 'plotter', 'drafting', 'blueprint'],
    mediumSignals: ['设计', '架构图', '结构线', '比例', '坐标系', '机械轨迹', '建筑草图'],
    supportSignals: ['工程', '几何', '对比', '发明', '草图'],
    antiSignals: ['人物传记', '情绪', '恐怖', '古风诗词', '水墨'],
    moodAffinity: ['knowledge', 'tech'],
    motionSignature: '真实直线/圆弧绘图仪笔架联动跟随 + SPRING.snappy 荧光批注划定 + 笔尖微颤',
    rationale: '用精密工程绘图纸与双轴笔架连杆演清轨迹生成、几何投影与机械原理草图。',
  },
  anatomy: {
    archetype: 'Three.js 3D 精密结构拆解：实体模型剖面、轴向爆炸分解、游标卡尺与工程引线',
    baseScore: 45,
    strongSignals: ['发动机', '涡扇', '压气机', '引擎', '齿轮', '机械', '硬件', '结构拆解', '剖面', '爆炸图', '轴承', '镜头组', '光学镜片', '心脏', '器官', '电池结构', '芯片封装', 'turbine', 'engine', 'anatomy', 'cutaway'],
    mediumSignals: ['内部构造', '零件', '组装', '散热', '密封', '转子', '叶片', '相机镜头', '3d'],
    supportSignals: ['精密', '工程', '工业', '仪器', '原理'],
    antiSignals: ['诗词', '历史战役', '黑色电影', '清明上河图', '除数', '大字'],
    moodAffinity: ['tech', 'knowledge'],
    motionSignature: 'Three.js 轨道微旋 + SPRING.gentle 轴向爆炸/切面滑移 + 卡尺动态读数标注',
    rationale: '针对机械、硬件与生物内部结构，用真 3D 剖视与爆炸拆解直接看清零件嵌套与气流/受力。',
  },
  'math-field': {
    archetype: '深空数理场演化：坐标网连续弯曲、向量场粒子流、波形变换与公式项平滑迁移',
    baseScore: 36,
    strongSignals: ['傅里叶', '向量场', '矩阵', '特征值', '梯度下降', '概率分布', '贝叶斯', '微分方程', '波函数', '频域', '神经网络', 'transformer', '注意力机制', '流场', '拓扑', 'fourier', 'vector field', 'gradient'],
    mediumSignals: ['函数', '变换', '收敛', '参数', '高维', '数学', '物理场', '电磁', '量子', '信号'],
    supportSignals: ['算法', '模型', '计算', '指数', '曲线'],
    antiSignals: ['历史', '战役', '战争', '之战', '赤壁', '人物传记', '清明上河图', '皮影', '美食', '建筑遗产', '茶道', '诗词', '小说', '网文', '系统流', '考研', '人生模拟', '太空舰队', '吞食者'],
    moodAffinity: ['tech'],
    motionSignature: '30fps 场流形变 + fbm1 微漂移网格 + 脉冲光标扫描与公式项物理落位',
    rationale: '极净深空画布专为抽象函数变换、向量场流线与高维数理直觉设计，避免当成通用暗黑 PPT。',
  },
  diorama: {
    archetype: 'Three.js 移轴微缩沙盘：粘土/体素微缩模型、柔和顶光景深与立体地形演化',
    baseScore: 44,
    strongSignals: ['沙盘', '微缩', '移轴', '城市规划', '交通拥堵', '水利工程', '水库', '地形', '火山', '板块', '生态循环', '建筑群', '物流园区', '港口', 'diorama', 'miniature'],
    mediumSignals: ['模型', '场景重建', '空间布局', '地理', '城镇', '社区', '农场', '基础设施'],
    supportSignals: ['环境', '自然', '规划', '系统', '流程'],
    antiSignals: ['代码', 'cli', '公式推导', '黑色电影'],
    moodAffinity: ['calm', 'knowledge'],
    motionSignature: 'Three.js 轨道微飘与移轴扫光 + SPRING.gentle 微缩模块升降拼装',
    rationale: '用可触摸的移轴微缩沙盘直观演清宏观系统布局、地理地貌与城市/水利协同运转。',
  },
  'glass-product': {
    archetype: '光学玻璃产品实演：悬浮 UI 窗口推拉、光标聚光交互、代码/数据流与 CRT 皮肤',
    baseScore: 41,
    strongSignals: ['cli', 'api', 'react', 'typescript', '软件', '产品演示', '界面', '交互', '终端', '浏览器', '数据库', '架构设计', 'crt', '示波器', '代码', '编译器', 'sdk', 'saas'],
    mediumSignals: ['工作流', '开发', '调试', '性能', '渲染', '协议', '请求', '系统界面', '端到端'],
    supportSignals: ['产品', '功能', '工具', '自动化', '评测'],
    antiSignals: ['三国', '赤壁', '清明上河图', '水墨', '皮影', '古诗'],
    moodAffinity: ['tech', 'upbeat'],
    motionSignature: 'SPRING.snappy 悬浮窗口景深推拉 + 平滑指针弧线点击波纹 + 高光玻璃折射',
    rationale: '聚焦数字产品、代码架构、终端交互与工程工具流，模拟真实的光学工作台窗口调度。',
  },
  'studio-host': {
    archetype: '固定机位英文讲师，双语字幕与终端画中画',
    baseScore: 45,
    strongSignals: ['studio-host', 'studio host', '数字人口播', '数字人讲师', '数字人讲解', '演播室数字人', '双语口播', 'talking host', 'english presenter', '演播室讲师', 'dsh'],
    mediumSignals: ['英文科普', '英文教程', '双语字幕', 'ai tutorial', 'cli tutorial', '口播'],
    supportSignals: ['英文', '讲师', '教程', 'cli', '工具'],
    antiSignals: ['商业引流', '广告', '品牌宣传', '促销', '带货', 'promo', 'advertisement'],
    moodAffinity: ['knowledge', 'tech'],
    motionSignature: '定机位讲师切微近景，发声词高亮，终端和概念镜头接力。',
    rationale: '英文科普和工具教学需要清楚的唇形、双语字幕和可读的操作步骤。',
  },
  'noir-cinema': {
    archetype: '高反差黑白胶片电影：百叶窗光柱、胶片纹理呼吸、默片插卡与蒙太奇剪辑',
    baseScore: 44,
    strongSignals: ['黑色电影', '黑白', '胶片', '悬案', '侦探', '罪案', '间谍', '秘密', '暗流', '审美', '电影史', '希区柯克', '推理', '背叛', 'noir', 'cinema', 'detective'],
    mediumSignals: ['悬疑', '反转', '真相', '调查', '人性', '金融危机', '内幕', '代价'],
    supportSignals: ['故事', '心理', '历史秘闻', '博弈'],
    antiSignals: ['小学数学', '除数', '十二法则', 'api', '涡扇'],
    moodAffinity: ['epic'],
    motionSignature: 'fbm1 胶片摇曳与百叶窗投影平移 + 12fps 胶片颗粒刮痕 + 硬切插卡与遮幅呼吸',
    rationale: '用强明暗对比与胶片蒙太奇承载悬疑推理、商业内幕、电影美学与人性博弈叙事。',
  },
  'prism-sizzle': {
    archetype: '棱镜展映商业宣传片：手风琴多格分屏、居中准星极性快切、Bento 信息网格与光学光圈扫光',
    baseScore: 44,
    strongSignals: ['宣传片', '发布片', '品牌片', '产品发布', '预告片', 'showreel', 'sizzle', 'promo', 'trailer', 'launch', '发布会', '品牌展映', '快剪', 'prism-sizzle'],
    mediumSignals: ['新品', '高燃', '混剪', '开场', '亮点', '核心卖点', '重磅发布', '品牌升级'],
    supportSignals: ['展示', '旗舰', '科技感', '节奏', '对比'],
    antiSignals: ['小学数学', '除数', '赤壁', '古画', '清明上河图', '考研', '涡扇', 'api', 'react'],
    moodAffinity: ['upbeat', 'tech', 'epic'],
    motionSignature: '8叶机械光圈开启 + 三栏手风琴分屏挤压 + Bento 动态网格重排与居中准星极性快切',
    rationale: '兼具潮流 Showreel 的节奏攻击力、Bento 卖点密度与光学镜头质感，最适合品牌发布片、产品宣传片与预告片。',
  },
  'war-chronicle': {
    archetype: '离线矢量历史兵推沙盘：分层晕渲疆域图、对数抛物线飞掠镜头与 Minard 兵力箭',
    baseScore: 45,
    strongSignals: ['战争', '战役', '赤壁', '官渡', '长平', '淝水', '兵法', '进军', '行军', '版图', '疆域', '地缘', '航线', '远征', '军队', '防线', '铁索连船', '兵推', 'war', 'battle', 'campaign', 'geopolitics'],
    mediumSignals: ['古代史', '军事', '战略', '朝代', '迁徙', '路线', '帝国', '大航海', '丝绸之路'],
    supportSignals: ['历史', '地形', '地理', '攻防', '溃败', '转折'],
    antiSignals: ['api', 'react', '除数', '十二法则', '傅里叶'],
    moodAffinity: ['epic', 'knowledge'],
    motionSignature: '对数高度抛物线飞掠（起飞-巡航-俯冲） + 兵力箭头冲量展开与战线撞击震动',
    rationale: '用地形等高线、Minard 宽度兵力流与对数飞掠镜头讲透战役决策、地理瓶颈与地缘变局。',
  },
  'archival-parallax': {
    archetype: '博物馆 2.5D 史画展柜：多平面前景器物与古画视差穿行、物理木轴展卷与朱印批注',
    baseScore: 44,
    strongSignals: ['清明上河图', '古画', '长卷', '文物', '博物', '考古', '档案', '老照片', '壁画', '敦煌', '遗址', '卷宗', '编年史', '建筑史', '虹桥', '宋代', '史画', 'archival', 'museum', 'scroll', 'heritage'],
    mediumSignals: ['历史细节', '考据', '现场复原', '调查', '纪录片', '珍宝', '工艺史', '手稿'],
    supportSignals: ['古代', '城市', '文化', '线索', '证据'],
    antiSignals: ['api', 'cli', '游戏走格', '除数', '梯度下降'],
    moodAffinity: ['epic', 'knowledge'],
    motionSignature: 'C1 连续多平面 Hermite 视差穿行 + 手持展灯微浮 + 物理木轴展卷与 SPRING.stamp 朱印',
    rationale: '用真实展柜视差与画内定格拆解承载名画考据、文物档案复原、历史现场细节与纪录片叙事。',
  },
  'epoch-gallery': {
    archetype: '博物馆跨代长卷展廊：统一展墙串联多个时代画框、过缝门户实时变装与分时代配器变奏',
    baseScore: 45,
    strongSignals: ['演变史', '发展史', '进化史', '通史', '百年变迁', '跨时代', '策展展廊', '美术馆', '展廊', '鹈鹕骑车', '艺术史', '媒介演变', 'epoch-gallery', 'gallery'],
    mediumSignals: ['演变', '演化', '历程', '变迁', '时代对比', '代际', '从古至今', '编年'],
    supportSignals: ['历史', '对比', '风格', '传统与现代', '巡展'],
    antiSignals: ['api', 'cli', '除数', '微积分', '梯度下降', '涡扇'],
    moodAffinity: ['epic', 'calm'],
    motionSignature: '跨画框 PortalWindow 实时形态转译 + 位置触发式环境微互动 + 4x2 全景总览墙拉远反转',
    rationale: '最适合承载技术、文化、艺术或概念在数千年跨度下的连续演变史与跨时代并置对比。',
  },
  'silhouette-cinema': {
    archetype: '光影剪影剧场：低多边形暮色山脊、背光热金轮廓边、景深余烬光斑与分幕情绪调色',
    baseScore: 43,
    strongSignals: ['人物传记', '传记', '英雄', '将军', '孤勇', '宿命', '剪影', '漫剧', '独白', '守望', '关山', '角色pv', '逆光', '烈士', 'biography', 'silhouette'],
    mediumSignals: ['生平', '信念', '回忆', '战友', '抉择', '牺牲', '故事', '史诗', '命运'],
    supportSignals: ['背影', '坚守', '历史人物', '追忆', '剧场'],
    antiSignals: ['api', 'react', '微积分', '傅里叶', '涡扇', '像素走格', '考研', '太空舰队'],
    moodAffinity: ['epic'],
    motionSignature: '风动二次贝塞尔衣摆发尾 + 双层景深余烬流 + resolveActMood 暮色/绯红/破晓情绪切换',
    rationale: '用强逆光剪影轮廓、景深余烬与时地编年戳承载人物传记、英雄史诗与高情绪漫剧独白。',
  },
  'sci-fi-chronicle': {
    archetype: '星海文明推演：深空菲涅尔行星、三角舰队弧线、战术地图、工程蓝图与卡尔达肖夫 HUD',
    baseScore: 45,
    strongSignals: ['硬科幻', '科幻', '太空', '星海', '星际文明', '外星文明', '地球文明', '外星', '吞食者', '戴森球', '方舟', '舰队', '近地轨道', '太空轨道', '火星改造', '卡尔达肖夫', '宇宙', '三体', 'scifi', 'sci-fi'],
    mediumSignals: ['光年', '聚变', '防线', '反击', '编年史', '末日', '星际', '跃迁', '地球保卫战'],
    supportSignals: ['未来', '人类', '文明', '推演', '科技树', '能量等级'],
    antiSignals: ['清明上河图', '古画', '除数', '皮影', '考研', '校园', '茶道'],
    moodAffinity: ['tech', 'epic'],
    motionSignature: '四模态交替（天体/舰队/战术图/蓝图） + 旋转雷达环 + tabular-nums 能量对比实时反超',
    rationale: '用天体、舰队、地图与蓝图四模态配合实时卡尔达肖夫对比面板演清硬科幻文明百年推演。',
  },
  'storybook-life': {
    archetype: '现实绘本故事：冷夜柔焦书架/雨夜对比暖灯池、二阶赛璐璐人物与倾斜实物证书手机拼贴',
    baseScore: 43,
    strongSignals: ['现实成长', '成长故事', '考研', '高考', '奋斗', '图书馆', '宿舍', '雨夜', '父母', '温暖', '普通人', '生活流', '绘本故事', '励志', '上岸', 'storybook'],
    mediumSignals: ['日常', '坚持', '梦想', '挫折', '病房', '短信', '奖状', '逆袭', '同学'],
    supportSignals: ['成长', '陪伴', '故事', '记忆', '青春'],
    antiSignals: ['api', 'cli', '涡扇', '赤壁', '舰队', '吞食者', '傅里叶'],
    moodAffinity: ['calm', 'knowledge'],
    motionSignature: '冷背景暖光池呼吸 + SPRING.snappy 倾斜证书与手机微信气泡逐条弹出 + 金色高亮字幕',
    rationale: '以强烈冷暖对比和真实证书、手机、台历实物道具承载现实人物成长与温情纪实故事。',
  },
  'particle-echo': {
    archetype: '粒子显影。银白微粒勾勒生物，金色回声揭开黑暗中藏着的第二层空间。',
    baseScore: 39,
    strongSignals: ['粒子显影', '深渊', '怪谈', '诡异', '志怪', '玄幻', '异象', '灵异', '异闻', '巨物恐惧', '不可名状', '克苏鲁', '回声显影', 'eldritch', 'cosmic horror'],
    mediumSignals: ['离奇', '深海', '巨鲸', '鲸鸣', '巨眼', '异兽', '倒悬', '古神', '梦魇', '幽灵', '回声', 'abyss'],
    supportSignals: ['鲸', '水母', '蝙蝠', '粒子', '银白', '凝视', '苏醒', '睁开', '回望', '巨物', '惊悚', '眼瞳', '睫毛', '山脉', '迷雾', '倒影', '影子', '倒流', '海底', '敲门'],
    antiSignals: ['原理', '科普', '算法', '公式', '产品发布', '教程', '硬科幻', '舰队', '物理', '生物学', '地理', '数据分析'],
    moodAffinity: ['epic'],
    motionSignature: '曲面粒子随骨架运动，声波在不同深度依次显影，地貌弯曲变成睫毛，瞳孔追踪主体',
    rationale: '适合把一个可信的自然现象逐步推向离奇的尺度反转，让观众先看见异动，再辨认出它的主人。',
  },
  'epic-donghua': {
    archetype: '国漫史诗人物 PV：青黑风雨见证者视角、眨眼启幕、瞳中金光、群像回应、誓言定格与动态衣袂',
    baseScore: 40,
    strongSignals: ['国漫', '国漫史诗', '国漫燃剪', '国漫人物PV', '东方史诗', '燃系国漫', '眨眼启幕', '瞳中金光', '群像誓言', '引灯人', 'guoman', 'donghua', 'donghua-pv'],
    mediumSignals: ['燃剪', '英雄登场', '誓言', '群像', '镜头反转', '东方幻想', '国创动画', '史诗人物'],
    supportSignals: ['风雨', '见证者', '金光', '衣袂', '守护', '觉醒'],
    antiSignals: ['剪影', '传记', 'api', 'react', '微积分', '傅里叶', '涡扇'],
    moodAffinity: ['epic'],
    motionSignature: '青黑风雨慢推 + 眨眼启幕与瞳中金光匹配剪辑 + 群像接力横移 + 衣袂随风摆动 + 片尾金光亮相',
    rationale: '适合国漫燃剪、东方史诗和国创人物 PV。先从见证者的处境切入，再用眼神特写和群像回应呈现人物的抉择。',
  },
};

// Observation is a direction inside sci-fi-chronicle. Only the relevant brief
// gets these signals, so the original fleet and engineering profiles stay intact.
const observationSignals = [
  '天文观测', '日食追踪', '协和逐日', '日全食', '人工日食', '人造日食', '双重日食',
  '日冕仪', '日食观测', '观测日食', '追逐日食', '追逐月影', '追上月影', 'proba-3', 'solar eclipse',
];

export function observationDirection(topic, content = '') {
  const text = [topic, content].join('\n').toLowerCase();
  const cues = observationSignals.filter(term => text.includes(term));
  if (!cues.length || /舰队|星际战争|太空战舰|戴森球|吞食者/.test(text)) return null;
  return {
    cues,
    archetype: '星海文明推演 · 天文观测',
    rationale: '从地面仪器的动作切入观测视野，再回到人的尺度。按史料区分自然遮掩和人工遮光。',
    motionSignature: '按音乐落点锁定光轴，光圈用 8 帧收紧，停留时冕流仍在运动。双食才加入独立月轮。见 styles/sci-fi-chronicle/STYLE.md',
  };
}

function matchesToken(haystackLower, haystackRaw, token) {
  const q = token.toLowerCase();
  if (/^[a-z0-9*._-]+$/i.test(q)) {
    if (q.length <= 3) {
      const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i').test(haystackRaw);
    }
    return haystackLower.includes(q);
  }
  return haystackLower.includes(q);
}

function diminishedSum(hits, weights) {
  let total = 0;
  for (let i = 0; i < Math.min(hits.length, weights.length); i++) {
    total += weights[i];
  }
  return total;
}

export function scoreStylesForTopic({topic, content = '', mood = null} = {}) {
  if (!topic || !String(topic).trim()) {
    throw new Error('cast requires a non-empty --topic string');
  }
  const catalog = loadCatalog();
  const haystackRaw = `${topic}\n${content || ''}`;
  const haystackLower = haystackRaw.toLowerCase();

  const scored = catalog.styles.map((style, catalogIndex) => {
    const profile = CAST_PROFILES[style.id];
    if (!profile) {
      throw new Error(`Missing CAST_PROFILES entry for catalog style "${style.id}"`);
    }

    const isStudio = style.id === 'studio-host';
    const observation = style.id === 'sci-fi-chronicle' ? observationDirection(topic, content) : null;
    const direction = observation ?? profile;
    const strongHits = profile.strongSignals.filter((t) => matchesToken(haystackLower, haystackRaw, t));
    if (isStudio && /用\s*d\s*做一期|(?:^|[^a-z])d\s*号讲师/i.test(haystackRaw)) strongHits.push('讲师 D');
    if (observation) strongHits.push(...observation.cues);
    const mediumHits = profile.mediumSignals.filter((t) => matchesToken(haystackLower, haystackRaw, t));
    const supportHits = profile.supportSignals.filter((t) => matchesToken(haystackLower, haystackRaw, t));
    const antiHits = profile.antiSignals.filter((t) => matchesToken(haystackLower, haystackRaw, t));

    if (isStudio && (!strongHits.length || antiHits.length)) return null;

    let raw = profile.baseScore;
    raw += diminishedSum(strongHits, [16, 12, 8]);
    raw += diminishedSum(mediumHits, [9, 6, 4]);
    raw += diminishedSum(supportHits, [4, 3, 2]);
    raw -= diminishedSum(antiHits, [14, 10]);

    // Check style aliases and catalog name directly so naming a style hints softly without dominating
    if (matchesToken(haystackLower, haystackRaw, style.name) || matchesToken(haystackLower, haystackRaw, style.id)) {
      raw += 12;
    }

    if (mood && (profile.moodAffinity.includes(mood) || style.defaultMood === mood)) {
      raw += 6;
    }

    const score = Math.max(0, Math.min(100, Math.round(raw)));
    const matchedSignals = [...strongHits, ...mediumHits, ...supportHits];
    return {
      id: style.id,
      name: style.name,
      family: style.family,
      defaultMood: style.defaultMood,
      requires3D: Boolean(style.requires3D),
      score,
      matchedSignals,
      antiSignals: antiHits,
      archetype: direction.archetype,
      motionSignature: direction.motionSignature,
      rationale: direction.rationale,
      catalogIndex,
    };
  }).filter(Boolean);

  scored.sort((a, b) => b.score - a.score || a.catalogIndex - b.catalogIndex);
  return scored.map(({catalogIndex, ...rest}) => rest);
}

export function castStyle({topic, content = '', mood = null} = {}) {
  const ranked = scoreStylesForTopic({topic, content, mood});
  const selected = ranked[0];
  const alternatives = [];
  const nearThreshold = selected.score - 14;

  // Prefer at least 2 distinct worlds across Top-3 when viable runners-up exist
  const diffWorld = ranked.slice(1).find((c) => c.family !== selected.family && c.score >= nearThreshold);
  if (diffWorld) alternatives.push(diffWorld);
  for (const candidate of ranked.slice(1)) {
    if (alternatives.length >= 2) break;
    if (!alternatives.some((a) => a.id === candidate.id)) {
      alternatives.push(candidate);
    }
  }

  const top3Families = new Set([selected.family, ...alternatives.map((a) => a.family)]);
  const suppressedGeneric = ['chalkboard', 'kinetic-type', 'math-field']
    .filter((id) => id !== selected.id)
    .map((id) => ranked.find((r) => r.id === id))
    .filter((r) => r && r.antiSignals.length > 0)
    .map((r) => `${r.id}(-${r.antiSignals.slice(0, 2).join('/')})`);

  const antiSlopNote = suppressedGeneric.length > 0
    ? `已抑制不匹配通用画风：${suppressedGeneric.join('、')}；Top-3 覆盖 ${top3Families.size} 个视觉世界。`
    : `已按题材隐喻与媒介匹配度自动选角；Top-3 覆盖 ${top3Families.size} 个视觉世界。`;

  return {
    topic: String(topic).trim(),
    selected,
    alternatives,
    top3: [selected, ...alternatives],
    ranked,
    antiSlopNote,
  };
}

export function formatCastReport(result) {
  const lines = [
    `[cast] topic: ${result.topic}`,
    `[cast] ★ 推荐主选: ${result.selected.id} (${result.selected.name}, ${result.selected.family}) score=${result.selected.score}`,
    `       理由: ${result.selected.rationale}`,
    `       物理动效: ${result.selected.motionSignature}`,
  ];
  if (result.selected.matchedSignals.length) {
    lines.push(`       命中线索: ${result.selected.matchedSignals.join(' · ')}`);
  }
  lines.push('[cast] 备选方案 (跨视觉世界):');
  for (const alt of result.alternatives) {
    lines.push(`  - ${alt.id} (${alt.name}, ${alt.family}) score=${alt.score} — ${alt.rationale}`);
  }
  lines.push(`[cast] ${result.antiSlopNote}`);
  lines.push(`[cast] 开拍命令: node scripts/a2v.mjs init --topic ${JSON.stringify(result.topic)} --style ${result.selected.id}`);
  return lines.join('\n');
}

export function parseCastArgs(argv) {
  const args = {topic: '', content: '', mood: null, json: false};
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (flag === '--json') {
      args.json = true;
    } else if (flag === '--topic' || flag === '--content' || flag === '--mood') {
      const value = argv[++i];
      if (value === undefined || value.startsWith('--')) throw new Error(`Missing value for ${flag}`);
      args[flag.slice(2)] = value;
    } else {
      throw new Error(`Unknown flag for cast: ${flag}`);
    }
  }
  if (!args.topic || !args.topic.trim()) throw new Error('--topic is required for cast');
  let contentText = args.content;
  if (contentText && fs.existsSync(contentText) && fs.statSync(contentText).isFile()) {
    contentText = fs.readFileSync(contentText, 'utf8').slice(0, 4000);
  }
  return {...args, content: contentText};
}

export function runCast(argv) {
  const opts = parseCastArgs(argv);
  const result = castStyle(opts);
  if (opts.json) {
    console.log(JSON.stringify({
      topic: result.topic,
      selected: result.selected,
      alternatives: result.alternatives,
      antiSlopNote: result.antiSlopNote,
    }, null, 2));
  } else {
    console.log(formatCastReport(result));
  }
  return result;
}
