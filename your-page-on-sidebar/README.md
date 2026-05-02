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

## Como testar no Firefox (modo desenvolvedor)

1. Abra `about:debugging#/runtime/this-firefox` no Firefox.
2. Clique em **Load Temporary Add-on**.
3. Selecione o arquivo `your-page-on-sidebar/manifest.json`.
4. Abra a sidebar e escolha a extensão **Your Page on Sidebar**.
5. Valide:
   - abertura de URL manual,
   - favoritos,
   - histórico,
   - configurações e import/export.

## Como gerar arquivo final para distribuição

> Observação: para a AMO, normalmente o pacote final é um `.zip`/`.xpi` contendo `manifest.json` na raiz.

No diretório raiz do repositório, execute:

```bash
cd your-page-on-sidebar
zip -r ../your-page-on-sidebar.xpi . -x "*.git*" -x "__MACOSX/*"
```

O arquivo gerado será:

- `your-page-on-sidebar.xpi`

Depois, você pode:

1. Abrir `about:debugging#/runtime/this-firefox` e usar **Load Temporary Add-on** com esse arquivo.
2. Ou enviar para publicação na AMO, conforme as regras da Mozilla.

## Próximos passos recomendados

- Melhorar edição inline de favoritos.
- Adicionar importação de favoritos do Firefox (`browser.bookmarks`).
- Criar testes automatizados para normalização/validação de URL.
- Substituir ícones placeholder por identidade visual definitiva.
