# Cofre da Virada

Site para um grupo juntar, mês a mês, o dinheiro da viagem do fim do ano. O site guarda só a contagem: o dinheiro fica na conta de cada pessoa.

## Colocar no ar

Você vai precisar de contas no GitHub, na Cloudflare (o plano grátis serve para começar) e no Mercado Pago. Dá para fazer pelo celular.

1. **Código no GitHub.** Este projeto precisa estar em um repositório público seu. Nenhuma senha fica no código.
2. **Publicar.** Abra `https://deploy.workers.cloudflare.com/?url=` seguido do endereço do repositório. A Cloudflare cria o banco e o site, e pergunta os dados da tabela abaixo.
3. **Mercado Pago.** Em *Suas integrações*, crie uma aplicação com o produto *Checkout Pro*.
   - Copie o *Access Token* de produção para `MP_TOKEN`.
   - Opcional, uma camada a mais de proteção: em *Webhooks*, modo de produção, use `https://SEU-ENDERECO/api/mp`, marque o evento *Pagamentos* e copie a assinatura secreta para `MP_SEGREDO`.
4. **Compra de teste.** Crie um cofre e compre o código pagando de verdade. Marque um depósito e entre com outra pessoa usando o código. Depois devolva o valor no Mercado Pago e confira se o cofre ficou só para consulta.
5. **Domínio.** Em *Settings > Domains & Routes* do Worker dá para ligar um domínio próprio. Se configurou o webhook, troque o endereço dele.

| Nome | O que é |
|---|---|
| `MP_TOKEN` | Access Token de produção. Escreva `depois` enquanto não tiver |
| `MP_SEGREDO` | Opcional: assinatura secreta do webhook. Com `depois`, o site confere cada aviso direto no Mercado Pago |
| `PAINEL_SENHA` | Senha do painel de vendas, com 12 letras ou mais. Com `depois`, o painel fica fechado |
| `PRECO_CENTAVOS` | `1498` é R$ 14,98 |
| `VENDEDOR_NOME`, `VENDEDOR_DOC`, `VENDEDOR_ENDERECO`, `CONTATO_EMAIL` | Dados de quem vende, exigidos em venda pela internet (Decreto 7.962/2013). Escreva `depois` enquanto não quiser preencher |

A venda só abre quando a chave `MP_TOKEN` **e** os quatro dados de quem vende estão preenchidos. Uma compra libera o cofre inteiro, para usar sozinho ou com amigos. Antes de a venda abrir, cada pessoa pode testar o próprio cofre sozinha, sem pagar.

Tudo menos o preço fica guardado como segredo na Cloudflare, em *Settings > Variables and Secrets*, e não vai para o código. O preço fica em `wrangler.jsonc`.

**Pix:** para o Pix funcionar, a conta do Mercado Pago que recebe precisa ter uma chave Pix cadastrada. Sem ela, o site avisa e oferece o cartão.

## Testar a compra antes de abrir a venda

Crie a variável `TESTE_CHAVE` com 20 letras e números ou mais e abra `https://SEU-ENDERECO/?teste=SUA-CHAVE`. A compra abre só naquele aparelho, e a cobrança é de verdade. Para desligar, abra `/?teste=fim` e apague a variável.

## Dia a dia

- **Vendas por anúncio:** `/painel`, com a sua senha. Use links como `https://SEU-ENDERECO/?utm_source=instagram&utm_campaign=voz-1`.
- **Reembolso:** devolva pelo Mercado Pago. O site recebe o aviso e o cofre fica só para consulta.
- **Limpeza:** todo dia, o site apaga cofres antigos conforme os prazos dos termos de uso.

## Para quem programa

`npm install`, copie `.dev.vars.example` para `.dev.vars` e rode `npm run dev`. O servidor é `src/worker.js`, o banco está em `migrations/` e a tela em `public/`.

Partes de terceiros: three.js (MIT), Figtree e Unbounded (SIL OFL 1.1), Natural Earth (domínio público) e kelvins/municipios-brasileiros (MIT).
