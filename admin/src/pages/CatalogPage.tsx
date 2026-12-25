import { useState } from 'react';
import { Search } from 'lucide-react';
import { updateProductStock } from '../services/firebase/firestore';
import { formatINR } from '../utils/format';
import type { Product, ProductCategory } from '../types';

const CATEGORIES: Array<'All' | ProductCategory> = [
  'All',
  'Purifier',
  'Dispenser',
  'Pump',
  'Filter',
  'Spare',
];

export function CatalogPage({ products }: { products: Product[] }) {
  const [category, setCategory] = useState<'All' | ProductCategory>('All');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = products.filter((p) => {
    const matchesCat = category === 'All' || p.category === category;
    const term = search.trim().toLowerCase();
    const matchesSearch =
      !term || p.name.toLowerCase().includes(term) || p.id.toLowerCase().includes(term);
    return matchesCat && matchesSearch;
  });

  const adjustStock = async (product: Product, delta: number) => {
    setBusyId(product.id);
    try {
      await updateProductStock(product.id, product.stock + delta);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Product Catalog ({products.length})
          </h1>
          <p className="text-sm text-slate-500">
            Verify retail vs. wholesale dealer pricing and adjust inventory live.
          </p>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="w-60 rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-sky-500"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              category === cat
                ? 'bg-sky-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            No products found. Seed Firestore using <code className="rounded bg-slate-100 px-1">scripts/seed-products.mjs</code>.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Product</th>
                  <th className="px-5 py-3 font-medium">Category</th>
                  <th className="px-5 py-3 font-medium">Customer Price</th>
                  <th className="px-5 py-3 font-medium">Dealer Price</th>
                  <th className="px-5 py-3 font-medium">Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((product) => (
                  <tr key={product.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="h-11 w-11 rounded-lg bg-slate-100 object-cover"
                        />
                        <div>
                          <p className="font-medium text-slate-900">{product.name}</p>
                          <p className="font-mono text-[11px] text-slate-400">{product.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{product.category}</td>
                    <td className="px-5 py-3 font-medium text-slate-900">
                      {formatINR(product.customerPrice)}
                    </td>
                    <td className="px-5 py-3 font-semibold text-emerald-700">
                      {formatINR(product.dealerPrice)}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          disabled={busyId === product.id || product.stock <= 0}
                          onClick={() => adjustStock(product, -1)}
                          className="h-7 w-7 rounded-md border border-slate-200 text-xs font-bold hover:bg-slate-100 disabled:opacity-40"
                        >
                          -
                        </button>
                        <span
                          className={`min-w-[2.5rem] text-center text-sm font-semibold ${
                            product.stock < 5 ? 'text-rose-600' : 'text-slate-900'
                          }`}
                        >
                          {product.stock}
                        </span>
                        <button
                          disabled={busyId === product.id}
                          onClick={() => adjustStock(product, 5)}
                          className="rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold hover:bg-slate-100 disabled:opacity-40"
                        >
                          +5
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
