# Motriz — landing page para publicação

Site estático: 4 arquivos, sem build, sem servidor.

    site/
      index.html    a página
      styles.css    tokens e componentes do design system
      robots.txt
      sitemap.xml
      backend-apps-script.gs   backend dos leads (cola no Google Apps Script; não vai pro ar)

## 1. Antes de publicar

No `index.html`, procure e troque:

- `SEUDOMINIO.com.br` → seu domínio real (aparece em canonical, Open Graph, sitemap, robots e schema).
- `const ENDPOINT = ''` → a URL que recebe os leads. Vazio, o formulário só mostra a mensagem de obrigado e registra no console.
- `Motriz` → o nome definitivo da marca (título, nav, rodapé, favicon).

Opcional: gere uma imagem `og.png` (1200×630) e coloque em `site/` para o preview em WhatsApp/LinkedIn.

## 2. Endpoint do formulário

Qualquer serviço que aceite POST em JSON funciona. Exemplos:

- **Google Apps Script + Planilha (recomendado, grátis, dados seus)** — o código pronto
  está em `backend-apps-script.gs`: grava cada lead numa linha da planilha e te manda
  e-mail na hora, marcando se ele passou no filtro de verba. Instruções no topo do arquivo.
- **Formspree** — crie um form, use `https://formspree.io/f/SEU_ID`.
- **Basin / Getform / Web3Forms** — mesma ideia, plano gratuito.
- **n8n / Make / Zapier** — webhook que grava no CRM e dispara o e-mail de resposta.
- **Google Apps Script** — publique um script como Web App e cole a URL.

O payload inclui, além dos campos, três chaves calculadas no navegador:
`perfil` (A já tem base / B começando do zero), `qualificado` (filtro de verba) e `origem`.

## 3. Publicar

**Cloudflare Pages / Netlify / Vercel** (recomendado, grátis, HTTPS automático):
arraste a pasta `site/` na área de deploy, ou conecte um repositório com ela na raiz.
Build command: nenhum. Output directory: `/`.

**GitHub Pages:** suba o conteúdo de `site/` na branch `main` e ative Pages em Settings → Pages.

**Hospedagem tradicional (cPanel/FTP):** envie os 4 arquivos para `public_html`.

## 4. Domínio

Compre em Registro.br (.com.br) ou Cloudflare/Namecheap (.com). No painel do host, adicione
o domínio e aponte o DNS conforme instruído — normalmente um registro `CNAME` do `www`
para o host e um `A`/`ALIAS` para o domínio raiz. O certificado HTTPS é emitido sozinho.

## 5. Depois de publicar

- Instale a tag do Google Analytics 4 e do Meta Pixel antes de `</head>`; o formulário já
  dispara o evento `generate_lead` quando o `gtag` existe.
- Cadastre o site no Google Search Console e envie o `sitemap.xml`.
- Rode um PageSpeed Insights: a página não tem imagens pesadas nem JS de framework.
