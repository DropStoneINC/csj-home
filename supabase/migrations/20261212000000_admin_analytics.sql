-- 匿名端末ごとの利用頻度を管理画面で確認するための集計。
-- 生の client_id は返さず、安定した匿名ラベルだけを返す。

create or replace function public.admin_usage_analytics(since_days int default 30)
returns jsonb
language sql stable set search_path = '' as $$
  with params as (
    select least(greatest(since_days, 7), 365) as days
  ), scoped as (
    select e.id, e.client_id, e.created_at, e.type,
           (e.created_at at time zone 'Asia/Tokyo')::date as local_day
    from public.events e, params p
    where e.created_at >= (((now() at time zone 'Asia/Tokyo')::date - (p.days - 1))::timestamp at time zone 'Asia/Tokyo')
      and e.created_at < (((now() at time zone 'Asia/Tokyo')::date + 1)::timestamp at time zone 'Asia/Tokyo')
  ), per_user as (
    select client_id,
           max(created_at) as last_seen,
           count(distinct local_day)::int as active_days,
           count(*)::int as events,
           count(*) filter (where type = 'answer')::int as answers,
           count(*) filter (where type = 'session')::int as sessions,
           count(*) filter (where type = 'ai_ask')::int as ai_asks
    from scoped
    group by client_id
  ), totals as (
    select count(*)::int as active_users,
           count(*) filter (where active_days >= 2)::int as returning_users,
           count(*) filter (where active_days >= 4)::int as frequent_users,
           coalesce(sum(events), 0)::int as total_events,
           coalesce(sum(answers), 0)::int as total_answers,
           coalesce(avg(active_days), 0)::numeric as average_active_days
    from per_user
  ), bucket_defs(key, label, sort) as (
    values ('once', '1日だけ', 1), ('light', '2〜3日', 2), ('regular', '4〜7日', 3), ('core', '8日以上', 4)
  ), buckets as (
    select case
             when active_days = 1 then 'once'
             when active_days <= 3 then 'light'
             when active_days <= 7 then 'regular'
             else 'core'
           end as key,
           count(*)::int as users
    from per_user
    group by 1
  ), frequency_json as (
    select jsonb_agg(
      jsonb_build_object('key', d.key, 'label', d.label, 'users', coalesce(b.users, 0))
      order by d.sort
    ) as value
    from bucket_defs d
    left join buckets b on b.key = d.key
  ), calendar as (
    select generate_series(
      (now() at time zone 'Asia/Tokyo')::date - ((select days from params) - 1),
      (now() at time zone 'Asia/Tokyo')::date,
      interval '1 day'
    )::date as day
  ), daily as (
    select c.day,
           count(distinct s.client_id)::int as users,
           count(s.id)::int as events
    from calendar c
    left join scoped s on s.local_day = c.day
    group by c.day
    order by c.day
  ), daily_json as (
    select jsonb_agg(jsonb_build_object('day', day, 'users', users, 'events', events) order by day) as value
    from daily
  ), top_users as (
    select '匿名 ' || upper(substr(md5(client_id), 1, 8)) as user_label,
           last_seen,
           active_days,
           events,
           answers,
           sessions,
           ai_asks
    from per_user
    order by active_days desc, events desc, last_seen desc
    limit 100
  ), users_json as (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'user_label', user_label,
          'last_seen', last_seen,
          'active_days', active_days,
          'events', events,
          'answers', answers,
          'sessions', sessions,
          'ai_asks', ai_asks
        ) order by active_days desc, events desc, last_seen desc
      ),
      '[]'::jsonb
    ) as value
    from top_users
  )
  select jsonb_build_object(
    'summary', jsonb_build_object(
      'active_users', t.active_users,
      'returning_users', t.returning_users,
      'frequent_users', t.frequent_users,
      'returning_rate', case when t.active_users = 0 then 0 else round(t.returning_users::numeric / t.active_users, 4) end,
      'events_per_user', case when t.active_users = 0 then 0 else round(t.total_events::numeric / t.active_users, 1) end,
      'answers_per_user', case when t.active_users = 0 then 0 else round(t.total_answers::numeric / t.active_users, 1) end,
      'average_active_days', round(t.average_active_days, 1)
    ),
    'frequency', coalesce(f.value, '[]'::jsonb),
    'daily', coalesce(d.value, '[]'::jsonb),
    'users', u.value
  )
  from totals t
  cross join frequency_json f
  cross join daily_json d
  cross join users_json u;
$$;

revoke all on function public.admin_usage_analytics(int) from public, anon;
grant execute on function public.admin_usage_analytics(int) to authenticated;
