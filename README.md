# Game Quality Gate · 小游戏验收台

AI 能做出会动的画面；点空也加分、重开后上一局又闪一下，光看演示很难发现。这个仓库把「哪里不对劲」整理成**可以重放的输入和能阻止交付的反例**。这是制作/验收 Skill + 离线 CLI，不是游戏引擎，也不是 Skill Router。

## 60 秒试出它有没有用
需要 Node.js 18+，核心零依赖，无须 npm install、登录或联网。在源码目录：
```sh
node scripts/run-case.mjs restart-keeps-particles
node scripts/check-project.mjs examples/tide-lights
node --test test/gate.test.mjs
```
第一行载入故障轨迹（测试副本）：「重开后还挂着两个表现任务」，报告 `FAIL RESET_RESIDUE` 并返回 1。第二行是正常对照：同一动作序列重开归零，`PASS TRACE_CONTRACT`，整体仍 `WARN MANUAL_GATE`，返回 0。它证明了状态契约，不假装证明真实手机手感。最后一行重放并核对**页面实际引用的模型**，不是只比较手填模板。直接打开 `examples/tide-lights/index.html` 玩 3 颗潮石；点空、连点、重开都可以自行对照。故障样例是注入错误的**轨迹**，不是录制的线上事故。

| 想试什么 | 命令（在仓库根目录） | 观察哪一行 |
|---|---|---|
| 点空加进度 | `node scripts/run-case.mjs empty-awards-credit` | FAIL EMPTY_TAP |
| 点已点亮的对象又播特效 | `node scripts/run-case.mjs repeat-replays-effect` | FAIL REPEAT_TAP |
| 资源缺失 | `node scripts/run-case.mjs missing-asset` | FAIL RESOURCE |
| 全套卡牌的六维完全相同 | `node scripts/run-case.mjs cloned-cards` | WARN CARD_CLONE；让人判定是否刻意设计 |

## 放进自己的项目
1. 先看 [SKILL.md](SKILL.md)。列一句手感目标、一条不应发生的输入和一个回滚点。只先做一个材质区域或一个目标。
2. 若确实是逐个收集/点亮模型，把 [配置样板](templates/game-spec.json) 另存到游戏根目录，以本次构建的真值填写 build、入口、资源和目标。按 [数据契约](references/contract.md) 从自己的状态处理器导出轨迹；无需把源代码传到服务器。不适用就别编造适配数据。
3. 从本仓库执行 `node scripts/check-project.mjs /path/to/game --json`。它只读清单、入口、资源与轨迹文件，不执行被检项目。裸 index.html 或显式 trace:null 报 WARN UNASSESSED；声明应当存在却找不到的轨迹记 FAIL。卡牌表即使没有轨迹也会单独校验；报告显示总记录数与实际不同的六维组合数。
4. 将 CLI 输出、同构建浏览器/真机观察与平台预览分开填入 [验收单](templates/acceptance.md)。平台政策、实际审核、材质视觉、触感、帧率不能由 CLI 保证。

**退出码：** 0 = 未命中阻断（包括明显标注的未测/WARN），1 = 阻断，2 = 命令用法错误。不要用退出码 0 宣称产品已经通过全部验收；CI 若不能接受 WARN，应自己消费 `--json`。

**可选浏览器复核：** 如果已经有经允许的 Playwright 和 Chromium，可用 `node scripts/browser-smoke.cjs`。若浏览器不在 Playwright 默认位置，用环境变量 `CHROMIUM_PATH` 指向已有可执行文件。脚本只打开本仓库的离线样例，检查 360/390/430px、点空/重复/完赛/重开和页面错误，不会下载浏览器。没有工具就按 [人工检查](references/release.md) 留证，不要记为通过。

## 作为 Agent Skill 使用
下载源码或独立技能 ZIP，解压为 `game-quality-gate/`，保持 `SKILL.md`、`scripts/`、`references/`、`templates/` 的相对位置。通过你所用宿主已有的本地 Skill 导入方式选择整个文件夹，或让助手直接读取 SKILL.md。仅支持单文件 Markdown 的工具可将它当流程参考，但需另取配套文件才能运行检查。试说：「给我的 H5 小游戏做一个点空、连续点、重开不残留的验收门槛。不要替我发布。」
标准结构见 [Agent Skills specification](https://agentskills.io/specification)。本包没有 DSH 宿主的 bundle/patch 生命周期，也不是一键上架插件。未实测的 Agent 宿主不承诺兼容。离线 npm 发布候选包暴露命令 `game-quality-gate <project> [--json]`；仓库本身不要求 npm 安装。

## English
An original Agent Skill and zero-dependency Node CLI for tap-first browser games. Reproduce an empty click, repeat tap, completion and restart against a build-matched trace. Validate local asset declarations and optionally distinguish six-axis collectible profiles. No account, upload or network needed. Run the three commands above from the source archive; the broken trace must exit 1 and the clean model trace exits 0 **with a manual-review warning**. A replay is not a screenshot, device test, physics engine or platform approval.

**License:** MIT for the original code, documents and sample in this repository. No external game assets, third-party skills, recordings or proprietary game code are included.
