-- Atelier — détail des erreurs de la classe (espace enseignant)
-- À lancer dans Supabase → SQL Editor ; sans danger si relancé.
--
-- public.class_wrong_items : les calculs, mots et phrases PRÉCIS que la classe rate, avec la mauvaise réponse choisie.
-- Différence avec class_items : pas de minimum de 10 questions posées (un calcul précis est rarement posé 10 fois),
-- mais il faut au moins 2 erreurs ET au moins 2 élèves différents qui se sont trompés : jamais le détail d'un seul élève.

create or replace function public.class_wrong_items(p_class uuid) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v_c public.classes%rowtype;
begin
  select * into v_c from public.classes where id = p_class;
  if not found then raise exception 'forbidden' using errcode = '42501'; end if;
  perform private.assert_reader(v_c.school_id);
  return coalesce((
    select jsonb_agg(to_jsonb(t) order by t.wrong desc, t.players desc)
    from (
      select i.game, i.kind, i.item, max(i.label) as label,
             count(distinct i.student_id) filter (where i.wrong > 0)::integer as players,
             sum(i.shown)::integer as shown,
             sum(i.wrong)::integer as wrong,
             round(100.0 * sum(i.wrong) / greatest(sum(i.shown), 1), 1) as err,
             coalesce((
               select jsonb_object_agg(p.k, p.n)
               from (
                 select x.key as k, sum(x.value::integer)::integer as n
                 from public.student_items i2
                 join public.students s2 on s2.id = i2.student_id
                 cross join lateral jsonb_each_text(i2.picks) x
                 where s2.class_id = p_class and i2.game = i.game and i2.kind = i.kind and i2.item = i.item
                 group by x.key
                 order by sum(x.value::integer) desc, x.key
                 limit 3
               ) p), '{}'::jsonb) as picks
      from public.student_items i
      join public.students s on s.id = i.student_id
      where s.class_id = p_class and i.kind = 'item'
      group by i.game, i.kind, i.item
      having sum(i.wrong) >= 2 and count(distinct i.student_id) filter (where i.wrong > 0) >= 2
      order by sum(i.wrong) desc
      limit 80
    ) t), '[]'::jsonb);
end $$;

revoke all on function public.class_wrong_items(uuid) from public, anon;
grant execute on function public.class_wrong_items(uuid) to authenticated;
