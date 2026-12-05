# Gemini Yemao 动态像素光标

[下载成品和离线预览](https://github.com/llyjpgt/Gemini-Yemao-Pixel-Cursors/releases/tag/v1.0.0)

根据 `Gemini yemao.jpg` 手绘的猫耳像素光标。造型保留参考图里的奶油金长发、浅粉耳廓、红瞳与右侧深色猫耳形发夹。每个状态有 8 帧循环，功能符号与点击热点固定，角色会眨眼或轻微起伏。

## 预览

打开 `preview.html`。可切换 32、48、64 px 和浅深色背景，暂停动画，点击卡片查看热点坐标。悬停时浏览器使用该尺寸的静态光标。

## Windows

解压后运行 `Windows/GeminiYemaoSetup.exe`，选择尺寸。首次应用会备份当前指针，之后可在安装器内还原。也可右键对应目录下的 `install_32x32.inf`、`install_48x48.inf` 或 `install_64x64.inf` 注册方案，然后在「鼠标属性 → 指针」选择 Gemini Yemao。每个尺寸同时提供 `.ani` 动画版和 `.cur` 静态版，可逐个浏览选用。

Windows 指针方案提供 17 个系统槽位。第 18 个「抓手拖拽」随包附带，适用于支持自定义光标的应用，也可手动分配到任一 Windows 槽位。

## macOS

安装 [Mousecape](https://github.com/alexzielenski/Mousecape/releases)。双击 `macOS_Mousecape` 下任意一档 `.cape` 导入，也可运行 `bash macOS_Mousecape/install_macos.command` 导入三档，再在 Mousecape 中选择方案应用。每档包含 1× 和 2× 图像。

## Linux

运行 `bash Linux_Xcursor/install_linux.sh`，再在桌面光标设置里选择 `GeminiYemao-Pixel` 和 32、48 或 64 px。手动设置 Xcursor 的环境可使用 `XCURSOR_THEME=GeminiYemao-Pixel` 和 `XCURSOR_SIZE=48`。移除前先切换到别的光标主题，再运行 `bash Linux_Xcursor/uninstall_linux.sh`。

## 原项目与本版构建

[Byumo/Gemini-Pixel-Cursors v1.0.0](https://github.com/Byumo/Gemini-Pixel-Cursors/releases/tag/v1.0.0) 的标签源码包含 WinForms 安装器、离线预览和 GIF，原生光标文件在 Release 附件内。本版沿用 18 种状态、三档尺寸、64 px 热点约定、Mousecape 标识符映射和 Windows 安装器的基本流程。重绘后的像素素材从 `src/art.mjs` 生成，输出为 Windows CUR/ANI、Linux Xcursor、macOS Mousecape 和离线预览。参考 JPG 保存在原有 Google Drive 文件中。上游许可证见 `LICENSE-upstream.txt`。

重建需要 Node.js 18+。在解压目录运行 `node src/build.mjs ./rebuilt ./payload`。在 Windows 上运行 `powershell -ExecutionPolicy Bypass -File src/build-windows.ps1 -PayloadDirectory ./payload -OutputExe ./rebuilt/Windows/GeminiYemaoSetup.exe` 编译安装器，需要系统自带的 .NET Framework 4.x C# 编译器和 `tar.exe`。
