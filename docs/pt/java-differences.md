# Diferenças em relação à versão Java

[日本語](../java-differences.md) · [English](../en/java-differences.md) · [简体中文](../zh-Hans/java-differences.md) · [繁體中文](../zh-Hant/java-differences.md) · [한국어](../ko/java-differences.md) · [Español](../es/java-differences.md) · Português

O ShiPainterNEO busca ter a mesma aparência, as mesmas operações e a mesma sensação de desenho da versão Java do Shi-Painter (versão normal). No entanto, há as diferenças a seguir, divididas em dois tipos.

- **Mudanças intencionais:** o que foi mudado de propósito, para não usar os materiais da versão Java ou para corrigir defeitos dela.
- **Pequenas diferenças:** pontos em que restam diferenças de alguns níveis na intensidade das cores e em outros aspectos, porque a forma de desenhar foi obtida medindo a versão Java por fora.

Para saber como o comportamento da versão Java é investigado, consulte [Funcionamento interno (em japonês)](../architecture.md#java版に合わせる方法).

## Mudanças intencionais

| Item | Versão Java | ShiPainterNEO | Motivo |
| --- | --- | --- | --- |
| Imagens dos botões de ferramenta e de método de desenho | Imagens da versão Java | Imagens desenhadas por conta própria (SVG) | Para não usar as imagens de recursos da versão Java |
| Nomes das ferramentas e dos métodos de desenho | Abreviados em 2 ou 3 caracteres, como "覆焼" (clarear), "コピ" (copiar), "手書" (à mão) e "Bz曲" (curva de Bézier) | "Clarear", "Copiar", "À mão", "Bézier" etc. | Para facilitar a compreensão |
| Cor das figuras de linha dos botões e das setas de tamanho | As linhas são pretas e as setas têm a cor atual | Ambas usam a cor do texto da barra de ferramentas (`tool_color_text`) | Para que sejam visíveis mesmo com cores escuras no CSS do BBS |
| Desenhos do Ein | Imagens da versão Java (padrões como nuvem, pontos, círculo desfocado e flor) | Desenhos criados por conta própria, dos mesmos tipos, tamanhos e intensidades | Para não usar as imagens de recursos da versão Java. As posições e os intervalos dos carimbos e a sobreposição das cores são iguais aos da versão Java |
| Nome da ferramenta de desfoque | 暈し (desfocar) | ぼかし na exibição em japonês ("Desfocar" em português) | Como a leitura é difícil, passou a ser escrito em hiragana |
| Opacidade do Mosaico | A opacidade do bloco é dada pelos 8 bits inferiores da soma, e não pela média, de modo que desenhos opacos ficam esbranquiçados e translúcidos. Com A150, desaparecem | Usa a média, como nas cores. Desenhos opacos continuam opacos | Porque isso parece ser um defeito da versão Java. Por isso, sobre desenhos opacos as cores saem mais intensas que na versão Java |

## Pequenas diferenças

A forma de desenhar foi criada realizando operações determinadas na versão Java, medindo os pixels do resultado e deduzindo as regras. Como não é possível conhecer os cálculos internos da versão Java (o arredondamento, por exemplo), restam as diferenças a seguir. Os valores são níveis de 0 a 255 sobre fundo branco.

| Ferramenta | O que é igual à versão Java | Diferenças que restam |
| --- | --- | --- |
| Lápis | Os pixels por onde a linha passa, a forma da ponta, a não sobreposição dentro de uma mesma linha e o modo de sobreposição (arredondamento verificado com as 14 cores da paleta) | Não foram medidas sobreposições de linhas de cores diferentes com A diferente de 60, 125 e 200 |
| Aquarela | A forma do pincel, a intensidade de um toque com A255, as posições de aplicação e o modo de pegar a cor de baixo | A intensidade das linhas difere em até 6 níveis. Sobre áreas transparentes, sai de 2 a 4 níveis mais clara |
| Aerógrafo | A forma do pincel, os intervalos de aplicação e a sobreposição das cores | Com valores intermediários de A, a intensidade de um toque varia ±1 nível. Linhas traçadas devagar saem cerca de 3 níveis mais intensas |
| Caneta | A forma do pincel, as posições e o número de aplicações e a sobreposição das cores | Varia ±2 níveis onde há muitas frações. Nas junções de linhas quebradas, a versão Java às vezes faz uma aplicação a mais, o que não é reproduzido (em curvas de tamanho grande, sai em média cerca de 3 níveis mais claro, e a borda do final da linha pode diferir bastante) |
| Ein | As posições e os intervalos dos carimbos e a sobreposição das cores | Os desenhos (tabela acima). Com valores intermediários de A, sai cerca de 1 nível mais intenso |
| Mosaico | A área de aplicação, o tamanho e a posição dos blocos e a cor dos blocos | A opacidade (tabela acima) |
| Clarear | A forma do pincel, a proporção de clareamento e os intervalos de aplicação | Dos intervalos de aplicação, os dos tamanhos 14 a 17 não puderam ser reduzidos a um único candidato, porque as linhas medidas eram curtas. O brilho das linhas difere em cerca de ±2 níveis. O tratamento das partes semitransparentes não foi medido |
| Escurecer | A forma do pincel, a proporção de escurecimento e os intervalos de aplicação (iguais aos de Clarear) | As mesmas de Clarear. O valor de um toque varia ±1 nível |
| Desfocar | A área e o cálculo do desfoque, os pontos pressionados e os intervalos das linhas | O desfoque fraco que ocorre em movimentos grandes, de 8 pixels ou mais por vez, não é reproduzido. Com valores intermediários de A, as linhas variam alguns níveis |
| Texto | Ao pressionar a tela de desenho, abre-se um campo de entrada de uma linha, que se move quando outro lugar é pressionado | A confirmação e o desenho do texto seguem a versão NEO para navegador. O formato das letras depende das fontes do navegador e do dispositivo |
| Mesclar | Reúne só o interior do retângulo, das camadas visíveis na camada selecionada. O cálculo das cores e o fato de não usar os modos de mesclagem, sobrepondo tudo como Normal | Compatível com "Quadro" e "Moldura". Quando há outras camadas visíveis acima da camada selecionada, a versão Java produz cores como se a opacidade da camada selecionada fosse multiplicada mais uma vez. Como essa regra é desconhecida, ela não é reproduzida |
| Mesclar camadas visíveis | Reúne as camadas visíveis na camada selecionada, torna as outras transparentes e deixa a opacidade em 100%. As cores das camadas em Normal e Inverter | As camadas em Multiplicar são aproximadas por uma fórmula obtida medindo a versão Java. A diferença visual é de até 1 nível |
| Girar | Gira 90 graus no sentido horário, tendo como referência o canto superior esquerdo da moldura | Os pixels que ultrapassam a borda da tela de desenho são cortados. A passagem para o lado oposto, observada na versão Java, não é reproduzida |
| Métodos de desenho ao inverter e girar | "Encher" afeta toda a camada selecionada; os demais, o retângulo delimitado | "Bézier" também define a área com um único arrasto. Na versão Java, são necessários mais dois cliques depois de arrastar |
| Borr. leve | Apaga com mais força quanto mais perto do centro, e passar repetidamente deixa ainda mais claro | A quantidade apagada é aproximada. O fraco ciclo de 4 pixels visto na versão Java em linhas de tamanho 17 não é reproduzido |
| Borr. ret. | "Quadro" apaga todo o interior da moldura, e "Moldura" apaga só o contorno, na camada selecionada. Nos outros métodos de desenho, apaga como a "Borracha" | As diferenças são as mesmas de cada método de desenho da "Borracha" |
| Curva | Desenha uma linha suave que passa pelos pontos percorridos, até 3/4 do último trecho | O trajeto coincide com diferença de cerca de 1 pixel. O pixel extra que a versão Java marca nos degraus das linhas finas não é reproduzido |
| Reta | Desenha da posição pressionada até antes da posição em que se solta, com os mesmos pixels de À mão | Ao soltar fora da tela de desenho, há pontos que diferem 1 pixel da versão Java |
| Quadro e Moldura | Pinta de modo uniforme o retângulo delimitado (na Moldura, um contorno interno de "tamanho + 1" pixels), com a mesma sobreposição do Lápis. Borracha e Borr. leve apagam. Mosaico, Clarear, Escurecer e Desfocar aplicam o efeito à área, e a Aquarela não faz nada | A opacidade do Mosaico usa a média, como no pincel (tabela acima) |
| Oval | Pinta ou apaga a elipse que cabe no retângulo delimitado, com a mesma sobreposição do Quadro | A borda da elipse tem pontos que diferem 1 pixel da versão Java. O tamanho também pode diferir 1 pixel quando a área delimitada ultrapassa a borda da tela de desenho |
| Aro | Pinta ou apaga o contorno da elipse, com espessura conforme o tamanho. Corresponde a "線楕" (Oval, contorno de elipse) da versão Java e, na exibição em japonês, chama-se "線楕円" | As bordas interna e externa do contorno têm pontos que diferem 1 pixel da versão Java |
| Encher | Na camada selecionada, pinta a área ligada na vertical e na horizontal com a mesma cor do ponto pressionado, com a mesma sobreposição do Lápis. Corresponde a "塗潰" (Fill, preencher) da versão Java e, na exibição em japonês, chama-se "塗潰し" | Com Borracha, Borr. leve e Borr. ret., apaga a área. Só o Lápis e o Aerógrafo pintam. A versão Java não apaga quando o ponto pressionado tem exatamente a cor e o A atuais, mas aqui ele é apagado. A Caneta da versão Java muda só o pixel pressionado, o que não é reproduzido |
| Janela (Float) | Separa a tela do programa da página para usá-la com mais espaço | A versão Java abre em outra janela, mas aqui, como no PaintBBS NEO, a tela ocupa toda a janela do navegador. Não há confirmação |
| Ampliar e Reduzir | A ampliação de 1 em 1 vez e a redução a 1/2, a manutenção da posição do canto superior esquerdo, o modo como a moldura se expande e as barras de rolagem | A escala vai de 1/2 a 12 vezes. O 1/3 da versão Java não está disponível porque, no navegador, as linhas finas desaparecem da exibição. O botão de bandeira que a versão Java tem no canto superior direito da moldura não foi incluído porque sua função é desconhecida. O título para mover a moldura é próprio |
| Máscara | Protege as partes em que a cor dos pixels da camada coincide, ou desenha só nelas. Não considera a opacidade e trata as partes transparentes como brancas. Encher, Copiar, Inverter H e Girar não a seguem | Inverter V e Mesclar não foram medidos e, como Copiar e outros, são tratados como se não a seguissem. Com "Inversa" em Aquarela, Clarear e Escurecer, na versão Java as partes cuja cor mudou não mudam mais, mas aqui é possível sobrepor como nos outros pincéis |
| Bézier | Define os pontos inicial e final ao arrastar e os pontos de controle com os 2 cliques seguintes, mostrando a forma até a definição | A curva é aproximada por uma linha quebrada em 25 partes iguais. O trajeto tem pontos que diferem cerca de 1 pixel da versão Java, e o pixel extra que a versão Java marca nos degraus das linhas finas não é reproduzido |

As cores exibidas com as camadas sobrepostas e os níveis de opacidade das camadas (256 níveis, com a porcentagem arredondada para baixo) são iguais aos da versão Java.

Pequenas diferenças de tela e de operação:

- **Textura e Fonte:** como na versão Java, são escolhidas mantendo "Cor" pressionado. O desenho das janelas e os padrões de textura (16 tipos) são próprios e não foram comparados em detalhe com a versão Java.
- **Pincéis salvos:** na versão Java, são escolhidos mantendo "Cor" pressionado. Aqui, três espaços ficam abaixo da linha de tamanho, como no PaintBBS NEO, e "▼" abre outros 12.
- **Controles deslizantes RGBA e linha de tamanho:** como a largura da base é diferente da versão Java, a mudança do valor ao mover 1 pixel segue apenas a relação proporcional. A moldura vermelha durante a operação não aparece.
- **Método de desenho de Copiar e Texto:** na versão Java, o botão do método de desenho fica em branco com Copiar. Aqui ele mostra "Quadro", para indicar como a área é delimitada. Na versão Java, ao escolher outro método com Copiar ou Texto, a ferramenta passa a desenhar linhas e formas comuns; isso não é reproduzido.
- **Troca de ferramenta:** na versão Java, cada vez que se pressiona o botão da ferramenta selecionada, ele muda para a próxima do mesmo grupo. Aqui se abre uma lista para escolher, como nos botões de método de desenho e de máscara.
- **Listas de métodos de desenho e de máscaras:** além da operação da versão Java, de manter pressionado, escolher e soltar, a lista continua aberta quando você pressiona o botão, e é possível escolher pressionando um item. Os botões que abrem uma lista têm "▼".
- **Desfazer:** o número de vezes que se pode desfazer é determinado pela mesma fórmula da versão Java, mas a economia de memória em que a versão Java salva registros antigos em conjunto (`undo_in_mg`) não é reproduzida.
- **Janela de cor:** os níveis do gradiente do quadrado e a cor do círculo na posição selecionada não são totalmente iguais aos da versão Java. As cores escolhidas são iguais às da versão Java. O nome do botão é "Cor".
- **Envio:** o nome do botão é "Enviar" e o texto da confirmação é "Enviar o desenho?". O PNG enviado é RGBA com opacidade 255, e não RGB como na versão Java. As cores são iguais. A janela de progresso durante o envio não é exibida. Miniaturas e JPEG não são enviados.
- **Salvamento das camadas:** o arquivo para continuar o desenho tem formato próprio (npch). Ele guarda os desenhos das camadas e as etapas do desenho. Não é compatível com os arquivos de animação da versão Java.
- **Reprodução da animação:** a aparência e a operação da tela de reprodução são próprias. Formas, preenchimentos, cópias, textos etc. aparecem só com o resultado, sem o processo de desenho.
- **Exclusão de camadas:** não foi possível verificar na versão Java como as camadas são numeradas quando são adicionadas depois de uma exclusão nem a exclusão quando há só uma camada.
