---
name: game-quality-gate
description: 立项或验收 AI 辅助制作的点按类网页小游戏时，将一句手感反馈拆成可复现的反例、状态约束和小样验收；可使用无依赖本地 CLI 检查清单、资源与事件轨迹。Use for tap-first browser game prototypes, regression checks and evidence-backed release decisions.
license: MIT
compatibility: Workflow needs no network. Optional local CLI needs Node.js 18+. Browser/device checks require separately available tooling.
---

# Game Quality Gate

目标不是让每款游戏长得一样，而是让作者分清「跑通了」「看起来对」「摸起来对」。只做用户指定的阶段，沿用项目现有工具。

1. **先钉住体验。** 给出一句首击预期、一次应当无效的输入、玩家愿意再来一次的理由。从 [立项与机制](references/design.md) 选最多两个候选；不匹配就明确不用。涉及平台交付时先区分网页与目标容器，不默认获得审核许可。
2. **锁一小块。** 在 [物理与反馈](references/feel.md) 中选相关不变量。列出玩家可观察的错误、能区分修复与假修复的输入序列和回滚版本。只做一个对象/一块区域，不先重做全游戏。若正在修 bug，从用户说的最短失败路径开始。
3. **用证据验。** 若项目适配本工具的「逐个点亮或收集目标」模型，参照 [轨迹格式](references/contract.md) 和 `templates/game-spec.json`，生成绑定实际构建的轨迹。运行 `node <此技能目录>/scripts/check-project.mjs <游戏目录>`。不要执行陌生项目脚本来获取报告。不适配的物理堆叠、连续移动或多目标邻域游戏，不要硬塞此模型：保留其原生断言，按 [证据与平台检查](references/release.md) 实测；CLI 未覆盖的地方写未测。
4. **交回可判断的结果。** 使用 `templates/acceptance.md`：写出实际版本、失败动作→预期→观察→证据、待测项和回退点。只有证据与本次构建吻合才标通过。不要把报告中的 WARN 当作获准发布。代码、手感、平台三个结论分开写；不要代为上架、安装、收费或发帖。
