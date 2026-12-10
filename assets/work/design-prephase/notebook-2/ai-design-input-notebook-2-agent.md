# AI Design Input

> 供后续 Design Definition / AI 设计稿 / 交互 demo 使用。本文直接从原始材料沉淀设计生成输入，包含设计任务、页面要求、业务逻辑、状态规则、约束和开放问题。

## 1. Product Context

Notebook 2 是 Studio 中面向 Python notebook 和数据探索的任务类型，区别于 Spark / Presto 的单段 SQL。Notebook 2 支持多个 cell、Python 代码、markdown、raw 格式，并可保存每个 cell 的 output，用于形成可回看、可展示的数据探索报告。

本次需求是把 Notebook 2 原有 Studio Copilot 能力接入 Studio Agent：原 Copilot 入口会下掉，用户改为通过 Agent 自然语言完成数据探索、生成 cell、修改 cell、解释代码、修复报错和整理 notebook。

## 2. Target Users

- 目标用户：Studio 中使用 Notebook 2 的用户。
- 使用场景：数据探索、Python 分析、代码解释、报错修复、notebook 内容整理和报告输出。
- 核心任务：通过自然语言让 Agent 生成或修改 notebook，并在必要时运行 cell 得到 output。
- 权限和影响范围：材料中未提及。
- 现状补充：材料提到当前 Notebook 2 用户不多，很多用户不知道 Studio 上有 Notebook 2 入口。

## 3. Design Problem

Notebook 2 的 notebook 结构由多个 cell 和 output 组成，Agent 不能像 Spark / Presto 一样只处理一段代码。本次设计需要让用户能清楚控制 Agent 在哪个 cell 上工作、是否运行生成代码、如何查看和接受多 cell 修改，同时保留数据探索连续生成的效率。

## 4. Design Goals

1. 将原 Studio Copilot 能力整合到 Studio Agent 入口，并覆盖 Notebook 2 的核心 AI 场景。
2. 支持从 0 数据探索：用户上传 CSV / PDF / 图片并输入 prompt 后，Agent 生成多个 cell。
3. 支持“只生成代码”和“边生成边执行 output”两种执行路径，并让用户理解差异。
4. 支持用户通过系统编号、可选命名、当前选中、Add to chat、自然语言等方式指定 cell；首版不要求用户手动命名，但必须有系统级稳定标识。
5. 支持多 cell diff 展示、按 notebook / cell 粒度确认，以及 accept all。
6. 支持生成 cell、修改 cell、修复报错、解释代码、删除 / 移动 cell、添加说明和生成 summary。

## 5. Page / Module Requirements

### 新设计

- Agent 输入区执行设置
  - 承载“只生成代码，不执行”和“生成并执行 output”的选择。
  - 需要支持同一 section 或同类操作保持一致选择。
  - 具体入口形态未定，可在 input 下方或 setting 中承载。

- cell 指定与 Add to chat
  - cell 不以用户手动命名作为前置条件；系统需为每个 cell 提供稳定 ID 和展示编号。
  - 用户可选地为重要 cell 设置显示名；Agent 引用和 diff 标题优先展示用户命名，未命名时展示系统编号。
  - 支持用户把当前 cell 或选中内容加入 Agent 对话上下文。
  - 整个 cell Add to chat 时，默认可包含该 cell 的 output。
  - 输出局部选择不作为独立目标；output 跟随 cell。

- cell diff 确认
  - 展示 Agent 对 notebook 的新增 / 修改。
  - 以 notebook file 为上层分组，以 cell 为下层变更粒度。
  - 支持查看每个 cell 的修改内容、按 cell 接受、按 notebook 接受和 accept all。

### 现有页改造

- Notebook 2 notebook 页面
  - 原 Studio Copilot 入口切换为 Studio Agent 入口。
  - cell 区域需要支持更清楚的 cell 标识：系统编号作为兜底，用户命名作为增强。
  - 当前选中 cell 的状态需要可被 Agent 使用。
  - 可考虑小范围调整 cell 顶部 icon / 操作区，但首版不以重做 notebook 整体样式为目标。

- Agent 对话区域
  - 支持用户输入 Notebook 2 相关 prompt。
  - 支持展示 Agent todo / 长任务过程。
  - 不引导用户切换到 Plan mode；用户可中断后要求 Agent 重新生成计划。

### 现有页复用

- Studio Agent 现有对话能力。
- Studio 中已有多文件 diff / 变更确认样式，可作为 cell diff 的参考。
- Notebook 2 现有 cell、output、运行和保存能力。

### 未来扩展

- Ask mode：材料明确暂不考虑首版。
- Spark / Presto 是否复用自动执行设置：待确认。
- 更大范围的 notebook 样式重构：材料中仅说可讨论小改，大改不作为当前 focus。

## 6. User Flow

### 主流程：从 0 数据探索

1. 用户打开 Notebook 2 notebook。
2. 用户在 Agent 输入区上传 CSV / PDF / 图片，或引用已有 notebook 内容。
3. 用户输入自然语言 prompt，要求分析数据或探索数据。
4. 用户设置执行方式：
   - 只生成代码，不执行。
   - 边生成 cell 边执行 output。
5. Agent 生成多个 cell。
6. 如果开启执行，Agent 运行当前 cell，得到 output，再基于 output 生成下一段 cell。
7. 用户查看生成的 cell、output 和最终 notebook。
8. 用户可中断、继续追问、要求重生成或修改部分 cell。

### 分支流程：修改已有 cell

1. 用户通过当前选中、Add to chat、cell 系统编号 / 可选命名或自然语言描述指定目标 cell。
2. 用户输入修改要求。
3. Agent 生成变更。
4. 系统在 diff 中展示目标 notebook 下被修改的 cell。
5. 用户按 cell、按 notebook 或全部接受变更。

### 分支流程：解释代码 / 修复报错

1. 用户指定已有 cell 或报错 cell。
2. Agent 读取 cell 内容及其 output / error。
3. Agent 给出解释或生成修复修改。
4. 若涉及代码修改，进入 cell diff 确认。

### 分支流程：整理 notebook

1. 用户要求 Agent 删除 cell、移动 cell、添加说明或生成 summary。
2. Agent 定位相关 cell。
3. Agent 生成结构调整或 markdown 内容。
4. 用户在 diff 中确认变更。

## 7. Key States & Rules

- 未上传材料：用户可直接基于已有 notebook 发起生成、修改、解释或整理。
- 已上传 CSV / PDF / 图片：Agent 可基于上传材料生成分析 cell。
- 只生成代码：Agent 生成 cell 但不运行 output；后续 cell 可能无法基于真实 output 进一步校准。
- 边生成边执行：Agent 生成 cell 后运行，并使用 output 生成后续 cell。
- 上文未运行：后续 cell 可能因变量或上下文缺失而报错。
- 当前选中 cell：可作为 Agent 定位目标。
- 未命名 cell：仍可通过系统稳定 ID、展示编号、当前位置和内容摘要被 Agent 引用。
- 已命名 cell：Agent 引用、上下文 chip、diff 标题优先展示用户命名，并保留编号作为定位兜底。
- 多 cell 修改：diff 需要按 notebook / cell 分组展示。
- 多 notebook 修改：上层按 notebook file 分组，下层按 cell 分组。
- 同时修改 notebook 与其他文件：材料中提出需要考虑 file 维度，但最终展示规则待确认。
- Ask mode：首版不支持。

## 7A. Logic Model

### Core Objects

- Notebook 2：Studio 中支持 Python 和数据探索的任务类型；本次核心承载页面。
- Studio Agent：替代 Studio Copilot 的 AI 入口；本次需要接入 Notebook 2。
- Studio Copilot：现有 AI 能力入口，后续下线；包含 analyze data、explain code、generate code。
- Notebook file：一个 Notebook 2 文件，可包含多个 cell。
- cell：notebook 中的最小代码 / markdown / raw 单元；本次关键展示、定位和 diff 粒度。
- cell 标识：每个 cell 必须有系统级稳定 ID 和用户可见展示编号；用户可选设置显示名，但显示名不是首版引用能力的前置条件。
- output：cell 运行后的结果，跟随 cell 展示和保存；Add to chat 整个 cell 时可默认包含。
- todo：Agent 处理复杂任务时生成的任务列表；用于过程展示，不作为用户必须先审批的 Plan mode。
- diff：Agent 生成或修改 notebook 后的变更确认容器；需要展示 cell 级修改。
- 执行设置：用户决定 Agent 只生成代码，还是生成并执行 output 的设置。

### Object Relationships

- 列表 / 推荐项最小粒度：材料中未提及推荐列表；notebook 变更的最小展示和操作粒度是 cell。
- 一对多关系：一个 notebook file 包含多个 cell；一个 cell 可以对应一个 output；一次 Agent 操作可以修改多个 cell；一次 Agent 操作也可能涉及多个 notebook file。
- 分组 / 拆分规则：diff 上层按 file / notebook 分组，下层按 cell 展示变更；是否同时混排其他文件变更待确认。
- 创建 / 提交生效粒度：Agent 可新增多个 cell；用户可按 cell、按 notebook 或 accept all 接受变更。
- 隐藏 / 不再推荐 / 完成 / draft 生效粒度：材料中未提及。

### Recommendation / List Item Grain

- cell 是 notebook 中需要被识别、引用、修改、接受的最小粒度。
- diff 中每个 cell 需要展示 cell 显示名或系统编号、修改代码量和展开后的具体变更。
- 用户命名是可读性增强，不是定位前置；未命名 cell 使用系统编号和内容摘要兜底。
- 如果一个 Agent 回复新增多个 cell，材料倾向仍可使用统一 diff / 变更展示方式。

### Page / Container Map

| 页面 / 容器 | 类型 | 本次处理方式 | 承载内容 / 用户任务 |
|---|---|---|---|
| Notebook 2 notebook 页面 | 现有页改造 | 接入 Agent 并补充 cell 定位能力 | 查看 / 编辑 cell，运行 cell，查看 output，选中或引用 cell |
| Studio Agent 入口 | 现有页改造 | 替换 Studio Copilot 入口 | 用户用自然语言生成、修改、解释和整理 notebook |
| Agent 输入区执行设置 | 新设计 | 新增 Notebook 2 执行偏好 | 用户选择只生成代码或生成并执行 output |
| cell 标识区 | 新设计 / 现有页改造 | 提供系统编号、可选命名和选中状态 | 用户识别 cell，Agent 引用 cell，diff 标题定位 cell |
| cell 操作区 / Add to chat | 新设计 / 现有页改造 | 支持 cell 引用 | 用户把整个 cell 或选中代码加入对话上下文 |
| Agent todo 展示 | 现有页复用 / 改造 | 不切换 Plan mode | 展示复杂任务的任务链，用户可中断或追问 |
| cell diff 确认容器 | 新设计 / 复用现有 diff 模式 | 支持 notebook / cell 分组 | 用户查看、按粒度接受或全部接受变更 |
| Plan mode | 现有能力 | 本次不主动切换 | 材料中已明确不作为 Notebook 2 复杂任务的主要路径 |
| Ask mode | 未来扩展 | 首版不做 | 只回答问题、不修改 notebook |

### State / Action Grain

- 生成 cell：按 cell 生效，可一次生成多个 cell。
- 运行 cell：按 cell 生效；output 绑定对应 cell。
- 修改 cell：按 cell 生效；diff 以 cell 为变更单元。
- 删除 / 移动 cell：按 cell 生效。
- 添加说明 / 生成 summary：可能生成 markdown cell 或修改现有 cell，按 cell 生效。
- Add to chat 整个 cell：包含 cell 内容和该 cell output。
- Add to chat 选中代码：按用户选中的代码片段生效。
- cell 命名：用户可选设置或修改显示名；不改变系统稳定 ID，不影响 diff 和历史引用的底层定位。
- 自动执行偏好：具体是本次对话、当前 section、当前 notebook 还是全局设置，材料未最终拍板。
- accept all：接受当前 diff 范围内全部 notebook / cell 变更。

### Existing Surfaces To Reuse

- Studio Agent 对话区。
- Studio 复杂任务 todo 展示。
- Studio 多文件修改 diff 样式。
- Notebook 2 现有 cell 运行和 output 保存机制。

## 8. Content Requirements

- Agent 入口需明确替代 Copilot，不需要同时保留 Copilot。
- 执行设置需表达：
  - 只生成代码，不执行。
  - 生成并执行 output。
  - 是否保持同类操作的一致选择。
- cell 标识需表达：
  - 系统展示编号，例如 Cell 1 / Cell 2。
  - 用户可选显示名，例如 clean_orders；未命名时不阻塞引用。
  - Agent 引用 chip 中优先展示显示名，未命名时展示编号、类型和内容摘要。
  - 代码 / markdown / raw 类型如材料需要呈现。
  - 当前选中状态。
- cell 区域需表达：
  - 左侧 gutter：运行、选中、折叠或状态定位。
  - cell 顶部或右上角 toolbar：复制、移动、删除、更多操作、Add to chat / Ask Agent。
  - cell 内容区：代码 / markdown / raw 内容、line number 或必要的编辑状态。
  - cell 状态区：语言类型、运行状态、耗时、成功 / 失败状态。
  - output 区：结果、表格、日志、错误和 Inspect 等后续查看入口。
  - 可选命名后的 cell label：可参考 Hex 放在 cell 容器顶部边框处；未命名时不强行占用显著位置。
- Add to chat 需表达：
  - 加入的是整个 cell 还是选中代码。
  - 整个 cell 是否包含 output。
- diff 需表达：
  - notebook / file 名称。
  - cell 显示名或系统编号。
  - 每个 cell 修改代码量。
  - 展开后的具体变更。
  - cell 级接受、notebook 级接受、accept all。
- 数据探索过程需表达：
  - 已生成哪些 cell。
  - 哪些 cell 已执行并产生 output。
  - 发生报错时的状态和后续修复入口。

## 9. Interaction Principles

- 以 cell 为核心粒度组织定位、引用、修改和确认。
- cell 定位采用“系统稳定 ID + 展示编号 + 可选用户命名”的三层结构，避免把手动命名变成使用 Agent 的门槛。
- 当前选中 cell、Add to chat 和 @ 引用应生成同一种上下文 chip，降低用户理解成本。
- 对风险操作提供明确执行选择，避免用户误以为只生成代码但实际运行。
- 对连续数据探索保持顺畅，减少每一步都要用户手动 accept and run 的负担。
- 对复杂任务不强制切换 Plan mode；保留中断、追问和重生成路径。
- 对 diff 使用稳定分组层级，避免 notebook cell 和普通文件修改混在同一层级。
- 对 output 采用跟随 cell 的方式，减少局部 output 选择带来的不确定性。

## 10. Visual Direction

材料未提供品牌或视觉规范。界面应延续 Studio 的工作台气质：信息密度适中、结构清晰、以代码和 notebook 内容为主，避免将 AI 过程做成营销式展示。cell、output、todo 和 diff 的层级需要清楚，便于用户快速判断 Agent 正在改哪里、是否运行、哪些变更需要接受。

## 11. Benchmark References

本次已接入 notebook 类 AI 产品 Canvas Benchmark。调研范围限定为 notebook 类产品，重点参考 cell 区域结构、cell 引用 / 选中、自动执行 output、生成 cell 与 output 的连续流程，以及多 cell 变更展示；不调研通用 AI Agent、通用 BI / Dashboard、纯代码 IDE Agent 或非 notebook 形态的数据分析产品，除非其核心交互明确围绕 notebook cell 展开。

已补充 notebook cell 区域参考：Hex 是强容器 cell，cell name 可直接显示为 cell 容器顶部 label（如 Header、All Films Base），并在 Agent 语境中支持 specific cell 引用；Fabric 示例显示代码 cell 本体没有 cell name，主要由 section heading、左侧运行 / 折叠 gutter、line number、右上角 toolbar、语言类型、运行状态和 output tabs 组成；Deepnote 的参考点应覆盖 Agent 入口、SQL block、data table output 与 Agent changes：SQL block 把数据源选择、SQL 编辑和 dataframe 输出命名放在同一 block 内，Agent 修改态直接落在 notebook block 区域，右侧 Agent changes 列表可展示 Edited / Executed block 并完成变更；Databricks DS Agent 在 cell 区域内展示 Run suggested、cell title、语言 pill、inline diff、Accept / Reject，并在 Genie Code 侧栏列出 actions、Accept All / Reject All，文档说明 Agent 可生成 / 运行 notebook cells、读取 cell outputs，并在运行前请求审批。对 Notebook 2 的设计启示是：先定义 cell 区域结构，再决定命名层级；未命名 cell 也必须能通过系统编号、类型、状态、output、数据源 / dataframe 输出和 Agent chip 被定位；已命名 cell 可参考 Hex 显示在顶部边框处；Agent 侧栏 actions 与 cell 区域需要双向定位。

竞品 insight 尚未写入为已采纳设计指令。需先在 `02_design_reference_checklist.html` 中勾选采纳项，再将选中的参考写入本 AI Design Input。

## 12. Constraints

- 首版不支持 Ask mode。
- 原 Studio Copilot 入口会切换到 Studio Agent。
- Notebook 2 支持多 cell，而 Spark / Presto 是单段代码语境，不能直接复用同一交互粒度。
- cell 可能是代码、markdown 或 raw 格式。
- output 绑定 cell，且可随 notebook 保存。
- 边生成边执行会消耗资源，并可能运行风险代码。
- 若上文 cell 未运行，后续 cell 可能因缺少变量或上下文而报错。
- Python 支持、cell 定位、边生成边执行等能力仍需研发调研确认。
- 当前版本 focus 在 Agent 接入，notebook 整体样式大改可能不纳入首版。

## 13. Open Questions

1. 是否支持多 cell 选中？
2. 自动执行设置的生效范围是本次操作、当前 section、当前 notebook，还是用户级偏好？
3. 自动执行设置是否只面向 Notebook 2，还是未来需要扩展到 Spark / Presto？
4. 研发是否能在首版支持边生成边执行与 Python 运行适配？
5. diff 接受粒度是否确认支持 notebook 级和 cell 级两层？
6. 同时修改 notebook 与其他文件时，diff 是否使用统一 file 维度，再在 notebook 下展开 cell？
