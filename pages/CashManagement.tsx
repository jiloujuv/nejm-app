import React, { useState, useEffect } from 'react';
import {
    Coins,
    TrendingUp,
    TrendingDown,
    Plus,
    Minus,
    Search,
    Calendar,
    ArrowUpRight,
    ArrowDownLeft,
    AlertCircle,
    User,
    ClipboardList,
    DollarSign,
    Filter,
    Pencil,
    Trash2
} from 'lucide-react';
import {
    getCashTransactions,
    createCashTransaction,
    updateCashTransaction,
    deleteCashTransaction,
    getCashSummary,
    getStaff
} from '../services/supabaseServices';
import { supabase } from '../lib/supabase';
import { CashTransaction, CashSummary, Staff, Teacher } from '../types';

const CashManagement: React.FC = () => {
    const [transactions, setTransactions] = useState<CashTransaction[]>([]);
    const [summary, setSummary] = useState<CashSummary>({ totalIn: 0, totalOut: 0, balance: 0 });
    const [staff, setStaff] = useState<Staff[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [typeFilter, setTypeFilter] = useState<'ALL' | 'IN' | 'OUT'>('ALL');
    const [editingId, setEditingId] = useState<string | null>(null);
    const [showModal, setShowModal] = useState<{ show: boolean, type: 'IN' | 'OUT' }>({ show: false, type: 'IN' });
    const [newTransaction, setNewTransaction] = useState({
        staff_id: '',
        teacher_id: '',
        recorded_by_id: '',
        amount: 0,
        purpose: '',
        category: '' as any,
        transaction_date: new Date().toISOString().slice(0, 10),
        is_advance: false
    });

    const [teachers, setTeachers] = useState<Teacher[]>([]);
    const [advanceType, setAdvanceType] = useState<'STAFF' | 'TEACHER'>('STAFF');

    const fetchData = async () => {
        setLoading(true);
        try {
            const [trxData, summaryData, staffData, teachersData] = await Promise.all([
                getCashTransactions(),
                getCashSummary(),
                getStaff(),
                supabase.from('teachers').select('*').order('full_name').then(res => res.data || [])
            ]);
            setTransactions(trxData);
            setSummary(summaryData);
            setStaff(staffData.filter(s => s.is_active));
            setTeachers(teachersData);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();

        // Specific logic for Advance category
        let isAdvanceFinal = newTransaction.is_advance;
        let staffIdFinal = newTransaction.staff_id;
        let teacherIdFinal = newTransaction.teacher_id;

        if (newTransaction.category === 'تسبيق') {
            isAdvanceFinal = true;
            if (advanceType === 'STAFF') {
                teacherIdFinal = null as any;
            } else {
                staffIdFinal = null as any;
            }
        }

        const payload = {
            ...newTransaction,
            staff_id: staffIdFinal || null,
            teacher_id: teacherIdFinal || null,
            recorded_by_id: newTransaction.recorded_by_id || null,
            is_advance: isAdvanceFinal,
            type: showModal.type
        };

        try {
            if (editingId) {
                await updateCashTransaction(editingId, payload);
                alert('تم تعديل العملية بنجاح ✅');
            } else {
                await createCashTransaction(payload);
                alert('تم تسجيل العملية بنجاح ✅');
            }
            setShowModal({ show: false, type: 'IN' });
            setEditingId(null);
            setNewTransaction({
                staff_id: '',
                teacher_id: '',
                recorded_by_id: '',
                amount: 0,
                purpose: '',
                category: '' as any,
                transaction_date: new Date().toISOString().slice(0, 10),
                is_advance: false
            });
            fetchData();
        } catch (err: any) {
            console.error(err);
            alert(`فشل العملية: ${err.message}`);
        }
    };

    const handleEdit = (t: CashTransaction) => {
        setEditingId(t.id);
        setShowModal({ show: true, type: t.type });
        setNewTransaction({
            staff_id: t.staff_id || '',
            teacher_id: t.teacher_id || '',
            recorded_by_id: t.recorded_by_id || '',
            amount: t.amount,
            purpose: t.purpose,
            category: t.category || '' as any,
            transaction_date: t.transaction_date,
            is_advance: t.is_advance || false
        });
        if (t.category === 'تسبيق') {
            setAdvanceType(t.teacher_id ? 'TEACHER' : 'STAFF');
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm('هل أنت متأكد من حذف هذه العملية؟')) return;
        try {
            await deleteCashTransaction(id);
            alert('تم حذف العملية بنجاح');
            fetchData();
        } catch (err: any) {
            console.error(err);
            alert('فشل الحذف');
        }
    };

    const filtered = transactions.filter(t => {
        const matchesSearch =
            (t.purpose || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
            (t.staff?.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
            (t.teacher?.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
            (t.recorded_by?.full_name || '').toLowerCase().includes(searchTerm.toLowerCase());
        const matchesType = typeFilter === 'ALL' || t.type === typeFilter;
        return matchesSearch && matchesType;
    });

    const expenseCategories = ['كراء', 'إشهار', 'كهرباء', 'نظافة', 'شراء', 'رمزي', 'أخرى'];

    return (
        <div className="space-y-6 animate-in fade-in duration-500 pb-20 text-right" dir="rtl">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white p-6 md:p-8 rounded-[2rem] shadow-sm border border-gray-100">
                <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-najmPurple rounded-2xl flex items-center justify-center text-white shadow-lg shadow-najmPurple/20">
                        <Coins size={28} />
                    </div>
                    <div>
                        <h1 className="text-2xl font-black text-gray-800 tracking-tight">إدارة المداخيل والمخارج</h1>
                        <p className="text-gray-400 text-sm font-bold">تتبع دقيق للصندوق والعمليات المالية اليومية</p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        onClick={() => setShowModal({ show: true, type: 'IN' })}
                        className="flex items-center gap-2 bg-success text-white px-5 py-3 rounded-2xl font-black hover:shadow-lg hover:shadow-success/20 transition-all active:scale-95 text-sm"
                    >
                        <Plus size={18} />
                        إضافة مدخول
                    </button>
                    <button
                        onClick={() => setShowModal({ show: true, type: 'OUT' })}
                        className="flex items-center gap-2 bg-danger text-white px-5 py-3 rounded-2xl font-black hover:shadow-lg hover:shadow-danger/20 transition-all active:scale-95 text-sm"
                    >
                        <Minus size={18} />
                        إضافة مخرج
                    </button>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100 group hover:shadow-xl transition-all">
                    <div className="flex justify-between items-start mb-4">
                        <div className="w-12 h-12 bg-najmPurple/10 text-najmPurple rounded-2xl flex items-center justify-center">
                            <DollarSign size={24} />
                        </div>
                        <span className="text-[10px] font-black text-gray-300 uppercase tracking-widest">الرصيد الحالي</span>
                    </div>
                    <h3 className="text-3xl font-black text-gray-800">{summary.balance.toLocaleString()} <span className="text-sm text-gray-400">دج</span></h3>
                    <div className="mt-4 flex items-center gap-2 text-xs font-bold text-gray-400">
                        صافي العمليات المسجلة
                    </div>
                </div>

                <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100 group hover:shadow-xl transition-all">
                    <div className="flex justify-between items-start mb-4">
                        <div className="w-12 h-12 bg-success/10 text-success rounded-2xl flex items-center justify-center">
                            <TrendingUp size={24} />
                        </div>
                        <span className="text-[10px] font-black text-gray-300 uppercase tracking-widest">إجمالي المداخيل</span>
                    </div>
                    <h3 className="text-3xl font-black text-success">+{summary.totalIn.toLocaleString()} <span className="text-sm text-success/50">دج</span></h3>
                    <div className="mt-4 flex items-center gap-2 text-xs font-bold text-success">
                        <ArrowUpRight size={14} /> كل الإيرادات
                    </div>
                </div>

                <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100 group hover:shadow-xl transition-all">
                    <div className="flex justify-between items-start mb-4">
                        <div className="w-12 h-12 bg-danger/10 text-danger rounded-2xl flex items-center justify-center">
                            <TrendingDown size={24} />
                        </div>
                        <span className="text-[10px] font-black text-gray-300 uppercase tracking-widest">إجمالي المخارج</span>
                    </div>
                    <h3 className="text-3xl font-black text-danger">-{summary.totalOut.toLocaleString()} <span className="text-sm text-danger/50">دج</span></h3>
                    <div className="mt-4 flex items-center gap-2 text-xs font-bold text-danger">
                        <ArrowDownLeft size={14} /> كل المصاريف
                    </div>
                </div>
            </div>

            {/* Transactions Table */}
            <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-6 md:p-8 border-b border-gray-50 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="relative flex-1 max-w-md">
                        <Search size={20} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            placeholder="ابحث بالاسم أو الغرض..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pr-12 pl-4 py-3 bg-gray-50 border border-transparent rounded-2xl font-black text-gray-700 outline-none focus:bg-white focus:border-najmPurple/20 transition-all text-sm"
                        />
                    </div>
                    <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0">
                        <button
                            onClick={() => setTypeFilter('ALL')}
                            className={`px-4 py-2 rounded-xl text-xs font-black transition-all whitespace-nowrap ${typeFilter === 'ALL' ? 'bg-najmPurple text-white' : 'bg-gray-50 text-gray-400 hover:bg-gray-100'}`}
                        >
                            الكل
                        </button>
                        <button
                            onClick={() => setTypeFilter('IN')}
                            className={`px-4 py-2 rounded-xl text-xs font-black transition-all whitespace-nowrap ${typeFilter === 'IN' ? 'bg-success text-white' : 'bg-success/5 text-success hover:bg-success/10'}`}
                        >
                            المداخيل فقط
                        </button>
                        <button
                            onClick={() => setTypeFilter('OUT')}
                            className={`px-4 py-2 rounded-xl text-xs font-black transition-all whitespace-nowrap ${typeFilter === 'OUT' ? 'bg-danger text-white' : 'bg-danger/5 text-danger hover:bg-danger/10'}`}
                        >
                            المخارج فقط
                        </button>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-right border-collapse">
                        <thead>
                            <tr className="bg-gray-50/50">
                                <th className="px-8 py-5 text-[11px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">النوع</th>
                                <th className="px-8 py-5 text-[11px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">الموظف (المستلم/المسجل)</th>
                                <th className="px-8 py-5 text-[11px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">الغرض / البيان</th>
                                <th className="px-8 py-5 text-[11px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-50 text-center">المبلغ</th>
                                <th className="px-8 py-5 text-[11px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-50 text-center">التاريخ</th>
                                <th className="px-8 py-5 text-[11px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-50 text-center">إجراءات</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {loading ? (
                                <tr>
                                    <td colSpan={6} className="py-20 text-center">
                                        <div className="w-10 h-10 border-4 border-najmPurple border-t-transparent rounded-full animate-spin mx-auto"></div>
                                    </td>
                                </tr>
                            ) : filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="py-20 text-center">
                                        <AlertCircle size={40} className="mx-auto text-gray-200 mb-3" />
                                        <p className="text-gray-400 font-black">لا توجد عمليات مسجلة</p>
                                    </td>
                                </tr>
                            ) : (
                                filtered.map((t) => (
                                    <tr key={t.id} className="hover:bg-gray-50/50 transition-colors group">
                                        <td className="px-8 py-5">
                                            <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[10px] font-black ${t.type === 'IN' ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'}`}>
                                                {t.type === 'IN' ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                                                {t.type === 'IN' ? 'مدخول' : 'مخرج'}
                                            </div>
                                        </td>
                                        <td className="px-8 py-5">
                                            <div className="flex flex-col gap-1">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-6 h-6 bg-gray-50 rounded-lg flex items-center justify-center text-gray-400">
                                                        <User size={10} />
                                                    </div>
                                                    <span className="font-bold text-sm text-gray-700">
                                                        {t.staff?.full_name || t.teacher?.full_name || 'عام / غير معروف'}
                                                        {t.is_advance && <span className="mr-2 text-[10px] bg-najmOrange/10 text-najmOrange px-2 py-0.5 rounded-md font-black">تسبيق</span>}
                                                    </span>
                                                </div>
                                                {t.recorded_by && (
                                                    <span className="text-[10px] text-gray-400 font-bold mr-8">بواسطة: {t.recorded_by.full_name}</span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-8 py-5">
                                            <span className="font-black text-sm text-gray-800">{t.purpose}</span>
                                        </td>
                                        <td className="px-8 py-5 text-center">
                                            <span className={`font-black text-sm ${t.type === 'IN' ? 'text-success' : 'text-danger'}`}>
                                                {t.type === 'IN' ? '+' : '-'}{t.amount.toLocaleString()} دج
                                            </span>
                                        </td>
                                        <td className="px-8 py-5 text-center font-bold text-xs text-gray-400">
                                            {t.transaction_date}
                                        </td>
                                        <td className="px-8 py-5">
                                            <div className="flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button onClick={() => handleEdit(t)} title="تعديل" className="p-2 bg-najmPurple/10 text-najmPurple rounded-lg hover:bg-najmPurple hover:text-white transition-all"><Pencil size={14} /></button>
                                                <button onClick={() => handleDelete(t.id)} title="حذف" className="p-2 bg-danger/10 text-danger rounded-lg hover:bg-danger hover:text-white transition-all"><Trash2 size={14} /></button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal */}
            {showModal.show && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
                    <div className="bg-white w-full max-w-md rounded-[2.5rem] p-10 animate-in zoom-in duration-300 max-h-[90vh] overflow-y-auto custom-scrollbar">
                        <div className="flex items-center gap-4 mb-8">
                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${showModal.type === 'IN' ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'}`}>
                                {showModal.type === 'IN' ? <Plus size={24} /> : <Minus size={24} />}
                            </div>
                            <h2 className="text-2xl font-black text-gray-800 tracking-tight">{editingId ? 'تعديل العملية' : `إضافة ${showModal.type === 'IN' ? 'مدخول' : 'مخرج'} جديد`}</h2>
                        </div>

                        <form onSubmit={handleCreate} className="space-y-6">
                            {/* Employee Name (Recorder) */}
                            <div className="space-y-2">
                                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest px-1">اسم الموظف (المسؤول عن العملية)</label>
                                <select
                                    required
                                    value={newTransaction.recorded_by_id}
                                    onChange={e => setNewTransaction({ ...newTransaction, recorded_by_id: e.target.value })}
                                    className="w-full px-4 py-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none focus:bg-white focus:border-najmPurple/20 font-black text-gray-700 transition-all appearance-none text-sm"
                                >
                                    <option value="">اختر الموظف...</option>
                                    {staff.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
                                </select>
                            </div>

                            <div className="space-y-2">
                                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest px-1">المبلغ (دج)</label>
                                <input
                                    required
                                    type="number"
                                    min="1"
                                    value={newTransaction.amount || ''}
                                    onChange={e => setNewTransaction({ ...newTransaction, amount: Number(e.target.value) })}
                                    className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none focus:bg-white focus:border-najmPurple/20 focus:ring-4 focus:ring-najmPurple/5 font-black text-gray-700 transition-all"
                                    placeholder="0"
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest px-1">الغرض / البيان</label>
                                <input
                                    required
                                    type="text"
                                    value={newTransaction.purpose}
                                    onChange={e => setNewTransaction({ ...newTransaction, purpose: e.target.value })}
                                    className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none focus:bg-white focus:border-najmPurple/20 focus:ring-4 focus:ring-najmPurple/5 font-black text-gray-700 transition-all"
                                    placeholder="مثلاً: دفع أقساط الطالب..."
                                />
                            </div>

                            {showModal.type === 'OUT' && (
                                <div className="space-y-2">
                                    <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest px-1">تصنيف المصروف</label>
                                    <select
                                        required
                                        value={newTransaction.category}
                                        onChange={e => {
                                            const cat = e.target.value as any;
                                            setNewTransaction({ ...newTransaction, category: cat, is_advance: cat === 'تسبيق' });
                                        }}
                                        className="w-full px-4 py-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none focus:bg-white focus:border-najmPurple/20 font-black text-gray-700 transition-all appearance-none text-sm"
                                    >
                                        <option value="">اختر التصنيف...</option>
                                        {['كراء', 'إشهار', 'كهرباء', 'نظافة', 'شراء', 'رمزي', 'تسبيق', 'استرجاع', 'أخرى'].map(cat => (
                                            <option key={cat} value={cat}>{cat === 'استرجاع' ? 'استرجاع المبلغ من طرف الطالب' : cat}</option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            {/* Advance Sub-options */}
                            {showModal.type === 'OUT' && newTransaction.category === 'تسبيق' && (
                                <div className="p-4 bg-najmOrange/5 border border-najmOrange/10 rounded-2xl space-y-4 animate-in fade-in slide-in-from-top-2">
                                    <div className="flex gap-4">
                                        <button
                                            type="button"
                                            onClick={() => setAdvanceType('STAFF')}
                                            className={`flex-1 py-2 rounded-xl text-xs font-black transition-all ${advanceType === 'STAFF' ? 'bg-najmOrange text-white' : 'bg-white text-najmOrange border border-najmOrange/20'}`}
                                        >
                                            تسبيق لعامل
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setAdvanceType('TEACHER')}
                                            className={`flex-1 py-2 rounded-xl text-xs font-black transition-all ${advanceType === 'TEACHER' ? 'bg-najmOrange text-white' : 'bg-white text-najmOrange border border-najmOrange/20'}`}
                                        >
                                            تسبيق لأستاذ
                                        </button>
                                    </div>

                                    <div className="space-y-1">
                                        <label className="text-[10px] font-black text-najmOrange/60 px-1">اختر {advanceType === 'STAFF' ? 'العامل' : 'الأستاذ'}</label>
                                        <select
                                            required
                                            value={advanceType === 'STAFF' ? newTransaction.staff_id : newTransaction.teacher_id}
                                            onChange={e => {
                                                if (advanceType === 'STAFF') setNewTransaction({ ...newTransaction, staff_id: e.target.value, teacher_id: '' });
                                                else setNewTransaction({ ...newTransaction, teacher_id: e.target.value, staff_id: '' });
                                            }}
                                            className="w-full px-4 py-3 bg-white border border-najmOrange/20 rounded-xl outline-none focus:ring-2 focus:ring-najmOrange/20 font-black text-gray-700 text-sm"
                                        >
                                            <option value="">اختر المستلم...</option>
                                            {advanceType === 'STAFF'
                                                ? staff.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)
                                                : teachers.map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)
                                            }
                                        </select>
                                    </div>
                                    <p className="text-[10px] text-najmOrange font-bold text-center italic mt-2">سيتم خصم هذا المبلغ تلقائياً من الأجرة</p>
                                </div>
                            )}

                            <div className="space-y-2">
                                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest px-1">تاريخ العملية</label>
                                <input
                                    required
                                    type="date"
                                    value={newTransaction.transaction_date}
                                    onChange={e => setNewTransaction({ ...newTransaction, transaction_date: e.target.value })}
                                    className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none focus:bg-white focus:border-najmPurple/20 focus:ring-4 focus:ring-najmPurple/5 font-black text-gray-700 transition-all"
                                />
                            </div>

                            <div className="flex gap-4 pt-4">
                                <button
                                    type="submit"
                                    className={`flex-1 py-4 rounded-[1.25rem] font-black text-white hover:shadow-xl transition-all active:scale-95 ${showModal.type === 'IN' ? 'bg-success hover:shadow-success/20' : 'bg-danger hover:shadow-danger/20'}`}
                                >
                                    {editingId ? 'حفظ التعديلات' : 'حفظ العملية'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => { setShowModal({ show: false, type: 'IN' }); setEditingId(null); setNewTransaction({ staff_id: '', teacher_id: '', recorded_by_id: '', amount: 0, purpose: '', category: '' as any, transaction_date: new Date().toISOString().slice(0, 10), is_advance: false }); }}
                                    className="flex-1 bg-gray-100 text-gray-400 py-4 rounded-[1.25rem] font-black hover:bg-gray-200 transition-all"
                                >
                                    إلغاء
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CashManagement;
