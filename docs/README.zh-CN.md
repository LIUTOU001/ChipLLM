# ChipLLM 中文介绍

[返回英文首页](../README.md) · [更新日志](../CHANGELOG.md) · [验证报告](验证报告.md)

ChipLLM 是一个面向微电子、数字逻辑与 Verilog 教学场景的桌面端 HDL 智能实验台。它不是单一的代码生成器，而是把“写代码、查问题、做练习、跑仿真、看波形、问资料、看记录”串成一条完整学习链路，适合课程演示、实验课辅助、学生自学和项目答辩展示。

## 界面预览

| 首页工作台 | 分级题库 |
| --- | --- |
| ![ChipLLM 首页](assets/screenshots/home.png) | ![练习平台题库](assets/screenshots/practice-library.png) |

| 代码生成 | 代码诊断 |
| --- | --- |
| ![自然语言生成 Verilog](assets/screenshots/code-generator.png) | ![可综合性诊断](assets/screenshots/code-diagnosis.png) |

| 仿真与波形预览 |
| --- |
| ![实时仿真预览](assets/screenshots/waveform-preview.png) |

## 项目定位

传统 HDL 学习往往被拆成很多零散工具：编辑器负责写代码，编译器负责报错，仿真器负责波形，课程资料又散落在 PDF、PPT 或网页里。ChipLLM 的目标是把这些环节收束到一个更清晰的教学工作台中，让学生能围绕一个 Verilog 任务完成完整闭环：

1. 用自然语言描述需求；
2. 生成或补全 Verilog 代码与 testbench；
3. 检查代码是否存在不可综合或不规范写法；
4. 在题库中练习相同知识点；
5. 运行真实仿真并查看波形；
6. 结合课程资料继续追问概念；
7. 通过学习记录回看自己的练习轨迹。

## 核心功能

### 1. 自然语言生成 Verilog

在代码生成页输入需求，例如“设计一个带异步低电平复位和使能信号的 8 位计数器”，系统可以按模板组织 Verilog 模块、testbench 和解释说明。它更偏教学辅助，强调端口说明、硬件结构和可综合性，而不是只给一段孤立代码。

### 2. 可综合性诊断

代码诊断模块会检查常见 HDL 风险点，例如：

- `#delay` 延时控制；
- `initial` 初始化风险；
- 组合逻辑 latch 推断；
- 时序阻塞赋值；
- 多 `always` 驱动同一信号；
- 位宽截断或扩展问题；
- 不完整条件分支。

诊断结果会尽量用“课堂能讲清楚”的方式解释原因、风险和修改建议。

### 3. 分级练习平台

练习平台内置 24 道分级题目，按入门、基础、进阶等层级组织，并支持展开式题库浏览。题目覆盖组合逻辑、向量操作、时序逻辑、计数器、触发器、多路选择器、归约运算等常见 HDL 训练点。

每道题包含目标模块、代码编辑区、提交检查、仿真预览和波形/结果查看入口，适合课堂演示，也适合学生逐题训练。

### 4. 真实仿真与波形预览

项目集成 Icarus Verilog 运行链路，可以对题目内置 testbench 或用户提交代码进行编译、仿真和 VCD 波形解析。波形显示经过了教学化简处理，去掉重复层级信号，优先保留输入、输出和关键内部信号，让学生更容易关注时序变化本身。

### 5. 电路理解

电路理解模块会从 Verilog 代码中提取端口、寄存器、组合逻辑、时序块和状态机线索，帮助学生从代码回到硬件结构。这个模块适合用来讲解“代码为什么会综合成这样的电路”。

### 6. 知识问答与资料检索

知识问答模块支持内置资料和上传资料检索，可围绕课程概念、Verilog 语法、EDA 流程和常见错误进行问答。它的设计重点是服务课程材料，而不是泛泛聊天。

### 7. 学习记录

学习记录页会保存最近操作和练习轨迹，便于回看自己生成过什么、诊断过什么、在哪些题目上出现过问题。对于课程展示和实验报告整理也比较方便。

## 适合场景

- 数字逻辑与 Verilog 入门实验；
- 微电子相关课程的 HDL 辅助教学；
- 学生课后自学与题库练习；
- 教师课堂演示“代码—诊断—仿真—波形”的完整流程；
- 课程项目或人工智能导论类综合展示。

## 技术栈

- 前端：Vue 3 + Vite；
- 桌面端：Electron；
- 打包：Electron Builder + NSIS；
- 仿真：Icarus Verilog；
- 文档解析：PDF.js 资源；
- 智能能力：本地规则引擎 + 可选 DeepSeek API。

## 本地运行

安装依赖：

```cmd
npm.cmd install
```

启动开发版桌面应用：

```cmd
npm.cmd start
```

构建前端资源：

```cmd
npm.cmd run build
```

打包 Windows 安装包：

```cmd
npm.cmd run dist
```

打包结果会输出到 `release/` 目录。

## 验证命令

建议发布前执行：

```cmd
npm.cmd run build
npm.cmd run test:rules
npm.cmd run test:circuit
npm.cmd run test:evaluation
npm.cmd run test:knowledge
npm.cmd run test:history
npm.cmd run test:practice-waveform
```

这些检查覆盖规则诊断、电路解析、评测逻辑、知识库、学习记录以及题库波形参考数据。

## 目录说明

```text
project3.1/
├── electron/              Electron 主进程与预加载脚本
├── src/                   Vue 应用源码
│   ├── assets/            图片、图标和全局样式
│   ├── components/        复用组件
│   ├── services/          HDL 规则、题库、VCD、RAG、历史记录等逻辑
│   └── views/             页面视图
├── public/                静态资源
├── resources/             教学示例和应用图标
├── tools/                 Icarus Verilog 运行环境
├── scripts/test/          本地测试脚本
├── docs/                  中文文档、截图、报告和发布说明
├── CHANGELOG.md           更新日志
└── package.json           项目脚本、依赖和打包配置
```

## API Key 说明

不配置 API Key 时，项目仍然可以使用规则诊断、练习平台、本地仿真、波形解析、内置示例等功能。

如果需要 AI 生成、讲解和资料问答能力，可以在应用右下角设置面板中配置 DeepSeek API Key。密钥保存在 Electron 用户数据目录，不应提交到源码仓库。

## 开源协议

本项目使用 MIT License，详见 [LICENSE](../LICENSE)。
