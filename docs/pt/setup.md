# Incorporação em um BBS

[日本語](../setup.md) · [English](../en/setup.md) · [简体中文](../zh-Hans/setup.md) · [繁體中文](../zh-Hant/setup.md) · [한국어](../ko/setup.md) · [Español](../es/setup.md) · Português

Esta é uma explicação para quem incorpora o ShiPainterNEO em um BBS de desenho. A forma de incorporação e os parâmetros de inicialização seguem a versão mais recente do [PaintBBS NEO](https://github.com/funige/neo).

## Requisitos

- `dist/s-neo.js` e `dist/s-neo.css` (os arquivos distribuídos nas versões publicadas ou os gerados com `pnpm build`, seguindo as instruções de [Desenvolvimento (em japonês)](../development.md))
- Um navegador compatível com ES2020 e Pointer Events

## Como incorporar

1. Carregue `s-neo.css` e `s-neo.js` na página.
2. Coloque o elemento de inicialização no lugar em que a tela do programa deve aparecer. O elemento de inicialização é um elemento `applet` ou `applet-dummy` com `name="paintbbs"`, ou um elemento com a classe `neo-applet-paintbbs`. Se houver mais de um na página, só o primeiro na ordem do documento é usado.
3. Quando a página termina de carregar, o elemento de inicialização é substituído pela tela do programa.

Para passar os parâmetros de inicialização com tags `param`:

```html
<link rel="stylesheet" href="s-neo.css">
<script src="s-neo.js"></script>

<applet-dummy name="paintbbs" width="520" height="460">
  <param name="image_width" value="300">
  <param name="image_height" value="300">
</applet-dummy>
```

Para passar os parâmetros de inicialização por script:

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

Se `Neo.params` (ou seu outro nome, `Neo.param`) não estiver vazio, ele tem prioridade sobre as tags `param`. O tamanho total da tela do programa é definido pelos atributos `data-width` e `data-height` ou, na falta deles, pelos atributos `width` e `height`; se nenhum deles existir, é de 450×470px.

## Parâmetros de inicialização

Todos os valores são tratados como strings. Cores formadas por `#` e 5 dígitos hexadecimais recebem um 0 no início (`#12345` → `#012345`), e `TRUE` e `FALSE` são convertidos em minúsculas.

| Parâmetro | Conteúdo | Valor padrão |
| --- | --- | --- |
| `image_width`, `image_height` | Largura e altura da tela de desenho (px) | 300 |
| `image_bkcolor` | Cor de fundo da tela de desenho | `#ffffff` |
| `layer_count` | Número de camadas ao iniciar | 2 |
| `undo`, `undo_in_mg` | Número de vezes que se pode desfazer. É possível desfazer até uma vez a menos que o valor de `undo` arredondado para cima até um múltiplo de `undo_in_mg` | 90, 15 |
| `color_1` a `color_14` | Cores iniciais da paleta | As mesmas 14 cores da versão Java |
| `color_bk` | Cor de fundo da tela do programa | `#ccccff` |
| `color_bk2` | Cor da grade no fundo da tela do programa | `#bbbbff` |
| `tool_color_button` | Cor de fundo dos botões de ferramenta | `#e8dfae` |
| `tool_color_button2` | Cor de fundo dos botões de método de desenho e de máscara, dos botões nas pontas dos controles deslizantes, da linha de tamanho e dos espaços vazios e do "▼" dos pincéis salvos | `#f8daaa` |
| `tool_color_text` | Cor do texto da barra de ferramentas, das figuras de linha dos botões e das setas de tamanho | `#773333` |
| `tool_color_frame` | Cor da moldura da barra de ferramentas | `#000000` |
| `tool_color_bar` | Cor de base dos controles deslizantes e da linha de camada | `#ddddff` |
| `window_color_bar` | Cor de fundo da parte do título das janelas e da tela de desenho | `#6666ff` |
| `window_color_bar_text` | Cor do texto do título das janelas e da tela de desenho | `#ffffff` |
| `window_color_bk` | Cor de fundo das janelas e da barra superior | `#cfcfff` |
| `window_color_text` | Cor do texto das janelas e da barra superior | `#505078` |
| `window_color_frame` | Cor da moldura das janelas e da tela de desenho | `#000000` |
| `color_bar` | Cor do cursor das barras de rolagem na moldura da tela de desenho | `#6f6fae` |
| `neo_language` | Idioma de exibição. `ja`, `en`, `zh-Hans`, `zh-Hant`, `ko`, `es`, `pt` ([Idioma de exibição](#idioma-de-exibição)) | Atributo `lang` do BBS |
| `image_canvas` | URL da imagem estática colocada em tamanho original na camada mais baixa ao iniciar. URLs relativas têm a página como base. Imagens de outra origem exigem CORS | Nenhum |
| `pch_file` | URL do arquivo (npch) recebido no envio. O programa inicia com as camadas restauradas e não usa `image_canvas` nem `layer_count`. Se não for possível carregar o arquivo, inicia com a imagem de `image_canvas` | Nenhum |
| `thumbnail_type` | Se for `animation`, o envio inclui também o arquivo (npch) com as camadas e as etapas do desenho | Nenhum |
| `neo_record_steps` | Se for `false`, as etapas do desenho não são incluídas no npch. As camadas são incluídas | `true` |
| `neo_max_pch` | Limite do total de cabeçalho estendido, PNG e npch (MB). Se for ultrapassado, o programa pergunta se deve retirar as etapas ou enviar só o desenho. Com 0 ou menos, não há limite | Nenhum |
| `neo_confirm_unload` | Se for `true`, sempre pede confirmação antes de fechar a página quando há um desenho não enviado. Se não for especificado, só pede quando o salvamento automático não terminou | `false` |
| `neo_emulate_security_error` | Se for `true`, recusa envios com poucas operações ou pouco tempo. Também é necessário `security_url` | `false` |
| `security_click` | Número mínimo de operações de desenho necessárias para enviar. As desfeitas também contam | Nenhum |
| `security_timer` | Mínimo de segundos necessários entre abrir a tela de desenho e enviar | Nenhum |
| `security_url` | Página para a qual se vai quando o envio é recusado. O desenho é salvo automaticamente e pode ser continuado ao voltar à tela de desenho | Nenhum |
| `url_save` | Destino do envio. Tem a URL da página como base | Nenhum |
| `url_exit` | Página para a qual ir depois do envio concluído | `finish.cgi` |
| `send_header` | Cabeçalho estendido transmitido no envio | Nenhum |
| `send_header_image_type` | Se for `true`, acrescenta `image_type=png&` | `false` |
| `send_header_count` | Se for `true`, acrescenta ao cabeçalho estendido `count=<quantidade>&` com o número de operações no envio. Operações desfeitas também contam | `false` |
| `send_header_timer` | Se for `true`, acrescenta ao cabeçalho estendido o tempo decorrido no momento do envio como `timer=<milissegundos>&` | `false` |
| `header_magic` | Caractere de identificação no início dos dados enviados | `S` |
| `neo_show_right_button` | Se for `true`, mostra na borda direita da tela, mesmo em dispositivos sem toque, o botão "Dir.", que substitui o clique direito | `false` |
| `neo_send_with_formdata` | Se for `true`, envia como FormData com `header` (cabeçalho estendido) e `picture` (PNG) | `false` |
| `neo_validate_exact_ok_text_in_response` | Se for `true`, o envio é considerado falho quando a resposta não é `ok` | `false` |

### Mudar as cores com CSS

Assim como no PaintBBS NEO, também é possível mudar as cores no CSS do BBS. Se você tiver um tema para o PaintBBS NEO, pode usá-lo sem alterações.

```css
.NEO .color_bk { color: #999; }
.NEO .color_bk2 { color: #567; }
.NEO .window_color_bk { color: #333; }
```

Os nomes das classes são iguais aos parâmetros `color_bk`, `color_bk2` e `color_bar` da tabela acima e aos que começam com `tool_color_` e `window_color_`. Em todas as classes, a cor é especificada com `color`. Se a mesma cor também for especificada nos parâmetros de inicialização, o parâmetro de inicialização é usado. O CSS precisa estar carregado antes da inicialização.

A classe `tool_color_button2` não é usada; em seu lugar, usa-se a cor de `tool_color_button`. Nos temas para PaintBBS NEO ela costuma ser escura, e os botões de método de desenho e de máscara parecem já selecionados. Para usar uma cor diferente, especifique-a no parâmetro de inicialização.

As cores que começam com `window_color_` não existem no PaintBBS NEO. Por isso, se não forem especificadas em lugar nenhum, são preenchidas com a cor das seguintes classes.

| Cor | Classe usada para preencher |
| --- | --- |
| `window_color_bk` | `color_icon` |
| `window_color_text`, `window_color_bar_text` | `color_text` |
| `window_color_bar` | `color_bar` |
| `window_color_frame` | `tool_color_frame` |

Os parâmetros que não estão aqui são lidos, mas ainda não são usados.

## O que pode ser usado por scripts

- `Neo` (`window.Neo`, `document.neo`): contém `version`, `config` (os parâmetros de inicialização lidos), `params`, `init()` e `start()`. `init()` retorna `true` se encontrar o elemento de inicialização, e `start()` o substitui pela tela do programa. Como são chamados automaticamente quando a página carrega, normalmente não é preciso chamá-los.
- `Neo.getColors()`, `Neo.setColors(colors)`, `Neo.setColor(color)`: leem e alteram as cores, por exemplo a partir de um painel de paletas do BBS. Podem ser usados depois que a tela do programa é aberta.
  - `getColors()` retorna as 14 cores da paleta como `#rrggbb`, separadas por quebras de linha. A ordem é esquerda e direita, a partir da linha superior.
  - `setColors()` substitui a paleta por um texto no mesmo formato. As cores restauradas com Shift+clique também mudam; a cor atual não muda. As cores ausentes e os valores que não sejam `#rrggbb` ficam como estão. Depois disso, nenhuma cor da paleta fica selecionada.
  - `setColor()` altera a cor atual. Se houver uma cor da paleta selecionada, ela também muda. Informe a cor como `#rrggbb`; outros formatos são ignorados.
- `Neo.resizeCanvas()`: chame depois de alterar o tamanho da tela do programa (`#neo-container`), por exemplo com o CSS da página. A moldura da tela de desenho e as janelas são reposicionadas de acordo com o novo tamanho. O desenho e o zoom não mudam.
- `paintBBSCallback`: se houver na página uma função com este nome, `paintBBSCallback("start")` é chamado quando a tela do programa inicia. Depois do início, `document.paintbbs` também passa a ser `Neo`. No envio, as chamadas são as seguintes.
  - `paintBBSCallback("check")`: quando "Enviar" é pressionado. Se retornar `false` ou `0`, nada é enviado; se retornar `true` ou `1`, o envio é feito sem mostrar a confirmação.
  - `paintBBSCallback("header")`: imediatamente antes do envio. Se retornar uma string não vazia, ela é enviada como cabeçalho estendido no lugar de `send_header`.
- `neo:fullscreenchange`: evento que chega a `document` quando a exibição é alternada com "Janela". `event.detail.fullscreen` é `true` quando a janela inteira está ocupada e `false` quando a tela foi restaurada.
- `Neo.handleExit`: se você atribuir uma função, ela é chamada depois do envio concluído, em vez de mudar de página.

## Idioma de exibição

O programa pode ser exibido em japonês, inglês, chinês simplificado, chinês tradicional, coreano, espanhol e português. O idioma é escolhido nesta ordem.

1. O parâmetro de inicialização `neo_language`
2. O atributo `lang` do elemento de inicialização ou do elemento externo mais próximo dele. Normalmente é o idioma do BBS, como em `<html lang="en">`
3. Se nenhum dos dois existir, japonês

Também é possível especificar a região, como em `en-US`, `zh-TW` e `pt-BR`. `zh` é chinês simplificado, e `zh-TW`, `zh-HK` e `zh-MO` são chinês tradicional. Para idiomas não disponíveis, a exibição é em inglês. O mesmo vale para a tela de reprodução. O idioma é definido no momento da inicialização.

## Recebimento do envio

Quando "Enviar" é pressionado, o desenho exibido (a imagem das camadas visíveis sobrepostas à cor de fundo) é convertido em PNG e enviado por POST a `url_save`. O cabeçalho `X-Requested-With: PaintBBS` é adicionado. O corpo tem o mesmo formato da versão Java do Shi-Painter, nesta ordem. Os comprimentos têm 8 dígitos decimais, preenchidos com zeros.

1. Caractere de identificação (`header_magic`, padrão `S`)
2. Comprimento do cabeçalho estendido e o cabeçalho estendido
3. Comprimento do PNG, `\r\n` e o PNG
4. Somente quando `thumbnail_type` é `animation`, o comprimento do npch e o npch

Se `neo_send_with_formdata` for `true`, o envio é feito como FormData. O npch vai em `pch`.

Por exemplo, ao ativar `send_header_timer` e `send_header_count`, o cabeçalho estendido fica como `timer=3391&count=2&…`. Com FormData, a mesma sequência vai no campo `header`, não em um cabeçalho HTTP. `timer` é medido em milissegundos, enquanto o limite de envio `security_timer` é medido em segundos. Ao restaurar um rascunho do navegador, somam-se as operações e o tempo até o último salvamento. Não entram nessa conta o tempo com a página fechada nem a sessão anterior ao continuar um desenho já publicado.

A resposta é tratada da seguinte forma.

- Alguma linha contém só `error` e é seguida por outra linha: o texto que vem depois é exibido e você permanece na tela do programa.
- Começa com `URL:`: vai para a URL que vem depois.
- Outros casos: vai para `url_exit`.

## Salvar as camadas e continuar o desenho

1. Especifique `thumbnail_type` = `animation` nos parâmetros de inicialização. Não o especifique em um BBS que não seja compatível com o recebimento do arquivo.
2. Salve o npch recebido no envio como par do PNG. O conteúdo é binário, e os 4 primeiros bytes são `NPCH`.
3. Na página para continuar o desenho, especifique a URL do npch em `pch_file` e a URL do PNG em `image_canvas`.

Ao retomar a partir de um npch que contém as etapas, também é possível desfazer com "Desfazer" as operações das sessões anteriores.

O npch também contém as camadas ocultas, as partes que não aparecem por estarem cobertas por outros desenhos e os desenhos apagados no meio do processo. Se ele for colocado em um local público, quem o obtiver poderá ver esse conteúdo.

## Reproduzir a animação

Na tela de reprodução, carregue `s-neo.css` e `s-neo.js` e coloque um elemento de inicialização com o nome `pch`. A forma de escrever é a mesma da tela do programa; se usar `Neo.params`, especifique em `pch`. Não pode ser usado em páginas que tenham um elemento de inicialização `paintbbs`.

```html
<div class="neo-applet-pch">
  <param name="image_width" value="300">
  <param name="image_height" value="300">
  <param name="pch_file" value="img/1.npch">
</div>
```

| Nome | Conteúdo | Valor padrão |
| --- | --- | --- |
| `image_width`, `image_height` | Tamanho do desenho. Se não for igual ao do npch, não é possível reproduzir | `300` |
| `pch_file` | URL do npch | Nenhum |
| `speed` | Velocidade inicial. Negativo: Máxima; 10 ou mais: Lenta; outros valores: Normal | Normal |
| `image_bkcolor` | Cor de fundo do desenho | `#ffffff` |
| `window_color_bk`, `window_color_text` | Cores de fundo e de texto dos controles abaixo do desenho | `#cfcfff`, `#505078` |

A tela se ajusta à largura do desenho e encolhe se o espaço em que foi colocada for estreito.

O cabeçalho do npch permite saber se há etapas. Os bytes 5 a 8 são o comprimento do cabeçalho (32 bits little-endian), e a partir do byte 9 vem um JSON, que contém `animation` se houver etapas.

## O que ainda não é compatível

Miniaturas e JPEG não são enviados. `security_post` ainda não é compatível.

O número de operações e o tempo são verificados apenas no navegador. Envios mal-intencionados também precisam ser bloqueados no lado que os recebe.
