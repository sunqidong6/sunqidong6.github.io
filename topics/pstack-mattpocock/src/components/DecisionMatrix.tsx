import { useState } from 'react';
import { EXCERPTS } from '../data/course';

const phases = [
  {
    title: '复现', question: '收到一段漂移录屏，手边还没有稳定的失败信号。',
    options: [
      ['录下真实界面的滚动位置', '适合依赖布局与焦点的故障。再把位移写成可重复判断的断言。'],
      ['编写能反复跑的失败脚本', '适合已知触发条件的故障。对照录屏，确认脚本捕获的是同一种漂移。'],
      ['先把计时器延长一倍', '周期相同只能提供线索。先测空闲时的位移，否则改频率可能只会推迟故障。'],
    ],
    pstack: '亲自在相同界面复现，控制工具够不到时再解释原因并请求协助。',
    matt: '优先建一个能反复判定失败的反馈循环。界面问题可用浏览器脚本记录位置。',
    common: '先捕获这一次故障，再讨论原因。',
    trade: '真实界面保留触发条件，自动断言降低每次重试的成本。可以先录制，再把录制变成测试。',
  },
  {
    title: '定位', question: '脚本已捕获位移。定时刷新和焦点恢复都可能引发滚动。',
    options: [
      ['分组禁用触发源并复测', '适合能隔离的路径。保持其他输入不变，避免把联动效应误当成根因。'],
      ['记录每次写入滚动位置的调用栈', '适合异步事件交错的情形。时间戳要能与位移记录对上。'],
      ['根据 750 毫秒周期认定是定时器', '周期只能说明相关。下一次复测需要能排除另一种解释。'],
    ],
    pstack: '结合回归历史，每轮选择能排除最多候选原因的切分点，用运行记录确认剩下的机制。',
    matt: '缩小复现样本，为每个假设设计能推翻它的观察，沿用同一条反馈命令。',
    common: '让证据淘汰假设，撤掉由错误假设引出的改动。',
    trade: '分组排除适合范围大且能分离的路径。路径互相依赖时，先观察调用顺序更可靠。',
  },
  {
    title: '验证', question: '最小修复已经写好。一次手动试用没有再看到漂移。',
    options: [
      ['在原界面对照修复前后', '能直接检查用户看到的结果。若成本可控，再保留一条可重复的回归测试。'],
      ['在公共接口补回归测试', '能防止同类问题复发。确认测试确实在旧版本失败，再回原界面复测。'],
      ['一次没有漂移就结束', '偶发问题可能只是这次没有触发。用已能稳定复现的条件做前后对照。'],
    ],
    pstack: '回原界面复测。若本地复现测试成本低，让失败测试在提交历史中排在修复前面。',
    matt: '用相同反馈循环确认转绿，在可观察的接口锁定回归，再用 /retro 查漏。',
    common: '同一触发条件下，旧版本可见失败，修复后通过。',
    trade: '真实界面验证直接回答故障是否消失。低成本回归用例能持续检查，昂贵集成路径要权衡维护代价。',
  },
];

export function DecisionMatrix() {
  const [choices, setChoices] = useState<Record<number, number>>({});
  return (
    <div className="matrix">
      <div className="exercise-head">
        <strong>同题双仓 · 空闲时页面每 750 毫秒滚动一次</strong>
        <button type="button" className="btn-flat" onClick={() => setChoices({})}>重新练习</button>
      </div>
      {phases.map((phase, i) => {
        const selected = choices[i];
        return (
          <section className="decision-row" key={phase.title}>
            <h2><span>0{i + 1}</span>{phase.title}</h2>
            <p>{phase.question}</p>
            <strong>你的下一步做法</strong>
            <div className="choice-list">
              {phase.options.map(([label], index) => (
                <button type="button" key={label} aria-pressed={selected === index}
                  onClick={() => setChoices(prev => ({ ...prev, [i]: index }))}>{label}</button>
              ))}
            </div>
            {selected !== undefined && (
              <div className="comparison" aria-live="polite">
                <p>{phase.options[selected][1]}</p>
                <div className="pair">
                  <div className="tone-orange"><b>pstack · bug-fix</b>{phase.pstack}</div>
                  <div className="tone-green"><b>Matt · diagnosing-bugs</b>{phase.matt}</div>
                </div>
                <p><b>共同约束</b>　{phase.common}</p>
                <p><b>取舍理由</b>　{phase.trade}</p>
                <a href={EXCERPTS['pstack-playbook-bugfix'].url} target="_blank" rel="noreferrer">pstack 原文 ↗</a>
                {'　'}<a href={EXCERPTS['matt-diagnosing-bugs'].url.split('#')[0]} target="_blank" rel="noreferrer">Matt 原文 ↗</a>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
