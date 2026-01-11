import React, { useState, useEffect, useMemo } from 'react';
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
    const [activeTab, setActiveTab] = useState<'ALL' | 'SUPPORT' | 'CONVERSATION' | 'TRAINING'>('ALL');
    const [filterSubject, setFilterSubject] = useState('ALL');
    const [staff, setStaff] = useState<Staff[]>([]);
    const [selectedStaffId, setSelectedStaffId] = useState('');
    const [showOnlyComplete, setShowOnlyComplete] = useState(false);
    const [paymentModal, setPaymentModal] = useState<{ open: boolean; item: TeacherEarning | null }>({ open: false, item: null });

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

    const handleOpenPaymentModal = (item: TeacherEarning) => {
        setPaymentModal({ open: true, item });
    };

    const handleMarkAsPaid = async (item: TeacherEarning, amount: number, paidAt: string) => {
        if (!selectedStaffId) {
            alert('يرجى اختيار الموظف المسؤول عن الصرف أولاً');
            return;
        }

        const result = await markTeacherAsPaid(item.teacher_id, selectedMonth, amount, selectedStaffId);

        if (result.success) {
            alert('تم تسجيل عملية الدفع بنجاح ✅');
            setPaymentModal({ open: false, item: null });
            fetchEarnings();
        } else {
            if (result.code === '23505') {
                alert('هذا الشهر مدفوع مسبقاً لهذا الأستاذ ⛔');
            } else {
                alert(`فشل تسجيل العملية: ${result.error || 'خطأ غير معروف'}`);
            }
        }
    };

    const handleEditPayment = async (item: TeacherEarning, amount: number) => {
        if (!item.payment_id) return;
        try {
            await updateTeacherPayment(item.payment_id, amount);
            alert('تم تعديل المبلغ بنجاح ✅');
            setPaymentModal({ open: false, item: null });
            fetchEarnings();
        } catch (err) {
            alert('فشل تعديل المبلغ');
        }
    };

    const handleDeletePayment = async (item: TeacherEarning) => {
        if (!item.payment_id) return;
        try {
            await deleteTeacherPayment(item.payment_id);
            alert('تم حذف سجل الدفع بنجاح ✅');
            setPaymentModal({ open: false, item: null });
            fetchEarnings();
        } catch (err) {
            alert('فشل حذف السجل');
        }
    };

    const filtered = earnings.filter(e => {
        const matchesSearch = e.teacher_name.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesSubject = filterSubject === 'ALL' || e.subject_name === filterSubject;
        const matchesCompletion = !showOnlyComplete || e.is_complete;

        if (!matchesSearch || !matchesSubject || !matchesCompletion) return false;

        if (activeTab === 'SUPPORT') return e.registration_type === 'SUPPORT_LESSONS';
        if (activeTab === 'CONVERSATION') return e.registration_type === 'CONVERSATION';
        if (activeTab === 'TRAINING') return e.registration_type === 'TRAINING_COURSE';

        return true;
    });

    const stats = {
        totalPayout: filtered.reduce((acc, curr) => acc + curr.earned_amount, 0),
        totalStudents: filtered.reduce((acc, curr) => acc + curr.student_count, 0),
        totalSessions: filtered.reduce((acc, curr) => acc + curr.sessions_count, 0)
    };

    const availableSubFilters = useMemo(() => {
        let pool = earnings;
        if (activeTab === 'SUPPORT') pool = earnings.filter(e => e.registration_type === 'SUPPORT_LESSONS');
        else if (activeTab === 'CONVERSATION') pool = earnings.filter(e => e.registration_type === 'CONVERSATION');
        else if (activeTab === 'TRAINING') pool = earnings.filter(e => e.registration_type === 'TRAINING_COURSE');

        return Array.from(new Set(pool.map(e => e.subject_name).filter(s => s !== 'لا يوجد مواد')));
    }, [earnings, activeTab]);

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

            {/* Controls: Tabs & Search */}
            <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-gray-100">
                <div className="flex flex-col xl:flex-row justify-between gap-6">
                    {/* Main Tabs */}
                    <div className="flex bg-gray-100 p-1.5 rounded-2xl w-fit">
                        <button onClick={() => { setActiveTab('ALL'); setFilterSubject('ALL'); }} className={`px-8 py-2.5 rounded-xl font-black text-sm transition-all ${activeTab === 'ALL' ? 'bg-white text-najmPurple shadow-md' : 'text-gray-500 hover:text-gray-700'}`}>الكل</button>
                        <button onClick={() => { setActiveTab('SUPPORT'); setFilterSubject('ALL'); }} className={`px-8 py-2.5 rounded-xl font-black text-sm transition-all ${activeTab === 'SUPPORT' ? 'bg-white text-najmPurple shadow-md' : 'text-gray-500 hover:text-gray-700'}`}>دروس الدعم</button>
                        <button onClick={() => { setActiveTab('CONVERSATION'); setFilterSubject('ALL'); }} className={`px-8 py-2.5 rounded-xl font-black text-sm transition-all ${activeTab === 'CONVERSATION' ? 'bg-white text-najmPurple shadow-md' : 'text-gray-500 hover:text-gray-700'}`}>المحادثة</button>
                        <button onClick={() => { setActiveTab('TRAINING'); setFilterSubject('ALL'); }} className={`px-8 py-2.5 rounded-xl font-black text-sm transition-all ${activeTab === 'TRAINING' ? 'bg-white text-najmPurple shadow-md' : 'text-gray-500 hover:text-gray-700'}`}>الدورات</button>
                    </div>

                    {/* Search */}
                    <div className="relative flex-1 max-w-md">
                        <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                        <input
                            type="text"
                            placeholder="بحث باسم الأستاذ..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pr-12 pl-6 py-3.5 bg-gray-50 border border-transparent rounded-2xl focus:bg-white focus:ring-4 focus:ring-najmPurple/5 focus:border-najmPurple/20 outline-none font-bold transition-all"
                        />
                    </div>
                </div>

                <div className="flex flex-wrap gap-4 pt-4 border-t border-gray-50 items-center mt-6">
                    <div className="flex items-center gap-2 text-gray-400 font-bold text-sm ml-4">
                        <Layers size={16} /> {activeTab === 'TRAINING' ? 'الدورة:' : 'المادة:'}
                    </div>
                    <select
                        value={filterSubject}
                        onChange={(e) => setFilterSubject(e.target.value)}
                        className="px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs font-black outline-none focus:border-najmPurple"
                    >
                        <option value="ALL">{activeTab === 'TRAINING' ? 'كل الدورات' : 'كل المواد'}</option>
                        {availableSubFilters.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>

                    <button
                        onClick={() => setShowOnlyComplete(!showOnlyComplete)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all ${showOnlyComplete ? 'bg-najmPurple text-white shadow-lg' : 'bg-gray-50 text-gray-400 hover:bg-gray-100'}`}
                    >
                        {showOnlyComplete ? <CheckCircle2 size={14} /> : <Clock size={14} />}
                        المكتملة فقط
                    </button>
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

            {/* Table */}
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
                            <option value="ALL">{activeTab === 'TRAINING' ? 'كل الدورات' : 'كل المواد'}</option>
                            {availableSubFilters.map(s => <option key={s} value={s}>{s}</option>)}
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
                                <th className="px-8 py-5 text-sm font-black text-gray-400 uppercase tracking-wider border-b border-gray-50 text-right">المادة / الطور / النوع</th>
                                <th className="px-8 py-5 text-sm font-black text-gray-400 uppercase tracking-wider border-b border-gray-50 text-center">التلاميذ</th>
                                <th className="px-8 py-5 text-sm font-black text-gray-400 uppercase tracking-wider border-b border-gray-50 text-center">الحصص</th>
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
                                            <p className="text-gray-400 font-bold">جاري حساب المستحقات...</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="py-20 text-center">
                                        <div className="flex flex-col items-center gap-4 text-gray-300">
                                            <AlertCircle size={48} />
                                            <p className="text-xl font-bold">لا توجد بيانات لهذه الفئة</p>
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
                                                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-tight">
                                                    {item.registration_type === 'SUPPORT_LESSONS' ? `دعم - ${item.phase}` :
                                                        item.registration_type === 'CONVERSATION' ? 'محادثة' :
                                                            'دورة تكوينية'}
                                                </span>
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
                                                    {item.classes_taught} / {item.target_sessions}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6 text-center">
                                            <div className="flex flex-col items-center">
                                                <span className="font-black text-gray-800">{(item.net_amount ?? item.earned_amount).toLocaleString()} <span className="text-[10px]">د.ج</span></span>
                                                {(item.advance_amount || 0) > 0 && (
                                                    <span className="text-[9px] font-black text-najmOrange bg-najmOrange/10 px-2 py-0.5 rounded-md mt-1 italic">
                                                        - {item.advance_amount?.toLocaleString()} دج (تسبيق)
                                                    </span>
                                                )}
                                            </div>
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
                                                    <span className="text-[10px] font-black uppercase tracking-widest">جاهز للصرف ✨</span>
                                                </div>
                                            ) : (
                                                <div className="flex items-center justify-center gap-1.5 text-gray-400">
                                                    <Clock size={16} />
                                                    <span className="text-[10px] font-black uppercase tracking-widest">قيد التنفيذ</span>
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-8 py-6 text-center">
                                            {!item.is_paid ? (
                                                <button
                                                    onClick={() => handleOpenPaymentModal(item)}
                                                    className="px-5 py-2.5 bg-success text-white text-[11px] font-black rounded-xl hover:shadow-lg transition-all flex items-center gap-2 mx-auto"
                                                >
                                                    <Banknote size={16} /> تم الدفع
                                                </button>
                                            ) : (
                                                <div className="flex items-center justify-center gap-2">
                                                    <button
                                                        onClick={() => handleOpenPaymentModal(item)}
                                                        className="p-1.5 text-gray-400 hover:text-najmPurple transition-all"
                                                        title="تعديل أو حذف"
                                                    >
                                                        <Edit2 size={14} />
                                                    </button>
                                                    <span className="text-[10px] text-gray-300 font-bold">مدفوع</span>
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
            {paymentModal.open && paymentModal.item && (
                <TeacherPaymentModal
                    item={paymentModal.item}
                    allEarnings={earnings}
                    month={selectedMonth}
                    staff={staff}
                    selectedStaffId={selectedStaffId}
                    setSelectedStaffId={setSelectedStaffId}
                    onClose={() => setPaymentModal({ open: false, item: null })}
                    onConfirm={handleMarkAsPaid}
                    onUpdate={handleEditPayment}
                    onDelete={handleDeletePayment}
                />
            )}
        </div>
    );
};

// --- Sub-Components ---

interface TeacherPaymentModalProps {
    item: TeacherEarning;
    allEarnings: TeacherEarning[];
    month: string;
    staff: Staff[];
    selectedStaffId: string;
    setSelectedStaffId: (id: string) => void;
    onClose: () => void;
    onConfirm: (item: TeacherEarning, amount: number, paidAt: string) => void;
    onUpdate: (item: TeacherEarning, amount: number, paidAt: string) => void;
    onDelete: (item: TeacherEarning) => void;
}

const TeacherPaymentModal: React.FC<TeacherPaymentModalProps> = ({ item, allEarnings, month, staff, selectedStaffId, setSelectedStaffId, onClose, onConfirm, onUpdate, onDelete }) => {
    // Collect all subjects for this teacher in this month
    const teacherRecords = allEarnings.filter(e => e.teacher_id === item.teacher_id);
    const totalCalculated = teacherRecords.reduce((acc, curr) => acc + curr.earned_amount, 0);

    const [amount, setAmount] = useState(item.is_paid ? item.earned_amount : (item.net_amount ?? totalCalculated));
    const [paidAt, setPaidAt] = useState(item.paid_at ? new Date(item.paid_at).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]);
    const [loading, setLoading] = useState(false);

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[200] flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
                <div className="bg-najmPurple p-8 text-white relative">
                    <button onClick={onClose} className="absolute right-6 top-6 p-2 hover:bg-white/10 rounded-xl transition-colors">
                        <XCircle size={24} />
                    </button>
                    <div className="flex items-center gap-4">
                        <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center">
                            <Banknote size={28} />
                        </div>
                        <div>
                            <h3 className="text-2xl font-black">{item.is_paid ? 'إدارة الدفع المنفذ' : 'تسجيل دفع جديد'}</h3>
                            <p className="text-white/60 font-bold text-sm tracking-tight">{item.teacher_name} - شهر {month}</p>
                        </div>
                    </div>
                </div>

                <div className="p-8 space-y-6">
                    {/* Staff Selection in specialized field */}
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
                            className={`w-full bg-white border border-gray-200 px-4 py-3 rounded-xl font-bold text-sm outline-none transition-all ${!selectedStaffId ? 'ring-2 ring-danger/20 border-danger/30' : 'focus:ring-2 focus:ring-najmPurple/20'}`}
                        >
                            <option value="">-- اضغط هنا لاختيار الموظف المستلم --</option>
                            {staff.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
                        </select>
                        {selectedStaffId && (
                            <p className="text-[10px] text-success font-bold flex items-center gap-1">
                                <CheckCircle2 size={10} /> تم تحديد الموظف بنجاح
                            </p>
                        )}
                    </div>

                    {/* Amount and Date Fields */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">تاريخ الصرف:</label>
                            <div className="relative">
                                <Calendar size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" />
                                <input
                                    type="date"
                                    value={paidAt}
                                    onChange={(e) => setPaidAt(e.target.value)}
                                    className="w-full pr-10 pl-4 py-4 bg-gray-50 border-2 border-transparent focus:border-najmPurple/20 focus:bg-white rounded-2xl outline-none font-bold text-sm text-gray-700 transition-all"
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">المبلغ (دج):</label>
                            <input
                                type="number"
                                value={amount}
                                onChange={(e) => setAmount(Number(e.target.value))}
                                className="w-full px-6 py-4 bg-gray-50 border-2 border-transparent focus:border-najmPurple/20 focus:bg-white rounded-2xl outline-none font-black text-xl text-najmPurple transition-all text-center"
                            />
                        </div>
                    </div>

                    {/* List of subjects being paid */}
                    <div className="space-y-3">
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">تفاصيل المواد المسجلة:</label>
                        <div className="space-y-2 max-h-40 overflow-y-auto pr-2 custom-scrollbar">
                            {teacherRecords.map((r, i) => (
                                <div key={i} className="flex justify-between items-center p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div>
                                        <p className="text-xs font-black text-gray-700">{r.subject_name}</p>
                                        <p className="text-[9px] font-bold text-gray-400">{r.registration_type === 'SUPPORT_LESSONS' ? r.phase : r.registration_type}</p>
                                    </div>
                                    <span className="text-xs font-black text-najmPurple">{r.earned_amount.toLocaleString()} دج</span>
                                </div>
                            ))}

                            {(item.advance_amount || 0) > 0 && (
                                <div className="flex justify-between items-center p-3 bg-najmOrange/5 rounded-xl border border-najmOrange/20">
                                    <div>
                                        <p className="text-xs font-black text-najmOrange">إجمالي التسبيقات</p>
                                        <p className="text-[9px] font-bold text-najmOrange/60">يتم خصمها تلقائياً</p>
                                    </div>
                                    <span className="text-xs font-black text-najmOrange">-{item.advance_amount?.toLocaleString()} دج</span>
                                </div>
                            )}
                        </div>
                    </div>

                    {!item.is_paid && amount !== totalCalculated && (
                        <p className="text-[10px] text-najmOrange font-bold flex items-center gap-1">
                            <AlertCircle size={10} /> تم تعديل المبلغ يدوياً (المحسوب: {totalCalculated.toLocaleString()})
                        </p>
                    )}

                    <div className="pt-4 flex flex-col gap-3">
                        {!item.is_paid ? (
                            <button
                                onClick={() => { setLoading(true); onConfirm(item, amount, paidAt); }}
                                disabled={loading}
                                className="w-full py-4 bg-success text-white rounded-2xl font-black shadow-xl shadow-success/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2"
                            >
                                {loading ? <div className="w-6 h-6 border-4 border-white border-t-transparent rounded-full animate-spin"></div> : <><CheckCircle2 size={20} /> تأكيد صرف المبلغ</>}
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

export default TeacherEarnings;
