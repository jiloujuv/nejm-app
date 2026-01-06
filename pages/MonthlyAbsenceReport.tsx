import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Calendar, 
  Filter, 
  Download, 
  Search, 
  TrendingDown, 
  AlertTriangle, 
  CheckCircle2, 
  ChevronRight,
  User,
  BookOpen
} from 'lucide-react';
import { getMonthlyAbsenceReport } from '../services/supabaseServices';

const MonthlyAbsenceReport: React.FC = () => {
  const [reportData, setReportData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [searchTerm, setSearchTerm] = useState('');

  const fetchReport = async () => {
    setLoading(true);
    const data = await getMonthlyAbsenceReport(month, year);
    setReportData(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchReport();
  }, [month, year]);

  const filtered = reportData.filter(item => 
    item.student_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.subject_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-6 bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-danger/10 text-danger rounded-2xl flex items-center justify-center shadow-inner">
             <TrendingDown size={32} />
          </div>
          <div>
            <h1 className="text-3xl font-black text-gray-800">تقرير الغيابات الشهري</h1>
            <p className="text-gray-500 font-bold">تحليل الانضباط وتحديد نسب الغياب لكل طالب</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4">
           <div className="flex items-center gap-2 bg-gray-50 p-2 rounded-2xl">
              <Calendar size={18} className="text-najmPurple mr-2" />
              <select 
                value={month} 
                onChange={e => setMonth(Number(e.target.value))}
                className="bg-transparent border-none font-black text-najmPurple text-sm outline-none"
              >
                {Array.from({length: 12}, (_, i) => i + 1).map(m => <option key={m} value={m}>شهر {m}</option>)}
              </select>
              <select 
                value={year} 
                onChange={e => setYear(Number(e.target.value))}
                className="bg-transparent border-none font-black text-najmPurple text-sm outline-none"
              >
                <option value={2024}>2024</option>
                <option value={2025}>2025</option>
              </select>
           </div>
           <button className="bg-najmPurple text-white px-8 py-3.5 rounded-2xl font-black shadow-xl shadow-najmPurple/20 flex items-center gap-2 hover:scale-105 transition-all">
              <Download size={20} /> تصدير التقرير
           </button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         <div className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm flex items-center gap-6">
            <div className="w-16 h-16 bg-najmPurple/10 text-najmPurple rounded-2xl flex items-center justify-center">
               <FileText size={32} />
            </div>
            <div>
               <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">إجمالي السجلات</p>
               <h3 className="text-2xl font-black text-gray-800">{reportData.length} سجل مادة</h3>
            </div>
         </div>
         <div className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm flex items-center gap-6">
            <div className="w-16 h-16 bg-danger/10 text-danger rounded-2xl flex items-center justify-center">
               <AlertTriangle size={32} />
            </div>
            <div>
               <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">تنبيهات الغياب</p>
               <h3 className="text-2xl font-black text-danger">{reportData.filter(d => d.absence_rate > 25).length} طالب</h3>
            </div>
         </div>
         <div className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm flex items-center gap-6">
            <div className="w-16 h-16 bg-success/10 text-success rounded-2xl flex items-center justify-center">
               <CheckCircle2 size={32} />
            </div>
            <div>
               <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">انضباط ممتاز</p>
               <h3 className="text-2xl font-black text-success">{reportData.filter(d => d.absence_rate === 0).length} طالب</h3>
            </div>
         </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-8 border-b border-gray-50 flex justify-between items-center bg-gray-50/30">
           <h2 className="text-xl font-black text-gray-800 flex items-center gap-3">
              <Filter className="text-najmPurple" size={20} /> تفاصيل الانضباط الشهري
           </h2>
           <div className="relative w-64">
              <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-300" size={18} />
              <input 
                type="text" 
                placeholder="بحث سريع..." 
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pr-12 pl-4 py-3 bg-white border border-gray-100 rounded-xl font-bold text-gray-700 outline-none focus:ring-2 focus:ring-najmPurple/20" 
              />
           </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-gray-50/50">
                <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest">الطالب</th>
                <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">المادة</th>
                <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">إجمالي الحصص</th>
                <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">عدد الغيابات</th>
                <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">نسبة الغياب</th>
                <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest">الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr><td colSpan={6} className="px-8 py-20 text-center animate-pulse font-black text-gray-400">جاري تجميع البيانات...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={6} className="px-8 py-20 text-center text-gray-300 font-bold">لا توجد بيانات غياب لهذا الشهر</td></tr>
              ) : filtered.map((item, idx) => {
                const isHighAbsence = item.absence_rate > 25;
                return (
                  <tr key={idx} className={`group transition-colors ${isHighAbsence ? 'bg-danger/[0.02]' : 'hover:bg-gray-50'}`}>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm ${isHighAbsence ? 'bg-danger/10 text-danger' : 'bg-najmPurple/10 text-najmPurple'}`}>
                           <User size={18} />
                        </div>
                        <span className="font-black text-gray-800">{item.student_name}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6 text-center">
                       <div className="flex items-center justify-center gap-2">
                          <BookOpen size={14} className="text-gray-300" />
                          <span className="text-xs font-bold text-gray-600">{item.subject_name}</span>
                       </div>
                    </td>
                    <td className="px-8 py-6 text-center font-bold text-gray-500">{item.total_sessions}</td>
                    <td className="px-8 py-6 text-center font-black text-danger">{item.absences}</td>
                    <td className="px-8 py-6 text-center">
                       <div className="flex flex-col items-center gap-1">
                          <span className={`text-sm font-black ${isHighAbsence ? 'text-danger' : 'text-success'}`}>{item.absence_rate}%</span>
                          <div className="w-20 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                             <div className={`h-full ${isHighAbsence ? 'bg-danger' : 'bg-success'}`} style={{ width: `${item.absence_rate}%` }}></div>
                          </div>
                       </div>
                    </td>
                    <td className="px-8 py-6">
                       <div className={`px-4 py-1.5 rounded-full text-[10px] font-black flex items-center gap-2 w-fit ${isHighAbsence ? 'bg-danger/10 text-danger animate-pulse' : 'bg-success/10 text-success'}`}>
                          {isHighAbsence ? <AlertTriangle size={14} /> : <CheckCircle2 size={14} />}
                          {isHighAbsence ? 'غياب متكرر' : 'منضبط'}
                       </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default MonthlyAbsenceReport;