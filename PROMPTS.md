# Imagens das cenas

São dez imagens em 16:9, sem texto dentro: A na descida, B na volta.

| Cena | Nome em `imagens.js` | Descida | Volta |
| --- | --- | --- | --- |
| A cabeça | `cabeca` | 1A, pronta | 1B, pronta |
| Os pensamentos | `pensamentos` | 2A, pronta | 2B, pronta |
| O corpo | `corpo` | 3A, pronta | 3B, em uso com um ajuste |
| O ciclo | `ciclo` | 4A, pronta | 4B, pronta |
| O alarme | `alarme` | 5A, pronta | 5B, pronta |

A ordem na tela é 1A, 2A, 3A, 4A, 5A, 5B, 4B, 3B, 2B, 1B. A 1B encerra a viagem e nada vem depois dela.

A 3B original veio com uma perna a mais. `imagens/3B.webp` é uma cópia sem ela, feita a partir da original.

## Imagens das práticas

Três imagens extras, em `imagens/praticas`, aparecem só dentro das práticas das cenas 3A, 5B e 4B. Elas não são cenas novas.

## Trocar uma imagem

Cada imagem é projetada sobre formas em 3D e separada em partes, em `imagens/camadas`:

- **`fundo` e `base`:** o cenário sem as figuras, e a parte escura dele.
- **`corpo`, `perna`, `pista`, `pessoa`, `nucleo` e `recorte`:** as figuras recortadas.
- **`relevo`:** a altura e a inclinação de cada figura, que dão o volume e a luz.

Quem trocar uma imagem precisa refazer essas partes, com os mesmos nomes. Se a pose ou a composição mudar, os pontos de `FOTOS`, `POSTURA` e `TRILHA`, em `mundo.js`, também mudam.
