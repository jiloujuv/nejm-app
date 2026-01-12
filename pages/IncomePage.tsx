
import React, { useState, useEffect } from 'react';
import {
    TrendingUp,
    BookOpen,
    Languages,
    GraduationCap,
    Calculator,
    Calendar,
    Users,
    Wallet,
    Filter,
    ArrowUpRight,
    TrendingDown,
    ChevronDown,
    AlertCircle,
    ClipboardList
} from 'lucide-react';
import {
    getStudentSubjects,
    getAvailableCourses,
    getMonthlyNetIncome
} from '../services/supabaseServices';
import { StudentSubject, Course, RegistrationType, MonthlyNetIncome, ExpenseCategory } from '../types';

interface DetailItem {
    id: string;
    name: string;
    count: number;
    info: string;
    income: number;
}

const IncomePage: React.FC = () => {
    const [loading, setLoading] = useState(true);
    const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM
    const [monthlyData, setMonthlyData] = useState<MonthlyNetIncome | null>(null);
    const [activeFilter, setActiveFilter] = useState<RegistrationType | 'ALL' | 'OTHER'>('ALL');
    const [allSubjects, setAllSubjects] = useState<StudentSubject[]>([]);
    const [allCourses, setAllCourses] = useState<Course[]>([]);
    const [filteredDetails, setFilteredDetails] = useState<DetailItem[]>([]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                const [netIncome, subjects, courses] = await Promise.all([
                    getMonthlyNetIncome(selectedMonth),
                    getStudentSubjects(),
                    getAvailableCourses()
                ]);

                setMonthlyData(netIncome);
                setAllSubjects(subjects);
                setAllCourses(courses);
            } catch (error) {
                console.error("Error fetching income data:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [selectedMonth]);

    useEffect(() => {
        if (loading || !monthlyData) return;

        let details: DetailItem[] = [];

        // Note: For simplicity, the table still shows a general breakdown of subjects.
        // In a more advanced version, we could filter these subjects by the selected month's payments.

        if (activeFilter === 'TRAINING_COURSE' || activeFilter === 'ALL') {
            const trainingCourses = allCourses.filter(c => c.type === 'TRAINING_COURSE');
            const trainingDetails = trainingCourses.map(course => {
                const courseSubs = allSubjects.filter(s => s.registration_type === 'TRAINING_COURSE' && s.subject_name === course.name);
                const income = courseSubs.reduce((sum, s) => sum + (s.payment_status === 'PAID' ? s.total_amount : s.paid_amount), 0);

                let duration = 'غير محدد';
                if (course.duration_type === 'INTENSIVE') {
                    duration = `${course.duration_days} أيام (مكثف)`;
                } else if (course.duration_type === 'LONG') {
                    duration = `${course.duration_months} أشهر`;
                }

                return {
                    id: course.id,
                    name: course.name,
                    count: courseSubs.length,
                    info: duration,
                    income
                };
            });
            details = [...details, ...trainingDetails];
        }

        if (activeFilter === 'SUPPORT_LESSONS' || activeFilter === 'ALL') {
            const supportGroups: Record<string, { count: number, income: number, phase: string }> = {};
            allSubjects.filter(s => s.registration_type === 'SUPPORT_LESSONS').forEach(s => {
                const key = `${s.subject_name}-${s.phase}`;
                if (!supportGroups[key]) {
                    supportGroups[key] = { count: 0, income: 0, phase: s.phase || '' };
                }
                supportGroups[key].count += 1;
                supportGroups[key].income += (s.payment_status === 'PAID' ? s.total_amount : s.paid_amount);
            });

            const supportDetails = Object.entries(supportGroups).map(([key, data]) => ({
                id: key,
                name: key.split('-')[0],
                count: data.count,
                info: data.phase === 'PRIMARY' ? 'ابتدائي' : data.phase === 'MIDDLE' ? 'متوسط' : 'ثانوي',
                income: data.income
            }));
            details = [...details, ...supportDetails];
        }

        if (activeFilter === 'CONVERSATION' || activeFilter === 'ALL') {
            const convGroups: Record<string, { count: number, income: number, level: string }> = {};
            allSubjects.filter(s => s.registration_type === 'CONVERSATION').forEach(s => {
                const key = `${s.subject_name}-${s.level || 'NONE'}`;
                if (!convGroups[key]) {
                    convGroups[key] = { count: 0, income: 0, level: s.level || 'غير محدد' };
                }
                convGroups[key].count += 1;
                convGroups[key].income += (s.payment_status === 'PAID' ? s.total_amount : s.paid_amount);
            });

            const convDetails = Object.entries(convGroups).map(([key, data]) => ({
                id: key,
                name: key.split('-')[0],
                count: data.count,
                info: `مستوى ${data.level}`,
                income: data.income
            }));
            details = [...details, ...convDetails];
        }

        if (activeFilter === 'OTHER' || activeFilter === 'ALL') {
            const manualDetails = monthlyData.manualIncomeEntries.map((entry, idx) => ({
                id: `manual-${idx}`,
                name: entry.purpose,
                count: 1,
                info: entry.transaction_date,
                income: entry.amount
            }));
            details = [...details, ...manualDetails];
        }

        setFilteredDetails(details.sort((a, b) => b.income - a.income));
    }, [activeFilter, allSubjects, allCourses, loading, monthlyData]);

    const StatCard = ({ title, amount, subtext, icon: Icon, color, bg, isNegative = false }: { title: string, amount: number, subtext?: string, icon: any, color: string, bg: string, isNegative?: boolean }) => (
        <div className={`${bg} p-8 rounded-[2.5rem] border border-white/50 shadow-sm transition-all hover:shadow-xl group`}>
            <div className="flex justify-between items-start mb-4">
                <div className={`p-4 rounded-2xl ${color} text-white shadow-lg group-hover:scale-110 transition-transform`}>
                    <Icon size={24} />
                </div>
                {isNegative ? <TrendingDown size={20} className="text-red-400" /> : <TrendingUp size={20} className="text-green-400" />}
            </div>
            <p className="text-gray-500 font-bold text-[10px] uppercase tracking-widest mb-1">{title}</p>
            <h3 className={`text-2xl font-black ${isNegative ? 'text-red-600' : 'text-gray-800'}`}>
                {isNegative && '-'} {amount.toLocaleString()} <span className="text-xs">دج</span>
            </h3>
            {subtext && <p className="text-[10px] text-gray-400 font-bold mt-2">{subtext}</p>}
        </div>
    );

    if (loading || !monthlyData) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-najmPurple"></div>
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm">
                <div className="flex items-center gap-5">
                    <div className="w-16 h-16 bg-najmPurple/10 text-najmPurple rounded-[2rem] flex items-center justify-center shadow-inner">
                        <Calculator size={36} />
                    </div>
                    <div>
                        <h1 className="text-3xl font-black text-gray-800 tracking-tight">تحليل الأرباح الشهري</h1>
                        <p className="text-gray-500 font-bold mt-1 tracking-tight">متابعة المداخيل والمصاريف والصافي المالي</p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                    <div className="relative group">
                        <Calendar className="absolute right-4 top-1/2 -translate-y-1/2 text-najmPurple group-hover:scale-110 transition-transform" size={20} />
                        <select
                            value={selectedMonth}
                            onChange={e => setSelectedMonth(e.target.value)}
                            className="pr-12 pl-6 py-4 bg-gray-50 border border-transparent rounded-2xl font-black text-najmPurple outline-none appearance-none cursor-pointer hover:bg-white hover:border-najmPurple/20 transition-all shadow-sm"
                        >
                            {Array.from({ length: 12 }, (_, i) => {
                                const d = new Date();
                                d.setMonth(d.getMonth() - i);
                                const val = d.toISOString().slice(0, 7);
                                const label = new Intl.DateTimeFormat('ar-DZ', { month: 'long', year: 'numeric' }).format(d);
                                return <option key={val} value={val}>{label}</option>;
                            })}
                        </select>
                        <ChevronDown className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
                    </div>

                    <div className={`px-8 py-4 rounded-2xl flex flex-col items-end shadow-lg transition-all ${monthlyData.netProfit >= 0 ? 'bg-success shadow-success/20' : 'bg-red-500 shadow-red-500/20'}`}>
                        <p className="text-[9px] font-black text-white/70 uppercase tracking-[2px]">صافي الأرباح</p>
                        <h2 className="text-2xl font-black text-white">{monthlyData.netProfit.toLocaleString()} <span className="text-xs">دج</span></h2>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                    title="إجمالي المداخيل"
                    amount={monthlyData.totalIncome}
                    icon={Wallet}
                    color="bg-green-500"
                    bg="bg-green-50"
                    subtext={`${monthlyData.studentIncome.toLocaleString()} دج (طلبة) + ${monthlyData.manualIncome.toLocaleString()} دج (أخرى)`}
                />
                <StatCard
                    title="أجور الأساتذة"
                    amount={monthlyData.teacherSalaries}
                    icon={Users}
                    color="bg-blue-500"
                    bg="bg-blue-50"
                    isNegative
                    subtext="مستحقات الأساتذة المحولة"
                />
                <StatCard
                    title="أجور الموظفين"
                    amount={monthlyData.staffSalaries}
                    icon={BookOpen}
                    color="bg-orange-500"
                    bg="bg-orange-50"
                    isNegative
                    subtext="رواتب العاملين والإدارة"
                />
                <StatCard
                    title="المصاريف التشغيلية"
                    amount={monthlyData.totalExpenses - monthlyData.teacherSalaries - monthlyData.staffSalaries}
                    icon={TrendingDown}
                    color="bg-red-500"
                    bg="bg-red-50"
                    isNegative
                    subtext="كراء، كهرباء، إشهار، ونثريات"
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-8">
                    <div className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden">
                        <div className="p-8 border-b border-gray-50 flex items-center justify-between bg-gray-50/30">
                            <h2 className="text-xl font-black text-gray-800 flex items-center gap-3">
                                <ClipboardList className="text-najmPurple" size={24} />
                                تفصيل المداخيل حسب الصنف
                            </h2>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => setActiveFilter('ALL')}
                                    className={`px-4 py-2 rounded-xl text-xs font-black transition-all ${activeFilter === 'ALL' ? 'bg-najmPurple text-white' : 'bg-white text-gray-400 hover:bg-gray-50 border border-gray-100'}`}
                                >الكل</button>
                                <button
                                    onClick={() => setActiveFilter('TRAINING_COURSE')}
                                    className={`px-4 py-2 rounded-xl text-xs font-black transition-all ${activeFilter === 'TRAINING_COURSE' ? 'bg-purple-500 text-white' : 'bg-white text-gray-400 hover:bg-gray-50 border border-gray-100'}`}
                                >دورات</button>
                                <button
                                    onClick={() => setActiveFilter('OTHER')}
                                    className={`px-4 py-2 rounded-xl text-xs font-black transition-all ${activeFilter === 'OTHER' ? 'bg-orange-500 text-white' : 'bg-white text-gray-400 hover:bg-gray-50 border border-gray-100'}`}
                                >أخرى</button>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-right border-collapse">
                                <thead>
                                    <tr className="bg-gray-50/50">
                                        <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest">المادة / الدورة</th>
                                        <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">الطلبة</th>
                                        <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest">المعلومات</th>
                                        <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest text-left">المدخول</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50">
                                    {filteredDetails.map((item) => (
                                        <tr key={item.id} className="hover:bg-gray-50/50 transition-colors group">
                                            <td className="px-8 py-5">
                                                <span className="font-bold text-gray-700">{item.name}</span>
                                            </td>
                                            <td className="px-8 py-5 text-center font-bold text-gray-400">{item.count}</td>
                                            <td className="px-8 py-5">
                                                <span className="px-3 py-1 bg-gray-50 text-gray-400 rounded-lg text-[10px] font-black">{item.info}</span>
                                            </td>
                                            <td className="px-8 py-5 text-left font-black text-najmPurple uppercase">{item.income.toLocaleString()} دج</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                <div className="space-y-6">
                    <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm">
                        <h2 className="text-xl font-black text-gray-800 mb-6 flex items-center gap-3">
                            <TrendingDown className="text-red-500" size={24} />
                            تفصيل المصاريف
                        </h2>
                        <div className="space-y-4">
                            {Object.entries(monthlyData.expensesByCategory).map(([cat, amount]) => (
                                <div key={cat} className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl hover:bg-white hover:shadow-md transition-all border border-transparent hover:border-gray-100">
                                    <div className="flex items-center gap-3">
                                        <div className="w-2 h-2 rounded-full bg-red-400"></div>
                                        <span className="font-bold text-gray-600">{cat}</span>
                                    </div>
                                    <span className="font-black text-gray-800">{amount.toLocaleString()} دج</span>
                                </div>
                            ))}
                            {monthlyData.otherExpenses > 0 && (
                                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-transparent">
                                    <div className="flex items-center gap-3">
                                        <div className="w-2 h-2 rounded-full bg-gray-300"></div>
                                        <span className="font-bold text-gray-400">مصاريف أخرى</span>
                                    </div>
                                    <span className="font-black text-gray-400">{monthlyData.otherExpenses.toLocaleString()} دج</span>
                                </div>
                            )}
                        </div>

                        <div className="mt-8 pt-6 border-t border-gray-100">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-bold text-gray-400">إجمالي المصاريف</span>
                                <span className="text-lg font-black text-red-600">{monthlyData.totalExpenses.toLocaleString()} دج</span>
                            </div>
                            <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                                <div
                                    className="bg-red-500 h-full rounded-full"
                                    style={{ width: `${Math.min(100, (monthlyData.totalExpenses / (monthlyData.totalIncome || 1)) * 100)}%` }}
                                ></div>
                            </div>
                            <p className="text-[10px] text-gray-400 font-bold mt-2">
                                تمثل {((monthlyData.totalExpenses / (monthlyData.totalIncome || 1)) * 100).toFixed(1)}% من إجمالي المداخيل
                            </p>
                        </div>
                    </div>

                    <div className="bg-najmPurple/5 p-6 rounded-[2rem] border border-najmPurple/10">
                        <div className="flex items-start gap-4 text-najmPurple">
                            <AlertCircle size={24} className="flex-shrink-0 mt-1" />
                            <div>
                                <p className="text-xs font-black uppercase tracking-widest mb-1 opacity-60">نصيحة مالية</p>
                                <p className="text-sm font-bold leading-relaxed">
                                    صافي الأرباح يعتمد على دقة تسجيل المصاريف في صفحة "إدارة النقود". يرجى التأكد من تصنيف جميع المخارج المالية.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default IncomePage;
