@echo off
chcp 65001 >nul
title ChipLLM
cd /d "%~dp0"

echo/
echo   ChipLLM - HDL 教学辅助系统
echo   ---------------------------
echo/

node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo   【X】Node.js 未安装, 请先安装 Node.js 18+
    echo       https://nodejs.org/
    pause
    exit /b 1
)
echo   [1/4] [■■■■■■■■■■] ^| OK  Node.js 已就绪

if not exist "node_modules" (
    echo   [2/4] 依赖安装中, 首次运行需约 1-3 分钟...
    set ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/
    call npm.cmd install >nul 2>&1
    if %errorlevel% neq 0 (
        echo   [2/4] 【X】依赖安装失败, 请检查网络后重试
        pause
        exit /b 1
    )
)
echo   [2/4] [■■■■■■■■■■] ^| OK  依赖已就绪

if not exist "dist\index.html" (
    echo   [3/4] 构建前端文件中...
    call npm.cmd run build >nul 2>&1
)
echo   [3/4] [■■■■■■■■■■] ^| OK  前端已构建

echo   [4/4] [■■■■■■■■■■] ^| OK  桌面应用启动中
echo/

set CHIPLLM_USE_DIST=1
if exist "node_modules\electron\dist\electron.exe" (
    start "" /B ".\node_modules\.bin\electron.cmd" . >nul 2>&1
) else (
    start "" /B npm.cmd run dev -- --host 127.0.0.1 >nul 2>&1
    timeout /t 3 /nobreak >nul
    start "" http://localhost:5173/
)
