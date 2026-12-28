# ShiPainterNEO

[日本語](../../README.md) · [English](../en/README.md) · [简体中文](../zh-Hans/README.md) · [繁體中文](../zh-Hant/README.md) · [한국어](../ko/README.md) · Español · [Português](../pt/README.md)

![Last commit](https://img.shields.io/github/last-commit/sakots/ShiPainterNEO)
![version](https://img.shields.io/github/v/release/sakots/ShiPainterNEO)
![Downloads](https://img.shields.io/github/downloads/sakots/ShiPainterNEO/total)
![License](https://img.shields.io/github/license/sakots/ShiPainterNEO)

## Descripción general

Como clon de PaintBBS existe [neo](https://github.com/funige/neo).

Su autor, funige, dijo que no iba a hacer un Shi-Painter NEO, así que…
Se utilizan Codex y Claude Code.

## Estado actual

Está implementado en TypeScript y se distribuye como `dist/s-neo.js` y `dist/s-neo.css`. La forma de integrarlo y los parámetros de inicio siguen la última versión de [neo](https://github.com/funige/neo).

Es una versión alfa en desarrollo. Permite dibujar con las principales herramientas y capas de la versión Java, enviar el dibujo a un tablón, continuar un dibujo anterior y reproducir los pasos con los que se dibujó.

## Documentación

| Destinatario | Documento | Contenido |
| --- | --- | --- |
| Quienes dibujan | [Modo de uso](usage.md) | Composición de la pantalla, herramientas de dibujo y manejo del color, el tamaño, las capas y la función de deshacer |
| Quienes lo integran en un tablón | [Integración en un tablón](setup.md) | Cómo cargarlo, parámetros de inicio y elementos disponibles desde scripts |
| Quienes usaban la versión Java | [Diferencias con la versión Java](java-differences.md) | Cambios intencionados y pequeñas diferencias |
| Quienes tienen problemas de uso o de integración | [Solución de problemas](troubleshooting.md) | Qué comprobar cuando no se puede dibujar o el programa no se inicia |
| Quienes desarrollan | [Funcionamiento interno](../architecture.md) (en japonés)・[Desarrollo](../development.md) (en japonés) | Estructura interna, método para ajustarse a la versión Java, compilación, pruebas y gestión de cambios |

## Historial de cambios

El historial completo está en [changelog.md](../../changelog.md) (en japonés).
