-- Récupération (FACULTATIVE) des parties de « Le facteur » refusées à tort. À exécuter UNE SEULE FOIS, APRÈS mise-a-jour-refus.sql.
-- Les parties du journal (90 derniers jours) refusées pour « plus de colis que le jeu n'en contient » et acceptées par la nouvelle borne
-- sont enregistrées au nom de l'élève (comme parties libres : le journal ne garde pas la séance de classe), puis retirées du journal.
-- Sans danger si lancée deux fois : une partie déjà rendue n'est pas dupliquée.
-- Pour compter d'abord ce qui serait rendu :
--   select count(*) from private.cheat_log l where l.game = 'facteur' and l.reason like 'plus de colis%';

with moved as (
  delete from private.cheat_log l
   where l.game = 'facteur' and l.reason like 'plus de colis%' and l.student_id is not null
     and exists (select 1 from public.students s where s.id = l.student_id)
     and private.run_violation('facteur', (l.values_->>'score')::integer, (l.values_->>'wave')::integer, (l.values_->>'wpm')::numeric,
                               (l.values_->>'acc')::numeric, (l.values_->>'correct')::integer, (l.values_->>'duration')::integer) is null
  returning l.*
)
insert into public.runs (client_id, student_id, class_id, school_id, game, mode, kind, score, wave, wpm, acc, correct, duration, played_at)
select 'rec-' || m.id, m.student_id, s.class_id, s.school_id, 'facteur', coalesce(m.mode, 'standard'), 'game',
       least(10000000, greatest(0, (m.values_->>'score')::integer)), least(999, greatest(0, (m.values_->>'wave')::integer)),
       0, least(100, greatest(0, coalesce((m.values_->>'acc')::numeric, 0))), least(100000, greatest(0, (m.values_->>'correct')::integer)),
       least(7200, greatest(0, (m.values_->>'duration')::integer)), m.at
  from moved m join public.students s on s.id = m.student_id
on conflict (student_id, client_id) do nothing;
