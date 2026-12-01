<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/db2cb372-1f93-4af8-b2b2-6ae9e5e6c5ea

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Respostas do formulário (SQLite + e-mail)

Requer Node.js 24 ou superior (usa o `node:sqlite` embutido).

- **Banco:** `data/registros.sqlite`, criado na primeira execução. Contém dados pessoais e não é versionado.
- **E-mail:** copie `.env.example` para `.env`, preencha as variáveis `SMTP_*` e reinicie o servidor.
- **Fila:** a resposta é salva antes do envio. Falhas são reenviadas em 1, 5, 15 e depois a cada 60 minutos, até 10 tentativas.
- **Pendentes:** respostas recebidas sem SMTP configurado são enviadas quando o servidor subir já configurado.
- **Duplicidade:** se o processo cair logo após o envio, o e-mail pode sair duas vezes, com o mesmo `Message-ID`.
- **Acompanhamento:** o console registra cada envio e falha. `GET /api/registros` mostra o `emailStatus` e exige `Authorization: Bearer <ADMIN_TOKEN>`.
- **Segurança:** listar e apagar ficam desativados sem `ADMIN_TOKEN`. Há limite de envios por hora e por visitante anônimo.
- **Publicação e Bubble:** veja [docs/publicar-e-conectar-bubble.md](docs/publicar-e-conectar-bubble.md).
- **Backup:** com o servidor parado, copie a pasta `data/`.
- **Hospedagem:** o servidor precisa de disco persistente e deve rodar em uma única instância.
- **Testes:** `npm test`
