# Linux 学习平台

一个可以在浏览器里直接敲命令学 Linux 与安全攻防的互动学习平台。

在线版：https://gdfshzh.github.io/linux-learning-platform/

## 功能

- 10 章 31 节课程：终端基础、文件操作、管道、权限、进程、VPS 运维、故障排查、安全攻防
- 模拟终端练习机：虚拟文件系统，支持 50+ 条常用命令、管道、重定向、脚本运行；浮动窗口可拖动/缩放/最大化，收起只留小按钮，大命令有模拟运行进度且可中断
- 17 个闯关场景：磁盘爆满、SSH 爆破、网站挂马、异常外连等真实排查链
- 安全攻防专区：MITRE ATT&CK 战术地图、OWASP Top 10、加固清单、入侵响应流程
- 每日挑战、成就徽章、错题本、命令手册、每课笔记
- 进度保存在浏览器 localStorage，大屏与移动端自适应

## 目录结构

```
index.html                  页面结构与脚本加载顺序（入口）
css/
  base.css                  基础样式：布局、组件与工具类
  theme.css                 主题变量：深色/浅色配色与终端主题
data/
  lessons.js                课程数据：10 章 31 节、任务与测验
  challenges.js             每日挑战与 17 个闯关场景数据
  manual.js                 成就徽章定义与命令手册数据
  security.js               安全专区数据：ATT&CK、OWASP、加固清单、靶场链接、入侵响应
js/
  vendor.js                 第三方运行时（React / ReactDOM / React Query 打包代码，勿手改）
  storage.js                进度存储：localStorage 读写（进度/笔记/错题）
  terminal.js               模拟终端引擎：虚拟文件系统、命令解析与执行、故障注入
  state.js                  应用状态辅助：终端持久化、任务判定、打卡与导航状态
  app.js                    应用入口组件：导航、全局状态与各页面装配
  main.js                   启动入口：挂载 React 应用
  ui/
    terminal-view.js        终端视图组件
    terminal-window.js      浮动终端窗口：拖动/缩放/最大化与大命令运行进度
    home.js                 首页/课程路线组件
    lesson.js               课程详情、任务、笔记与测验组件
    challenges.js           成就墙、挑战/闯关列表与错题本组件
    security.js             安全攻防专区页面组件
    cheatsheet.js           命令手册页面组件
    progress.js             进度页组件
backup/
  index.single.html.bak     重构前的单文件版本备份（不参与部署）
```

说明：各 JS 文件按 `index.html` 中的 script 顺序以普通脚本标签加载，共享全局作用域，
因此 GitHub Pages 静态托管和本地直接打开 `index.html`（file://）都能运行，无需构建工具。
代码由打包产物按模块拆分，变量名为打包后的短名；改内容优先改 `data/` 下的数据文件，
改终端行为看 `js/terminal.js`，改页面看 `js/ui/` 对应组件。

## 使用

直接打开 `index.html` 即可，或通过 GitHub Pages 访问在线版。
本地预览也可以起一个静态服务器：`python3 -m http.server 8000` 后打开 http://localhost:8000

## 授权边界

安全攻防内容全部在模拟靶场内练习，只用于学习原理与防御修复。请只对自己拥有的机器和授权靶场进行测试，不要攻击真实系统。

## 部署

把仓库推到 GitHub，在 Settings → Pages 中选择 main 分支根目录即可。
