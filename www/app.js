
(() => {
  const CONFIG = window.MANARI_CONFIG || {};
  const main = document.getElementById('mainView');
  const toast = document.getElementById('toast');
  const adminModal = document.getElementById('adminModal');
  const adminAuth = document.getElementById('adminAuth');
  const mediaManager = document.getElementById('mediaManager');
  const simpleModal = document.getElementById('simpleModal');
  let currentRoute = 'home';
  let installPrompt = null;
  let cloudSession = null;
  let sessionRefreshPromise = null;
  const cloudEnabled = !!(CONFIG.supabaseUrl && CONFIG.supabaseAnonKey);
  const ADMIN_SESSION_KEY = 'manari-admin-session-v1';

  const departments = [
    {id:'saude',name:'Saúde',icon:'assets/embedded/9aeea892eeb8402aaf11316f238ade55148fdb17.png',hero:'assets/embedded/4cc53f0e1c48635fa2b5042cf213a886c7a16f8d.webp',headline:'Saúde para cuidar das pessoas.',intro:'Trabalhamos todos os dias por uma saúde pública humanizada, acessível e de qualidade para todos os manarienses.',badge:'Saúde para todos',values:[['✚','Cuidado que acolhe'],['✓','Estrutura que protege'],['♥','Acesso que transforma'],['●','Compromisso com a vida']],services:[['Agendamento de Consulta','Agende consultas nas unidades de saúde de forma rápida e prática.'],['Exames e Procedimentos','Consulte exames disponíveis e acompanhe resultados e orientações.'],['Unidades de Saúde (UBS)','Encontre a unidade mais próxima e conheça os serviços oferecidos.'],['Medicamentos','Informações sobre medicamentos disponíveis na rede municipal.'],['Campanhas e Ações','Acompanhe campanhas de vacinação, prevenção e outras ações de saúde.'],['Carteira de Vacinação','Acesse informações e mantenha suas vacinas em dia.']],stats:[['+ 6.200','vacinas aplicadas'],['+ 18.400','consultas realizadas'],['+ 1.250','ações na comunidade']],programs:['Saúde da Família','Saúde na Escola','Hiperdia','Saúde Bucal']},
    {id:'educacao',name:'Educação e Cultura',icon:'assets/embedded/35bc66b982498faf08cd562c91e2a007ef4d2874.png',hero:'assets/embedded/93137f0e595af8fad7fa98c4b0526c702216c3e4.webp',headline:'Educação e cultura para transformar o futuro.',intro:'Promovemos uma educação de qualidade e valorizamos nossa cultura para formar cidadãos conscientes, criativos e preparados para o futuro.',badge:'Educação para todos',values:[['▣','Educação que transforma'],['◐','Cultura que inspira'],['◆','Aprendizado para o futuro'],['●','Compromisso com a comunidade']],services:[['Matrícula Escolar','Realize a matrícula de forma rápida e segura.'],['Transporte Escolar','Consulte rotas, horários e informações do transporte escolar.'],['Calendário Escolar','Acompanhe o ano letivo e os eventos importantes.'],['Merenda e Alimentação','Informações sobre alimentação escolar e ações de nutrição.'],['Eventos Culturais','Acompanhe eventos, festivais e atividades culturais.'],['Biblioteca e Projetos','Conheça projetos educacionais e ações de leitura.']],stats:[['+ 1.500','alunos atendidos'],['+ 12','escolas apoiadas'],['+ 40','ações culturais']],programs:['Educação Integral','Cultura nas Escolas','Leitura e Biblioteca','Formação de Professores']},
    {id:'assistencia',name:'Assistência Social',icon:'assets/embedded/a9fd2c142d2a07aa854199697a8a4aa3d2cd9902.png',hero:'assets/embedded/7b12ef1120b13aae210e4a324f4042daf396155a.webp',headline:'Cuidar de pessoas é construir um futuro com dignidade e proteção.',intro:'Promovemos inclusão, proteção e apoio às famílias em situação de vulnerabilidade, garantindo direitos e oportunidades para todos.',badge:'Cuidado para todos',values:[['♥','Cuidado que acolhe'],['✓','Proteção que garante'],['●','Inclusão que transforma'],['↔','Compromisso com a vida']],services:[['CadÚnico','Cadastro que abre portas para benefícios e programas sociais.'],['CRAS','Centro de Referência de Assistência Social para apoio e fortalecimento das famílias.'],['CREAS','Atendimento especializado para situações de violação de direitos e proteção social.'],['Benefícios e Programas','Consulte benefícios socioassistenciais e programas disponíveis.'],['Atendimento à Família','Apoio, orientação e acompanhamento para fortalecer vínculos familiares.'],['Proteção Social','Serviços e ações para proteger, acolher e garantir direitos.']],stats:[['+ 3.000','famílias atendidas'],['+ 900','cadastros atualizados'],['+ 120','ações comunitárias']],programs:['Primeira Infância','Proteção à Mulher','Fortalecimento de Vínculos','Inclusão Social']},
    {id:'financas',name:'Finanças',icon:'assets/embedded/352a41d797c2060d5b5236066a3bc7cfb1a78565.png',hero:'assets/embedded/6d9fa18a52614673aadc18b5d4180a9f6f8305ca.webp',headline:'Transparência, responsabilidade e boa gestão para transformar Manari.',intro:'Gerimos os recursos públicos com responsabilidade, planejamento e eficiência, garantindo que cada investimento gere resultados reais.',badge:'Gestão com transparência',values:[['✓','Transparência'],['$','Responsabilidade'],['↗','Planejamento'],['●','Compromisso']],services:[['IPTU','Consulte débitos e emita guias de forma simples.'],['Emissão de Guias','Emita guias de tributos municipais de forma rápida e segura.'],['Tributos','Informações sobre taxas, impostos e contribuições municipais.'],['Certidões','Emita certidões negativas e positivas com agilidade.'],['Portal da Transparência','Acesse dados, receitas, despesas, contratos e muito mais.'],['Prestação de Contas','Acompanhe relatórios e informações sobre a aplicação dos recursos.']],stats:[['+ 4.500','guias emitidas'],['+ 98%','atendimentos concluídos'],['100%','prestação de contas publicada']],programs:['Educação Fiscal','Transparência Ativa','Modernização Digital','Atendimento ao Contribuinte']},
    {id:'infraestrutura',name:'Infraestrutura e Gestão Urbana',icon:'assets/embedded/8857643f3a51a362b180949c57b6b616220ccc4c.png',hero:'assets/embedded/3a94c2765408dff0bd1b52460d130e18b923a9a7.webp',headline:'Obras que transformam, mobilidade que avança e cuidado que faz a cidade crescer.',intro:'Trabalhamos para construir uma Manari mais estruturada, acessível e bem cuidada, valorizando os espaços públicos e a qualidade de vida.',badge:'Obras para todos',values:[['▰','Infraestrutura que conecta'],['☀','Iluminação que traz segurança'],['⚙','Serviços que transformam'],['●','Compromisso com a cidade']],services:[['Obras e Pavimentação','Execução e manutenção de obras e pavimentação de ruas e avenidas.'],['Iluminação Pública','Instalação, manutenção e ampliação da iluminação pública.'],['Limpeza Urbana','Serviços de limpeza de ruas, praças e espaços públicos.'],['Solicitação de Reparo','Reporte problemas em vias, calçadas, bueiros e iluminação.'],['Coleta e Manutenção','Limpeza de bueiros, galerias e serviços de drenagem urbana.'],['Urbanismo','Planejamento, ordenamento urbano e melhoria dos espaços públicos.']],stats:[['+ 18 km','de vias pavimentadas'],['+ 320','pontos de iluminação atendidos'],['+ 85','ações de manutenção']],programs:['Cidade Limpa','Ilumina Manari','Obras em Movimento','Mobilidade Urbana']},
    {id:'agricultura',name:'Agricultura',icon:'assets/embedded/d868151bf0f6a84d491526a1691799f801ed2780.png',hero:'assets/embedded/83d88e1d939f0567f7e8413b4df5f39c14ce7e5a.webp',headline:'Fortalecendo o produtor rural, desenvolvendo o campo e promovendo sustentabilidade.',intro:'Apoiamos o produtor rural, incentivamos a produção sustentável e geramos oportunidades para o desenvolvimento do campo em Manari.',badge:'Campo forte',values:[['✦','Apoio ao produtor rural'],['↻','Produção sustentável'],['↗','Desenvolvimento do campo'],['●','Mais renda e qualidade de vida']],services:[['Apoio ao Produtor','Apoio técnico, insumos e orientações para o produtor rural.'],['Assistência Técnica','Orientação técnica para melhorar produtividade e qualidade.'],['Cadastro Rural','Faça seu cadastro rural e tenha acesso a programas e benefícios.'],['Feiras e Comercialização','Apoio à produção e realização de feiras agrícolas.'],['Máquinas Agrícolas','Serviços com máquinas para preparo de solo, transporte e apoio ao produtor.'],['Incentivo à Produção','Programas de incentivo à produção sustentável e geração de renda.']],stats:[['+ 700','produtores apoiados'],['+ 55','ações no campo'],['+ 30','feiras e capacitações']],programs:['Campo Produtivo','Feira da Agricultura Familiar','Água para o Campo','Capacitação Rural']},
    {id:'administracao',name:'Administração',icon:'assets/embedded/50243033c3dba4e1ba7dfc9f334150456d98819f.png',hero:'assets/embedded/f22d9a71e39306cd063a667ae09ad1b040cc0be6.webp',headline:'Gestão, organização e eficiência para um serviço público cada vez melhor.',intro:'Trabalhamos para garantir uma administração pública transparente, eficiente e comprometida com a qualidade no atendimento e uso dos recursos públicos.',badge:'Gestão eficiente',values:[['✓','Gestão transparente'],['●','Valorização dos servidores'],['↗','Eficiência e inovação'],['⚙','Compromisso com resultados']],services:[['Portal do Servidor','Informações, holerites, contracheques e serviços exclusivos para servidores.'],['Gestão de Pessoas','Soluções em folha, frequência, férias, capacitação e desenvolvimento.'],['Processos Administrativos','Abertura, acompanhamento e tramitação de processos administrativos.'],['Patrimônio','Gestão e controle dos bens móveis e imóveis do patrimônio público.'],['Licitações e Contratos','Informações sobre editais, licitações, contratos e compras públicas.'],['Atendimento Interno','Suporte administrativo e atendimento às demais secretarias.']],stats:[['+ 1.200','servidores apoiados'],['+ 260','processos concluídos'],['+ 40','ações de modernização']],programs:['Modernização Pública','Gestão Digital','Capacitação de Servidores','Eficiência Administrativa']},
    {id:'esportes',name:'Esportes',icon:'assets/embedded/135f79226ebdeea799d629b7b42b848abfeec193.png',hero:'assets/embedded/18d8fe4761f1c04b31e6eb13ecbac848ca89d244.webp',headline:'Esportes que movimentam, incluem e transformam vidas em Manari.',intro:'Promovemos atividades esportivas, inclusão social e qualidade de vida para crianças, jovens e adultos. Mais saúde, união e oportunidades para todos.',badge:'Esporte para todos',values:[['➜','Movimento que transforma'],['●','Inclusão e cidadania'],['♥','Saúde e bem-estar'],['★','Talento e oportunidades']],services:[['Escolinhas Esportivas','Modalidades esportivas para crianças e adolescentes com professores qualificados.'],['Calendário Esportivo','Acompanhe campeonatos, torneios e eventos esportivos.'],['Espaços de Lazer','Quadras, campos e espaços públicos para prática esportiva e lazer.'],['Inscrições em Eventos','Inscreva-se em competições, torneios e atividades esportivas municipais.'],['Atividades da Juventude','Ações esportivas que incentivam o protagonismo dos jovens.'],['Projetos Esportivos','Projetos que fortalecem o desenvolvimento esportivo e social.']],stats:[['+ 1.200','participantes'],['+ 20','eventos esportivos'],['+ 8','espaços apoiados']],programs:['Esporte é Vida','Futebol de Base','Lazer para Todos','Juventude em Movimento']},
    {id:'mulher',name:'Mulher',icon:'assets/embedded/0a5f8aaad5c0b8c2d672104ffcb6ae48d9912813.png',hero:'assets/embedded/b95e1d95eb91ac23c3a6d7498e083ed34dc72ef9.webp',headline:'Políticas públicas para fortalecer, acolher e valorizar as mulheres de Manari.',intro:'Um espaço de informação, proteção, oportunidades e participação para as mulheres do município.',badge:'Mulher em foco',values:[['♥','Acolhimento'],['✓','Proteção'],['●','Participação'],['✦','Oportunidades']],services:[['Atendimento e Orientação','Informações sobre atendimentos e serviços voltados às mulheres.'],['Rede de Proteção','Acesso aos canais de proteção e apoio.'],['Cursos e Oportunidades','Capacitações, projetos e oportunidades.'],['Agenda da Mulher','Acompanhe eventos, campanhas e ações.']],stats:[['+ ações','de acolhimento'],['+ projetos','em desenvolvimento'],['+ canais','de atendimento']],programs:['Proteção à Mulher','Empreendedorismo','Saúde da Mulher','Participação Social']},
    {id:'comunicacao',name:'Comunicação',icon:'assets/embedded/9925019d2597b70718925dfb01797add07c5a1a6.png',hero:'assets/embedded/b95e1d95eb91ac23c3a6d7498e083ed34dc72ef9.webp',headline:'Informação pública clara, rápida e mais perto das pessoas.',intro:'Notícias, campanhas, serviços e comunicação institucional da Prefeitura Municipal de Manari.',badge:'Manari informado',values:[['◉','Informação oficial'],['✦','Transparência'],['●','Proximidade'],['↗','Tecnologia']],services:[['Notícias da Prefeitura','Acompanhe as principais notícias do município.'],['Agenda Institucional','Eventos, ações e compromissos públicos.'],['Galeria','Fotos e registros das ações da Prefeitura.'],['Canais Oficiais','Encontre as redes e canais oficiais.']],stats:[['24h','informação disponível'],['+ canais','oficiais'],['+ ações','divulgadas']],programs:['Manari Informa','Campanhas Públicas','Comunicação Digital','Transparência']},
    {id:'tributos',name:'Tributos',icon:'assets/embedded/0d744ecfbec315d657ec44a028990761654b2dd6.png',hero:'assets/embedded/6d9fa18a52614673aadc18b5d4180a9f6f8305ca.webp',headline:'Tributos municipais de forma simples, transparente e acessível.',intro:'Consulte informações, emita guias e acesse serviços fiscais do Município de Manari.',badge:'Serviço fiscal',values:[['$','Guias'],['✓','Certidões'],['↗','Consultas'],['●','Atendimento']],services:[['IPTU','Consulte informações e emissão de guia.'],['Emissão de Guias','Acesse guias e documentos tributários.'],['Certidões','Solicite certidões fiscais.'],['Atendimento Fiscal','Entre em contato com o setor responsável.']],stats:[['Online','serviços fiscais'],['Rápido','acesso a guias'],['Seguro','atendimento']],programs:['Educação Fiscal','Atendimento Digital','Regularização','Transparência']},
  ];


  // === CONTEUDO OFICIAL MANARI V1.1 - INICIO ===
  const OFFICIAL_LINKS = {
    'Carta de Serviços':'/carta-de-servicos/',
    'Nota Fiscal Eletrônica':'https://www.municipioonline.com.br/pe/prefeitura/manari/contribuinte/notafiscal',
    'Ouvidoria':'./ouvidoria/',
    'E-SIC':'./esic/',
    'Contracheque Online':'./servidor/',
    'Portal do Servidor':'./servidor/',
    'Licitações e Contratos':'/transparencia/publicacoes/?modulo=licitacoes',
    'Portal da Transparência':'/transparencia/',
    'Prestação de Contas':'/transparencia/publicacoes/?modulo=prestacao_contas',
    'IPTU':'https://www.municipioonline.com.br/pe/prefeitura/manari/contribuinte/imovel/iptu',
    'Tributos':'https://www.municipioonline.com.br/pe/prefeitura/manari/',
    'Emissão de Guias':'https://www.municipioonline.com.br/pe/prefeitura/manari/',
    'Certidões':'https://www.municipioonline.com.br/pe/prefeitura/manari/contribuinte/certidao',
    'Notícias da Prefeitura':'https://manari.pe.gov.br/v1/category/noticias-das-secretarias/',
    'Galeria':'https://manari.pe.gov.br/v1/',
    'Canais Oficiais':'https://manari.pe.gov.br/v1/'
  };

  const OFFICIAL_NEWS = [
    {title:'Manari participa de Conferência Regional para Fortalecer a Educação',date:'08 de setembro de 2025',summary:'O município participou da Conferência Regional de Educação com o prefeito Júnior de Audálio, o secretário de Educação Senoval Bernardo e representantes das áreas de transporte escolar e infraestrutura. O encontro tratou de transporte escolar, qualidade do ensino, mobiliário para escolas e construção de creches.',url:'https://manari.pe.gov.br/v1/manari-participa-de-conferencia-regional-para-fortalecer-a-educacao/'},
    {title:'Manari celebra 7 de Setembro com novos equipamentos para Saúde e Educação',date:'08 de setembro de 2025',summary:'A Prefeitura divulgou a chegada de UTI Móvel, Unidade Odontológica Móvel e novos ônibus escolares para reforçar os serviços municipais.',url:'https://manari.pe.gov.br/v1/manari-celebra-7-de-setembro-com-a-chegada-de-novos-equipamentos-para-a-saude-e-educacao/'},
    {title:'Secretário de Educação visita escolas e dialoga com a comunidade escolar',date:'30 de abril de 2025',summary:'A Secretaria de Educação realizou visitas às escolas Celina Ana e Maria Rocha para ouvir demandas e sugestões de gestores, professores e alunos.',url:'https://manari.pe.gov.br/v1/secretario-de-educacao-de-manari-visita-escolas-e-dialoga-com-a-comunidade-escolar/'},
    {title:'Novas obras de calçamento em Manari',date:'30 de abril de 2025',summary:'A Prefeitura anunciou uma nova frente de calçamentos como parte das ações de melhoria da infraestrutura urbana.',url:'https://manari.pe.gov.br/v1/novas-obras-de-calcamento-em-manari/'}
  ];

  const OFFICIAL_GENERIC = {
    transportes:{
      intro:'A Secretaria Municipal de Transportes planeja, coordena e fiscaliza a mobilidade urbana e rural, gerencia a frota oficial e dá suporte ao transporte escolar, ambulâncias, TFD, sinalização e deslocamentos no município. Secretário: Márcio Pereira da Silva. Telefone: (81) 98291-2473. Atendimento: 8h às 13h.',
      services:[['Frota Municipal','Gestão e manutenção preventiva dos veículos oficiais.'],['Transporte Escolar','Suporte logístico ao transporte de estudantes da rede municipal.'],['Transporte em Saúde','Apoio a ambulâncias, TFD e deslocamentos de pacientes.'],['Trânsito e Sinalização','Organização do trânsito local e sinalização das vias públicas.']]
    },
    controle:{
      intro:'O Controle Interno acompanha a legalidade, a transparência e os procedimentos de controle da gestão municipal. Responsável informado no Portal da Transparência: Magda Fernanda Vieira. E-mail: controleinterno@manari.pe.gov.br. Atendimento: 8h às 13h.',
      services:[['Controle Interno','Acompanhamento e orientação dos procedimentos de controle da gestão.'],['Portal da Transparência','Acesso às informações públicas da gestão municipal.'],['E-SIC','Canal para pedidos de acesso à informação.'],['LGPD','Informações sobre proteção de dados pessoais no âmbito municipal.']]
    },
    ouvidoria:{
      intro:'Canal oficial para manifestações, solicitações, elogios, reclamações e pedidos de informação. Telefone: 0800-666-9090. Atendimento: 8h às 13h.',
      services:[['Ouvidoria','Registre uma manifestação junto à Prefeitura.'],['E-SIC','Faça um pedido de acesso à informação.'],['Atendimento ao Cidadão','Telefone 0800-666-9090.'],['Portal da Transparência','Consulte informações públicas da gestão municipal.']]
    }
  };

  function setOfficialDepartment(id, patch){
    const d=departments.find(x=>x.id===id);
    if(d) Object.assign(d,patch);
  }

  setOfficialDepartment('saude',{
    intro:'A Secretaria Municipal de Saúde planeja, executa e coordena as políticas públicas de saúde e o SUS em Manari, com atuação na atenção básica, assistência médica, odontológica e farmacêutica, além das vigilâncias sanitária, epidemiológica e ambiental.',
    services:[['Unidades de Saúde (UBS)','Acesse informações sobre a rede municipal de atenção básica.'],['Campanhas e Ações','Acompanhe vacinação, prevenção e promoção da saúde.'],['Medicamentos','Informações sobre assistência farmacêutica municipal.'],['Saúde Bucal','Ações e atendimentos odontológicos da rede municipal.'],['Vigilância em Saúde','Ações sanitárias, epidemiológicas e ambientais.'],['Atendimento da Secretaria','Travessa Antônio Jorge nº 17, Centro, Manari-PE.']],
    stats:[['Jucianny Maria de Carvalho','Secretária'],['(87) 9.9965-3015','Telefone'],['8h às 13h','Funcionamento']],
    programs:['Atenção Básica','Assistência Odontológica','Assistência Farmacêutica','Vigilância em Saúde']
  });

  setOfficialDepartment('educacao',{
    intro:'A Secretaria Municipal de Educação e Cultura planeja e executa as políticas de educação infantil e ensino fundamental, infraestrutura escolar, transporte e merenda, valorização dos profissionais e ações de preservação e incentivo à cultura de Manari.',
    services:[['Matrícula Escolar','Informações e orientações da rede municipal de ensino.'],['Transporte Escolar','Informações sobre o transporte dos estudantes da rede municipal.'],['Merenda e Alimentação','Ações de alimentação escolar na rede municipal.'],['Infraestrutura Escolar','Acompanhamento das condições e melhorias das escolas.'],['Eventos Culturais','Ações de valorização da cultura, tradições e manifestações locais.'],['Notícias da Prefeitura','Acompanhe notícias oficiais da Educação e Cultura.']],
    stats:[['Senoval Bernardo da Silva','Secretário'],['(87) 99141-7749','Telefone'],['8h às 13h','Funcionamento']],
    programs:['Rede Municipal de Ensino','Transporte e Merenda Escolar','Valorização Profissional','Cultura e Tradições']
  });

  setOfficialDepartment('assistencia',{
    intro:'A Secretaria Municipal de Assistência Social planeja e executa políticas de desenvolvimento social e garantia de direitos, com atendimento a famílias em situação de vulnerabilidade, transferência de renda, proteção e inclusão social por meio de serviços como CRAS e CREAS.',
    services:[['CadÚnico','Cadastro e atualização para acesso a benefícios e programas sociais.'],['CRAS','Proteção social básica e fortalecimento de vínculos familiares.'],['CREAS','Atendimento especializado em situações de violação de direitos.'],['Benefícios e Programas','Informações sobre benefícios socioassistenciais.'],['Atendimento à Família','Orientação e acompanhamento das famílias atendidas.'],['Proteção Social','Ações voltadas a crianças, adolescentes, idosos, mulheres e pessoas com deficiência.']],
    stats:[['Lucas Bezerra Freire','Secretário'],['(87) 9.9983-8138','Telefone'],['8h às 13h','Funcionamento']],
    programs:['Transferência de Renda','Proteção Social','Fortalecimento de Vínculos','Garantia de Direitos']
  });

  setOfficialDepartment('financas',{
    intro:'A Secretaria Municipal de Finanças é responsável pela gestão financeira e pelo equilíbrio fiscal de Manari, incluindo orçamento público, arrecadação de tributos, dívida ativa, pagamentos e transparência na aplicação dos recursos.',
    services:[['IPTU','Consulte e emita o documento de arrecadação do IPTU.'],['Nota Fiscal Eletrônica','Acesse os serviços de Nota Fiscal de Serviço eletrônica.'],['Certidões','Emita e valide certidões de débitos municipais.'],['Tributos','Acesse serviços e informações do Portal do Contribuinte.'],['Portal da Transparência','Consulte receitas, despesas, contratos e outras informações públicas.'],['Prestação de Contas','Acompanhe informações de transparência e controle social.']],
    stats:[['Antonio Elyo Chaveiro Oliveira','Secretário'],['(87) 9.9965-2206','Telefone'],['8h às 13h','Funcionamento']],
    programs:['Planejamento e Orçamento','Arrecadação Municipal','Responsabilidade Fiscal','Transparência']
  });

  setOfficialDepartment('infraestrutura',{
    intro:'A Secretaria Municipal de Infraestrutura planeja, executa e mantém obras públicas e serviços urbanos e rurais, incluindo pavimentação, conservação de vias e estradas vicinais, iluminação pública, saneamento e manutenção de espaços públicos.',
    services:[['Obras e Pavimentação','Execução e manutenção de obras, ruas e vias municipais.'],['Estradas Vicinais','Abertura, conservação e melhoria das estradas rurais.'],['Iluminação Pública','Gestão e manutenção da iluminação pública.'],['Saneamento e Drenagem','Ações relacionadas ao saneamento e infraestrutura urbana.'],['Praças e Prédios Públicos','Manutenção de praças, prédios e espaços públicos.'],['Ouvidoria','Registre solicitações e demandas relacionadas à infraestrutura.']],
    stats:[['José Carlos Rodrigues Jacinto','Secretário'],['(81) 9.8150-1561','Telefone'],['8h às 13h','Funcionamento']],
    programs:['Obras Públicas','Vias e Estradas','Iluminação Pública','Manutenção Urbana']
  });

  setOfficialDepartment('agricultura',{
    intro:'A Secretaria Municipal de Agricultura atua no apoio ao produtor rural e no desenvolvimento das atividades do campo em Manari.',
    services:[['Apoio ao Produtor','Orientações e apoio às demandas do produtor rural.'],['Assistência Técnica','Informações e orientações para atividades produtivas no campo.'],['Cadastro Rural','Informações sobre cadastros e acesso a programas do setor.'],['Feiras e Comercialização','Apoio à produção e à comercialização local.'],['Máquinas Agrícolas','Informações sobre serviços e apoio com máquinas.'],['Atendimento da Secretaria','Rua Dom Pedro I, 139, Centro, Manari-PE.']],
    stats:[['Manoel Gilberto da Silva','Secretário'],['(87) 99904-2897','Telefone'],['8h às 13h','Funcionamento']],
    programs:['Apoio ao Produtor','Produção Rural','Comercialização','Desenvolvimento do Campo']
  });

  setOfficialDepartment('administracao',{
    intro:'A Secretaria Municipal de Administração coordena a gestão estratégica da Prefeitura, incluindo recursos humanos, patrimônio público, modernização dos processos administrativos, licitações e compras institucionais.',
    services:[['Portal do Servidor','Acesse o serviço oficial de contracheque e informações do servidor.'],['Gestão de Pessoas','Administração de folha, frequência, férias, capacitação e valorização dos servidores.'],['Processos Administrativos','Organização e acompanhamento dos processos administrativos.'],['Patrimônio','Gestão e controle do patrimônio público municipal.'],['Licitações e Contratos','Acesse os processos licitatórios e informações de contratos.'],['Atendimento da Secretaria','Sítio Cedro, Zona Rural, Manari-PE.']],
    stats:[['Antonio Elyo Chaveiro Oliveira','Secretário'],['(87) 9.9965-2206','Telefone'],['8h às 13h','Funcionamento']],
    programs:['Recursos Humanos','Patrimônio Público','Processos Administrativos','Licitações e Compras']
  });

  setOfficialDepartment('esportes',{
    stats:[['Ramon Lacerda Alves','Secretário'],['(87) 9.9809-7859','Telefone'],['8h às 13h','Funcionamento']],
    programs:['Atividades Esportivas','Eventos e Torneios','Espaços de Esporte e Lazer','Participação da Juventude']
  });

  setOfficialDepartment('comunicacao',{
    stats:[['Portal oficial','manari.pe.gov.br'],['Notícias','informação institucional'],['Galeria','registros das ações']]
  });

  setOfficialDepartment('tributos',{
    services:[['IPTU','Consulta e emissão do documento de arrecadação do IPTU.'],['Nota Fiscal Eletrônica','Emissão e validação de Nota Fiscal de Serviço.'],['Certidões','Emissão e validação de certidões de débitos.'],['Tributos','Acesso aos serviços do Portal do Contribuinte.']],
    stats:[['IPTU','consulta online'],['Certidões','emissão online'],['NFS-e','serviço eletrônico']]
  });
  // === CONTEUDO OFICIAL MANARI V1.1 - FIM ===

  // Recursos Humanos usa exatamente o template institucional das demais secretarias.
  departments.push({
    id:'rh',name:'Recursos Humanos',icon:departments.find(d=>d.id==='administracao').icon,
    hero:'rh/hero.svg',
    headline:'Recursos humanos para valorizar quem cuida de Manari.',
    intro:'O Recursos Humanos atende os servidores municipais, oferece orientações funcionais, publica comunicados e disponibiliza documentos públicos de interesse dos trabalhadores da Prefeitura.',
    badge:'Valorização do servidor',
    values:[['♧','Atendimento ao servidor'],['▣','Informações oficiais'],['✓','Valorização profissional'],['●','Compromisso com as pessoas']],
    services:[['Meu Contracheque','Acesse o Município Online para consultar seu demonstrativo de pagamento.'],['Notícias e Comunicados','Acompanhe as informações publicadas pelo Recursos Humanos.'],['Documentos do RH','Consulte orientações, formulários e documentos públicos do setor.'],['Atendimento ao Servidor','Informações e serviços de atendimento do RH.']],
    stats:[['Atendimento','Servidores municipais'],['Documentos','Informações públicas'],['Comunicação','Notícias do RH']],
    programs:['Atendimento ao Servidor','Notícias e Comunicados','Documentos Públicos','Valorização Profissional']
  });
  
  // Área institucional da Guarda Civil, com o emblema original.
  departments.push(window.ManariSecurity.department);

  const extraChips = [
    {id:'transportes',name:'Transportes',icon:departments.find(d=>d.id==='infraestrutura').icon},
    {id:'controle',name:'Controle Interno',icon:departments.find(d=>d.id==='administracao').icon},
    {id:'cras',name:'CRAS',icon:'assets/embedded/6bb841ca48d90fd1447906b0973a5a523b5b4c20.png'},
    {id:'creas',name:'CREAS',icon:'assets/embedded/f9a6b08580d3575c98770c00b11962f4df75f301.png'},
    {id:'ouvidoria',name:'Ouvidoria',icon:'assets/embedded/7ea00cbc97ef0b8762d1d3de6d296100eea6a496.png'},
    {id:'planejamento',name:'Planejamento',icon:'assets/embedded/946f5b6c743b9d8231c9a935c89b95928d99f29f.png'},
    {id:'juridico',name:'Assessoria Jurídica',icon:'assets/embedded/585b1a5509545963556943095f3c6c81b6a83d29.png'},
  ];

  const mediaSlots = [{id:'home-hero',label:'Página inicial',default:'https://dxvqiiawthxwkypvsxci.supabase.co/storage/v1/object/public/portal-layout/layout/home/c7e24162-301e-4ad6-80c5-0aeb784b5d5c.png'}, ...departments.map(d=>({id:`${d.id}-hero`,label:d.name,default:d.hero}))];

  const idb = {
    db:null,
    async open(){ if(this.db) return this.db; this.db=await new Promise((resolve,reject)=>{const req=indexedDB.open('manari-media-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('media');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});return this.db;},
    async get(k){const db=await this.open();return new Promise((res,rej)=>{const r=db.transaction('media').objectStore('media').get(k);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})},
    async set(k,v){const db=await this.open();return new Promise((res,rej)=>{const t=db.transaction('media','readwrite');t.objectStore('media').put(v,k);t.oncomplete=()=>res();t.onerror=()=>rej(t.error)})},
    async del(k){const db=await this.open();return new Promise((res,rej)=>{const t=db.transaction('media','readwrite');t.objectStore('media').delete(k);t.oncomplete=()=>res();t.onerror=()=>rej(t.error)})}
  };
  let remoteMedia = {};
  let appNews = [];
  const getMeta = (slot) => { try{return JSON.parse(localStorage.getItem('media-meta-'+slot)||'{}')}catch{return {}} };
  const setMeta = (slot,m) => localStorage.setItem('media-meta-'+slot,JSON.stringify(m));

  async function loadRemoteMedia(){
    if(!cloudEnabled) return;
    try{
      const r=await fetch(`${CONFIG.supabaseUrl}/rest/v1/app_media?select=slot_id,image_url,position_x,position_y,enabled&enabled=eq.true`,{headers:{apikey:CONFIG.supabaseAnonKey,Authorization:`Bearer ${CONFIG.supabaseAnonKey}`}});
      if(r.ok){const rows=await r.json();remoteMedia=Object.fromEntries(rows.map(x=>[x.slot_id,x]));}
    }catch(e){console.warn('Mídia remota indisponível',e)}
  }
  async function resolveMedia(slot, fallback){
    if(remoteMedia[slot]?.image_url) return {src:remoteMedia[slot].image_url,x:remoteMedia[slot].position_x??50,y:remoteMedia[slot].position_y??50};
    const local=await idb.get(slot).catch(()=>null); const meta=getMeta(slot);
    return {src:local||fallback,x:meta.x??50,y:meta.y??50};
  }
  async function hydrateImages(){
    for(const img of document.querySelectorAll('img[data-media-slot]')){
      const slot=img.dataset.mediaSlot, fallback=img.dataset.fallback||img.src; const m=await resolveMedia(slot,fallback); img.src=m.src; img.style.objectPosition=`${m.x}% ${m.y}%`;
    }
  }

  const escapeHtml = (value='') => String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const departmentName = id => [...departments,...extraChips].find(d=>d.id===id)?.name || 'Prefeitura de Manari';
  const newsDate = value => value ? new Intl.DateTimeFormat('pt-BR',{timeZone:'UTC'}).format(new Date(value)) : '';
  const newsImage = item => item.image_url || departments.find(d=>d.id===item.department_id)?.hero || mediaSlots[0].default;

  async function loadNews(){
    if(!cloudEnabled){appNews=[];return}
    try{
      const query='select=id,title,summary,body,department_id,instagram_url,image_url,published_at,featured,active,sort_order,created_at,updated_at&active=eq.true&order=featured.desc,published_at.desc.nullslast,created_at.desc,sort_order.asc.nullslast';
      const r=await fetch(`${CONFIG.supabaseUrl}/rest/v1/app_news?${query}`,{headers:{apikey:CONFIG.supabaseAnonKey,Authorization:`Bearer ${CONFIG.supabaseAnonKey}`}});
      if(!r.ok)throw new Error('Não foi possível carregar Manari em Ação.');
      appNews=await r.json();
    }catch(e){console.warn('Matérias remotas indisponíveis',e);appNews=[]}
  }

  function newsCard(item){
    const id=encodeURIComponent(item.id);
    return `<article class="feature-card"><img src="${escapeHtml(newsImage(item))}" alt="${escapeHtml(item.title)}"><div><p><small>${escapeHtml(departmentName(item.department_id))} • ${escapeHtml(newsDate(item.published_at||item.created_at))}</small></p><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.summary)}</p><button data-news-id="${id}">Ler matéria ›</button></div></article>`;
  }

  function contextualNews(departmentId){
    const items=appNews.filter(n=>n.department_id===departmentId);
    if(!items.length)return '';
    return `<section class="section"><div class="section-head"><div><h2>Manari em Ação</h2><p>Notícias e ações desta área.</p></div></div><div class="home-feature-row">${items.map(newsCard).join('')}</div></section>`;
  }

  function openNews(item){
    if(!item)return;
    const instagram=item.instagram_url ? `<p><a href="${escapeHtml(item.instagram_url)}" target="_blank" rel="noopener noreferrer">Ver publicação original no Instagram ↗</a></p>` : '';
    openSimple('Manari em Ação',`<p><img src="${escapeHtml(newsImage(item))}" alt="${escapeHtml(item.title)}" style="width:100%;height:auto;border-radius:16px"></p><p><small>${escapeHtml(departmentName(item.department_id))} • ${escapeHtml(newsDate(item.published_at||item.created_at))}</small></p><h2>${escapeHtml(item.title)}</h2><p><strong>${escapeHtml(item.summary)}</strong></p><div>${escapeHtml(item.body).replace(/\r?\n/g,'<br>')}</div>${instagram}`);
  }

  function dynamicHomeFeatures(){
    const featured=appNews.filter(n=>n.featured).slice(0,3);
    return featured.length===3 ? featured.map(newsCard).join('') : '';
  }

  function highlight(text){
    const words=text.split(' '); const split=Math.max(1,Math.floor(words.length*.45));
    return `${words.slice(0,split).join(' ')} <span class="green">${words.slice(split).join(' ')}</span>`;
  }
  // As marcas completas já entram na primeira renderização, sem trocar o src depois.
  const officialSecretariatLogos=new Set(['agricultura','tributos','saude','esportes','assistencia','administracao','infraestrutura','financas','educacao','mulher']);
  const contrastSecretariatLogos=new Set(['comunicacao','creas','planejamento','juridico']);
  function secretariatLogo(d){return officialSecretariatLogos.has(d.id)?'assets/secretarias/'+d.id+'.png':d.icon}
  function secretariatHeroLogo(d){return `<img src="${secretariatLogo(d)}" alt=""${officialSecretariatLogos.has(d.id)?' class="official-secretariat-logo"':''}>`}
  function strip(active){
    const chips=[...departments,...extraChips].filter(d=>d.id!=='cras'&&d.id!=='creas');
    const selected=active==='cras'||active==='creas'?'assistencia':active;
    return `<nav id="manariSecretariasRail" aria-label="Secretarias e áreas"><div class="msr-head">Secretarias e áreas</div><div class="msr-frame" id="secretarias"><button type="button" class="msr-scroll" data-direction="-1" aria-label="Secretarias anteriores">‹</button><div class="secretaria-strip">${chips.map(d=>`<button class="secretaria-chip ${selected===d.id?'active':''}" data-dept="${d.id}"><span class="msr-logo${officialSecretariatLogos.has(d.id)?' msr-logo-full':''}${contrastSecretariatLogos.has(d.id)?' msr-logo-contrast':''}" aria-hidden="true"><img src="${secretariatLogo(d)}" alt=""></span><span>${d.name}</span></button>`).join('')}</div><button type="button" class="msr-scroll" data-direction="1" aria-label="Próximas secretarias">›</button></div></nav>`;
  }
  function mountSecretariatRail(){
    const rail=main.querySelector('#manariSecretariasRail');if(!rail)return;
    const banner=main.querySelector(':scope>.dn-banner');
    if(banner)banner.after(rail);else main.prepend(rail);
    rail.addEventListener('click',event=>{
      const button=event.target.closest('.msr-scroll');if(!button)return;
      const strip=rail.querySelector('.secretaria-strip');
      strip?.scrollBy({left:Number(button.dataset.direction)*strip.clientWidth*.8,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    });
  }
  function values(items){return `<div class="quick-values">${items.map(v=>`<div class="quick-value"><div class="quick-value-icon">${v[0]}</div><strong>${v[1]}</strong></div>`).join('')}</div>`}
  function serviceCards(items,department){if(department&&window.ManariSectorServices)return window.ManariSectorServices.cards(items,department,location.href);const symbols=['▣','⌁','⌂','✚','◉','✓'];return `<div class="service-grid">${items.map((s,i)=>`<article class="service-card"><div class="service-icon">${symbols[i%symbols.length]}</div><div><h3>${s[0]}</h3><p>${s[1]}</p><button class="service-link" data-service="${s[0]}">Acessar serviço</button></div></article>`).join('')}</div>`}
  function popular(items){return `<div class="popular-grid">${items.slice(0,6).map(s=>`<article class="popular-card"><strong>${s[0]}</strong><p>${s[1]}</p><button class="service-link" data-service="${s[0]}">Abrir</button></article>`).join('')}</div>`}
  function programs(items){return `<div class="program-band"><div><h2>Áreas de atuação</h2><p>Competências, serviços e informações oficiais da Prefeitura.</p></div>${items.map(x=>`<div><h3>${x}</h3><p>Consulte informações, serviços e ações relacionados a esta área.</p></div>`).join('')}</div>`}

  function homeTemplate(){
    const template=`<div class="page-wrap" data-swipe-route="home">
      <section class="hero home-hero"><div class="hero-copy"><span class="kicker"><img src="assets/embedded/3074b3e9d90e47f54ea1a5849fd295a7d19cc127.png" alt=""> Prefeitura Municipal de Manari</span><h1>Manari, <span class="green">cuidando melhor das pessoas.</span></h1><p>Serviços públicos de qualidade, transparência e compromisso com o bem-estar de todos os manarienses.</p><button class="primary-btn" id="homeExplore">Explorar serviços ›</button>${values([['✚','Saúde'],['▣','Educação e Cultura'],['●','Assistência Social'],['$','Finanças e Tributos']])}</div><div class="hero-visual"><img data-media-slot="home-hero" data-fallback="https://dxvqiiawthxwkypvsxci.supabase.co/storage/v1/object/public/portal-layout/layout/home/c7e24162-301e-4ad6-80c5-0aeb784b5d5c.png" src="https://dxvqiiawthxwkypvsxci.supabase.co/storage/v1/object/public/portal-layout/layout/home/c7e24162-301e-4ad6-80c5-0aeb784b5d5c.png" alt="Prefeitura de Manari"><div class="hero-badge"><div><img src="assets/embedded/f30a31c9bc81fabd5f4393d51b472bdae9bf6c4b.png" alt="">SERVIÇOS<br>PARA TODOS</div></div></div></section>
      ${strip(null)}
      <section class="home-feature-row"><article class="feature-card"><img src="assets/embedded/3a94c2765408dff0bd1b52460d130e18b923a9a7.webp" alt=""><div><h3>Infraestrutura e Gestão Urbana</h3><p>Mais ruas pavimentadas, iluminação e serviços que transformam Manari.</p><button data-dept="infraestrutura">Saiba mais ›</button></div></article><article class="feature-card"><img src="assets/embedded/4cc53f0e1c48635fa2b5042cf213a886c7a16f8d.webp" alt=""><div><h3>Saúde em Ação</h3><p>Mais atendimentos, prevenção e cuidado para nossa população.</p><button data-dept="saude">Saiba mais ›</button></div></article><article class="feature-card"><img src="assets/embedded/93137f0e595af8fad7fa98c4b0526c702216c3e4.webp" alt=""><div><h3>Educação e Cultura</h3><p>Ensino de qualidade, cultura e oportunidades para o futuro.</p><button data-dept="educacao">Saiba mais ›</button></div></article></section>
      <section class="action-band"><div><h2>Informações oficiais</h2><p>Atendimento e canais institucionais da Prefeitura.</p></div><div class="stat"><strong>0800-666-9090</strong><span>atendimento ao cidadão</span></div><div class="stat"><strong>7h às 13h</strong><span>segunda a sexta-feira</span></div><div class="stat"><strong>Rua Nova, s/n</strong><span>Centro • Manari-PE</span></div></section>
      <section class="section" id="servicos"><div class="section-head"><div><h2>Serviços mais acessados</h2><p>Acesso rápido aos serviços do cidadão.</p></div></div>${popular([['Carta de Serviços','Consulte os serviços públicos disponíveis.'],['Nota Fiscal Eletrônica','Acesse emissão e validação de NFS-e.'],['Ouvidoria','Registre manifestações e solicitações.'],['Contracheque Online','Acesso do servidor ao contracheque.'],['Licitações e Contratos','Consulte processos licitatórios e contratos.'],['Portal da Transparência','Consulte receitas, despesas, contratos e informações públicas.']])}${window.ManariSecurity.shortcut()}</section>
      ${programs(['Transparência','Acesso à Informação','Licitações e Contratos','Notícias Oficiais'])}
    </div>`;
    const newsFeatures=dynamicHomeFeatures();
    return newsFeatures ? template.replace(/(<section class="home-feature-row">)[\s\S]*?(<\/section>)/,'$1'+newsFeatures+'$2') : template;
  }

  function departmentTemplate(d){
    if(d.id==='seguranca') return window.ManariSecurity.template({strip:strip(d.id),values:values(d.values),news:''});
    return `<div class="page-wrap" data-swipe-route="${d.id}"><section class="hero"><div class="hero-copy"><span class="kicker">${secretariatHeroLogo(d)} ${d.name}</span><h1>${highlight(d.headline)}</h1><p>${d.intro}</p><button class="primary-btn deptExplore">Explorar serviços ›</button>${values(d.values)}</div><div class="hero-visual"><img data-media-slot="${d.id}-hero" data-fallback="${d.hero}" src="${d.hero}" alt="${d.name}"><div class="hero-badge"><div>${secretariatHeroLogo(d)}${d.badge.toUpperCase()}</div></div></div></section>
      ${strip(d.id)}
      <section class="section dept-services"><div class="section-head"><div><h2>Serviços em destaque</h2><p>${d.name}</p></div></div>${serviceCards(d.services,d.id)}</section>
      <section class="action-band"><div><h2>${d.name} em ação</h2><p>Resultados e iniciativas que aproximam a gestão das pessoas.</p></div>${d.stats.map(s=>`<div class="stat"><strong>${s[0]}</strong><span>${s[1]}</span></div>`).join('')}</section>${window.ManariSectorServices.feed(d.id,d.name)}
      ${programs(d.programs)}</div>`;
  }

  function genericArea(id){
    const info={transportes:['Transportes','Mobilidade, frota e transporte público municipal',departments.find(d=>d.id==='infraestrutura').icon],controle:['Controle Interno','Transparência, legalidade e controle da gestão',departments.find(d=>d.id==='administracao').icon],cras:['CRAS','Centro de Referência de Assistência Social','assets/embedded/6bb841ca48d90fd1447906b0973a5a523b5b4c20.png'],creas:['CREAS','Centro de Referência Especializado de Assistência Social','assets/embedded/f9a6b08580d3575c98770c00b11962f4df75f301.png'],ouvidoria:['Ouvidoria','Sua voz, nossa prioridade','assets/embedded/7ea00cbc97ef0b8762d1d3de6d296100eea6a496.png'],planejamento:['Planejamento e Desenvolvimento','Planejamento que transforma ideias em resultados','assets/embedded/946f5b6c743b9d8231c9a935c89b95928d99f29f.png'],juridico:['Assessoria Jurídica','Informação, orientação e segurança jurídica','assets/embedded/585b1a5509545963556943095f3c6c81b6a83d29.png']}[id];
    if(!info) return homeTemplate();
    const [name,headline,icon]=info;
    const official=OFFICIAL_GENERIC[id];
    const genericServices=official?.services||[['Atendimento ao Cidadão','Entre em contato com a área responsável.'],['Serviços e Documentos','Consulte serviços e documentos disponíveis.'],['Notícias e Avisos','Acompanhe comunicados oficiais.'],['Programas e Ações','Conheça iniciativas e projetos.']];
    return `<div class="page-wrap" data-swipe-route="${id}"><section class="hero"><div class="hero-copy"><span class="kicker"><img src="${icon}" alt=""> ${name}</span><h1>${highlight(headline+'.')}</h1><p>${official?.intro||'Área oficial da Prefeitura de Manari com informações, contatos, serviços e orientações ao cidadão.'}</p><button class="primary-btn" data-service="Atendimento ${name}">Acessar atendimento ›</button>${values([['✓','Informação oficial'],['●','Atendimento'],['✦','Serviços'],['↗','Transparência']])}</div><div class="hero-visual"><img src="assets/embedded/b95e1d95eb91ac23c3a6d7498e083ed34dc72ef9.webp" alt="Manari"><div class="hero-badge"><div><img src="${icon}" alt="">${name.toUpperCase()}</div></div></div></section>${strip(id)}<section class="section dept-services"><div class="section-head"><div><h2>Serviços e informações</h2><p>Conteúdo oficial da Prefeitura.</p></div></div>${serviceCards(genericServices,id)}</section>${window.ManariSectorServices.feed(id,name)}${programs(['Atendimento','Transparência','Serviços Digitais','Informação'])}</div>`;
  }

  async function render(route, push=true, preservedScroll=null){
    if(['gcm','gcmm','cgm','seguranca-e-protecao'].includes(route)) route='seguranca';
    if(route==='ouvidoria'){window.location.assign(new URL('./ouvidoria/',window.location.href).href);return}
    currentRoute=route;
    const unitsRoute=route==='saude-unidades';
    const d=departments.find(x=>x.id===(unitsRoute?'saude':route));
    main.innerHTML = unitsRoute ? window.ManariHealthUnits.template(d,strip(d.id),serviceCards(d.services,d.id)) : route==='home' ? homeTemplate() : d ? departmentTemplate(d) : genericArea(route);
    mountSecretariatRail();
    if(route==='seguranca'){main.querySelector('.security-page')?.insertAdjacentHTML('beforeend',window.ManariSectorServices.feed(route,d.name))}
    window.ManariFeed?.renderSector();
    document.querySelectorAll('[data-route="home"]').forEach(b=>b.classList.toggle('active',route==='home'));
    document.querySelectorAll('.menu-link').forEach(b=>b.classList.remove('active'));
    if(route==='home') document.querySelector('.menu-link[data-route="home"]')?.classList.add('active');
    bindDynamic();
    if(unitsRoute)void window.ManariHealthUnits.mount(main);
    const restoreScroll=()=>{if(!preservedScroll)return;window.scrollTo({top:preservedScroll.top,left:0,behavior:'auto'});const strip=document.querySelector('.secretaria-strip');if(strip)strip.scrollLeft=preservedScroll.left};
    restoreScroll();await hydrateImages();restoreScroll();
    if(push) history.pushState({route},'',route==='home'?'#inicio':'#'+route);
    if(!preservedScroll)window.scrollTo({top:0,behavior:'smooth'});
  }

  function bindDynamic(){
    document.querySelectorAll('a[data-sector-request]').forEach(link=>{if(new URL(link.href).hash==='#saude-unidades')link.addEventListener('click',event=>{event.preventDefault();render('saude-unidades')})});
    document.querySelectorAll('[data-dept]').forEach(btn=>btn.addEventListener('click',()=>{if(btn.classList.contains('secretaria-chip')){const strip=btn.closest('.secretaria-strip');render(btn.dataset.dept,true,{top:window.scrollY,left:strip?.scrollLeft||0})}else render(btn.dataset.dept)}));
    document.querySelectorAll('[data-news-id]').forEach(btn=>btn.addEventListener('click',()=>openNews(appNews.find(n=>String(n.id)===decodeURIComponent(btn.dataset.newsId)))));
    document.querySelectorAll('[data-service]').forEach(btn=>btn.addEventListener('click',()=>handleService(btn.dataset.service)));
    document.querySelector('.deptExplore')?.addEventListener('click',()=>document.querySelector('.dept-services')?.scrollIntoView({behavior:'smooth'}));
    document.getElementById('homeExplore')?.addEventListener('click',()=>document.getElementById('servicos')?.scrollIntoView({behavior:'smooth'}));
  }

  function handleService(name){
    const url=OFFICIAL_LINKS[name];
    if(url){window.open(url,'_blank','noopener,noreferrer');return}
    openSimple(name,`<p>Consulte as informações oficiais deste serviço no aplicativo ou entre em contato com a Prefeitura pelo <strong>0800-666-9090</strong>.</p>`);
  }
  function officialNewsHtml(){
    const current=appNews.length ? `<div class="home-feature-row">${appNews.map(newsCard).join('')}</div><hr>` : '';
    return current+OFFICIAL_NEWS.map(n=>`<p><strong>${n.title}</strong><br><small>${n.date}</small><br>${n.summary}<br><a href="${n.url}" target="_blank" rel="noopener noreferrer">Ver publicação oficial ↗</a></p>`).join('<hr>');
  }
  function officialGalleryHtml(){
    return `<p><img src="manari-educacao-conferencia.png" alt="Representação de Manari na Conferência Regional de Educação" style="width:100%;height:auto;border-radius:16px"></p><p><strong>Conferência Regional de Educação</strong><br>Registro oficial da participação da comitiva de Manari no encontro regional de educação.</p><p><a href="https://manari.pe.gov.br/v1/manari-participa-de-conferencia-regional-para-fortalecer-a-educacao/" target="_blank" rel="noopener noreferrer">Ver publicação oficial ↗</a></p>`;
  }
  function openSimple(title,body){document.getElementById('simpleModalTitle').textContent=title;document.getElementById('simpleModalBody').innerHTML=body;simpleModal.classList.remove('hidden')}
  function showToast(msg){toast.textContent=msg;toast.classList.add('show');clearTimeout(showToast.t);showToast.t=setTimeout(()=>toast.classList.remove('show'),2600)}

  // Swipe across departments
  let touchX=0,touchY=0;
  main.addEventListener('touchstart',e=>{touchX=e.changedTouches[0].clientX;touchY=e.changedTouches[0].clientY},{passive:true});
  main.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-touchX,dy=e.changedTouches[0].clientY-touchY;if(Math.abs(dx)<75||Math.abs(dx)<Math.abs(dy)*1.35)return; const routes=['home',...departments.map(d=>d.id)];let i=routes.indexOf(currentRoute);if(i<0)i=0;if(dx<0&&i<routes.length-1)render(routes[i+1]);if(dx>0&&i>0)render(routes[i-1]);},{passive:true});

  // Install PWA
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;document.getElementById('installBtn').classList.remove('hidden')});
  async function installApp(){if(installPrompt){installPrompt.prompt();await installPrompt.userChoice;installPrompt=null}else showToast('No navegador, use “Adicionar à tela inicial” para instalar.')}

  // Admin auth + media manager
  function storedSession(){try{return JSON.parse(localStorage.getItem(ADMIN_SESSION_KEY)||'null')}catch{return null}}
  function saveCloudSession(session){
    if(!session?.access_token||!session?.refresh_token){clearCloudSession();return}
    const expiresIn=Number(session.expires_in)||undefined;
    cloudSession={access_token:session.access_token,refresh_token:session.refresh_token,expires_at:Number(session.expires_at)||(expiresIn?Math.floor(Date.now()/1000)+expiresIn:undefined),expires_in:expiresIn};
    localStorage.setItem(ADMIN_SESSION_KEY,JSON.stringify(cloudSession));
  }
  function clearCloudSession(){localStorage.removeItem(ADMIN_SESSION_KEY);cloudSession=null}
  function showCloudLogin(){mediaManager.classList.add('hidden');adminAuth.classList.remove('hidden');cloudAuthUI()}
  function sessionIsCurrent(session){return !!(session?.access_token&&Number(session.expires_at)>Math.floor(Date.now()/1000)+60)}
  async function refreshCloudSession(refreshToken){
    const r=await fetch(`${CONFIG.supabaseUrl}/auth/v1/token?grant_type=refresh_token`,{method:'POST',headers:{apikey:CONFIG.supabaseAnonKey,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:refreshToken})});
    if(!r.ok)throw new Error('Sessão administrativa expirada.');
    const session=await r.json();saveCloudSession(session);return cloudSession;
  }
  async function ensureCloudSession(){
    if(!cloudEnabled)return false;
    if(sessionIsCurrent(cloudSession))return true;
    const candidate=cloudSession||storedSession();
    if(!candidate?.refresh_token){clearCloudSession();return false}
    if(!sessionRefreshPromise)sessionRefreshPromise=refreshCloudSession(candidate.refresh_token).catch(error=>{clearCloudSession();throw error}).finally(()=>{sessionRefreshPromise=null});
    try{await sessionRefreshPromise;return true}catch{showCloudLogin();return false}
  }
  async function restoreCloudSession(){
    const session=storedSession();
    if(!session)return false;
    cloudSession=session;
    if(sessionIsCurrent(session))return true;
    return ensureCloudSession();
  }
  function localAuthUI(){
    const hasPin=!!localStorage.getItem('manari-admin-pin');
    adminAuth.innerHTML=`<div class="auth-card"><div class="admin-status">Modo local ativo. As alterações ficam neste dispositivo até o Supabase ser configurado.</div><div class="field"><label>${hasPin?'PIN administrativo':'Crie um PIN administrativo para este dispositivo'}</label><input id="localPin" type="password" inputmode="numeric" placeholder="Digite um PIN"></div><div class="admin-actions"><button class="primary-btn" id="localLogin">${hasPin?'Entrar':'Criar PIN e entrar'}</button></div></div>`;
    document.getElementById('localLogin').onclick=()=>{const pin=document.getElementById('localPin').value.trim();if(pin.length<4){showToast('Use um PIN com pelo menos 4 caracteres.');return}if(!hasPin)localStorage.setItem('manari-admin-pin',pin);if(hasPin&&pin!==localStorage.getItem('manari-admin-pin')){showToast('PIN incorreto.');return}adminAuth.classList.add('hidden');mediaManager.classList.remove('hidden');renderMediaManager();};
  }
  function cloudAuthUI(){adminAuth.innerHTML=`<div class="auth-card"><div class="admin-status">Sincronização online ativada. Entre com um usuário autenticado no Supabase.</div><div class="field"><label>E-mail</label><input id="cloudEmail" type="email" placeholder="admin@manari.pe.gov.br"></div><div class="field"><label>Senha</label><input id="cloudPassword" type="password" placeholder="Sua senha"></div><div class="admin-actions"><button class="primary-btn" id="cloudLogin">Entrar</button></div></div>`;document.getElementById('cloudLogin').onclick=cloudLogin;}
  async function cloudLogin(){const email=document.getElementById('cloudEmail').value.trim(),password=document.getElementById('cloudPassword').value;try{const r=await fetch(`${CONFIG.supabaseUrl}/auth/v1/token?grant_type=password`,{method:'POST',headers:{apikey:CONFIG.supabaseAnonKey,'Content-Type':'application/json'},body:JSON.stringify({email,password})});if(!r.ok)throw new Error('Login não autorizado');saveCloudSession(await r.json());adminAuth.classList.add('hidden');mediaManager.classList.remove('hidden');renderMediaManager();}catch(e){showToast(e.message)}}
  async function cloudLogout(){
    const token=cloudSession?.access_token;
    try{if(token)await fetch(`${CONFIG.supabaseUrl}/auth/v1/logout`,{method:'POST',headers:{apikey:CONFIG.supabaseAnonKey,Authorization:`Bearer ${token}`}})}catch(error){console.warn('Não foi possível encerrar a sessão remota',error)}
    clearCloudSession();showCloudLogin();showToast('Sessão encerrada.');
  }

  function adminNewsHtml(){
    const options=[...departments,...extraChips].map(d=>`<option value="${escapeHtml(d.id)}">${escapeHtml(d.name)}</option>`).join('');
    const list=appNews.length ? appNews.map(n=>`<article class="media-editor" data-admin-news="${encodeURIComponent(n.id)}"><div class="media-preview"><img src="${escapeHtml(newsImage(n))}" alt="${escapeHtml(n.title)}"></div><h3>${escapeHtml(n.title)}</h3><small>${escapeHtml(departmentName(n.department_id))} • ${escapeHtml(newsDate(n.published_at||n.created_at))}</small><div class="admin-actions"><button class="mini-btn view-news">Visualizar</button><button class="mini-btn danger-btn delete-news">Excluir</button></div></article>`).join('') : '<p>Nenhuma matéria cadastrada.</p>';
    return `<section><div class="section-head"><div><h2>Importar publicação do Instagram</h2><p>Cadastre a publicação como matéria oficial.</p></div></div><form id="newsAdminForm" class="auth-card"><div class="field"><label>Link da publicação do Instagram</label><input name="instagram_url" type="url" required placeholder="https://www.instagram.com/p/..."></div><div class="field"><label>Secretaria/área</label><select name="department_id" required>${options}</select></div><div class="field"><label>Título da matéria</label><input name="title" required></div><div class="field"><label>Resumo</label><textarea name="summary" required></textarea></div><div class="field"><label>Texto completo</label><textarea name="body" required></textarea></div><div class="field"><label>Data da publicação</label><input name="published_at" type="date" required></div><div class="field"><label>Imagem da publicação</label><input name="image" type="file" accept="image/*" required></div><div class="field"><label><input name="featured" type="checkbox"> Destacar na página inicial</label></div><div class="admin-actions"><button class="primary-btn" type="submit">Salvar matéria</button><a class="mini-btn" href="https://www.instagram.com/prefeiturademanari/" target="_blank" rel="noopener noreferrer">Abrir Instagram oficial</a></div></form><div class="section-head"><div><h2>Matérias cadastradas</h2><p>Manari em Ação</p></div></div><div class="media-grid">${list}</div></section>`;
  }

  async function uploadNewsImage(file){
    if(!await ensureCloudSession())throw new Error('Entre com um usuário autenticado para enviar imagens.');
    if(!file||!file.type.startsWith('image/'))throw new Error('Selecione uma imagem válida.');
    if(file.size>8*1024*1024)throw new Error('Use uma imagem de até 8 MB.');
    const safe=(file.name||'imagem').replace(/[^a-zA-Z0-9._-]/g,'-');
    const path=`noticias/${Date.now()}-${safe}`;
    const u=await fetch(`${CONFIG.supabaseUrl}/storage/v1/object/${CONFIG.mediaBucket||'manari-media'}/${path}`,{method:'POST',headers:{...cloudHeaders(),'Content-Type':file.type,'x-upsert':'false'},body:file});
    if(!u.ok)throw new Error('Não foi possível enviar a imagem da matéria.');
    return `${CONFIG.supabaseUrl}/storage/v1/object/public/${CONFIG.mediaBucket||'manari-media'}/${path}`;
  }

  async function saveNews(form){
    if(!await ensureCloudSession())throw new Error('Entre com um usuário autenticado para salvar.');
    const fields=new FormData(form), imageUrl=await uploadNewsImage(fields.get('image'));
    const payload={title:fields.get('title').trim(),summary:fields.get('summary').trim(),body:fields.get('body').trim(),department_id:fields.get('department_id'),instagram_url:fields.get('instagram_url').trim(),image_url:imageUrl,published_at:fields.get('published_at'),featured:fields.get('featured')==='on',active:true};
    const r=await fetch(`${CONFIG.supabaseUrl}/rest/v1/app_news`,{method:'POST',headers:{...cloudHeaders(),'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify(payload)});
    if(!r.ok){const detail=await r.json().catch(()=>({}));throw new Error(detail.message||'Não foi possível salvar a matéria.');}
    await loadNews();await render(currentRoute,false);await renderMediaManager();showToast('Matéria salva com sucesso.');
  }

  async function deleteNews(id){
    if(!await ensureCloudSession())throw new Error('Entre com um usuário autenticado para excluir.');
    if(!confirm('Excluir esta matéria?'))return;
    const r=await fetch(`${CONFIG.supabaseUrl}/rest/v1/app_news?id=eq.${encodeURIComponent(id)}`,{method:'DELETE',headers:cloudHeaders()});
    if(!r.ok)throw new Error('Não foi possível excluir a matéria.');
    await loadNews();await render(currentRoute,false);await renderMediaManager();showToast('Matéria excluída.');
  }

  async function renderMediaManager(){
    const cards=[];
    for(const slot of mediaSlots){const m=await resolveMedia(slot.id,slot.default);cards.push(`<article class="media-editor" data-editor-slot="${slot.id}"><div class="media-preview"><img src="${m.src}" style="object-position:${m.x}% ${m.y}%" alt=""></div><h3>${slot.label}</h3><small>${slot.id}</small><div class="field"><label>Posição horizontal</label><input class="pos-x" type="range" min="0" max="100" value="${m.x}"></div><div class="field"><label>Posição vertical</label><input class="pos-y" type="range" min="0" max="100" value="${m.y}"></div><div class="admin-actions"><label class="upload-btn">Trocar imagem<input class="file-input" type="file" accept="image/*"></label><button class="mini-btn save-pos">Salvar posição</button><button class="mini-btn danger-btn reset-media">Restaurar</button></div></article>`)}
    mediaManager.innerHTML=`<div class="admin-status">${cloudEnabled?'As alterações serão publicadas para a versão web e o aplicativo quando o Supabase estiver conectado e as políticas estiverem configuradas.':'Você pode trocar as imagens agora para visualizar. Para sincronizar entre todos os aparelhos, preencha config.js com o Supabase.'}</div>${cloudEnabled&&cloudSession?'<div class="admin-actions"><button class="mini-btn danger-btn" id="cloudLogout">Sair da conta</button></div>':''}<div class="media-grid">${cards.join('')}</div>${cloudEnabled&&cloudSession?adminNewsHtml():''}`;
    document.getElementById('cloudLogout')?.addEventListener('click',cloudLogout);
    mediaManager.querySelectorAll('.media-editor[data-editor-slot]').forEach(ed=>{
      const slot=ed.dataset.editorSlot,img=ed.querySelector('img'),x=ed.querySelector('.pos-x'),y=ed.querySelector('.pos-y');
      const preview=()=>img.style.objectPosition=`${x.value}% ${y.value}%`;x.oninput=preview;y.oninput=preview;
      ed.querySelector('.save-pos').onclick=async()=>{const meta={x:+x.value,y:+y.value};if(cloudEnabled&&cloudSession)await cloudUpsertPosition(slot,meta);else setMeta(slot,meta);showToast('Posição salva.');await render(currentRoute,false)};
      ed.querySelector('.file-input').onchange=async e=>{const file=e.target.files[0];if(!file)return;if(file.size>8*1024*1024){showToast('Use uma imagem de até 8 MB.');return}if(cloudEnabled&&cloudSession){await cloudUpload(slot,file,{x:+x.value,y:+y.value})}else{const data=await fileToDataURL(file);await idb.set(slot,data);setMeta(slot,{x:+x.value,y:+y.value})}showToast('Imagem atualizada.');await render(currentRoute,false);renderMediaManager()};
      ed.querySelector('.reset-media').onclick=async()=>{if(cloudEnabled&&cloudSession)await cloudDelete(slot);else{await idb.del(slot);localStorage.removeItem('media-meta-'+slot)}showToast('Imagem restaurada.');await render(currentRoute,false);renderMediaManager()};
    });
    const newsForm=document.getElementById('newsAdminForm');
    if(newsForm)newsForm.onsubmit=async e=>{e.preventDefault();const button=newsForm.querySelector('[type="submit"]');button.disabled=true;try{await saveNews(newsForm)}catch(error){showToast(error.message)}finally{button.disabled=false}};
    mediaManager.querySelectorAll('[data-admin-news]').forEach(card=>{const item=()=>appNews.find(n=>String(n.id)===decodeURIComponent(card.dataset.adminNews));card.querySelector('.view-news').onclick=()=>openNews(item());card.querySelector('.delete-news').onclick=async()=>{try{await deleteNews(item()?.id)}catch(error){showToast(error.message)}}});
  }
  const fileToDataURL=f=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(r.error);r.readAsDataURL(f)});
  function cloudHeaders(){return {apikey:CONFIG.supabaseAnonKey,Authorization:`Bearer ${cloudSession?.access_token||CONFIG.supabaseAnonKey}`}}
  async function cloudUpload(slot,file,meta){if(!await ensureCloudSession())throw new Error('Sessão administrativa expirada.');const safe=(file.name||'imagem').replace(/[^a-zA-Z0-9._-]/g,'-');const path=`${slot}/${Date.now()}-${safe}`;const u=await fetch(`${CONFIG.supabaseUrl}/storage/v1/object/${CONFIG.mediaBucket}/${path}`,{method:'POST',headers:{...cloudHeaders(),'Content-Type':file.type||'application/octet-stream','x-upsert':'true'},body:file});if(!u.ok)throw new Error('Não foi possível enviar a imagem.');const url=`${CONFIG.supabaseUrl}/storage/v1/object/public/${CONFIG.mediaBucket}/${path}`;await cloudUpsert(slot,{image_url:url,position_x:meta.x,position_y:meta.y,enabled:true});remoteMedia[slot]={slot_id:slot,image_url:url,position_x:meta.x,position_y:meta.y,enabled:true};}
  async function cloudUpsertPosition(slot,meta){if(!await ensureCloudSession())throw new Error('Sessão administrativa expirada.');const old=remoteMedia[slot];if(!old?.image_url){setMeta(slot,meta);return}await cloudUpsert(slot,{image_url:old.image_url,position_x:meta.x,position_y:meta.y,enabled:true});remoteMedia[slot]={...old,position_x:meta.x,position_y:meta.y}}
  async function cloudUpsert(slot,payload){if(!await ensureCloudSession())throw new Error('Sessão administrativa expirada.');const r=await fetch(`${CONFIG.supabaseUrl}/rest/v1/app_media?on_conflict=slot_id`,{method:'POST',headers:{...cloudHeaders(),'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({slot_id:slot,...payload,updated_at:new Date().toISOString()})});if(!r.ok)throw new Error('Não foi possível salvar no painel online.')}
  async function cloudDelete(slot){if(!await ensureCloudSession())throw new Error('Sessão administrativa expirada.');const r=await fetch(`${CONFIG.supabaseUrl}/rest/v1/app_media?slot_id=eq.${encodeURIComponent(slot)}`,{method:'DELETE',headers:cloudHeaders()});if(!r.ok)throw new Error('Não foi possível restaurar.');delete remoteMedia[slot]}
  async function openAdmin(){adminModal.classList.remove('hidden');mediaManager.classList.add('hidden');adminAuth.classList.remove('hidden');if(!cloudEnabled){localAuthUI();return}if(await ensureCloudSession()){adminAuth.classList.add('hidden');mediaManager.classList.remove('hidden');renderMediaManager()}else cloudAuthUI()}

  // Static bindings
  document.getElementById('homeBtn').onclick=()=>render('home');
  document.querySelectorAll('[data-route="home"]').forEach(b=>b.onclick=()=>render('home'));
  document.getElementById('scrollSecretarias').onclick=()=>document.getElementById('secretarias')?.scrollIntoView({behavior:'smooth'});
  document.getElementById('scrollServicos').onclick=()=>document.getElementById('servicos')?.scrollIntoView({behavior:'smooth'});
  document.getElementById('mobileSecretarias').onclick=()=>document.getElementById('secretarias')?.scrollIntoView({behavior:'smooth'});
  document.getElementById('mobileServicos').onclick=()=>document.getElementById('servicos')?.scrollIntoView({behavior:'smooth'});
  document.getElementById('openServices').onclick=()=>document.getElementById('servicos')?.scrollIntoView({behavior:'smooth'});
  document.getElementById('newsBtn').onclick=()=>openSimple('Notícias oficiais',officialNewsHtml());
  document.getElementById('galleryBtn').onclick=()=>openSimple('Galeria oficial',officialGalleryHtml());
  document.getElementById('mobileMenu').onclick=()=>openSimple('Mais opções',`<p><strong>Prefeitura Municipal de Manari</strong><br>Rua Nova, s/n, Centro, CEP 56.565-000<br>0800-666-9090<br>prefeitura@manari.pe.gov.br</p><p><strong>Transportes</strong><br>Secretário: Márcio Pereira da Silva • (81) 98291-2473</p><p><strong>Controle Interno</strong><br>Responsável: Magda Fernanda Vieira • controleinterno@manari.pe.gov.br</p><p><a href="/transparencia/">Portal da Transparência →</a></p>`);
  window.ManariImageManager={open:openAdmin};
  document.getElementById('closeAdmin').onclick=()=>adminModal.classList.add('hidden');
  document.getElementById('closeSimpleModal').onclick=()=>simpleModal.classList.add('hidden');
  document.getElementById('installBtn').onclick=installApp;document.getElementById('installFooterBtn').onclick=installApp;
  adminModal.addEventListener('click',e=>{if(e.target===adminModal)adminModal.classList.add('hidden')});simpleModal.addEventListener('click',e=>{if(e.target===simpleModal)simpleModal.classList.add('hidden');const button=e.target.closest('[data-news-id]');if(button)openNews(appNews.find(n=>String(n.id)===decodeURIComponent(button.dataset.newsId)))});
  window.addEventListener('popstate',()=>{const route=location.hash.replace('#','')||'home';render(route==='inicio'?'home':route,false)});

  if('serviceWorker' in navigator) navigator.serviceWorker.register('service-worker.js').catch(console.warn);
  (async()=>{await restoreCloudSession();await Promise.all([loadRemoteMedia(),loadNews()]);const initial=(location.hash.replace('#','')||'home');await render(initial==='inicio'?'home':initial,false)})();
})();
