# Publicacao privada: VPN, DNS interno e Traefik

A interface React e a API Express sao servidas pelo mesmo container. O acesso externo ao container acontece somente pelo Traefik, em uma rede Docker compartilhada; nao ha porta publicada no host. O SQLite permanece em volume persistente.

## Topologia

```text
navegador conectado a VPN
  -> DNS interno (APP_HOST aponta para o IP privado do Traefik)
  -> Traefik (entrypoint HTTP, porta 80, sem certificado)
  -> rede Docker traefik-proxy
  -> container registroqr (interface + API)
       -> volume registro-data (SQLite)
```

O firewall do host deve aceitar a porta 80 do Traefik somente da faixa da VPN e de redes administrativas autorizadas. DNS privado sozinho nao protege um servico que continue acessivel por um IP publico.

## Pre-requisitos de infraestrutura

- VPN funcional nos dispositivos que usarao o formulario.
- DNS interno ou split DNS com `APP_HOST` apontando para o endereco privado/VPN do Traefik.
- Traefik com provider Docker habilitado, entrypoint HTTP (padrao `web`, porta 80) e acesso ao socket/provider Docker.
- Uma rede Docker externa compartilhada entre Traefik e a aplicacao. Use o nome real da rede do Traefik em `TRAEFIK_NETWORK`.

O Bubble hospedado na nuvem nao consegue resolver o DNS interno nem entrar nesta VPN por padrao. A API Connector server-side so funcionara se o ambiente que executa o Bubble receber rota e DNS para a VPN; nao exponha o servico publicamente para contornar essa limitacao. Como o acesso e HTTP, o navegador mostra "Nao seguro"; e esperado nesta rede. Para HTTPS sem instalar CA seria preciso um dominio publico da empresa com Let's Encrypt (DNS-01). A interface React hospedada aqui envia direto para a API pela mesma origem e nao precisa da chave de API no navegador.

## 1. Preparar o host

Confira Docker Compose e a rede do Traefik:

```bash
docker compose version
docker network ls
```

Se o Traefik ja usa uma rede Docker externa, informe esse nome. Se ainda nao existe uma rede compartilhada, crie uma e conecte o servico Traefik a ela em sua propria stack antes de implantar esta aplicacao:

```bash
docker network create traefik-proxy
```

Nao crie uma segunda rede se a stack do Traefik ja usa outra. O Traefik e a aplicacao precisam estar na mesma rede escolhida.

## 2. Configurar variaveis

No clone do repositorio:

```bash
cp .env.example .env
chmod 600 .env
```

Defina pelo menos:

| Variavel | Valor |
|---|---|
| `APP_HOST` | `registro.grupocampanha-c0a800a0.sslip.io` |
| `TRAEFIK_NETWORK` | Nome exato da rede Docker compartilhada com o Traefik |
| `TRAEFIK_ENTRYPOINTS` | EntryPoint HTTP, normalmente `web` |
| `REGISTRO_API_KEY` | Segredo distinto de 32+ caracteres para clientes servidor-servidor |
| `ADMIN_TOKEN` | Outro segredo de 32+ caracteres para listar/apagar registros |
| `PUBLIC_FORM` | `true`, necessario para a interface do navegador enviar sem expor segredo |
| `TRUST_PROXY` | `1` se somente um Traefik estiver diretamente na frente do Express |

Gere os dois segredos separadamente com `openssl rand -hex 32`. O formulario anonimo so e aceitavel enquanto o firewall e o Traefik limitarem a origem a VPN/redes autorizadas. A chave `REGISTRO_API_KEY` nao deve ser colocada no frontend.

Configure `SMTP_*` se quiser notificacoes. Sem SMTP, os registros ficam salvos e os e-mails permanecem pendentes.

## 3. Publicar

```bash
docker compose config
docker compose up -d --build
docker compose ps
docker compose logs --tail=100 registroqr
```

O `docker compose config` deve concluir sem erro. O container deve ficar `healthy`; a checagem interna consulta `/api/health`. Nao ha `ports:` no compose: a aplicacao nao fica disponivel por uma porta do host.

No Traefik, a aplicacao publica labels para roteamento por `Host(APP_HOST)` e porta interna `3000`, sem TLS. O Traefik deve estar conectado a rede indicada. O acesso e por HTTP puro dentro da rede local/VPN; nao ha certificado nem CA para instalar nos aparelhos.

Crie o registro DNS interno para o IP privado/VPN do Traefik e confirme que a porta 80 do host nao aceita conexoes de fora da VPN. Em um dispositivo conectado a VPN:

```bash
curl -fsS http://registro.grupocampanha-c0a800a0.sslip.io/api/health
```

Resposta esperada: `{"ok":true}`. Abra tambem `http://registro.grupocampanha-c0a800a0.sslip.io/formulario` no navegador e envie um registro controlado para confirmar a interface e a gravacao. O teste cria um registro real; remova-o pela rota administrativa se necessario.

## 4. Atualizar e fazer backup

Atualize o checkout e reconstrua:

```bash
git pull
docker compose up -d --build
```

O banco fica no volume `registroqr_registro-data`. Para backup consistente, pare o servico, copie os arquivos do volume e inicie novamente:

```bash
docker compose stop registroqr
docker compose cp registroqr:/app/data ./backup-registros
docker compose start registroqr
```

Nao remova o volume ao remover ou recriar a stack. Remover o volume apaga os registros.

## Bubble

O formulario nativo React deste projeto ja esta no mesmo dominio/origem da API. Se ainda for necessario chamar a API pelo Bubble, o servidor do Bubble precisa ter conectividade privada com `APP_HOST` via VPN e DNS interno. A chamada deve continuar server-side, com `x-api-key` guardada como segredo no Bubble. O navegador do visitante nao deve receber essa chave.
