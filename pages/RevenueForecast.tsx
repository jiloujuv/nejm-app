
import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Target, 
  Calendar, 
  BarChart3, 
  TrendingUp, 
  ShieldCheck, 
  Users,
  Info,
  ChevronLeft
} from 'lucide-react';
import { getRevenueForecast, checkPermission } from '../services/supabaseServices';
import { RevenueForecast as ForecastType } from '../types';

const RevenueForecast: React.FC = () => {
  const [data, setData] = useState<ForecastType | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasPermission, setHasPermission] = useState(false);

  useEffect(() => {
    const fetch = async () => {
      const allowed = await checkPermission('VIEW_REPORTS');
      setHasPermission(allowed);
      if (allowed) {
        const forecast = await getRevenueForecast();
        setData(forecast);
      }
      setLoading(false);
    };
    fetch();
  }, []);

  if (loading) return <div className="p-20 text-center animate-pulse font-black text-gray-400">جاري توقع المداخيل المستقبلية...</div>;
  if (!hasPermission) return <div className="p-20 text-center text-danger font-black">عذراً، ليس لديك صلاحية للوصول لتوقعات المداخيل.</div>;

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      <div className="flex flex-col md:flex-row justify-between items-center gap-6 bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm">
        <div className="flex items-center gap-5">
           <div className="w-16 h-16 bg-najmOrange/10 text-najmOrange rounded-2xl flex items-center justify-center shadow-inner">
             <Sparkles size={32} />
           </div>
           <div>
             <h1 className="text-3xl font-black text-gray-800">توقعات المداخيل الذكية</h1>
             <p className="text-gray-500 font-bold">بناءً على متوسط التحصيل والاشتراكات النشطة</p>
           </div>
        </div>
        <div className="flex items-center gap-2 bg-gray-50 px-6 py-3 rounded-2xl">
           <ShieldCheck className="text-success" size={20} />
           <div className="text-right">
              <p className="text-[9px] font-black text-gray-400 uppercase">مؤشر الثقة</p>
              <p className={`text-xs font-black ${data?.confidence === 'HIGH' ? 'text-success' : 'text-najmOrange'}`}>
                {data?.confidence === 'HIGH' ? 'موثوقية عالية' : 'موثوقية متوسطة'}
              </p>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
         {[
           { label: 'توقع الشهر القادم', value: data?.nextMonth, icon: Calendar, color: 'text-najmPurple bg-najmPurple/10' },
           { label: 'توقع 3 أشهر قادمة', value: data?.threeMonths, icon: Target, color: 'text-najmOrange bg-najmOrange/10' },
           { label: 'توقع 6 أشهر قادمة', value: data?.sixMonths, icon: TrendingUp, color: 'text-success bg-success/10' }
         ].map((item, i) => (
           <div key={i} className="bg-white p-10 rounded-[2.5rem] border border-gray-100 shadow-sm flex flex-col items-center text-center space-y-4 hover:shadow-xl transition-all hover:-translate-y-2 group">
              <div className={`p-5 rounded-3xl ${item.color} group-hover:scale-110 transition-transform`}>
                 <item.icon size={40} />
              </div>
              <div>
                 <p className="text-gray-400 text-xs font-black uppercase tracking-widest">{item.label}</p>
                 <h3 className="text-3xl font-black text-gray-800 mt-2">{item.value?.toLocaleString()} دج</h3>
              </div>
              <ChevronLeft className="text-gray-200" size={24} />
           </div>
         ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
         <div className="lg:col-span-2 bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm space-y-8">
            <h2 className="text-xl font-black text-gray-800 flex items-center gap-3">
               <BarChart3 className="text-najmPurple" size={24} /> العوامل المؤثرة في التوقع
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               <div className="p-6 bg-gray-50 rounded-3xl border border-gray-100">
                  <div className="flex items-center gap-3 mb-4">
                     <Users className="text-najmPurple" size={20} />
                     <span className="font-black text-gray-700">الاشتراكات النشطة</span>
                  </div>
                  <div className="text-2xl font-black text-gray-800">{data?.activeSubscriptions}</div>
                  <p className="text-[10px] text-gray-400 font-bold mt-1">عدد المواد المسددة أو قيد الاستهلاك حالياً</p>
               </div>
               
               <div className="p-6 bg-gray-50 rounded-3xl border border-gray-100">
                  <div className="flex items-center gap-3 mb-4">
                     <TrendingUp className="text-success" size={20} />
                     <span className="font-black text-gray-700">معدل النمو المتوقع</span>
                  </div>
                  <div className="text-2xl font-black text-gray-800">+5.2%</div>
                  <p className="text-[10px] text-gray-400 font-bold mt-1">بناءً على التوسع التاريخي لمركز Najm</p>
               </div>
            </div>

            <div className="p-6 bg-najmPurple/5 rounded-3xl border border-najmPurple/10">
               <div className="flex gap-4">
                  <Info className="text-najmPurple shrink-0" size={24} />
                  <div>
                     <p className="font-black text-najmPurple text-sm">كيف يتم الحساب؟</p>
                     <p className="text-[11px] text-gray-500 font-bold mt-1 leading-relaxed">
                        نظام Najm الذكي يقوم بتحليل متوسط المداخيل لآخر 3 أشهر، مضروباً في عدد الاشتراكات النشطة الحالية، مع تطبيق معامل نجاح التحصيل التاريخي لتقديم أرقام واقعية تساعد الإدارة في التخطيط المالي وتوسيع المركز.
                     </p>
                  </div>
               </div>
            </div>
         </div>

         <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm flex flex-col justify-between">
            <div>
               <h3 className="text-lg font-black text-gray-800">خطة التوسع المالي</h3>
               <p className="text-gray-400 text-xs font-bold mt-2">توصيات لتحقيق المستهدفات</p>
            </div>
            
            <div className="space-y-6 my-10">
               <div className="space-y-2">
                  <div className="flex justify-between items-center text-[10px] font-black uppercase">
                     <span className="text-gray-400">تحصيل المتأخرات</span>
                     <span className="text-najmPurple">80% مستهدف</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full">
                     <div className="h-full bg-najmPurple rounded-full" style={{ width: '65%' }}></div>
                  </div>
               </div>

               <div className="space-y-2">
                  <div className="flex justify-between items-center text-[10px] font-black uppercase">
                     <span className="text-gray-400">تسجيلات جديدة</span>
                     <span className="text-success">25 طالب</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full">
                     <div className="h-full bg-success rounded-full" style={{ width: '40%' }}></div>
                  </div>
               </div>
            </div>

            <button className="w-full py-4 bg-gray-800 text-white rounded-2xl font-black text-xs shadow-xl hover:bg-black transition-all">
               تعديل أهداف الشهر
            </button>
         </div>
      </div>
    </div>
  );
};

export default RevenueForecast;
