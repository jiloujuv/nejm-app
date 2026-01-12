import React, { useState, useEffect } from 'react';
import {
    Calendar,
    TrendingUp,
    TrendingDown,
    Wallet,
    CheckCircle2,
    Clock,
    AlertCircle,
    ChevronRight,
    ChevronLeft,
    Pencil,
    X,
    Save
} from 'lucide-react';
import { getDailyAccounting, confirmDailyHandover } from '../services/supabaseServices';
import { DailyAccounting, RegistrationType } from '../types';

const DailyCollection: React.FC = () => {
    const [rangeType, setRangeType] = useState<'DAY' | 'WEEK' | '15DAYS' | '30DAYS' | '3MONTHS' | 'CUSTOM'>('DAY');
    const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
    const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
    const [filterType, setFilterType] = useState<'ALL' | 'SUPPORT_LESSONS' | 'CONVERSATION' | 'TRAINING_COURSE'>('ALL');
    const [data, setData] = useState<DailyAccounting | null>(null);
    const [loading, setLoading] = useState(true);
    const [confirming, setConfirming] = useState(false);
    const [isEditingHandover, setIsEditingHandover] = useState(false);
    const [editedAmount, setEditedAmount] = useState<number>(0);

    const fetchData = async () => {
        setLoading(true);
        try {
            let start = startDate;
            let end = startDate;

            if (rangeType === 'WEEK') {
                const d = new Date(startDate);
                d.setDate(d.getDate() - 6);
                start = d.toISOString().split('T')[0];
                end = startDate;
            } else if (rangeType === '15DAYS') {
                const d = new Date(startDate);
                d.setDate(d.getDate() - 14);
                start = d.toISOString().split('T')[0];
                end = startDate;
            } else if (rangeType === '30DAYS') {
                const d = new Date(startDate);
                d.setDate(d.getDate() - 29);
                start = d.toISOString().split('T')[0];
                end = startDate;
            } else if (rangeType === '3MONTHS') {
                const d = new Date(startDate);
                d.setMonth(d.getMonth() - 3);
                start = d.toISOString().split('T')[0];
                end = startDate;
            } else if (rangeType === 'CUSTOM') {
                start = startDate;
                end = endDate;
            }

            const result = await getDailyAccounting(start, end, filterType);
            setData(result);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();

        const handleUpdate = () => fetchData();
        window.addEventListener('najm_payment_update', handleUpdate);
        window.addEventListener('najm_cash_update', handleUpdate);

        return () => {
            window.removeEventListener('najm_payment_update', handleUpdate);
            window.removeEventListener('najm_cash_update', handleUpdate);
        };
    }, [startDate, endDate, filterType, rangeType]);

    const handleConfirm = async () => {
        if (!data) return;
        if (!window.confirm(`هل أنت متأكد من استلام مبلغ ${data.net_balance.toLocaleString()} دج؟`)) return;

        setConfirming(true);
        try {
            await confirmDailyHandover(startDate, data.net_balance);
            alert('تم تأكيد الاستلام بنجاح ✅');
            fetchData();
        } catch (error) {
            alert('فشل تأكيد الاستلام ❌');
        } finally {
            setConfirming(false);
        }
    };

    const handleUpdateHandover = async () => {
        if (!data || !data.handover) return;
        setConfirming(true);
        try {
            await confirmDailyHandover(startDate, editedAmount);
            alert('تم تحديث المبلغ بنجاح ✅');
            setIsEditingHandover(false);
            fetchData();
        } catch (error) {
            alert('فشل تحديث المبلغ ❌');
        } finally {
            setConfirming(false);
        }
    };

    const changeDate = (days: number) => {
        const d = new Date(startDate);
        d.setDate(d.getDate() + days);
        setStartDate(d.toISOString().split('T')[0]);
        if (rangeType === 'DAY') setEndDate(d.toISOString().split('T')[0]);
    };

    return (
        <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
            {/* Header Area */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h2 className="text-3xl font-black text-gray-800 tracking-tight">التحصيل اليومي</h2>
                    <p className="text-gray-400 font-bold mt-1">متابعة المداخيل والمخارج وتأكيد الاستلام اليومي</p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <select
                        value={rangeType}
                        onChange={(e) => setRangeType(e.target.value as any)}
                        className="px-4 py-2 bg-white border border-gray-100 rounded-2xl shadow-sm outline-none font-black text-gray-700 focus:ring-2 focus:ring-najmPurple/20"
                    >
                        <option value="DAY">يوم محدد</option>
                        <option value="WEEK">أسبوع</option>
                        <option value="15DAYS">15 يوم</option>
                        <option value="30DAYS">30 يوم</option>
                        <option value="3MONTHS">3 أشهر</option>
                        <option value="CUSTOM">مخصص</option>
                    </select>

                    <select
                        value={filterType}
                        onChange={(e) => setFilterType(e.target.value as any)}
                        className="px-4 py-2 bg-white border border-gray-100 rounded-2xl shadow-sm outline-none font-black text-gray-700 focus:ring-2 focus:ring-najmPurple/20"
                    >
                        <option value="ALL">كل المداخيل</option>
                        <option value="SUPPORT_LESSONS">دروس الدعم</option>
                        <option value="CONVERSATION">المحادثة</option>
                        <option value="TRAINING_COURSE">دورات تكوينية</option>
                    </select>

                    <div className="flex items-center gap-3 bg-white p-2 rounded-2xl shadow-sm border border-gray-100">
                        <button
                            onClick={() => changeDate(-1)}
                            className="p-2 hover:bg-gray-50 rounded-xl transition-colors text-gray-400"
                        >
                            <ChevronRight size={20} />
                        </button>

                        <div className="flex items-center gap-2 px-4 border-x border-gray-100">
                            <Calendar size={18} className="text-najmPurple" />
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => {
                                    setStartDate(e.target.value);
                                    if (rangeType === 'DAY') setEndDate(e.target.value);
                                }}
                                className="outline-none font-black text-gray-700 bg-transparent"
                            />
                            {rangeType === 'CUSTOM' && (
                                <>
                                    <span className="text-gray-300 mx-2">إلى</span>
                                    <input
                                        type="date"
                                        value={endDate}
                                        onChange={(e) => setEndDate(e.target.value)}
                                        className="outline-none font-black text-gray-700 bg-transparent"
                                    />
                                </>
                            )}
                        </div>

                        <button
                            onClick={() => changeDate(1)}
                            className="p-2 hover:bg-gray-50 rounded-xl transition-colors text-gray-400"
                        >
                            <ChevronLeft size={20} />
                        </button>
                    </div>
                </div>
            </div>

            {loading ? (
                <div className="py-32 flex flex-col items-center justify-center gap-4 bg-white rounded-[3rem] border border-gray-100 shadow-sm">
                    <div className="w-12 h-12 border-4 border-najmPurple border-t-transparent rounded-full animate-spin"></div>
                    <p className="font-black text-gray-400">جاري حساب المبالغ...</p>
                </div>
            ) : data && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Main Stats */}
                    <div className="lg:col-span-2 space-y-8">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm hover:shadow-xl transition-all group">
                                <div className="flex items-center justify-between mb-4">
                                    <div className="w-14 h-14 bg-najmPurple/10 rounded-2xl flex items-center justify-center text-najmPurple group-hover:scale-110 transition-transform">
                                        <TrendingUp size={28} />
                                    </div>
                                    <span className="text-[10px] font-black text-najmPurple bg-najmPurple/10 px-3 py-1 rounded-full tracking-widest uppercase">مداخيل الطلاب</span>
                                </div>
                                <h3 className="text-3xl font-black text-gray-800">{data.student_payments.toLocaleString()} <span className="text-sm text-gray-400">دج</span></h3>
                                <p className="text-sm font-bold text-gray-400 mt-1">إجمالي دفعات الطلاب للفترة</p>
                            </div>

                            <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm hover:shadow-xl transition-all group">
                                <div className="flex items-center justify-between mb-4">
                                    <div className="w-14 h-14 bg-success/10 rounded-2xl flex items-center justify-center text-success group-hover:scale-110 transition-transform">
                                        <TrendingUp size={28} />
                                    </div>
                                    <span className="text-[10px] font-black text-success bg-success/10 px-3 py-1 rounded-full tracking-widest uppercase">مداخيل أخرى</span>
                                </div>
                                <h3 className="text-3xl font-black text-gray-800">{data.cash_in.toLocaleString()} <span className="text-sm text-gray-400">دج</span></h3>
                                <p className="text-sm font-bold text-gray-400 mt-1">إجمالي المداخيل النقدية الأخرى</p>
                            </div>

                            <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm hover:shadow-xl transition-all group">
                                <div className="flex items-center justify-between mb-4">
                                    <div className="w-14 h-14 bg-danger/10 rounded-2xl flex items-center justify-center text-danger group-hover:scale-110 transition-transform">
                                        <TrendingDown size={28} />
                                    </div>
                                    <span className="text-[10px] font-black text-danger bg-danger/10 px-3 py-1 rounded-full tracking-widest uppercase">المصاريف</span>
                                </div>
                                <h3 className="text-3xl font-black text-gray-800">{data.cash_out.toLocaleString()} <span className="text-sm text-gray-400">دج</span></h3>
                                <p className="text-sm font-bold text-gray-400 mt-1">إجمالي المصاريف والمخارج</p>
                            </div>

                            <div className="bg-najmPurple p-8 rounded-[2.5rem] shadow-2xl shadow-najmPurple/20 transform hover:-translate-y-1 transition-all text-white">
                                <div className="flex items-center justify-between mb-4">
                                    <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center">
                                        <Wallet size={28} />
                                    </div>
                                    <span className="text-[10px] font-black bg-white/20 px-3 py-1 rounded-full tracking-widest uppercase">الصافي المتوقع</span>
                                </div>
                                <h3 className="text-4xl font-black">{data.net_balance.toLocaleString()} <span className="text-sm opacity-60">دج</span></h3>
                                <p className="text-sm font-bold opacity-80 mt-1">المبلغ الواجب توفره في الصندوق</p>
                            </div>
                        </div>
                    </div>

                    {/* Status & Confirmation Area */}
                    <div className="space-y-6">
                        <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm h-full flex flex-col">
                            <h3 className="text-xl font-black text-gray-800 mb-6 flex items-center gap-2">
                                <CheckCircle2 size={24} className="text-najmPurple" /> حالة الاستلام
                            </h3>

                            <div className="flex-1 flex flex-col items-center justify-center text-center space-y-6">
                                {rangeType === 'DAY' ? (
                                    <>
                                        {data.handover?.is_received && (
                                            <div className="pt-2 w-full">
                                                <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 text-right relative group">
                                                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">المبلغ المستلم سابقاً</p>
                                                    {isEditingHandover ? (
                                                        <div className="flex items-center gap-2">
                                                            <input
                                                                type="number"
                                                                value={editedAmount}
                                                                onChange={(e) => setEditedAmount(Number(e.target.value))}
                                                                className="flex-1 bg-white border border-najmPurple/30 rounded-lg px-2 py-1 text-lg font-black outline-none focus:ring-2 focus:ring-najmPurple/20"
                                                                autoFocus
                                                            />
                                                            <button
                                                                onClick={handleUpdateHandover}
                                                                disabled={confirming}
                                                                className="p-2 bg-success text-white rounded-lg hover:bg-success/90 transition-all"
                                                            >
                                                                <Save size={16} />
                                                            </button>
                                                            <button
                                                                onClick={() => setIsEditingHandover(false)}
                                                                className="p-2 bg-gray-200 text-gray-500 rounded-lg hover:bg-gray-300 transition-all"
                                                            >
                                                                <X size={16} />
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <div className="flex items-center justify-between">
                                                            <p className="text-xl font-black text-gray-800">{data.handover.total_collected.toLocaleString()} دج</p>
                                                            <button
                                                                onClick={() => {
                                                                    setEditedAmount(data.handover!.total_collected);
                                                                    setIsEditingHandover(true);
                                                                }}
                                                                className="flex items-center gap-1.5 px-3 py-1.5 text-najmPurple bg-najmPurple/5 hover:bg-najmPurple/10 rounded-xl transition-all font-black text-[10px]"
                                                                title="تعديل المبلغ"
                                                            >
                                                                <Pencil size={12} />
                                                                تعديل
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        {data.handover?.is_received && data.net_balance === data.handover.total_collected ? (
                                            <>
                                                <div className="w-24 h-24 bg-success/10 rounded-full flex items-center justify-center text-success animate-in zoom-in duration-500">
                                                    <CheckCircle2 size={56} />
                                                </div>
                                                <div>
                                                    <p className="text-2xl font-black text-success">تم الاستلام بنجاح</p>
                                                    <p className="text-sm font-bold text-gray-400 mt-2">
                                                        تاريخ التأكيد: {new Date(data.handover.received_at!).toLocaleString('ar-DZ')}
                                                    </p>
                                                </div>
                                            </>
                                        ) : (
                                            <>
                                                {data.handover?.is_received ? (
                                                    <div className="flex flex-col items-center gap-2 mb-2">
                                                        <div className="w-16 h-16 bg-najmOrange/10 rounded-full flex items-center justify-center text-najmOrange">
                                                            <AlertCircle size={32} />
                                                        </div>
                                                        <div className="bg-najmOrange/10 border border-najmOrange/20 p-4 rounded-2xl text-right w-full">
                                                            <p className="text-xs font-black text-najmOrange mb-1">⚠️ مبالغ جديدة مكتشفة بعد الاستلام</p>
                                                            <p className="text-sm font-bold text-gray-600">
                                                                لقد قمت باستلام <span className="text-gray-900">{data.handover.total_collected.toLocaleString()} دج</span> سابقاً.
                                                                هناك مبلغ إضافي <span className="font-black text-najmPurple">{(data.net_balance - data.handover.total_collected).toLocaleString()} دج</span> بانتظار التأكيد.
                                                            </p>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="w-24 h-24 bg-najmOrange/10 rounded-full flex items-center justify-center text-najmOrange">
                                                        <Clock size={56} />
                                                    </div>
                                                )}

                                                <div>
                                                    <p className="text-2xl font-black text-najmOrange uppercase tracking-tighter">
                                                        {data.handover?.is_received ? 'تحديث الاستلام' : 'قيد انتظار الاستلام'}
                                                    </p>
                                                    <p className="text-sm font-bold text-gray-400 mt-2 leading-relaxed">
                                                        يجب على المدير التأكد من تطابق المبلغ الفعلي مع الصافي المتوقع قبل الضغط على زر الاستلام.
                                                    </p>
                                                </div>

                                                <button
                                                    onClick={handleConfirm}
                                                    disabled={confirming || data.net_balance <= (data.handover?.total_collected || 0)}
                                                    className="w-full py-5 bg-najmPurple text-white rounded-[1.5rem] font-black text-lg shadow-xl shadow-najmPurple/30 hover:shadow-2xl hover:bg-najmPurple/90 disabled:opacity-50 disabled:shadow-none transition-all flex items-center justify-center gap-3"
                                                >
                                                    {confirming ? (
                                                        <div className="w-6 h-6 border-3 border-white border-t-transparent rounded-full animate-spin"></div>
                                                    ) : (
                                                        <CheckCircle2 size={24} />
                                                    )}
                                                    {data.handover?.is_received ? 'تأكيد استلام المبلغ الإضافي' : 'تأكيد استلام المبلغ'}
                                                </button>

                                                {data.net_balance <= 0 && (
                                                    <p className="text-[10px] font-bold text-danger flex items-center gap-1.5">
                                                        <AlertCircle size={12} /> لا يمكن تأكيد الاستلام لقيمة صفرية أو سالبة
                                                    </p>
                                                )}
                                            </>
                                        )}
                                    </>
                                ) : (
                                    <>
                                        <div className="w-24 h-24 bg-najmPurple/10 rounded-full flex items-center justify-center text-najmPurple">
                                            <Calendar size={56} />
                                        </div>
                                        <div>
                                            <p className="text-2xl font-black text-najmPurple uppercase">ملخص الفترة</p>
                                            <p className="text-sm font-bold text-gray-400 mt-2 leading-relaxed">
                                                إجمالي الأيام: {Math.max(1, Math.ceil((new Date(data.end_date!).getTime() - new Date(data.date).getTime()) / (1000 * 60 * 60 * 24)) + 1)}
                                            </p>
                                        </div>

                                        <div className="space-y-4 w-full pt-4">
                                            <div className="flex items-center justify-between p-4 bg-success/10 rounded-2xl border border-success/20">
                                                <div className="text-right">
                                                    <p className="text-[10px] font-black text-success uppercase tracking-widest">المبالغ المستلمة</p>
                                                    <p className="text-xl font-black text-success">{data.handover_summary?.total_confirmed.toLocaleString()} دج</p>
                                                </div>
                                            </div>

                                            {data.handover_summary?.days_pending! > 0 && (
                                                <div className="flex items-center justify-between p-4 bg-najmOrange/10 rounded-2xl border border-najmOrange/20">
                                                    <div className="text-right">
                                                        <p className="text-[10px] font-black text-najmOrange uppercase tracking-widest">أيام بانتظار الاستلام</p>
                                                        <p className="text-sm font-bold text-gray-600">{data.handover_summary?.days_pending} يوم</p>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DailyCollection;
