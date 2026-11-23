insert into public.products
  (brand_id, product_name, slug, description, is_active)
select brand_id, 'Samsung Galaxy S25 FE 5G',
       'samsung-galaxy-s25-fe-5g',
       'Premium Samsung smartphone', true
from public.brands
where slug = 'samsung'
on conflict (slug) do update
set brand_id = excluded.brand_id,
    product_name = excluded.product_name,
    description = excluded.description,
    is_active = excluded.is_active,
    updated_at = now();

insert into public.products
  (brand_id, product_name, slug, description, is_active)
select brand_id, 'Apple iPhone 15',
       'apple-iphone-15',
       'Apple iPhone with advanced camera', true
from public.brands
where slug = 'apple'
on conflict (slug) do update
set brand_id = excluded.brand_id,
    product_name = excluded.product_name,
    description = excluded.description,
    is_active = excluded.is_active,
    updated_at = now();

insert into public.products
  (brand_id, product_name, slug, description, is_active)
select brand_id, 'OnePlus 13R',
       'oneplus-13r',
       'Fast and smooth performance', true
from public.brands
where slug = 'oneplus'
on conflict (slug) do update
set brand_id = excluded.brand_id,
    product_name = excluded.product_name,
    description = excluded.description,
    is_active = excluded.is_active,
    updated_at = now();

insert into public.product_variants
  (product_id, sku, ram_gb, storage_gb, color, price, mrp_price,
   stock_quantity, image_url, is_active)
select product_id, 'SAM-S25FE-128-8-BLUE', 8, 128, 'Navy',
       35000, 43999, 25, '/phone-placeholder.svg', true
from public.products
where slug = 'samsung-galaxy-s25-fe-5g'
on conflict (sku) do update
set product_id = excluded.product_id,
    ram_gb = excluded.ram_gb,
    storage_gb = excluded.storage_gb,
    color = excluded.color,
    price = excluded.price,
    mrp_price = excluded.mrp_price,
    stock_quantity = excluded.stock_quantity,
    image_url = excluded.image_url,
    is_active = excluded.is_active,
    updated_at = now();

insert into public.product_variants
  (product_id, sku, ram_gb, storage_gb, color, price, mrp_price,
   stock_quantity, image_url, is_active)
select product_id, 'APL-IP15-128-8-BLACK', 8, 128, 'Black',
       64999, 69999, 18, '/phone-placeholder.svg', true
from public.products
where slug = 'apple-iphone-15'
on conflict (sku) do update
set product_id = excluded.product_id,
    ram_gb = excluded.ram_gb,
    storage_gb = excluded.storage_gb,
    color = excluded.color,
    price = excluded.price,
    mrp_price = excluded.mrp_price,
    stock_quantity = excluded.stock_quantity,
    image_url = excluded.image_url,
    is_active = excluded.is_active,
    updated_at = now();

insert into public.product_variants
  (product_id, sku, ram_gb, storage_gb, color, price, mrp_price,
   stock_quantity, image_url, is_active)
select product_id, 'ONE-13R-256-12-GREY', 12, 256, 'Grey',
       42999, 47999, 20, '/phone-placeholder.svg', true
from public.products
where slug = 'oneplus-13r'
on conflict (sku) do update
set product_id = excluded.product_id,
    ram_gb = excluded.ram_gb,
    storage_gb = excluded.storage_gb,
    color = excluded.color,
    price = excluded.price,
    mrp_price = excluded.mrp_price,
    stock_quantity = excluded.stock_quantity,
    image_url = excluded.image_url,
    is_active = excluded.is_active,
    updated_at = now();
