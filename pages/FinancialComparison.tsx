
import React, { useState, useEffect } from 'react';
import { 
  ArrowUpRight, 
  ArrowDownRight, 
  BarChart, 
  Calendar, 
  TrendingUp, 
  TrendingDown, 
  Activity,
  History,
  Filter
} from 'lucide-react';
import { getMonthlyComparison, checkPermission } from '../services/supabaseServices';
import { MonthlyComparison } from '../types';

const FinancialComparison: React.FC = () => {
  const [data, setData] = useState<MonthlyComparison | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasPermission, setHasPermission] = useState(false);

  useEffect(() => {
    const fetch = async () => {
      const allowed = await checkPermission('VIEW_REPORTS');
      setHasPermission(allowed);
      if (allowed) {
        const comp = await getMonthlyComparison();
        setData(comp);
      }
      setLoading(false);
    };
    fetch();
  }, []);

  if (loading) return <div className="p-20 text-center animate-pulse font-black text-gray-400">جاري مقارنة البيانات المالية...</div>;
  if (!hasPermission) return <div className="p-20 text-center text-danger font-black">عذراً، ليس لديك صلاحية للوصول للتقارير المالية.</div>;

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      <div className="flex flex-col md:flex-row justify-between items-end gap-6 bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm">
        <div>
          <h1 className="text-3xl font-black text-gray-800">تحليلات النمو المالي</h1>
          <p className="text-gray-500 font-bold mt-1">مقارنة الأداء الشهري وتتبع منحنى المداخيل</p>
        </div>
        <div className="flex gap-4">
           <button className="bg-najmPurple/5 text-najmPurple px-6 py-3 rounded-2xl font-black text-xs flex items-center gap-2 border border-najmPurple/10 hover:bg-najmPurple hover:text-white transition-all">
             <Filter size={18} /> تصفية النتائج
           </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm space-y-4">
           <div className="flex justify-between items-start">
              <div className="p-3 bg-najmPurple/10 text-najmPurple rounded-xl"><TrendingUp size={24}/></div>
              <div className={`flex items-center gap-1 font-black text-sm ${data?.growthRate! >= 0 ? 'text-success' : 'text-danger'}`}>
                 {data?.growthRate! >= 0 ? <ArrowUpRight size={18}/> : <ArrowDownRight size={18}/>}
                 {data?.growthRate}%
              </div>
           </div>
           <div>
              <p className="text-gray-400 text-[10px] font-black uppercase tracking-widest">تطور المداخيل</p>
              <h3 className="text-2xl font-black text-gray-800 mt-1">{data?.currentMonth.actual_revenue.toLocaleString()} دج</h3>
              <p className="text-gray-400 text-[9px] font-bold mt-1">مقارنة بـ {data?.previousMonth.actual_revenue.toLocaleString()} دج الشهر الماضي</p>
           </div>
        </div>

        <div className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm space-y-4">
           <div className="flex justify-between items-start">
              <div className="p-3 bg-success/10 text-success rounded-xl"><Activity size={24}/></div>
              <span className="text-[10px] font-black text-success bg-success/5 px-2 py-1 rounded-lg">تحصيل نشط</span>
           </div>
           <div>
              <p className="text-gray-400 text-[10px] font-black uppercase tracking-widest">كفاءة التحصيل</p>
              <h3 className="text-2xl font-black text-gray-800 mt-1">{Math.round((data?.currentMonth.actual_revenue! / data?.currentMonth.expected_revenue!) * 100)}%</h3>
              <p className="text-gray-400 text-[9px] font-bold mt-1">نسبة المبالغ المحصلة من إجمالي المتوقع</p>
           </div>
        </div>

        <div className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm space-y-4">
           <div className="flex justify-between items-start">
              <div className="p-3 bg-najmOrange/10 text-najmOrange rounded-xl"><Calendar size={24}/></div>
           </div>
           <div>
              <p className="text-gray-400 text-[10px] font-black uppercase tracking-widest">المعدل الشهري</p>
              <h3 className="text-2xl font-black text-gray-800 mt-1">
                {(data?.history.reduce((a, b) => a + b.actual_revenue, 0)! / data?.history.length!).toLocaleString()} دج
              </h3>
              <p className="text-gray-400 text-[9px] font-bold mt-1">متوسط المداخيل لآخر {data?.history.length} أشهر</p>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
         <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm">
            <h2 className="text-xl font-black text-gray-800 mb-6 flex items-center gap-3">
               <History className="text-najmPurple" size={24} /> سجل المداخيل التاريخي
            </h2>
            <div className="space-y-4">
               {data?.history.map((h, i) => (
                 <div key={i} className="flex items-center gap-4 p-4 hover:bg-gray-50 rounded-2xl transition-all border border-transparent hover:border-gray-100">
                    <div className="w-12 h-12 bg-gray-50 rounded-xl flex flex-col items-center justify-center font-black text-xs text-gray-400">
                       <span>شهر</span>
                       <span className="text-najmPurple">{h.month}</span>
                    </div>
                    <div className="flex-1">
                       <div className="flex justify-between items-center mb-1.5">
                          <span className="text-xs font-black text-gray-700">{h.actual_revenue.toLocaleString()} دج محصل</span>
                          <span className="text-[9px] font-bold text-gray-400">من أصل {h.expected_revenue.toLocaleString()} دج</span>
                       </div>
                       <div className="h-2 bg-gray-50 rounded-full overflow-hidden">
                          <div className="h-full bg-najmPurple rounded-full" style={{ width: `${(h.actual_revenue / h.expected_revenue) * 100}%` }}></div>
                       </div>
                    </div>
                 </div>
               ))}
            </div>
         </div>

         <div className="bg-gradient-to-br from-najmPurple to-[#4a2472] p-10 rounded-[2.5rem] text-white shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-10 opacity-10 group-hover:scale-125 transition-transform duration-700">
               <BarChart size={200} />
            </div>
            <div className="relative z-10 space-y-8">
               <div>
                  <h2 className="text-3xl font-black">رؤية تحليلية</h2>
                  <p className="text-white/60 font-bold mt-2">ملاحظات الذكاء الاصطناعي للأداء المالي</p>
               </div>
               
               <div className="space-y-4">
                  <div className="bg-white/10 p-4 rounded-2xl backdrop-blur-md border border-white/10">
                     <p className="text-sm font-black flex items-center gap-2 mb-1">
                        <TrendingUp size={16} /> استقرار النمو
                     </p>
                     <p className="text-[11px] text-white/70 leading-relaxed font-bold">
                        يظهر التقرير استقراراً في مداخيل دروس الدعم بنسبة نمو {data?.growthRate}% مقارنة بالشهر الماضي. يوصى بالتركيز على تحصيل المبالغ المتأخرة لرفع نسبة السيولة.
                     </p>
                  </div>
                  
                  <div className="bg-white/10 p-4 rounded-2xl backdrop-blur-md border border-white/10">
                     <p className="text-sm font-black flex items-center gap-2 mb-1">
                        <ArrowUpRight size={16} /> أفضل أداء
                     </p>
                     <p className="text-[11px] text-white/70 leading-relaxed font-bold">
                        شهد الشهر الحالي أعلى نسبة تحصيل ({(data?.currentMonth.actual_revenue! / data?.currentMonth.expected_revenue! * 100).toFixed(0)}%) مما يدل على تحسن في كفاءة المتابعة المالية للطلبة.
                     </p>
                  </div>
               </div>
            </div>
         </div>
      </div>
    </div>
  );
};

export default FinancialComparison;
