# Differences from the Java version

[日本語](../java-differences.md) · English · [简体中文](../zh-Hans/java-differences.md) · [繁體中文](../zh-Hant/java-differences.md) · [한국어](../ko/java-differences.md) · [Español](../es/java-differences.md) · [Português](../pt/java-differences.md)

ShiPainterNEO aims for the same appearance, operation, and drawing feel as the Java version of Shi-Painter (the normal edition). However, there are the following differences, described in two categories.

- **Intentional changes:** Things changed on purpose, either to avoid using the Java version's assets or to fix defects in the Java version.
- **Small differences:** Places where differences of a few levels remain, such as in color density, because the drawing methods were worked out by measuring the Java version from the outside.

For how the Java version's behavior was investigated, see [How it works (Japanese)](../architecture.md#java版に合わせる方法).

## Intentional changes

| Item | Java version | ShiPainterNEO | Reason |
| --- | --- | --- | --- |
| Images on the tool and draw method buttons | The Java version's images | Originally drawn images (SVG) | To avoid using the Java version's resource images |
| Names of tools and draw methods | Shortened to 2 or 3 characters, such as 「覆焼」 (Dodge), 「コピ」 (Copy), 「手書」 (Freehand), and 「Bz曲」 (Bezier) | 「覆い焼き」 (Dodge), 「コピー」 (Copy), 「手書き」 (Freehand), 「ベジェ」 (Bezier), and so on | To make them easier to understand |
| Color of the line art on buttons and the size arrows | Lines are black; arrows are the current color | Both use the toolbar text color (`tool_color_text`) | To keep them visible when the board's CSS sets a dark color scheme |
| Ein patterns | The Java version's images (patterns like clouds, dots, blurred circles, and flowers) | Originally made patterns of the same kinds, sizes, and densities | To avoid using the Java version's resource images. The stamp positions, spacing, and color blending are the same as in the Java version |
| Name of the Blur tool | 「暈し」 (Blur, written in kanji) | 「ぼかし」 (Blur, written in hiragana) | The kanji is hard to read, so it was changed to hiragana |
| Mosaic opacity | The block's opacity is the low 8 bits of the sum rather than the average, so opaque pictures become whitish and see-through. At A 150 they disappear | Averaged, like the colors. Opaque pictures stay opaque | It is considered a defect in the Java version. As a result, colors come out denser than in the Java version on opaque pictures |

## Small differences

The drawing methods were made by performing fixed operations in the Java version, measuring the resulting pixels, and working out the rules. The Java version's internal calculations (such as rounding) cannot be known this way, so the following differences remain. Values are levels from 0 to 255 on a white background.

| Tool | Same as the Java version | Remaining differences |
| --- | --- | --- |
| Pencil | The dots a line passes through, the tip shape, no overlapping within a single stroke, and how strokes overlap (rounding confirmed with the 14 palette colors) | Overlapping lines of different colors with A other than 60, 125, or 200 has not been measured |
| Water | Brush shape, density of a single press at A 255, stamping positions, and how colors underneath are picked up | Line density differs by up to 6 levels. On transparent places it comes out 2 to 4 levels lighter |
| Airbrush | Brush shape, stamping interval, and color blending | When A is an intermediate value, the density of a single press is off by ±1 level. Slowly drawn lines come out about 3 levels darker |
| Pen | Brush shape, stamping positions and count, and color blending | Off by ±2 levels where there are many fractions. At the joints of polylines the Java version sometimes stamps one extra time, which is not reproduced (curves at large sizes are about 3 levels lighter on average, and the edge at the end of a line can be off by a large amount) |
| Ein | Stamp positions and spacing, and color blending | The patterns (see the table above). When A is an intermediate value, it comes out about 1 level darker |
| Mosaic | Affected area, block size and position, and block color | Opacity (see the table above) |
| Dodge | Brush shape, lightening ratio, and stamping interval | For the stamping interval at sizes 14 to 17, the measured lines were too short to narrow the candidates down to one. Line brightness differs by about ±2 levels. Handling of semi-transparent places has not been measured |
| Burn | Brush shape, darkening ratio, and stamping interval (same as Dodge) | Same as Dodge. The value of a single press is off by ±1 level |
| Blur | Blurred area and calculation, pressed points, and line spacing | The weak blur when moving in large steps of 8 dots or more is not reproduced. When A is an intermediate value, lines are off by several levels |
| Text | Pressing the canvas opens a single-line input box, and pressing another place moves it | Confirming and drawing the text follow the browser version of NEO. Glyph shapes depend on the browser and the device's fonts |
| Merge | Merges only the inside of the rectangle from the visible layers into the selected layer. The color calculation, and overlaying as Normal without using blend modes | Supports "Rect" and "Rect Line". If there are also visible layers above the selected layer, the Java version produces colors as if the selected layer's opacity were applied once more. The rule is unknown, so this is not reproduced |
| Merge visible layers | Merges the visible layers into the selected layer, makes the others transparent, and sets the opacity to 100%. The colors of Normal and Invert layers | Multiply layers are approximated with a formula worked out by measuring the Java version. The visible difference is within 1 level |
| Rotate | Rotates 90 degrees clockwise around the top left of the frame | Pixels beyond the edge of the canvas are cut off. The wraparound to the opposite side seen in the Java version is not reproduced |
| Draw methods for flipping and rotating | "Fill" affects the whole selected layer; the others affect the enclosed rectangle | "Bezier" also sets the area with a single drag. The Java version needs two more clicks after the drag |
| Soft Erase | Erases more strongly toward the center, and gets fainter with repeated passes | The amount erased is an approximation. The weak 4-dot cycle seen in the Java version with lines at size 17 is not reproduced |
| Rect Erase | "Rect" erases everything inside the frame and "Rect Line" erases only the outline from the selected layer. Other draw methods erase in the same way as "Eraser" | The differences are the same as those of "Eraser" for each draw method |
| Curve | Draws a smooth line through the points you dragged over, up to 3/4 of the last segment | The path matches to within about 1 dot. The 1 extra dot the Java version places at steps in thin lines is not reproduced |
| Line | Draws from where you press to just before where you release, with the same dots as Freehand | When released outside the canvas, some places are off by 1 dot from the Java version |
| Rect, Rect Line | Fills the enclosed rectangle (for Rect Line, an outline of "size + 1" dots on the inside) uniformly, with the same blending as Pencil. Eraser and Soft Erase erase. Mosaic, Dodge, Burn, and Blur apply their effect to the area, and Water does nothing | Mosaic opacity is averaged, as with the brush (see the table above) |
| Oval | Fills or erases an oval that fits in the enclosed rectangle, with the same blending as Rect | The edge of the oval differs from the Java version by 1 dot in places. The size when enclosing beyond the edge of the canvas may also differ by 1 dot |
| Oval Line | Fills or erases the outline of an oval with a thickness that depends on the size. Corresponds to 「線楕」 (Oval) in the Java version, renamed 「線楕円」 (Oval Line) | The inner and outer edges of the outline differ from the Java version by 1 dot in places |
| Fill | On the selected layer, fills the area connected vertically and horizontally that has the same color as the place pressed, with the same blending as Pencil. Corresponds to 「塗潰」 (Fill) in the Java version, renamed 「塗潰し」 (Fill) | Eraser, Soft Erase, and Rect Erase erase the area. Only Pencil and Airbrush fill. The Java version does not erase if the place pressed exactly matches the current color and A, but here it does. The Java version's Pen changes only the 1 dot pressed, which is not reproduced |
| Window (Float) | Detaches the drawing screen from the page to use more space | The Java version opens it in a separate window, but here it expands to fill the whole browser window, as in PaintBBS NEO. No confirmation is shown |
| Zooming in and out | Zooming in by 1x steps and out to 1/2, keeping the top-left position, how the frame expands, and the scroll bars | The zoom range is from 1/2 to 12 times. The Java version's 1/3 is not available because thin lines disappear from the display in browsers. The Java version's flag button at the top right of the frame is not included because its role is unknown. The title for moving the frame is original to ShiPainterNEO |
| Masks | Protects, or draws only on, places where the layer's pixel color matches. Ignores opacity and treats transparent places as white. Fill, Copy, Flip H, and Rotate do not follow the mask | Flip V and Merge have not been measured, and are assumed not to follow the mask, like Copy and the others. With "Inverse" for Water, Dodge, and Burn, the Java version stops changing a place once its color has changed, but here strokes can build up as with the other brushes |
| Bezier | Drag to set the start and end points, set the control points with the next two clicks, and show the shape until it is final | The curve is approximated by a polyline that divides it into 25 equal parts. The path is off by about 1 dot from the Java version in places, and the 1 extra dot the Java version places at steps in thin lines is not reproduced |

The displayed colors of overlaid layers and the layer opacity levels (256 levels, with the displayed % rounded down) are the same as in the Java version.

Small differences in the screen and operation:

- **Texture and Font:** As in the Java version, you choose them by long-pressing Color. The window designs and the texture patterns (16 kinds) are our own, and they have not been compared with the Java version in detail.
- **Stored pens:** In the Java version, you choose them by long-pressing Color. Here, three slots are placed below the size row, as in PaintBBS NEO, and "▼" opens 12 more.
- **RGBA sliders and size row:** Because the base width differs from the Java version, only the proportional relationship is matched for how much the value changes per dot of movement. There is no red frame during operation.
- **Draw method for Copy and Text:** In the Java version, the draw method button is blank for Copy. Here it shows "Rect" so you can tell how the area is enclosed. In the Java version, choosing another draw method for Copy or Text turns it into a tool that draws ordinary lines and shapes; this is not reproduced.
- **Switching tools:** In the Java version, each press of the selected tool button switches to the next tool in the same group. Here it opens a list to choose from, like the draw method and mask buttons.
- **Draw method and mask lists:** In addition to holding down, choosing, and releasing as in the Java version, pressing the button keeps the list open so you can press an item to select it. Buttons that open a list are marked "▼".
- **Undo:** The number of times you can undo is determined by the same formula as in the Java version, but the Java version's memory saving (`undo_in_mg`), which stores old history together, is not reproduced.
- **Color window:** The gradient steps in the square and the color of the circle at the selected position are not exactly the same as in the Java version. The colors selected are the same. The button is named "Color".
- **Submitting:** The button is named "Upload", and the confirmation reads "Submit your picture?". The PNG sent is RGBA with an opacity of 255, not RGB as in the Java version. The colors are the same. No progress window is shown while sending. Thumbnails and JPEGs are not sent.
- **Saving layers:** The file for continuing a picture uses an original format (npch). It stores the layer pictures and the drawing steps. It is not compatible with the Java version's animation files.
- **Playing animations:** The appearance and operation of the playback screen are original. For shapes, fills, copies, text, and so on, only the result appears, not the process of drawing it.
- **Deleting layers:** How layers are numbered when added after a deletion, and deletion when there is only one layer, have not been confirmed in the Java version.
