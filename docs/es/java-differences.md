# Diferencias con la versión Java

[日本語](../java-differences.md) · [English](../en/java-differences.md) · [简体中文](../zh-Hans/java-differences.md) · [繁體中文](../zh-Hant/java-differences.md) · [한국어](../ko/java-differences.md) · Español · [Português](../pt/java-differences.md)

ShiPainterNEO aspira a tener el mismo aspecto, el mismo manejo y el mismo trazo que la versión Java de Shi-Painter (edición normal). Sin embargo, existen las diferencias siguientes, que se describen separadas en dos tipos.

- **Cambios intencionados:** lo que se ha cambiado a propósito para no usar los materiales de la versión Java o para corregir defectos de esta.
- **Pequeñas diferencias:** lo que conserva una diferencia de unos pocos niveles, por ejemplo en la intensidad del color, porque la forma de dibujar se ha deducido midiendo la versión Java desde fuera.

Para saber cómo se investiga el comportamiento de la versión Java, consulte [Funcionamiento interno](../architecture.md#java版に合わせる方法) (en japonés).

## Cambios intencionados

| Elemento | Versión Java | ShiPainterNEO | Motivo |
| --- | --- | --- | --- |
| Imágenes de los botones de herramientas y de método de dibujo | Imágenes de la versión Java | Imágenes dibujadas expresamente (SVG) | Para no usar las imágenes de recursos de la versión Java |
| Nombres de las herramientas y de los métodos de dibujo | Abreviados a 2 o 3 caracteres, como «覆焼» (aclarar), «コピ» (copiar), «手書» (a mano) y «Bz曲» (curva de Bézier) | «覆い焼き» (Aclarar), «コピー» (Copiar), «手書き» (A mano), «ベジェ» (Bézier), etc. | Para que se entiendan mejor |
| Color de los dibujos de línea de los botones y de las flechas de tamaño | Las líneas son negras y las flechas tienen el color actual | Ambos usan el color del texto de la barra de herramientas (`tool_color_text`) | Para que se vean aunque el CSS del tablón use colores oscuros |
| Motivos de Ein | Imágenes de la versión Java (motivos parecidos a nubes, puntos, círculos difuminados y flores) | Motivos propios de los mismos tipos, tamaños e intensidades | Para no usar las imágenes de recursos de la versión Java. Las posiciones y los intervalos de estampado y la superposición de colores son iguales que en la versión Java |
| Nombre de la herramienta de difuminado | 暈し (difuminar, en kanji) | ぼかし (en hiragana; «Difuminar» en español) | Se ha pasado a hiragana porque la lectura no resulta evidente |
| Opacidad de Mosaico | La opacidad del bloque no es el promedio, sino los 8 bits inferiores de la suma, por lo que un dibujo opaco se vuelve blanquecino y translúcido. Con A150 desaparece | Se usa el promedio, igual que con el color. Un dibujo opaco sigue siendo opaco | Porque se considera un defecto de la versión Java. Por eso, sobre un dibujo opaco el color sale más intenso que en la versión Java |

## Pequeñas diferencias

La forma de dibujar se ha creado realizando operaciones determinadas en la versión Java, midiendo los píxeles resultantes y deduciendo las reglas. Como no se conocen los cálculos internos de la versión Java (el redondeo, por ejemplo), quedan las diferencias siguientes. Los valores son niveles de 0 a 255 sobre fondo blanco.

| Herramienta | Igual que en la versión Java | Diferencia restante |
| --- | --- | --- |
| Lápiz | Píxeles por los que pasa la línea, forma de la punta, ausencia de acumulación dentro de una misma línea, superposición (redondeo comprobado con los 14 colores de la paleta) | No se han medido los sitios donde se superponen líneas de distinto color con un A distinto de 60, 125 y 200 |
| Acuarela | Forma del pincel, intensidad de una pulsación con A255, posiciones de los toques, forma de tomar el color de debajo | La intensidad de la línea difiere en 6 niveles o menos. Sobre zonas transparentes sale de 2 a 4 niveles más tenue |
| Aerógrafo | Forma del pincel, intervalo entre toques, superposición de colores | Con valores intermedios de A, la intensidad de una pulsación se desvía ±1 nivel. Las líneas trazadas despacio salen unos 3 niveles más intensas |
| Pluma | Forma del pincel, posiciones y número de toques, superposición de colores | Se desvía ±2 niveles donde hay muchas fracciones. En las uniones de una línea quebrada, la versión Java a veces da un toque más, y esto no se reproduce (en curvas de tamaño grueso sale unos 3 niveles más tenue de media, y puede desviarse mucho en el borde del final de la línea) |
| Ein | Posiciones e intervalos de estampado, superposición de colores | Motivos (tabla anterior). Con valores intermedios de A sale alrededor de 1 nivel más intenso |
| Mosaico | Área afectada, tamaño y posición de los bloques, color de los bloques | Opacidad (tabla anterior) |
| Aclarar | Forma del pincel, proporción en que aclara, intervalo entre toques | De los intervalos entre toques, los de los tamaños 14 a 17 no se han podido reducir a un solo candidato porque las líneas medidas eran cortas. La luminosidad de la línea difiere en unos ±2 niveles. No se ha medido el tratamiento de las zonas semitransparentes |
| Oscurecer | Forma del pincel, proporción en que oscurece, intervalo entre toques (igual que en Aclarar) | Igual que en Aclarar. El valor de una pulsación se desvía ±1 nivel |
| Difuminar | Área y cálculo del difuminado, punto pulsado, intervalo de la línea | No se reproduce el difuminado débil que aparece al mover en saltos grandes de 8 píxeles o más. Con valores intermedios de A, la línea se desvía unos pocos niveles |
| Texto | Al pulsar el lienzo se abre un campo de una línea, que se mueve al pulsar otro sitio | La confirmación y el dibujo del texto se ajustan a la versión NEO para navegador. La forma de las letras depende del navegador y de las fuentes del dispositivo |
| Combinar | Reúne en la capa seleccionada solo el interior del rectángulo de las capas visibles. Cálculo del color y superposición como Normal, sin usar los modos de fusión | Admite «Cuadro» y «Marco». Si también hay capas visibles por encima de la seleccionada, la versión Java produce un color como si se aplicara además la opacidad de la capa seleccionada. No se reproduce porque no se conoce esta regla |
| Combinar capas visibles | Reúne las capas visibles en la seleccionada, deja transparentes las demás y pone la opacidad al 100%. Color de las capas Normal e Invertir | Las capas en Multiplicar se aproximan con una fórmula deducida midiendo la versión Java. La diferencia visible es de 1 nivel o menos |
| Girar | Gira 90 grados en sentido horario tomando como referencia la esquina superior izquierda del recuadro | Los píxeles que sobrepasan el borde del lienzo se recortan. No se reproduce el paso al lado opuesto observado en la versión Java |
| Métodos de dibujo al voltear y girar | «Relleno» afecta a toda la capa seleccionada; los demás, al rectángulo delimitado | «Bézier» también define el área con un solo arrastre. En la versión Java hacen falta dos clics más después de arrastrar |
| Goma leve | Borra con más fuerza cuanto más cerca del centro, y aclara aún más al repasar | La cantidad borrada es aproximada. No se reproduce el leve patrón periódico de 4 píxeles que se ve en la versión Java en las líneas de tamaño 17 |
| Goma rect. | «Cuadro» borra de la capa seleccionada todo el interior del recuadro y «Marco» solo el contorno. Con los demás métodos de dibujo borra igual que «Goma» | Las diferencias son las mismas que las de cada método de dibujo con «Goma» |
| Curva | Dibuja una línea suave que pasa por los puntos repasados, hasta 3/4 del último tramo | El recorrido coincide con una diferencia de alrededor de 1 píxel. No se reproduce el píxel de más que la versión Java pone en los escalones de las líneas finas |
| Recta | Dibuja con los mismos píxeles que A mano desde el punto pulsado hasta justo antes del punto donde se suelta | Si se suelta fuera del lienzo, hay sitios con 1 píxel de desviación respecto a la versión Java |
| Cuadro y Marco | Pintan de manera uniforme el rectángulo delimitado (en Marco, un contorno interior de «tamaño + 1» píxeles) con la misma superposición que Lápiz. Goma y Goma leve borran. Mosaico, Aclarar, Oscurecer y Difuminar aplican su efecto al área, y Acuarela no hace nada | La opacidad de Mosaico usa el promedio, igual que con el pincel (tabla anterior) |
| Óvalo | Pinta o borra la elipse que cabe en el rectángulo delimitado con la misma superposición que Cuadro | El borde de la elipse difiere en 1 píxel de la versión Java en algunos sitios. El tamaño también puede diferir en 1 píxel cuando se delimita más allá del borde del lienzo |
| Aro | Pinta o borra el contorno de la elipse con un grosor acorde con el tamaño. Corresponde a «線楕» (Oval) de la versión Java, y en japonés se llama «線楕円» | Los bordes interior y exterior del contorno difieren en 1 píxel de la versión Java en algunos sitios |
| Relleno | Pinta en la capa seleccionada, con la misma superposición que Lápiz, el área del mismo color que el punto pulsado y conectada con él hacia arriba, abajo, izquierda y derecha. Corresponde a «塗潰» (Fill) de la versión Java, y en japonés se llama «塗潰し» | Con Goma, Goma leve y Goma rect. borra el área. Solo pintan Lápiz y Aerógrafo. La versión Java no borra si el punto pulsado coincide exactamente con el color y el A actuales, pero aquí sí se borra. La Pluma de la versión Java cambia solo el píxel pulsado, y esto no se reproduce |
| Ventana (Float) | Separa la pantalla de dibujo de la página para usarla con más espacio | La versión Java la abre en otra ventana, pero aquí ocupa toda la ventana del navegador, igual que en PaintBBS NEO. No se pide confirmación |
| Acercar y alejar | Ampliación de 1 en 1 y reducción a 1/2, conservación de la posición superior izquierda, forma en que se amplía el marco, barras de desplazamiento | La escala va de 1/2 a 12 aumentos. La reducción a 1/3 de la versión Java no está disponible porque en el navegador las líneas finas desaparecen de la vista. No se ha puesto el botón de la bandera que la versión Java tiene en la esquina superior derecha del marco porque no se conoce su función. El título para mover el marco es propio |
| Máscara | Protege las zonas donde coincide el color de los píxeles de la capa, o dibuja solo en ellas. No tiene en cuenta la opacidad y considera blancas las zonas transparentes. Relleno, Copiar, Voltear H y Girar no la respetan | Voltear V y Combinar no se han medido; se supone que no la respetan, igual que Copiar y las demás. Con «Inversa», en la versión Java Acuarela, Aclarar y Oscurecer dejan de modificar una zona en cuanto su color cambia, pero aquí se pueden superponer igual que los demás pinceles |
| Bézier | Se definen los puntos inicial y final arrastrando y los puntos de control con los dos clics siguientes, y se muestra la forma hasta confirmar | La curva se aproxima con una línea quebrada de 25 partes iguales. El recorrido se desvía alrededor de 1 píxel de la versión Java en algunos sitios, y no se reproduce el píxel de más que la versión Java pone en los escalones de las líneas finas |

El color con el que se muestran las capas superpuestas y los niveles de opacidad de las capas (256 niveles, con el % mostrado truncado) son iguales que en la versión Java.

Pequeñas diferencias de pantalla y de manejo:

- **Textura y Fuente:** igual que en la versión Java, se eligen manteniendo pulsado «Color». El diseño de las ventanas y los patrones de textura (16 tipos) son propios, y no se han comparado en detalle con la versión Java.
- **Pinceles guardados:** en la versión Java se eligen manteniendo pulsado «Color». Aquí hay tres casillas bajo la fila de tamaño, como en PaintBBS NEO, y «▼» abre otras 12.
- **Controles deslizantes RGBA y fila de tamaño:** como la anchura de la base es distinta de la de la versión Java, al mover 1 píxel solo se conserva la relación proporcional en la forma en que cambia el valor. No aparece el marco rojo durante la operación.
- **Método de dibujo de Copiar y Texto:** en la versión Java, el botón del método de dibujo queda en blanco con Copiar. Aquí muestra «Cuadro» para que se sepa cómo se delimita el área. En la versión Java, al elegir otro método con Copiar o Texto, la herramienta pasa a dibujar líneas y formas normales; esto no se reproduce.
- **Cambio de herramienta:** en la versión Java, cada pulsación del botón de la herramienta seleccionada pasa a la siguiente del mismo grupo. Aquí se abre una lista para elegir, como en los botones de método de dibujo y de máscara.
- **Listas de métodos de dibujo y de máscaras:** además de mantener pulsado, elegir y soltar, como en la versión Java, al pulsar el botón la lista queda abierta y se puede elegir pulsando la opción. Los botones que abren una lista llevan «▼».
- **Deshacer:** el número de veces que se puede deshacer se determina con la misma fórmula que en la versión Java, pero no se reproduce el ahorro de memoria (`undo_in_mg`) con el que esta guarda agrupados los registros antiguos.
- **Ventana de color:** los niveles del degradado del cuadrado y el color del círculo que marca la posición elegida no son exactamente iguales que en la versión Java. Los colores que se eligen sí son los mismos. El botón se llama «カラー» («Color» en español).
- **Envío:** el botón se llama «投稿» («Enviar» en español) y el mensaje de confirmación es «絵を投稿しますか？» («¿Enviar el dibujo?» en español). El PNG que se envía no es RGB, como en la versión Java, sino RGBA con opacidad 255. Los colores son los mismos. No se muestra la ventana de progreso durante el envío. No se envían miniaturas ni JPEG.
- **Guardado de las capas:** el archivo para continuar el dibujo tiene un formato propio (npch). Guarda el dibujo de las capas y los pasos con los que se dibujó. No es compatible con los archivos de animación de la versión Java.
- **Reproducción de la animación:** el aspecto y el manejo de la pantalla de reproducción son propios. Las figuras, los rellenos, las copias, el texto, etc., aparecen solo como resultado, sin mostrar el proceso de dibujo.
- **Eliminación de capas:** no se ha podido comprobar en la versión Java cómo se numeran las capas añadidas después de una eliminación ni qué ocurre al eliminar cuando solo queda una.
