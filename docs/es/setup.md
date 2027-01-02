# Integración en un tablón

[日本語](../setup.md) · [English](../en/setup.md) · [简体中文](../zh-Hans/setup.md) · [繁體中文](../zh-Hant/setup.md) · [한국어](../ko/setup.md) · Español · [Português](../pt/setup.md)

Esta guía está dirigida a quienes integran ShiPainterNEO en un tablón de dibujo. La forma de integrarlo y los parámetros de inicio se ajustan a la última versión de [PaintBBS NEO](https://github.com/funige/neo).

## Requisitos

- `dist/s-neo.js` y `dist/s-neo.css` (los archivos distribuidos en las versiones publicadas o los generados con `pnpm build` según las instrucciones de [Desarrollo](../development.md) (en japonés))
- Un navegador compatible con ES2020 y Pointer Events

## Cómo integrarlo

1. Cargue `s-neo.css` y `s-neo.js` en la página.
2. Coloque el elemento de inicio en el lugar donde quiera mostrar la pantalla de dibujo. El elemento de inicio es un elemento `applet` o `applet-dummy` con `name="paintbbs"`, o un elemento con la clase `neo-applet-paintbbs`. Si hay varios en la página, solo se usa el primero en el orden del documento.
3. Cuando termina de cargarse la página, el elemento de inicio se sustituye por la pantalla de dibujo.

Para pasar los parámetros de inicio con etiquetas `param`:

```html
<link rel="stylesheet" href="s-neo.css">
<script src="s-neo.js"></script>

<applet-dummy name="paintbbs" width="520" height="460">
  <param name="image_width" value="300">
  <param name="image_height" value="300">
</applet-dummy>
```

Para pasar los parámetros de inicio con un script:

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

Si `Neo.params` (o su alias `Neo.param`) no está vacío, tiene prioridad sobre las etiquetas `param`. El tamaño total de la pantalla de dibujo se determina con los atributos `data-width` y `data-height` o, si no existen, con los atributos `width` y `height`; si no hay ninguno, es de 450×470 px.

## Parámetros de inicio

Todos los valores se tratan como cadenas de texto. A los colores formados por `#` y 5 dígitos hexadecimales se les añade un 0 al principio (`#12345` → `#012345`), y `TRUE` y `FALSE` se pasan a minúsculas.

| Parámetro | Contenido | Valor predeterminado |
| --- | --- | --- |
| `image_width`, `image_height` | Anchura y altura del lienzo (px) | 300 |
| `image_bkcolor` | Color de fondo del lienzo | `#ffffff` |
| `layer_count` | Número de capas al iniciar | 2 |
| `undo`, `undo_in_mg` | Número de veces que se puede deshacer. Es una menos que el valor de `undo` redondeado hacia arriba a un múltiplo de `undo_in_mg` | 90, 15 |
| `color_1` a `color_14` | Colores iniciales de la paleta | Los mismos 14 colores que la versión Java |
| `color_bk` | Color de fondo de la pantalla de dibujo | `#ccccff` |
| `color_bk2` | Color de la cuadrícula del fondo de la pantalla de dibujo | `#bbbbff` |
| `tool_color_button` | Color de fondo de los botones de herramientas | `#e8dfae` |
| `tool_color_button2` | Color de fondo de los botones de método de dibujo y de máscara, de los botones de los extremos de los controles deslizantes, de la fila de tamaño y de las casillas vacías y el «▼» de los pinceles guardados | `#f8daaa` |
| `tool_color_text` | Color del texto de la barra de herramientas, de los dibujos de línea de los botones y de las flechas de tamaño | `#773333` |
| `tool_color_frame` | Color del marco de la barra de herramientas | `#000000` |
| `tool_color_bar` | Color de base de los controles deslizantes y de la fila de capas | `#ddddff` |
| `window_color_bar` | Color de fondo de la zona del título de las ventanas y del lienzo | `#6666ff` |
| `window_color_bar_text` | Color del texto del título de las ventanas y del lienzo | `#ffffff` |
| `window_color_bk` | Color de fondo de las ventanas y de la barra superior | `#cfcfff` |
| `window_color_text` | Color del texto de las ventanas y de la barra superior | `#505078` |
| `window_color_frame` | Color del marco de las ventanas y del lienzo | `#000000` |
| `color_bar` | Color del tirador de las barras de desplazamiento del marco del lienzo | `#6f6fae` |
| `neo_language` | Idioma de la interfaz. `ja`, `en`, `zh-Hans`, `zh-Hant`, `ko`, `es` o `pt` ([Idioma de la interfaz](#idioma-de-la-interfaz)) | Atributo `lang` del tablón |
| `image_canvas` | URL de la imagen fija que se coloca a tamaño original en la capa inferior al iniciar. Las URL relativas toman como base la página. Las imágenes de otro origen requieren CORS | Ninguno |
| `pch_file` | URL del archivo (npch) recibido en un envío. Se inicia restaurando las capas, sin usar `image_canvas` ni `layer_count`. Si no se puede cargar, se inicia con la imagen de `image_canvas` | Ninguno |
| `thumbnail_type` | Si es `animation`, al enviar se manda también el archivo (npch) con las capas y los pasos del dibujo | Ninguno |
| `neo_record_steps` | Si es `false`, no se incluyen los pasos del dibujo en el npch. Las capas sí se incluyen | `true` |
| `neo_max_pch` | Límite de la suma del encabezado extendido, el PNG y el npch (MB). Si se supera, se pregunta si se quieren excluir los pasos o enviar solo el dibujo. Con 0 o menos no hay límite | Ninguno |
| `neo_confirm_unload` | Si es `true`, siempre se pide confirmación antes de cerrar la página cuando hay un dibujo sin enviar. Si no se indica, solo se pide cuando el guardado automático no ha terminado | `false` |
| `neo_emulate_security_error` | Si es `true`, se rechazan los envíos con muy pocas operaciones o muy poco tiempo. También hace falta `security_url` | `false` |
| `security_click` | Número mínimo de operaciones de dibujo necesarias para enviar. También cuentan las deshechas | Ninguno |
| `security_timer` | Segundos mínimos necesarios desde que se abre la pantalla de dibujo hasta el envío | Ninguno |
| `security_url` | Página a la que se pasa cuando se rechaza el envío. El dibujo se guarda automáticamente y se puede continuar al volver a la pantalla de dibujo | Ninguno |
| `url_save` | Destino del envío. Toma como base la URL de la página | Ninguno |
| `url_exit` | Página a la que se pasa después de enviar correctamente | `finish.cgi` |
| `send_header` | Encabezado extendido que se manda al enviar | Ninguno |
| `send_header_image_type` | Si es `true`, añade `image_type=png&` | `false` |
| `send_header_count` | Si es `true`, añade al encabezado extendido `count=<cantidad>&` con el número de operaciones al enviar. También cuenta las operaciones deshechas | `false` |
| `send_header_timer` | Si es `true`, añade al encabezado extendido el tiempo transcurrido al enviar como `timer=<milisegundos>&` | `false` |
| `header_magic` | Carácter identificador al principio de los datos enviados | `S` |
| `neo_show_right_button` | Si es `true`, muestra en el borde derecho de la pantalla el botón «Der.», que sustituye al clic derecho, también en dispositivos no táctiles | `false` |
| `neo_send_with_formdata` | Si es `true`, envía un FormData con `header` (encabezado extendido) y `picture` (PNG) | `false` |
| `neo_validate_exact_ok_text_in_response` | Si es `true`, el envío se considera fallido cuando la respuesta no es `ok` | `false` |

### Cambiar los colores con CSS

Igual que en PaintBBS NEO, también se pueden cambiar los colores con el CSS del tablón. Si tiene un tema para PaintBBS NEO, puede usarlo tal cual.

```css
.NEO .color_bk { color: #999; }
.NEO .color_bk2 { color: #567; }
.NEO .window_color_bk { color: #333; }
```

Los nombres de las clases son los mismos que los de los parámetros `color_bk`, `color_bk2` y `color_bar` de la tabla anterior y los que empiezan por `tool_color_` y `window_color_`. En todas las clases se especifica con `color`. Si el mismo color se especifica también con un parámetro de inicio, se usa el parámetro de inicio. El CSS debe estar cargado antes del inicio.

La clase `tool_color_button2` no se usa; en su lugar se usa el color de `tool_color_button`. En los temas para PaintBBS NEO suele ser un color oscuro, y los botones de método de dibujo y de máscara parecen ya seleccionados. Si quieres un color distinto, especifícalo con el parámetro de inicio.

Los colores que empiezan por `window_color_` no existen en PaintBBS NEO, por lo que, si no se especifican en ningún sitio, se completan con el color de las clases siguientes.

| Color | Clase con la que se completa |
| --- | --- |
| `window_color_bk` | `color_icon` |
| `window_color_text`, `window_color_bar_text` | `color_text` |
| `window_color_bar` | `color_bar` |
| `window_color_frame` | `tool_color_frame` |

Los parámetros que no aparecen aquí se leen, pero todavía no se usan.

## Elementos disponibles desde scripts

- `Neo` (`window.Neo`, `document.neo`): contiene `version`, `config` (los parámetros de inicio leídos), `params`, `init()` y `start()`. `init()` devuelve `true` si encuentra el elemento de inicio y `start()` lo sustituye por la pantalla de dibujo. Se llaman automáticamente al cargar la página, así que normalmente no hace falta llamarlos.
- `Neo.getColors()`, `Neo.setColors(colors)`, `Neo.setColor(color)`: leen y cambian los colores, por ejemplo desde un panel de paletas del tablón. Se pueden usar cuando la pantalla de dibujo está abierta.
  - `getColors()` devuelve los 14 colores de la paleta como `#rrggbb`, separados por saltos de línea. El orden es izquierda y derecha, desde la fila superior.
  - `setColors()` sustituye la paleta por una cadena con el mismo formato. También cambian los colores que se restauran con Shift+clic; el color actual no cambia. Los colores que falten y los valores que no sean `#rrggbb` se dejan como están. Después, ningún color de la paleta queda seleccionado.
  - `setColor()` cambia el color actual. Si hay un color de la paleta seleccionado, también cambia. Indique el color como `#rrggbb`; los demás formatos se ignoran.
- `Neo.resizeCanvas()`: llámelo después de cambiar el tamaño de la pantalla de dibujo (`#neo-container`), por ejemplo con el CSS de la página. El marco del lienzo y las ventanas se recolocan según el nuevo tamaño. El dibujo y el zoom no cambian.
- `paintBBSCallback`: si en la página hay una función con este nombre, se llama a `paintBBSCallback("start")` al iniciarse la pantalla de dibujo. Después del inicio, `document.paintbbs` también pasa a ser `Neo`. Al enviar, se llama de la siguiente manera.
  - `paintBBSCallback("check")`: al pulsar «Enviar». Si devuelve `false` o `0`, no se envía; si devuelve `true` o `1`, se envía sin pedir confirmación.
  - `paintBBSCallback("header")`: justo antes de enviar. Si devuelve una cadena no vacía, se envía como encabezado extendido en lugar de `send_header`.
- `neo:fullscreenchange`: evento que llega a `document` cuando se cambia la vista con «Ventana». `event.detail.fullscreen` es `true` si ocupa toda la ventana y `false` si se ha restaurado.
- `Neo.handleExit`: si se le asigna una función, se llama a esta después de enviar correctamente, en lugar de cambiar de página.

## Idioma de la interfaz

La interfaz puede mostrarse en japonés, inglés, chino simplificado, chino tradicional, coreano, español y portugués. El idioma se decide en este orden.

1. El parámetro de inicio `neo_language`
2. El atributo `lang` del elemento de inicio o del elemento más cercano que lo contenga. Normalmente es el idioma del tablón, como en `<html lang="en">`
3. Si no hay ninguno de los dos, japonés

También se pueden especificar idiomas con región, como `en-US`, `zh-TW` o `pt-BR`. `zh` es chino simplificado, y `zh-TW`, `zh-HK` y `zh-MO` son chino tradicional. Con los idiomas no admitidos se muestra en inglés. Lo mismo vale para la pantalla de reproducción. El idioma se decide al iniciar.

## Recepción de los envíos

Al pulsar «Enviar», el dibujo visible (la imagen de las capas visibles superpuestas sobre el color de fondo) se convierte en PNG y se manda por POST a `url_save`. Se añade el encabezado `X-Requested-With: PaintBBS`. El cuerpo tiene el mismo formato que la versión Java de Shi-Painter y se ordena como sigue. Las longitudes son de 8 dígitos decimales rellenados con ceros.

1. Carácter identificador (`header_magic`, `S` de forma predeterminada)
2. Longitud del encabezado extendido y encabezado extendido
3. Longitud del PNG, `\r\n` y PNG
4. Solo si `thumbnail_type` es `animation`, longitud del npch y npch

Si `neo_send_with_formdata` es `true`, se envía en su lugar con FormData. El npch va en `pch`.

Por ejemplo, si activa `send_header_timer` y `send_header_count`, el encabezado extendido tendrá la forma `timer=3391&count=2&…`. Con FormData, la misma cadena va en el campo `header`, no en un encabezado HTTP. `timer` se mide en milisegundos, mientras que el límite de envío `security_timer` se mide en segundos. Al recuperar un borrador del navegador se suman las operaciones y el tiempo hasta el último guardado, pero no el tiempo con la página cerrada ni la sesión anterior si se continúa un dibujo ya publicado.

La respuesta se trata de la siguiente manera.

- Alguna línea contiene solo `error` y le sigue otra línea: se muestra el texto que viene después y se permanece en la pantalla de dibujo.
- Empieza por `URL:`: se pasa a la URL que viene después.
- En los demás casos: se pasa a `url_exit`.

## Guardar las capas y continuar el dibujo

1. Especifique `thumbnail_type` = `animation` en los parámetros de inicio. No lo especifique en un tablón que no admita la recepción del archivo.
2. Guarde el npch recibido en el envío emparejado con el PNG. Su contenido es binario y los primeros 4 bytes son `NPCH`.
3. En la página para continuar el dibujo, especifique la URL del npch en `pch_file` y la URL del PNG en `image_canvas`.

Si se reanuda desde un npch que incluye los pasos, también se pueden deshacer con «Deshacer» las operaciones de las sesiones anteriores.

El npch incluye también las capas ocultas, las partes que no se ven por quedar tapadas por otros dibujos y lo que se borró durante el proceso. Si lo coloca en un lugar público, quien lo obtenga podrá verlo.

## Reproducir la animación

En la pantalla de reproducción, cargue `s-neo.css` y `s-neo.js` y coloque un elemento de inicio con el nombre `pch`. Se escribe igual que para la pantalla de dibujo; si usa `Neo.params`, especifique los valores en `pch`. No se puede usar en una página que tenga un elemento de inicio `paintbbs`.

```html
<div class="neo-applet-pch">
  <param name="image_width" value="300">
  <param name="image_height" value="300">
  <param name="pch_file" value="img/1.npch">
</div>
```

| Nombre | Contenido | Valor predeterminado |
| --- | --- | --- |
| `image_width`, `image_height` | Tamaño del dibujo. Si no coincide con el del npch, no se puede reproducir | `300` |
| `pch_file` | URL del npch | Ninguno |
| `speed` | Velocidad inicial. Si es negativo, máxima; si es 10 o más, lenta; en los demás casos, normal | Normal |
| `image_bkcolor` | Color de fondo del dibujo | `#ffffff` |
| `window_color_bk`, `window_color_text` | Colores de fondo y de texto de los controles situados bajo el dibujo | `#cfcfff`, `#505078` |

La pantalla se ajusta a la anchura del dibujo y se reduce si el lugar donde se coloca es más estrecho.

Para saber si el npch incluye los pasos, consulte su cabecera. Los bytes 5 a 8 son la longitud de la cabecera (32 bits, little-endian) y, a partir del byte 9, hay un JSON que contiene `animation` si hay pasos.

## Lo que aún no se admite

No se envían miniaturas ni JPEG. Todavía no se admite `security_post`.

El número de operaciones y el tiempo solo se comprueban en el navegador. Los envíos malintencionados deben bloquearse también en el lado que los recibe.
