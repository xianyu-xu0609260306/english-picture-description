# PictureSpeak English · 英语看图说话

一个面向英语学习者的**看图描述训练工具**。上传图片（或使用内置示例图），选择 CEFR 等级（A1 / A2 / B1 / B2），即可获得分级的英语描述、重点词汇、句型模板和看图问答，并支持英语朗读与文本导出。

> 项目定位：语言学习 / 英语口语与写作辅助 / 看图说话教学工具
> 在线网址：`https://<你的 GitHub 用户名>.github.io/english-picture-description/`

---

## 一、项目简介

“看图说话”是英语课堂和口语考试中常见的训练形式，学习者常遇到的问题是：

1. 看到图片不知道从何处说起；
2. 句子难度与自身水平不匹配，要么过于简单，要么超出能力范围；
3. 缺少重点词汇和句型的可复用清单；
4. 缺少标准发音示范与可保存的练习记录。

PictureSpeak English 针对以上痛点，提供两种工作模式：

- **离线句型模式（默认）**：无需任何配置和联网，根据填写的画面关键词，套用对应 CEFR 等级的句型模板，即时生成描述。适合课堂快速演示、无网络环境和教学初学者。
- **AI 视觉模式（可选）**：用户填入自己的 OpenAI 兼容视觉模型 API Key 后，浏览器直接把图片发送给模型，由模型真正“看懂”图片并生成描述、词汇、句型和问答。密钥只保存在用户本机浏览器，项目本身没有服务器。

整个项目是纯静态网站，可直接部署在 GitHub Pages 上。

---

## 二、功能介绍

| 功能 | 说明 |
| --- | --- |
| 图片上传 | 点击或拖拽上传 JPG / PNG / WEBP / GIF 图片，仅在浏览器本地读取 |
| 示例图库 | 内置 3 幅原创 SVG 场景图（公园、厨房、教室），开箱即用 |
| CEFR 分级 | A1 简单句 / A2 连接词 / B1 连贯段落 / B2 观点表达 |
| 描述重点选择 | 可勾选人物、地点、动作、物品、天气、时间，控制描述内容 |
| 离线句型生成 | 按等级自动套用句型模板，即时输出英文段落 |
| AI 看图描述 | 调用 OpenAI 兼容视觉接口，返回 JSON 格式的描述、词汇、句型、问答 |
| 重点词汇 | 展示单词 / 短语、词性、中文释义 |
| 句型模板 | 按等级给出可套用的英文句型 |
| 看图问答 | 提供 3 组 Q&A，可用于口语练习 |
| 语音朗读 | 使用浏览器 Web Speech API，支持常速与慢速英文朗读 |
| 复制与下载 | 一键复制描述文本，或下载为 .txt 文件 |
| 历史记录 | 最近 8 条生成记录保存在 localStorage，可随时回看 |
| 隐私安全 | 图片和 API Key 均不上传项目服务器（项目无服务器） |

---

## 三、运行说明

### 3.1 本地运行

项目不需要构建步骤。任选一种方式：

**方式 A：直接打开**

双击 `index.html` 用现代浏览器（Chrome / Edge / Firefox / Safari）打开即可使用离线句型模式。

**方式 B：使用本地服务器（推荐，可避免部分浏览器的文件访问限制）**

```bash
cd english-picture-description
python -m http.server 8000
```

然后访问：<http://localhost:8000>

### 3.2 启用 AI 视觉模式（可选）

1. 点击页面左侧的「AI 视觉 API 设置（可选）」展开配置；
2. 填写 API Base URL，例如 `https://api.openai.com/v1`（也可填其他 OpenAI 兼容服务）；
3. 填写 Model，例如 `gpt-4o-mini`；
4. 填写你的 API Key，点击「保存设置」；
5. 上传图片后点击「用 AI 看图描述」。

> 注意：API Key 保存在浏览器 localStorage 中，请勿在公共电脑上保存。
> 部分模型服务商不允许浏览器跨域直连，如遇 CORS 错误，请使用允许浏览器调用的中转服务或改用离线句型模式。

### 3.3 部署到 GitHub Pages

1. 在 GitHub 新建一个仓库，名称建议为 `english-picture-description`；
2. 将本目录所有文件上传到仓库根目录；
3. 进入仓库 **Settings → Pages**；
4. Source 选择 `Deploy from a branch`，Branch 选择 `main`，目录选择 `/ (root)`，保存；
5. 等待数分钟后访问 `https://<用户名>.github.io/english-picture-description/`。

仓库根目录的 `.nojekyll` 文件用于确保静态资源不被 Jekyll 处理。

---

## 四、代码文件说明

| 文件 | 作用 |
| --- | --- |
| `index.html` | 页面结构：图片选择区、参数设置区、结果展示区、说明区 |
| `styles.css` | 样式：响应式布局、卡片、按钮、标签页、配色 |
| `app.js` | 核心逻辑：示例数据、句型模板生成、AI 接口调用、朗读、复制下载、历史记录 |
| `assets/sample-park.svg` | 示例图：公园场景 |
| `assets/sample-kitchen.svg` | 示例图：厨房场景 |
| `assets/sample-classroom.svg` | 示例图：教室场景 |
| `.nojekyll` | GitHub Pages 静态文件标记 |
| `README.md` | 项目文档（本文件） |
| `LICENSE` | MIT 开源许可证 |

### 核心实现思路

`app.js` 中的 `buildOffline(level, data)` 根据所选 CEFR 等级拼装不同复杂度的英文句子；
`aiDescribe()` 把图片转为 data URL 后以 OpenAI Chat Completions 的多模态消息格式发送，并要求模型返回严格 JSON；
`renderResult()` 统一渲染描述、词汇、句型和问答，`speak()` 调用 Web Speech API 完成英文朗读。

---

## 五、网站网址

- GitHub Pages：<https://<你的 GitHub 用户名>.github.io/english-picture-description/>
- 本地预览：<http://localhost:8000>

---

## 六、许可证

MIT License，可自由使用、修改和分发。
