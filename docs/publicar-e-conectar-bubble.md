# Publicar o servidor e conectar o Bubble

Fluxo: página `formulário` do Bubble → API Connector (lado servidor do Bubble) → este servidor → SQLite → e-mail.

Siga a ordem. A inicialização no Bubble grava um registro de verdade, por isso ela vem **antes** de configurar o e-mail.

## 1. Publicar na VM (git + Docker + túnel Cloudflare)

A VM precisa de `git`, Docker com o plugin `compose` e saída para a internet. **Nenhuma porta de entrada** precisa ser aberta.

### 1.1 Enviar o código (no computador de desenvolvimento)

Crie um repositório **privado** e vazio no servidor git da empresa. Depois:

```bash
git remote add origin URL-DO-REPOSITORIO
git push -u origin master
```

### 1.2 Criar o túnel

No painel Cloudflare Zero Trust, em **Networks → Tunnels** (os nomes dos menus podem variar):

1. Crie um túnel novo do tipo **Cloudflared**, por exemplo `registroqr`. Não reaproveite os túneis existentes.
2. Copie somente o **token** (o texto longo do comando de instalação). Não rode o comando na VM.
3. Em **Public hostname**, crie a rota:

| Campo | Valor |
|---|---|
| Subdomain e Domain | ex.: `registro` e o domínio da empresa |
| Service type | `HTTP` |
| URL | `registroqr:3000` |

`registroqr:3000` é o nome do serviço na rede do Docker. `localhost:3000` não funciona, porque o túnel roda em outro contêiner.

### 1.3 Subir o serviço (na VM)

```bash
git clone URL-DO-REPOSITORIO registroqr
cd registroqr
cp .env.example .env
chmod 600 .env
openssl rand -hex 32   # REGISTRO_API_KEY
openssl rand -hex 32   # ADMIN_TOKEN (diferente do anterior)
nano .env
```

No `.env`, preencha `REGISTRO_API_KEY`, `ADMIN_TOKEN` e `CLOUDFLARE_TUNNEL_TOKEN`. Deixe `SMTP_HOST` vazio por enquanto. Se a porta 3000 da VM estiver ocupada, defina `HOST_PORT` (a rota do túnel continua `registroqr:3000`).

```bash
docker compose --profile tunnel up -d --build
docker compose --profile tunnel ps
curl -s https://SEU-HOSTNAME/api/health
```

A resposta esperada é `{"ok":true}`.

**Cloudflare Access e proteção contra bots:** o Bubble não faz login nem resolve desafios. Se o domínio tiver uma política de Access, regras de WAF ou Bot Fight Mode, libere o caminho `/api/registros` para `POST`. Um 403 com página HTML indica esse bloqueio.

### 1.4 Atualizar depois

No computador, faça commit e `git push`. Na VM:

```bash
git pull
docker compose --profile tunnel up -d --build
```

O banco fica num volume do Docker e não é afetado por `git pull` nem pela reconstrução.

### Se a VM não usar Docker

É preciso Node 24: `bun install --frozen-lockfile`, `bun run build` e `NODE_ENV=production node server.ts` como serviço do sistema. No `.env`, defina `PUBLIC_FORM=false` e `TRUST_PROXY=1`. Nesse caso, a rota do túnel aponta para `http://localhost:3000`, e o servidor também aceita conexões da rede local na porta 3000: bloqueie-a no firewall.

> Não publique o `npm run dev`. Ele é só para desenvolvimento.

## 2. API Connector no Bubble

Em **Plugins → API Connector → Add another API**:

| Campo | Valor |
|---|---|
| API Name | `RegistroQR` |
| Authentication | `Private key in header` |
| Key name | `x-api-key` |
| Key value | o `REGISTRO_API_KEY` do `.env` |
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

Confirme que não sobrou teste pendente. Depois preencha `SMTP_*` no `.env` e recrie o serviço:

```bash
docker compose --profile tunnel up -d
docker compose logs -f registroqr
```

Ao ligar o SMTP, **todos os pendentes são enviados**. Faça um envio pelo Bubble e procure `E-mail enviado: REG-...` no log.

## Backup

```bash
docker compose stop registroqr
docker compose cp registroqr:/app/data ./backup-registros
docker compose start registroqr
```

`docker compose down -v` apaga o volume do banco. Não use `-v`.

## Problemas comuns

| Resposta | Causa |
|---|---|
| 401 | Chave do Bubble diferente do `REGISTRO_API_KEY`. |
| 400 `Corpo da requisição inválido` | Faltou `:formatted as JSON-safe` ou há aspas no Body. |
| 400 com nome de campo | Campo obrigatório vazio. |
| 429 | Passou de 100 envios na hora (`SUBMIT_MAX_PER_HOUR`). |

A chave impede chamadas diretas de quem não a tem. Ela não impede envios repetidos pela própria página do Bubble, se a página for aberta ao público; nesse caso vale o limite por hora.
