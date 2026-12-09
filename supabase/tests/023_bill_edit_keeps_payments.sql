begin;
select plan(6);

-- editar uma conta fixa vale daqui pra frente: os pagamentos já lançados (deste mês e dos anteriores) não mudam
select tests.create_user('billedit@test.com', 'Edit') as u \gset
select tests.login_as(:'u');
insert into public.accounts (id, name, opening_balance) values ('11111111-1111-4111-8111-000000000020', 'Conta', 1000);
insert into public.accounts (id, name, opening_balance) values ('11111111-1111-4111-8111-000000000021', 'Outra', 0);
insert into public.bills (id, name, amount, due_day, category, source_type, source_id)
  values ('33333333-3333-4333-8333-000000000020', 'Academia', 80, 15, 'Lazer', 'account', '11111111-1111-4111-8111-000000000020');
-- pagamento do mês passado (já virou lançamento comum) e o deste mês, pela conta fixa
insert into public.transactions (title, category, amount, date, source_type, source_id)
  values ('Academia', 'Lazer', -80, (date_trunc('month', public.kash_today()) - interval '15 days')::date, 'account', '11111111-1111-4111-8111-000000000020');
select public.pay_bill('33333333-3333-4333-8333-000000000020') as paid_tx \gset

update public.bills set name = 'Crossfit', amount = 120, due_day = 5, category = 'Outros', source_id = '11111111-1111-4111-8111-000000000021'
  where id = '33333333-3333-4333-8333-000000000020';

select is((select count(*) from public.transactions where title = 'Academia' and amount = -80 and category = 'Lazer'), 2::bigint, 'os dois pagamentos continuam com nome, valor e categoria de quando foram lançados');
select is((select count(*) from public.transactions where title = 'Crossfit'), 0::bigint, 'nenhum lançamento com o nome novo');
select is((select source_id from public.transactions where id = :'paid_tx'), '11111111-1111-4111-8111-000000000020'::uuid, 'o pagamento deste mês fica na conta em que saiu');
select is((select balance from public.account_balances where account_id = '11111111-1111-4111-8111-000000000020'), 840::numeric, 'saldo da conta não muda com a edição');
select is((select paid_tx_id from public.bills where id = '33333333-3333-4333-8333-000000000020'), :'paid_tx'::uuid, 'continua paga, ligada ao mesmo lançamento');
select is((select amount from public.bills where id = '33333333-3333-4333-8333-000000000020'), 120::numeric, 'a conta fixa tem o valor novo (vale para os próximos meses)');

select * from finish();
rollback;
