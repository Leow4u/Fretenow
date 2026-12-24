# Cadê o Papai Noel?

Rastreador do Papai Noel em página estática, sem servidor e sem build. Independente do restante do FreteNow (não é workspace do monorepo).

- `index.html`: tela, globo (d3-geo via CDN), jogo do Rabugildo e cartinha.
- `rota.js`: paradas, fusos e posição do trenó. Tudo é calculado a partir do relógio, então todos veem o trenó no mesmo lugar.
- `land.js`: continentes, Natural Earth 1:110m (domínio público).

Rodar: `npm start` e abrir http://localhost:8123. Testar: `npm test`.
Para publicar, suba a pasta em qualquer hospedagem estática com HTTPS (o botão de localização exige HTTPS).

A localização, a cartinha e o placar ficam só no aparelho da pessoa. Rabugildo, o quati, é personagem original.
