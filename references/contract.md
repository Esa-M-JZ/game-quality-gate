# CLI contract · v1

**适用对象：一击确认一个目标，已经确认的目标不能重复计分。** 这不是任意物理引擎的通用测试。一次手指命中 1–7 粒、允许破损扣分、物品孵化或连续长按的系统，应使用自己的语义适配器，仅在符合此契约的子阶段使用本检查器。不要改游戏设定来让检查变绿。

`game-spec.json` 在项目根：`schema:1`、`build`（不可混用构建）、`title`、`entry`（相对 HTML 文件）、`platform:{id,inputs,offline}`、`assets`（相对本地资源清单）、`targets`（非空不重复字符串）、`trace`（相对 JSON 文件或 null）。`web` 接受 tap/keyboard/drag/hold/swipe 的非空子集；`tap-card` 是本工具的**产品约束配置**，只接受 ["tap"]，不是平台官方规范。路径使用 /，不要用绝对路径、百分号编码或盘符。文件可放子目录。若物料可控，优先不用远程 URL。
   
`cards` 可选：六个不重复轴名 `axes` 与 `records`；每张有唯一 `id`、非空 `tier`、六个 0–100 有限数 `values`。全体数值一样只警告，不能据此断言美术雷同；不检查评级算法、实际屏显或公平性。

轨迹外层 `{"schema":1,"build":"与清单完全相同","source":"model","steps":[...]}`。来源 model / browser / device 必须如实登记。每步为动作后的快照：
```json
{"t":120,"action":{"type":"tap","target":"a"},"state":{"ids":["a"],"complete":false,"pendingEffects":1}}
```
- t 为非负、单调不减的毫秒数；第一步 start 必须空。ids 表示已确认的唯一目标，pendingEffects 指未消除的表现任务数。
- tap.target 为 null 即点空，不改目标/效果；重复点已确认目标同理。合法新点只增加其 ID。settle 清理表现任务，不改目标。
- complete 与已确认目标达到总数等价。restart 清空目标、结算态和未消除效果；必须实际覆盖有进度之后的重开。
- 轨迹需覆盖点空、有效、重复、通关、重开。测试止于声明的状态字段。不要用手填「正确结果」冒充实际运行轨迹；须记录游戏正在使用的 reducer/状态接口。如不能导出，trace 写 null，用目测证据单独记录。
- 只扫描清单资源和 HTML 的若干字面 src/href、清单内 CSS 的 url()；**不会**解析所有 JS import/fetch、srcset、内联 CSS、动态资源、线上头部或真实缓存。DOM 事件坐标、级联输入、网络面板和真机触控另测。
- `--json` 输出 format、build、result 和 checks。FAIL 优先于 WARN。报告始终保留人工门槛，不会无条件放行。工具不执行被检游戏代码；单个文本证据最大 2 MiB、轨迹上限 10,000 步。报告不能证明文件未被编辑。
