# NEXUS — estado

- **Arquitetura:** versão 3D original do commit `415bd4f`, idêntica aos arquivos centrais de `nexus v02.zip`; React, Three.js e câmera ortográfica isométrica.
- **Concluído:** restaurados o campus 3D, a interface flutuante, o catálogo, a movimentação e as interações originais. O enquadramento inicial responde à altura da janela para manter o campus visível sem reduzi-lo desnecessariamente. O build usa base `/nexus/`.
- **Objetos e ambientes:** preservados os ambientes e o catálogo da versão 3D de referência. Os sprites e a interface 2D introduzidos na revisão anterior foram removidos.
- **Arquivos principais:** `src/App.tsx`, `src/components/Nexus3DViewport.tsx`, `src/data/campusFloorplan.ts`, `src/data/catalog.ts`, `vite.config.ts`.
- **Testes:** checagem de tipos e build Vite; inspeção visual do campus em 1280×720.
- **Publicação:** o build está preparado para ser incorporado em `public/nexus/` do repositório do site principal. Confirmar a publicação no domínio após o deploy da Hostinger.
- **Próximo passo:** publicar o build estático e verificar `https://matheusfilgueiras.com/nexus`.
