/* ============================================================
   DADOS DO PLANO  (edite aqui para mudar assuntos, metas, datas)
   Edital IBGE 03/2026 · Recenseador · Banca Cesgranrio
   Prova: 60 questões = Técnicos 30 + Português 15 + Matemática 15 (peso 1 cada)
   ============================================================ */
(function () {
  'use strict';

  const START_DATE = '2026-11-26';              // dia 1 do plano (quinta-feira)
  const EXAM_DATE = '2027-01-31';               // prova objetiva
  const HOLIDAYS = ['2026-12-25', '2027-01-01']; // não contam como dia útil
  const STUDY_DAYS = 30;                         // dias para ver TODO o edital
  const TOTAL_DAYS = 45;                         // 30 de conteúdo + 15 de revisão/questões

  // Perfis iniciais (cada pessoa pode criar outros pelo site)
  const DEFAULT_PROFILES = [
    { id: 'luis', name: 'Luis', color: '#2f7de1', avatar: { t: 'fox' }, ts: 0 },
    { id: 'iris', name: 'Iris', color: '#d6409f', avatar: { t: 'bunny' }, ts: 0 },
    { id: 'william', name: 'William', color: '#d9a400', avatar: { t: 'lion' }, ts: 0 },
  ];

  const DISCS = {
    tec: { id: 'tec', name: 'Conhecimentos Técnicos', short: 'Técnicos', color: '#2e9e6b', questoes: 30 },
    pt: { id: 'pt', name: 'Língua Portuguesa', short: 'Português', color: '#7c5cd6', questoes: 15 },
    mat: { id: 'mat', name: 'Matemática', short: 'Matemática', color: '#d9642b', questoes: 15 },
  };

  const EIXOS = {
    interp: 'Interpretação',
    gram: 'Gramática',
    calc: 'Cálculo',
    prop: 'Proporção e %',
    geo: 'Medidas e Geometria',
    graf: 'Gráficos e Mapas',
    tconc: 'Técnico: Conceitos',
    tcampo: 'Técnico: Campo',
    tagro: 'Técnico: Atividades',
  };

  // dif: 1 fácil · 2 médio · 3 pesado (mais questões e mais atenção)
  const T = (id, disc, n, t, s, dif, eixo, foco, liga) => ({ id, disc, n, t, s, dif, eixo, foco, liga });

  const PT = [
    T('p1', 'pt', 'LP I', 'Compreensão de texto: ideia central e informações', 'Compreensão I', 3, 'interp',
      'Leia 2x: primeiro a ideia geral, depois os detalhes. Treine tema, ideia central, informação explícita x inferência e título adequado.',
      'Ponto de partida: toda a prova de Português depende de leitura.'),
    T('p2', 'pt', 'LP II', 'Significação das palavras: sinônimos, antônimos e homônimos', 'Sinônimos e antônimos', 2, 'interp',
      'Sentido pelo contexto; sinônimo x antônimo; homônimos e parônimos (mal/mau, a cerca de/acerca de, cesta/sexta).',
      'Vocabulário é a chave para entender os textos de ontem.'),
    T('p3', 'pt', 'LP III', 'Pontuação', 'Pontuação', 2, 'gram',
      'Vírgula (enumeração, aposto, vocativo, adjunto deslocado), ponto, ponto e vírgula, dois-pontos, travessão e aspas.',
      'Pontuar bem exige entender o sentido das frases e das palavras.'),
    T('p4', 'pt', 'LP III', 'Estrutura e sequência lógica de frases e parágrafos', 'Sequência lógica', 2, 'interp',
      'Conectivos (mas, porque, portanto), coesão e coerência, ordenar frases e parágrafos, tópico frasal.',
      'Usa a pontuação de ontem para enxergar onde as ideias começam e terminam.'),
    T('p5', 'pt', 'LP IV', 'Ortografia oficial', 'Ortografia', 2, 'gram',
      'S/Z/X/CH, G/J, SS/Ç, H; Novo Acordo Ortográfico (hífen, trema, ditongos abertos).',
      'Entra no estudo da forma das palavras, depois do estudo de frases.'),
    T('p6', 'pt', 'LP IV', 'Acentuação gráfica', 'Acentuação', 2, 'gram',
      'Oxítonas, paroxítonas, proparoxítonas; hiatos e ditongos; acento diferencial.',
      'Acentuar depende da sílaba tônica; conecta com a ortografia de ontem.'),
    T('p7', 'pt', 'LP V', 'Classes das palavras I: substantivo, adjetivo, artigo, numeral e advérbio', 'Classes das palavras I', 2, 'gram',
      'Reconhecer a classe pela função na frase; flexões de gênero, número e grau.',
      'Agora você nomeia o que já usou nas aulas anteriores.'),
    T('p8', 'pt', 'LP V', 'Classes das palavras II: pronome, verbo, preposição, conjunção e interjeição', 'Classes das palavras II', 2, 'gram',
      'Pronomes e verbos (base dos próximos dias), preposições e conjunções (ligam as ideias).',
      'Completa as classes de ontem e abre o caminho para pronomes e verbos.'),
    T('p9', 'pt', 'LP IX', 'Emprego dos pronomes', 'Pronomes', 3, 'gram',
      'Retos/oblíquos, tratamento, possessivos, demonstrativos, relativos (que, cujo, onde) e colocação (próclise, ênclise).',
      'Aprofunda o pronome visto em Classes das palavras II.'),
    T('p10', 'pt', 'LP VIII', 'Emprego dos verbos regulares e irregulares', 'Verbos', 3, 'gram',
      'Conjugações, tempos e modos; irregulares comuns (ser, ir, ter, vir, pôr, fazer, ver, dar); "se vier / se vir".',
      'Verbo é a classe mais cobrada; vem depois dos pronomes para fixar a conjugação.'),
    T('p11', 'pt', 'LP VIII', 'Vozes dos verbos', 'Vozes verbais', 2, 'gram',
      'Ativa, passiva (analítica e sintética) e reflexiva; transformar ativa em passiva.',
      'Usa os verbos de ontem: precisa achar sujeito e objeto.'),
    T('p12', 'pt', 'LP VI', 'Concordância nominal', 'Concordância nominal', 3, 'gram',
      'Artigo, adjetivo, numeral e pronome concordando com o substantivo; casos especiais (anexo, obrigado, meio, bastante, é proibido).',
      'Parte das classes (substantivo/adjetivo) vistas na semana anterior.'),
    T('p13', 'pt', 'LP VI', 'Concordância verbal', 'Concordância verbal', 3, 'gram',
      'Sujeito simples/composto/posposto, coletivos, "a maioria de", relativos, verbos impessoais (haver, fazer) e "se".',
      'Precisa de sujeito e de voz passiva sintética (dia das vozes).'),
    T('p14', 'pt', 'LP VII', 'Regência nominal e verbal', 'Regência', 3, 'gram',
      'Assistir, aspirar, obedecer, preferir, visar, chegar/ir, informar, esquecer/lembrar; relação com a crase.',
      'Regência pede preposição; fecha o trio concordância + regência.'),
    T('p15', 'pt', 'LP I', 'Compreensão de texto II: interpretação avançada, tudo integrado', 'Compreensão II', 3, 'interp',
      'Inferência, ironia, relação entre as partes do texto e tipologias; resolva textos completos usando todo o conteúdo.',
      'Fecha o ciclo: usa vocabulário, pontuação, coesão e gramática.'),
  ];

  const MAT = [
    T('m1', 'mat', 'MAT I', 'Números naturais: operações e propriedades', 'Números naturais', 1, 'calc',
      'Quatro operações, potências simples, expressões numéricas (ordem das operações) e propriedades.',
      'Base de toda a Matemática.'),
    T('m2', 'mat', 'MAT I', 'Múltiplos e divisores (MMC e MDC)', 'Múltiplos e divisores', 2, 'calc',
      'Critérios de divisibilidade, números primos, fatoração, MMC e MDC.',
      'Usa multiplicação e divisão de ontem.'),
    T('m3', 'mat', 'MAT I', 'Problemas com números naturais', 'Problemas (naturais)', 2, 'calc',
      'Interpretar o enunciado, montar a conta, problemas de MMC/MDC e divisão com resto.',
      'Aplica operações + MMC/MDC em situações do dia a dia.'),
    T('m4', 'mat', 'MAT II', 'Números inteiros: operações e propriedades', 'Números inteiros', 2, 'calc',
      'Regra de sinais, módulo, reta numérica, expressões com negativos.',
      'Estende os naturais para os negativos.'),
    T('m5', 'mat', 'MAT II', 'Números racionais: frações e decimais', 'Frações e decimais', 3, 'calc',
      'Fração, simplificação, operações, fração ↔ decimal, comparação e problemas.',
      'Fração é divisão e usa MMC (dia 2) e sinais (ontem).'),
    T('m6', 'mat', 'MAT III', 'Razão e proporção', 'Razão e proporção', 2, 'prop',
      'Razão, escala, proporção e propriedade fundamental (produto dos meios = produto dos extremos).',
      'Razão é fração; o dia de frações é a base.'),
    T('m7', 'mat', 'MAT III', 'Grandezas proporcionais e divisão proporcional', 'Grandezas proporcionais', 3, 'prop',
      'Grandezas direta e inversamente proporcionais; dividir um valor em partes proporcionais.',
      'Proporção aplicada a grandezas.'),
    T('m8', 'mat', 'MAT III', 'Regra de três simples', 'Regra de três', 3, 'prop',
      'Direta e inversa; montar a tabela, identificar a relação, problemas do cotidiano.',
      'Regra de três = proporção + grandezas.'),
    T('m9', 'mat', 'MAT III', 'Porcentagem', 'Porcentagem', 3, 'prop',
      'Parte de um todo, desconto e acréscimo, aumentos sucessivos, porcentagem como fração e como regra de três.',
      'Porcentagem é uma regra de três com base 100.'),
    T('m10', 'mat', 'MAT IV', 'Equações do 1º grau e problemas', 'Equações do 1º grau', 3, 'calc',
      'Isolar a incógnita, traduzir o enunciado para equação, problemas.',
      'Usa operações, inteiros e frações para resolver incógnitas.'),
    T('m11', 'mat', 'MAT V', 'Medidas de comprimento, massa e tempo; sistema métrico e conversões', 'Medidas e conversões', 2, 'geo',
      'km-m-cm, kg-g, h-min-s; sistema métrico decimal e conversões.',
      'Conversão é proporção em ação.'),
    T('m12', 'mat', 'MAT VI', 'Perímetros e áreas', 'Perímetro e área', 3, 'geo',
      'Quadrado, retângulo, triângulo, trapézio, círculo; m², hectare (aparece muito no Censo Agro!).',
      'Usa as conversões de medida de ontem (m → m² → ha).'),
    T('m13', 'mat', 'MAT VI', 'Volumes e capacidade', 'Volumes', 2, 'geo',
      'Cubo, paralelepípedo, cilindro; m³ ↔ litros.',
      'Área de ontem vira volume (área da base x altura).'),
    T('m14', 'mat', 'MAT VII', 'Leitura e interpretação de tabelas, gráficos e quadros', 'Tabelas e gráficos', 3, 'graf',
      'Barras, linhas, setores e tabelas de dupla entrada; calcular porcentagem, média e variação.',
      'Aplica porcentagem e proporção em dados reais.'),
    T('m15', 'mat', 'MAT VIII', 'Leitura e interpretação de mapas, croquis e esquemas', 'Mapas e croquis', 2, 'graf',
      'Escala, legenda, rosa dos ventos, leitura de caminhos e esquemas.',
      'Escala é razão/proporção; conversa com o dia de mapas no bloco técnico.'),
  ];

  // Conhecimentos Técnicos: roteiro montado a partir dos Manuais do Recenseador de censos anteriores
  // e da estrutura do 12º Censo. Ajuste os títulos conforme o sumário da apostila oficial da Cesgranrio.
  const TEC = [
    T('t1', 'tec', 'CT', 'O Censo Agropecuário, Florestal e Aquícola: o que é e para que serve', 'O que é o Censo', 1, 'tconc',
      'Maior levantamento estatístico do setor no país; base para ações econômicas, políticas, sociais e ambientais; 12º Censo com coleta prevista para 2027.',
      'Ponto de partida do bloco técnico.'),
    T('t2', 'tec', 'CT', 'Histórico, recomendações da FAO, fundamento legal e período de referência', 'Histórico, FAO e lei', 2, 'tconc',
      'Censos anteriores, recomendações internacionais da FAO, base legal e período de referência. Confirme datas e leis na apostila.',
      'Aprofunda o "para que serve" com o contexto histórico e legal.'),
    T('t3', 'tec', 'CT', 'Estabelecimento agropecuário: conceito', 'Estabelecimento (conceito)', 3, 'tconc',
      'Unidade de produção dedicada, total ou parcialmente, a atividades agropecuárias, florestais ou aquícolas, sob uma única administração (produtor ou administrador), independente de tamanho, forma jurídica ou situação urbana/rural.',
      'Conceito central do Censo; tudo gira em torno dele.'),
    T('t4', 'tec', 'CT', 'Estabelecimento: o que entra, o que não entra e casos especiais', 'Estabelecimento (casos)', 3, 'tconc',
      'Fazendas, sítios, chácaras, granjas; quando áreas formam um ou dois estabelecimentos; se houver indústria, só a parte agropecuária entra.',
      'Aplica o conceito de ontem em situações práticas.'),
    T('t5', 'tec', 'CT', 'Produtor, administrador e informante', 'Produtor e informante', 2, 'tconc',
      'Quem é o produtor, o administrador e o informante adequado (quem conhece o estabelecimento).',
      'Todo estabelecimento tem uma administração; agora, quem são as pessoas.'),
    T('t6', 'tec', 'CT', 'Divisão política e administrativa do Brasil', 'Divisão política', 1, 'tconc',
      'Grandes Regiões, UFs, municípios, distritos; organização federativa.',
      'Muda para a base territorial: onde estão os estabelecimentos.'),
    T('t7', 'tec', 'CT', 'Setor censitário, áreas urbana e rural e localização', 'Setor censitário', 2, 'tconc',
      'Setor censitário como unidade de coleta, limites, situação urbana/rural, endereço rural.',
      'O setor fica dentro do município (ontem).'),
    T('t8', 'tec', 'CT', 'Mapas, croquis e orientação em campo', 'Mapas e croquis (campo)', 2, 'tconc',
      'Ler o mapa do setor, legenda, pontos de referência, croqui do percurso, rosa dos ventos.',
      'Usa o setor de ontem como mapa de trabalho.'),
    T('t9', 'tec', 'CT', 'O Recenseador: atribuições, postura e identificação', 'Papel do recenseador', 2, 'tcampo',
      'O que faz, deveres e condutas, apresentação pessoal, identificação e relação com o supervisor.',
      'Do território para quem o percorre.'),
    T('t10', 'tec', 'CT', 'Sigilo estatístico, ética e proteção de dados', 'Sigilo e ética', 3, 'tcampo',
      'Dever de sigilo das informações individuais, uso exclusivamente estatístico, conduta ética e proteção de dados (LGPD).',
      'A postura de ontem tem o sigilo como pilar.'),
    T('t11', 'tec', 'CT', 'A entrevista: abordagem, perguntas e tratamento de dúvidas', 'A entrevista', 2, 'tcampo',
      'Apresentar o Censo, conduzir sem induzir respostas, ler a pergunta como está escrita, esclarecer dúvidas e registrar exatamente o que for dito.',
      'Aplica ética e postura na conversa com o produtor.'),
    T('t12', 'tec', 'CT', 'Dispositivo de coleta e boas práticas de registro', 'Dispositivo de coleta', 2, 'tcampo',
      'Uso do dispositivo móvel de coleta, transmissão e segurança dos dados, cuidados no campo.',
      'A entrevista de ontem é registrada no dispositivo.'),
    T('t13', 'tec', 'CT', 'O questionário: estrutura, blocos e instruções gerais de preenchimento', 'Estrutura do questionário', 2, 'tcampo',
      'Como o questionário é organizado, ordem dos blocos, regras gerais de preenchimento e conferência.',
      'Une entrevista + dispositivo: o que se pergunta e onde se registra.'),
    T('t14', 'tec', 'CT', 'Identificação e caracterização do estabelecimento', 'Identificação', 2, 'tcampo',
      'Primeiros blocos: identificar o estabelecimento, localizar e caracterizar o produtor.',
      'Começa a preencher o questionário de ontem, bloco a bloco.'),
    T('t15', 'tec', 'CT', 'Área do estabelecimento e condição legal das terras', 'Área e condição legal', 3, 'tagro',
      'Área total; terras próprias, arrendadas, em parceria, ocupadas; unidades de medida (hectare, alqueire) e conversões.',
      'Usa a identificação de ontem e a matemática de áreas.'),
    T('t16', 'tec', 'CT', 'Utilização das terras', 'Utilização das terras', 3, 'tagro',
      'Lavouras, pastagens, matas e florestas, áreas de descanso, construções e benfeitorias.',
      'Divide a área de ontem pelo uso.'),
    T('t17', 'tec', 'CT', 'Pessoal ocupado e relações de trabalho', 'Pessoal ocupado', 2, 'tagro',
      'Quem trabalha no estabelecimento: família, empregados, parceiros; como contar e registrar.',
      'Quem trabalha nas terras que você acabou de classificar.'),
    T('t18', 'tec', 'CT', 'Lavouras temporárias', 'Lavouras temporárias', 3, 'tagro',
      'Cultivos de ciclo curto (soja, milho, feijão, arroz, mandioca), área plantada x colhida e quantidade produzida.',
      'Detalha o item "lavouras" da utilização das terras.'),
    T('t19', 'tec', 'CT', 'Lavouras permanentes', 'Lavouras permanentes', 3, 'tagro',
      'Cultivos de ciclo longo (café, laranja, cacau, banana), diferença para as temporárias, pés existentes.',
      'Compare e contraste com as temporárias de ontem.'),
    T('t20', 'tec', 'CT', 'Horticultura, floricultura e viveiros', 'Horticultura e flores', 2, 'tagro',
      'Hortaliças, flores, viveiros de mudas; produção em ambiente protegido.',
      'Terceiro tipo de cultivo, depois de temporárias e permanentes.'),
    T('t21', 'tec', 'CT', 'Pecuária I: bovinos e demais grandes animais', 'Pecuária: bovinos', 3, 'tagro',
      'Efetivo de bovinos, bubalinos, equinos; finalidade (corte, leite), pastagens.',
      'Pastagens (utilização das terras) sustentam o rebanho.'),
    T('t22', 'tec', 'CT', 'Pecuária II: suínos, aves, pequenos animais e produtos de origem animal', 'Aves, suínos e produtos', 3, 'tagro',
      'Suínos, aves, ovinos, caprinos; leite, ovos, mel e outros produtos.',
      'Completa a pecuária de ontem.'),
    T('t23', 'tec', 'CT', 'Silvicultura e extração vegetal (atividade florestal)', 'Silvicultura e extração', 3, 'tagro',
      'Florestas plantadas x nativas, produtos madeireiros e não madeireiros, extração vegetal.',
      'Retoma "matas e florestas" da utilização das terras.'),
    T('t24', 'tec', 'CT', 'Aquicultura e pesca (atividade aquícola)', 'Aquicultura', 3, 'tagro',
      'Criação de peixes e outros organismos aquáticos, tanques e viveiros, produção.',
      'Terceira atividade do nome do Censo: agro + floresta + aqui.'),
    T('t25', 'tec', 'CT', 'Agroindústria rural', 'Agroindústria rural', 2, 'tagro',
      'Transformação de produtos do próprio estabelecimento (queijo, farinha, doces, etc.).',
      'Une tudo o que foi produzido nos dias anteriores.'),
    T('t26', 'tec', 'CT', 'Recursos e práticas: máquinas, adubos, agrotóxicos, irrigação e assistência técnica', 'Recursos e práticas', 2, 'tagro',
      'O que o produtor usa para produzir e como registrar essas informações.',
      'Meios usados em todas as atividades vistas.'),
    T('t27', 'tec', 'CT', 'Financiamento, despesas e receitas do estabelecimento', 'Financiamento e receitas', 2, 'tagro',
      'Origem do dinheiro e dos gastos; como registrar valores com cuidado.',
      'A parte econômica do que foi produzido.'),
    T('t28', 'tec', 'CT', 'Recortes de produtores: sexo, cor ou raça e outras características', 'Perfil do produtor', 2, 'tcampo',
      'Novidade do 12º Censo: recorte de produtores e produtoras; autodeclaração e tratamento respeitoso.',
      'Volta ao produtor (dia 5), agora com o recorte de perfil.'),
    T('t29', 'tec', 'CT', 'Situações especiais: recusa, ausência, conferência e controle de qualidade', 'Recusa e qualidade', 2, 'tcampo',
      'Como agir diante de recusa ou ausência do informante, conferir o que foi coletado, retorno e supervisão.',
      'Usa tudo: entrevista, questionário, sigilo e postura.'),
    T('t30', 'tec', 'CT', 'Fechamento técnico: visão integrada do Censo', 'Fechamento técnico', 3, 'tcampo',
      'Refaça um mapa mental do conceito de estabelecimento até o questionário completo; resolva questões misturadas.',
      'Costura os 29 dias anteriores.'),
  ];

  const TOPICS = [].concat(TEC, PT, MAT);
  const TOPIC = {};
  TOPICS.forEach((t) => (TOPIC[t.id] = t));

  const META = {
    tec: { 1: 10, 2: 14, 3: 18 },
    pt: { 1: 8, 2: 10, 3: 14 },
    mat: { 1: 8, 2: 12, 3: 16 },
  };
  const metaOf = (t) => META[t.disc][t.dif];

  // ---------- calendário de dias úteis ----------
  function pad(n) { return String(n).padStart(2, '0'); }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseYmd(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }

  function businessDays(startStr, count) {
    const out = [];
    const d = parseYmd(startStr);
    while (out.length < count) {
      const dow = d.getDay();
      const s = ymd(d);
      if (dow !== 0 && dow !== 6 && HOLIDAYS.indexOf(s) < 0) out.push(s);
      d.setDate(d.getDate() + 1);
    }
    return out;
  }
  const DATES = businessDays(START_DATE, TOTAL_DAYS);

  // ---------- montagem dos dias ----------
  const range = (prefix, a, b) => { const r = []; for (let i = a; i <= b; i++) r.push(prefix + i); return r; };
  const days = [];

  for (let i = 0; i < STUDY_DAYS; i++) {
    const tec = TEC[i];
    const aux = i % 2 === 0 ? PT[i / 2] : MAT[(i - 1) / 2];
    days.push({
      n: i + 1,
      date: DATES[i],
      fase: 'estudo',
      titulo: tec.s + ' + ' + aux.s,
      items: [
        { disc: 'tec', topic: tec.id, meta: metaOf(tec) },
        { disc: aux.disc, topic: aux.id, meta: metaOf(aux) },
      ],
      prev: i > 0 ? days[i - 1].items.map((x) => x.topic) : [],
    });
  }

  const REV = [
    ['Revisão em massa 1', [['tec', 40, range('t', 1, 10), 'Técnicos · tópicos 1 a 10'], ['pt', 20, range('p', 1, 5), 'Português · aulas 1 a 5'], ['mat', 20, range('m', 1, 5), 'Matemática · aulas 1 a 5']]],
    ['Revisão em massa 2', [['tec', 40, range('t', 11, 20), 'Técnicos · tópicos 11 a 20'], ['pt', 20, range('p', 6, 10), 'Português · aulas 6 a 10'], ['mat', 20, range('m', 6, 10), 'Matemática · aulas 6 a 10']]],
    ['Revisão em massa 3', [['tec', 40, range('t', 21, 30), 'Técnicos · tópicos 21 a 30'], ['pt', 20, range('p', 11, 15), 'Português · aulas 11 a 15'], ['mat', 20, range('m', 11, 15), 'Matemática · aulas 11 a 15']]],
    ['Caça aos erros', [['tec', 40, null, 'Técnicos · seus assuntos mais fracos'], ['pt', 20, null, 'Português · seus assuntos mais fracos'], ['mat', 20, null, 'Matemática · seus assuntos mais fracos']]],
    ['SIMULADO 1 (60 questões)', [['tec', 30, null, 'Simulado · Técnicos'], ['pt', 15, null, 'Simulado · Português'], ['mat', 15, null, 'Simulado · Matemática']]],
    ['Correção do simulado + Técnicos pesado', [['tec', 45, null, 'Técnicos · bateria de questões'], ['pt', 15, null, 'Português · refazer erros'], ['mat', 15, null, 'Matemática · refazer erros']]],
    ['Matemática pesado (% · regra de três · gráficos)', [['mat', 40, range('m', 6, 15), 'Matemática · proporção, %, medidas e gráficos'], ['pt', 20, null, 'Português · questões mistas'], ['tec', 25, null, 'Técnicos · questões mistas']]],
    ['Português pesado (texto · gramática)', [['pt', 40, null, 'Português · textos e gramática'], ['mat', 20, null, 'Matemática · questões mistas'], ['tec', 25, null, 'Técnicos · questões mistas']]],
    ['SIMULADO 2 (60 questões)', [['tec', 30, null, 'Simulado · Técnicos'], ['pt', 15, null, 'Simulado · Português'], ['mat', 15, null, 'Simulado · Matemática']]],
    ['Correção do simulado + caderno de erros', [['tec', 40, null, 'Técnicos · refazer erros'], ['pt', 20, null, 'Português · refazer erros'], ['mat', 20, null, 'Matemática · refazer erros']]],
    ['Técnicos intensivo', [['tec', 60, null, 'Técnicos · bateria longa'], ['pt', 15, null, 'Português · manutenção'], ['mat', 15, null, 'Matemática · manutenção']]],
    ['Português e Matemática intensivo', [['pt', 30, null, 'Português · bateria'], ['mat', 30, null, 'Matemática · bateria'], ['tec', 30, null, 'Técnicos · manutenção']]],
    ['SIMULADO 3 (60 questões)', [['tec', 30, null, 'Simulado · Técnicos'], ['pt', 15, null, 'Simulado · Português'], ['mat', 15, null, 'Simulado · Matemática']]],
    ['Revisão final dos erros dos 3 simulados', [['tec', 30, null, 'Técnicos · erros dos simulados'], ['pt', 15, null, 'Português · erros dos simulados'], ['mat', 15, null, 'Matemática · erros dos simulados']]],
    ['Véspera leve: revisar resumos, descansar', [['tec', 15, null, 'Técnicos · só revisão leve'], ['pt', 8, null, 'Português · só revisão leve'], ['mat', 8, null, 'Matemática · só revisão leve']]],
  ];
  REV.forEach((r, k) => {
    const i = STUDY_DAYS + k;
    days.push({
      n: i + 1,
      date: DATES[i],
      fase: 'revisao',
      titulo: r[0],
      simulado: /SIMULADO/.test(r[0]),
      items: r[1].map((x) => ({ disc: x[0], meta: x[1], pool: x[2], label: x[3] })),
      prev: [],
    });
  });

  // ---------- Pomodoro ----------
  const POMO = [
    { id: 'classico', nome: 'Clássico 25/5', foco: 25, pausa: 5, longa: 15, ciclos: 4, desc: 'Ótimo para dias cansados ou para começar o hábito.' },
    { id: 'medio', nome: 'Médio 40/10', foco: 40, pausa: 10, longa: 20, ciclos: 3, desc: 'Equilíbrio entre foco profundo e descanso.' },
    { id: 'profundo', nome: 'Profundo 50/10', foco: 50, pausa: 10, longa: 25, ciclos: 3, desc: 'Para resolver bateria de questões e matérias pesadas.' },
    { id: 'sprint', nome: 'Sprint 15/3', foco: 15, pausa: 3, longa: 10, ciclos: 4, desc: 'Para dias corridos: curtos, mas sem perder o dia.' },
  ];
  const DAY_TARGET_MIN = { estudo: 180, revisao: 210 };

  // ---------- mensagens de incentivo (uma por dia) ----------
  const MSG = [
    'Dia 1, {nome}! Começar é a parte mais difícil — e você já está aqui. Bora!',
    'Dia 2. Ontem você plantou a base; hoje ela começa a crescer. Constância vence talento.',
    'Três dias seguidos já viram hábito. Continue, {nome}!',
    'Cada questão que você erra hoje é uma que você não vai errar na prova.',
    'Fechou a primeira semana de estudo! Orgulho do seu ritmo, {nome}.',
    'O conteúdo começa a se conectar: repare como um assunto puxa o outro.',
    'Sem vontade? Faça só o primeiro Pomodoro. Começar vence a preguiça.',
    'São 27.279 vagas pelo Brasil. A sua rotina de hoje é o que decide se você fica com uma.',
    'Conhecimentos Técnicos valem metade da prova (30 de 60). Cada tópico estudado é ponto no bolso.',
    'Dez dias! Um terço do edital já ficou para trás. Ritmo é tudo.',
    'Errou muito hoje? Ótimo: o erro mostra exatamente o que revisar.',
    'Quem chega ao fim do cronograma passa na frente de quem só "pretendia estudar".',
    'Pouco a pouco você está virando um recenseador de verdade. Vai fundo, {nome}!',
    'Beba água, alongue o pescoço e volte. Cérebro descansado aprende mais.',
    'METADE do conteúdo! Olhe para trás: você já sabe muito mais que no dia 1.',
    'A segunda metade é a hora em que a maioria desiste. Não você, {nome}.',
    'Um dia fraco ainda é melhor que um dia zerado. Faça o mínimo e mantenha a corrente.',
    'Lembre do porquê: o que essa vaga muda na sua vida? Segure essa imagem hoje.',
    'Faltam poucos dias para fechar todo o edital. A reta está começando.',
    'Vinte dias de estudo! Você é prova de que disciplina vence motivação.',
    'Hoje é dia de comparar: você de 20 dias atrás não resolveria isso. Evolução real.',
    'Competição saudável: olhe o ranking, sorria e estude mais um bloco.',
    'Se travou num assunto, pule para as questões e volte à teoria depois. Errar ensina.',
    'Respire. Você não precisa saber tudo, só mais que o outro candidato.',
    'Faltam 5 dias de conteúdo. Finalize cada tópico com pelo menos 10 questões.',
    'Cada pomodoro concluído é um tijolo da sua aprovação.',
    'Quase lá! Mais uns dias e TODO o edital estará visto. Poucos chegam aqui.',
    'Seu futuro eu vai agradecer por cada dia de hoje.',
    'Penúltimo dia de conteúdo! Revise ontem em 10 minutos e avance.',
    'DIA 30: edital completo visto! A partir de amanhã, revisão em massa e muitas questões.',
    'Início da fase de revisão. Aqui a nota sobe: questões, correção, repetição.',
    'Revisar não é reler: é resolver, errar e corrigir. Foco no caderno de erros.',
    'Terceiro dia de revisão. Os assuntos fracos vão ficando fortes.',
    'Hoje a meta é caçar seus erros. Quem corrige erro, evita erro na prova.',
    'SIMULADO! Cronometre, sem consulta e sem celular. Ensaio geral da prova.',
    'Corrigiu o simulado? Cada erro explicado vale mais que 5 acertos por sorte.',
    'Hoje é dia de pegar pesado nos pontos mais cobrados. Você está pronto.',
    'Leitura atenta ganha pontos de graça em Português. Leia o comando duas vezes.',
    'Segundo simulado: compare com o primeiro. A curva está subindo?',
    'Caderno de erros em dia? Esse é o seu maior tesouro agora.',
    'Intensivo de Técnicos: metade da prova está aqui, dê atenção especial.',
    'Português + Matemática: 25% + 25% da prova. Nada de negligenciar.',
    'Terceiro simulado! Sem nervosismo: é só mais um treino antes do dia D.',
    'Revise os erros dos três simulados. Aí está o seu mapa final.',
    'Véspera leve: resumos, descanso e confiança. Prova no domingo, {nome}. Você estudou, agora confie.',
  ];

  window.DATA = {
    START_DATE, EXAM_DATE, HOLIDAYS, STUDY_DAYS, TOTAL_DAYS,
    DEFAULT_PROFILES, DISCS, EIXOS, TOPICS, TOPIC, TEC, PT, MAT,
    DAYS: days, POMO, DAY_TARGET_MIN, MSG,
    metaOf, ymd, parseYmd,
    EDITAL_DATAS: [
      ['2026-11-25', 'Último dia de inscrição'],
      ['2026-11-27', 'Pagamento da taxa (quem não pediu isenção)'],
      ['2027-01-05', 'Relação definitiva de inscrições'],
      ['2027-01-26', 'Cartão de Confirmação de Inscrição (CCI)'],
      ['2027-01-31', 'PROVA OBJETIVA'],
      ['2027-02-01', 'Gabarito preliminar'],
      ['2027-02-02', 'Recursos contra o gabarito (02 e 03/02)'],
      ['2027-03-05', 'Resultado preliminar da prova'],
      ['2027-04-30', 'Resultado final'],
    ],
  };
})();
