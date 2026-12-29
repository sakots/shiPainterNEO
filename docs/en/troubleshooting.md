# Troubleshooting

[日本語](../troubleshooting.md) · English · [简体中文](../zh-Hans/troubleshooting.md) · [繁體中文](../zh-Hant/troubleshooting.md) · [한국어](../ko/troubleshooting.md) · [Español](../es/troubleshooting.md) · [Português](../pt/troubleshooting.md)

## For people who draw

| Symptom | What to check |
| --- | --- |
| Pressing the canvas does not draw | Check the [available tools](usage.md#drawing) to see whether the current draw method works with the selected tool. |
| Cannot merge | The draw method must be "Rect" or "Rect Line". Check that there are at least two visible layers and that one of them is selected. |
| Text typed with Text is not written | Press Enter after typing to confirm. During Japanese conversion, confirm the conversion and then press Enter again. The text does not appear if A is 0, the layer is hidden, or the text is outside the canvas. |
| Cannot draw with Pen | Just pressing does not draw. Drawing starts once you move at least 4 dots vertically or horizontally from where you pressed. With the default "Curve", the end of the line is drawn slightly late until you release. |
| Lines are not visible | Check that A for the selected tool is not 0 and that the selected layer is not hidden (0% opacity). |
| Cannot undo | Adding or deleting a layer clears the history up to that point. There is also a limit on the number of times you can undo. |
| Closed the page before submitting | Open the drawing screen again at the same size, on the same device and in the same browser. You can continue from the [automatically saved picture](usage.md#recovering-an-unfinished-picture). |
| Cannot submit a picture | If "Failed to submit the picture." appears, wait a moment and press "Upload" again. Your picture stays on the screen. If it keeps failing, tell the board administrator. |

## For people embedding it in a board

- **The drawing screen does not appear:** Check that `s-neo.js` is loaded and that there is a launch target (an `applet` or `applet-dummy` element with `name="paintbbs"`, or an element with the `neo-applet-paintbbs` class). On the playback screen, the target is an element with `name="pch"` or the `neo-applet-pch` class.
- **Startup parameters have no effect:** If you set `Neo.params`, `param` tags are not read. Set `Neo.params` after `s-neo.js` is loaded and before the page finishes loading. You can check the values in `Neo.config`.
- **The drawing screen is the wrong size:** The `data-width` and `data-height` attributes take precedence over the `width` and `height` attributes.
- **The layout is broken:** Check that `s-neo.css` is loaded.

For the available parameters, see [Embedding in a board](setup.md).
