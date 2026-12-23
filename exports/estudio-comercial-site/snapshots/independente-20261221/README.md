# Estúdio comercial — projeto independente

Site React/Vite para desenvolvimento digital voltado à advocacia. Não publica automaticamente.

```powershell
corepack pnpm install --frozen-lockfile
corepack pnpm dev
corepack pnpm build
corepack pnpm preview
```

Edite `src/config.ts` para definir marca, contatos, portfólio e propostas. O WhatsApp aceita apenas dígitos com código do país. Sem contato válido, os CTAs externos são omitidos. Projetos só aparecem quando `published` e `authorized` forem `true` e houver imagens e URL.

As propostas em `src/config.ts` são incluídas no JavaScript público: use somente conteúdo expressamente autorizado para divulgação. O endereço `/proposta/:id` não é privado nem oferece autenticação. Nunca inclua dados pessoais, negociações confidenciais ou informações internas. Configure o servidor para retornar `index.html` em rotas de proposta.

As fontes Manrope e Cormorant Garamond são distribuídas com suas licenças OFL em `public/fonts/`.
