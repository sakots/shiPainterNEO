# 嵌入留言板

[日本語](../setup.md) · [English](../en/setup.md) · [简体中文](../zh-Hans/setup.md) · 繁體中文 · [한국어](../ko/setup.md) · [Español](../es/setup.md) · [Português](../pt/setup.md)

本文件寫給要在繪圖留言板中嵌入 ShiPainterNEO 的人。嵌入方式與啟動參數配合 [PaintBBS NEO](https://github.com/funige/neo) 的最新版。

## 必要項目

- `dist/s-neo.js` 與 `dist/s-neo.css`（Release 的發布檔案，或依[開發（日文）](../development.md)的步驟以 `pnpm build` 建置而成的檔案）
- 支援 ES2020 與 Pointer Events 的瀏覽器

## 嵌入方式

1. 在頁面中載入 `s-neo.css` 與 `s-neo.js`。
2. 在想顯示繪圖畫面的位置放置啟動對象元素。啟動對象是 `name="paintbbs"` 的 `applet` 元素或 `applet-dummy` 元素，或是具有 `neo-applet-paintbbs` 類別的元素。頁面中有多個時，只使用文件順序中的第一個元素。
3. 頁面載入完成後，啟動對象會被替換為繪圖畫面。

以 `param` 標籤傳遞啟動參數時：

```html
<link rel="stylesheet" href="s-neo.css">
<script src="s-neo.js"></script>

<applet-dummy name="paintbbs" width="520" height="460">
  <param name="image_width" value="300">
  <param name="image_height" value="300">
</applet-dummy>
```

以指令碼傳遞啟動參數時：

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

`Neo.params`（或別名 `Neo.param`）不為空時，優先於 `param` 標籤。繪圖畫面整體的大小由 `data-width`、`data-height` 屬性決定，沒有時由 `width`、`height` 屬性決定，兩者皆無時為 450×470px。

## 啟動參數

所有值都視為字串處理。`#` 加 5 位十六進位數的顏色會在開頭補 0（`#12345` → `#012345`），`TRUE`、`FALSE` 會轉為小寫。

| 參數 | 內容 | 預設值 |
| --- | --- | --- |
| `image_width`、`image_height` | 畫布的寬度與高度（px） | 300 |
| `image_bkcolor` | 畫布的背景色 | `#ffffff` |
| `layer_count` | 啟動時的圖層數量 | 2 |
| `undo`、`undo_in_mg` | 可復原的次數。最多可復原的次數，是將 `undo` 無條件進位至 `undo_in_mg` 倍數後的數字再減 1 | 90、15 |
| `color_1`〜`color_14` | 調色盤的初始顏色 | 與 Java 版相同的 14 色 |
| `color_bk` | 繪圖畫面的背景色 | `#ccccff` |
| `color_bk2` | 繪圖畫面背景的格線顏色 | `#bbbbff` |
| `tool_color_button` | 工具按鈕的背景色 | `#e8dfae` |
| `tool_color_button2` | 繪製方式與遮罩按鈕、滑桿兩端的按鈕，大小列，以及筆刷預設的空格子和「▼」的背景色 | `#f8daaa` |
| `tool_color_text` | 工具列的文字、按鈕的線條圖示、大小箭頭的顏色 | `#773333` |
| `tool_color_frame` | 工具列的框線顏色 | `#000000` |
| `tool_color_bar` | 滑桿、圖層列的底色 | `#ddddff` |
| `window_color_bar` | 視窗與畫布標題部分的背景色 | `#6666ff` |
| `window_color_bar_text` | 視窗與畫布標題的文字顏色 | `#ffffff` |
| `window_color_bk` | 視窗與頂端列的背景色 | `#cfcfff` |
| `window_color_text` | 視窗與頂端列的文字顏色 | `#505078` |
| `window_color_frame` | 視窗與畫布的框線顏色 | `#000000` |
| `color_bar` | 畫布外框捲軸滑塊的顏色 | `#6f6fae` |
| `neo_language` | 顯示語言。`ja`、`en`、`zh-Hans`、`zh-Hant`、`ko`、`es`、`pt`（[顯示語言](#顯示語言)） | 留言板的 `lang` 屬性 |
| `image_canvas` | 啟動時以原尺寸放在最下層的靜態圖片 URL。相對 URL 以頁面為基準。不同來源的圖片需要 CORS | 無 |
| `pch_file` | 投稿時收到的檔案（npch）的 URL。還原圖層後啟動，不使用 `image_canvas` 與 `layer_count`。無法載入時，以 `image_canvas` 的圖片啟動 | 無 |
| `thumbnail_type` | 設為 `animation` 時，投稿時也會傳送包含圖層與繪製過程的檔案（npch） | 無 |
| `neo_record_steps` | 設為 `false` 時，npch 中不包含繪製過程。圖層仍會包含 | `true` |
| `neo_max_pch` | 擴充標頭、PNG、npch 合計的上限（MB）。超過時，會確認是要去除繪製過程，還是只投稿畫作。0 以下則無限制 | 無 |
| `neo_confirm_unload` | 為 `true` 時，只要有未投稿的畫，關閉頁面前一律會確認。未指定時，只在自動儲存尚未完成時確認 | `false` |
| `neo_emulate_security_error` | 為 `true` 時，拒絕操作次數或時間不足的投稿。還需要 `security_url` | `false` |
| `security_click` | 投稿所需的最少操作次數。復原的操作也計算在內 | 無 |
| `security_timer` | 從開啟繪圖畫面到投稿所需的最少秒數 | 無 |
| `security_url` | 拒絕投稿時前往的頁面。畫會自動儲存，返回繪圖畫面後可以繼續畫 | 無 |
| `url_save` | 投稿的傳送目的地。以頁面的 URL 為基準 | 無 |
| `url_exit` | 投稿成功後移至的頁面 | `finish.cgi` |
| `send_header` | 投稿時傳送的擴充標頭 | 無 |
| `send_header_image_type` | 設為 `true` 時，加上 `image_type=png&` | `false` |
| `send_header_count` | 設為 `true` 時，將投稿時的操作次數以 `count=<次數>&` 加入擴充標頭。已復原的操作也會計入 | `false` |
| `send_header_timer` | 設為 `true` 時，將投稿時經過的時間以 `timer=<毫秒>&` 加入擴充標頭 | `false` |
| `header_magic` | 傳送資料開頭的識別字元 | `S` |
| `neo_show_right_button` | 設為 `true` 時，即使在無法觸控的裝置上，也會在畫面右緣顯示代替按右鍵的「右鍵」按鈕 | `false` |
| `neo_send_with_formdata` | 設為 `true` 時，以含有 `header`（擴充標頭）與 `picture`（PNG）的 FormData 傳送 | `false` |
| `neo_validate_exact_ok_text_in_response` | 設為 `true` 時，回應不是 `ok` 就視為投稿失敗 | `false` |

### 以 CSS 變更顏色

與 PaintBBS NEO 相同，也可以用留言板的 CSS 變更顏色。如果有 PaintBBS NEO 用的佈景主題，可以直接使用。

```css
.NEO .color_bk { color: #999; }
.NEO .color_bk2 { color: #567; }
.NEO .window_color_bk { color: #333; }
```

類別名稱與上表的 `color_bk`、`color_bk2`、`color_bar`，以及以 `tool_color_`、`window_color_` 開頭的參數相同。每個類別都以 `color` 指定。如果同一個顏色也用啟動參數指定，則使用啟動參數。CSS 必須在啟動之前載入完成。

不使用 `tool_color_button2` 類別，而是使用 `tool_color_button` 的顏色。因為 PaintBBS NEO 用的主題多將其設為較暗的顏色，會使繪製方式和遮罩按鈕看起來像已選取。如果想使用不同的顏色，請用啟動參數指定。

以 `window_color_` 開頭的顏色在 PaintBBS NEO 中並不存在，因此如果沒有在任何地方指定，會以下列類別的顏色補上。

| 顏色 | 用來補上的類別 |
| --- | --- |
| `window_color_bk` | `color_icon` |
| `window_color_text`、`window_color_bar_text` | `color_text` |
| `window_color_bar` | `color_bar` |
| `window_color_frame` | `tool_color_frame` |

未列於此處的參數會讀取，但目前尚未使用。

## 可從指令碼使用的項目

- `Neo`（`window.Neo`、`document.neo`）：具有 `version`、`config`（已讀取的啟動參數）、`params`、`init()`、`start()`。`init()` 在找到啟動對象時傳回 `true`，`start()` 會將其替換為繪圖畫面。頁面載入時會自動呼叫，因此通常不需要自行呼叫。
- `Neo.getColors()`、`Neo.setColors(colors)`、`Neo.setColor(color)`：供留言板的調色盤面板等讀寫顏色。繪圖畫面開啟後即可使用。
  - `getColors()` 以換行分隔的 `#rrggbb` 傳回調色盤的 14 種顏色。順序為從最上一列開始，先左後右。
  - `setColors()` 用相同格式的字串替換調色盤。Shift+點擊還原的顏色也會改變，目前的顏色不變。缺少的顏色和不是 `#rrggbb` 的值維持原樣。替換後，調色盤中沒有顏色處於選取狀態。
  - `setColor()` 變更目前的顏色。如果在調色盤中選取了某個顏色，該顏色也會改變。顏色以 `#rrggbb` 指定，其他格式會被忽略。
- `Neo.resizeCanvas()`：以頁面的 CSS 等變更繪圖畫面（`#neo-container`）的大小後呼叫，會依新的大小重新排列畫布外框與視窗。畫作和倍率不變。
- `paintBBSCallback`：如果頁面中有這個名稱的函式，繪圖畫面開始時會呼叫 `paintBBSCallback("start")`。開始後，`document.paintbbs` 也會成為 `Neo`。投稿時會以下列方式呼叫。
  - `paintBBSCallback("check")`：按下「投稿」時。傳回 `false`、`0` 則不傳送，傳回 `true`、`1` 則不顯示確認訊息直接傳送。
  - `paintBBSCallback("header")`：即將傳送之前。傳回非空字串時，會取代 `send_header` 作為擴充標頭傳送。
- `neo:fullscreenchange`：以「視窗」切換顯示時，傳送到 `document` 的事件。`event.detail.fullscreen` 在填滿畫面時為 `true`，還原時為 `false`。
- `Neo.handleExit`：如果設定了函式，投稿成功後會呼叫它，而不移至其他頁面。

## 顯示語言

可以用日文、英文、簡體中文、繁體中文、韓文、西班牙文、葡萄牙文顯示。依下列順序決定。

1. 啟動參數 `neo_language`
2. 啟動對象本身，或其外側最接近的元素的 `lang` 屬性。通常是像 `<html lang="en">` 這樣的留言板語言
3. 兩者皆無時為日文

也可以使用 `en-US`、`zh-TW`、`pt-BR` 這類帶有地區的指定。`zh` 為簡體中文，`zh-TW`、`zh-HK`、`zh-MO` 為繁體中文。不支援的語言會以英文顯示。播放畫面也相同。語言在啟動時決定。

## 接收投稿

按下「投稿」後，會將顯示中的畫（在背景色上疊加顯示中圖層的圖片）轉為 PNG，並 POST 到 `url_save`。會附上標頭 `X-Requested-With: PaintBBS`。本文與 Java 版しぃペインター（Shi-Painter）的格式相同，依下列順序排列。長度為 8 位十進位數，不足補 0。

1. 識別字元（`header_magic`，預設為 `S`）
2. 擴充標頭的長度，以及擴充標頭
3. PNG 的長度、`\r\n`、PNG
4. 僅在 `thumbnail_type` 為 `animation` 時，npch 的長度，以及 npch

`neo_send_with_formdata` 為 `true` 時，改以 FormData 傳送。npch 會放在 `pch` 中。

例如，同時將 `send_header_timer` 和 `send_header_count` 設為 `true` 後，擴充標頭的格式會像 `timer=3391&count=2&…`。使用 FormData 時，同一字串會放在 `header` 欄位，而不是 HTTP 請求標頭。`timer` 的單位是毫秒，而限制投稿的 `security_timer` 的單位是秒。從瀏覽器草稿還原時，會累計至上次儲存的操作次數與時間，但不包括頁面關閉期間的時間，也不包括接續已投稿畫作時的上一輪資料。

回應依下列方式處理。

- 某一行只有 `error`，且後面還有下一行：顯示其後的文字，並停留在繪圖畫面。
- 以 `URL:` 開頭：移至其後的 URL。
- 其他情況：移至 `url_exit`。

## 儲存圖層並繼續畫

1. 在啟動參數中指定 `thumbnail_type` = `animation`。留言板若不支援接收檔案，請勿指定。
2. 將投稿時收到的 npch 與 PNG 成對儲存。內容為二進位，開頭的 4 個位元組是 `NPCH`。
3. 在繼續畫的頁面中，將 `pch_file` 指定為 npch 的 URL，`image_canvas` 指定為 PNG 的 URL。

從含有繪製過程的 npch 繼續時，先前的操作也可以用「復原」取消。

npch 中也包含隱藏的圖層、被其他畫遮住而看不見的部分，以及中途擦掉的畫。如果放在公開的位置，取得檔案的人就能看到。

## 播放動畫

在播放畫面中，載入 `s-neo.css` 與 `s-neo.js`，並放置名稱為 `pch` 的啟動對象。寫法與繪圖畫面相同，使用 `Neo.params` 時則指定於 `pch`。在有 `paintbbs` 啟動對象的頁面中無法使用。

```html
<div class="neo-applet-pch">
  <param name="image_width" value="300">
  <param name="image_height" value="300">
  <param name="pch_file" value="img/1.npch">
</div>
```

| 名稱 | 內容 | 預設值 |
| --- | --- | --- |
| `image_width`、`image_height` | 畫作的大小。必須與 npch 相同，否則無法播放 | `300` |
| `pch_file` | npch 的 URL | 無 |
| `speed` | 最初的速度。負數為最快，10 以上為慢，其他為普通 | 普通 |
| `image_bkcolor` | 畫作的背景色 | `#ffffff` |
| `window_color_bk`・`window_color_text` | 畫作下方操作列的背景色與文字顏色 | `#cfcfff`・`#505078` |

畫面會配合畫作的寬度，放置的位置較窄時會縮小。

是否包含繪製過程，可以從 npch 的標頭得知。第 5〜8 個位元組是標頭的長度（小端序 32 位元），從第 9 個位元組起是 JSON，如果有繪製過程，就會具有 `animation`。

## 尚未支援的項目

不會傳送縮圖與 JPEG。尚未支援 `security_post`。

操作次數和時間只在瀏覽器中檢查。惡意傳送請在接收端另行防範。
