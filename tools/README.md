# ChipLLM 本地仿真工具目录

真实 Verilog 仿真功能会优先查找下面的工具：

```text
tools/iverilog/bin/iverilog.exe
tools/iverilog/bin/vvp.exe
```

也兼容你现在这种安装器直接解压后的结构：

```text
tools/bin/iverilog.exe
tools/bin/vvp.exe
```

使用方式：

1. 下载 Windows 版 Icarus Verilog。
2. 将安装目录放进 `tools`，或将安装后的 `bin` 目录复制到 `tools/iverilog/bin`。
3. 重新启动 ChipLLM Electron 桌面应用。
4. 在 `HDL 练习台` 中点击 `运行真实模拟`。

打包成安装包时，需要把 `tools/iverilog` 一起放入应用资源目录。这样用户安装 ChipLLM 时就会随应用携带 Icarus Verilog，不需要自己额外安装。

注意：Windows 版 Icarus Verilog 在中文路径下运行 `vvp.exe` 可能会报路径错误。ChipLLM 已做兼容处理：如果检测到工具所在路径包含中文，会自动复制一份到系统临时目录的纯英文路径再运行。
