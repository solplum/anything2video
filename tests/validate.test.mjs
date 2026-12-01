import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validatePlan} from '../scripts/validate.mjs';

function makeValidPlan() {
  return {
    version: 1,
    topic: '测试主题',
    lang: 'zh',
    title: '测试视频标题',
    music: {mode: 'auto', mood: 'knowledge'},
    sources: [{id: 'S1', title: '百科词条', url: 'https://zh.wikipedia.org/wiki/Test'}],
    scenes: [
      {
        id: 'S01',
        type: 'title',
        heading: '为什么会这样',
        sub: '一个机制拆解',
        icon: 'sparkles',
        narration: ['你有没有想过这背后的道理？', '答案其实藏在三个核心环节里。'],
      },
      {
        id: 'S02',
        type: 'point',
        heading: '核心原理',
        body: '能量在不同介质中会改变传播路径。',
        sourceIds: ['S1'],
        icon: 'lightbulb',
        narration: [
          '当外部能量进入系统后会遇到第一层障碍。',
          '这一步决定了后续变化的整体方向。',
          '许多常见现象都可以从这里开始追踪。',
        ],
      },
      {
        id: 'S03',
        type: 'compare',
        heading: '两种路径对比',
        left: {label: '短波路径', points: ['响应更快', '散射更强']},
        right: {label: '长波路径', points: ['穿透更远', '衰减较慢']},
        sourceIds: ['S1'],
        narration: [
          '第一种路径波长更短，遇到障碍更容易转向。',
          '第二种路径波长更长，往往能保留直行趋势。',
        ],
      },
      {
        id: 'S04',
        type: 'steps',
        heading: '四步形成流程',
        steps: [
          {text: '输入触发条件', icon: 'sun'},
          {text: '介质产生响应', icon: 'zap'},
          {text: '信号分流放大', icon: 'activity'},
          {text: '终端稳定输出', icon: 'eye'},
        ],
        sourceIds: ['S1'],
        narration: [
          '第一步由初始输入触发整套反应链条。',
          '第二步中间介质开始吸收并重新分配能量。',
          '第三步分流后的信号按比例放大传播。',
          '第四步最终在我们眼前形成稳定的结果。',
        ],
      },
      {
        id: 'S05',
        type: 'stat',
        value: 1995,
        unit: '年',
        label: '该项标准正式建立的年份。',
        sourceIds: ['S1'],
        icon: 'gauge',
        narration: [
          '一九九五年这项关键标准终于正式落地。',
          '此前分散的流程第一次有了统一的衡量尺度。',
        ],
      },
      {
        id: 'S06',
        type: 'end',
        heading: '一句话总结',
        takeaway: '看似复杂的现象背后，往往是简单规则反复叠加。',
        icon: 'check-circle',
        narration: ['复杂表象往往来自简单规则在各层连续叠加。', '抓住主要机制，就能一眼看清问题本质。'],
      },
    ],
  };
}

test('valid plan passes validation with zero errors', () => {
  const plan = makeValidPlan();
  const errs = validatePlan(plan, plan.sources);
  assert.deepEqual(errs, []);
});

test('invalid plan fails fast on schema, icon, style field, and meta words', () => {
  const plan = makeValidPlan();
  plan.style = 'dark-tech';
  plan.music.mood = 'bad-mood';
  plan.scenes[1].icon = 'non-existent-icon';
  plan.scenes[1].narration[0] = '根据资料文献显示这个过程超过二十四个字肯定要报错才行啊。';
  delete plan.scenes[2].sourceIds;

  const errs = validatePlan(plan, plan.sources);
  assert.ok(errs.some((e) => e.includes('style field')));
  assert.ok(errs.some((e) => e.includes('music.mood')));
  assert.ok(errs.some((e) => e.includes('non-existent-icon')));
  assert.ok(errs.some((e) => e.includes('meta-reference')));
  assert.ok(errs.some((e) => e.includes('length')));
  assert.ok(errs.some((e) => e.includes('sourceIds')));
});
