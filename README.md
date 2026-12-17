# PROJECT FIRE · 零点战场

一款原创科幻第一人称 3D 战术训练游戏。使用原生 HTML、CSS、JavaScript 和 WebGL，无构建工具、无第三方 CDN，支持手机触控及 PWA 离线安装。

## 在线体验

[打开正式公开版](https://project-fire-arena.paddedraspberry8.chatgpt.site/)

## 本地运行

直接双击 `offline.html`，使用支持 WebGL 的现代浏览器打开即可离线游玩。它是包含完整代码的独立 HTML 文件，不依赖网络。手机文件预览器不一定支持 WebGL，建议在手机上使用 PWA。

开发时也可在本项目目录启动静态服务器：

```bash
python3 -m http.server 8765
```

访问 http://localhost:8765/。本地文件模式不能注册 Service Worker；安装 PWA 时请通过 localhost 或 HTTPS 访问。

## 功能

- 原创 3D 地图、可站立的箱体、碰撞及跳跃物理。
- 三档难度、机器人对战、双武器、弹药、换弹和命中计分。
- 雾幕、脉冲扫描、冲刺。
- 电脑键鼠及手机多点触控。
- PWA 桌面安装、离线缓存、设备本地战绩。

## 操作

| 功能 | 电脑 | 手机 |
| --- | --- | --- |
| 移动 | WASD | 摇杆 |
| 瞄准 | 鼠标/拖动 | 拖动视野 |
| 射击 | 左键 | 射击按钮 |
| 跳跃 | 空格 | 跳跃按钮 |
| 换弹 | R | 换弹按钮 |
| 武器 | 1 / 2 | 切换按钮 |
| 技能 | Q/E/F | 底部技能按钮 |
| 暂停 | Esc | 右上暂停按钮 |

## PWA 安装

使用 Safari（iPhone）或 Chrome（Android）访问部署后的 HTTPS 网站，选择添加到主屏幕。首次从桌面启动时保持联网，等待页面显示「离线游戏已就绪」。之后可断网进行单人游戏。

## 部署到 GitHub Pages

将本目录文件上传至公开 GitHub 仓库的根目录；在仓库的 Pages 设置中选择从主分支根目录部署。此版本的所有资源、manifest 和 Service Worker 都相对于应用目录解析，支持 GitHub Pages 的项目子路径。

每次发布修改时，请同步更新 `index.html` 中的资源版本及 `sw.js` 的 BUILD 和预缓存文件版本；否则旧 Service Worker 可能继续使用缓存。

## 文件结构

```
index.html               游戏页面
style.css                游戏界面与响应式样式
game.js                  WebGL、地图、机器人、技能与物理
pwa.js                   PWA 安装与持久化战绩
sw.js                    Service Worker
manifest.webmanifest     PWA 配置
icons/                   原创桌面图标
offline.html             可直接运行的单文件离线版
.nojekyll                GitHub Pages 静态部署配置
```

## 测试与贡献

核心交互、碰撞、离线缓存由模拟测试验证；不同浏览器与手机真机体验仍需要进一步测试。欢迎通过 Issues 报告问题或提出功能建议。

## 许可证

本项目使用 MIT 许可证；详见 LICENSE。
