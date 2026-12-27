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
