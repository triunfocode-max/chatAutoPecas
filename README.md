# PeçaCerta — atendimento para autopeças

MVP de autoatendimento em português com busca assistida por IA, catálogo preparado para dezenas de milhares de produtos, compatibilidade por veículo e solicitação de pedido com forma de pagamento.

## Rodar a interface

Abra `index.html` no navegador. Sem configuração, a interface funciona em modo demonstração usando um pequeno catálogo ilustrativo. Os preços e aplicações da demonstração não são dados comerciais reais.

## Configurar Supabase e IA

1. Crie um projeto no Supabase e execute [`supabase/schema.sql`](supabase/schema.sql) no SQL Editor.
2. Preencha `SUPABASE_URL` e `SUPABASE_ANON_KEY` em `config.js`. A chave anon é pública e protegida pelas políticas RLS; não coloque a `service_role` nem a chave Gemini no navegador.
3. Configure os secrets e publique a Edge Function:

   ```powershell
   supabase secrets set GEMINI_API_KEY=sua-chave-do-google-ai-studio
   supabase secrets set GEMINI_MODEL=gemini-3.8-flash
   supabase functions deploy autopecas-atendimento --no-verify-jwt
   ```

   Obtenha uma chave Gemini no Google AI Studio. O ambiente gerenciado fornece `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` à função. A chave Gemini e a service role ficam apenas nos secrets do Supabase, nunca em `config.js`.
4. Importe seu estoque real para `products` como CSV pelo Supabase Table Editor ou CLI. Os campos requeridos são `sku`, `name`, `category` e `price`; `sku` deve ser único. A aplicação está preparada para 20 mil ou mais itens, mas não inclui o estoque real da loja. Para compatibilidade confiável, cadastre também os veículos em `vehicles` e as ligações em `product_fitments`.
5. Publique a interface em um host estático com HTTPS. Restrinja CORS da Edge Function ao domínio da loja antes de produção.

## Fluxos incluídos

- Dados do veículo: marca, modelo, ano e motor.
- Atendimento com candidatos encontrados no catálogo e aviso para confirmar compatibilidade.
- Exibição de preço e estoque, seguida da escolha da forma de pagamento.
- Registro de pedido solicitado e itens com preço congelado no momento da solicitação.

## Antes de vender em produção

- O registro atual é uma solicitação de pedido, não uma cobrança. Integre um provedor de pagamentos para cobrar; não colete dados de cartão no chat.
- Adicione autenticação/identificação do cliente, rate limiting, validação antiabuso e autorização de pedidos por usuário.
- A criação da solicitação não reserva nem baixa o estoque. Implemente reserva transacional e idempotência antes de aceitar pagamento simultâneo.
- Implemente confirmação humana da aplicação quando os dados do veículo ou do catálogo estiverem incompletos.
- Configure CORS para domínios permitidos e monitore erros, custos e limites da IA.
- Faça a carga inicial por lotes e valide os dados; índices trigram e de categoria ajudam na busca do catálogo de 20 mil ou mais itens.
- Substitua o telefone ilustrativo exibido na interface pelo contato real da loja.
