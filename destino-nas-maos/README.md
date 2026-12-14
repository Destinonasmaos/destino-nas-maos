# Destino nas Mãos — starter

Primeira base visual em Next.js para `destinonasmaos.app.br`.

## Rodar localmente

1. Instale Node.js LTS.
2. Rode `npm install`.
3. Copie `.env.example` para `.env.local` e preencha apenas as variáveis necessárias quando as integrações forem implementadas.
4. Rode `npm run dev` e abra `http://localhost:3000`.

## Publicar na Vercel

1. Suba este projeto para um repositório Git privado.
2. Importe o repositório em Vercel.
3. Adicione `destinonasmaos.app.br` e, se desejar, `www.destinonasmaos.app.br` nas configurações de Domains.
4. Configure no provedor onde o domínio foi registrado exatamente os registros DNS indicados pela Vercel para o projeto.
5. Adicione as variáveis de ambiente no painel Vercel e faça novo deploy.

## Integrações ainda não ativadas

- Asaas Checkout e Webhook: implementar no servidor, começando pelo Sandbox.
- OpenAI: análise de imagem no servidor após confirmação do pagamento.
- Supabase: criar projeto, executar `supabase/schema.sql`, configurar Storage privado e políticas de acesso.
- Envio seguro de fotos, geração do relatório e link de acesso individual.

O botão de envio desta versão é demonstrativo: não transmite fotos nem cobra pagamentos. Não habilite vendas até concluir as integrações, privacidade, segurança, testes e revisão jurídica.
