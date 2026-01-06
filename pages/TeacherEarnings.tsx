import React, { useState, useEffect } from 'react';
import {
    Wallet,
    Search,
    Calendar,
    ChevronRight,
    TrendingUp,
    Users,
    Layers,
    FileSpreadsheet,
    AlertCircle,
    CheckCircle2,
    XCircle,
    Banknote,
    Clock,
    Edit2,
    Trash2
} from 'lucide-react';
import {
    getTeacherEarnings,
    markTeacherAsPaid,
    getStaff,
    updateTeacherPayment,
    deleteTeacherPayment
} from '../services/supabaseServices';
import { TeacherEarning, Staff } from '../types';

const TeacherEarnings: React.FC = () => {
    const [earnings, setEarnings] = useState<TeacherEarning[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM
    const [filterSubject, setFilterSubject] = useState('ALL');
    const [staff, setStaff] = useState<Staff[]>([]);
    const [selectedStaffId, setSelectedStaffId] = useState('');
    const [showOnlyComplete, setShowOnlyComplete] = useState(false);

    const fetchEarnings = async () => {
        setLoading(true);
        try {
            const data = await getTeacherEarnings(selectedMonth);
            console.log("TeacherEarnings UI: Received data length:", data.length);
            setEarnings(data);
        } catch (err) {
            console.error("TeacherEarnings UI: Fetch failed:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchEarnings();
        getStaff().then(data => setStaff(data.filter(s => s.is_active)));
    }, [selectedMonth]);

    const handleMarkAsPaid = async (item: TeacherEarning) => {
        if (!selectedStaffId) {
            alert('يرجى اختيار الموظف المسؤول عن الصرف أولاً');
            return;
        }

        // We aggregate all subjects for this teacher to mark the whole month as paid
        const totalForTeacher = earnings
            .filter(e => e.teacher_id === item.teacher_id)
            .reduce((acc, curr) => acc + curr.earned_amount, 0);

        if (window.confirm(`هل أنت متأكد من تسجيل دفع مبلغ ${totalForTeacher.toLocaleString()} دج للأستاذ ${item.teacher_name} لشهر ${selectedMonth}؟`)) {
            const result = await markTeacherAsPaid(item.teacher_id, selectedMonth, totalForTeacher, selectedStaffId);

            if (result.success) {
                alert('تم تسجيل عملية الدفع بنجاح ✅');
                fetchEarnings();
            } else {
                if (result.code === '23505') {
                    alert('هذا الشهر مدفوع مسبقاً لهذا الأستاذ ⛔');
                } else {
                    alert(`فشل تسجيل العملية: ${result.error || 'خطأ غير معروف'}`);
                }
                console.error("UI Error Details:", result);
            }
        }
    };

    const handleEditPayment = async (item: TeacherEarning) => {
        if (!item.payment_id) return;

        const newAmount = prompt(`تعديل المبلغ للأستاذ ${item.teacher_name}:`, item.earned_amount.toString());
        if (newAmount === null) return;

        const amount = parseFloat(newAmount);
        if (isNaN(amount)) {
            alert('يرجى إدخال مبلغ صحيح');
            return;
        }

        try {
            await updateTeacherPayment(item.payment_id, amount);
            alert('تم تعديل المبلغ بنجاح ✅');
            fetchEarnings();
        } catch (err) {
            alert('فشل تعديل المبلغ');
        }
    };

    const handleDeletePayment = async (item: TeacherEarning) => {
        if (!item.payment_id) return;

        if (window.confirm(`هل أنت متأكد من حذف سجل الدفع للأستاذ ${item.teacher_name}؟ سيتم إرجاع الحالة إلى "غير مدفوع".`)) {
            try {
                await deleteTeacherPayment(item.payment_id);
                alert('تم حذف سجل الدفع بنجاح ✅');
                fetchEarnings();
            } catch (err) {
                alert('فشل حذ السجل');
            }
        }
    };

    const filtered = earnings.filter(e =>
        (e.teacher_name.toLowerCase().includes(searchTerm.toLowerCase())) &&
        (filterSubject === 'ALL' || e.subject_name === filterSubject) &&
        (!showOnlyComplete || e.is_complete)
    );

    const stats = {
        totalPayout: filtered.reduce((acc, curr) => acc + curr.earned_amount, 0),
        totalStudents: filtered.reduce((acc, curr) => acc + curr.student_count, 0),
        totalSessions: filtered.reduce((acc, curr) => acc + curr.sessions_count, 0)
    };

    const subjects = Array.from(new Set(earnings.map(e => e.subject_name).filter(s => s !== 'لا يوجد مواد')));

    return (
        <div className="space-y-8 animate-in fade-in duration-500 pb-20">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
                <div className="flex items-center gap-4">
                    <div className="w-16 h-16 bg-najmPurple rounded-2xl flex items-center justify-center text-white shadow-xl shadow-najmPurple/20">
                        <Wallet size={32} />
                    </div>
                    <div>
                        <h1 className="text-3xl font-black text-gray-800">مستحقات الأساتذة</h1>
                        <p className="text-gray-500 font-medium tracking-tight">إدارة الرواتب وتتبع عمليات الدفع الشهرية</p>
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
                        <Calendar size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            type="month"
                            value={selectedMonth}
                            onChange={(e) => setSelectedMonth(e.target.value)}
                            className="pl-12 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl font-black text-gray-700 outline-none focus:ring-2 focus:ring-najmPurple/10"
                        />
                    </div>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm group hover:shadow-xl hover:-translate-y-1 transition-all">
                    <div className="flex items-center justify-between mb-4">
                        <div className="w-12 h-12 bg-success/10 rounded-2xl flex items-center justify-center text-success">
                            <TrendingUp size={24} />
                        </div>
                        <div className="bg-success text-white px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">تلقائي</div>
                    </div>
                    <p className="text-sm font-bold text-gray-400 mb-1">إجمالي المستحقات</p>
                    <h3 className="text-3xl font-black text-gray-800">{stats.totalPayout.toLocaleString()} <span className="text-sm text-gray-400">د.ج</span></h3>
                </div>

                <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm group hover:shadow-xl hover:-translate-y-1 transition-all">
                    <div className="flex items-center justify-between mb-4">
                        <div className="w-12 h-12 bg-najmPurple/10 rounded-2xl flex items-center justify-center text-najmPurple">
                            <Users size={24} />
                        </div>
                    </div>
                    <p className="text-sm font-bold text-gray-400 mb-1">إجمالي التلاميذ</p>
                    <h3 className="text-3xl font-black text-gray-800">{stats.totalStudents} <span className="text-sm text-gray-400">تلميذ</span></h3>
                </div>

                <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm group hover:shadow-xl hover:-translate-y-1 transition-all">
                    <div className="flex items-center justify-between mb-4">
                        <div className="w-12 h-12 bg-najmOrange/10 rounded-2xl flex items-center justify-center text-najmOrange">
                            <Layers size={24} />
                        </div>
                    </div>
                    <p className="text-sm font-bold text-gray-400 mb-1">إجمالي الحصص</p>
                    <h3 className="text-3xl font-black text-gray-800">{stats.totalSessions} <span className="text-sm text-gray-400">حصة</span></h3>
                </div>
            </div>

            {/* Filters & Table */}
            <div className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-8 border-b border-gray-50 bg-gray-50/50 space-y-6">
                    <div className="flex flex-col md:flex-row gap-4">
                        <div className="flex-1 relative">
                            <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                            <input
                                type="text"
                                placeholder="البحث باسم الأستاذ..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pr-12 pl-4 py-4 bg-white border border-gray-200 rounded-2xl outline-none focus:ring-2 focus:ring-najmPurple/20 font-bold"
                            />
                        </div>
                        <select
                            value={filterSubject}
                            onChange={(e) => setFilterSubject(e.target.value)}
                            className="px-6 py-4 bg-white border border-gray-200 rounded-2xl outline-none focus:ring-2 focus:ring-najmPurple/20 font-bold text-gray-700 min-w-[200px]"
                        >
                            <option value="ALL">كل المواد</option>
                            {subjects.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                        <button
                            onClick={() => setShowOnlyComplete(!showOnlyComplete)}
                            className={`px-6 py-4 rounded-2xl font-bold transition-all border ${showOnlyComplete ? 'bg-success text-white border-success' : 'bg-white text-gray-400 border-gray-200 hover:border-success/30 hover:text-success'}`}
                        >
                            {showOnlyComplete ? 'عرض الكل' : 'عرض المكتملين فقط'}
                        </button>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-right border-collapse">
                        <thead>
                            <tr className="bg-gray-50/30">
                                <th className="px-8 py-5 text-sm font-black text-gray-400 uppercase tracking-wider border-b border-gray-50 text-right">الأستاذ</th>
                                <th className="px-8 py-5 text-sm font-black text-gray-400 uppercase tracking-wider border-b border-gray-50 text-right">المادة / الطور</th>
                                <th className="px-8 py-5 text-sm font-black text-gray-400 uppercase tracking-wider border-b border-gray-50 text-center">التلاميذ</th>
                                <th className="px-8 py-5 text-sm font-black text-gray-400 uppercase tracking-wider border-b border-gray-50 text-center">الحصص (الدروس)</th>
                                <th className="px-8 py-5 text-sm font-black text-gray-400 uppercase tracking-wider border-b border-gray-50 text-center">المبلغ</th>
                                <th className="px-8 py-5 text-sm font-black text-gray-400 uppercase tracking-wider border-b border-gray-50 text-center">الحالة</th>
                                <th className="px-8 py-5 text-sm font-black text-gray-400 uppercase tracking-wider border-b border-gray-50 text-center">الإجراء</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className="py-20 text-center">
                                        <div className="flex flex-col items-center gap-4">
                                            <div className="w-12 h-12 border-4 border-najmPurple border-t-transparent rounded-full animate-spin"></div>
                                            <p className="text-gray-400 font-bold">جاري حساب المستحقات وتدقيق الدفعات...</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="py-20 text-center">
                                        <div className="flex flex-col items-center gap-4 text-gray-300">
                                            <AlertCircle size={48} />
                                            <p className="text-xl font-bold">لا توجد بيانات لهذه الفترة</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                filtered.map((item, idx) => (
                                    <tr key={idx} className={`hover:bg-gray-50/50 transition-colors group ${item.is_complete && !item.is_paid ? 'bg-success/5' : ''}`}>
                                        <td className="px-8 py-6">
                                            <div className="flex items-center gap-4">
                                                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black transition-all ${item.is_complete && !item.is_paid ? 'bg-success text-white' : 'bg-najmPurple/5 text-najmPurple group-hover:bg-najmPurple group-hover:text-white'}`}>
                                                    {item.teacher_name[0]}
                                                </div>
                                                <span className="font-bold text-gray-800">{item.teacher_name}</span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6">
                                            <div className="flex flex-col">
                                                <span className="font-black text-najmPurple text-sm">{item.subject_name}</span>
                                                {item.phase && <span className="text-[10px] font-bold text-gray-400 uppercase tracking-tight">{item.phase}</span>}
                                            </div>
                                        </td>
                                        <td className="px-8 py-6 text-center font-bold text-gray-600">
                                            <div className="flex items-center justify-center gap-1.5">
                                                <Users size={14} className="text-gray-300" /> {item.student_count}
                                            </div>
                                        </td>
                                        <td className="px-8 py-6 text-center">
                                            <div className="flex flex-col items-center">
                                                <span className={`px-3 py-1.5 rounded-xl font-black text-[10px] ${item.is_complete ? 'bg-success/10 text-success' : 'bg-gray-100 text-gray-600'}`}>
                                                    {item.classes_taught} / {item.target_sessions} درس
                                                </span>
                                                <span className="text-[8px] font-bold text-gray-400 mt-1">({item.sessions_count} حضور كلي)</span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6 text-center">
                                            <span className="font-black text-gray-800">{item.earned_amount.toLocaleString()} <span className="text-[10px]">د.ج</span></span>
                                        </td>
                                        <td className="px-8 py-6 text-center">
                                            {item.is_paid ? (
                                                <div className="flex items-center justify-center gap-1.5 text-success">
                                                    <CheckCircle2 size={16} />
                                                    <span className="text-[10px] font-black uppercase tracking-widest">تم الصرف</span>
                                                </div>
                                            ) : item.is_complete ? (
                                                <div className="flex items-center justify-center gap-1.5 text-success animate-pulse">
                                                    <CheckCircle2 size={16} />
                                                    <span className="text-[10px] font-black uppercase tracking-widest border border-success/30 px-2 py-1 rounded-lg bg-success/5">جاهز للصرف ✨</span>
                                                </div>
                                            ) : (
                                                <div className="flex items-center justify-center gap-1.5 text-gray-400">
                                                    <Clock size={16} />
                                                    <span className="text-[10px] font-black uppercase tracking-widest">قيد التنفيذ...</span>
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-8 py-6 text-center">
                                            {!item.is_paid ? (
                                                <button
                                                    onClick={() => handleMarkAsPaid(item)}
                                                    className="px-5 py-2.5 bg-success text-white text-[11px] font-black rounded-xl hover:shadow-lg hover:shadow-success/20 hover:scale-105 active:scale-95 transition-all flex items-center gap-2 mx-auto"
                                                >
                                                    <Banknote size={16} /> تم الدفع
                                                </button>
                                            ) : (
                                                <div className="flex flex-col items-center gap-2">
                                                    <span className="text-[9px] font-bold text-gray-300">
                                                        {item.paid_at && new Date(item.paid_at).toLocaleDateString('ar-DZ')}
                                                    </span>
                                                    <div className="flex items-center gap-2">
                                                        <button
                                                            onClick={() => handleEditPayment(item)}
                                                            className="p-1.5 text-gray-400 hover:text-najmPurple hover:bg-najmPurple/5 rounded-lg transition-all"
                                                            title="تعديل المبلغ"
                                                        >
                                                            <Edit2 size={14} />
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeletePayment(item)}
                                                            className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                                                            title="حذف السجل"
                                                        >
                                                            <Trash2 size={14} />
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
        </div>
    );
};

export default TeacherEarnings;
