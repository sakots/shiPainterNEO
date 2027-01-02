# Embedding in a board

[日本語](../setup.md) · English · [简体中文](../zh-Hans/setup.md) · [繁體中文](../zh-Hant/setup.md) · [한국어](../ko/setup.md) · [Español](../es/setup.md) · [Português](../pt/setup.md)

This guide is for people who embed ShiPainterNEO in an oekaki (drawing) board. Embedding and startup parameters follow the latest version of [PaintBBS NEO](https://github.com/funige/neo).

## Requirements

- `dist/s-neo.js` and `dist/s-neo.css` (the distributed release files, or files you built with `pnpm build` by following [Development (Japanese)](../development.md))
- A browser that supports ES2020 and Pointer Events

## How to embed

1. Load `s-neo.css` and `s-neo.js` in the page.
2. Put a launch target element where you want the drawing screen to appear. A launch target is an `applet` or `applet-dummy` element with `name="paintbbs"`, or an element with the `neo-applet-paintbbs` class. If the page has more than one, only the first element in document order is used.
3. When the page finishes loading, the launch target is replaced with the drawing screen.

To pass startup parameters with `param` tags:

```html
<link rel="stylesheet" href="s-neo.css">
<script src="s-neo.js"></script>

<applet-dummy name="paintbbs" width="520" height="460">
  <param name="image_width" value="300">
  <param name="image_height" value="300">
</applet-dummy>
```

To pass startup parameters with a script:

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

If `Neo.params` (or its alias `Neo.param`) is not empty, it takes precedence over `param` tags. The size of the whole drawing screen is set by the `data-width` and `data-height` attributes, or by the `width` and `height` attributes if those are missing. If neither is present, it is 450×470px.

## Startup parameters

All values are treated as strings. Colors written as `#` and 5 hexadecimal digits are padded with a leading 0 (`#12345` → `#012345`), and `TRUE` and `FALSE` are converted to lowercase.

| Parameter | Description | Default |
| --- | --- | --- |
| `image_width`, `image_height` | Canvas width and height (px) | 300 |
| `image_bkcolor` | Canvas background color | `#ffffff` |
| `layer_count` | Number of layers at startup | 2 |
| `undo`, `undo_in_mg` | Number of times you can undo. The limit is one less than `undo` rounded up to a multiple of `undo_in_mg` | 90, 15 |
| `color_1` to `color_14` | Initial palette colors | The same 14 colors as the Java version |
| `color_bk` | Background color of the drawing screen | `#ccccff` |
| `color_bk2` | Color of the background grid on the drawing screen | `#bbbbff` |
| `tool_color_button` | Background color of the tool buttons | `#e8dfae` |
| `tool_color_button2` | Background color of the draw method and mask buttons, the buttons at both ends of the sliders, the size row, and the empty slots and "▼" of the stored pens | `#f8daaa` |
| `tool_color_text` | Color of the toolbar text, the line art on buttons, and the size arrows | `#773333` |
| `tool_color_frame` | Color of the toolbar frame | `#000000` |
| `tool_color_bar` | Base color of the sliders and the layer row | `#ddddff` |
| `window_color_bar` | Background color of window and canvas titles | `#6666ff` |
| `window_color_bar_text` | Text color of window and canvas titles | `#ffffff` |
| `window_color_bk` | Background color of windows and the top bar | `#cfcfff` |
| `window_color_text` | Text color of windows and the top bar | `#505078` |
| `window_color_frame` | Color of window and canvas frames | `#000000` |
| `color_bar` | Color of the scroll bar handles on the canvas frame | `#6f6fae` |
| `neo_language` | Display language: `ja`, `en`, `zh-Hans`, `zh-Hant`, `ko`, `es`, or `pt` ([Display language](#display-language)) | The board's `lang` attribute |
| `image_canvas` | URL of a still image placed at its original size on the bottom layer at startup. Relative URLs are based on the page. Images from another origin require CORS | None |
| `pch_file` | URL of the file (npch) received with a submission. Starts with the layers restored; `image_canvas` and `layer_count` are not used. If it cannot be loaded, it starts with the `image_canvas` picture | None |
| `thumbnail_type` | If `animation`, a file (npch) with the layers and drawing steps is also sent when submitting | None |
| `neo_record_steps` | If `false`, the drawing steps are not included in the npch. The layers are included | `true` |
| `neo_max_pch` | Limit on the total size of the extended header, PNG, and npch (MB). If it is exceeded, the user is asked whether to leave out the steps or submit only the picture. 0 or less means no limit | None |
| `neo_confirm_unload` | If `true`, the user is always asked before closing the page while there is a picture that has not been submitted. If not specified, the user is asked only when the automatic save has not finished | `false` |
| `neo_emulate_security_error` | If `true`, submissions with too few operations or too little time are refused. `security_url` is also required | `false` |
| `security_click` | Minimum number of drawing operations needed to submit. Undone operations are counted too | None |
| `security_timer` | Minimum number of seconds needed between opening the drawing screen and submitting | None |
| `security_url` | Page to move to when a submission is refused. The picture is saved automatically, and drawing can be continued after returning to the drawing screen | None |
| `url_save` | Where submissions are sent. Based on the page URL | None |
| `url_exit` | Page to move to after a successful submission | `finish.cgi` |
| `send_header` | Extended header sent with a submission | None |
| `send_header_image_type` | If `true`, adds `image_type=png&` | `false` |
| `send_header_count` | If `true`, adds the operation count as `count=<count>&` to the extended header on submission. Undone operations also count | `false` |
| `send_header_timer` | If `true`, adds the elapsed time at submission as `timer=<milliseconds>&` to the extended header | `false` |
| `header_magic` | Identification character at the start of the sent data | `S` |
| `neo_show_right_button` | If `true`, the "Right" button, which stands in for a right click, is shown at the right edge of the screen even on devices without touch | `false` |
| `neo_send_with_formdata` | If `true`, data is sent as FormData with `header` (the extended header) and `picture` (the PNG) | `false` |
| `neo_validate_exact_ok_text_in_response` | If `true`, the submission is treated as failed unless the response is `ok` | `false` |

### Changing colors with CSS

As with PaintBBS NEO, you can also change colors with the board's CSS. If you have a theme for PaintBBS NEO, you can use it as is.

```css
.NEO .color_bk { color: #999; }
.NEO .color_bk2 { color: #567; }
.NEO .window_color_bk { color: #333; }
```

The class names are the same as `color_bk`, `color_bk2`, `color_bar`, and the parameters starting with `tool_color_` and `window_color_` in the table above. Every class is set with `color`. If the same color is also set with a startup parameter, the startup parameter is used. The CSS must be loaded before startup.

The `tool_color_button2` class is not used; the color of `tool_color_button` is used instead. Themes for PaintBBS NEO often set it to a dark color, which makes the draw method and mask buttons look already selected. To use a different color, set the startup parameter.

PaintBBS NEO does not have the colors starting with `window_color_`, so if they are not set anywhere, the colors of the following classes are used instead.

| Color | Class used instead |
| --- | --- |
| `window_color_bk` | `color_icon` |
| `window_color_text`, `window_color_bar_text` | `color_text` |
| `window_color_bar` | `color_bar` |
| `window_color_frame` | `tool_color_frame` |

Parameters not listed here are read but not used yet.

## What scripts can use

- `Neo` (`window.Neo`, `document.neo`): Has `version`, `config` (the startup parameters that were read), `params`, `init()`, and `start()`. `init()` returns `true` if a launch target is found, and `start()` replaces it with the drawing screen. They are called automatically when the page loads, so you normally do not need to call them.
- `Neo.getColors()`, `Neo.setColors(colors)`, `Neo.setColor(color)`: Read and write colors, for example from a palette panel on the board. Available once the drawing screen is open.
  - `getColors()` returns the 14 palette colors as `#rrggbb`, separated by line breaks. The order is left then right, from the top row.
  - `setColors()` replaces the palette with a string in the same format. The colors restored by Shift+click change too, and the current color does not. Missing colors and values that are not `#rrggbb` are left as they are. Afterwards, no palette color is selected.
  - `setColor()` changes the current color. If a palette color is selected, that color changes too. Specify the color as `#rrggbb`; other formats are ignored.
- `Neo.resizeCanvas()`: Call this after changing the size of the drawing screen (`#neo-container`), for example with the page's CSS. The canvas frame and windows are rearranged to fit the new size. The picture and zoom do not change.
- `paintBBSCallback`: If the page has a function with this name, `paintBBSCallback("start")` is called when the drawing screen starts. After the start, `document.paintbbs` is also `Neo`. When submitting, it is called as follows.
  - `paintBBSCallback("check")`: When "Upload" is pressed. Returning `false` or `0` stops the submission; returning `true` or `1` submits without showing the confirmation.
  - `paintBBSCallback("header")`: Just before sending. If it returns a non-empty string, that string is sent as the extended header instead of `send_header`.
- `neo:fullscreenchange`: An event sent to `document` when the display is switched with "Window". `event.detail.fullscreen` is `true` when the drawing screen fills the browser window and `false` when it is restored.
- `Neo.handleExit`: If you set a function here, it is called after a successful submission instead of moving to another page.

## Display language

The display is available in Japanese, English, Simplified Chinese, Traditional Chinese, Korean, Spanish, and Portuguese. The language is decided in the following order.

1. The `neo_language` startup parameter
2. The `lang` attribute of the launch target or its nearest enclosing element. This is normally the board's language, as in `<html lang="en">`
3. Japanese if neither is present

You can also specify a region, as in `en-US`, `zh-TW`, or `pt-BR`. `zh` is Simplified Chinese, and `zh-TW`, `zh-HK`, and `zh-MO` are Traditional Chinese. Unsupported languages are displayed in English. The same applies to the playback screen. The language is decided at startup.

## Receiving submissions

When "Upload" is pressed, the visible picture (an image of the visible layers over the background color) is converted to PNG and sent to `url_save` by POST. The header `X-Requested-With: PaintBBS` is added. The body has the same format as the Java version of Shi-Painter, in the following order. Lengths are 8 decimal digits padded with zeros.

1. Identification character (`header_magic`, `S` by default)
2. Length of the extended header, and the extended header
3. Length of the PNG, `\r\n`, and the PNG
4. Only when `thumbnail_type` is `animation`: length of the npch, and the npch

If `neo_send_with_formdata` is `true`, the data is sent as FormData instead. The npch goes in `pch`.

For example, enabling both `send_header_timer` and `send_header_count` produces an extended header such as `timer=3391&count=2&…`. With FormData, the same string goes in the `header` field, not in an HTTP header. `timer` is in milliseconds, whereas the `security_timer` submission limit is in seconds. Restoring a browser draft includes the count and time up to the last save, but not the time the page was closed or the earlier session when continuing an already posted picture.

The response is handled as follows.

- One of the lines is just `error` and is followed by another line: the text after it is displayed, and the user stays on the drawing screen.
- Starts with `URL:`: moves to the URL that follows.
- Anything else: moves to `url_exit`.

## Saving layers and continuing a picture

1. Set the startup parameter `thumbnail_type` = `animation`. Do not set it on a board that does not support receiving the file.
2. Save the npch that arrives with the submission as a pair with the PNG. Its content is binary, and the first 4 bytes are `NPCH`.
3. On the page for continuing a picture, set `pch_file` to the URL of the npch and `image_canvas` to the URL of the PNG.

When you resume from an npch that contains the steps, operations from previous sessions can also be reversed with "Undo".

The npch also contains hidden layers, parts that cannot be seen because other pictures cover them, and pictures that were erased along the way. If you put it in a public location, anyone who obtains it can see them.

## Playing an animation

On the playback screen, load `s-neo.css` and `s-neo.js` and place a launch target named `pch`. It is written the same way as for the drawing screen; when using `Neo.params`, set the values under `pch`. It cannot be used on a page that has a `paintbbs` launch target.

```html
<div class="neo-applet-pch">
  <param name="image_width" value="300">
  <param name="image_height" value="300">
  <param name="pch_file" value="img/1.npch">
</div>
```

| Name | Description | Default |
| --- | --- | --- |
| `image_width`, `image_height` | Size of the picture. It cannot be played unless this matches the npch | `300` |
| `pch_file` | URL of the npch | None |
| `speed` | Initial speed. Negative is Fastest, 10 or more is Slow, and anything else is Normal | Normal |
| `image_bkcolor` | Background color of the picture | `#ffffff` |
| `window_color_bk`, `window_color_text` | Background and text colors of the controls below the picture | `#cfcfff`, `#505078` |

The screen matches the width of the picture and shrinks if the place it is put in is narrower.

You can tell from the npch header whether it contains the steps. Bytes 5 to 8 are the header length (32-bit little-endian), and the JSON starts at byte 9; if there are steps, it has `animation`.

## Not supported yet

Thumbnails and JPEGs are not sent. `security_post` is not supported yet.

The number of operations and the time are checked only in the browser. Malicious submissions must also be blocked on the receiving side.
