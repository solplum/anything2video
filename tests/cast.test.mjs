import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {REPO_ROOT, STYLES} from '../scripts/lib/catalog.mjs';
import {CAST_PROFILES, castStyle, scoreStylesForTopic} from '../scripts/lib/cast.mjs';
import {parseInitArgs, runInit} from '../scripts/lib/init.mjs';

test('CAST_PROFILES covers all 26 catalog styles completely', () => {
  assert.equal(STYLES.length, 26);
  assert.equal(Object.keys(CAST_PROFILES).length, 26);
  for (const s of STYLES) {
    const p = CAST_PROFILES[s.id];
    assert.ok(p, `Missing CAST_PROFILES for ${s.id}`);
    assert.ok(typeof p.archetype === 'string' && p.archetype.length > 5, s.id);
    assert.ok(Array.isArray(p.strongSignals) && p.strongSignals.length >= 6, s.id);
    assert.ok(Array.isArray(p.mediumSignals) && p.mediumSignals.length >= 4, s.id);
    assert.ok(Array.isArray(p.antiSignals) && p.antiSignals.length >= 4, s.id);
    assert.ok(typeof p.motionSignature === 'string' && p.motionSignature.length > 8, s.id);
    assert.ok(typeof p.rationale === 'string' && p.rationale.length > 8, s.id);
  }
});

test('presenter routing leaves unrelated and promotional requests alone', () => {
  for (const topic of ['电影中的数字人技术', '普通 CLI 工具实操', '数字人讲师广告带货', 'D 号讲师品牌宣传']) {
    assert.ok(!scoreStylesForTopic({topic}).some(style => style.id === 'studio-host'), topic);
  }
});

test('auto-casting matches diverse topics to authentic media and suppresses lazy defaults', () => {
  const cases = [
    ['用 D 做一期 Claude Code 入门教程，英文口播，中英双语字幕，5 分钟左右，可以自由发挥。', 'studio-host'],
    ['用数字人讲师做一期 AI 工具的英文口播教程，带中英双语字幕', 'studio-host'],
    ['请 D 号讲师介绍命令行', 'studio-host'],
    ['深渊眨了一下眼', 'particle-echo'],
    ['深海怪谈，巨鲸唤醒了倒悬的山脉', 'particle-echo'],
    ['古井里的回声比我先开口，山村志怪', 'particle-echo'],
    ['赤壁之战为什么曹操铁索连船会惨败', 'war-chronicle'],
    ['清明上河图里的汴京虹桥与古画考据', 'archival-parallax'],
    ['涡扇发动机压气机内部结构拆解与工作原理', 'anatomy'],
    ['二十四节气清明水墨意境与太阳历农时', 'guofeng'],
    ['为什么 0 不能做除数：小学生乘法逆运算推导', 'chalkboard'],
    ['A星寻路算法：游戏NPC如何在迷宫格阵找最短路', 'pixel-rpg'],
    ['动画师的十二法则：挤压拉伸与橡皮球弹性物理', 'cel-cartoon'],
    ['一盏油灯与三根竹签：民间皮影戏杠杆关节原理', 'shadow-puppet'],
    ['傅里叶变换如何把波形拆成频域向量场旋转', 'math-field'],
    ['React 编译器 API 与终端 CLI 调试工作流实演', 'glass-product'],
    ['黑色电影里的百叶窗悬案：黑白胶片悬疑推理美学', 'noir-cinema'],
    ['人物传记：弯刀之役后孤勇守关的将军背影与剪影独白', 'silhouette-cinema'],
    ['硬科幻推演：假如吞食者舰队来到地球，人类如何建方舟反攻', 'sci-fi-chronicle'],
    ['现实成长故事：凌晨图书馆的台灯与考研倒计时25天的坚持', 'storybook-life'],
    ['国漫史诗燃剪：风雨里的见证者眨眼，瞳中金光照亮群像誓言', 'epic-donghua'],
    ['系统流网文人生模拟器：每天比昨天强万分之一，力量倍率破百', 'pixel-rpg'],
    ['珍贵文物揭示玛雅文明的历法', 'archival-parallax'],
    ['手工立体书里的折纸戏台：三十六层纸艺万剑阵', 'popup-book'],
    ['城市规划微缩沙盘：收窄三米路口为何更顺畅', 'diorama'],
    ['跨越6000年的鹈鹕骑车艺术展与媒介演变史', 'epoch-gallery'],
    ['2026旗舰AI产品发布会品牌宣传片与高燃快剪预告片', 'prism-sizzle'],
    ['青绿重彩绘卷：精卫俯冲穿过巨浪与跨海大桥奇观', 'mineral-scroll'],
    ['石青石绿的矿物重彩动画：神鸟从古代飞向现代', 'mineral-scroll'],
  ];

  for (const [topic, expected] of cases) {
    const result = castStyle({topic});
    assert.equal(
      result.selected.id,
      expected,
      `Expected ${expected} for "${topic}", got ${result.selected.id} (top3=${result.top3.map((x) => `${x.id}:${x.score}`).join(',')})`
    );
    assert.equal(result.alternatives.length, 2, topic);
    const families = new Set(result.top3.map((x) => x.family));
    assert.ok(families.size >= 2, `Expected >=2 worlds in top3 for "${topic}"`);
  }

  assert.equal(castStyle({topic: '雾里的山睁开了眼睛，山脊竟是睫毛'}).selected.id, 'particle-echo');
  for (const topic of ['声呐原理科普：为什么鲸鱼能靠回声定位', '粒子物理与暗物质', '中国山脉分布', '水母的繁殖周期']) {
    assert.notEqual(castStyle({topic}).selected.id, 'particle-echo', topic);
  }
  assert.notEqual(castStyle({topic: '城市轨道线路规划'}).selected.id, 'sci-fi-chronicle');
  for (const topic of ['国漫史诗', '国漫燃剪', '国漫人物PV', '东方史诗', '燃系国漫']) {
    assert.equal(castStyle({topic}).selected.id, 'epic-donghua', topic);
  }
  assert.equal(castStyle({topic: '人物PV：孤将守关的背影与剪影独白'}).selected.id, 'silhouette-cinema');
  assert.equal(castStyle({topic: '中国桥梁发展史，美术馆展廊'}).selected.id, 'epoch-gallery');
  assert.equal(castStyle({topic: '水墨留白，王维山水诗'}).selected.id, 'guofeng');
  assert.notEqual(castStyle({topic: '一把椅子'}).selected.id, 'epic-donghua');
  assert.notEqual(castStyle({topic: '一把椅子'}).selected.id, 'mineral-scroll');

  // Verify war and story topics explicitly suppress lazy generic chalkboard/kinetic-type/math-field
  for (const antiTopic of [
    '赤壁之战为什么曹操铁索连船会惨败',
    '人物传记：硬科幻星海舰队与系统流网文小说人生模拟',
  ]) {
    const ranked = scoreStylesForTopic({topic: antiTopic});
    const topIds = ranked.slice(0, 5).map((r) => r.id);
    assert.ok(!topIds.includes('chalkboard'), `chalkboard should not rank top 5 for "${antiTopic}"`);
    assert.ok(!topIds.includes('math-field'), `math-field should not rank top 5 for "${antiTopic}"`);
    assert.ok(!topIds.includes('kinetic-type'), `kinetic-type should not rank top 5 for "${antiTopic}"`);
  }
});

test('init supports omitted --style and --style auto while validating explicit/retired styles', () => {
  const autoOmitted = parseInitArgs(['--topic', '涡扇发动机压气机结构拆解']);
  assert.equal(autoOmitted.style, 'anatomy');
  assert.ok(autoOmitted.cast && autoOmitted.cast.selected.id === 'anatomy');

  const autoExplicit = parseInitArgs(['--topic', '赤壁之战地形与兵力推进', '--style', 'auto']);
  assert.equal(autoExplicit.style, 'war-chronicle');
  assert.ok(autoExplicit.cast && autoExplicit.cast.selected.id === 'war-chronicle');

  assert.throws(() => parseInitArgs(['--topic', 'x', '--style', 'bogus']), /Unknown style/);
  assert.throws(() => parseInitArgs(['--topic', 'x', '--style', 'sand']), /下架/);

  const tmpOut = fs.mkdtempSync(path.join(os.tmpdir(), 'a2v-cast-init-'));
  const slug = `cast-test-${Date.now()}`;
  const filmDir = path.join(REPO_ROOT, 'template/src/films', `${slug}__war-chronicle`);
  try {
    const res = runInit(['--topic', '官渡之战补给线推演与行军', '--slug', slug, '--out', tmpOut]);
    assert.equal(res.filmConfig.style, 'war-chronicle');
    assert.equal(res.filmConfig.casting?.auto, true);
    assert.ok(Array.isArray(res.filmConfig.casting?.alternatives));
  } finally {
    fs.rmSync(tmpOut, {recursive: true, force: true});
    fs.rmSync(filmDir, {recursive: true, force: true});
  }
});

test('CLI a2v cast --topic ... --json emits valid multi-world casting report', () => {
  const res = spawnSync(
    process.execPath,
    ['scripts/a2v.mjs', 'cast', '--topic', '清明上河图古画长卷里的宋代虹桥', '--json'],
    {cwd: REPO_ROOT, encoding: 'utf8'}
  );
  assert.equal(res.status, 0, res.stderr);
  const parsed = JSON.parse(res.stdout);
  assert.equal(parsed.selected.id, 'archival-parallax');
  assert.equal(parsed.alternatives.length, 2);
  const worlds = new Set([parsed.selected.family, ...parsed.alternatives.map((a) => a.family)]);
  assert.ok(worlds.size >= 2);
});
