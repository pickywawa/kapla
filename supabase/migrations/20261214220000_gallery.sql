begin;
-- Only the four RPC wrappers in public are exposed through the Data API.
create schema if not exists kapla;
revoke all on schema kapla from public, anon, authenticated;
grant usage on schema kapla to anon, authenticated;

create table kapla.designs (
 id text primary key default gen_random_uuid()::text,
 creator uuid references auth.users(id) on delete cascade,
 title text, nickname text, board integer[], pieces jsonb,
 published timestamptz not null default now(),
 preset smallint unique,
 constraint valid_kind check (
  (preset is not null and creator is null and pieces is null)
  or (preset is null and creator is not null and pieces is not null and title is not null and board is not null))
);
insert into kapla.designs(id,preset) values
 ('notre-dame',1),('pagode',2),('arenes',3),('aqueduc',4),('spirale',5),('chateau',6);
create index designs_by_creator on kapla.designs (creator,published desc);
create index designs_recent on kapla.designs (published desc);
create table kapla.hearts (
 design text not null references kapla.designs(id) on delete cascade,
 voter uuid not null references auth.users(id) on delete cascade,
 primary key (design,voter)
);
create table kapla.quotas (
 actor uuid primary key references auth.users(id) on delete cascade,
 window_start timestamptz not null, posts integer not null
);
alter table kapla.designs enable row level security;
alter table kapla.hearts enable row level security;
alter table kapla.quotas enable row level security;
revoke all on all tables in schema kapla from public, anon, authenticated;

create function kapla.browse(category text, page_index integer)
returns jsonb language sql stable security definer set search_path = '' as $$
 with ranked as (
  select d.id,d.published,d.preset,h.total,h.liked,
         coalesce(d.creator=(select auth.uid()),false) mine
  from kapla.designs d
  cross join lateral (
   select count(*) total,coalesce(bool_or(voter=(select auth.uid())),false) liked
   from kapla.hearts where design=d.id
  ) h
  where category='popular' or (category='recent' and d.preset is null)
     or (category='official' and d.preset is not null)
     or (category='mine' and d.creator=(select auth.uid()))
 ), sorted as (
  select *,row_number() over(order by
    case when category='popular' then total end desc,
    preset asc nulls first,published desc,id) as pos from ranked
 ), batch as (
  select * from sorted order by pos limit 6 offset (greatest(0,least(100000,page_index))*6)
 )
 select jsonb_build_object('total',(select count(*) from ranked),'items',
  coalesce((select jsonb_agg(jsonb_build_object(
   'id',d.id,'title',d.title,'nickname',d.nickname,'board',d.board,'pieces',d.pieces,
   'likes',b.total,'liked',b.liked,'mine',b.mine,'official',d.preset is not null
  ) order by b.pos) from batch b join kapla.designs d using(id)),'[]'::jsonb))
$$;

create function kapla.publish(model_title text, author_name text, dimensions integer[], blocks jsonb)
returns text language plpgsql security definer set search_path = '' as $$
declare
 actor_id uuid := auth.uid();
 new_id text;
 tally integer;
 b jsonb;
 norm double precision;
begin
 if actor_id is null then raise exception 'login_required'; end if;
 model_title:=btrim(model_title);
 author_name:=nullif(btrim(author_name),'');
 if model_title is null or char_length(model_title) not between 1 and 54
    or char_length(author_name)>24 or concat(model_title,author_name) ~ '[[:cntrl:]<>]' then
   raise exception 'invalid_text';
 end if;
 if dimensions is null or array_ndims(dimensions)<>1 or cardinality(dimensions)<>2
   or dimensions[1] is null or dimensions[2] is null
   or not (dimensions[1] between 12 and 10000 and dimensions[2] between 12 and 10000)
   or blocks is null or jsonb_typeof(blocks)<>'array'
   or jsonb_array_length(blocks) not between 1 and 5000 or octet_length(blocks::text)>750000 then
   raise exception 'invalid_plan';
 end if;
 -- A failed transaction does not use a slot. Deleting a post does not reset the quota.
 insert into kapla.quotas as q values(actor_id,now(),1)
 on conflict (actor) do update set
  posts=case when q.window_start<=now()-interval '1 hour' then 1 else q.posts+1 end,
  window_start=case when q.window_start<=now()-interval '1 hour' then now() else q.window_start end
 returning posts into tally;
 if tally>10 then raise exception 'post_limit'; end if;
 for b in select value from jsonb_array_elements(blocks) loop
   if jsonb_typeof(b)<>'array' or jsonb_array_length(b)<>8
     or exists (select from jsonb_array_elements(b) v where jsonb_typeof(v)<>'number') then
     raise exception 'invalid_block';
   end if;
   if abs((b->>0)::float8)>dimensions[1]/1.56+8 or abs((b->>2)::float8)>dimensions[2]/1.56+8
      or (b->>1)::float8 not between 0 and 10000 or b->>7 !~ '^[0-5]$' then
     raise exception 'invalid_block';
   end if;
   norm:=(b->>3)::float8^2+(b->>4)::float8^2+(b->>5)::float8^2+(b->>6)::float8^2;
   if norm not between 0.999 and 1.001 then raise exception 'invalid_rotation'; end if;
 end loop;
 -- Bound local density before accepting an untrusted simulation.
 if exists (select 1 from jsonb_array_elements(blocks) b1
      group by floor((b1->>0)::float8/3),floor((b1->>1)::float8/3),floor((b1->>2)::float8/3)
      having count(*)>16) then raise exception 'invalid_density'; end if;
 insert into kapla.designs(creator,title,nickname,board,pieces)
 values(actor_id,model_title,author_name,dimensions,blocks) returning id into new_id;
 return new_id;
end $$;

create function kapla.vote(target text, wanted boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare actor_id uuid:=auth.uid();
begin
 if actor_id is null then raise exception 'login_required'; end if;
 perform 1 from kapla.designs where id=target for update;
 if not found then raise exception 'model_missing'; end if;
 if wanted then
  insert into kapla.hearts(design,voter) values(target,actor_id) on conflict do nothing;
 else
  delete from kapla.hearts where design=target and voter=actor_id;
 end if;
 return jsonb_build_object('likes',(select count(*) from kapla.hearts where design=target),'liked',wanted);
end $$;

create function kapla.withdraw(target text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
 delete from kapla.designs where id=target and creator=auth.uid() and preset is null;
 return found;
end $$;

create function public.kapla_gallery(category text default 'popular',page_index integer default 0)
 returns jsonb language sql stable security invoker set search_path = ''
 as $$ select kapla.browse(category,page_index) $$;
create function public.kapla_publish(model_title text,author_name text,dimensions integer[],blocks jsonb)
 returns text language sql security invoker set search_path = ''
 as $$ select kapla.publish(model_title,author_name,dimensions,blocks) $$;
create function public.kapla_heart(target text,wanted boolean)
 returns jsonb language sql security invoker set search_path = ''
 as $$ select kapla.vote(target,wanted) $$;
create function public.kapla_withdraw(target text)
 returns boolean language sql security invoker set search_path = ''
 as $$ select kapla.withdraw(target) $$;

revoke execute on all functions in schema kapla from public,anon,authenticated;
revoke execute on function public.kapla_gallery,public.kapla_publish,public.kapla_heart,public.kapla_withdraw from public,anon,authenticated;
grant execute on function kapla.browse,public.kapla_gallery to anon,authenticated;
grant execute on function kapla.publish,kapla.vote,kapla.withdraw,public.kapla_publish,public.kapla_heart,public.kapla_withdraw to authenticated;
notify pgrst,'reload schema';
commit;
