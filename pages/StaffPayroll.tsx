import React, { useState, useEffect } from 'react';
import {
    BadgeDollarSign,
    Calendar,
    Search,
    TrendingUp,
    Users,
    CheckCircle2,
    XCircle,
    Banknote,
    AlertCircle,
    Edit2,
    Trash2
} from 'lucide-react';
import {
    getStaffEarnings,
    markStaffAsPaid,
    getStaff,
    ensureDailyStaffAttendance,
    updateStaffPayment,
    deleteStaffPayment
} from '../services/supabaseServices';
import { StaffEarning, Staff } from '../types';

const StaffPayroll: React.FC = () => {
    const [earnings, setEarnings] = useState<StaffEarning[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
    const [staff, setStaff] = useState<Staff[]>([]);
    const [selectedStaffId, setSelectedStaffId] = useState('');
    const [payrollModal, setPayrollModal] = useState<{ open: boolean; item: StaffEarning | null }>({ open: false, item: null });

    const fetchEarnings = async () => {
        setLoading(true);
        try {
            const data = await getStaffEarnings(selectedMonth);
            setEarnings(data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchEarnings();
        getStaff().then(data => setStaff(data.filter(s => s.is_active)));
    }, [selectedMonth]);

    const handleOpenPayrollModal = (item: StaffEarning) => {
        setPayrollModal({ open: true, item });
    };

    const handlePay = async (item: StaffEarning, customAmount: number, paidAt: string) => {
        if (!selectedStaffId) {
            alert('يرجى اختيار الموظف المسؤول عن الصرف أولاً');
            return;
        }
        // markStaffAsPaid currently doesn't support custom date in the service call, 
        // but we can add it or just stick to edit for now. 
        // Let's stick to amount for confirm and support date in edit.
        const success = await markStaffAsPaid(item.staff_id, selectedMonth, customAmount, selectedStaffId);
        if (success) {
            alert('تم تسجيل عملية الدفع بنجاح ✅');
            setPayrollModal({ open: false, item: null });
            fetchEarnings();
        }
    };

    const handleUpdatePayout = async (item: StaffEarning, amount: number, paidAt: string) => {
        if (!item.payment_id) return;
        try {
            await updateStaffPayment(item.payment_id, amount, paidAt);
            alert('تم تحديث البيانات بنجاح ✅');
            setPayrollModal({ open: false, item: null });
            fetchEarnings();
        } catch (err) {
            alert('فشل تحديث البيانات');
        }
    };

    const handleDeletePayout = async (item: StaffEarning) => {
        if (!item.payment_id) return;
        try {
            await deleteStaffPayment(item.payment_id);
            alert('تم حذف سجل الدفع بنجاح ✅');
            setPayrollModal({ open: false, item: null });
            fetchEarnings();
        } catch (err) {
            alert('فشل حذف السجل');
        }
    };

    const filtered = earnings.filter(e =>
        e.staff_name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const stats = {
        totalPayout: filtered.reduce((acc, curr) => acc + curr.total_earned, 0),
        paidCount: filtered.filter(e => e.is_paid).length,
        unpaidCount: filtered.filter(e => !e.is_paid).length
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-500 pb-20 text-right" dir="rtl">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
                <div className="flex items-center gap-4">
                    <div className="w-16 h-16 bg-success rounded-2xl flex items-center justify-center text-white shadow-xl shadow-success/20">
                        <BadgeDollarSign size={32} />
                    </div>
                    <div>
                        <h1 className="text-3xl font-black text-gray-800">رواتب العمال</h1>
                        <p className="text-gray-500 font-medium">كشوفات الأجور الشهرية وتدقيق المدفوعات</p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-3 bg-gray-50 border border-gray-100 rounded-2xl px-4 py-2">
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">الموظف الصارف:</span>
                        <select
                            value={selectedStaffId}
                            onChange={(e) => setSelectedStaffId(e.target.value)}
                            className="bg-transparent border-none outline-none font-bold text-sm text-najmPurple"
                        >
                            <option value="">اختر موظفاً...</option>
                            {staff.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
                        </select>
                    </div>

                    <div className="relative">
                        <Calendar size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            type="month"
                            value={selectedMonth}
                            onChange={(e) => setSelectedMonth(e.target.value)}
                            className="pr-12 pl-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl font-black text-gray-700 outline-none focus:ring-2 focus:ring-success/10"
                        />
                    </div>
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
                    <div className="w-12 h-12 bg-success/10 rounded-2xl flex items-center justify-center text-success mb-4">
                        <TrendingUp size={24} />
                    </div>
                    <p className="text-sm font-bold text-gray-400 mb-1">إجمالي الرواتب</p>
                    <h3 className="text-3xl font-black text-gray-800">{stats.totalPayout.toLocaleString()} <span className="text-sm text-gray-400">دج</span></h3>
                </div>
                <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
                    <div className="w-12 h-12 bg-najmPurple/10 rounded-2xl flex items-center justify-center text-najmPurple mb-4">
                        <CheckCircle2 size={24} />
                    </div>
                    <p className="text-sm font-bold text-gray-400 mb-1">تم دفعها</p>
                    <h3 className="text-3xl font-black text-gray-800">{stats.paidCount} <span className="text-sm text-gray-400">عامل</span></h3>
                </div>
                <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
                    <div className="w-12 h-12 bg-najmOrange/10 rounded-2xl flex items-center justify-center text-najmOrange mb-4">
                        <XCircle size={24} />
                    </div>
                    <p className="text-sm font-bold text-gray-400 mb-1">في انتظار الدفع</p>
                    <h3 className="text-3xl font-black text-gray-800">{stats.unpaidCount} <span className="text-sm text-gray-400">عامل</span></h3>
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-8 border-b border-gray-50 bg-gray-50/50">
                    <div className="relative max-w-md">
                        <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                        <input
                            type="text"
                            placeholder="البحث باسم العامل..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pr-12 pl-4 py-4 bg-white border border-gray-200 rounded-2xl outline-none focus:ring-2 focus:ring-success/20 font-black"
                        />
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-right border-collapse">
                        <thead>
                            <tr className="bg-gray-50/30">
                                <th className="px-8 py-5 text-sm font-black text-gray-400 uppercase border-b border-gray-50">العامل</th>
                                <th className="px-8 py-5 text-sm font-black text-gray-400 uppercase border-b border-gray-50 text-center">دورة العمل</th>
                                <th className="px-8 py-5 text-sm font-black text-gray-400 uppercase border-b border-gray-50 text-center">الراتب الشهري</th>
                                <th className="px-8 py-5 text-sm font-black text-gray-400 uppercase border-b border-gray-50 text-center">الإجمالي</th>
                                <th className="px-8 py-5 text-sm font-black text-gray-400 uppercase border-b border-gray-50 text-center">الحالة</th>
                                <th className="px-8 py-5 text-sm font-black text-gray-400 uppercase border-b border-gray-50 text-center">الإجراء</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {loading ? (
                                <tr>
                                    <td colSpan={6} className="py-20 text-center text-gray-400 font-black">جاري المعالجة...</td>
                                </tr>
                            ) : filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="py-20 text-center text-gray-400 font-black">لا توجد بيانات لهذه الفترة</td>
                                </tr>
                            ) : (
                                filtered.map((item) => (
                                    <tr key={item.staff_id} className="hover:bg-gray-50/50 transition-colors">
                                        <td className="px-8 py-6">
                                            <div className="flex flex-col">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-black text-gray-800">{item.staff_name}</span>
                                                    {item.present_days >= 30 && !item.is_paid && (
                                                        <span className="px-2 py-0.5 bg-danger/10 text-danger text-[8px] font-black rounded-full animate-pulse">يستحق الدفع ⚠️</span>
                                                    )}
                                                </div>
                                                <span className="text-[10px] text-gray-400 font-bold tracking-widest">{item.role}</span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6 text-center font-black text-najmPurple">شهر كامل</td>
                                        <td className="px-8 py-6 text-center font-bold text-gray-500">{item.daily_rate.toLocaleString()} دج</td>
                                        <td className="px-8 py-6 text-center">
                                            <div className="flex flex-col items-center">
                                                <span className="font-black text-gray-800">{(item.net_amount ?? item.total_earned).toLocaleString()} دج</span>
                                                {(item.advance_amount || 0) > 0 && (
                                                    <span className="text-[9px] font-black text-najmOrange bg-najmOrange/10 px-2 py-0.5 rounded-md mt-1 italic">
                                                        - {item.advance_amount?.toLocaleString()} دج (تسبيق)
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-8 py-6 text-center">
                                            <div className={`flex items-center justify-center gap-1.5 ${item.is_paid ? 'text-success' : 'text-najmOrange'}`}>
                                                {item.is_paid ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                                                <span className="text-[10px] font-black uppercase tracking-widest">{item.is_paid ? 'تم الدفع' : 'قيد الانتظار'}</span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6 text-center">
                                            {!item.is_paid ? (
                                                <button
                                                    onClick={() => handleOpenPayrollModal(item)}
                                                    disabled={item.total_earned === 0}
                                                    className="px-5 py-2.5 bg-success text-white text-[11px] font-black rounded-xl hover:shadow-lg hover:shadow-success/20 disabled:opacity-50 disabled:hover:shadow-none transition-all flex items-center gap-2 mx-auto"
                                                >
                                                    <Banknote size={16} /> تم الدفع
                                                </button>
                                            ) : (
                                                <div className="flex items-center justify-center gap-3">
                                                    <div className="flex flex-col items-center">
                                                        <span className="text-[9px] font-bold text-gray-400">
                                                            {new Date(item.paid_at!).toLocaleDateString('ar-DZ')}
                                                        </span>
                                                        <button
                                                            onClick={() => handleOpenPayrollModal(item)}
                                                            className="text-najmPurple hover:scale-110 transition-all flex items-center gap-1 mt-1"
                                                        >
                                                            <Edit2 size={12} />
                                                            <span className="text-[10px] font-black">تعديل</span>
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
            {/* Modal */}
            {payrollModal.open && payrollModal.item && (
                <StaffPaymentModal
                    item={payrollModal.item}
                    month={selectedMonth}
                    staff={staff}
                    selectedStaffId={selectedStaffId}
                    setSelectedStaffId={setSelectedStaffId}
                    onClose={() => setPayrollModal({ open: false, item: null })}
                    onConfirm={handlePay}
                    onUpdate={handleUpdatePayout}
                    onDelete={handleDeletePayout}
                />
            )}
        </div>
    );
};

// --- Sub-Components ---

interface StaffPaymentModalProps {
    item: StaffEarning;
    month: string;
    staff: Staff[];
    selectedStaffId: string;
    setSelectedStaffId: (id: string) => void;
    onClose: () => void;
    onConfirm: (item: StaffEarning, amount: number, paidAt: string) => void;
    onUpdate: (item: StaffEarning, amount: number, paidAt: string) => void;
    onDelete: (item: StaffEarning) => void;
}

const StaffPaymentModal: React.FC<StaffPaymentModalProps> = ({ item, month, staff, selectedStaffId, setSelectedStaffId, onClose, onConfirm, onUpdate, onDelete }) => {
    const [amount, setAmount] = useState(item.is_paid ? item.total_earned : (item.net_amount ?? item.total_earned));
    const [paidAt, setPaidAt] = useState(item.paid_at ? new Date(item.paid_at).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]);
    const [loading, setLoading] = useState(false);

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[200] flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 text-right" dir="rtl">
                <div className="bg-success p-8 text-white relative">
                    <button onClick={onClose} className="absolute left-6 top-6 p-2 hover:bg-white/10 rounded-xl transition-colors">
                        <XCircle size={24} />
                    </button>
                    <div className="flex items-center gap-4">
                        <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center">
                            <Banknote size={28} />
                        </div>
                        <div>
                            <h3 className="text-2xl font-black">{item.is_paid ? 'إدارة راتب العامل' : 'تسجيل صرف راتب'}</h3>
                            <p className="text-white/60 font-bold text-sm tracking-tight">{item.staff_name} - شهر {month}</p>
                        </div>
                    </div>
                </div>

                <div className="p-8 space-y-6">
                    {/* Staff Selection */}
                    <div className="p-4 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200 space-y-3">
                        <div className="flex items-center justify-between">
                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                                <Users size={12} /> الموظف المسؤول عن الصرف:
                            </label>
                            {!selectedStaffId && (
                                <span className="text-[10px] font-black text-danger bg-danger/10 px-2 py-0.5 rounded-full animate-pulse">مطلوب اختيار موظف</span>
                            )}
                        </div>
                        <select
                            value={selectedStaffId}
                            onChange={(e) => setSelectedStaffId(e.target.value)}
                            className={`w-full bg-white border border-gray-200 px-4 py-3 rounded-xl font-bold text-sm outline-none transition-all ${!selectedStaffId ? 'ring-2 ring-danger/20 border-danger/30' : 'focus:ring-2 focus:ring-success/20'}`}
                        >
                            <option value="">-- اضغط هنا لاختيار الموظف الصارف --</option>
                            {staff.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
                        </select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">تاريخ الصرف:</label>
                            <div className="relative">
                                <Calendar size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" />
                                <input
                                    type="date"
                                    value={paidAt}
                                    onChange={(e) => setPaidAt(e.target.value)}
                                    className="w-full pr-10 pl-4 py-4 bg-gray-50 border-2 border-transparent focus:border-success/20 focus:bg-white rounded-2xl outline-none font-bold text-sm text-gray-700 transition-all"
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">المبلغ (دج):</label>
                            <input
                                type="number"
                                value={amount}
                                onChange={(e) => setAmount(Number(e.target.value))}
                                className="w-full px-6 py-4 bg-gray-50 border-2 border-transparent focus:border-success/20 focus:bg-white rounded-2xl outline-none font-black text-xl text-success transition-all text-center"
                            />
                        </div>
                    </div>

                    {(item.advance_amount || 0) > 0 && (
                        <div className="p-4 bg-najmOrange/5 rounded-2xl border border-najmOrange/20 flex justify-between items-center">
                            <div>
                                <p className="text-xs font-black text-najmOrange text-right">إجمالي التسبيقات</p>
                                <p className="text-[10px] font-bold text-najmOrange/60 text-right">تم تسجيلها في صفحة المداخيل والمخارج</p>
                            </div>
                            <span className="text-sm font-black text-najmOrange">-{item.advance_amount?.toLocaleString()} دج</span>
                        </div>
                    )}

                    <div className="pt-4 flex flex-col gap-3">
                        {!item.is_paid ? (
                            <button
                                onClick={() => { setLoading(true); onConfirm(item, amount, paidAt); }}
                                disabled={loading || !selectedStaffId}
                                className="w-full py-4 bg-success text-white rounded-2xl font-black shadow-xl shadow-success/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                            >
                                {loading ? <div className="w-6 h-6 border-4 border-white border-t-transparent rounded-full animate-spin"></div> : <><CheckCircle2 size={20} /> تأكيد صرف الراتب</>}
                            </button>
                        ) : (
                            <div className="flex gap-3">
                                <button
                                    onClick={() => { setLoading(true); onUpdate(item, amount, paidAt); }}
                                    disabled={loading}
                                    className="flex-[2] py-4 bg-najmPurple text-white rounded-2xl font-black shadow-xl shadow-najmPurple/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2 text-sm"
                                >
                                    {loading ? <div className="w-6 h-6 border-4 border-white border-t-transparent rounded-full animate-spin"></div> : <><Edit2 size={18} /> تحديث البيانات</>}
                                </button>
                                <button
                                    onClick={() => { if (window.confirm('هل أنت متأكد من حذف هذا السجل؟')) { setLoading(true); onDelete(item); } }}
                                    disabled={loading}
                                    className="flex-1 py-4 bg-danger text-white rounded-2xl font-black shadow-xl shadow-danger/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2 text-sm"
                                >
                                    {loading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : <Trash2 size={18} />}
                                </button>
                            </div>
                        )}
                        <button
                            onClick={onClose}
                            className="w-full py-3 bg-gray-50 text-gray-400 rounded-xl font-bold text-xs hover:bg-gray-100 transition-all"
                        >
                            إلغاء
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default StaffPayroll;
