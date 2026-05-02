# your-page-on-sidebar

Firefox extension para abrir páginas na sidebar com foco em usabilidade e configuração.

## Funcionalidades implementadas

- UI da sidebar em tema escuro, inspirada em extensões de painel lateral.
- Navegação por URL manual.
- Favoritos com:
  - criação
  - remoção
  - ordenação (subir/descer)
  - pastas (campo `folder`)
- Página inicial configurável:
  - em branco
  - URL direta
  - favorito selecionado
- Histórico com:
  - registro automático
  - busca em tempo real na sidebar
  - limite configurável (`maxHistoryItems`)
- Importação/exportação de configurações em JSON.
- Opção de usar `browser.storage.sync`.
- Internacionalização básica com `browser.i18n`:
  - `en`
  - `pt_BR`

## Estrutura

- `manifest.json`
- `src/background.js`
- `src/sidebar.html`, `src/sidebar.css`, `src/sidebar.js`
- `src/options.html`, `src/options.css`, `src/options.js`
- `src/_locales/en/messages.json`
- `src/_locales/pt_BR/messages.json`

## Próximos passos recomendados

- Melhorar edição inline de favoritos.
- Adicionar importação de favoritos do Firefox (`browser.bookmarks`).
- Criar testes automatizados para normalização/validação de URL.
- Substituir ícones placeholder por identidade visual definitiva.
