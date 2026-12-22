-- みるもの v3(2026-12-22): 自分で入れた画像と、みんなの評判の控え
--  ・entame_images : ポスター(kind=poster)と思い出の写真(kind=photo)。縮めた JPEG の data URL
--      poster は Edge Function mirumono の ?img=<id> で URL として出す(進捗管理からも見える)。photo は合言葉が要る
--  ・entame_reviews: 評判のまとめ。Edge Function だけが書く
--  ・entame_media  : 上の2つの入口(合言葉で守る)。entame_api は感想の長さと、公開年・シリーズの保存もれだけ直す
create table if not exists entame_images (
  id uuid primary key default gen_random_uuid(),
  work_id uuid not null references entame_works(id) on delete cascade,
  kind text not null check (kind in ('poster','photo')),
  image text not null check (image like 'data:image/jpeg;base64,%' and length(image) <= 900000),
  created_at timestamptz not null default now()
);
create index if not exists entame_images_work on entame_images(work_id);
create table if not exists entame_reviews (
  work_id uuid primary key references entame_works(id) on delete cascade,
  data jsonb not null,
  fetched_at timestamptz not null default now()
);
alter table entame_images enable row level security;
alter table entame_reviews enable row level security;
revoke all on entame_images, entame_reviews from anon, authenticated;

create or replace function entame_media(p_key text, p_action text, p_args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path to 'public', 'extensions' as $f$
declare v_label text; a jsonb := coalesce(p_args,'{}'); v_id uuid; v_img uuid;
begin
  select label into v_label from jibun_access where token_hash = encode(extensions.digest(coalesce(p_key,''), 'sha256'), 'hex');
  if v_label is null then raise exception 'bad key'; end if;
  v_id := (a->>'work_id')::uuid;
  if not exists (select 1 from entame_works where id = v_id) then raise exception '作品が見つかりません'; end if;
  if p_action = 'get' then
    return jsonb_build_object(
      'photos', coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'image',i.image,'at',i.created_at) order by i.created_at) from entame_images i where i.work_id = v_id and i.kind = 'photo'), '[]'),
      'review', (select r.data || jsonb_build_object('fetched_at', r.fetched_at) from entame_reviews r where r.work_id = v_id));
  end if;
  if v_label ilike 'muse%' then raise exception 'Muse は中継の entame を使ってください'; end if;
  if p_action = 'add' then
    if a->>'kind' = 'photo' and (select count(*) from entame_images where work_id = v_id and kind = 'photo') >= 12 then raise exception '写真は1作品12枚までです'; end if;
    v_img := coalesce(nullif(a->>'id','')::uuid, gen_random_uuid());
    insert into entame_images(id, work_id, kind, image) values (v_img, v_id, a->>'kind', a->>'image') on conflict (id) do nothing;
    return jsonb_build_object('id', v_img);
  elsif p_action = 'del' then
    delete from entame_images where id = (a->>'id')::uuid and work_id = v_id and kind = 'photo';
    return jsonb_build_object('ok', true);
  end if;
  raise exception 'unknown action';
end $f$;
revoke all on function entame_media(text,text,jsonb) from public;
grant execute on function entame_media(text,text,jsonb) to anon, authenticated, service_role;

do $do$
declare d text; n text;
begin
  -- 感想は4000字まで。公開年とシリーズは、直しても保存されていなかったので足す
  d := pg_get_functiondef('entame_api(text,text,jsonb)'::regprocedure);
  n := replace(d, $q$trim(a->>'comment'), 1000)$q$, $q$trim(a->>'comment'), 4000)$q$);
  if position('release_year' in n) = 0 then
    n := replace(n, $q$    if a ? 'poster_url' then$q$, $q$    if nullif(a->>'id','') is not null and (a ? 'release_year' or a ? 'series_group') then
      update entame_works set release_year = case when a ? 'release_year' then nullif(a->>'release_year','')::int else release_year end,
        series_group = case when a ? 'series_group' then nullif(trim(a->>'series_group'),'') else series_group end where id = v_id;
      r := jsonb_set(r, '{work}', (select entame_row(x) from entame_works x where x.id = v_id));
    end if;
    if a ? 'poster_url' then$q$);
  end if;
  if n = d then raise exception 'entame_api が想定と違います'; end if;
  execute n;
  -- 週1の控えの対象に足す
  d := pg_get_functiondef('app_backups_dump_part(text,text,integer)'::regprocedure);
  if position('entame_images' in d) = 0 then
    n := replace(d, $q$'entame_works',$q$, $q$'entame_works','entame_images','entame_reviews',$q$);
    if n = d then raise exception 'app_backups_dump_part が想定と違います'; end if;
    execute n;
  end if;
end $do$;
