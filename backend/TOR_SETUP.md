# Tor Proxy Rotation Setup Guide

Este guia explica como configurar o Tor para rotação de IPs no Account Manager Platform.

## Pré-requisitos

### 1. Instalar o Tor

#### Windows
1. Baixe o Tor Expert Bundle em: https://www.torproject.org/download/
2. Extraia para `C:\Tor\`
3. Adicione `C:\Tor\` nas variáveis de ambiente PATH
4. Crie um arquivo `torrc` em `C:\Tor\torrc` com:

```
ControlPort 9051
ControlPortWriteDiskStateOnClose 1
CookieAuthentication 0
SocksPort 9050
```

5. Inicie o Tor:
```bash
tor --service install
tor --service start
```

#### Linux (Debian/Ubuntu)
```bash
sudo apt update
sudo apt install tor
sudo systemctl enable tor
sudo systemctl start tor
```

Configure `/etc/tor/torrc`:
```
ControlPort 9051
CookieAuthentication 0
SocksPort 9050
```

#### macOS
```bash
brew install tor
brew services start tor
```

### 2. Verificar Instalação

```bash
# Verificar se o Tor está rodando
netstat -an | grep 9050
netstat -an | grep 9051
```

## Configuração no Backend

### Inicializar Serviço Tor

```bash
POST http://localhost:4000/api/tor/connect
Content-Type: application/json

{
  "controlPort": 9051,
  "controlHost": "127.0.0.1",
  "httpProxyPort": 9050
}
```

### Solicitar Nova Identidade (Mudar IP)

```bash
POST http://localhost:4000/api/tor/new-identity
```

### Verificar IP Atual

```bash
GET http://localhost:4000/api/tor/current-ip
```

## Usando com Puppeteer Stealth

### Inicializar Navegador

```bash
POST http://localhost:4000/api/browser/init
Content-Type: application/json

{
  "useTor": true,
  "headless": "new",
  "maxRequestsPerIdentity": 10
}
```

### Fazer Scraping

```bash
POST http://localhost:4000/api/browser/scrape
Content-Type: application/json

{
  "url": "https://example.com",
  "waitForSelector": ".content",
  "takeScreenshot": false,
  "extractCookies": true,
  "rotateIdentity": true
}
```

### Criar Conta Google

```bash
POST http://localhost:4000/api/browser/accounts/create/google
Content-Type: application/json

{
  "emailPrefix": "meu_usuario",
  "password": "SenhaForte123!",
  "firstName": "Test",
  "lastName": "User"
}
```

### Criar Múltiplas Contas

```bash
POST http://localhost:4000/api/browser/accounts/create/bulk
Content-Type: application/json

{
  "count": 5,
  "config": {
    "emailPrefix": "batch_user",
    "password": "SenhaForte123!"
  },
  "delayBetweenAccounts": 5000
}
```

## Melhores Práticas

### 1. Rotação de IP
- Mude o IP a cada 10 requisições
- Aguarde 3-5 segundos após cada `NEWNYM`
- Use delays aleatórios entre ações

### 2. Stealth
- Sempre use `puppeteer-extra-plugin-stealth`
- Configure viewport aleatório
- Adicione headers realistas
- Simule comportamento humano (delays, movimentos de mouse)

### 3. Evitar Detecção
- Não faça muitas requisições em curto período
- Use user-agents realistas
- Aceite cookies e JavaScript
- Não bloqueie imagens/CSS

## Configuração com Privoxy (Opcional)

Privoxy converte SOCKS5 (Tor) para HTTP proxy:

### Windows
1. Baixe em: https://www.privoxy.org/
2. Configure `config.txt`:
```
forward-socks5t / 127.0.0.1:9050 .
listen-address 127.0.0.1:8118
```

### Linux
```bash
sudo apt install privoxy
echo "forward-socks5t / 127.0.0.1:9050 ." | sudo tee -a /etc/privoxy/config
echo "listen-address 127.0.0.1:8118" | sudo tee -a /etc/privoxy/config
sudo systemctl restart privoxy
```

Use `http://127.0.0.1:8118` como proxy HTTP nos seus scripts.

## Troubleshooting

### Tor não conecta
```bash
# Verificar se está rodando
ps aux | grep tor
# ou no Windows
tasklist | findstr tor
```

### IP não muda após NEWNYM
- Aguarde 3-5 segundos após o comando
- Verifique logs do Tor
- Tente reiniciar o serviço Tor

### Puppeteer é detectado
- Verifique se `puppeteer-extra-plugin-stealth` está ativo
- Use `headless: 'new'` em vez de `headless: true`
- Adicione delays aleatórios

## Estrutura de Arquivos

```
backend/
├── src/
│   ├── services/
│   │   ├── torService.ts         # Serviço de conexão Tor
│   │   ├── stealthBrowser.ts     # Navegador anti-detecção
│   │   └── accountCreator.ts     # Criador de contas
│   └── routes/
│       ├── tor.ts                # Rotas da API Tor
│       └── browser.ts            # Rotas da API Browser
```

## Links Úteis

- [Tor Documentation](https://2019.www.torproject.org/docs/tor-manual.html.en)
- [Puppeteer Extra Stealth](https://github.com/berstend/puppeteer-extra/tree/master/packages/puppeteer-extra-plugin-stealth)
- [Privoxy Documentation](https://www.privoxy.org/user-manual/)
