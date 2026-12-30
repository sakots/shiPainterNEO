# Como usar o ShiPainterNEO

[日本語](../usage.md) · [English](../en/usage.md) · [简体中文](../zh-Hans/usage.md) · [繁體中文](../zh-Hant/usage.md) · [한국어](../ko/usage.md) · [Español](../es/usage.md) · Português

Esta é uma explicação para quem desenha na tela do programa. O ShiPainterNEO está em fase beta e, das operações da versão Java do Shi-Painter, só as descritas aqui estão disponíveis.

## Organização da tela

- **Barra superior:** contém os botões "Enviar", "Janela", "Refazer", "Desfazer" e "Preencher".
- **Tela de desenho:** a área central onde você desenha.
- **Canto inferior esquerdo:** mostra o nome e a versão do ShiPainterNEO. Ao clicar, [oekakibbs.moe](https://oekakibbs.moe) abre em uma nova aba. O desenho em andamento é mantido.
- **Barra de ferramentas ("Ferramentas"):** contém os botões de ferramenta, de método de desenho e de máscara, além da paleta, dos controles deslizantes RGBA e das linhas de tamanho, de pincéis salvos e de camada. Arraste a parte do título para movê-la. Ela não sai da tela do programa.
- **Janela de camadas:** controla a seleção, a opacidade e a visibilidade das camadas. Abre quando você clica pela primeira vez na linha de camada.

## Substituir o clique direito com o dedo

Em dispositivos com toque, o botão "Dir." flutua na borda direita da tela. Se ele atrapalhar, arraste-o para cima ou para baixo. Depois de pressionar "Dir.", o próximo ponto pressionado é tratado como clique direito, uma única vez. Isso serve para as seguintes operações: pegar uma cor da tela de desenho, registrar uma cor na paleta, definir a cor da máscara, salvar um pincel, alternar os controles deslizantes para H, S e B, e alternar a visibilidade na linha de camada. Pressione "Dir." novamente para cancelar.

## Desenhar

1. Selecione uma ferramenta com os botões de ferramenta da barra de ferramentas. Pressionar um botão seleciona a ferramenta mostrada nele. Pressione novamente o botão selecionado para abrir uma lista com as ferramentas do mesmo grupo e escolher outra.
2. Pressione o botão de método de desenho, marcado com "▼", para abrir a lista e pressione "À mão", "Curva", "Reta", "Bézier", "Quadro", "Moldura", "Oval", "Aro" ou "Encher". Também é possível escolher mantendo o botão pressionado e soltando sobre o item.
3. Mantenha a tela de desenho pressionada e arraste para desenhar na camada selecionada. Mesmo que o ponteiro saia da tela de desenho, o traço continua até você soltar.

As ferramentas que desenham com À mão, Curva, Reta e Bézier são as seguintes. Para escrever texto, use "Texto".

| Ferramenta | Como desenha | A padrão | Tamanho padrão |
| --- | --- | --- | --- |
| Lápis | Marca um ponto onde você pressiona e traça linhas com os mesmos pixels da versão Java. Dentro de uma mesma linha, passar várias vezes pelo mesmo lugar não escurece a cor. | 255 | 0 |
| Aquarela | Desenha pegando a cor de baixo e espalhando-a. | 180 | 12 |
| Aerógrafo | Desenha sobrepondo pontos desfocados, sem pegar a cor de baixo. | 64 | 12 |
| Caneta | Desenha linhas de bordas suaves. Só pressionar não desenha; o traço começa quando você se afasta um pouco da posição pressionada. | 120 | 1 |
| Ein | Aplica carimbos ao longo da linha, em intervalos constantes, com um desenho diferente para cada tamanho (nuvem, pontos, círculo desfocado, flor). Os desenhos são próprios, diferentes dos da versão Java. | 164 | 0 |
| Mosaico | Aplica, por onde você passa com a mesma forma do Lápis, um mosaico de blocos cujo tamanho é determinado por A (quadrados de A÷10+1 pixels de lado). A cor de cada bloco é a média do bloco no momento em que a linha começou. | 50 | 0 |
| Clarear | Clareia as cores por onde você passa, em proporção ao brilho original (o preto não muda). Não usa a cor atual. | 64 | 12 |
| Escurecer | Escurece as cores por onde você passa, em proporção à distância do branco (o branco não muda). Não usa a cor atual. | 64 | 12 |
| Desfocar | Desfoca por onde você passa, fazendo a média com os pixels ao redor. Quanto maior o A, mais forte o desfoque. | 128 | 10 |
| Borracha | Apaga por onde você passa na camada selecionada. Com A255 fica totalmente transparente; reduzindo A, apaga só parcialmente. Ir e voltar em uma mesma linha não acumula o apagamento. | 255 | 13 |
| Borr. leve | Apaga a camada selecionada com mais força no centro do pincel e menos nas bordas. Ao contrário da "Borracha", passar várias vezes pelo mesmo lugar sem soltar deixa o desenho ainda mais claro. | 255 | 13 |

Com "Curva", você obtém uma linha suave que passa pelos pontos percorridos (padrão da Caneta). O desenho avança um pouco atrás do ponteiro e, quando você solta, para um pouco antes do último ponto. Só pressionar não desenha.

Com "Reta", é desenhada uma linha reta da posição em que você pressionou até a posição em que soltou. Enquanto você mantém pressionado, uma linha fina indica a posição; ao soltar, o desenho é feito com a ferramenta selecionada. O movimento no meio do caminho não importa. Só pressionar não desenha.

Com "Bézier", você desenha uma curva de Bézier nas três etapas a seguir. Até a definição final, uma linha fina mostra a forma.

1. Arraste do ponto inicial até o ponto final.
2. Mova o ponteiro para conferir a curvatura e clique na posição do primeiro ponto de controle.
3. Da mesma forma, clique na posição do segundo ponto de controle, e o desenho é feito com a ferramenta selecionada.

Se você trocar de ferramenta no meio do processo, será preciso recomeçar.

Com "Quadro", o retângulo delimitado ao arrastar é pintado. Lápis, Aerógrafo, Caneta e Ein pintam de modo uniforme com a cor atual e o A; Borracha e Borr. leve apagam a área. O tamanho não importa. Mosaico, Clarear, Escurecer e Desfocar aplicam o efeito da ferramenta à área. A Aquarela não desenha. O mesmo vale para "Moldura", "Oval" e "Aro".

Com as ferramentas que delimitam uma área, você pode começar a arrastar no fundo fora da tela de desenho (a grade) e também soltar fora dela. Para alcançar o canto do desenho, delimite uma área maior a partir de fora. O que ultrapassa a tela é cortado, e só a parte interna é afetada. Além das formas, isso também vale para "Borr. ret.", "Copiar", "Mesclar", "Inverter H", "Inverter V" e "Girar".

Com "Moldura", você pinta ou apaga da mesma maneira só o contorno do retângulo delimitado. O contorno é traçado do lado de dentro do retângulo, e a espessura é de 1 pixel no tamanho 0, aumentando 1 pixel a cada aumento do tamanho. Os cantos têm a mesma intensidade do restante.

Com "Oval", você pinta ou apaga, da mesma maneira que com "Quadro", a elipse que cabe no retângulo delimitado. Quando a largura ou a altura é par, a elipse fica 1 pixel mais estreita; quando a largura ou a altura é de 2 pixels ou menos, nada é desenhado.

Com "Aro", você pinta ou apaga da mesma maneira só o contorno do "Oval". O contorno tem 1 pixel de largura no tamanho 0 e engrossa 1 pixel para dentro a cada aumento do tamanho.

Com "Encher", a área ligada na vertical e na horizontal que tem a mesma cor do ponto pressionado com Lápis ou Aerógrafo é pintada com a cor atual e o A. A área é determinada só pelas cores da camada selecionada; os desenhos das outras camadas não influenciam. O preenchimento não se espalha para partes ligadas só na diagonal. Com Borracha, Borr. leve e Borr. ret., a mesma área é apagada.

Ao pressionar "Preencher" na barra superior, você pode pintar essa mesma área com qualquer ferramenta. Neste caso, a cor não se mistura com a de baixo: a área é substituída pela cor atual e pelo A da ferramenta. Ao trocar de ferramenta ou escolher de novo o método de desenho, tudo volta ao normal.

## Escrever texto

1. Selecione "Texto" no botão do mesmo grupo de Clarear e defina a cor, o A e o tamanho (padrão: A255 e tamanho 10). Não é preciso mudar o método de desenho para "À mão".
2. Na tela de desenho, pressione o lugar que deve ser o canto inferior esquerdo do texto e digite uma linha de texto. Se você pressionar outro lugar antes de confirmar, a posição muda e o texto digitado é mantido.
3. Pressione Enter para escrever na camada selecionada. Na entrada em japonês, confirme a conversão e pressione Enter mais uma vez. Para cancelar, pressione Esc ou mude para outra ferramenta.

## Copiar uma área

1. Selecione "Copiar" e arraste para delimitar a área na camada de origem. O método de desenho deve ser "Quadro" ou "Moldura".
2. Se necessário, selecione a camada de destino. Arraste novamente na tela de desenho para mover a moldura e solte para colar.

O desenho original permanece. As partes transparentes da origem também ficam transparentes no destino. Antes de confirmar, você pode cancelar com Esc, com o clique direito na tela de desenho ou trocando de ferramenta.

## Inverter na horizontal ou na vertical

Selecione "Inverter H" ou "Inverter V" no botão do mesmo grupo de Copiar e arraste para delimitar uma área retangular. Ao soltar, só o interior da moldura na camada selecionada é invertido na direção escolhida. Todos os métodos de desenho funcionam do mesmo modo, exceto "Encher": com ele, pressionar a tela de desenho inverte toda a camada selecionada. Isso pode ser desfeito como uma única operação.

## Girar 90 graus

Selecione "Girar" no botão do mesmo grupo de Copiar e arraste para delimitar uma área retangular. Ao soltar, o desenho dessa camada gira 90 graus no sentido horário, tendo como referência o canto superior esquerdo da moldura. Uma área mais larga que alta passa a ser mais alta que larga, e a parte que ultrapassa a tela de desenho é cortada. Se já houver desenho no destino, ele é sobrescrito, inclusive pelas partes transparentes. Os métodos de desenho funcionam como na inversão: com "Encher", toda a camada gira.

## Ocupar a janela inteira

Pressione "Janela" na barra superior para que a tela do programa ocupe toda a janela do navegador. Pressione novamente para restaurar. As janelas que ficariam fora da tela original voltam para dentro dela. O desenho é mantido como está.

## Ampliar e reduzir

Use "＋", no canto inferior esquerdo da moldura da tela de desenho, para ampliar e "−", no canto inferior direito, para reduzir. A escala vai de 1/2 a 12 vezes. Quando o desenho não cabe na moldura, arraste os cursores das barras de rolagem à direita e abaixo para mover a área visível. O tamanho do desenho enviado não muda.

Arraste o título "Tela", acima da tela de desenho, para movê-la junto com a moldura, como a barra de ferramentas. Ela não sai da tela do programa nem fica sobre a barra superior. Se ficar embaixo da barra de ferramentas, mova a barra.

Em um aparelho com tela sensível ao toque, toque na tela de pintura com dois dedos ao mesmo tempo: afaste-os para ampliar ou aproxime-os para reduzir. Mova os dois juntos para mudar a parte visível. A ampliação muda nos mesmos níveis dos botões. Se você já começou a desenhar com um dedo, outro dedo que tocar depois não muda a ampliação.

## Escolher e proteger uma cor (máscara)

Pressione o botão de máscara da barra de ferramentas para abrir a lista e escolha. Com "Máscara", as partes com a cor especificada deixam de mudar; com "Inversa", só é possível desenhar nas partes que têm essa cor.

A faixa do botão mostra a cor da máscara. Escolha uma cor e clique com o botão direito no botão para usar essa cor. A comparação é feita com as cores da camada selecionada, e as partes pintadas de leve também são consideradas da mesma cor. As partes sem nenhum desenho contam como brancas. A máscara não tem efeito sobre preenchimento, mesclagem, cópia, inversão, rotação e Limpar.

## Apagar uma área retangular

Selecione "Borr. ret." no mesmo botão da "Borracha" e arraste sobre a área que quer apagar. Ao soltar, só a camada selecionada muda. "Quadro" apaga todo o interior da moldura, e "Moldura" apaga só o contorno. O contorno de "Moldura" tem 1 pixel de largura no tamanho 0 e engrossa 1 pixel a cada aumento do tamanho. Com A255 fica transparente; reduzindo A, apaga só parcialmente. Também é possível escolher "Oval", "Aro", "À mão", "Curva", "Reta" e "Bézier". Com À mão e métodos semelhantes, o limite do tamanho passa a ser 22.

## Apagar todo o desenho

Selecione "Limpar" no mesmo botão da "Borracha", clique na tela de desenho e aceite a confirmação. O desenho é apagado, inclusive nas camadas ocultas, mas as camadas em si e a cor de fundo permanecem. Com "Desfazer", você recupera de uma só vez o desenho de todas as camadas.

## Cor e opacidade

- **Clique direito na tela de desenho:** a cor visível no ponto pressionado passa a ser a cor atual (exceto durante uma cópia).
- **Paleta:** clique para escolher uma cor. Clique com o botão direito para registrar a cor atual e use Shift+clique para voltar à cor inicial.
- **Controles deslizantes RGBA:** defina o valor pressionando uma posição ou arrastando; os botões nas duas pontas aumentam ou diminuem de 1 em 1. R, G e B são a cor atual e A é a opacidade. O A é memorizado para cada ferramenta. Ao clicar com o botão direito em qualquer controle deslizante, os três de cima mudam para H, S e B (matiz, saturação e brilho, de 0 a 255); clique de novo com o botão direito para voltar a R, G e B.
- **Janela de cor:** abre com o botão "Cor" da barra de ferramentas. Escolha o matiz na faixa da direita e, no quadrado da esquerda, a saturação (mais viva quanto mais à esquerda) e o brilho (mais claro quanto mais abaixo). O quadro de baixo mostra, à esquerda, a cor escolhida e, à direita, a cor imediatamente anterior à escolha.

Mantenha **Cor** pressionado ou clique com o botão direito para escolher Cor, Textura ou Fonte.

- **Textura:** escolha uma retícula, diagonais, grade, pontos ou listras verticais ou horizontais para aplicar aos traços e preenchimentos. O padrão fica alinhado à tela. Também se aplica ao apagar e a efeitos como Mosaico, mas não ao copiar, mesclar, inverter, girar ou limpar tudo. Escolha «Nenhuma» para desativá-lo. Os padrões são originais do ShiPainterNEO.
- **Fonte:** escolha a fonte, negrito, itálico ou escrita vertical para a ferramenta "Texto". Também é possível digitar o nome de uma fonte instalada no dispositivo. Os caracteres dependem das fontes disponíveis no dispositivo.

## Tamanho

Na linha de tamanho, defina o valor pela altura em que você pressiona ou arrastando; os botões ↑ e ↓ aumentam ou diminuem de 1 em 1. O tamanho é memorizado para cada ferramenta, e o limite varia conforme a ferramenta. Ao escolher o método de desenho "Quadro", "Moldura", "Oval" ou "Aro", o limite sobe para 254. Ao mudar para outro método, o tamanho desce até o limite normal da ferramenta.

## Pincéis salvos

Nos três espaços abaixo da linha de tamanho, você pode guardar os pincéis e borrachas que mais usa. No início, eles contêm Lápis (tamanho 0), Borracha (tamanho 4) e Borracha (tamanho 9). O número no espaço é o tamanho, e o fundo é a cor do pincel. As ferramentas do grupo da borracha aparecem em branco.

- **Recuperar:** pressione o espaço.
- **Salvar:** clique no espaço com o botão direito. Com o dedo, mantenha-o pressionado, ou pressione "Dir." e depois o espaço.
- **Mais espaços:** pressione "▼", na ponta direita, para abrir outros 12 espaços. Os vazios mostram "＋"; pressione um deles para salvar a configuração atual. Os preenchidos funcionam como os três primeiros. A lista fecha quando você salva com "＋", recupera um espaço ou pressiona fora dela. Ao salvar com o botão direito ou mantendo pressionado, ela continua aberta.

São salvos a ferramenta, o método de desenho, a cor, A, o tamanho, a máscara, a textura e a fonte. No grupo da borracha a cor não é salva, por isso recuperá-la não muda a cor atual. Os três itens iniciais não mudam a máscara, a textura nem a fonte.

O que foi salvo fica no navegador e continua disponível na próxima vez que você abrir a página. Os BBS de um mesmo site compartilham esses pincéis. Limpar os dados do site apaga tudo. Com Shift+clique, o espaço volta ao estado inicial.

## Camadas

- **Linha de camada:** o primeiro clique abre a janela de camadas, e os cliques seguintes mudam para a próxima camada. O clique direito alterna entre mostrar e ocultar.
- **Janela de camadas:** clique no nome para selecionar a camada, use a barra para definir a opacidade e o círculo para mostrar ou ocultar. A opacidade tem 256 níveis, como na versão Java, e a porcentagem exibida é arredondada para baixo (o centro da barra é 49%).
- **Menu:** em "Menu", na janela de camadas, você pode executar Nova camada, Excluir camada, Mesclar camadas visíveis e Propriedades (nome e modo de mesclagem). O modo Multiplicar multiplica pela cor de baixo, e Inverter inverte a cor da camada ao sobrepô-la.
- **Prévia:** ao passar o ponteiro sobre o nome de uma camada, o desenho dela é mostrado em tamanho reduzido. Em "Mostrar prévia", no menu, você escolhe se quer usar esse recurso.
- **Reordenar e mesclar:** arraste o nome de uma camada e solte-o na linha de outra camada para escolher "Mover" ou "Mesclar". "Mover" muda a ordem para aquela posição, e "Mesclar" reúne as duas na camada da linha em que você soltou.

### Mesclar uma área

1. Selecione a camada em que o desenho será reunido. Oculte as camadas que não quer mesclar.
2. Selecione "Mesclar" no botão do mesmo grupo de Clarear. O método de desenho é "Quadro" ou "Moldura".
3. Arraste na tela de desenho para delimitar a área e solte. Só o interior da moldura é reunido na camada selecionada. O desenho fora da área, os desenhos ocultos e o número de camadas não mudam.

São necessárias duas ou mais camadas visíveis. Se a opacidade da camada de destino for menor que 100%, o resultado pode parecer mais claro depois da mesclagem.

### Reunir as camadas visíveis

Escolha "Mesclar camadas visíveis" em "Menu", na janela de camadas, e aceite a confirmação. Todas as camadas visíveis são reunidas na camada selecionada, e as outras camadas visíveis ficam transparentes. O número de camadas não muda. A opacidade das camadas visíveis passa a 100%, e o modo de mesclagem da camada selecionada passa a Normal. As camadas ocultas não mudam.

## Desfazer e refazer

| Operação | Botão | Teclas |
| --- | --- | --- |
| Desfazer | Desfazer | Ctrl+Z, Ctrl+U |
| Refazer | Refazer | Ctrl+Y, Ctrl+Alt+Z |

É possível desfazer as operações que alteram o desenho (linhas, formas, preenchimentos, textos, apagamento, colagem, mesclagem, inversão, giro e limpeza total) e as mudanças na opacidade, na visibilidade e na ordem das camadas. Mudanças no nome e no modo de mesclagem de uma camada não podem ser desfeitas. Ao adicionar ou excluir uma camada, o registro de desfazer e refazer até aquele momento é apagado. O número de vezes que se pode desfazer é determinado pela configuração do BBS (padrão: 89).

Ao continuar um desenho cujas etapas foram salvas, também é possível desfazer as operações das sessões anteriores. Mudanças consecutivas na opacidade, na visibilidade e na ordem das camadas são desfeitas juntas, de uma só vez. Se você desfizer uma operação e enviar, ela também desaparece das etapas.

## Recuperar um desenho inacabado

As alterações no desenho ou nas camadas são salvas no navegador após cerca de 3 segundos. Elas também são salvas quando a página fica oculta, por exemplo, ao trocar de aba. Um traço só é salvo depois de concluído. Se houver um rascunho, ao reabrir a mesma tela no mesmo aparelho e navegador, você poderá retomá-lo. Se aceitar, as camadas também são restauradas. Se recusar, o rascunho permanece até ser substituído por novas alterações.

- Reabra a tela de pintura com o mesmo tamanho. Se estiver continuando um desenho publicado, selecione o mesmo desenho original.
- O rascunho é apagado após um envio bem-sucedido. Se o último salvamento tiver ocorrido há 7 dias ou mais, ele será apagado na próxima vez que você abrir uma tela de desenho.
- Se fizer o mesmo desenho em duas abas, só fica o último rascunho salvo.
- Os rascunhos são perdidos ao fechar todas as janelas anônimas ou ao limpar os dados do site.
- Em um aparelho compartilhado, a pergunta também pode aparecer para a próxima pessoa.

## Enviar

Pressione "Enviar" na barra superior e aceite a confirmação para enviar ao BBS o desenho exibido. Quando o envio é concluído, você vai para a página definida pelo BBS. Se o BBS retornar um erro ou se o envio falhar, isso é informado e você permanece na tela do programa. Você pode pressionar "Enviar" novamente.

Se o BBS for compatível, a estrutura das camadas também é salva, e as camadas originais são restauradas quando você continua o desenho. As camadas ocultas também são salvas.

Se o BBS estiver configurado para gravar a animação, as etapas do desenho também são salvas, e qualquer pessoa pode reproduzi-las. As operações desfeitas com "Desfazer" não ficam registradas, mas o que foi apagado com a Borracha ou com "Limpar" e os desenhos das camadas excluídas permanecem nas etapas. Se você desenhou algo que não quer que vejam, desfaça com "Desfazer" ou desenhe de novo com uma configuração que não grave a animação.

## Ver a animação

Ao abrir a tela de reprodução, a reprodução começa na ordem em que o desenho foi feito.

- **Pausar / Reproduzir:** interrompe no meio e continua a partir dali.
- **Reiniciar:** volta à tela em branco e reproduz.
- **Ao final:** mostra o desenho concluído.
- **Barra de progresso:** é a barra que mostra o avanço em números (por exemplo, "18/38"). Arraste o controle para ir a qualquer ponto. Se a animação estiver em reprodução, ela continua de onde você soltar. Se estiver pausada ou já tiver terminado, fica parada nesse ponto até você clicar em "Reproduzir".
- **Velocidade:** escolha entre Máxima, Rápida, Normal e Lenta.

## O que ainda não é possível

As diferenças em relação à versão Java estão reunidas em [Diferenças em relação à versão Java](java-differences.md).

- Desfazer as operações das sessões anteriores ao continuar um desenho cujas etapas não foram salvas

Se algo não funcionar bem, consulte [Solução de problemas](troubleshooting.md).
