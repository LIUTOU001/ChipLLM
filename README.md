# ChipLLM

## 🚀 Download / 下载安装

**Windows installer:** [download/ChipLLM-3.0-Windows-Setup.exe](download/ChipLLM-3.0-Windows-Setup.exe)

中文用户可以直接下载上面的安装包，双击安装即可。安装包较大，已通过 Git LFS 管理；如果 GitHub 文件页没有自动下载，请点击页面中的 **Download** 按钮。

[中文介绍](docs/README.zh-CN.md) · [Changelog](CHANGELOG.md) · [Validation Report](docs/验证报告.md)

ChipLLM is a desktop HDL learning assistant for microelectronics and digital logic courses. It brings Verilog generation, synthesizability diagnosis, graded practice, real simulation, waveform preview, course-material Q&A, and learning records into one classroom-friendly Electron application.

> 面向微电子教学的 HDL 智能实验台：把 Verilog 代码生成、可综合性诊断、真实仿真、波形预览和知识问答收束到一个清晰的桌面工作台。

## Screenshots

| Home | Practice Library |
| --- | --- |
| ![ChipLLM home](docs/assets/screenshots/home.png) | ![Practice library](docs/assets/screenshots/practice-library.png) |

| Code Generation | Code Diagnosis |
| --- | --- |
| ![Code generation](docs/assets/screenshots/code-generator.png) | ![Code diagnosis](docs/assets/screenshots/code-diagnosis.png) |

| Simulation Preview |
| --- |
| ![Simulation and waveform preview](docs/assets/screenshots/waveform-preview.png) |

## Highlights

- **HDL generation**: generate Verilog modules, testbenches, and teaching explanations from natural-language requirements.
- **Synthesizability diagnosis**: detect common HDL risks such as `#delay`, latch inference, multiple drivers, blocking assignments in sequential logic, width truncation, and incomplete combinational logic.
- **Practice platform**: 24 categorized Verilog exercises across beginner, basic, and advanced levels.
- **Real simulation**: bundled Icarus Verilog support for compile/run checks and VCD waveform preview.
- **Waveform viewer**: simplified waveform display with duplicate-signal filtering and bus-width-aware values.
- **Circuit understanding**: extract ports, registers, combinational logic, and FSM clues from Verilog.
- **RAG knowledge Q&A**: search built-in or uploaded course materials and answer with retrieved context.
- **Learning records**: preserve recent operations and generate review suggestions.
- **Desktop packaging**: Electron + NSIS Windows installer.

## Classroom Workflow

1. Generate a Verilog design from a natural-language requirement.
2. Diagnose synthesizability problems and explain the hardware risk.
3. Practice with graded HDL exercises.
4. Run real simulation and inspect waveform output.
5. Ask questions based on course notes or uploaded PDF/text materials.
6. Review learning records and common mistakes.

## Tech Stack

- Vue 3
- Vite
- Electron
- Electron Builder
- Icarus Verilog
- PDF.js resources
- Local rule engines + optional DeepSeek API integration

## Project Structure

```text
project3.1/
├── electron/              Electron main process and preload scripts
├── src/                   Vue frontend source code
│   ├── assets/            images, icons, global styles
│   ├── components/        reusable UI components
│   ├── services/          HDL rules, practice logic, VCD parser, RAG, history
│   └── views/             application pages
├── public/                static assets copied by Vite
├── resources/             bundled teaching examples and app icon
├── tools/                 bundled Icarus Verilog runtime files
├── scripts/test/          local validation scripts
├── docs/                  Chinese docs, reports, screenshots, release notes
├── CHANGELOG.md           detailed update history
└── package.json           scripts, dependencies, Electron Builder config
```

See [docs/工程结构说明.md](docs/工程结构说明.md) for the detailed engineering layout.

## Getting Started

Install dependencies:

```cmd
npm.cmd install
```

Start the Electron desktop app in development mode:

```cmd
npm.cmd start
```

Build frontend assets:

```cmd
npm.cmd run build
```

Create a Windows installer:

```cmd
npm.cmd run dist
```

The installer will be generated under `release/`.

## Validation

Recommended checks before release:

```cmd
npm.cmd run build
npm.cmd run test:rules
npm.cmd run test:circuit
npm.cmd run test:evaluation
npm.cmd run test:knowledge
npm.cmd run test:history
npm.cmd run test:practice-waveform
```

The practice waveform test validates the expanded 24-problem set and checks reference solutions with Icarus Verilog simulation.

## API Configuration

ChipLLM can run many local features without an API key: rule diagnosis, exercises, local simulation, waveform parsing, and built-in examples.

For AI generation and teaching-style explanations, open the settings panel in the desktop app and save a DeepSeek API key. The key is stored in the Electron user data directory, not in the source code.

## Documentation

- [中文介绍](docs/README.zh-CN.md): Chinese project overview and usage guide.
- [CHANGELOG.md](CHANGELOG.md): detailed update history.
- [docs/打包发布说明.md](docs/打包发布说明.md): packaging and release guide.
- [docs/工程结构说明.md](docs/工程结构说明.md): source layout and maintenance notes.
- [docs/验证报告.md](docs/验证报告.md): validation report.
- [docs/功能对照表.md](docs/功能对照表.md): course requirement mapping.
- [docs/THIRD_PARTY_NOTICES.md](docs/THIRD_PARTY_NOTICES.md): third-party notices.

## License

MIT License. See [LICENSE](LICENSE).
