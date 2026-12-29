# Solução de problemas

[日本語](../troubleshooting.md) · [English](../en/troubleshooting.md) · [简体中文](../zh-Hans/troubleshooting.md) · [繁體中文](../zh-Hant/troubleshooting.md) · [한국어](../ko/troubleshooting.md) · [Español](../es/troubleshooting.md) · Português

## Para quem desenha

| Sintoma | O que verificar |
| --- | --- |
| Pressiono a tela de desenho, mas nada é desenhado | Consulte as [ferramentas disponíveis](usage.md#desenhar) e verifique se o método de desenho escolhido pode ser usado com a ferramenta selecionada. |
| Não consigo mesclar | O método de desenho deve ser "Quadro" ou "Moldura". Verifique se há duas ou mais camadas visíveis e se uma delas está selecionada. |
| O texto da ferramenta "Texto" não é escrito | Depois de digitar, confirme com Enter. Durante a conversão do japonês, confirme a conversão e pressione Enter mais uma vez. O texto não aparece se A for 0, se a camada estiver oculta ou se o texto ficar fora da tela de desenho. |
| Não consigo desenhar com a "Caneta" | Só pressionar não desenha. O traço começa quando você move o ponteiro 4 pixels ou mais na vertical ou na horizontal a partir da posição pressionada. Com o método padrão, "Curva", o final da linha é desenhado com um pequeno atraso até você soltar. |
| A linha não aparece | Verifique se o A da ferramenta selecionada não está em 0 e se a camada selecionada não está oculta (opacidade de 0%). |
| Não consigo desfazer | Ao adicionar ou excluir uma camada, o registro anterior é apagado. Também há um limite de vezes que se pode desfazer. |
| Fechei a página antes de enviar | Abra a tela de desenho de novo com o mesmo tamanho, no mesmo aparelho e navegador. É possível continuar do [desenho salvo automaticamente](usage.md#recuperar-um-desenho-inacabado). |
| Não consigo enviar o desenho | Se aparecer "Não foi possível enviar o desenho.", espere um pouco e pressione "Enviar" novamente. O desenho continua na tela. Se o problema persistir, avise o administrador do BBS. |

## Para quem incorpora em um BBS

- **A tela do programa não aparece:** verifique se `s-neo.js` foi carregado e se existe um elemento de inicialização (um elemento `applet` ou `applet-dummy` com `name="paintbbs"`, ou um elemento com a classe `neo-applet-paintbbs`). Na tela de reprodução da animação, é um elemento com `name="pch"` ou com a classe `neo-applet-pch`.
- **Os parâmetros de inicialização não têm efeito:** quando `Neo.params` é definido, as tags `param` não são lidas. Defina `Neo.params` depois de carregar `s-neo.js` e antes que a página termine de carregar. Você pode conferir os valores em `Neo.config`.
- **O tamanho da tela do programa está errado:** os atributos `data-width` e `data-height` têm prioridade sobre os atributos `width` e `height`.
- **A aparência está quebrada:** verifique se `s-neo.css` foi carregado.

Para os parâmetros disponíveis, consulte [Incorporação em um BBS](setup.md).
