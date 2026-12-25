# Por dentro da ansiedade

**Português** · [English](README.en.md) · [Español](README.es.md)

Uma viagem em 3D pela cabeça de alguém que vive com ansiedade. A pessoa rola a página, entra pela cabeça e desce quatro níveis: os pensamentos, o corpo, o ciclo e o alarme lá no fundo. Na volta, a câmera passa pelos mesmos lugares em outro ritmo. Cada cena mostra uma frase e os textos em círculos numerados que abrem explicações curtas, e três delas convidam pra uma prática breve. São dez ilustrações com volume, ligadas por túneis num caminho só.

Serve pra quem quer entender o que sente e pra psicólogos que queiram uma forma simples de explicar a ansiedade.

> Experiência educativa independente. Não oferece diagnóstico, tratamento ou atendimento de emergência. Não somos psicólogos. O projeto é aberto, sem fins lucrativos, e **não substitui atendimento**.

## Abrir

Não precisa instalar nada. Numa pasta com os arquivos:

```sh
python3 -m http.server 8000
```

Depois abra `http://localhost:8000`. O microfone só funciona em `localhost` ou em site com HTTPS.

## Como usar

| O quê | O que faz |
| --- | --- |
| Rolar, ou as setas ← e → | Anda pelos níveis |
| Mouse, ou arrastar o dedo | Gira a cena de leve, e os fios por perto abrem espaço e brilham |
| Tecla P | Pausa e volta o movimento |
| Tecla I | Mostra os quadros por segundo e o modo em uso, pra quando algo travar |
| Falar (ou segurar o dedo, ou a tecla 1) | Nos pensamentos, os nós se soltam um a um, na ida e na volta. Nas outras cenas da ida a resposta é pequena, e na volta a perna encontra outro ritmo. No silêncio, tudo fica como está. No celular, os nós só se abrem com voz de gente: barulho, toque e gestos não abrem, e quem não usa o microfone tem o botão "Soltar um nó" |
| Falar mais alto (ou dois toques, ou a tecla 2) | Nos pensamentos, os fios se apertam um pouco e o nó se solta mais devagar. Nas outras cenas a luz cresce, menos no alarme |
| Bater palma (ou um toque, ou a tecla 3) | Uma onda de luz passa. O toque também solta o nó tocado, acende um trecho do ciclo ou abre o outro caminho |
| Círculos numerados, ou "Explorar esta cena" | Abrem as explicações e as três práticas, com a câmera parada |
| Ajuda | Contatos por país, som, movimento e fontes |

É uma tela só. A voz precisa de um toque pra ligar, porque o navegador exige. O som é analisado no aparelho, e nada é gravado nem enviado. Na abertura, a primeira fala leva pra dentro da cabeça, e qualquer rolagem ou toque devolve o controle. Depois disso, só a pessoa move a viagem. O botão do lado mostra o que dá pra fazer em cada cena. As reações crescem aos poucos e têm intervalo mínimo entre elas, pra não piscar nem assustar.

## Acessibilidade e privacidade

- **Movimento:** em Ajuda dá pra escolher parado, suave ou completo. O site respeita a preferência do aparelho por menos movimento. Parado, o conteúdo continua inteiro e aparece um botão pra ligar o movimento.
- **Teclado e leitor de tela:** tudo funciona sem mouse, e os textos são texto de verdade, fora das imagens.
- **Leitura:** cada cena mostra só uma frase. Os textos moram em círculos numerados, presos à ilustração: a pessoa abre o 1, segue pro 2 e, no último, passa pra próxima cena, com a câmera parada durante a leitura. Na cena dos nós, o círculo 1 reúne as dúvidas de quem vive com ansiedade. "Explorar esta cena" mostra os mesmos textos em lista.
- **Celular:** a cena ocupa a tela toda, em pé ou deitado. Abrir dois dedos entra mais fundo e fechar volta. Rolar com um dedo ou segurar os botões + e − também anda. A página fica travada durante a viagem, e num texto aberto a pinça aumenta só a letra. A nitidez do 3D se ajusta à força do aparelho, e só é calculado o que dá pra ver.
- **Práticas:** são convites curtos, com uma demonstração silenciosa que só começa quando a pessoa toca. Com o movimento desligado, a imagem fica parada.
- **Som ambiente:** o site é silencioso. O código está pronto pra um arquivo original ou licenciado, em `SOM_AMBIENTE`, em `dados.js`. Sem arquivo, o controle não aparece.
- **Aparelho lento:** a página baixa a nitidez e depois alguns efeitos, sem tirar o 3D.
- **Aparelho sem 3D:** aparece um desenho plano, com o mesmo conteúdo.
- **Microfone:** é opcional e só liga quando a pessoa toca no botão, que fica dourado enquanto ouve. O site mede só o som, no próprio aparelho. Não reconhece palavras, não grava, não envia e não diz como a pessoa está se sentindo.
- **Dados:** não há cadastro nem medição de uso. Língua, país e movimento ficam guardados só no navegador. A página busca a fonte das letras no Google Fonts.
- **País:** só é sugerido quando o navegador informa a região, e pode ser trocado em Ajuda.

## Arquivos

| Arquivo | O que tem |
| --- | --- |
| `textos.js` | Todo o texto, em três línguas |
| `dados.js` | Contatos de ajuda por país e fontes |
| `mundo.js` | A viagem em 3D: as dez ilustrações em camadas com volume, a câmera e a luz, em WebGL, sem biblioteca |
| `cena3d.js` | Reserva: as ilustrações em relevo, uma por vez, se a viagem não carregar |
| `cena.js` | As mesmas cenas em desenho plano, pra aparelho sem WebGL |
| `imagens.js` | As imagens usadas pela reserva |
| `imagens/camadas` | Cada ilustração separada em partes, com os mapas de altura |
| `imagens/praticas` | As imagens das três práticas |
| `ouvido.js` | Separa palma, voz alta e fala |
| `app.js` | Rolagem, reações, práticas e painel |
| `PROMPTS.md` | A ordem das ilustrações e como trocar uma |

## Contribuir

- **Texto de saúde:** toda afirmação precisa de fonte confiável, de preferência mais de uma.
- **Contato de ajuda:** só entra depois de lido na página oficial. O país pode ser diferente da língua.
- **Língua nova:** copie um bloco de `textos.js` inteiro e traduza.

## Licença

O código, os textos e as ilustrações estão sob a [licença MIT](LICENSE): dá pra ver, copiar, mudar e usar, mantendo o aviso da licença. Se você adaptar o conteúdo, mantenha também o aviso de que ele não substitui atendimento.

As fontes estão no fim da página e em `dados.js`. A ideia da viagem por rolagem e da cena que ouve veio do [Eyeverse](https://github.com/YildizDikme/eyeverse), de Yıldız Dikme. Nenhum código dele foi usado.
