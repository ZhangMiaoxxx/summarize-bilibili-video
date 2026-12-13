**中文** | [English](README.en.md)

# summarize-bilibili-video

把 B 站视频变成文字稿和总结，不用看视频。

给一个 B 站链接或 BV 号，脚本会取出音频流，交给一个公开的语音识别服务转写，然后由 AI 总结。全程**免登录、不装依赖、不往本地磁盘写文件**。

## 特点

- 免登录：B 站字幕和官方 AI 总结都要登录，这条路绕开了
- 零依赖：只要 Node 18+，不用装 ffmpeg、Python 包或模型
- 不落盘：音频在内存里处理完就丢
- 无额度限制：不依赖那些每天限 5 次的解析站

## 环境要求

- Node.js 18 或更高（用到内置 `fetch`、`FormData`、`Blob`）
- 能访问 `api.bilibili.com` 和 `iic-sensevoice.ms.show`

## 安装

把整个目录放进 Qoder 的技能目录：

- 项目级：`<项目>/.qoder/skills/summarize-bilibili-video/`
- 用户级：`~/.qoder-cn/skills/summarize-bilibili-video/`

重启会话或执行 `/skills reload` 后即可用 `/summarize-bilibili-video` 调用。

## 用法

直接跑脚本：

```bash
node scripts/transcribe.mjs "https://www.bilibili.com/video/BV16ZDWBbExg/"
```

可选参数：

| 参数 | 说明 |
| --- | --- |
| `--lang <code>` | 强制语言：`auto`（默认）、`zh`、`en`、`yue`、`ja`、`ko`、`nospeech` |
| `--json` | 输出 JSON，含标题、UP 主、时长和文字稿 |

输出示例：

```
# 导师看了不皱眉的科研绘图教程｜CCF-A录用Figure讲解
UP: 电脑__简单 | BV16ZDWBbExg | 6 min

绘图原则、逻辑和细节……
```

## 工作原理

1. `x/web-interface/view` 拿 cid
2. `x/player/playurl?fnval=16` 拿纯音频流地址
3. 把音频流下到内存
4. 上传给魔搭的 SenseVoice 公开创空间（`iic-sensevoice.ms.show`），走 Gradio 的 `/upload` → `/queue/join` → `/queue/data`
5. 返回文字稿，由 AI 总结

## 限制

- 付费、私密或有地区限制的视频拿不到音频流
- 超长视频可能转写超时
- 识别结果没有标点，专有名词、缩写经常出错，总结时需要按上下文修正
- 识别服务是公开演示站，可能不稳定；换站可设置环境变量 `SENSEVOICE_SPACE`

## 隐私

音频会上传到第三方公开服务（魔搭 SenseVoice 创空间）做转写。如果视频内容敏感，请不要用这条链路。
