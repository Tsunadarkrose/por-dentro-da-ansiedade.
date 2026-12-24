# Por dentro da ansiedade

**Português** · [English](README.en.md) · [Español](README.es.md)

Uma viagem em 3D pela cabeça de alguém que vive com ansiedade. A pessoa rola a página, entra pela cabeça e desce quatro níveis: o pensamento, o corpo, o que a gente faz e o alarme lá no fundo. Na volta, a câmera passa pelos mesmos lugares, agora calmos, e cada problema ganha a sua parte da solução. São dez ilustrações com volume, ligadas por túneis num caminho só.

Serve pra quem quer entender o que sente e pra psicólogos que queiram uma forma simples de explicar a ansiedade.

> Quem fez este projeto não é psicólogo. É um projeto aberto, sem fins lucrativos, feito a partir de material público de saúde. Ele explica, não dá diagnóstico e **não substitui atendimento**.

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
| Falar (ou segurar o dedo, ou a tecla 1) | Os nós dos pensamentos se desatam, a perna sossega aos poucos, a corrida na pista perde a pressa e o alarme pulsa mais devagar. Se a voz para, a cena fica como está e volta bem devagar |
| Falar mais alto (ou dois toques, ou a tecla 2) | A cena se abre e a luz cresce |
| Bater palma (ou um toque, ou a tecla 3) | Uma onda de luz passa. Na pista, outro caminho aparece por um instante |
| Ajuda | Contatos por país, som, movimento e fontes |

É uma tela só. A voz precisa de um toque pra ligar, porque o navegador exige. O som é analisado no aparelho, e nada é gravado nem enviado. Na abertura, a primeira fala já leva pra dentro da cabeça. Depois disso, só a rolagem move a viagem. O botão do lado mostra o que dá pra fazer em cada cena. As reações crescem aos poucos e têm intervalo mínimo entre elas, pra não piscar nem assustar.

## Acessibilidade e privacidade

- **Movimento:** em Ajuda dá pra escolher parado, suave ou completo. O site respeita a preferência do aparelho por menos movimento. Parado, o conteúdo continua inteiro e aparece um botão pra ligar o movimento.
- **Teclado e leitor de tela:** tudo funciona sem mouse, e os textos são texto de verdade, fora das imagens.
- **Celular:** a cena ocupa a tela toda, em pé ou deitado. Pontos de luz presos à ilustração abrem os textos numa folha, com a câmera parada. "Explorar esta cena" mostra os mesmos textos em lista.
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
| `ouvido.js` | Separa palma, voz alta e fala |
| `app.js` | Rolagem, reações, respiração e painel |
| `PROMPTS.md` | A ordem das ilustrações e como trocar uma |

## Contribuir

- **Texto de saúde:** toda afirmação precisa de fonte confiável, de preferência mais de uma.
- **Contato de ajuda:** só entra depois de lido na página oficial. O país pode ser diferente da língua.
- **Língua nova:** copie um bloco de `textos.js` inteiro e traduza.

## Licença

O código, os textos e as ilustrações estão sob a [licença MIT](LICENSE): dá pra ver, copiar, mudar e usar, mantendo o aviso da licença. Se você adaptar o conteúdo, mantenha também o aviso de que ele não substitui atendimento.

As fontes estão no fim da página e em `dados.js`. A ideia da viagem por rolagem e da cena que ouve veio do [Eyeverse](https://github.com/YildizDikme/eyeverse), de Yıldız Dikme. Nenhum código dele foi usado.
