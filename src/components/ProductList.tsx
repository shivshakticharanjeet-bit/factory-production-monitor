import { useState, type FormEvent } from 'react';
import { Product } from '../types';
import { db } from '../firebase';
import { collection, addDoc, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { Plus, Trash2, Edit2, X, Check, PackageOpen } from 'lucide-react';
import { cn } from '../lib/utils';

interface ProductListProps {
  products: Product[];
}

export default function ProductList({ products }: ProductListProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Form State
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [targetDaily, setTargetDaily] = useState('');
  const [unit, setUnit] = useState('pcs');

  const resetForm = () => {
    setName('');
    setCategory('');
    setTargetDaily('');
    setUnit('pcs');
    setIsAdding(false);
    setEditingId(null);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!name || !targetDaily) return;

    const productData = {
      name,
      category,
      targetDaily: Number(targetDaily),
      unit
    };

    try {
      if (editingId) {
        await updateDoc(doc(db, 'products', editingId), productData);
      } else {
        await addDoc(collection(db, 'products'), productData);
      }
      resetForm();
    } catch (err) {
      console.error("Error saving product:", err);
    }
  };

  const startEdit = (p: Product) => {
    setName(p.name);
    setCategory(p.category || '');
    setTargetDaily(p.targetDaily.toString());
    setUnit(p.unit || 'pcs');
    setEditingId(p.id);
    setIsAdding(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm("Decommission this product from the registry?")) {
      try {
        await deleteDoc(doc(db, 'products', id));
      } catch (err) {
        console.error("Error deleting product:", err);
      }
    }
  };

  return (
    <div className="space-y-12">
      <header className="flex justify-between items-center border-b border-line pb-4">
        <div>
          <h1 className="font-serif text-3xl italic">Product Inventory</h1>
          <p className="text-[10px] uppercase font-bold tracking-widest text-muted">Catalogue Registry Control</p>
        </div>
        {!isAdding && (
          <button 
            onClick={() => setIsAdding(true)}
            className="flex items-center gap-2 border-2 border-ink bg-ink px-6 py-2 font-sans font-bold text-[10px] uppercase tracking-widest text-paper hover:bg-transparent hover:text-ink transition-all"
          >
            <Plus size={14} />
            Append New Unit
          </button>
        )}
      </header>

      {isAdding && (
        <div className="editorial-card border-ink/40 p-10 bg-white">
          <div className="flex justify-between items-center mb-8 border-b border-line pb-4">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.2em]">{editingId ? 'Modify Unit Parameters' : 'Register New Unit'}</h3>
            <button onClick={resetForm} className="text-muted hover:text-ink"><X size={18} /></button>
          </div>
          <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted block">Product Designation</label>
              <input 
                type="text" 
                value={name} 
                onChange={e => setName(e.target.value)}
                className="w-full bg-paper border border-line py-3 px-4 font-serif text-lg focus:outline-none focus:border-ink focus:bg-white transition-all shadow-inner"
                placeholder="e.g. Model X-Alpha"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted block">Classification Group</label>
              <input 
                type="text" 
                value={category} 
                onChange={e => setCategory(e.target.value)}
                className="w-full bg-paper border border-line py-3 px-4 font-serif text-lg focus:outline-none focus:border-ink focus:bg-white transition-all shadow-inner"
                placeholder="e.g. Heavy Mechanics"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted block">Standard Daily Target</label>
              <input 
                type="number" 
                value={targetDaily} 
                onChange={e => setTargetDaily(e.target.value)}
                className="w-full bg-paper border border-line py-3 px-4 font-serif text-lg focus:outline-none focus:border-ink focus:bg-white transition-all shadow-inner"
                placeholder="Quantity"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted block">Operational Unit</label>
              <select 
                value={unit} 
                onChange={e => setUnit(e.target.value)}
                className="w-full bg-paper border border-line py-3 px-4 font-serif text-lg focus:outline-none focus:border-ink focus:bg-white transition-all shadow-inner appearance-none cursor-pointer"
              >
                <option value="pcs">Pieces (pcs)</option>
                <option value="kg">Kilograms (kg)</option>
                <option value="m">Meters (m)</option>
                <option value="units">Standard Units</option>
              </select>
            </div>
            <div className="md:col-span-2 pt-6">
              <button 
                type="submit"
                className="w-full bg-accent text-white font-bold text-[11px] uppercase tracking-[0.3em] py-5 hover:bg-ink transition-all shadow-md group"
              >
                <span className="group-hover:translate-x-1 inline-block transition-transform">
                  {editingId ? 'Confirm Re-Registration' : 'Execute Registry Entry'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="space-y-0 border-t border-l border-line">
        <div className="grid grid-cols-5 bg-ink text-paper py-3 px-6">
          <span className="text-[9px] font-bold uppercase tracking-[0.2em]">Identity</span>
          <span className="text-[9px] font-bold uppercase tracking-[0.2em]">Group</span>
          <span className="text-[9px] font-bold uppercase tracking-[0.2em]">Target Rate</span>
          <span className="text-[9px] font-bold uppercase tracking-[0.2em]">Module</span>
          <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-right">Actions</span>
        </div>
        
        {products.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 bg-white border-r border-b border-line text-muted">
            <PackageOpen size={48} strokeWidth={1} className="mb-4 opacity-50" />
            <p className="text-[10px] uppercase font-bold tracking-[0.2em]">Storage Bank Empty</p>
          </div>
        ) : (
          products.map(product => (
            <div key={product.id} className="data-row grid grid-cols-5 px-6 py-6 items-center bg-white border-r">
              <span className="font-serif text-xl italic leading-none">{product.name}</span>
              <span className="text-muted text-[11px] font-bold uppercase">{product.category || 'Standard'}</span>
              <span className="font-serif text-2xl leading-none">{product.targetDaily}</span>
              <span className="text-[10px] font-bold uppercase opacity-60 italic">{product.unit || 'pcs'}</span>
              <div className="flex justify-end gap-5">
                <button onClick={() => startEdit(product)} className="text-muted hover:text-accent transition-colors">
                  <Edit2 size={16} />
                </button>
                <button onClick={() => handleDelete(product.id)} className="text-muted hover:text-accent transition-colors p-2 hover:bg-accent/5 rounded-none border border-transparent hover:border-accent/20">
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
