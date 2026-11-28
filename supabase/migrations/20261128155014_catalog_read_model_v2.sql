-- Purpose:
--   Persist the public catalog card projection so storefront reads do not
--   recalculate variant flags, preferred images and preferred variants for
--   every visitor. The table remains a derived read model; source tables are
--   the system of record.
--
-- Rollback:
--   Drop the triggers below, then drop the private trigger functions and
--   public.catalog_product_cards_v2. The existing catalog_product_cards view
--   remains untouched and is the compatibility fallback.

create table public.catalog_product_cards_v2 as
select *
from public.catalog_product_cards
with no data;

alter table public.catalog_product_cards_v2
  add primary key (id),
  add column search_document tsvector;

create index catalog_product_cards_v2_search_idx
  on public.catalog_product_cards_v2 using gin (search_document);

create index catalog_product_cards_v2_name_cursor_idx
  on public.catalog_product_cards_v2 (name, id)
  where has_visible_variant = true;

create index catalog_product_cards_v2_created_cursor_idx
  on public.catalog_product_cards_v2 (created_at desc, id desc)
  where has_visible_variant = true;

create index catalog_product_cards_v2_price_cursor_idx
  on public.catalog_product_cards_v2 (sale_price, id)
  where has_visible_variant = true and sale_price is not null;

create index catalog_product_cards_v2_franchise_name_idx
  on public.catalog_product_cards_v2 (franchise_slug, name, id)
  where has_visible_variant = true;

create index catalog_product_cards_v2_supplier_name_idx
  on public.catalog_product_cards_v2 (supplier_slug, name, id)
  where has_visible_variant = true;

create index catalog_product_cards_v2_category_name_idx
  on public.catalog_product_cards_v2 (category_name, subcategory_name, name, id)
  where has_visible_variant = true;

create index catalog_product_cards_v2_ready_name_idx
  on public.catalog_product_cards_v2 (name, id)
  where has_visible_variant = true and has_ready_variant = true;

create index catalog_product_cards_v2_preorder_name_idx
  on public.catalog_product_cards_v2 (name, id)
  where has_visible_variant = true and has_preorder_variant = true;

create index catalog_product_cards_v2_special_name_idx
  on public.catalog_product_cards_v2 (name, id)
  where has_visible_variant = true and has_special_variant = true;

alter table public.catalog_product_cards_v2 enable row level security;

create policy catalog_product_cards_v2_public_read
on public.catalog_product_cards_v2
for select
to anon, authenticated
using (true);

revoke all on table public.catalog_product_cards_v2 from public, anon, authenticated;
grant select on table public.catalog_product_cards_v2 to anon, authenticated;
grant select, insert, update, delete on table public.catalog_product_cards_v2 to service_role;

create or replace function private.sync_catalog_product_card_v2(p_product_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, private
as $$
begin
  delete from public.catalog_product_cards_v2
  where id = p_product_id;

  insert into public.catalog_product_cards_v2 (
    id,
    name,
    slug,
    franchise_id,
    supplier_id,
    funko_number,
    category_name,
    subcategory_name,
    main_image_url,
    status,
    created_at,
    franchise_name,
    franchise_slug,
    supplier_name,
    supplier_slug,
    gallery_image_url,
    variant_id,
    sku,
    condition,
    type,
    special_label,
    special_tags,
    source,
    sale_price,
    market_price,
    variant_status,
    has_visible_variant,
    has_ready_variant,
    has_order_variant,
    has_preorder_variant,
    has_special_variant,
    product_type,
    search_document
  )
  select
    id,
    name,
    slug,
    franchise_id,
    supplier_id,
    funko_number,
    category_name,
    subcategory_name,
    main_image_url,
    status,
    created_at,
    franchise_name,
    franchise_slug,
    supplier_name,
    supplier_slug,
    gallery_image_url,
    variant_id,
    sku,
    condition,
    type,
    special_label,
    special_tags,
    source,
    sale_price,
    market_price,
    variant_status,
    has_visible_variant,
    has_ready_variant,
    has_order_variant,
    has_preorder_variant,
    has_special_variant,
    product_type,
    to_tsvector(
      'simple'::regconfig,
      coalesce(name, '') || ' ' ||
      coalesce(slug, '') || ' ' ||
      coalesce(funko_number, '') || ' ' ||
      coalesce(category_name, '') || ' ' ||
      coalesce(subcategory_name, '') || ' ' ||
      coalesce(franchise_name, '') || ' ' ||
      coalesce(supplier_name, '') || ' ' ||
      coalesce(sku, '') || ' ' ||
      coalesce(special_label, '') || ' ' ||
      array_to_string(coalesce(special_tags, '{}'::text[]), ' ')
    )
  from public.catalog_product_cards
  where id = p_product_id;
end;
$$;

revoke all on function private.sync_catalog_product_card_v2(uuid) from public, anon, authenticated;

create or replace function private.sync_catalog_product_card_v2_from_product()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, private
as $$
begin
  perform private.sync_catalog_product_card_v2(coalesce(new.id, old.id));
  return null;
end;
$$;

create or replace function private.sync_catalog_product_card_v2_from_child()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, private
as $$
begin
  if tg_op = 'UPDATE' and old.product_id is distinct from new.product_id then
    perform private.sync_catalog_product_card_v2(old.product_id);
  end if;

  perform private.sync_catalog_product_card_v2(coalesce(new.product_id, old.product_id));
  return null;
end;
$$;

create or replace function private.sync_catalog_product_card_v2_from_franchise()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, private
as $$
declare
  product record;
begin
  for product in
    select id from public.products where franchise_id = coalesce(new.id, old.id)
  loop
    perform private.sync_catalog_product_card_v2(product.id);
  end loop;

  return null;
end;
$$;

create or replace function private.sync_catalog_product_card_v2_from_supplier()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, private
as $$
declare
  product record;
begin
  for product in
    select id from public.products where supplier_id = coalesce(new.id, old.id)
  loop
    perform private.sync_catalog_product_card_v2(product.id);
  end loop;

  return null;
end;
$$;

revoke all on function private.sync_catalog_product_card_v2_from_product() from public, anon, authenticated;
revoke all on function private.sync_catalog_product_card_v2_from_child() from public, anon, authenticated;
revoke all on function private.sync_catalog_product_card_v2_from_franchise() from public, anon, authenticated;
revoke all on function private.sync_catalog_product_card_v2_from_supplier() from public, anon, authenticated;

create trigger sync_catalog_product_card_v2_products
after insert or update or delete on public.products
for each row execute function private.sync_catalog_product_card_v2_from_product();

create trigger sync_catalog_product_card_v2_variants
after insert or update or delete on public.product_variants
for each row execute function private.sync_catalog_product_card_v2_from_child();

create trigger sync_catalog_product_card_v2_images
after insert or update or delete on public.product_images
for each row execute function private.sync_catalog_product_card_v2_from_child();

create trigger sync_catalog_product_card_v2_rare_collectibles
after insert or update or delete on public.rare_collectibles
for each row execute function private.sync_catalog_product_card_v2_from_child();

create trigger sync_catalog_product_card_v2_franchises
after update or delete on public.franchises
for each row execute function private.sync_catalog_product_card_v2_from_franchise();

create trigger sync_catalog_product_card_v2_suppliers
after update or delete on public.suppliers
for each row execute function private.sync_catalog_product_card_v2_from_supplier();

insert into public.catalog_product_cards_v2 (
  id,
  name,
  slug,
  franchise_id,
  supplier_id,
  funko_number,
  category_name,
  subcategory_name,
  main_image_url,
  status,
  created_at,
  franchise_name,
  franchise_slug,
  supplier_name,
  supplier_slug,
  gallery_image_url,
  variant_id,
  sku,
  condition,
  type,
  special_label,
  special_tags,
  source,
  sale_price,
  market_price,
  variant_status,
  has_visible_variant,
  has_ready_variant,
  has_order_variant,
  has_preorder_variant,
  has_special_variant,
  product_type,
  search_document
)
select
  id,
  name,
  slug,
  franchise_id,
  supplier_id,
  funko_number,
  category_name,
  subcategory_name,
  main_image_url,
  status,
  created_at,
  franchise_name,
  franchise_slug,
  supplier_name,
  supplier_slug,
  gallery_image_url,
  variant_id,
  sku,
  condition,
  type,
  special_label,
  special_tags,
  source,
  sale_price,
  market_price,
  variant_status,
  has_visible_variant,
  has_ready_variant,
  has_order_variant,
  has_preorder_variant,
  has_special_variant,
  product_type,
  to_tsvector(
    'simple'::regconfig,
    coalesce(name, '') || ' ' ||
    coalesce(slug, '') || ' ' ||
    coalesce(funko_number, '') || ' ' ||
    coalesce(category_name, '') || ' ' ||
    coalesce(subcategory_name, '') || ' ' ||
    coalesce(franchise_name, '') || ' ' ||
    coalesce(supplier_name, '') || ' ' ||
    coalesce(sku, '') || ' ' ||
    coalesce(special_label, '') || ' ' ||
    array_to_string(coalesce(special_tags, '{}'::text[]), ' ')
  )
from public.catalog_product_cards;

analyze public.catalog_product_cards_v2;
