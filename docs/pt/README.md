# ShiPainterNEO

[日本語](../../README.md) · [English](../en/README.md) · [简体中文](../zh-Hans/README.md) · [繁體中文](../zh-Hant/README.md) · [한국어](../ko/README.md) · [Español](../es/README.md) · Português

![Last commit](https://img.shields.io/github/last-commit/sakots/ShiPainterNEO)
![version](https://img.shields.io/github/v/release/sakots/ShiPainterNEO)
![Downloads](https://img.shields.io/github/downloads/sakots/ShiPainterNEO/total)
![License](https://img.shields.io/github/license/sakots/ShiPainterNEO)

## Visão geral

Já existe o [neo](https://github.com/funige/neo), um clone do PaintBBS.

Só que o autor, funige, disse que não faria um Shi-Painter NEO, entãããão…
Feito com Codex e Claude Code.

## Situação atual

Implementado em TypeScript e distribuído como `dist/s-neo.js` e `dist/s-neo.css`. A forma de incorporação e os parâmetros de inicialização seguem a versão mais recente do [neo](https://github.com/funige/neo).

Esta é uma versão alfa em desenvolvimento. Você pode desenhar com as principais ferramentas e camadas da versão Java, enviar o desenho ao BBS, continuar um desenho anterior e reproduzir as etapas do desenho.

## Documentos

| Para quem | Documento | Conteúdo |
| --- | --- | --- |
| Quem desenha | [Como usar](usage.md) | Organização da tela, ferramentas de desenho e operações de cor, tamanho, camadas e desfazer |
| Quem incorpora em um BBS | [Incorporação em um BBS](setup.md) | Como carregar, parâmetros de inicialização e o que pode ser usado por scripts |
| Quem usava a versão Java | [Diferenças em relação à versão Java](java-differences.md) | O que foi mudado de propósito e as pequenas diferenças |
| Quem teve problemas no uso ou na incorporação | [Solução de problemas](troubleshooting.md) | O que verificar quando não é possível desenhar ou o programa não inicia |
| Quem desenvolve | [Funcionamento interno (em japonês)](../architecture.md) e [Desenvolvimento (em japonês)](../development.md) | Estrutura interna, como igualar a versão Java, build, testes e gestão de mudanças |

## Histórico de alterações

O histórico completo está em [changelog.md](../../changelog.md) (em japonês).
