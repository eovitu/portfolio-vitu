# Portfólio de Victor Hugo Araujo

Código do [eovitu.com.br](https://www.eovitu.com.br), com meus projetos de back-end, apps e sites. O site é em português.

## Rodar localmente

Use Node.js 22.6 ou superior. O projeto não precisa de variáveis de ambiente.

```bash
npm ci
npm run dev
```

| Comando                | O que faz                                          |
| ---------------------- | -------------------------------------------------- |
| `npm run dev`          | Servidor local com recarga                         |
| `npm run build`        | Checa tipos, gera o bundle e o HTML de cada rota   |
| `npm run preview`      | Serve o `dist/`                                    |
| `npm test`             | Testa projetos, cores, títulos e arquivos públicos |
| `npm run lint`         | ESLint                                             |
| `npm run format:check` | Prettier                                           |

A CI roda tipos, lint, testes, formatação e build em cada pull request.

## Onde fica cada coisa

| Caminho                 | Conteúdo                                                        |
| ----------------------- | --------------------------------------------------------------- |
| `src/data/projects.ts`  | Projetos, serviços, trajetória e contatos                       |
| `src/data/pages.ts`     | Título e descrição de cada rota                                 |
| `src/pages/`            | Uma página por rota                                             |
| `src/components/`       | Hero em 3D com física, projetos na tela presa, vídeo e lojinha  |
| `src/lib/`              | Roteador, rolagem, física dos cards e XP                        |
| `scripts/prerender.mjs` | HTML por rota, dados estruturados, 404, sitemap e `llms.txt`    |
| `scripts/og.mjs`        | Imagens de preview de link, em `public/og/`                     |
| `blender/`              | Script do modelo 3D da prancheta do contato                     |
| `videos/`               | Código dos loops e dos comerciais, renderizados com HyperFrames |
| `cv/`                   | Fontes do currículo publicado em `public/cv/`                   |

React 18, TypeScript e Vite. GSAP e Lenis cuidam da rolagem, three.js do 3D. Quem ativa "reduzir movimento" recebe os projetos em sequência, sem telas presas.

## Adicionar um projeto

1. Inclua o projeto em `src/data/projects.ts`. A cor precisa ser clara, porque o texto por cima é preto; o teste confere.
2. Crie o loop de fundo em `videos/loops/<slug>.js` e o comercial em `videos/filmes/<slug>.html`. O `videos/loops.sh` grava em `public/loops/`; o comercial comprimido vai em `public/videos/<slug>.mp4`.
3. Gere a imagem de preview, que usa a arte do loop:

```bash
npm i --no-save playwright-core
npx playwright-core install chromium
npm run og
```

4. Rode `npm test` e `npm run build`.

## Publicação

A Vercel publica o `dist/`. O `vercel.json` guarda os redirects das rotas antigas (`/work/...`), o cache dos arquivos e os cabeçalhos de segurança. Se o site passar a usar um serviço externo, libere o endereço na `Content-Security-Policy`.

## Licença

Código sob a [licença MIT](LICENSE). As fontes seguem a SIL Open Font License, com os textos ao lado dos arquivos.
