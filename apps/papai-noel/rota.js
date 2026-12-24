// Rota do trenó: em cada cidade ele chega na virada para 25/12, no horário local.
// Tudo depende só do relógio (UTC), então todo mundo vê o trenó no mesmo lugar sem servidor.
(function (g) {
  const H = 3600e3;
  // nome, país, lat, lon, fuso em dezembro (h). A ordem dentro do fuso é a ordem de visita.
  const PARADAS = [
    ['Kiritimati','Kiribati',1.9,-157.4,14],
    ['Apia','Samoa',-13.8,-171.8,13],["Nuku'alofa",'Tonga',-21.1,-175.2,13],['Auckland','Nova Zelândia',-36.8,174.8,13],
    ['Suva','Fiji',-18.1,178.4,12],['Majuro','Ilhas Marshall',7.1,171.4,12],
    ['Nouméa','Nova Caledônia',-22.3,166.5,11],['Sydney','Austrália',-33.9,151.2,11],['Melbourne','Austrália',-37.8,145,11],
    ['Adelaide','Austrália',-34.9,138.6,10.5],['Brisbane','Austrália',-27.5,153,10],['Port Moresby','Papua-Nova Guiné',-9.4,147.2,10],
    ['Darwin','Austrália',-12.5,130.8,9.5],['Tóquio','Japão',35.7,139.7,9],['Seul','Coreia do Sul',37.6,127,9],
    ['Pequim','China',39.9,116.4,8],['Xangai','China',31.2,121.5,8],['Hong Kong','China',22.3,114.2,8],['Manila','Filipinas',14.6,121,8],['Singapura','Singapura',1.35,103.8,8],['Perth','Austrália',-31.9,115.9,8],
    ['Jacarta','Indonésia',-6.2,106.8,7],['Hanói','Vietnã',21,105.8,7],['Bangkok','Tailândia',13.8,100.5,7],
    ['Yangon','Mianmar',16.8,96.2,6.5],['Daca','Bangladesh',23.8,90.4,6],['Katmandu','Nepal',27.7,85.3,5.75],
    ['Nova Délhi','Índia',28.6,77.2,5.5],['Mumbai','Índia',19.1,72.9,5.5],['Karachi','Paquistão',24.9,67,5],['Tashkent','Uzbequistão',41.3,69.2,5],
    ['Dubai','Emirados Árabes',25.2,55.3,4],['Moscou','Rússia',55.8,37.6,3],['Istambul','Turquia',41,29,3],['Bagdá','Iraque',33.3,44.4,3],['Nairóbi','Quênia',-1.3,36.8,3],['Antananarivo','Madagascar',-18.9,47.5,3],
    ['Belém da Judeia','Cisjordânia',31.7,35.2,2],['Cairo','Egito',30,31.2,2],['Atenas','Grécia',38,23.7,2],['Helsinque','Finlândia',60.2,24.9,2],['Kiev','Ucrânia',50.5,30.5,2],['Cidade do Cabo','África do Sul',-33.9,18.4,2],
    ['Luanda','Angola',-8.8,13.2,1],['Lagos','Nigéria',6.5,3.4,1],['Roma','Itália',41.9,12.5,1],['Berlim','Alemanha',52.5,13.4,1],['Estocolmo','Suécia',59.3,18.1,1],['Paris','França',48.9,2.4,1],['Madri','Espanha',40.4,-3.7,1],
    ['Lisboa','Portugal',38.7,-9.1,0],['Londres','Reino Unido',51.5,-.1,0],['Reykjavík','Islândia',64.1,-21.9,0],['Dacar','Senegal',14.7,-17.4,0],
    ['Praia','Cabo Verde',14.9,-23.5,-1],['Nuuk','Groenlândia',64.2,-51.7,-2],['Fernando de Noronha','Brasil',-3.85,-32.4,-2],
    ['Natal','Brasil',-5.8,-35.2,-3],['Recife','Brasil',-8.05,-34.9,-3],['Salvador','Brasil',-13,-38.5,-3],['Fortaleza','Brasil',-3.7,-38.5,-3],['Belém','Brasil',-1.45,-48.5,-3],['Brasília','Brasil',-15.8,-47.9,-3],['Belo Horizonte','Brasil',-19.9,-43.9,-3],['Rio de Janeiro','Brasil',-22.9,-43.2,-3],['São Paulo','Brasil',-23.55,-46.6,-3],['Curitiba','Brasil',-25.4,-49.3,-3],['Porto Alegre','Brasil',-30,-51.2,-3],['Montevidéu','Uruguai',-34.9,-56.2,-3],['Buenos Aires','Argentina',-34.6,-58.4,-3],['Santiago','Chile',-33.4,-70.7,-3],
    ["St. John's",'Canadá',47.6,-52.7,-3.5],
    ['Halifax','Canadá',44.6,-63.6,-4],['Santo Domingo','Rep. Dominicana',18.5,-69.9,-4],['Caracas','Venezuela',10.5,-66.9,-4],['Manaus','Brasil',-3.1,-60,-4],['Cuiabá','Brasil',-15.6,-56.1,-4],['La Paz','Bolívia',-16.5,-68.1,-4],
    ['Rio Branco','Brasil',-10,-67.8,-5],['Lima','Peru',-12,-77,-5],['Bogotá','Colômbia',4.7,-74.1,-5],['Havana','Cuba',23.1,-82.4,-5],['Nova York','Estados Unidos',40.7,-74,-5],['Toronto','Canadá',43.7,-79.4,-5],
    ['Chicago','Estados Unidos',41.9,-87.6,-6],['Cidade do México','México',19.4,-99.1,-6],['Cidade da Guatemala','Guatemala',14.6,-90.5,-6],
    ['Denver','Estados Unidos',39.7,-105,-7],['Los Angeles','Estados Unidos',34.1,-118.2,-8],['Vancouver','Canadá',49.3,-123.1,-8],
    ['Anchorage','Estados Unidos',61.2,-149.9,-9],['Honolulu','Havaí',21.3,-157.9,-10],['Pago Pago','Samoa Americana',-14.3,-170.7,-11],
  ].map(([n, p, lat, lon, off]) => ({ n, p, lat, lon, off }));

  // Outras cidades que a pessoa pode escolher; entram na rota dela.
  const br = (s, off) => s.split('|').map(x => { const [n, lat, lon] = x.split(','); return { n, p: 'Brasil', lat: +lat, lon: +lon, off }; });
  const EXTRAS = [
    ...br('Aracaju,-10.9,-37.1|Campinas,-22.9,-47.1|Campina Grande,-7.2,-35.9|Caxias do Sul,-29.2,-51.2|Feira de Santana,-12.3,-39|Florianópolis,-27.6,-48.5|Foz do Iguaçu,-25.5,-54.6|Goiânia,-16.7,-49.3|João Pessoa,-7.1,-34.9|Joinville,-26.3,-48.8|Juiz de Fora,-21.8,-43.4|Londrina,-23.3,-51.2|Macapá,0,-51.1|Maceió,-9.7,-35.7|Maringá,-23.4,-51.9|Niterói,-22.9,-43.1|Palmas,-10.2,-48.3|Petrolina,-9.4,-40.5|Ribeirão Preto,-21.2,-47.8|Santarém,-2.4,-54.7|Santos,-23.96,-46.3|São José dos Campos,-23.2,-45.9|São José do Rio Preto,-20.8,-49.4|São Luís,-2.5,-44.3|Sorocaba,-23.5,-47.5|Teresina,-5.1,-42.8|Uberlândia,-18.9,-48.3|Vitória,-20.3,-40.3', -3),
    ...br('Boa Vista,2.8,-60.7|Campo Grande,-20.5,-54.6|Porto Velho,-8.8,-63.9', -4),
    { n: 'Porto', p: 'Portugal', lat: 41.1, lon: -8.6, off: 0 }, { n: 'Dublin', p: 'Irlanda', lat: 53.3, lon: -6.3, off: 0 },
    { n: 'Barcelona', p: 'Espanha', lat: 41.4, lon: 2.2, off: 1 }, { n: 'Maputo', p: 'Moçambique', lat: -25.9, lon: 32.6, off: 2 },
    { n: 'Miami', p: 'Estados Unidos', lat: 25.8, lon: -80.2, off: -5 }, { n: 'Boston', p: 'Estados Unidos', lat: 42.4, lon: -71.1, off: -5 }, { n: 'Orlando', p: 'Estados Unidos', lat: 28.5, lon: -81.4, off: -5 },
    { n: 'Assunção', p: 'Paraguai', lat: -25.3, lon: -57.6, off: -3 },
  ];

  const POLO = { n: 'Polo Norte', p: 'Oficina', lat: 89, lon: 0, polo: true };
  const rad = Math.PI / 180;
  function km(a, b) {
    const s = Math.sin((b.lat - a.lat) * rad / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lon - a.lon) * rad / 2) ** 2;
    return 12742 * Math.asin(Math.min(1, Math.sqrt(s)));
  }
  // O Natal em foco: depois de 26/12 (UTC), já conta para o próximo.
  function ano(agora) { const d = new Date(agora), y = d.getUTCFullYear(); return agora >= Date.UTC(y, 11, 26) ? y + 1 : y; }

  function montar(y, casa) {
    const meia = off => Date.UTC(y, 11, 25) - off * H;
    const offs = [...new Set(PARADAS.map(s => s.off))].sort((a, b) => b - a);
    const r = [];
    offs.forEach((o, i) => {
      const grupo = PARADAS.filter(s => s.off === o);
      const vao = (i + 1 < offs.length ? meia(offs[i + 1]) - meia(o) : H) / grupo.length;
      grupo.forEach((s, k) => r.push({ ...s, t: meia(o) + k * vao }));
    });
    if (casa) {
      const igual = r.find(s => s.off === casa.off && km(s, casa) < 25);
      if (igual) igual.casa = true;
      else {
        const perto = r.filter(s => s.off === casa.off).sort((a, b) => km(a, casa) - km(b, casa))[0];
        const base = perto || r.filter(s => s.t <= meia(casa.off)).pop() || r[0];
        const prox = r[r.indexOf(base) + 1];
        const t = perto ? (base.t + (prox ? prox.t : base.t + H)) / 2 : Math.max(meia(casa.off), base.t + 60e3);
        r.push({ ...casa, t, casa: true });
        r.sort((a, b) => a.t - b.t);
      }
    }
    r.unshift({ ...POLO, t: r[0].t - H / 2 });
    r.push({ ...POLO, t: r[r.length - 1].t + H });
    return r;
  }

  // Onde ele está: parada atual/anterior, próxima e quanto do trecho já voou (0 a 1).
  function onde(r, t) {
    const fim = r.length - 1;
    if (t < r[0].t) return { fase: 'antes', de: r[0], para: r[1], f: 0, i: 0 };
    if (t >= r[fim].t) return { fase: 'fim', de: r[fim], para: r[fim], f: 0, i: fim };
    let i = 0; while (r[i + 1].t <= t) i++;
    const x = (t - r[i].t) / (r[i + 1].t - r[i].t), parado = i ? .3 : 0;
    const u = Math.max(0, (x - parado) / (1 - parado));
    return { fase: 'noite', de: r[i], para: r[i + 1], f: u * u * (3 - 2 * u), i, entregando: i > 0 && x < parado };
  }
  const api = { PARADAS, EXTRAS, POLO, km, ano, montar, onde };
  if (typeof module === 'object' && module.exports) module.exports = api; else g.Rota = api;
})(typeof window === 'object' ? window : globalThis);
