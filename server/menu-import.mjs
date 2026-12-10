import catalog from '../data/thaiyen-menu-2026-11-20.json' with {type:'json'};
import { validateProduct, seedProducts } from './domain.mjs';
export const thaiyenCatalog = catalog;
export async function importThaiyenMenu(db) {
  const time = new Date().toISOString();
  const queries = catalog.products.map((entry) => {
    const p = validateProduct(entry);
    return db.prepare('INSERT INTO products (id,name,category,description,price_m,price_l,available_sizes_json,active,is_demo,image_crop,image_url,extras_json,sort_order,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING')
      .bind(entry.id,p.name,p.category,p.description,p.priceM,p.priceL,JSON.stringify(p.availableSizes),p.active,p.isDemo,p.imageCrop,p.imageUrl,JSON.stringify(p.extras),p.sortOrder,time);
  });
  // Archive only the original sample items, matched to their known identity/prices.
  // New reference IDs are insert-only: reruns never overwrite the owner's edits.
  for (const p of seedProducts)
    queries.push(db.prepare('UPDATE products SET active=0,version=version+1,updated_at=? WHERE id=? AND name=? AND price_m=? AND price_l=? AND is_demo=1 AND active=1')
      .bind(time,p.id,p.name,p.priceM,p.priceL));
  const results = await db.batch(queries);
  return {source:catalog.id,sourceUrl:catalog.sourceUrl,effectiveDate:catalog.effectiveDate,
    imported:results.slice(0,catalog.products.length).reduce((n,r)=>n+(r.meta?.changes??0),0),
    archivedSamples:results.slice(catalog.products.length).reduce((n,r)=>n+(r.meta?.changes??0),0),
    totalReferenceItems:catalog.products.length, demoOnly:true};
}
