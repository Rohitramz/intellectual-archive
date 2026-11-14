-- Clean legacy article titles and replace generic categories with conservative
-- subject classification. This updates metadata only; article bodies and IDs stay intact.
update public.articles
set title = btrim(regexp_replace(regexp_replace(title, '^[[:space:]]*#{1,6}[[:space:]]*', ''), '^[*]{1,3}|[*]{1,3}[[:space:]]*$', '', 'g'))
where title ~ '^[[:space:]]*#{1,6}[[:space:]]*' or title ~ '^[[:space:]]*[*]{1,3}.*[*]{1,3}[[:space:]]*$';

update public.articles
set category = case
  when lower(coalesce(title,'') || ' ' || coalesce(subtitle,'') || ' ' || left(coalesce(content,''), 3000)) ~ '(religion|theolog|faith|mytholog|god|belief system)' then 'Religion & Belief'
  when lower(coalesce(title,'') || ' ' || coalesce(subtitle,'') || ' ' || left(coalesce(content,''), 3000)) ~ '(consciousness|psycholog|human nature|cognition|free will|illusion of choice)' then 'Human Nature'
  when lower(coalesce(title,'') || ' ' || coalesce(subtitle,'') || ' ' || left(coalesce(content,''), 3000)) ~ '(evolution|biology|gene|natural selection|darwin|species)' then 'Evolution & Life'
  when lower(coalesce(title,'') || ' ' || coalesce(subtitle,'') || ' ' || left(coalesce(content,''), 3000)) ~ '(econom|market|incentive|capitalism|trade|money|oil|wealth|price)' then 'Economics'
  when lower(coalesce(title,'') || ' ' || coalesce(subtitle,'') || ' ' || left(coalesce(content,''), 3000)) ~ '(rome|roman|civilisation|civilization|empire|ancient|medieval|history)' then 'Civilisation & History'
  when lower(coalesce(title,'') || ' ' || coalesce(subtitle,'') || ' ' || left(coalesce(content,''), 3000)) ~ '(geopolitic|nation state|international relations|power politics|border)' then 'Geopolitics & Power'
  when lower(coalesce(title,'') || ' ' || coalesce(subtitle,'') || ' ' || left(coalesce(content,''), 3000)) ~ '(language|linguistic|words|communication)' then 'Language & Culture'
  when lower(coalesce(title,'') || ' ' || coalesce(subtitle,'') || ' ' || left(coalesce(content,''), 3000)) ~ '(technology|artificial intelligence|computer|internet|innovation)' then 'Technology & Future'
  when lower(coalesce(title,'') || ' ' || coalesce(subtitle,'') || ' ' || left(coalesce(content,''), 3000)) ~ '(geography|climate|geology|river|mountain|tectonic|earth)' then 'Geography & Earth'
  when lower(coalesce(title,'') || ' ' || coalesce(subtitle,'') || ' ' || left(coalesce(content,''), 3000)) ~ '(science|physics|universe|cosmos|astronomy|quantum|space)' then 'Science & Cosmos'
  else 'Ideas & Philosophy'
end
where category is null or lower(category) in ('uncategorised','uncategorized','');

update public.articles
set topics = array[category]
where topics is null or cardinality(topics) = 0;
