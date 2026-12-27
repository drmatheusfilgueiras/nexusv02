# NEXUS — estado

- **Arquitetura:** versão 3D original do commit `415bd4f`, idêntica aos arquivos centrais de `nexus v02.zip`; React, Three.js e câmera ortográfica isométrica.
- **Concluído:** restaurados o campus 3D, a interface flutuante, o catálogo, a movimentação e as interações originais. O enquadramento inicial responde à altura da janela para manter o campus visível sem reduzi-lo desnecessariamente. O build usa base `/nexus/`.
- **Objetos e ambientes:** preservados os ambientes e o catálogo da versão 3D de referência. Os sprites e a interface 2D introduzidos na revisão anterior foram removidos.
- **Arquivos principais:** `src/App.tsx`, `src/components/Nexus3DViewport.tsx`, `src/data/campusFloorplan.ts`, `src/data/catalog.ts`, `vite.config.ts`.
- **Testes:** checagem de tipos e build Vite; inspeção visual do campus em 1280×720.
- **Publicação:** a versão 3D está publicada em `https://matheusfilgueiras.com/nexus` pelo repositório do site principal; o HTML e o bundle 3D responderam 200 e a cena foi verificada no navegador.
- **Próximo passo:** continuar refinamentos visuais e interações a partir desta base 3D.
