# NEXUS — estado da Fase 2

## Base preservada

- Campus 3D React/Three.js do NEXUS v02, com ambientes, avatar, câmera, inventário, Construtor, iluminação, assentos e descoberta da Sala Secreta.
- Página pública em `/nexus`, sem entrada adicionada à navegação pública.

## Implementado

- Janelas internas arrastáveis, minimizáveis e maximizáveis com alternância pela barra de janelas. O campus segue renderizado ao fundo e a rota não muda.
- Computadores abrem o NEXUS OS. Terminal da Sala Secreta abre ORIGO_CORE. Objetos sem módulo específico abrem uma interface configurável. Assentos mantêm a ação de sentar; Livro Especial mantém a passagem secreta; armário abre o editor de avatar; totem usa a planta 3D existente.
- ORIGO_CORE centraliza objetos, integrações, aplicativos, preferências, backup e diagnóstico. A ação de cada objeto pode ser alterada sem editar código. Aplicativos internos, páginas do próprio site e links YouTube incorporáveis podem ser cadastrados. Apps externos sem integração permanecem indisponíveis.
- Módulos locais: planejamento, calendário mensal e semanal, biblioteca, trajetória, memórias, laboratório, registros de impressão 3D, imagens de microscopia, observações astronômicas, cinema, áudio, compartimentos e acervo.
- ORIGO 3D e Visualizador 3D são incorporados em janelas internas por páginas da mesma origem. A política CSP do website permite essas janelas e arquivos locais usados pelos visualizadores.
- Registros textuais e preferências em LocalStorage; arquivos de até 25 MB em IndexedDB. Exportação/importação JSON de registros e configurações, sem binários e sem credenciais. URLs HTTPS e tipos/tamanho de arquivo são verificados.
- Reprodução de áudio permanece na barra do NEXUS enquanto as janelas são alternadas. Vídeo local/HTTPS e YouTube incorporável são oferecidos no Cinema conforme suporte do navegador e da fonte.

## Limitações honestas

- Google Calendar, Google Drive, Notion e serviços externos exigem autorização e infraestrutura segura. Campos públicos do ORIGO_CORE registram configuração, mas não criam uma conexão falsa. Nenhuma senha, chave ou token deve ser inserido na interface.
- O controle da impressora 3D e os ajustes de microscópio são registro/visualização; não controlam equipamento físico. Zoom de imagem não equivale à ampliação óptica. Medições científicas exigem calibração.
- Player de mídia depende de CORS, formato e direitos de incorporação da fonte. Não contorna restrições do serviço.
- Backup JSON não contém os arquivos binários do IndexedDB. Exportação dos próprios arquivos e sincronização entre dispositivos ainda não estão implementadas.
- Filtros avançados da biblioteca, playlists, histórico/favoritos de mídia, associação do vídeo à textura 3D, cenas de luz por ambiente e integrações externas de leitura permanecem evoluções posteriores.
- O Google/Firebase opcional herdado da base 3D ainda existe para sincronização legada do campus. O acesso e os módulos da Fase 2 funcionam diretamente, sem login NEXUS.

## Verificação

- `npm run lint` e `npm run build` passam no repositório NEXUS.
- Teste local no navegador: notebook abriu NEXUS OS, planejamento salvou registro, ORIGO_CORE abriu em janela paralela e `/nexus` permaneceu inalterada.
- Publicado no website pelo commit `f8eb5e8`; em produção, `/nexus`, o bundle final, `/origo/` e `/visualizador3d/` responderam 200. No navegador, ORIGO e Visualizador 3D abriram dentro de janelas NEXUS, mantendo a rota `/nexus`.

---

# NEXUS — estado da Expansion Vol. 01

## Lote 00 — infraestrutura compartilhada

- Catálogo com 30 IDs únicos (`NX01-01` a `NX01-30`) e filtros por coleção.
- Paleta central de madeira, metal, tecido, pedra e vidro em `expansionFactory.ts`.
- Modelos procedurais usados tanto no campus quanto nas miniaturas 3D. Miniaturas visíveis carregadas sob demanda.
- Configuração de material por parte salva junto com cada peça; imagens da galeria ficam somente no armazenamento local.

## Lote 01 — Architecture (4)

- `NX01-01` Janela Panorâmica; `NX01-02` Janela em Arco; `NX01-03` Divisória Ripada; `NX01-04` Porta de Vidro.
- Janelas e porta substituem apenas o módulo de parede selecionado. Não há parede opaca atrás do vidro.
- Segmentos com decoração existente não aceitam abertura. A porta alterna estado e colisão de passagem.

## Lote 02 — Surfaces (8)

- `NX01-05` Piso Carvalho; `06` Espinha de Peixe; `07` Travertino; `08` Cimento Queimado; `09` Papel Botânico; `10` Boiserie; `11` Painel Ripado; `12` Pintura.
- Aplicação no ambiente ou em piso/trecho selecionado, substituição de acabamento, cor e restauração do acabamento original.
- Texturas procedurais repetíveis e relevo modular da boiserie; dados de acabamento salvos localmente.

## Lote 03 — Lab (7)

- `NX01-13` Impressora LCD; `14` Impressora FDM; `15` Wash & Cure; `16` Scanner Dental; `17` Fresadora CAD/CAM; `18` Microscópio Eletrônico; `19` Expositor Anatômico.
- Impressoras, microscópio e ORIGO usam os módulos internos já existentes. Wash & Cure possui estados desligado, lavagem e cura.

## Lote 04 — Botanical (5)

- `NX01-20` Costela-de-adão; `21` Oliveira; `22` Bonsai; `23` Jiboia Suspensa; `24` Terrário.
- Vasos com acabamentos independentes; jiboia suspensa no teto; bonsai e terrário podem ficar em bancadas.

## Lote 05 — Signature (6)

- `NX01-25` Luminária de Banqueiro; `26` Poltrona Lounge; `27` Estação de Espresso; `28` Globo Terrestre; `29` Galeria Fotográfica; `30` Cama do Gatinho.
- Luminária tem liga/desliga, cor e intensidade; poltrona usa o sistema de sentar; espresso, memórias e mascote usam interações internas; globo gira ao ser ativado.
- Imagem própria da galeria é reduzida a 320 px e armazenada apenas neste navegador.

## Verificação

- TypeScript (`npm run lint`) e Vite (`npm run build`) passaram.
- Inspeção visual na engine: cenário original preservado, miniaturas das cinco coleções, aplicação do piso de carvalho e permanência após recarga, porta no trecho de vidro do laboratório e alternância do estado aberto.
- Teste de catálogo: 30 IDs distintos, coleções 4/8/7/5/6. Teste da colisão da porta: bloqueada fechada, livre aberta.

## Limitações e pendências

- O apoio para pés pode ser deslocado em relação à poltrona pelo Construtor, mas ainda não é selecionável nem colide como peça separada.
- A galeria aplica uma imagem local às três molduras do módulo; ainda não há seleção de imagem por moldura, e a imagem não acompanha uma peça guardada no inventário.
- O expositor usa modelos anatômicos simplificados. Os modelos científicos ORIGO originais não foram incorporados.
- As plantas oferecem acabamentos de vaso, sem variantes de tamanho.
- A inspeção visual ocorreu em amostras e miniaturas das coleções; não houve montagem individual de todos os 30 produtos no campus.

## Publicação

- Código fonte: `drmatheusfilgueiras/nexusv02`.
- Site: `matheusfilgueiras.com/nexus`.
- Situação: código publicado no `main` do repositório NEXUS; bundle atualizado no `main` do site.

---

# Revisão das interações do campus

- Mesa e quadro de planejamento: quadro Kanban com cartões arrastáveis e avanço de status.
- Calendário: visualização mensal/semanal diretamente na experiência; trajetória e cápsula: linhas do tempo com abertura de conteúdo.
- Telescópio: campo estrelado ilustrativo com foco e zoom; observações cadastradas informam coordenadas e podem ser guardadas na cápsula. Não é um mapa astronômico em tempo real.
- Microscópio: palco de amostra com imagem local, zoom e contraste. A escala depende da calibração cadastrada.
- Cinema e vitrola: seleção visual de mídia e reprodução de arquivos locais ou links HTTPS diretos no player do NEXUS. Links YouTube abrem no player incorporado visível; não há extração ou reprodução oculta de áudio de vídeo.
- Laboratório, impressora e biblioteca: caderno de protocolo por etapas, simulação visual das etapas de impressão e progresso de leitura. São simulações locais, sem controle físico de equipamento.
- Display Studio e outros objetos configuráveis: botão separado para editar a ação. O clique direto abre conteúdo configurado; páginas do mesmo site, mídia HTTPS e YouTube incorporável usam a janela NEXUS.
- Totem e recepção: abrem a planta arquitetônica já existente, com visão 2D/axonômétrica, posições e navegação.
- Espelho d’água: peixes animados ao interagir. Mesa digitalizadora: objeto na superfície, linha de varredura e projeção holográfica.
- Café: xícara 3D na mão do avatar por seis ciclos de gole, com desaparecimento depois de 14 segundos.
- NPCs: maior permanência entre trajetos, fala ambiente com intervalo global de pelo menos 20 segundos, e conversas pessoais em rotação por personagem.

## Limites desta revisão

- A reprodução de links diretos depende de formato, CORS e disponibilidade da fonte. YouTube só pode ser incorporado como vídeo visível.
- O campo do telescópio e as etapas da impressora são apresentações interativas, sem dados astronômicos nem controle de hardware em tempo real.
- Os controles e dados locais da Fase 2 ainda não se sincronizam entre navegadores.

## Publicação e verificação desta revisão

- Fonte NEXUS: commits `1aac008` e `7bb81b1` no `main`.
- Site: commit `ac5d5a0` no `main`; Hostinger confirmou a implantação concluída desse commit.
- A rota pública `/nexus/` carregou o bundle `index-kL55zPA3.js` e o estilo `index-D_ji_KzW.css`. A visualização 3D foi conferida no navegador.
- `npm run lint` e `npm run build` passaram no NEXUS. No site, Vite e pré-renderização passaram; os três scripts de restauração de assets ORIGO concluíram com sucesso após usar o extrator correto do Windows.
