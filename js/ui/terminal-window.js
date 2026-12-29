/* 浮动终端窗口：拖动/缩放/最大化、收起小按钮的几何与持久化，
   以及大命令的模拟运行进度（window.__termDockStyle / window.__termProfile）。
   说明：由公开版单文件拆出；须在 js/main.js 挂载应用前加载，
   各文件按 index.html 中 script 顺序加载，共享全局作用域。 */
/* Floating terminal window: geometry, drag/resize, and simulated run time
       for heavy commands. The app bundle calls window.__termDockStyle() for the
       dock position and window.__termProfile(cmd) before executing a command. */
    (function () {
      var KEY = "linux-xue-xi-terminal-window-v1";
      function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
      function loadGeom() {
        try { var g = JSON.parse(localStorage.getItem(KEY) || "null");
          if (g && isFinite(g.left) && isFinite(g.top) && isFinite(g.width) && isFinite(g.height)) return g;
        } catch (e) {}
        return null;
      }
      function saveGeom(g, prev) {
        try {
          var old = loadGeom() || {};
          var out = { left: Math.round(g.left), top: Math.round(g.top),
                      width: Math.round(g.width), height: Math.round(g.height) };
          var p = prev !== undefined ? prev : old.prev;
          if (p) out.prev = p;
          localStorage.setItem(KEY, JSON.stringify(out));
        } catch (e) {}
      }
      function clampGeom(g) {
        var vw = window.innerWidth, vh = window.innerHeight;
        var width = clamp(g.width, Math.min(280, vw - 16), Math.max(240, vw - 16));
        var height = clamp(g.height, Math.min(220, vh - 16), Math.max(200, vh - 16));
        return { width: width, height: height,
                 left: clamp(g.left, 8, Math.max(8, vw - width - 8)),
                 top: clamp(g.top, 8, Math.max(8, vh - height - 8)) };
      }
      function defaultGeom() {
        var vw = window.innerWidth, vh = window.innerHeight;
        var width = Math.min(580, vw - 24);
        var height = Math.min(vw < 640 ? 460 : 500, Math.round(vh * 0.62));
        var margin = vw < 1024 ? 12 : 24;
        var bottom = vw < 1024 ? 92 : 24;
        return clampGeom({ width: width, height: height,
                           left: vw - width - margin, top: vh - height - bottom });
      }
      window.__termDockStyle = function () {
        var g = clampGeom(loadGeom() || defaultGeom());
        return { left: g.left, top: g.top, width: g.width, height: g.height };
      };
      function applyGeom(el, g) {
        el.style.left = g.left + "px"; el.style.top = g.top + "px";
        el.style.width = g.width + "px"; el.style.height = g.height + "px";
      }
      function rectGeom(el) {
        var r = el.getBoundingClientRect();
        return { left: r.left, top: r.top, width: r.width, height: r.height };
      }

      /* Drag by title bar, resize by edges/corners (mouse + touch via Pointer Events). */
      document.addEventListener("pointerdown", function (ev) {
        var resizeEl = ev.target.closest ? ev.target.closest("[data-term-resize]") : null;
        var handle = ev.target.closest ? ev.target.closest(".term-drag-handle") : null;
        var wrap = ev.target.closest ? ev.target.closest('[data-term-dock="open"]') : null;
        if (!wrap || (!resizeEl && !handle)) return;
        if (!resizeEl && ev.target.closest("button, input, a")) return;
        ev.preventDefault();
        var dir = resizeEl ? resizeEl.getAttribute("data-term-resize") : null;
        var start = rectGeom(wrap), sx = ev.clientX, sy = ev.clientY;
        function move(e) {
          var dx = e.clientX - sx, dy = e.clientY - sy, g, vw = window.innerWidth, vh = window.innerHeight;
          if (!dir) {
            g = clampGeom({ left: start.left + dx, top: start.top + dy,
                            width: start.width, height: start.height });
          } else {
            g = { left: start.left, top: start.top, width: start.width, height: start.height };
            if (dir.indexOf("e") >= 0) g.width = clamp(start.width + dx, 280, vw - 8 - start.left);
            if (dir.indexOf("s") >= 0) g.height = clamp(start.height + dy, 220, vh - 8 - start.top);
            if (dir.indexOf("w") >= 0) {
              g.left = clamp(start.left + dx, 8, start.left + start.width - 280);
              g.width = start.left + start.width - g.left;
            }
            if (dir.indexOf("n") >= 0) {
              g.top = clamp(start.top + dy, 8, start.top + start.height - 220);
              g.height = start.top + start.height - g.top;
            }
          }
          applyGeom(wrap, g);
        }
        function up() {
          document.removeEventListener("pointermove", move);
          document.removeEventListener("pointerup", up);
          document.removeEventListener("pointercancel", up);
          saveGeom(rectGeom(wrap));
        }
        document.addEventListener("pointermove", move);
        document.addEventListener("pointerup", up);
        document.addEventListener("pointercancel", up);
      });

      /* Double-click title bar: maximize / restore. */
      document.addEventListener("dblclick", function (ev) {
        var handle = ev.target.closest ? ev.target.closest(".term-drag-handle") : null;
        var wrap = ev.target.closest ? ev.target.closest('[data-term-dock="open"]') : null;
        if (!handle || !wrap || ev.target.closest("button, input, a")) return;
        var cur = rectGeom(wrap), vw = window.innerWidth, vh = window.innerHeight;
        var saved = loadGeom() || {};
        if (cur.width >= vw - 24 && cur.height >= vh - 24 && saved.prev) {
          var g = clampGeom(saved.prev); applyGeom(wrap, g); saveGeom(g, null);
        } else {
          var max = { left: 8, top: 8, width: vw - 16, height: vh - 16 };
          applyGeom(wrap, max); saveGeom(max, cur);
        }
      });

      window.addEventListener("resize", function () {
        var wrap = document.querySelector('[data-term-dock="open"]');
        if (wrap) { var g = clampGeom(rectGeom(wrap)); applyGeom(wrap, g); saveGeom(g); }
      });

      /* Simulated run time for heavy commands. Returns staged progress lines;
         small commands return null and execute instantly. */
      var FRAMES = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧"];
      function bar(pct) {
        var n = Math.round(pct / 10), s = "";
        for (var i = 0; i < 10; i++) s += i < n ? "█" : "░";
        return "[" + s + "] " + pct + "%";
      }
      function mk(steps, interval) {
        return { interval: interval || 560,
                 steps: steps.map(function (s, i) { return FRAMES[i % FRAMES.length] + " " + s; }) };
      }
      window.__termProfile = function (raw) {
        var seg = String(raw || "").split(/&&|\|\||;|\|/)[0].trim();
        if (!seg || seg.charAt(0) === "#") return null;
        var toks = seg.split(/\s+/).map(function (x) { return x.replace(/^['"]|['"]$/g, ""); });
        var sudo = false;
        if (toks[0] === "sudo") { sudo = true; toks = toks.slice(1); }
        if (!toks.length) return null;
        var name = toks[0].split("/").pop(), args = toks.slice(1);
        var plain = args.filter(function (a) { return a.charAt(0) !== "-"; });
        switch (name) {
          case "apt": case "apt-get": {
            if (args[0] === "update")
              return mk(["正在连接软件源 deb.debian.org …",
                         "正在下载软件包索引 " + bar(45),
                         "正在读取软件包列表 " + bar(90)], 550);
            if ((args[0] === "install" || args[0] === "upgrade") && sudo && plain[1]) {
              var pkg = plain[1];
              return mk(["正在读取软件包列表 …",
                         "正在下载 " + pkg + " " + bar(30),
                         "正在下载 " + pkg + " " + bar(72),
                         "正在解包 " + pkg + " …",
                         "正在设置 " + pkg + "（处理触发器）…"], 560);
            }
            return null;
          }
          case "systemctl": {
            var verb = plain[0], svc = plain[1];
            if (!sudo || !svc || ["start", "stop", "restart", "reload"].indexOf(verb) < 0) return null;
            if (verb === "restart")
              return mk(["正在停止 " + svc + ".service …",
                         "正在启动 " + svc + ".service …",
                         "等待 " + svc + " 就绪 …"], 550);
            if (verb === "start")
              return mk(["正在启动 " + svc + ".service …", "等待 " + svc + " 就绪 …"], 600);
            if (verb === "stop")
              return mk(["正在停止 " + svc + ".service …", "确认 " + svc + " 已停止 …"], 550);
            return mk(["正在重新加载 " + svc + " 配置 …", "等待 " + svc + " 就绪 …"], 550);
          }
          case "tar": {
            var mode = (args[0] || "").replace(/^-/, "");
            if (mode.indexOf("f") < 0) return null;
            if (mode.indexOf("c") >= 0)
              return mk(["正在扫描要打包的文件 …",
                         "正在压缩 " + bar(35), "正在压缩 " + bar(78),
                         "正在写入归档文件 …"], 500);
            if (mode.indexOf("x") >= 0)
              return mk(["正在读取归档文件 …",
                         "正在解包 " + bar(40), "正在解包 " + bar(85),
                         "正在还原文件权限 …"], 500);
            if (mode.indexOf("t") >= 0) return mk(["正在读取归档目录 …"], 600);
            return null;
          }
          case "nmap": {
            var target = plain[plain.length - 1];
            if (!target || (target.indexOf(".") >= 0 && target !== "127.0.0.1")) return null;
            return mk(["正在探测主机存活 …", "正在扫描常用端口 …",
                       "正在识别服务版本 …", "正在整理扫描结果 …"], 580);
          }
          case "ping": {
            var host = plain[plain.length - 1];
            if (!host) return null;
            var ci = args.indexOf("-c"), count = 4;
            if (ci >= 0) count = Math.min(6, parseInt(args[ci + 1], 10) || 4);
            var steps = [];
            for (var i = 1; i <= count; i++)
              steps.push("发送 ICMP 探测包 " + i + "/" + count + " → " + host + " …");
            return mk(steps, 430);
          }
          case "tcpdump":
            return mk(["正在监听 eth0 …（Ctrl+C 停止抓包）",
                       "抓包中 … 已捕获 12 个包", "抓包中 … 已捕获 38 个包",
                       "抓包中 … 已捕获 64 个包"], 620);
          case "wget": {
            if (!plain.length) return null;
            return mk(["正在连接服务器 …",
                       "正在下载 " + bar(28), "正在下载 " + bar(64),
                       "正在下载 " + bar(92)], 540);
          }
          case "curl": {
            var url = plain[plain.length - 1] || "";
            if (!url || /localhost|127\.0\.0\.1/.test(url)) return null;
            return mk(["正在解析域名并建立连接 …", "等待服务器响应 …"], 520);
          }
          case "dig": case "nslookup": {
            var h = plain[plain.length - 1];
            return h ? mk(["正在向 DNS 服务器查询 " + h + " …"], 560) : null;
          }
          case "ssh": {
            var sh = plain[plain.length - 1];
            return sh ? mk(["正在连接 " + sh + ":22 …", "正在协商加密算法 …",
                            "正在认证 …"], 540) : null;
          }
          case "openssl":
            return args[0] === "s_client"
              ? mk(["正在建立 TLS 连接 …", "正在校验证书链 …"], 540) : null;
          case "certbot":
            return (args[0] === "renew" && sudo)
              ? mk(["正在验证域名所有权 …", "正在向 CA 申请新证书 …",
                    "正在下载新证书 …", "正在保存到 /etc/letsencrypt …"], 600) : null;
          case "ssh-keygen":
            return mk(["正在生成 ed25519 密钥对 …", "正在写入 ~/.ssh …"], 560);
          case "bash": case "sh": {
            var script = plain[0] || "";
            if (!/\.sh$/.test(script)) return null;
            if (/backup/.test(script))
              return mk(["正在打包网站文件 …", "正在写入备份归档 …",
                         "正在记录备份日志 …"], 560);
            return mk(["正在执行 " + script + " …", "处理中 " + bar(50), "正在收尾 …"], 560);
          }
          case "find": {
            var path = plain[0] || "";
            return (path.charAt(0) === "/" && path.indexOf("/home") !== 0)
              ? mk(["正在扫描 " + path + " …", "正在继续扫描子目录 …",
                    "正在整理结果 …"], 560) : null;
          }
          case "tree": {
            var tp = plain[0] || "";
            return tp.charAt(0) === "/" && tp.indexOf("/home") !== 0
              ? mk(["正在扫描 " + tp + " 的目录结构 …", "正在整理结果 …"], 540) : null;
          }
          case "grep": {
            var rec = args.some(function (a) { return /^-[a-zA-Z]*[rR]/.test(a); });
            return rec ? mk(["正在递归扫描文件 …", "正在逐行匹配 …"], 560) : null;
          }
          case "du": {
            var dp = plain[plain.length - 1] || "";
            return dp.charAt(0) === "/"
              ? mk(["正在统计目录占用 …", "正在汇总大小 …"], 560) : null;
          }
          case "mysql":
            return mk(["正在连接 MySQL 127.0.0.1:3306 …"], 700);
          case "ufw":
            return (sudo && ["allow", "deny", "delete", "enable", "disable"].indexOf(args[0]) >= 0)
              ? mk(["正在更新防火墙规则 …"], 560) : null;
          case "fail2ban-client":
            return args[0] === "set" ? mk(["正在更新 fail2ban 封禁列表 …"], 560) : null;
          case "nginx":
            return (sudo && args.indexOf("reload") >= 0)
              ? mk(["正在重新加载 nginx 配置 …"], 560) : null;
          case "chmod":
            return args.some(function (a) { return /^-[a-zA-Z]*R/.test(a); })
              ? mk(["正在递归修改权限 …"], 500) : null;
          case "cp":
            return args.some(function (a) { return /^-[a-zA-Z]*r/i.test(a); })
              ? mk(["正在复制 " + bar(40), "正在复制 " + bar(85)], 520) : null;
          case "sha256sum":
            return plain.length ? mk(["正在计算校验和 …"], 500) : null;
          default:
            if (/\.sh$/.test(name))
              return mk(["正在执行 " + name + " …", "处理中 " + bar(50), "正在收尾 …"], 560);
            return null;
        }
      };
    })();
