# Solución de problemas

[日本語](../troubleshooting.md) · [English](../en/troubleshooting.md) · [简体中文](../zh-Hans/troubleshooting.md) · [繁體中文](../zh-Hant/troubleshooting.md) · [한국어](../ko/troubleshooting.md) · Español · [Português](../pt/troubleshooting.md)

## Para quienes dibujan

| Síntoma | Qué comprobar |
| --- | --- |
| No se dibuja al pulsar el lienzo | Compruebe en [las herramientas disponibles](usage.md#dibujar) que no haya elegido un método de dibujo que no se pueda usar con la herramienta seleccionada. |
| No se puede combinar | El método de dibujo debe ser «Cuadro» o «Marco». Compruebe que haya al menos dos capas visibles y que una de ellas esté seleccionada. |
| No se escribe el texto de Texto | Confirme con Enter después de escribir. Durante la conversión del japonés, confirme la conversión y pulse Enter otra vez. El texto no se ve si A es 0, si la capa está oculta o si el texto queda fuera del lienzo. |
| No se puede dibujar con Pluma | No dibuja con solo pulsar. Empieza a dibujar al desplazarse 4 píxeles o más en vertical u horizontal desde el punto pulsado. Con el método predeterminado, «Curva», el final de la línea se dibuja con un poco de retraso hasta que suelta. |
| No se ve la línea | Compruebe que el A de la herramienta seleccionada no sea 0 y que la capa seleccionada no esté oculta (opacidad 0%). |
| No se puede deshacer | Al añadir o eliminar una capa, se pierde el historial anterior. El número de veces que se puede deshacer también tiene un límite. |
| Se cerró la página antes de enviar | Vuelva a abrir la pantalla de dibujo con el mismo tamaño, en el mismo dispositivo y navegador. Puede continuar desde el [dibujo guardado automáticamente](usage.md#recuperar-un-dibujo-sin-terminar). |
| No se puede enviar el dibujo | Si aparece «No se pudo enviar el dibujo.», espere un poco y pulse «Enviar» otra vez. El dibujo permanece en la pantalla. Si el problema continúa, avise al administrador del tablón. |

## Para quienes lo integran en un tablón

- **No aparece la pantalla de dibujo:** compruebe que `s-neo.js` esté cargado y que exista el elemento de inicio (un elemento `applet` o `applet-dummy` con `name="paintbbs"`, o un elemento con la clase `neo-applet-paintbbs`). En la pantalla de reproducción de la animación, es un elemento con `name="pch"` o con la clase `neo-applet-pch`.
- **Los parámetros de inicio no surten efecto:** si se define `Neo.params`, no se leen las etiquetas `param`. Defina `Neo.params` después de cargar `s-neo.js` y antes de que termine de cargarse la página. Puede comprobar los valores en `Neo.config`.
- **El tamaño de la pantalla de dibujo no es el esperado:** los atributos `data-width` y `data-height` tienen prioridad sobre los atributos `width` y `height`.
- **El aspecto se descompone:** compruebe que `s-neo.css` esté cargado.

Para conocer los parámetros disponibles, consulte [Integración en un tablón](setup.md).
