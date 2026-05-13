# 爆款主图 AI 工作台（ChatGPT App / MCP 版）

这是第一版要上传到 GitHub 仓库的项目文件。

它的目标是：在 ChatGPT 里面打开一个像网站一样的「主图作图工作台」，用于：

- 商品主图
- 竞品一比一模仿
- 竞品元素创新
- 单图精修
- 模特生成
- 元素生成
- 历史经验

> 注意：这是 ChatGPT App / MCP 工作台的第一版。它已经包含界面、表单、工具定义、竞品分析和作图简报生成。真实图片生成/图生图/局部重绘后续可以在 MCP 工具里接 OpenAI 图像 API。

---

## 一、你要上传到 GitHub 的内容

把整个文件夹上传到 GitHub 仓库：

```txt
baokuan-main-image-ai/
├─ app/
│  ├─ page.tsx
│  └─ [transport]/route.ts
├─ lib/
│  └─ workflows.ts
├─ package.json
├─ tsconfig.json
├─ next.config.mjs
├─ next-env.d.ts
├─ .gitignore
└─ README.md
```

---

## 二、免费部署到 Vercel

### 1. 创建 GitHub 仓库

1. 打开 https://github.com
2. 点击 New repository
3. 仓库名建议：`baokuan-main-image-ai`
4. 创建仓库
5. 点击 Upload files
6. 把本文件夹里的所有文件拖进去
7. 点击 Commit changes

### 2. 用 Vercel 部署

1. 打开 https://vercel.com
2. 用 GitHub 登录
3. 点击 Add New Project
4. 选择 `baokuan-main-image-ai`
5. Framework 选择 Next.js（通常会自动识别）
6. 点击 Deploy

部署完成后，你会得到一个地址，比如：

```txt
https://baokuan-main-image-ai.vercel.app
```

你的 MCP 地址就是：

```txt
https://baokuan-main-image-ai.vercel.app/mcp
```

---

## 三、连接到 ChatGPT

你已经打开 Developer mode 后：

1. 打开 ChatGPT Settings
2. Apps & Connectors
3. Create / 创建
4. 填写：

```txt
Name:
爆款主图 AI 工作台

Description:
成人用品电商主图 AI 作图工作台，支持竞品模仿、元素创新、单图精修、模特生成和历史经验复用。

MCP Server URL:
https://你的-vercel-地址.vercel.app/mcp

Authentication:
No authentication
```

创建成功后，在聊天里说：

```txt
打开爆款主图 AI 工作台
```

ChatGPT 应该会调用 `open_main_image_workbench` 工具并显示内嵌工作台。

---

## 四、当前包含的 MCP 工具

### 1. `open_main_image_workbench`

打开主图作图工作台。

### 2. `analyze_main_image_task`

根据你在工作台里选择的模式、平台、产品类型、保留项、变化项、风险等级和需求描述，生成：

- 竞品吸引点
- 可模仿点
- 风险点
- 超越建议
- 作图简报
- 候选方案评分

### 3. `refine_single_image_task`

对选中方案生成单图精修方案，比如：

- 保留构图，模特更妩媚一点
- 字体更粗，文案改成暖金色
- 产品再放大一点，不要变形

---

## 五、关于真实 AI 出图

这一版先把 ChatGPT 内嵌工作台跑起来。

真实图片生成需要下一步在 `app/[transport]/route.ts` 的工具里接入图像生成/图生图/局部重绘接口。建议等工作台在 ChatGPT 中能正常打开后再接，避免一次性排查太多问题。

---

## 六、如果 ChatGPT 里打不开

优先检查：

1. Vercel 部署是否成功
2. 访问 `https://你的域名.vercel.app` 是否能看到说明页
3. Connector URL 是否填的是 `https://你的域名.vercel.app/mcp`
4. ChatGPT Developer mode 是否开启
5. Connector 是否选择 No authentication

如果还不行，把报错截图发给我。
