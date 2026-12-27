# NEXUS — configuração manual da Fase 2

Abra um computador no campus para acessar **NEXUS OS → ORIGO_CORE**. O terminal da Sala Secreta também abre a central. A aba **Integrações** registra URLs/IDs públicos e exibe o estado real. Não insira senhas, tokens ou chaves no navegador, no backup ou nesta conversa.

## Recursos que podem ser configurados agora

| Objeto ou serviço | Funcionalidade pronta | Informação necessária e onde obter | Onde configurar e procedimento | Como testar |
| --- | --- | --- | --- | --- |
| Planejamento / Notion | Projetos e tarefas locais; referência para futura integração | Links públicos das páginas e bancos de dados autorizados no Notion | Crie registros no Planejamento. Em ORIGO_CORE → Integrações → Notion, registre apenas URL/ID público; a sincronização aguarda backend OAuth | Reabra o registro após recarregar o NEXUS; o status Notion deve permanecer “Configurado, sem conexão verificada” |
| Painel de Eventos / Google Calendar | Calendário e eventos locais | Nome/ID dos calendários que deseja consultar, obtidos nas configurações do Google Calendar | Crie eventos em Calendário. Registre o ID público no ORIGO_CORE → Integrações → Google Calendar; a leitura remota exige OAuth | Verifique o evento no calendário NEXUS; não espere dados Google antes da autorização |
| Biblioteca, Trajetória, Memórias, Acervo | Cadastro, busca, edição, arquivos locais e leitura PDF/imagem | Links autorizados, livros, artigos, documentos, imagens, Lattes/ORCID e arquivos próprios | Abra o módulo correspondente no NEXUS OS, preencha o formulário e anexe o arquivo; recursos gerais vão em Acervo de recursos | Reabra o item; verifique metadados e, quando compatível, a prévia interna |
| ORIGO 3D | Janela interna com o catálogo do site | Coleções/modelos próprios que deseje priorizar | Abra a Vitrine ORIGO ou NEXUS OS → ORIGO 3D; links complementares podem ser registrados no Acervo | Confirme a página ORIGO dentro da janela, mantendo `/nexus` na barra de endereço |
| Visualizador 3D | Ferramenta do site em janela interna | Modelos STL/PLY/GLB próprios ou autorizados | Abra o Pedestal ou NEXUS OS → Visualizador 3D e use a importação da ferramenta | Carregue um modelo de teste e confirme que o campus permanece aberto |
| Impressora 3D ORIGO | Registro de projetos, parâmetros e resultados | Informações reais de impressora, resina, modelo, perfil e arquivo | Abra a impressora, registre a impressão e anexe o arquivo. Use o Acervo para documentos relacionados | Reabra o registro; confira espessura, exposição, pós-cura e resultado |
| Microscópio | Galeria de amostras com zoom digital e contraste | Imagens científicas autorizadas, grupo, modalidade e calibração quando disponível | Abra o microscópio, cadastre amostra e imagem; indique ampliação óptica e calibração apenas se forem reais | Abra a amostra; confira a imagem e ajuste zoom/contraste |
| Telescópio | Registro de observações e envio à Cápsula | Localização que deseja usar, fonte/mapa HTTPS, coordenadas e registros reais | Abra o telescópio, preencha os campos e escolha se o registro é real, referência ou simulação | Reabra a observação; envie à Cápsula e confira a memória criada |
| Cinema | Player de MP4/WebM e incorporação YouTube | Arquivo ou link HTTPS autorizado e incorporável | Abra o Cinema, cadastre fonte e use Reproduzir | Confirme imagem/som na janela; se a fonte proibir incorporação, use outra autorizada |
| Vitrola | Player de áudio persistente enquanto NEXUS está aberto | Rádio, podcast, stream HTTPS ou arquivo próprio | Abra a Vitrola, cadastre a fonte e use Reproduzir | Minimize a janela e confirme que os controles de áudio continuam visíveis |
| Aplicativos próprios | Atalhos internos, páginas do próprio site e YouTube incorporável | Nome, categoria, ícone e URL compatível quando aplicável | ORIGO_CORE → Aplicativos → Cadastrar aplicativo; escolha o método e salve | Abra pelo NEXUS OS; a rota principal deve continuar `/nexus` |
| Objetos do campus | Nome, descrição, ação e referência URL por objeto | Preferências pessoais e links HTTPS autorizados | ORIGO_CORE → Objetos → Configurar; edite os campos. Use Restaurar para voltar ao padrão | Clique novamente no objeto e confira a ação escolhida |

## Integrações que requerem infraestrutura segura

| Serviço | Informação necessária | Onde obter e como configurar com segurança | Teste após implementação do servidor |
| --- | --- | --- | --- |
| Google Calendar / Drive | Projeto OAuth, URLs de callback, escopos mínimos e calendários/pastas autorizados | Google Cloud Console; configurar credenciais e tokens **somente** em servidor/gestor de segredos, com consentimento do usuário. Não colar client secret ou refresh token no ORIGO_CORE | Autorizar a conta, consultar somente calendários/pastas selecionados e verificar estado conectado |
| Notion | Integração oficial e permissão para páginas/bancos específicos | Painel de integrações do Notion; token no servidor/gestor de segredos, nunca no front-end | Consultar uma página autorizada e conferir atualização no módulo interno |
| Fontes científicas e astronômicas | API pública ou credencial de servidor, termos de uso e endpoints autorizados | Documentação oficial do provedor escolhido; chave no servidor quando exigida | Consultar dado real com identificação da fonte e tratamento de erro |
| Áudio/vídeo externos | URL pública autorizada, compatibilidade de player/CORS/incorporação | Provedor da mídia e sua documentação de incorporação | Reproduzir no NEXUS, sem nova aba nem erro de bloqueio |

## Backup e privacidade

Em **ORIGO_CORE → Backup**, exporte um JSON e guarde-o em local privado. O JSON contém registros e configurações textuais; os arquivos binários do IndexedDB precisam ser guardados separadamente. Ao importar, o conteúdo atual do NEXUS deste navegador é substituído pelo JSON. A Sala Secreta é uma descoberta visual, não uma proteção de acesso.
