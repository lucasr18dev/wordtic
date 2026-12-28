# Baggit - Wordtic

Jogo diário de palavras em que cada palavra é uma peça: desenhe-a na mala, uma célula por letra, em qualquer caminho sem diagonal. Letras iguais de palavras diferentes não se tocam. Ao fechar a mala, algumas células somem.

Site estático, sem instalação nem build: sirva a pasta por HTTP e abra `index.html`.

- `index.html`: telas e regras do jogo.
- `juice.js`: animações (GSAP, via jsDelivr). O jogo funciona sem elas.
- `logo.js`: contornos dos títulos.
- `dias.js`: 300 desafios prontos, 100 do Diário e 200 do Aleatório. Gerado, não edite à mão.
- `gerar.js` e `solver.js`: criam os desafios e provam a melhor pontuação de cada um. `npm run gerar` leva cerca de 2 minutos.

`npm test` confere o solver e todos os desafios.

© 2026 LittleLucas. Todos os direitos reservados.
