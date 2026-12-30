# Using ShiPainterNEO

[日本語](../usage.md) · English · [简体中文](../zh-Hans/usage.md) · [繁體中文](../zh-Hant/usage.md) · [한국어](../ko/usage.md) · [Español](../es/usage.md) · [Português](../pt/usage.md)

This guide is for people who draw pictures on the drawing screen. ShiPainterNEO is in beta, and of the features in the Java version of Shi-Painter, only the operations described here are available.

## Screen layout

- **Top bar:** Contains the "Upload", "Window", "Redo", "Undo", and "Fill" buttons.
- **Canvas:** The area in the center where you draw.
- **Bottom left:** Shows the ShiPainterNEO name and version. Click it to open [oekakibbs.moe](https://oekakibbs.moe) in a new tab. Your drawing stays as it is.
- **Toolbar:** Contains the tool, draw method, and mask buttons, along with the palette, RGBA sliders, size row, stored pens, and layer row. Drag its title to move it. It does not leave the drawing screen.
- **Layer window:** Lets you select layers and control their opacity and visibility. It opens the first time you click the layer row.

## Right-clicking with a finger

On touch devices, a "Right" button floats at the right edge of the screen. If it is in the way, you can drag it up or down. After you press "Right", the next place you press is treated as a right click, one time only. You can use it to pick a color from the canvas, register a color in the palette, set the mask color, store a pen, switch the sliders to H, S, and B, and toggle visibility in the layer row. Press "Right" again to cancel.

## Drawing

1. Select a tool with the tool buttons on the toolbar. Pressing a button selects the tool shown on it. Press the selected button again to open a list of the tools in the same group and choose another one.
2. Press the draw method button marked "▼" to open the list, then press one of "Freehand", "Curve", "Line", "Bezier", "Rect", "Rect Line", "Oval", "Oval Line", or "Fill". You can also hold the button down and release it over an item to select it.
3. Press and drag on the canvas to draw on the selected layer. Even if the pointer leaves the canvas, drawing continues until you release.

The following tools can draw with Freehand, Curve, Line, and Bezier. To write text, use Text.

| Tool | How it draws | Default A | Default size |
| --- | --- | --- | --- |
| Pencil | Places a dot where you press and draws lines with the same dots as the Java version. Within a single stroke, going over the same place any number of times does not make it darker. | 255 | 0 |
| Water | Draws while picking up and blending the colors underneath. | 180 | 12 |
| Airbrush | Draws by layering blurred dots, without picking up the colors underneath. | 64 | 12 |
| Pen | Draws lines with smooth edges. Just pressing does not draw; drawing starts once you move a little from where you pressed. | 120 | 1 |
| Ein | Stamps a pattern that differs by size (clouds, dots, blurred circles, flowers) at regular intervals along the line. The patterns are original and differ from those of the Java version. | 164 | 0 |
| Mosaic | Applies a mosaic where you drag, using the same shape as Pencil, with blocks whose size is set by A (A÷10+1 dots square). The color of each block is the average of that block at the time you started the line. | 50 | 0 |
| Dodge | Lightens the colors where you drag, in proportion to their original brightness (black does not change). The current color is not used. | 64 | 12 |
| Burn | Darkens the colors where you drag, in proportion to their distance from white (white does not change). The current color is not used. | 64 | 12 |
| Blur | Blurs where you drag by averaging with the surrounding dots. The larger A is, the stronger the blur. | 128 | 10 |
| Eraser | Erases where you drag on the selected layer. A 255 makes it completely transparent; lowering A erases more lightly. Going back and forth in a single stroke does not erase repeatedly. | 255 | 13 |
| Soft Erase | Erases the selected layer strongly at the center of the brush and weakly at the edges. Unlike "Eraser", dragging over the same place repeatedly while holding down makes it even fainter. | 255 | 13 |

"Curve" makes a smooth line that passes through the points you dragged over (the default for Pen). Drawing lags slightly behind the pointer, and stops a little short of the last point when you release. Just pressing does not draw.

"Line" draws a straight line from where you press to where you release. While you hold down, a thin line shows the position, and the line is drawn with the selected tool when you release. Movement in between does not matter. Just pressing does not draw.

"Bezier" draws a Bezier curve in the following three steps. Until it is final, a thin line shows the shape.

1. Drag from the start point to the end point.
2. Move the pointer to check how the line bends, and click at the position of the first control point.
3. In the same way, click at the position of the second control point, and the curve is drawn with the selected tool.

If you switch tools partway through, you have to start over.

"Rect" fills the rectangle you enclose by dragging. Pencil, Airbrush, Pen, and Ein fill it uniformly with the current color and A, and Eraser and Soft Erase erase the area. Size has no effect. With Mosaic, Dodge, Burn, and Blur, the tool's effect is applied to the area. Water does not draw. The same applies to "Rect Line", "Oval", and "Oval Line".

With tools that enclose an area, you can start dragging from the background outside the canvas (the grid) and also release outside it. To include the very corner of the picture, enclose it generously from outside. Anything beyond the canvas is cut off, so only the inside is affected. Besides shapes, this also works with "Rect Erase", "Copy", "Merge", "Flip H", "Flip V", and "Rotate".

"Rect Line" fills or erases only the outline of the enclosed rectangle in the same way. The outline is drawn on the inside of the rectangle; it is 1 dot thick at size 0 and gets 1 dot thicker with each step up in size. The corners have the same density as the rest.

"Oval" fills or erases an oval that fits in the enclosed rectangle, in the same way as "Rect". If the width or height is an even number, the oval is 1 dot narrower, and nothing is drawn if the width or height is 2 dots or less.

"Oval Line" fills or erases only the outline of the "Oval" in the same way. The outline is 1 dot wide at size 0 and gets 1 dot thicker toward the inside with each step up in size.

"Fill", used with Pencil or Airbrush, fills the area connected vertically and horizontally that has the same color as the place you press, using the current color and A. The area is determined only by the colors of the selected layer; pictures on other layers have no effect. It does not spread to places connected only diagonally. When used with Eraser, Soft Erase, or Rect Erase, it erases the same area.

Pressing "Fill" on the top bar lets you fill the same area with any tool. This one does not blend with the color underneath; it replaces the area with the current color and the tool's A. It turns off when you switch tools or select a draw method again.

## Writing text

1. Select "Text" with the button in the same group as Dodge, and set the color, A, and size (the defaults are A 255 and size 10). You do not need to change the draw method to "Freehand".
2. Press the place on the canvas where you want the bottom left of the text, and type a single line of text. If you press another place before confirming, the position changes and the text you are typing is kept.
3. Press Enter to write the text to the selected layer. With Japanese input, confirm the conversion and then press Enter again. To cancel, press Esc or switch to another tool.

## Copying an area

1. Select "Copy" and drag to enclose an area on the layer you want to copy from. Use "Rect" or "Rect Line" as the draw method.
2. If necessary, select the layer to paste into. Drag on the canvas again to move the frame, and release to paste.

The original picture remains. Transparent parts of the source are also transparent where you paste. Before confirming, you can cancel by pressing Esc, right-clicking on the canvas, or switching tools.

## Flipping horizontally or vertically

Select "Flip H" or "Flip V" with the button in the same group as Copy, and drag to enclose a rectangular area. When you release, only the inside of the frame on the selected layer is flipped in the chosen direction. Any draw method other than "Fill" works the same way. With "Fill", pressing the canvas flips the whole selected layer. It can be undone as a single operation.

## Rotating 90 degrees

Select "Rotate" with the button in the same group as Copy, and drag to enclose a rectangular area. When you release, the picture on that layer rotates 90 degrees clockwise around the top left of the frame. A wide area becomes tall, and any part that extends beyond the canvas is cut off. If there is already a picture at the destination, it is overwritten, including by transparent parts. Draw methods work as for flipping: "Fill" rotates the whole layer.

## Filling the whole browser window

Press "Window" on the top bar to expand the drawing screen to fill the whole browser window. Press it again to restore it. Windows that would extend beyond the original drawing screen move back inside. Your picture stays as it is.

## Zooming in and out

Zoom in with "＋" at the bottom left of the canvas frame, and zoom out with "−" at the bottom right. The zoom range is from 1/2 to 12 times. When the picture does not fit in the frame, drag the scroll bar handles on the right and at the bottom to move the visible area. The size of the submitted picture does not change.

Drag the "Canvas" title above the canvas to move it together with its frame, just like the toolbar. It stays inside the drawing screen and below the top bar. If it ends up under the toolbar, move the toolbar out of the way.

On a touch device, press the canvas with two fingers at the same time. Spread them to zoom in, or pinch them to zoom out. Move them together to change which part you see. The zoom changes in the same steps as the buttons. A finger that touches after you have started drawing with another finger does not zoom.

## Protecting a chosen color (masks)

Press the mask button on the toolbar to open the list and make a selection. With "Mask", places that have the specified color no longer change; with "Inverse", you can draw only on places that have that color.

The band on the button is the mask color. Select a color and then right-click the button to set it to that color. The comparison uses the colors of the selected layer, and lightly painted places are treated as the same color. Places where nothing has been drawn count as white. Masks have no effect on Fill, Merge, Copy, flipping, rotating, or Clear All.

## Erasing a rectangular area

Select "Rect Erase" with the same button as "Eraser", and drag over the area you want to erase. When you release, only the selected layer changes. "Rect" erases everything inside the frame, and "Rect Line" erases only the outline. The outline for "Rect Line" is 1 dot wide at size 0 and gets 1 dot thicker with each step up in size. A 255 makes it transparent; lowering A erases more lightly. You can also select "Oval", "Oval Line", "Freehand", "Curve", "Line", or "Bezier". With Freehand and similar methods, the maximum size is 22.

## Erasing the whole picture

Select "Clear All" with the same button as "Eraser", click the canvas, and accept the confirmation. The pictures are erased, including those on hidden layers, but the layers themselves and the background color remain. "Undo" restores the pictures on all layers at once.

## Color and opacity

- **Right-clicking the canvas:** Sets the current color to the color visible where you press (except while copying).
- **Palette:** Click to select a color. Right-click to register the current color, and Shift+click to restore the color it had at startup.
- **RGBA sliders:** Press a position or drag to set the value, and use the buttons at both ends to increase or decrease it by 1. R, G, and B are the current color, and A is the opacity. A is remembered for each tool. Right-click any of the sliders to switch the top three to H, S, and B (hue, saturation, and brightness, 0–255); right-click again to return to R, G, and B.
- **Color window:** Opens with the "Color" button on the toolbar. Choose the hue in the band on the right, and the saturation (more vivid toward the left) and brightness (brighter toward the bottom) in the square on the left. The box at the bottom shows the selected color on the left and the color just before the selection on the right.

Long-press or right-click **Color** to choose Color, Texture, or Font.

- **Texture:** Choose a tone, diagonal lines, a crosshatch, dots, or vertical or horizontal stripes to apply it to lines and fills. The pattern stays aligned to the canvas. It also applies when erasing and to effects such as Mosaic, but not to copying, merging, flipping, rotating, or Clear All. Choose None to turn it off. The patterns are original to ShiPainterNEO.
- **Font:** Choose the typeface, bold, italic, or vertical layout for the Text tool. You can also enter the name of a font installed on your device. Glyphs depend on the fonts available on your device.

## Size

In the size row, press at a height or drag to set the value, and use the ↑ and ↓ buttons to increase or decrease it by 1. The size is remembered for each tool, and the maximum differs by tool. Choosing "Rect", "Rect Line", "Oval", or "Oval Line" as the draw method raises the maximum to 254. Changing to another draw method lowers the size to the tool's usual maximum.

## Stored pens

The three slots below the size row hold the pens and erasers you use often. They start with Pencil (size 0), Eraser (size 4), and Eraser (size 9). The number in a slot is the size, and the background is the pen color. Tools in the Eraser group are shown in white.

- **Recall:** Press the slot.
- **Store:** Right-click the slot. With a finger, long-press it, or press "Right" and then the slot.
- **More slots:** Press "▼" at the right end to open 12 more slots. An empty slot shows "＋"; press it to store the current settings. Filled slots work like the first three. The list closes when you press "＋", recall a slot, or press outside it. It stays open when you store by right-clicking or long-pressing.

A slot stores the tool, draw method, color, A, size, mask, texture, and font. For tools in the Eraser group the color is not stored, so recalling them leaves the current color unchanged. The three initial entries do not change the mask, texture, or font.

Stored pens are saved in your browser and are still there the next time you open the page. Boards on the same site share them. Clearing the site's data deletes them. Shift+click a slot to return it to its initial state.

## Layers

- **Layer row:** The first click opens the layer window, and later clicks switch to the next layer. Right-click to toggle between shown and hidden.
- **Layer window:** Click a name to select the layer, use the bar to set its opacity, and use the circle to toggle between shown and hidden. Opacity has the same 256 levels as the Java version, and the displayed % is rounded down (the middle of the bar is 49%).
- **Menu:** From "Menu" in the layer window, you can use Add layer, Delete layer, Merge visible layers, and Properties (name and blend mode). The Multiply blend mode multiplies with the colors underneath, and Invert inverts the layer's colors before overlaying them.
- **Preview:** Hover the pointer over a layer name to show a reduced version of that layer's picture. Use "Show preview" in the menu to turn this on or off.
- **Reordering and merging:** Drag a layer name and release it on another layer's row to choose "Move" or "Merge". "Move" moves the layer to that position, and "Merge" combines the two into the layer whose row you released on.

### Merging an area

1. Select the layer to merge the pictures into. Hide any layers you do not want to merge.
2. Select "Merge" with the button in the same group as Dodge. The draw method is "Rect" or "Rect Line".
3. Drag on the canvas to enclose an area, then release. Only the inside of the frame is merged into the selected layer. Pictures outside the area, hidden pictures, and the number of layers do not change.

At least two visible layers are required. If the opacity of the destination layer is less than 100%, the result may look fainter after merging.

### Merging the visible layers

Select "Merge visible layers" from "Menu" in the layer window and accept the confirmation. All visible layers are merged into the selected layer, and the other visible layers become transparent. The number of layers does not change. The opacity of the visible layers becomes 100%, and the blend mode of the selected layer becomes Normal. Hidden layers do not change.

## Undoing and redoing

| Operation | Button | Keys |
| --- | --- | --- |
| Undo | Undo | Ctrl+Z, Ctrl+U |
| Redo | Redo | Ctrl+Y, Ctrl+Alt+Z |

You can undo operations that change the picture (lines, shapes, fills, text, erasing, pasting, merging, flipping, rotating, and Clear All) and changes to layer opacity, visibility, and order. Changes to a layer's name or blend mode cannot be undone. Adding or deleting a layer clears the undo and redo history up to that point. The number of times you can undo depends on the board's settings (89 by default).

When you continue a picture whose drawing steps were saved, you can also undo operations from previous sessions. Consecutive changes to layer opacity, visibility, and order are undone together in one step. If you undo an operation and then submit, it is also removed from the steps.

## Recovering an unfinished picture

Changes to the picture or layers are saved in your browser after about 3 seconds. The page also saves when it becomes hidden, for example when you switch tabs. A stroke is saved only after you finish it. If a draft is available, opening the same drawing screen on the same device and in the same browser prompts you to resume it. If you accept, the layers are restored too. If you decline, the draft remains until new changes overwrite it.

- Reopen the canvas at the same size. If you were continuing a posted picture, select the same original picture.
- A successful submission deletes the draft. A draft last saved 7 days ago or more is deleted the next time you open a drawing screen.
- If you draw the same picture in two tabs, only the last saved draft is kept.
- Drafts are lost when you close all private windows or clear the site's data.
- On a shared device, the next person may also be asked whether to continue your picture.

## Submitting

Press "Upload" on the top bar and accept the confirmation to send the visible picture to the board. Once it has been sent, you move to the page chosen by the board. If the board returns an error or the picture could not be sent, a message tells you so and you stay on the drawing screen. You can press "Upload" again.

If the board supports it, the layer structure is saved as well, and the original layers are restored when you continue the picture. Hidden layers are also saved.

If the board is set to record animations, the drawing steps are also saved, and anyone can play them back. Operations you reversed with "Undo" are not kept, but pictures erased with Eraser or "Clear All" and pictures on deleted layers remain in the steps. If you drew something you do not want others to see, reverse it with "Undo", or redraw the picture with a setting that does not record animations.

## Watching an animation

When you open the playback screen, playback starts in the order the picture was drawn.

- **Pause / Play:** Stops partway through and continues from there.
- **Restart:** Returns to a blank canvas and plays from the beginning.
- **To end:** Shows the finished picture.
- **Seek bar:** This is the bar with the progress count (such as "18/38") on it. Drag the handle to jump to any point. If the animation is playing, it continues from where you release the handle. If it is paused or has finished, it stays at that point until you press "Play".
- **Speed:** Choose from Fastest, Fast, Normal, and Slow.

## What you cannot do yet

Differences from the Java version are listed in [Differences from the Java version](java-differences.md).

- Undoing operations from previous sessions when you continue a picture whose drawing steps were not saved

If something does not work as expected, see [Troubleshooting](troubleshooting.md).
