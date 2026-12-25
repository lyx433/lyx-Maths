# 项目维护约定

## 桌面副本自动同步

- 主工作目录：`C:\Users\l\Documents\ChatGPT\lyx's Maths`
- 桌面副本：`C:\Users\l\Desktop\lyx's Maths`
- 每次修改站点文件（`index.html`、`manifest.webmanifest`、`sw.js`、`README.md`、`serve.ps1`、`assets/` 下的文件等）后，必须在结束任务前把最新文件同步到桌面副本。
- 同步后核对关键文件哈希一致，不能只口头说明已经同步。
- 修改启动脚本时必须同时同步到两个位置。
- 不要把 `AGENTS.md` 同步到桌面副本，不要删除桌面副本中的额外文件，也不要修改浏览器站点数据。
- 两个启动脚本本身也会在启动时执行同步；但助手完成更新时仍应立即主动同步一次。
