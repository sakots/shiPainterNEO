# 嵌入留言板

[日本語](../setup.md) · [English](../en/setup.md) · 简体中文 · [繁體中文](../zh-Hant/setup.md) · [한국어](../ko/setup.md) · [Español](../es/setup.md) · [Português](../pt/setup.md)

本文面向要将 ShiPainterNEO 嵌入绘画留言板的人。嵌入方法和启动参数与最新版的 [PaintBBS NEO](https://github.com/funige/neo) 一致。

## 所需条件

- `dist/s-neo.js` 和 `dist/s-neo.css`（发布版的分发文件，或按照[开发](../development.md)（日语）的步骤用 `pnpm build` 构建的文件）
- 支持 ES2020 和 Pointer Events 的浏览器

## 嵌入方法

1. 在页面中加载 `s-neo.css` 和 `s-neo.js`。
2. 在想显示绘图界面的位置放置启动目标元素。启动目标是 `name="paintbbs"` 的 `applet` 元素或 `applet-dummy` 元素，或者带有 `neo-applet-paintbbs` 类的元素。页面中有多个时，只使用文档顺序中的第一个元素。
3. 页面加载完成后，启动目标会被替换为绘图界面。

用 `param` 标签传递启动参数时：

```html
<link rel="stylesheet" href="s-neo.css">
<script src="s-neo.js"></script>

<applet-dummy name="paintbbs" width="520" height="460">
  <param name="image_width" value="300">
  <param name="image_height" value="300">
</applet-dummy>
```

用脚本传递启动参数时：

```html
<link rel="stylesheet" href="s-neo.css">
<script src="s-neo.js"></script>

<div class="neo-applet-paintbbs" data-width="520" data-height="460"></div>
<script>
  Neo.params = {
    paintbbs: { image_width: 300, image_height: 300 },
  };
</script>
```

如果 `Neo.params`（或别名 `Neo.param`）不为空，则优先于 `param` 标签。整个绘图界面的大小由 `data-width`・`data-height` 属性决定，没有时由 `width`・`height` 属性决定，两者都没有时为 450×470px。

## 启动参数

所有值都作为字符串处理。由 `#` 和 5 位十六进制数组成的颜色会在开头补 0（`#12345` → `#012345`），`TRUE`・`FALSE` 会转为小写。

| 参数 | 内容 | 默认值 |
| --- | --- | --- |
| `image_width`・`image_height` | 画布的宽度和高度（px） | 300 |
| `image_bkcolor` | 画布的背景色 | `#ffffff` |
| `layer_count` | 启动时的图层数量 | 2 |
| `undo`・`undo_in_mg` | 可撤销的次数。最多可撤销的次数为：将 `undo` 向上取整为 `undo_in_mg` 的倍数后再减 1 | 90・15 |
| `color_1`〜`color_14` | 调色板的初始颜色 | 与 Java 版相同的 14 种颜色 |
| `color_bk` | 绘图界面的背景色 | `#ccccff` |
| `color_bk2` | 绘图界面背景的网格颜色 | `#bbbbff` |
| `tool_color_button` | 工具按钮的背景色 | `#e8dfae` |
| `tool_color_button2` | 绘制方式和蒙版按钮、滑块两端的按钮，大小行，以及画笔预设的空格子和“▼”的背景色 | `#f8daaa` |
| `tool_color_text` | 工具栏的文字、按钮的线条图案、大小箭头的颜色 | `#773333` |
| `tool_color_frame` | 工具栏的边框颜色 | `#000000` |
| `tool_color_bar` | 滑块、图层行的底色 | `#ddddff` |
| `window_color_bar` | 窗口和画布标题部分的背景色 | `#6666ff` |
| `window_color_bar_text` | 窗口和画布标题的文字颜色 | `#ffffff` |
| `window_color_bk` | 窗口和顶部栏的背景色 | `#cfcfff` |
| `window_color_text` | 窗口和顶部栏的文字颜色 | `#505078` |
| `window_color_frame` | 窗口和画布的边框颜色 | `#000000` |
| `color_bar` | 画布边框的滚动条滑块颜色 | `#6f6fae` |
| `neo_language` | 显示语言。`ja`・`en`・`zh-Hans`・`zh-Hant`・`ko`・`es`・`pt`（[显示语言](#显示语言)） | 留言板的 `lang` 属性 |
| `image_canvas` | 启动时以原始尺寸放到最底层的静态图像的 URL。相对 URL 以页面为基准。不同源的图像需要 CORS | 无 |
| `pch_file` | 投稿时收到的文件（npch）的 URL。恢复图层后启动，不使用 `image_canvas` 和 `layer_count`。无法加载时，用 `image_canvas` 的画启动 | 无 |
| `thumbnail_type` | 为 `animation` 时，投稿时还会发送图层和绘制过程的文件（npch） | 无 |
| `neo_record_steps` | 为 `false` 时，npch 中不包含绘制过程。图层仍会包含 | `true` |
| `neo_max_pch` | 扩展头、PNG、npch 的合计上限（MB）。超出时，会确认是去掉绘制过程，还是只投稿画作。0 以下表示无限制 | 无 |
| `neo_confirm_unload` | 为 `true` 时，只要有未投稿的画，关闭页面前总会确认。未指定时，仅在自动保存尚未完成时确认 | `false` |
| `neo_emulate_security_error` | 为 `true` 时，拒绝操作次数或时间不足的投稿。还需要 `security_url` | `false` |
| `security_click` | 投稿所需的最少操作次数。撤销的操作也计算在内 | 无 |
| `security_timer` | 从打开绘图画面到投稿所需的最少秒数 | 无 |
| `security_url` | 拒绝投稿时转到的页面。画会自动保存，返回绘图画面后可以继续画 | 无 |
| `url_save` | 投稿的发送地址。以页面的 URL 为基准 | 无 |
| `url_exit` | 投稿成功后转到的页面 | `finish.cgi` |
| `send_header` | 投稿时发送的扩展头 | 无 |
| `send_header_image_type` | 为 `true` 时，加上 `image_type=png&` | `false` |
| `send_header_count` | 为 `true` 时，将投稿时的操作次数以 `count=<次数>&` 加入扩展头。已撤销的操作也计入 | `false` |
| `send_header_timer` | 为 `true` 时，将投稿时经过的时间以 `timer=<毫秒>&` 加入扩展头 | `false` |
| `header_magic` | 发送数据开头的标识字符 | `S` |
| `neo_show_right_button` | 为 `true` 时，即使在不支持触摸的设备上，也会在画面右端显示代替右键单击的“右键”按钮 | `false` |
| `neo_send_with_formdata` | 为 `true` 时，以包含 `header`（扩展头）和 `picture`（PNG）的 FormData 发送 | `false` |
| `neo_validate_exact_ok_text_in_response` | 为 `true` 时，响应不是 `ok` 则视为投稿失败 | `false` |

### 用 CSS 更改颜色

与 PaintBBS NEO 一样，也可以用留言板的 CSS 更改颜色。如果有 PaintBBS NEO 用的主题，可以直接使用。

```css
.NEO .color_bk { color: #999; }
.NEO .color_bk2 { color: #567; }
.NEO .window_color_bk { color: #333; }
```

类名与上表中的 `color_bk`・`color_bk2`・`color_bar` 以及以 `tool_color_`・`window_color_` 开头的参数相同。所有类都用 `color` 指定。如果同一颜色也用启动参数指定，则使用启动参数。CSS 必须在启动之前加载完成。

不使用 `tool_color_button2` 类，而是使用 `tool_color_button` 的颜色。因为 PaintBBS NEO 用的主题多将其设为较暗的颜色，会使绘制方式和蒙版按钮看起来像已选中。如果想使用不同的颜色，请用启动参数指定。

以 `window_color_` 开头的颜色在 PaintBBS NEO 中不存在，因此如果没有在任何地方指定，则用以下类的颜色补上。

| 颜色 | 用来补上的类 |
| --- | --- |
| `window_color_bk` | `color_icon` |
| `window_color_text`・`window_color_bar_text` | `color_text` |
| `window_color_bar` | `color_bar` |
| `window_color_frame` | `tool_color_frame` |

这里没有列出的参数会被读取，但尚未使用。

## 可在脚本中使用的功能

- `Neo`（`window.Neo`、`document.neo`）：具有 `version`、`config`（读取到的启动参数）、`params`、`init()`、`start()`。`init()` 找到启动目标时返回 `true`，`start()` 将其替换为绘图界面。页面加载时会自动调用，因此通常不需要自行调用。
- `Neo.getColors()`、`Neo.setColors(colors)`、`Neo.setColor(color)`：供留言板的调色板面板等读写颜色。绘图界面打开后即可使用。
  - `getColors()` 以换行分隔的 `#rrggbb` 返回调色板的 14 种颜色。顺序为从最上一行开始，先左后右。
  - `setColors()` 用相同格式的字符串替换调色板。Shift+单击恢复的颜色也会改变，当前颜色不变。缺少的颜色和不是 `#rrggbb` 的值保持原样。替换后，调色板中没有颜色处于选中状态。
  - `setColor()` 更改当前颜色。如果在调色板中选中了某个颜色，该颜色也会改变。颜色用 `#rrggbb` 指定，其他格式会被忽略。
- `Neo.resizeCanvas()`：通过页面的 CSS 等更改绘图界面（`#neo-container`）的大小后调用，会按新的大小重新排列画布边框和窗口。画和倍率不变。
- `paintBBSCallback`：如果页面中有此名称的函数，绘图界面开始时会调用 `paintBBSCallback("start")`。开始后，`document.paintbbs` 也会成为 `Neo`。投稿时按以下方式调用。
  - `paintBBSCallback("check")`：按下“投稿”时。返回 `false`・`0` 则不发送，返回 `true`・`1` 则不显示确认直接发送。
  - `paintBBSCallback("header")`：即将发送时。返回非空字符串时，会代替 `send_header` 作为扩展头发送。
- `neo:fullscreenchange`：用“窗口”切换显示时，在 `document` 上触发的事件。`event.detail.fullscreen` 在铺满画面时为 `true`，还原时为 `false`。
- `Neo.handleExit`：设置函数后，投稿成功时会调用它，而不是转到其他页面。

## 显示语言

可以用日语、英语、简体中文、繁体中文、韩语、西班牙语、葡萄牙语显示。按以下顺序决定。

1. 启动参数 `neo_language`
2. 启动目标或其外侧最近的元素的 `lang` 属性。通常是像 `<html lang="en">` 这样的留言板语言
3. 两者都没有时为日语

也可以像 `en-US`・`zh-TW`・`pt-BR` 这样带地区指定。`zh` 为简体，`zh-TW`・`zh-HK`・`zh-MO` 为繁体。不支持的语言会以英语显示。播放画面也一样。语言在启动时决定。

## 接收投稿

按下“投稿”后，正在显示的画（在背景色上叠加正在显示的图层的图像）会转为 PNG，并 POST 到 `url_save`。会附加请求头 `X-Requested-With: PaintBBS`。正文与 Java 版 Shi-Painter（しぃペインター）格式相同，按以下顺序排列。长度为 8 位十进制数，前面补 0。

1. 标识字符（`header_magic`，默认为 `S`）
2. 扩展头的长度，以及扩展头
3. PNG 的长度、`\r\n`、PNG
4. 仅当 `thumbnail_type` 为 `animation` 时，npch 的长度和 npch

如果 `neo_send_with_formdata` 为 `true`，则改用 FormData 发送。npch 放在 `pch` 中。

例如，同时将 `send_header_timer` 和 `send_header_count` 设为 `true` 后，扩展头的形式是 `timer=3391&count=2&…`。使用 FormData 时，同一字符串放在 `header` 字段中，而不是 HTTP 请求头。`timer` 的单位是毫秒，而限制投稿的 `security_timer` 的单位是秒。从浏览器草稿恢复时，会累计到上次保存为止的操作次数和时间，但不包括关闭页面期间的时间，也不包括继续绘制已投稿画作时的上一轮数据。

响应按以下方式处理。

- 某一行只有 `error`，且后面还有下一行：显示其后的文字，并停留在绘图界面。
- 以 `URL:` 开头：转到其后的 URL。
- 其他情况：转到 `url_exit`。

## 保存图层并继续绘制

1. 在启动参数中指定 `thumbnail_type` = `animation`。如果留言板不支持接收该文件，请不要指定。
2. 将投稿时收到的 npch 与 PNG 成对保存。内容为二进制，开头的 4 个字节是 `NPCH`。
3. 在继续绘制的页面中，将 `pch_file` 指定为 npch 的 URL，将 `image_canvas` 指定为 PNG 的 URL。

从包含绘制过程的 npch 重新开始时，也可以用“撤销”撤销上次为止的操作。

npch 中还包含隐藏的图层、被其他画遮住而看不见的部分，以及中途擦掉的画。如果放在公开的位置，获取到文件的人就能看到。

## 播放动画

在播放画面中，加载 `s-neo.css` 和 `s-neo.js`，并放置名称为 `pch` 的启动目标。写法与绘图界面相同，使用 `Neo.params` 时在 `pch` 中指定。在有 `paintbbs` 启动目标的页面中无法使用。

```html
<div class="neo-applet-pch">
  <param name="image_width" value="300">
  <param name="image_height" value="300">
  <param name="pch_file" value="img/1.npch">
</div>
```

| 名称 | 内容 | 默认值 |
| --- | --- | --- |
| `image_width`・`image_height` | 画的大小。与 npch 不同时无法播放 | `300` |
| `pch_file` | npch 的 URL | 无 |
| `speed` | 最初的速度。负数为最快，10 以上为慢，其他为普通 | 普通 |
| `image_bkcolor` | 画的背景色 | `#ffffff` |
| `window_color_bk`・`window_color_text` | 画下方操作栏的背景色和文字颜色 | `#cfcfff`・`#505078` |

画面与画的宽度一致，如果放置的位置较窄则会缩小。

是否包含绘制过程，可以从 npch 的头部得知。第 5〜8 字节是头部的长度（小端序 32 位），从第 9 字节开始是 JSON，包含绘制过程时带有 `animation`。

## 尚未支持的功能

不发送缩略图和 JPEG。尚未支持 `security_post`。

操作次数和时间只在浏览器中检查。恶意发送请在接收端另行防范。
