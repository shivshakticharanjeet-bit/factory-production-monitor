import { useState, useMemo, useEffect, type FormEvent } from 'react';
import { Product, ProductionRecord } from '../types';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp, doc, updateDoc } from 'firebase/firestore';
import { format, isSameDay, subDays } from 'date-fns';
import { CheckCircle2, AlertTriangle, Clock, TrendingDown, ClipboardList, Edit3 } from 'lucide-react';
import { cn, formatNumber } from '../lib/utils';

interface ProductionEntryProps {
  products: Product[];
  records: ProductionRecord[];
}

export default function ProductionEntry({ products, records }: ProductionEntryProps) {
  const [selectedProductId, setSelectedProductId] = useState('');
  const [logDate, setLogDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [quantity, setQuantity] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [reasonForLow, setReasonForLow] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedProduct = useMemo(() => 
    products.find(p => p.id === selectedProductId), 
    [products, selectedProductId]
  );

  const referenceDate = useMemo(() => new Date(logDate), [logDate]);

  const yesterdayRecord = useMemo(() => {
    if (!selectedProductId) return null;
    const yesterday = subDays(referenceDate, 1);
    return records.find(r => 
      r.productId === selectedProductId && 
      isSameDay(new Date(r.date), yesterday)
    );
  }, [selectedProductId, records, referenceDate]);

  const existingRecordForDate = useMemo(() => {
    if (!selectedProductId) return null;
    return records.find(r => 
      r.productId === selectedProductId && 
      isSameDay(new Date(r.date), referenceDate)
    );
  }, [selectedProductId, records, referenceDate]);

  useEffect(() => {
    if (existingRecordForDate) {
      setQuantity(existingRecordForDate.quantity.toString());
      setStartTime(existingRecordForDate.startTime || '');
      setEndTime(existingRecordForDate.endTime || '');
      setReasonForLow(existingRecordForDate.reasonForLow || '');
    } else {
      setQuantity('');
      setStartTime('');
      setEndTime('');
      setReasonForLow('');
    }
  }, [existingRecordForDate]);

  const isLowEfficiency = useMemo(() => {
    if (!selectedProduct || !quantity) return false;
    return Number(quantity) < selectedProduct.targetDaily;
  }, [selectedProduct, quantity]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedProductId || !quantity || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const payload = {
        productId: selectedProductId,
        date: logDate,
        startTime,
        endTime,
        quantity: Number(quantity),
        reasonForLow: isLowEfficiency ? reasonForLow : '',
        uid: 'system_admin',
        updatedAt: serverTimestamp()
      };

      if (existingRecordForDate) {
        await updateDoc(doc(db, 'productionRecords', existingRecordForDate.id), payload);
      } else {
        await addDoc(collection(db, 'productionRecords'), {
          ...payload,
          createdAt: serverTimestamp()
        });
      }
      
      if (!existingRecordForDate) {
        setQuantity('');
        setStartTime('');
        setEndTime('');
        setReasonForLow('');
      }
    } catch (err) {
      console.error("Error logging production:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-12">
      <div className="flex justify-between items-end border-b border-line pb-6">
        <h1 className="font-serif text-5xl font-normal italic leading-none">Shift Log</h1>
        <div className="flex flex-col items-end">
          <label className="text-[10px] font-bold uppercase tracking-widest text-muted mb-1">Logging Date</label>
          <input 
            type="date" 
            value={logDate}
            onChange={e => setLogDate(e.target.value)}
            className="bg-paper font-serif italic text-lg focus:outline-none focus:border-ink border-b border-muted/30"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-20">
        {/* Form Block */}
        <div className="space-y-12">
          <form onSubmit={handleSubmit} className="space-y-12">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted block mb-2">Process Stream Selection</label>
              <select 
                value={selectedProductId}
                onChange={e => setSelectedProductId(e.target.value)}
                className="w-full bg-paper border border-line py-4 px-4 text-sm font-bold uppercase tracking-widest focus:outline-none focus:border-ink cursor-pointer shadow-sm"
                required
              >
                <option value="">Select Product Variant...</option>
                {products.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            {selectedProductId && (
              <div className="animate-in fade-in slide-in-from-top-4 duration-500 space-y-12">
                {existingRecordForDate && (
                  <div className="editorial-card bg-accent/5 border-2 border-accent p-8 flex items-center gap-6">
                    <Edit3 className="text-accent" size={32} />
                    <div className="flex-1">
                      <p className="text-[11px] font-bold uppercase tracking-[0.2em] mb-1 text-accent">Modifying Transaction</p>
                      <p className="text-sm font-serif italic text-muted">A record is already committed for this date. Updating will overwrite the current registry entry.</p>
                    </div>
                  </div>
                )}
                
                <div className="grid grid-cols-2 gap-10">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-muted block border-b border-line pb-1 mb-2">
                      Start Phase
                    </label>
                    <input 
                      type="time" 
                      value={startTime}
                      onChange={e => setStartTime(e.target.value)}
                      className="w-full bg-transparent border-b-2 border-line py-3 px-1 font-serif text-2xl focus:outline-none focus:border-ink"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-muted block border-b border-line pb-1 mb-2">
                      Termination
                    </label>
                    <input 
                      type="time" 
                      value={endTime}
                      onChange={e => setEndTime(e.target.value)}
                      className="w-full bg-transparent border-b-2 border-line py-3 px-1 font-serif text-2xl focus:outline-none focus:border-ink"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-muted block mb-4">Final Unit Output</label>
                  <input 
                    type="number" 
                    value={quantity}
                    onChange={e => setQuantity(e.target.value)}
                    placeholder={`Target: ${selectedProduct?.targetDaily}`}
                    className="w-full bg-transparent border-b-2 border-line py-4 px-1 font-serif text-7xl tracking-tighter italic focus:outline-none focus:border-ink placeholder:opacity-20"
                    required
                  />
                </div>

                {isLowEfficiency && (
                  <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300 editorial-card bg-accent/5 border-accent">
                    <div className="flex items-center gap-3 text-accent mb-4">
                      <AlertTriangle size={20} />
                      <span className="text-[11px] font-bold uppercase tracking-[0.2em]">Efficiency Discrepancy Protocol</span>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-muted block italic">Technical Justification Required</label>
                      <textarea 
                        value={reasonForLow}
                        onChange={e => setReasonForLow(e.target.value)}
                        placeholder="Detail functional impairments, maintenance requirements, or logistical friction..."
                        className="w-full bg-white border border-line p-6 text-sm italic font-serif leading-relaxed focus:outline-none focus:border-ink resize-none shadow-inner"
                        required
                      />
                    </div>
                  </div>
                )}

                <button 
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-ink text-paper font-bold text-[11px] uppercase tracking-[0.3em] py-6 hover:bg-accent transition-all shadow-xl"
                >
                  {isSubmitting ? 'Transmitting Data...' : existingRecordForDate ? 'Execute Parameter Update' : 'Commit Operational Record'}
                </button>
              </div>
            )}
          </form>
        </div>

        {/* Intelligence / Context Block */}
        <div className="space-y-16">
          {selectedProduct ? (
            <div className="space-y-16 animate-in fade-in side-in-from-right-8 duration-700">
              <section className="space-y-6">
                <h3 className="col-header border-b border-line pb-2 mb-6">Comparative Shift Analysis</h3>
                <div className="grid grid-cols-1 gap-6">
                  <div className="flex justify-between items-baseline border-b border-line pb-4">
                    <span className="text-[11px] font-bold uppercase tracking-widest text-muted italic">Prior Cycle Performance</span>
                    <span className="font-serif text-3xl">{yesterdayRecord ? formatNumber(yesterdayRecord.quantity) : '00'}</span>
                  </div>
                  <div className="flex justify-between items-baseline border-b border-line pb-4">
                    <span className="text-[11px] font-bold uppercase tracking-widest text-muted italic">Production Goal</span>
                    <span className="font-serif text-3xl">{formatNumber(selectedProduct.targetDaily)}</span>
                  </div>
                </div>
              </section>

              {yesterdayRecord && (
                <section className="p-8 border-2 border-ink space-y-4 bg-white shadow-lg">
                  <div className="flex items-center gap-3 border-b border-line pb-2 mb-4">
                    <TrendingDown size={18} className="text-accent" />
                    <h4 className="text-[10px] font-bold uppercase tracking-[0.2em]">Prior Cycle Intel</h4>
                  </div>
                  <p className="text-sm italic leading-relaxed font-serif text-muted">
                    Historical production logs for <span className="font-bold underline text-ink italic">{selectedProduct.name}</span> on the preceding interval indicated an efficiency rating of <span className="font-bold text-accent">{((yesterdayRecord.quantity/selectedProduct.targetDaily)*100).toFixed(1)}%</span>. 
                    {yesterdayRecord.reasonForLow && (
                      <div className="mt-4 pt-4 border-t border-line">
                        <span className="accent-tag mb-2 inline-block">Archived Reason</span>
                        <p className="not-italic text-ink font-bold opacity-80">{yesterdayRecord.reasonForLow}</p>
                      </div>
                    )}
                  </p>
                </section>
              )}

              <section className="space-y-6">
                <h3 className="col-header border-b border-line pb-2 mb-6">Metadata Registry</h3>
                <div className="space-y-4">
                  <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-widest border-b border-line pb-3">
                    <span className="text-muted italic">Operator Identity</span>
                    <span className="text-ink underline">System_Root_Admin</span>
                  </div>
                  <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-widest border-b border-line pb-3">
                    <span className="text-muted italic">Sector Code</span>
                    <span className="text-accent">{selectedProduct.category || 'NORTH_SEC_B'}</span>
                  </div>
                  <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-widest border-b border-line pb-3">
                    <span className="text-muted italic">Precision Clock</span>
                    <span>{format(new Date(), 'HH:mm:ss O')}</span>
                  </div>
                </div>
              </section>
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center opacity-10 text-center space-y-6 mt-20">
              <ClipboardList size={110} strokeWidth={0.5} />
              <p className="font-serif italic text-2xl max-w-[280px]">Initialize module to access ledger entry.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
