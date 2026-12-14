-- DISPOSABLE DB RESEARCH ONLY. NOT A MIGRATION, NOT A SECURITY APPROVAL.
-- This is read-only metadata inventory for known draft objects. It must not be
-- run against production/Supabase as part of this experiment. Read results as
-- observations at one transaction snapshot, not a cutover or complete audit.
-- Role list and target relations are intentionally explicit: missing roles and
-- relations are absent, NOT safe. Inspect wrappers, triggers, views, owners,
-- all schemas, membership/SET ROLE, RLS, direct DB clients and in-flight work
-- separately. Function source/dynamic SQL and non-Postgres paths are omitted.
begin isolation level repeatable read read only;
-- Record role capabilities and membership; USAGE and MEMBER do not prove the
-- exact session's SET ROLE or authorization behavior for all PG versions.
with roles as (select oid,rolname,rolsuper,rolinherit,rolcreaterole,rolbypassrls from pg_catalog.pg_roles where rolname in ('anon','authenticated','service_role'))
select r.rolname,r.rolsuper,r.rolinherit,r.rolcreaterole,r.rolbypassrls,
       m.rolname as member_of,pg_catalog.pg_has_role(r.oid,m.oid,'USAGE') as privileges_immediately_available,
       pg_catalog.pg_has_role(r.oid,m.oid,'MEMBER') as is_member
from roles r cross join pg_catalog.pg_roles m
where r.oid<>m.oid and pg_catalog.pg_has_role(r.oid,m.oid,'MEMBER')
union all
select r.rolname,r.rolsuper,r.rolinherit,r.rolcreaterole,r.rolbypassrls,null::name,null::boolean,null::boolean from roles r
order by 1,6 nulls first;
-- Include table-only privileges such as DELETE and TRUNCATE separately.
with roles as (select oid,rolname from pg_catalog.pg_roles where rolname in ('anon','authenticated','service_role')),
targets as (select c.oid,n.nspname,c.relname from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname in ('game9k_hub_reviews_draft','game9k_hub_review_slots_draft','game9k_hub_review_receipts_draft','game9k_hub_review_bound_ops_draft') and c.relkind in ('r','p'))
select r.rolname,t.nspname,t.relname,p.privilege,pg_catalog.has_table_privilege(r.oid,t.oid,p.privilege) as table_allowed
from roles r cross join targets t cross join (values ('SELECT'),('INSERT'),('UPDATE'),('DELETE'),('TRUNCATE'),('REFERENCES'),('TRIGGER')) p(privilege)
order by 1,2,3,4;
-- Report effective table AND column privileges, including those inherited or
-- granted to PUBLIC. RLS may block an otherwise granted direct operation.
with roles as (select oid,rolname from pg_catalog.pg_roles where rolname in ('anon','authenticated','service_role')),
targets as (select c.oid,n.nspname,c.relname,c.relrowsecurity,c.relforcerowsecurity,pg_catalog.pg_get_userbyid(c.relowner) owner from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname in ('game9k_hub_reviews_draft','game9k_hub_review_slots_draft','game9k_hub_review_receipts_draft','game9k_hub_review_bound_ops_draft') and c.relkind in ('r','p'))
select r.rolname,t.nspname,t.relname,t.owner,t.relrowsecurity,t.relforcerowsecurity,a.attname,p.privilege,
       pg_catalog.has_table_privilege(r.oid,t.oid,p.privilege) as table_allowed,
       pg_catalog.has_column_privilege(r.oid,t.oid,a.attnum,p.privilege) as column_allowed
from roles r cross join targets t join pg_catalog.pg_attribute a on a.attrelid=t.oid and a.attnum>0 and not a.attisdropped
cross join (values ('SELECT'),('INSERT'),('UPDATE'),('REFERENCES')) p(privilege)
order by 1,2,3,7,8;
-- All non-system schemas, not only gamehub-named functions: a wrapper can
-- have any name. Execution rights alone do not reveal whether it can write.
with roles as (select oid,rolname from pg_catalog.pg_roles where rolname in ('anon','authenticated','service_role'))
select r.rolname,n.nspname,p.oid::regprocedure::text as signature,pg_catalog.pg_get_userbyid(p.proowner) as owner,
       p.prosecdef as security_definer,l.lanname as language,
       pg_catalog.has_schema_privilege(r.oid,n.oid,'USAGE') as schema_usage,
       pg_catalog.has_function_privilege(r.oid,p.oid,'EXECUTE') as execute_allowed
from roles r cross join pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace join pg_catalog.pg_language l on l.oid=p.prolang
where n.nspname not in ('pg_catalog','information_schema') and n.nspname not like 'pg\_%' escape '\'
order by 1,2,3;
commit;
