
import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  AlertCircle,
  Users,
  Download,
  Calendar,
  ChevronRight,
  Filter,
  ArrowUpRight,
  Wallet,
  RefreshCcw
} from 'lucide-react';
import { getFinancialSummary } from '../services/supabaseServices';
import { FinancialSummary, Phase, ACADEMIC_MAP, SUPPORT_SUBJECTS } from '../types';

const FinancialReports: React.FC = () => {
  const [data, setData] = useState<FinancialSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState((new Date().getMonth() + 1).toString());
  const [selectedPhase, setSelectedPhase] = useState<Phase | ''>('');
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [selectedYear, setSelectedYear] = useState<string>('');

  const fetchFinancials = async () => {
    setLoading(true);
    console.log("Najm Finance: Analyzing data with filters", { selectedMonth, selectedPhase, selectedSubject, selectedYear });
    try {
      const report = await getFinancialSummary({
        month: selectedMonth,
        phase: selectedPhase || undefined,
        subject_name: selectedSubject || undefined,
        school_year: selectedYear || undefined
      });
      setData(report);
    } catch (error) {
      console.error("Najm Finance: Analysis failed", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFinancials();

    const handleUpdate = () => {
      console.log("Najm Finance: Change detected, refreshing report...");
      fetchFinancials();
    };

    window.addEventListener('najm_payment_update', handleUpdate);
    return () => window.removeEventListener('najm_payment_update', handleUpdate);
  }, [selectedMonth, selectedPhase, selectedSubject, selectedYear]);

  const StatCard = ({ icon: Icon, label, value, subValue, color, suffix }: any) => (
    <div className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm flex flex-col justify-between group transition-all hover:shadow-xl hover:-translate-y-1">
      <div className="flex justify-between items-start">
        <div className={`p-4 rounded-2xl ${color} text-white shadow-lg`}>
          <Icon size={24} />
        </div>
        <div className="flex items-center gap-1 text-success font-black text-xs">
          <ArrowUpRight size={14} /> +{Math.floor(Math.random() * 10)}%
        </div>
      </div>
      <div className="mt-4">
        <p className="text-gray-400 text-[10px] font-black uppercase tracking-widest">{label}</p>
        <h3 className="text-2xl font-black text-gray-800 mt-1">{value?.toLocaleString() || '0'} <span className="text-xs">{suffix}</span></h3>
        <p className="text-gray-400 text-[9px] font-bold mt-1">{subValue}</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      <div className="flex flex-col gap-6 bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm">
        <div className="flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-5">
            <div className="w-14 h-14 bg-najmPurple/10 text-najmPurple rounded-2xl flex items-center justify-center shadow-inner">
              <BarChart3 size={32} />
            </div>
            <div>
              <h1 className="text-3xl font-black text-gray-800 tracking-tighter">تقارير المداخيل</h1>
              <p className="text-gray-500 font-bold mt-1">تتبع التحصيل المالي المباشر لمركز Najm</p>
            </div>
          </div>
          <div className="flex gap-4">
            <button onClick={fetchFinancials} className="p-3 bg-gray-50 text-najmPurple rounded-2xl border border-gray-100 hover:bg-white transition-all">
              <RefreshCcw size={20} className={loading ? 'animate-spin' : ''} />
            </button>
            <button className="bg-najmPurple text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 shadow-xl shadow-najmPurple/20 hover:scale-105 transition-all">
              <Download size={20} /> تصدير PDF
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-6 border-t border-gray-50">
          <div className="relative">
            <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 text-najmPurple" size={18} />
            <select
              value={selectedMonth}
              onChange={e => setSelectedMonth(e.target.value)}
              className="w-full pr-10 pl-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl font-black text-najmPurple outline-none appearance-none cursor-pointer hover:bg-najmPurple/5 transition-colors"
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                <option key={m} value={m}>شهر {m} - 2026</option>
              ))}
            </select>
          </div>

          <div className="relative">
            <Filter className="absolute right-3 top-1/2 -translate-y-1/2 text-najmPurple" size={18} />
            <select
              value={selectedPhase}
              onChange={e => {
                setSelectedPhase(e.target.value as Phase || '');
                setSelectedYear(''); // Reset year when phase changes
              }}
              className="w-full pr-10 pl-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl font-black text-najmPurple outline-none appearance-none cursor-pointer hover:bg-najmPurple/5 transition-colors"
            >
              <option value="">كل الأطوار</option>
              <option value="PRIMARY">ابتدائي</option>
              <option value="MIDDLE">متوسط</option>
              <option value="SECONDARY">ثانوي</option>
            </select>
          </div>

          <div className="relative">
            <Filter className="absolute right-3 top-1/2 -translate-y-1/2 text-najmPurple" size={18} />
            <select
              value={selectedSubject}
              onChange={e => setSelectedSubject(e.target.value)}
              className="w-full pr-10 pl-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl font-black text-najmPurple outline-none appearance-none cursor-pointer hover:bg-najmPurple/5 transition-colors"
            >
              <option value="">كل المواد</option>
              {SUPPORT_SUBJECTS.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div className="relative">
            <Filter className="absolute right-3 top-1/2 -translate-y-1/2 text-najmPurple" size={18} />
            <select
              value={selectedYear}
              onChange={e => setSelectedYear(e.target.value)}
              disabled={!selectedPhase}
              className="w-full pr-10 pl-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl font-black text-najmPurple outline-none appearance-none cursor-pointer hover:bg-najmPurple/5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="">كل السنوات</option>
              {selectedPhase && ACADEMIC_MAP[selectedPhase as keyof typeof ACADEMIC_MAP].map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading && !data ? (
        <div className="p-20 text-center animate-pulse font-black text-gray-400">جاري جلب وتحليل البيانات المالية...</div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard icon={TrendingUp} label="إجمالي المحصل" value={data?.total_income} suffix="دج" subValue="المداخيل الصافية المودعة" color="bg-najmPurple" />
            <StatCard icon={AlertCircle} label="المبالغ المعلقة" value={data?.total_unpaid} suffix="دج" subValue="إجمالي الديون قيد الانتظار" color="bg-danger" />
            <StatCard icon={Wallet} label="نسبة التحصيل" value={data?.collection_rate} suffix="%" subValue="كفاءة الدفع من إجمالي المتوقع" color="bg-success" />
            <StatCard icon={Users} label="طلبة متأخرون" value={data?.late_students_count} suffix="طالب" subValue="طلبة استهلكوا حصصاً لم يتم دفعها" color="bg-najmOrange" />
          </div>

          <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden">
            <div className="p-8 border-b border-gray-50 flex justify-between items-center bg-gray-50/20">
              <h2 className="text-xl font-black text-gray-800 flex items-center gap-3">
                <Filter className="text-najmPurple" size={20} /> تفاصيل المداخيل حسب {selectedSubject ? `المادة: ${selectedSubject}` : 'المواد'}
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="bg-gray-50/50">
                    <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest">المادة / اللغة</th>
                    <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">عدد الطلبة</th>
                    <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">المتوقع (دج)</th>
                    <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">المحصل (دج)</th>
                    <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">المتبقي (دين)</th>
                    <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest">مستوى الخطر</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {data?.report_entries.length === 0 ? (
                    <tr><td colSpan={6} className="p-20 text-center text-gray-400 font-bold italic">لا توجد بيانات مالية مسجلة لهذا الشهر</td></tr>
                  ) : (
                    data?.report_entries.map((entry, idx) => {
                      const isWarning = entry.remaining_amount > (entry.expected_amount * 0.4);
                      return (
                        <tr key={idx} className="group hover:bg-najmPurple/[0.02] transition-colors">
                          <td className="px-8 py-6">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center font-black text-najmPurple group-hover:bg-white transition-colors border border-gray-100">
                                {entry.subject_name[0]}
                              </div>
                              <span className="font-black text-gray-700">{entry.subject_name}</span>
                            </div>
                          </td>
                          <td className="px-8 py-6 text-center font-bold text-gray-500">{entry.student_count}</td>
                          <td className="px-8 py-6 text-center font-black text-gray-800">{entry.expected_amount.toLocaleString()}</td>
                          <td className="px-8 py-6 text-center font-black text-success">{entry.collected_amount.toLocaleString()}</td>
                          <td className="px-8 py-6 text-center font-black text-danger">{entry.remaining_amount.toLocaleString()}</td>
                          <td className="px-8 py-6">
                            <div className={`w-fit px-3 py-1 rounded-full text-[9px] font-black flex items-center gap-1.5 ${isWarning ? 'bg-danger/10 text-danger animate-pulse' : 'bg-success/10 text-success'}`}>
                              {isWarning ? <AlertCircle size={10} /> : <ChevronRight size={10} />}
                              {isWarning ? 'دين مرتفع' : 'تحصيل جيد'}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default FinancialReports;
