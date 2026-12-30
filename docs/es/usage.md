# Modo de uso de ShiPainterNEO

[日本語](../usage.md) · [English](../en/usage.md) · [简体中文](../zh-Hans/usage.md) · [繁體中文](../zh-Hant/usage.md) · [한국어](../ko/usage.md) · Español · [Português](../pt/usage.md)

Esta guía está dirigida a quienes dibujan en la pantalla de dibujo. ShiPainterNEO está en fase beta y, de todo lo que ofrece la versión Java de Shi-Painter, solo se pueden usar las operaciones descritas aquí.

## Composición de la pantalla

- **Barra superior:** contiene los botones «Enviar», «Ventana», «Rehacer», «Deshacer» y «Rellenar».
- **Lienzo:** es la zona central, donde se dibuja.
- **Esquina inferior izquierda:** muestra el nombre y la versión de ShiPainterNEO. Al pulsarlo se abre [oekakibbs.moe](https://oekakibbs.moe) en una pestaña nueva. El dibujo en curso se conserva.
- **Barra de herramientas («Útiles»):** contiene los botones de herramientas, de método de dibujo y de máscara, además de la paleta, los controles deslizantes RGBA, el tamaño, los pinceles guardados y la fila de capas. Se puede mover arrastrando la zona del título. No sale de la pantalla de dibujo.
- **Ventana de capas («Capa»):** sirve para seleccionar las capas y manejar su opacidad y su visibilidad. Se abre al hacer clic por primera vez en la fila de capas.

## Sustituir el clic derecho con el dedo

En los dispositivos táctiles, el botón «Der.» flota en el borde derecho de la pantalla. Si le estorba, puede moverlo arrastrándolo hacia arriba o hacia abajo. Al pulsar «Der.», el siguiente punto que pulse se tratará como clic derecho una sola vez. Sirve para las siguientes operaciones: tomar un color del lienzo, registrar un color en la paleta, definir el color de la máscara, guardar un pincel, cambiar los controles deslizantes a H, S y B, y alternar la visibilidad en la fila de capas. Si pulsa «Der.» otra vez, se cancela.

## Dibujar

1. Elija una herramienta con los botones de herramientas de la barra de herramientas. Al pulsar un botón se selecciona la herramienta que muestra. Si pulsa de nuevo el botón seleccionado, se abre una lista con las herramientas del mismo grupo para elegir otra.
2. Pulse el botón de método de dibujo, marcado con «▼», para abrir la lista y pulse una de estas opciones: «A mano», «Curva», «Recta», «Bézier», «Cuadro», «Marco», «Óvalo», «Aro» o «Relleno». También puede mantener pulsado el botón y soltarlo sobre la opción.
3. Mantenga pulsado sobre el lienzo y deslice para dibujar en la capa seleccionada. Aunque el puntero salga del lienzo, se sigue dibujando hasta que suelte.

Las herramientas con las que se puede dibujar en los métodos A mano, Curva, Recta y Bézier son las siguientes. Para escribir texto se usa «Texto».

| Herramienta | Forma de dibujar | A predeterminado | Tamaño predeterminado |
| --- | --- | --- | --- |
| Lápiz | Pone un punto donde se pulsa y traza la línea con los mismos píxeles que la versión Java. Dentro de una misma línea, el color no se intensifica por mucho que se repase el mismo sitio. | 255 | 0 |
| Acuarela | Dibuja tomando el color de debajo y difuminándolo como si se corriera. | 180 | 12 |
| Aerógrafo | Dibuja superponiendo puntos difuminados, sin tomar el color de debajo. | 64 | 12 |
| Pluma | Dibuja líneas de bordes suaves. No dibuja con solo pulsar: empieza al desplazarse un poco desde el punto pulsado. | 120 | 1 |
| Ein | Estampa a intervalos regulares a lo largo de la línea un motivo distinto para cada tamaño (nubes, puntos, círculos difuminados, flores). Los motivos son propios y distintos de los de la versión Java. | 164 | 0 |
| Mosaico | Aplica, donde se repasa con la misma forma que el lápiz, un mosaico con bloques del tamaño que determina A (A÷10+1 píxeles de lado). El color de cada bloque es el promedio del bloque en el momento en que se empezó la línea. | 50 | 0 |
| Aclarar | Aclara el color de lo que se repasa en proporción a su luminosidad original (el negro no cambia). No usa el color actual. | 64 | 12 |
| Oscurecer | Oscurece el color de lo que se repasa en proporción a su distancia del blanco (el blanco no cambia). No usa el color actual. | 64 | 12 |
| Difuminar | Difumina lo que se repasa promediándolo con los píxeles de alrededor. Cuanto mayor es A, más fuerte es el difuminado. | 128 | 10 |
| Goma | Borra lo que se repasa en la capa seleccionada. Con A255 queda totalmente transparente; si se baja A, se borra más levemente. Aunque se vaya y vuelva en una misma línea, el borrado no se acumula. | 255 | 13 |
| Goma leve | Borra la capa seleccionada con fuerza en el centro del pincel y con suavidad en el borde. A diferencia de «Goma», si se repasa varias veces el mismo sitio sin soltar, se aclara aún más. | 255 | 13 |

Con «Curva» se obtiene una línea suave que pasa por los puntos repasados (es el método predeterminado de Pluma). El trazo avanza un poco por detrás del puntero y, al soltar, se detiene poco antes del último punto. Con solo pulsar no se dibuja.

Con «Recta» se dibuja una línea recta desde el punto donde pulsa hasta el punto donde suelta. Mientras mantiene pulsado, una línea fina indica la posición, y al soltar se dibuja con la herramienta elegida. El movimiento intermedio no influye. Con solo pulsar no se dibuja.

Con «Bézier» se dibuja una curva de Bézier en los tres pasos siguientes. Hasta que se confirma, una línea fina muestra la forma.

1. Arrastre desde el punto inicial hasta el punto final.
2. Mueva el puntero para comprobar la curvatura y haga clic en la posición del primer punto de control.
3. Del mismo modo, haga clic en la posición del segundo punto de control para dibujar con la herramienta elegida.

Si cambia de herramienta a mitad del proceso, tendrá que empezar de nuevo.

Con «Cuadro» se rellena el rectángulo delimitado al arrastrar. Lápiz, Aerógrafo, Pluma y Ein lo rellenan de manera uniforme con el color y el A actuales; Goma y Goma leve borran el área. El tamaño no influye. Con Mosaico, Aclarar, Oscurecer y Difuminar se aplica al área el efecto de la herramienta. Con Acuarela no se dibuja. Lo mismo vale para «Marco», «Óvalo» y «Aro».

Con las herramientas que delimitan un área, puede empezar a arrastrar desde el fondo fuera del lienzo (la cuadrícula) y también soltar fuera. Para llegar hasta la esquina del dibujo, delimite un área más amplia desde fuera. Lo que sobresale se recorta y solo se ve afectado el interior del lienzo. Además de las formas, también funciona con «Goma rect.», «Copiar», «Combinar», «Voltear H», «Voltear V» y «Girar».

Con «Marco» se puede pintar o borrar del mismo modo solo el contorno del rectángulo delimitado. El contorno se traza por dentro del rectángulo; su grosor es de 1 píxel con el tamaño 0 y aumenta 1 píxel por cada unidad de tamaño. Las esquinas tienen la misma intensidad que el resto.

Con «Óvalo» se puede pintar o borrar, igual que con «Cuadro», la elipse que cabe en el rectángulo delimitado. Si la anchura o la altura es par, la elipse es 1 píxel más estrecha; si la anchura o la altura es de 2 píxeles o menos, no se dibuja.

Con «Aro» se puede pintar o borrar del mismo modo solo el contorno del «Óvalo». El contorno tiene 1 píxel de grosor con el tamaño 0 y aumenta 1 píxel hacia dentro por cada unidad de tamaño.

Con «Relleno», Lápiz o Aerógrafo pintan con el color y el A actuales el área del mismo color que el punto pulsado y conectada con él hacia arriba, abajo, izquierda y derecha. El área se determina solo por los colores de la capa seleccionada; los dibujos de las demás capas no influyen. No se extiende a los sitios conectados solo en diagonal. Con Goma, Goma leve y Goma rect. se borra esa misma área.

Si pulsa «Rellenar» en la barra superior, podrá rellenar la misma área con cualquier herramienta. En este caso no se mezcla con el color de debajo: el área se sustituye por el color actual y el A de la herramienta. Vuelve a su estado anterior al cambiar de herramienta o al elegir de nuevo un método de dibujo.

## Escribir texto

1. Elija «Texto» con el botón del mismo grupo que Aclarar y ajuste el color, A y el tamaño (valores predeterminados: A255 y tamaño 10). No hace falta cambiar el método de dibujo a «A mano».
2. Pulse en el lienzo el punto donde quiera que quede la esquina inferior izquierda del texto y escriba una línea de texto. Si pulsa otro sitio antes de confirmar, podrá cambiar la posición conservando el texto que está escribiendo.
3. Pulse Enter para escribirlo en la capa seleccionada. Con la entrada de japonés, confirme la conversión y pulse Enter otra vez. Para cancelar, pulse Esc o cambie a otra herramienta.

## Copiar un área

1. Elija «Copiar» y, en la capa de origen, arrastre para delimitar el área. El método de dibujo debe ser «Cuadro» o «Marco».
2. Si es necesario, seleccione la capa de destino. Arrastre otra vez en el lienzo para mover el recuadro; al soltar, se pega.

El dibujo original se conserva. Las partes transparentes del origen también quedan transparentes en el destino. Antes de confirmar, puede cancelar con Esc, con un clic derecho sobre el lienzo o cambiando de herramienta.

## Voltear en horizontal o en vertical

Elija «Voltear H» o «Voltear V» con el botón del mismo grupo que Copiar y arrastre para delimitar un área rectangular. Al soltar, solo se voltea, en el sentido elegido, lo que está dentro del recuadro en la capa seleccionada. Todos los métodos de dibujo funcionan igual, salvo «Relleno»: con él, al pulsar el lienzo se voltea toda la capa seleccionada. Se puede deshacer como una sola operación.

## Girar 90 grados

Elija «Girar» con el botón del mismo grupo que Copiar y arrastre para delimitar un área rectangular. Al soltar, el dibujo de esa capa gira 90 grados en sentido horario tomando como referencia la esquina superior izquierda del recuadro. Un área apaisada pasa a ser vertical, y la parte que sobresale del lienzo se recorta. Si en el destino del giro también hay dibujo, se sobrescribe, incluidas las partes transparentes. Los métodos de dibujo funcionan como al voltear: con «Relleno» gira toda la capa.

## Ampliar a toda la ventana

Al pulsar «Ventana» en la barra superior, la pantalla de dibujo ocupa toda la ventana del navegador. Si lo pulsa otra vez, vuelve a su estado anterior. Las ventanas que sobresaldrían de la pantalla de dibujo original vuelven a su interior. El dibujo se conserva tal cual.

## Acercar y alejar

Se acerca con el «＋» de la esquina inferior izquierda del marco del lienzo y se aleja con el «−» de la inferior derecha. La escala va de 1/2 a 12 aumentos. Si el dibujo no cabe en el marco, arrastre los tiradores de las barras de desplazamiento derecha e inferior para mover la zona visible. El tamaño del dibujo que se envía no cambia.

Arrastre el título «Lienzo», situado encima del lienzo, para moverlo junto con el marco, igual que la barra de herramientas. No sale de la pantalla de dibujo ni se superpone a la barra superior. Si queda debajo de la barra de herramientas, mueva esta última.

En un dispositivo táctil, toque el lienzo con dos dedos a la vez: sepárelos para acercar o júntelos para alejar. Muévalos a la vez para cambiar la parte visible. El aumento cambia en los mismos pasos que con los botones. Si ya ha empezado a dibujar con un dedo, otro dedo que toque después no cambia el aumento.

## Elegir un color y protegerlo (máscara)

Pulse el botón de máscara de la barra de herramientas para abrir la lista y elija. Con «Máscara», las zonas del color indicado dejan de cambiar; con «Inversa», solo se puede dibujar en las zonas de ese color.

La franja del botón es el color de la máscara. Elija un color y haga clic derecho en el botón para asignarle ese color. Se compara con el color de la capa seleccionada, y las zonas pintadas con poca opacidad también se consideran del mismo color. Las zonas donde no se ha dibujado nada son blancas. No afecta al relleno, a la combinación, a la copia, al volteo, al giro ni a Vaciar.

## Borrar un área rectangular

Elija «Goma rect.» con el mismo botón que «Goma» y arrastre sobre el área que quiera borrar. Al soltar, solo cambia la capa seleccionada. «Cuadro» borra todo el interior del recuadro y «Marco» borra solo el contorno. El contorno de «Marco» tiene 1 píxel de grosor con el tamaño 0 y aumenta 1 píxel por cada unidad de tamaño. Con A255 queda transparente; si baja A, se borra más levemente. También puede elegir «Óvalo» y «Aro», así como «A mano», «Curva», «Recta» y «Bézier». Con A mano y similares, el tamaño máximo es 22.

## Borrar todo el dibujo

Elija «Vaciar» con el mismo botón que «Goma», haga clic en el lienzo y acepte la confirmación. Se borra el dibujo, incluidas las capas ocultas, pero se conservan las propias capas y el color de fondo. Con «Deshacer» puede recuperar de una vez el dibujo de todas las capas.

## Color y opacidad

- **Clic derecho en el lienzo:** convierte en color actual el color visible en el punto pulsado (excepto durante una copia).
- **Paleta:** haga clic para elegir un color. Con el clic derecho se registra el color actual y con Shift+clic se vuelve al color que había al iniciar.
- **Controles deslizantes RGBA:** el valor se define pulsando en una posición o arrastrando, y los botones de los extremos lo aumentan o reducen de 1 en 1. R, G y B son el color actual y A es la opacidad. A se recuerda para cada herramienta. Si hace clic derecho en cualquiera de los controles deslizantes, los tres superiores cambian a H, S y B (tono, saturación y luminosidad, de 0 a 255); con otro clic derecho vuelven a R, G y B.
- **Ventana de color:** se abre con el botón «Color» de la barra de herramientas. En la franja de la derecha se elige el tono y, en el cuadrado de la izquierda, la saturación (más viva cuanto más a la izquierda) y la luminosidad (más clara cuanto más abajo). El recuadro inferior muestra a la izquierda el color elegido y a la derecha el color inmediatamente anterior a la elección.

Mantenga pulsado **Color** o haga clic con el botón derecho para elegir Color, Textura o Fuente.

- **Textura:** elija una trama, diagonales, cuadrícula, puntos o rayas verticales u horizontales para aplicarlas a los trazos y rellenos. El patrón queda alineado con el lienzo. También se aplica al borrar y a efectos como Mosaico, pero no al copiar, combinar, voltear, girar ni vaciar. Elija «Ninguna» para desactivarlo. Los patrones son originales de ShiPainterNEO.
- **Fuente:** elija el tipo de letra, negrita, cursiva o escritura vertical para la herramienta «Texto». También puede escribir el nombre de una fuente instalada en el dispositivo. Los caracteres dependen de las fuentes disponibles en el dispositivo.

## Tamaño

En la fila de tamaño, el valor se define según la altura en la que pulse o arrastrando, y los botones ↑ y ↓ lo aumentan o reducen de 1 en 1. El tamaño se recuerda para cada herramienta y el máximo varía según la herramienta. Si elige el método de dibujo «Cuadro», «Marco», «Óvalo» o «Aro», el máximo sube a 254. Al cambiar a otro método, el tamaño baja hasta el máximo habitual de la herramienta.

## Pinceles guardados

En las tres casillas situadas bajo la fila de tamaño puede guardar los pinceles y gomas que más use. Al principio contienen Lápiz (tamaño 0), Goma (tamaño 4) y Goma (tamaño 9). El número de la casilla es el tamaño y el fondo es el color del pincel. Las herramientas del grupo de la goma se muestran en blanco.

- **Recuperar:** pulse la casilla.
- **Guardar:** haga clic con el botón derecho en la casilla. Con el dedo, manténgala pulsada, o pulse «Der.» y después la casilla.
- **Más casillas:** pulse «▼», en el extremo derecho, para abrir otras 12 casillas. Las vacías muestran «＋»; al pulsarlas se guarda el ajuste actual. Las ocupadas funcionan igual que las tres primeras. La lista se cierra al guardar con «＋», al recuperar una casilla o al pulsar fuera de ella. Si guarda con el clic derecho o manteniendo pulsado, sigue abierta.

Se guardan la herramienta, el método de dibujo, el color, A, el tamaño, la máscara, la textura y la fuente. En el grupo de la goma no se guarda el color, por lo que al recuperarla no cambia el color actual. Las tres casillas iniciales no cambian la máscara, la textura ni la fuente.

Lo guardado se conserva en el navegador y sigue disponible la próxima vez que abra la página. Los tablones de un mismo sitio lo comparten. Se pierde al borrar los datos del sitio. Con Shift+clic, la casilla vuelve a su estado inicial.

## Capas

- **Fila de capas:** el primer clic abre la ventana de capas y los siguientes pasan a la capa siguiente. Con el clic derecho se alterna entre mostrar y ocultar.
- **Ventana de capas:** haga clic en el nombre para seleccionar la capa, defina la opacidad con la barra y alterne entre mostrar y ocultar con el círculo. La opacidad tiene 256 niveles, como en la versión Java, y el % que se muestra se trunca (el centro de la barra es 49%).
- **Menú:** desde «Menú» en la ventana de capas se puede ejecutar Nueva capa, Eliminar capa, Combinar capas visibles y Propiedades (nombre y modo de fusión). El modo de fusión Multiplicar multiplica por el color de debajo, e Invertir superpone la capa con sus colores invertidos.
- **Vista previa:** al situar el puntero sobre el nombre de una capa, se muestra su dibujo reducido. Con «Mostrar vista previa», en el menú, se elige si se usa o no.
- **Reordenar y combinar:** si arrastra el nombre de una capa y lo suelta en la fila de otra, puede elegir «Mover» o «Combinar». «Mover» cambia el orden y la lleva a esa posición; «Combinar» reúne las dos en la capa de la fila donde soltó.

### Combinar un área

1. Seleccione la capa en la que quiera reunir el dibujo. Oculte las capas que no quiera combinar.
2. Elija «Combinar» con el botón del mismo grupo que Aclarar. El método de dibujo es «Cuadro» o «Marco».
3. Arrastre en el lienzo para delimitar el área y suelte. Solo se reúne en la capa seleccionada lo que está dentro del recuadro. No cambian el dibujo de fuera del área, el dibujo oculto ni el número de capas.

Se necesitan al menos dos capas visibles. Si la opacidad de la capa de destino es inferior al 100%, el resultado puede verse más tenue después de combinar.

### Reunir las capas visibles

Elija «Combinar capas visibles» desde «Menú» en la ventana de capas y acepte la confirmación. Todas las capas visibles se reúnen en la capa seleccionada y las demás capas visibles quedan transparentes. El número de capas no cambia. La opacidad de las capas visibles pasa al 100% y el modo de fusión de la capa seleccionada pasa a Normal. Las capas ocultas no cambian.

## Deshacer y rehacer

| Operación | Botón | Tecla |
| --- | --- | --- |
| Deshacer | Deshacer | Ctrl+Z, Ctrl+U |
| Rehacer | Rehacer | Ctrl+Y, Ctrl+Alt+Z |

Se pueden deshacer las operaciones que cambian el dibujo (líneas, figuras, rellenos, texto, borrado, pegado, combinación, volteo, giro y vaciado) y los cambios de opacidad, visibilidad y orden de las capas. Los cambios de nombre y de modo de fusión de una capa no se pueden deshacer. Al añadir o eliminar una capa, se pierde el historial de deshacer y rehacer acumulado hasta entonces. El número de veces que se puede deshacer depende de la configuración del tablón (89 de forma predeterminada).

Cuando continúa un dibujo que tiene guardados los pasos con los que se dibujó, también puede deshacer las operaciones de las sesiones anteriores. Los cambios seguidos de opacidad, visibilidad y orden de las capas se deshacen juntos de una vez. Si deshace una operación y envía el dibujo, esa operación también desaparece de los pasos.

## Recuperar un dibujo sin terminar

Los cambios en el dibujo o en las capas se guardan en el navegador al cabo de unos 3 segundos. También se guardan cuando la página queda oculta, por ejemplo, al cambiar de pestaña. Un trazo no se guarda hasta que se termina. Si hay un borrador, al volver a abrir la misma pantalla de dibujo en el mismo dispositivo y navegador se le pregunta si quiere continuar. Si acepta, también se recuperan las capas. Si no acepta, el borrador se conserva hasta que otros cambios lo sobrescriban.

- Vuelva a abrir el lienzo con el mismo tamaño. Si estaba continuando un dibujo publicado, elija el mismo dibujo original.
- El borrador se borra cuando se completa el envío. Si han pasado 7 días o más desde el último guardado, se borra la próxima vez que abra una pantalla de dibujo.
- Si dibuja lo mismo en dos pestañas, solo se conserva el último borrador guardado.
- Los borradores se pierden al cerrar todas las ventanas privadas o al borrar los datos del sitio.
- En un dispositivo compartido, es posible que también se pregunte a la siguiente persona.

## Enviar

Pulse «Enviar» en la barra superior y acepte la confirmación para enviar al tablón el dibujo visible. Una vez enviado, se pasa a la página que haya definido el tablón. Si el tablón devuelve un error o no se puede enviar, se le avisa y permanece en la pantalla de dibujo. Puede pulsar «Enviar» otra vez.

Si el tablón lo admite, también se guarda la estructura de capas y, al continuar el dibujo, se recuperan las capas originales. Las capas ocultas también se guardan.

Si el tablón está configurado para grabar la animación, también se guardan los pasos del dibujo y cualquiera puede reproducirlos. Las operaciones deshechas con «Deshacer» no quedan, pero lo que haya borrado con las gomas o con «Vaciar» y el dibujo de las capas eliminadas sí permanecen en los pasos. Si dibujó algo que no quiere que se vea, deshágalo con «Deshacer» o vuelva a dibujar con una configuración que no grabe la animación.

## Ver la animación

Al abrir la pantalla de reproducción, esta comienza en el orden en que se dibujó.

- **Pausar / Reproducir:** detiene la animación y la continúa desde ese punto.
- **Reiniciar:** vuelve al lienzo en blanco y reproduce.
- **Al final:** muestra el dibujo terminado.
- **Barra de progreso:** es la barra que muestra el avance en números (por ejemplo, «18/38»). Arrastre el control para ir a cualquier punto. Si la animación se está reproduciendo, continúa desde donde lo suelte. Si está en pausa o ya ha terminado, se queda en ese punto hasta que pulse «Reproducir».
- **Velocidad:** se elige entre Máxima, Rápida, Normal y Lenta.

## Lo que aún no se puede hacer

Las diferencias con la versión Java se recogen en [Diferencias con la versión Java](java-differences.md).

- Deshacer las operaciones de las sesiones anteriores al continuar un dibujo que no tiene guardados los pasos con los que se dibujó

Si algo no funciona como espera, consulte [Solución de problemas](troubleshooting.md).
