# Prefeitura de Manari: regras do projeto

Mais de um assistente trabalha aqui. Antes de alterar código ou dados, leia e atualize o [COORDENACAO.md](COORDENACAO.md).

## Nomes (valem para pedidos, textos, commits e código)

- **Site** = site institucional. É a página inicial (`www/index.html`, com o Divino Natal), secretarias, notícias, galeria e serviços ao cidadão.
- **Portal** = Portal da Transparência. É tudo em `www/transparencia/`.

Quando alguém disser "portal", é o Portal da Transparência. Quando disser "site", é o site institucional. Os arquivos antigos com prefixo `portal-` mantêm o nome por compatibilidade; o prefixo não indica a área.

## Área administrativa

- Fica somente no portal: `/transparencia/gestao/`. Não criar entrada administrativa no site.
- No site, `/?gestao=1` e `/?portal_invite=…` apenas encaminham para lá (convites antigos continuam valendo).
- As ferramentas que editam o site abrem a partir da gestão, em `/?editar=paginas|aparencia|galeria|acessos|imagens`.
- As permissões são conferidas no banco (RLS). Esconder um botão não é controle de acesso.

## Publicação

- Envio para `main` publica automaticamente. Antes: `node --test tests/*.test.mjs tests/*.test.cjs` sem falhas.
- Não mudar as cores de Manari. Ao alterar CSS/JS, atualizar o `?v=` e o nome do `CACHE` em `www/service-worker.js`.
