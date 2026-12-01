# Publicar o servidor e conectar o Bubble

Fluxo: página `formulário` do Bubble → API Connector (lado servidor do Bubble) → este servidor → SQLite → e-mail.

Siga a ordem. A inicialização no Bubble grava um registro de verdade, por isso ela vem **antes** de configurar o e-mail.

## 1. Publicar na VM (git + Docker + túnel Cloudflare)

A VM usa o `cloudflared` que **já existe**, instalado como serviço (`systemd`, com `--token-file`). Não é preciso outro token, outro conector nem porta de entrada aberta. A VM precisa de `git` e Docker com o plugin `compose`.

O código vai pelo repositório git (branch `main`). Mantenha o repositório **privado**.

### 1.1 Conferir a porta (na VM)

```bash
docker compose version
sudo ss -ltnp | grep ':3000 '
```

Se o segundo comando não mostrar nada, a porta 3000 está livre. Se mostrar, escolha outra e use-a em `HOST_PORT` e na rota do túnel.

### 1.2 Subir o serviço pelo Portainer

Em **Stacks → Add stack** (os nomes podem variar com a versão):

| Campo | Valor |
|---|---|
| Name | `registroqr` (define o nome do contêiner e do volume do banco) |
| Build method | `Repository` |
| Repository URL | endereço do repositório |
| Repository reference | `refs/heads/main` |
| Compose path | `docker-compose.yml` |
| Authentication | ligada, com um token de acesso **somente leitura** |

Em **Environment variables**, adicione, digitando os valores **sem aspas**:

| Nome | Valor |
|---|---|
| `HOST_PORT` | porta livre da VM, ex.: `3010` |
| `REGISTRO_API_KEY` | gerado com `openssl rand -hex 32` |
| `ADMIN_TOKEN` | outro valor, gerado com o mesmo comando |

Não crie `PORT`, `DATABASE_PATH` nem `CLOUDFLARE_TUNNEL_TOKEN`. As variáveis `SMTP_*` entram só no passo 4. Quem tem acesso à stack no Portainer enxerga esses valores.

Clique em **Deploy the stack** e teste no terminal da VM, trocando a porta se for outra:

```bash
curl -s http://127.0.0.1:3010/api/health
```

A resposta esperada é `{"ok":true}`. Só passe para a rota depois disso.

Se a aplicação já tiver sido iniciada pelo terminal, rode antes `docker compose down` na pasta clonada, **sem `-v`**. Se o Portainer não conseguir construir a imagem a partir do git, use o terminal (veja **Alternativas**).

### 1.3 Adicionar a rota no túnel existente

O túnel é gerenciado pelo painel. Em Cloudflare Zero Trust, **Networks → Tunnels** (os nomes dos menus podem variar), abra o túnel desta VM e **adicione** um public hostname. Não edite as rotas atuais nem reinicie o `cloudflared`.

| Campo | Valor |
|---|---|
| Subdomain e Domain | ex.: `registro` e o domínio da empresa |
| Service type | `HTTP` |
| URL | `127.0.0.1:3000` (ou a porta de `HOST_PORT`) |

Use `127.0.0.1`, não `localhost`: a aplicação escuta só em IPv4. Se já existir uma rota curinga (`*.dominio`), a nova precisa vir antes dela.

Teste de fora: `curl -s https://SEU-HOSTNAME/api/health`.

Se falhar, veja a linha completa do erro na VM. Ela informa o destino que o túnel não alcançou:

```bash
sudo journalctl -u cloudflared --since "15 min ago" --no-pager | grep -i "origin"
```

**Cloudflare Access e proteção contra bots:** o Bubble não faz login nem resolve desafios. Se o domínio tiver uma política de Access, regras de WAF ou Bot Fight Mode, libere o caminho `/api/registros` para `POST`. Um 403 com página HTML indica esse bloqueio.

### 1.4 Atualizar depois

No computador, faça commit e `git push`. No Portainer, abra a stack e use **Pull and redeploy**. Confira que a mudança apareceu: o compose pede a reconstrução (`pull_policy: build`), mas isso foi testado no `docker compose`, não no Portainer. Se a versão antiga continuar, remova a imagem da stack e publique de novo.

O banco fica num volume do Docker e não é afetado pela atualização. Ao remover a stack, **não** marque a remoção de volumes.

### Alternativas

- **Terminal, sem Portainer:** `git clone`, `cp .env.example .env`, `chmod 600 .env`, preencha o `.env` (senhas entre aspas simples) e rode `docker compose up -d --build`. Para atualizar: `git pull` e o mesmo comando. Não misture com a stack do Portainer.
- **Túnel separado:** crie um túnel novo no painel, coloque o token dele em `CLOUDFLARE_TUNNEL_TOKEN`, use a rota `HTTP` → `registroqr:3000` e rode os comandos com `docker compose --profile tunnel`. Nunca repita o token de um túnel existente: os dois conectores virariam réplicas e dividiriam os pedidos.
- **Sem Docker:** é preciso Node 24: `bun install --frozen-lockfile`, `bun run build` e `NODE_ENV=production node server.ts` como serviço do sistema. No `.env`, defina `PUBLIC_FORM=false` e `TRUST_PROXY=1`. A rota aponta para `127.0.0.1:3000`, e o servidor também aceita conexões da rede local nessa porta: bloqueie-a no firewall.

> Não publique o `npm run dev`. Ele é só para desenvolvimento.

## 2. API Connector no Bubble

Em **Plugins → API Connector → Add another API**:

| Campo | Valor |
|---|---|
| API Name | `RegistroQR` |
| Authentication | `Private key in header` |
| Key name | `x-api-key` |
| Key value | o mesmo `REGISTRO_API_KEY` definido na stack |
| Shared header | `Content-Type` = `application/json` |

Na chamada:

| Campo | Valor |
|---|---|
| Name | `enviar_registro` |
| Use as | `Action` |
| Data type | `JSON` |
| Método e URL | `POST https://SEU-HOSTNAME/api/registros` |
| Body type | `JSON` |
| Attempt to make the call from the browser | **desmarcado** (marcado, a chamada sai do navegador do visitante) |

Body, **sem aspas** em volta dos parâmetros:

```
{
  "nome": <nome>,
  "produto": <produto>,
  "processoProducao": <processoProducao>,
  "observacoes": <observacoes>,
  "qrOrigem": <qrOrigem>
}
```

Desmarque **Private** nos cinco parâmetros. Nos valores de teste, digite **com aspas**:

| Parâmetro | Valor para inicializar |
|---|---|
| nome | `"TESTE INICIALIZACAO"` |
| produto | `"Produto teste"` |
| processoProducao | `"Processo teste"` |
| observacoes | `""` |
| qrOrigem | `"ESTACAO-01"` |

Clique em **Initialize call** e salve.

## 3. Workflow da página `formulário`

Abra o workflow **When Button Enviar formulario is clicked**.

1. Adicione **Plugins → RegistroQR - enviar_registro** e arraste para ser o **primeiro** passo.
2. Preencha os parâmetros. O `:formatted as JSON-safe` é obrigatório: ele põe as aspas e protege textos com aspas ou quebra de linha.

   | Parâmetro | Expressão |
   |---|---|
   | nome | `Input Nome's value:formatted as JSON-safe` |
   | produto | `Input Produto's value:formatted as JSON-safe` |
   | processoProducao | `Input Processo's value:formatted as JSON-safe` |
   | observacoes | `Input Observacoes's value:formatted as JSON-safe` |
   | qrOrigem | `Get data from page URL (qr):formatted as JSON-safe` |

3. Mantenha o passo **Show Aviso de envio** em seguida e adicione **Reset relevant inputs** no fim.
4. No elemento **Aviso de envio**, troque o texto para `Formulário enviado com sucesso.`

Deixe **Include errors in response** desmarcado. Assim, quando o servidor recusa o envio, o Bubble interrompe o workflow e o aviso de sucesso não aparece.

## 4. Apagar o teste e ligar o e-mail

No servidor, com o `ADMIN_TOKEN` na variável `TOKEN`:

```bash
read -rs TOKEN
curl -s -H "Authorization: Bearer $TOKEN" https://SEU-HOSTNAME/api/registros
curl -s -X DELETE -H "Authorization: Bearer $TOKEN" https://SEU-HOSTNAME/api/registros/ID_DO_TESTE
```

Confirme que não sobrou teste pendente. Depois, nas variáveis da stack no Portainer, adicione `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` e, se precisar, `SMTP_PORT` e `MAIL_FROM`. Publique a stack de novo e abra os logs do contêiner `registroqr-registroqr-1`.

Ao ligar o SMTP, **todos os pendentes são enviados**. Faça um envio pelo Bubble e procure `E-mail enviado: REG-...` no log. Se a senha tiver `$` e o login falhar, confira no Portainer se a variável chegou inteira ao contêiner.

## Backup

```bash
docker stop registroqr-registroqr-1
docker cp registroqr-registroqr-1:/app/data ./backup-registros
docker start registroqr-registroqr-1
```

Remover o volume `registroqr_registro-data` apaga o banco.

## Problemas comuns

| Resposta | Causa |
|---|---|
| 401 | Chave do Bubble diferente do `REGISTRO_API_KEY`. |
| 400 `Corpo da requisição inválido` | Faltou `:formatted as JSON-safe` ou há aspas no Body. |
| 400 com nome de campo | Campo obrigatório vazio. |
| 429 | Passou de 100 envios na hora (`SUBMIT_MAX_PER_HOUR`). |

A chave impede chamadas diretas de quem não a tem. Ela não impede envios repetidos pela própria página do Bubble, se a página for aberta ao público; nesse caso vale o limite por hora.
