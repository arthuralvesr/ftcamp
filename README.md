# Campeonato

O Cronograma prioriza jogos ao vivo, depois os próximos e os encerrados. Os cartões de quadra indicam Livre agora apenas quando não há partida iniciada naquela quadra; também funcionam como filtro. As conexões do chaveamento usam cotovelos locais e vãos entre cartões, sem um trilho comum no topo.

Em Partidas, use Iniciar para registrar o início real. O botão muda para Encerrar e abre um modal para revisar o placar ou escolher só a vencedora; o resultado final é gravado apenas ao Confirmar; os botões −1/+1 atualizam o placar ao vivo automaticamente. Desistência também pede a identificação da dupla e confirmação antes de eliminar alguém.

O desenho do chaveamento inclui confrontos previstos com referências aos jogos de origem. A coluna seguinte de cada rodada mostra a repescagem: perdedora do Jogo 1 × perdedora do Jogo 2, seguindo a ordem das partidas. Quando houver quantidade ímpar, o BYE continua priorizando quem recebeu menos classificações automáticas e a simulação pode mudar.

No celular, o portal público usa navegação inferior com Visão geral, Chaveamento e Cronograma; a administração é acessada diretamente por `/admin`. Depois do sorteio inicial, a rodada seguinte intercala vencedoras da chave principal e da repescagem na ordem dos jogos (Jogo 1 × Repescagem 1). BYEs, desistências e decisões manuais podem alterar a previsão; nesses casos ela é sinalizada como provisória.

Resultados são lançados somente em Partidas: placar final, vitória de A/B sem placar ou desistência. O Chaveamento é apenas visual. O agendamento automático usa quadras com prioridade Principal para a chave principal e prioriza a quadra 3 para repescagens, usando automaticamente outras quadras quando anteciparem a partida; em Partidas, Quadra e horário permite qualquer troca manual. O padrão é principal nas quadras 1/2 e repescagem na 3.

Partidas prioriza jogos em andamento, depois os próximos por rodada (principal e repescagem juntas), e recolhe os encerrados. O sistema usa somente tema claro. No Cronograma, o filtro é por quadra e a listagem reúne as duas categorias.

Em Jogadores, marque as categorias de cada inscrição. A formação manual e o sorteio de duplas usam apenas os inscritos na categoria selecionada. As listas iniciais enviadas para este campeonato são reconhecidas pelo nome e as inscrições são gravadas no Supabase no próximo salvamento, sem duplicar os jogadores.

Para executar: `npm install` e `npm run dev`. Portal público em `/` e administração em `/admin`. Para produção: `npm run build` e `npm start`. Simulação básica: `npx tsx scripts/simulate.ts`.

O padrão é 20 minutos por partida e 20 de descanso. Quando restarem cinco duplas (ou três após exceções), a fase fica bloqueada: escolha os quatro semifinalistas (ou dois finalistas) em Partidas. Horários futuros são estimativas; horários fixados manualmente são preservados e podem exigir ajuste após atrasos.

Sem configuração do Supabase, a aplicação abre uma demonstração editável em memória; os dados desaparecem ao recarregar a página.

## Supabase

Crie um projeto Supabase e aplique `supabase/migrations/20261214000000_tournament.sql` no editor SQL ou com `supabase db push`. Copie `.env.example` para `.env.local` e preencha a URL do projeto e a chave pública anon. Nunca coloque a service role no navegador ou em variáveis `NEXT_PUBLIC`.

Desative **Allow new users to sign up** nas configurações de autenticação. Crie um usuário de email e senha no painel Authentication e, no editor SQL, conceda acesso administrativo usando o UUID desse usuário:

```sql
insert into public.admins (user_id) values ('UUID-DO-USUARIO');
```

A leitura é pública; somente usuários listados em `admins` podem salvar por meio da função transacional. O primeiro administrador pode salvar o estado inicial. Alterações simultâneas são rejeitadas por revisão; recarregue antes de tentar novamente. Realtime acompanha alterações no campeonato.

Para implantar na Vercel, configure `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` nas variáveis do projeto e publique a aplicação Next.js. Configure também as URLs de autenticação permitidas no Supabase para o domínio implantado.
