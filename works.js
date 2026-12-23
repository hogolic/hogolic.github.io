// 修改这里就可以给「折腾记录」加项目、视频、随笔或链接。网站不需要构建。
const entries = [
  {
    type: '创作手记', title: '我把自己蒸馏了',
    text: '我用了五天，把散落的笔记和 AI 对话整理成一个能持续更新的第二大脑。',
    link: 'https://github.com/hogolic/distill-myself',
  },
  {
    type: '影像实验', title: '用代码做一支宣传片',
    text: '从一张报纸拉远，穿过十六块动态屏幕。我把这套制作流程做成了一个开源 Skill。',
    link: 'https://github.com/hogolic/claude-editorial-promo',
  },
  {
    type: '小工具', title: '视频提帧器',
    text: '在浏览器里直接取出首帧、尾帧，或停下来的那一帧。视频留在自己的电脑上。',
    link: 'https://github.com/hogolic/frame-extractor',
  },
];

// 每个 id 对应一张大图和一张 assets/preview 下的同名 WebP 预览。
const daily = (id, name, alt, width = 675, height = 1200) => ({
  id, name, alt, width, height, kind: 'daily', medium: '日常',
  src: 'tupian/optimized/' + id + '.jpg',
});
const artwork = (id, name, alt, series, width = 1536, height = 864) => ({
  id, name, alt, width, height, kind: 'art', medium: 'AI 创作', series,
  src: 'assets/works/' + id + '.webp',
});
const soft = 'MJ 2.5D';
const xianxia = '仙侠高光';
const collection = [
  daily('xin_2_3', '午后庭院', '树影铺在院子里的石板路上，铁门半开'),
  artwork('prelude', '光的序曲', '阳光穿过彩窗，白裙少女在拱顶下拉小提琴', soft),
  daily('1_5', '紫色花期', '街角台阶上方，一串紫色的花垂在细叶间'),
  artwork('window', '靠窗一侧', '列车里的人托着下巴，望向窗外的山城', soft),
  artwork('afterglow', '余温', '男生在夕阳里回望，碎发边缘染着金色', soft),
  daily('1_2', '花满檐', '粉色蔷薇沿着街边店铺的招牌盛开'),
  artwork('ginkgo', '银杏落下前', '金黄银杏叶下，女孩将脸藏在针织袖口里', soft),
  daily('1_6', '花火', '树荫下，淡紫色的花朵从细长花茎间散开'),
  artwork('skyline', '晴空线', '蓝天下的铁丝网旁，逆光照亮浅色风衣', soft, 2559, 1448),
  artwork('guitar', '天台回声', '楼顶的风吹起长发，女孩低头弹着白色电吉他', soft, 1024, 576),
  daily('xin_2_4', '向上生长', '仰望蓝天中交错的两棵棕榈', 554, 1200),
  daily('1_3', '积云', '层层白云从树梢之间升起', 1200, 675),
  daily('xin_2_5', '城市断面', '晴空下的楼宇，一面朝阳一面背光'),
  artwork('pearl', '海中月', '水母在掌心上方发光，水面透下蓝色光束', xianxia),
  artwork('lantern', '照雪', '红梅之间，银发少女提着一盏透亮的灯', xianxia),
  daily('1_4', '白塔与红杉', '深蓝色的天空下，白塔和红色圣诞树并立'),
  artwork('frost', '初雪', '浅色围巾上，飘落的雪花掠过银白发丝', soft, 1024, 576),
  daily('1_1', '叶间', '绿叶间漏下点点阳光'),
  daily('xin_2_1', '西山来风', '昆明西山，船帆造型的标牌立在山路旁', 1200, 675),
  daily('xin_2_2', '石上', '昆明西山龙门胜境的石刻与浮雕', 1200, 675),
  artwork('seafoam', '雨停以后', '薄荷色双马尾的女孩靠在挂着水滴的车窗旁', soft),
  artwork('midnight', '末班车', '戴耳机的男生坐在车厢里，玻璃映出侧脸与城市灯火', soft),
];

// 主页选图。横纵焦点为百分比，末尾是 motion.js 中对应的前景动效。
const showcase = [
  ['prelude', 48, 31, 'petals'],
  ['window', 37, 34, 'rain'],
  ['lantern', 55, 41, 'embers'],
  ['skyline', 36, 10, 'light'],
  ['pearl', 53, 31, 'bubbles'],
  ['midnight', 52, 28, 'mist'],
].map(([id, x, y, air]) => ({
  ...collection.find(work => work.id === id), x, y, air,
}));

if (typeof module !== 'undefined') module.exports = { entries, collection, showcase };
