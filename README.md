# Navalha Admin Dashboard

Crie o painel somente leitura da "Barbearia Navalha" exatamente como descrito no arquivo anexo (Crie uma página HTML única…md). Siga todas as regras de visual, abas, filtros, resumo, ordenação, formatação, mensagens, segurança e acessibilidade do arquivo.

Correção da fonte de dados (decisão do usuário): o recurso window.claude.use("db") do arquivo não existe na Lovable. Em vez dele, use um banco novo no Lovable Cloud com as coleções/tabelas "agendamentos" (phone, name, service, price, date AAAA-MM-DD, time HH:MM, status "ativo"/"cancelado", criadoEm em ms, canceladoEm) e "clientes" (phone só dígitos, name, cancelamentos lista de timestamps em ms, bloqueadoAte timestamp em ms ou null, criadoEm). O painel só lê esses dados, carregando as duas em paralelo; nada no painel escreve no banco. Se a conexão falhar, mostrar "Não consegui conectar ao banco agora. Tente de novo em instantes." Sem dados de exemplo: o banco começa vazio e mostra as mensagens de vazio.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/ec47dc17-932f-4554-bf80-bbc7c7abe350).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
