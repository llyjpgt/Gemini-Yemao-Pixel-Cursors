# Gemini Yemao 精细插画版

[下载精细插画版](https://github.com/llyjpgt/Gemini-Yemao-Pixel-Cursors/releases/tag/illustrated-v1.0.0) · [原像素版](https://github.com/llyjpgt/Gemini-Yemao-Pixel-Cursors/releases/tag/v1.0.0)

与原像素版并行的主题。角色以 `Gemini yemao.jpg` 为参考，用内置 ImageGen 制作透明插画，保留奶油金长发、浅粉猫耳、玫红眼睛和右侧深色发夹。精细插画版和像素版拥有各自的安装目录、方案名和恢复备份，可同时安装并在系统中切换。

## 预览与规格

打开 `preview.html` 查看 18 种状态。每种状态包含 8 帧，提供 32、48、64 px。可切换浅色或深色背景，暂停动画，点击卡片显示热点坐标。功能标记和热点保持固定，人物轻微浮动和眨眼，繁忙与后台状态保留星环动效。鼠标悬停时浏览器试用静态光标。

两版的 Windows ANI/CUR 和 Linux Xcursor 使用相同的帧数、像素尺寸、动画节奏与像素格式。主题运行只需系统加载预先渲染好的光标帧。源插画和用于构建的渲染器随包提供，系统应用光标时只读取目标尺寸的光标文件。

## Windows

运行 `Windows/GeminiYemaoIllustratedSetup.exe`，选择所需尺寸。首次应用会备份当时正在使用的方案，之后可用安装器恢复。如安装器提示需要重新应用，在「鼠标属性 → 指针」选择 `Gemini Yemao Illustrated` 的对应尺寸并点击「应用」。也可右键使用尺寸目录下的 `.inf` 注册方案，或单独选用 `.ani` 动态光标和 `.cur` 静态光标。

Windows 指针方案有 17 个系统槽位，「抓手拖拽」作为第 18 个独立素材提供，可分配到已有槽位或供支持自定义光标的应用使用。

## macOS 与 Linux

- macOS 用 [Mousecape](https://github.com/alexzielenski/Mousecape/releases) 导入 `.cape` 并选择尺寸。各档含 1× 和 2× 图像，也可用 `bash macOS_Mousecape/install_macos.command` 导入三档。
- Linux 运行 `bash Linux_Xcursor/install_linux.sh`，在桌面设置里选 `GeminiYemao-Illustrated` 和尺寸。卸载前先切换到其他主题，再运行 `bash Linux_Xcursor/uninstall_linux.sh`。

## 源码与构建

`src/portrait.png` 是透明角色素材，`src/portrait-prompt.txt` 保存内置 ImageGen 的生成提示词。生成器复用像素版的角色映射、动画节奏、热点和各平台包装方式。上游项目为 [Byumo/Gemini-Pixel-Cursors v1.0.0](https://github.com/Byumo/Gemini-Pixel-Cursors/releases/tag/v1.0.0)，沿用代码的许可见 `LICENSE-upstream.txt`。

使用 Node.js 18+，在解压目录执行 `npm ci --prefix src`，然后运行 `node src/build.mjs ./rebuilt ./payload` 生成原生光标。在 Windows 上运行 `powershell -ExecutionPolicy Bypass -File src/build-windows.ps1 -PayloadDirectory ./payload -OutputExe ./rebuilt/Windows/GeminiYemaoIllustratedSetup.exe` 构建图形安装器。
