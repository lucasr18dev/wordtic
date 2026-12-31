# Baggit - Wordtic

Jogo diário de palavras em que cada palavra é uma peça: desenhe-a na mala, uma célula por letra, em qualquer caminho sem diagonal. Letras iguais de palavras diferentes não se tocam. As células tracejadas são frágeis: ao fechar a mala, metade delas some.

Site estático, sem instalação nem build. `npm start` abre em `http://localhost:8150`; com `HOST=0.0.0.0`, abre também para o celular na mesma rede.

- `index.html`: telas e regras do jogo.
- `juice.js`: animações (GSAP, via jsDelivr). O jogo funciona sem elas.
- `icones.css`: ícones da Phosphor, só os que o jogo usa.
- `logo.js`: contornos dos títulos.
- `dias.js`: 300 desafios prontos, 100 do Diário e 200 do Aleatório. Gerado, não edite à mão.
- `gerar.js` e `solver.js`: criam os desafios e provam a melhor pontuação de cada um. O jogo também usa o solver, para a zona frágil e para mostrar a solução ótima. `npm run gerar` leva cerca de 2 minutos.

`npm test` confere o solver e todos os desafios.

© 2026 LittleLucas. Todos os direitos reservados.
