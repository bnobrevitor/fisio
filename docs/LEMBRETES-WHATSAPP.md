# Lembrete automático pelo WhatsApp

30 minutos antes de cada sessão, o Fisio manda uma mensagem para os pacientes que aceitaram
o lembrete no cadastro. Isso não tem custo por mensagem. São três peças:

1. **Evolution API**: um servidor de código aberto que conecta um número de WhatsApp por QR code
   e envia as mensagens. Roda numa máquina grátis da Oracle Cloud.
2. **Fisio** (na Vercel): a rota `/api/lembretes/enviar` procura as sessões que começam daqui a uns
   30 minutos e manda pela Evolution API.
3. **cron-job.org**: chama essa rota a cada 5 minutos. É grátis.

> **Use um chip só para isso**, nunca o número principal da clínica. A integração não é a oficial
> da Meta: com poucos lembretes por dia o risco é baixo, mas o número pode ser bloqueado.
> Salve o número do lembrete nos contatos dos pacientes quando possível, porque isso reduz o risco.

---

## 1. Máquina grátis na Oracle Cloud (uma vez, ~40 min)

1. Crie a conta em <https://www.oracle.com/cloud/free/>. Escolha a região **Brazil East (São Paulo)**.
   A Oracle pede um cartão só para verificar a conta. Nada é cobrado enquanto você usar recursos
   "Always Free".
2. **Compute → Instances → Create instance**:
   - Image: **Ubuntu 22.04** (ou mais novo).
   - Shape: **VM.Standard.A1.Flex** com 1 OCPU e 6 GB. Se aparecer "out of capacity", use
     **VM.Standard.E2.1.Micro**, que também é grátis.
   - Baixe a chave SSH que a tela oferece.
3. Na rede da instância (**Subnet → Security List → Add Ingress Rules**), libere as portas **80**
   e **443** TCP de `0.0.0.0/0`.
4. Entre na máquina: `ssh -i chave.key ubuntu@IP_DA_MAQUINA`
5. Instale o Docker e abra as portas no firewall da própria máquina:

   ```sh
   curl -fsSL https://get.docker.com | sudo sh
   sudo usermod -aG docker ubuntu && exit   # saia e entre de novo pelo ssh
   sudo iptables -I INPUT 6 -p tcp --dport 80 -j ACCEPT
   sudo iptables -I INPUT 6 -p tcp --dport 443 -j ACCEPT
   sudo apt-get install -y iptables-persistent && sudo netfilter-persistent save
   ```

## 2. Endereço com HTTPS grátis (DuckDNS)

A Vercel precisa falar com a máquina por HTTPS, porque a chave da API viaja no pedido.

1. Entre em <https://www.duckdns.org>, crie um subdomínio (ex.: `fisio-zap`) e aponte para o IP da máquina.
2. O endereço fica `https://fisio-zap.duckdns.org`. O Caddy, no passo seguinte, tira o certificado sozinho.

## 3. Subir a Evolution API

Na máquina, crie a pasta `~/evolution` com os três arquivos abaixo. Troque o que estiver em MAIÚSCULAS.
Gere as senhas com `openssl rand -hex 24`.

**`.env`**

```sh
AUTHENTICATION_API_KEY=CHAVE_LONGA_ALEATORIA
SERVER_TYPE=http
SERVER_PORT=8080
SERVER_URL=https://fisio-zap.duckdns.org
DATABASE_PROVIDER=postgresql
DATABASE_CONNECTION_URI=postgresql://evolution:SENHA_DO_BANCO@postgres:5432/evolution?schema=evolution_api
DATABASE_CONNECTION_CLIENT_NAME=evolution_exchange
CACHE_REDIS_ENABLED=true
CACHE_REDIS_URI=redis://redis:6379/6
CACHE_LOCAL_ENABLED=false
```

**`docker-compose.yaml`**

```yaml
services:
  api:
    image: evoapicloud/evolution-api:v2.3.7   # fixe uma versão; a "latest" já teve problema de reinício
    restart: always
    env_file: .env
    depends_on: [postgres, redis]
    volumes: [instances:/evolution/instances]
  postgres:
    image: postgres:15
    restart: always
    environment:
      POSTGRES_DB: evolution
      POSTGRES_USER: evolution
      POSTGRES_PASSWORD: SENHA_DO_BANCO
    volumes: [pgdata:/var/lib/postgresql/data]
  redis:
    image: redis:7
    restart: always
    command: redis-server --appendonly yes
    volumes: [redisdata:/data]
  caddy:
    image: caddy:2
    restart: always
    ports: ["80:80", "443:443"]
    volumes: [./Caddyfile:/etc/caddy/Caddyfile, caddydata:/data]
volumes: { instances: {}, pgdata: {}, redisdata: {}, caddydata: {} }
```

**`Caddyfile`**

```
fisio-zap.duckdns.org {
  reverse_proxy api:8080
}
```

Depois rode `docker compose up -d`. Em 1 ou 2 minutos, <https://fisio-zap.duckdns.org> deve responder.

## 4. Conectar o chip (QR code)

Do seu computador, troque a chave e o endereço e rode:

```sh
curl -X POST https://fisio-zap.duckdns.org/instance/create \
  -H "apikey: CHAVE_LONGA_ALEATORIA" -H "Content-Type: application/json" \
  -d '{"instanceName":"fisio","qrcode":true,"integration":"WHATSAPP-BAILEYS"}'
```

A resposta traz o QR code em base64. Para ver a imagem, cole o valor que começa com `data:image/png;base64,`
na barra de endereço do navegador. No celular do chip, abra **WhatsApp → Aparelhos conectados →
Conectar um aparelho** e leia o QR. Se o QR expirar, peça outro com:

```sh
curl https://fisio-zap.duckdns.org/instance/connect/fisio -H "apikey: CHAVE_LONGA_ALEATORIA"
```

## 5. Configurar o Fisio (Vercel → Settings → Environment Variables)

| Variável | Valor |
|---|---|
| `EVOLUTION_URL` | `https://fisio-zap.duckdns.org` |
| `EVOLUTION_API_KEY` | a mesma `AUTHENTICATION_API_KEY` |
| `EVOLUTION_INSTANCE` | `fisio` |
| `CRON_SECRET` | outra senha longa (`openssl rand -hex 24`), com pelo menos 24 caracteres |

Faça um novo deploy. Em **Ajustes** deve aparecer "WhatsApp conectado". Use **Enviar teste para o
telefone da clínica** para confirmar que a mensagem chega.

## 6. Agendador (cron-job.org)

1. Crie a conta em <https://cron-job.org>.
2. **Create cronjob**:
   - URL: `https://SEU-FISIO.vercel.app/api/lembretes/enviar`
   - Schedule: a cada 5 minutos.
   - Em **Advanced → Headers**, adicione `Authorization` com o valor `Bearer SEU_CRON_SECRET`.
3. Salve e clique em **Test run**. A resposta esperada é `{"configured":true,"sent":0,"failed":0}`,
   com `sent` maior que zero quando houver sessão daqui a ~30 min.

## No dia a dia

- No cadastro do paciente, marque **Receber lembrete automático pelo WhatsApp** só com a concordância dele.
- Recebem lembrete as sessões marcadas e os pedidos online já aprovados. Sessões canceladas e pedidos
  pendentes não recebem.
- Cada sessão recebe no máximo um lembrete. Se o envio falhar, o Fisio tenta de novo no disparo seguinte
  enquanto ainda faltarem mais de 5 minutos.
- Se **Ajustes** mostrar "desconectado", o WhatsApp do chip saiu. Repita o passo 4.
- Mantenha o celular do chip ligado e com internet de vez em quando. O WhatsApp desconecta aparelhos
  vinculados se o celular principal ficar muitos dias sem abrir o app.
