/* As imagens das cenas, na ordem da viagem:
   descida 1A, 2A, 3A, 4A, 5A · volta 5B, 4B, 3B, 2B, 1B. A 1B encerra, nada vem depois dela.
   ida e volta: a imagem de cada lado, em WebP. profundidade: cinza claro = perto, escuro = longe.
   foco: ponto de luz por onde a câmera entra (0 a 1, a partir do canto de cima à esquerda).
   largo: na tela larga, menor que 1 mostra a imagem mais inteira.
   celular: [quanto da largura aparece, qual ponto fica no meio]. pontos: onde as legendas apontam.
   Campos com "Volta" no nome só valem pra imagem B, quando o desenho dela é diferente da A. */
const IMAGENS = {
  cabeca: { ida: 'imagens/1A.webp', volta: 'imagens/1B.webp', profundidade: 'imagens/1-profundidade.png', foco: [.521, .4], celular: [.6, .465], gira: .272 },
  pensamentos: { ida: 'imagens/2A.webp', volta: 'imagens/2B.webp', profundidade: 'imagens/2-profundidade.png', profundidadeVolta: 'imagens/2B-profundidade.png', foco: [.511, .458], celular: [.56, .51], gira: .5 },
  corpo: { ida: 'imagens/3A.webp', volta: 'imagens/3B.webp', profundidade: 'imagens/3-profundidade.png', profundidadeVolta: 'imagens/3B-profundidade.png', foco: [.519, .354], focoVolta: [.496, .355], celular: [.54, .46], gira: .07, perna: 1,
    pontos: [[.6, .24], [.519, .354], [.56, .43], [.37, .6]], pontosVolta: [[.56, .27], [.496, .355], [.53, .44], [.33, .9]] },
  ciclo: { ida: 'imagens/4A.webp', volta: 'imagens/4B.webp', profundidade: 'imagens/4-profundidade.png', profundidadeVolta: 'imagens/4B-profundidade.png', foco: [.499, .55], celular: [.95, .5], largo: .88, gira: .165,
    pontos: [[.115, .325], [.435, .69], [.885, .325], [.5, .09]], pontosVolta: [[.435, .69], [.66, .66], [.86, .46], [.93, .13]] },
  alarme: { ida: 'imagens/5A.webp', volta: 'imagens/5B.webp', profundidade: 'imagens/5-profundidade.png', foco: [.502, .481], celular: [.6, .502], gira: .12 },
};
if (typeof module !== 'undefined') module.exports = IMAGENS;
