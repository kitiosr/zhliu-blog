# zhliu's AI Blog

这是一个基于 Hugo 和 PaperMod 主题的静态博客。代码推送到 GitHub 后，由 Cloudflare Pages 自动构建并发布到 `https://zhliu.com/`。

## 常用入口

- 线上博客：`https://zhliu.com/`
- 可视化后台：`https://app.pagescms.org`
- GitHub 仓库：`https://github.com/kitiosr/zhliu-blog`
- 本地目录：`/Users/lz/Projects/zhliu-blog`

## 内容目录

- 博客文章：`content/posts/`
- 关于页：`content/about.md`
- 站点配置：`hugo.yaml`
- Pages CMS 配置：`.pages.yml`
- 图片目录：`static/images/`
- Hugo 构建产物：`public/`

不要手动修改 `public/`，它是 Hugo 构建生成的目录。

## 可视化后台写文章

1. 打开 `https://app.pagescms.org`。
2. 使用 GitHub 登录。
3. 选择 `kitiosr/zhliu-blog` 仓库和 `main` 分支。
4. 进入 `博客文章`。
5. 新建或编辑文章。
6. 填写标题、摘要、发布时间、首页主题、标签、分类、封面图和正文。
7. `草稿` 关闭表示正式发布。
8. 保存后 Pages CMS 会自动提交到 GitHub。
9. Cloudflare Pages 检测到 GitHub 更新后自动发布。

文章摘要字段是 `summary`，用于控制文章列表和 SEO 摘要。建议控制在 80 到 160 个中文字符内。

### 首页主题与排序

每篇文章用 `topics` 选择一个主题，分别是 `llm`、`agent`、`multi-agent`、`ai-coding`、`mcp-skills`、`rag`、`ai-infra` 和 `frontier`。专题介绍放在 `content/topics/<主题>/_index.md`。没选主题的公开文章仍可在索引和搜索找到。

七个栏目入口定义在 `data/columns.yaml`，正文分别放在 `content/{knowledge,models,lab,skills,resources,notes,papers}.md`。

旧文章保留为草稿，只在执行 `hugo server -D` 时可见。恢复前建议先重写内容、选择新主题，再关闭草稿。

首页和主题页按日期倒序排列。同一天发布多篇时，可用 `indexOrder` 调整顺序，数字越小越靠前，未填的排在当天末尾。每篇文章都显示完整日期，标题开头的两位数字和空格会被提取为系列编号。

首页文案在「设置 → 站点设置 → 主题参数 → 首页文案」维护。样式和模板覆盖放在 `assets/css/extended/` 与 `layouts/`，无需修改 PaperMod 子模块。

### 维护工程练习

在 `data/exercises.yaml` 里复制一道题，修改 `topic`、题目和情境。首页按文件顺序展示练习，专题页只展示与当前专题匹配的题目。调整顺序就能更换首页首题。

每个选项填写 `label` 和对应的解析 `reason`，给推荐选项加上 `preferred: true`。`reading` 填 Hugo 内容路径，例如 `/knowledge`，`link` 填读者看到的链接文字。答案只在当前页面显示，不上传或保存。

## 图片使用

后台上传图片时会保存到：

```text
static/images/
```

文章图片建议放到：

```text
static/images/posts/
```

页面图片建议放到：

```text
static/images/pages/
```

Markdown 中可以这样引用：

```markdown
![图片说明](/images/posts/example.png)
```

建议图片文件名使用英文、小写和短横线，例如 `spring-cache-flow.webp`。

## 本地预览

```bash
cd /Users/lz/Projects/zhliu-blog
hugo server -D
```

浏览器打开：

```text
http://localhost:1313
```

`-D` 表示本地预览时包含草稿文章。

## 本地新建文章

```bash
cd /Users/lz/Projects/zhliu-blog
hugo new posts/my-new-post.md
```

新文章会生成到：

```text
content/posts/my-new-post.md
```

发布前确认 front matter：

```yaml
title: "文章标题"
topics: agent
summary: "文章摘要"
date: 2026-07-03T10:00:00+08:00
draft: false
```

`draft: true` 是草稿，正式发布需要改成 `draft: false`。

## 本地构建检查

```bash
cd /Users/lz/Projects/zhliu-blog
hugo --minify
```

如果构建成功，再提交推送。

## 提交发布

```bash
cd /Users/lz/Projects/zhliu-blog

git status
git add content .pages.yml hugo.yaml static archetypes README.md
git commit -m "Update blog"
git push origin main
```

推送后 Cloudflare Pages 会自动构建发布。

## 回滚错误发布

先查看提交记录：

```bash
cd /Users/lz/Projects/zhliu-blog
git log --oneline -5
```

回滚某一次错误提交：

```bash
cd /Users/lz/Projects/zhliu-blog
git revert <commit_id>
git push origin main
```

不要使用 `git reset --hard` 或强制推送，除非明确知道影响范围。

## 常见问题

### 后台保存后网站没变化

先等 Cloudflare Pages 构建完成。静态站发布通常需要几十秒到几分钟。

### 文章没有发布

检查文章 front matter：

```yaml
draft: false
```

如果是 `draft: true`，正式站点不会发布。

### 图片不显示

确认图片在 `static/images/` 下，并且文章中使用 `/images/...` 这种路径。

### 站点构建失败

本地先执行：

```bash
cd /Users/lz/Projects/zhliu-blog
hugo --minify
```

根据报错定位对应的 Markdown、YAML 或配置问题。
