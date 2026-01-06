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
    AlertCircle
} from 'lucide-react';
import { getStaffEarnings, markStaffAsPaid, getStaff, ensureDailyStaffAttendance } from '../services/supabaseServices';
import { StaffEarning, Staff } from '../types';

const StaffPayroll: React.FC = () => {
    const [earnings, setEarnings] = useState<StaffEarning[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
    const [staff, setStaff] = useState<Staff[]>([]);
    const [selectedStaffId, setSelectedStaffId] = useState('');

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

    const handlePay = async (item: StaffEarning) => {
        if (!selectedStaffId) {
            alert('يرجى اختيار الموظف المسؤول عن الصرف أولاً');
            return;
        }
        if (window.confirm(`هل أنت متأكد من دفع مبلغ ${item.total_earned.toLocaleString()} دج للعامل ${item.staff_name}؟`)) {
            const success = await markStaffAsPaid(item.staff_id, selectedMonth, item.total_earned, selectedStaffId);
            if (success) {
                alert('تم تسجيل عملية الدفع بنجاح ✅');
                fetchEarnings();
            }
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
                                        <td className="px-8 py-6 text-center font-black text-gray-800">{item.total_earned.toLocaleString()} دج</td>
                                        <td className="px-8 py-6 text-center">
                                            <div className={`flex items-center justify-center gap-1.5 ${item.is_paid ? 'text-success' : 'text-najmOrange'}`}>
                                                {item.is_paid ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                                                <span className="text-[10px] font-black uppercase tracking-widest">{item.is_paid ? 'تم الدفع' : 'قيد الانتظار'}</span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6 text-center">
                                            {!item.is_paid ? (
                                                <button
                                                    onClick={() => handlePay(item)}
                                                    disabled={item.total_earned === 0}
                                                    className="px-5 py-2.5 bg-success text-white text-[11px] font-black rounded-xl hover:shadow-lg hover:shadow-success/20 disabled:opacity-50 disabled:hover:shadow-none transition-all flex items-center gap-2 mx-auto"
                                                >
                                                    <Banknote size={16} /> تم الدفع
                                                </button>
                                            ) : (
                                                <span className="text-[10px] font-bold text-gray-400">
                                                    {new Date(item.paid_at!).toLocaleDateString('ar-DZ')}
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default StaffPayroll;
