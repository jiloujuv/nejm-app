
import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Clock,
  MapPin,
  ArrowRight,
  User,
  Calendar,
  AlertTriangle,
  Activity,
  ChevronLeft,
  ChevronRight,
  BookOpen
} from 'lucide-react';
import { getTeacherSchedule, getTeachers, getTeacherWeeklyLoad } from '../services/supabaseServices';
import { Schedule, Teacher } from '../types';

const DAYS = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
const TIME_SLOTS = Array.from({ length: 25 }, (_, i) => {
  const h = Math.floor(i / 2) + 8;
  const m = i % 2 === 0 ? '00' : '30';
  return `${h.toString().padStart(2, '0')}:${m}`;
});

interface RenderSchedule extends Schedule {
  gridRowStart: number;
  gridRowEnd: number;
}

const TeacherSchedulePage: React.FC = () => {
  const { teacherId } = useParams<{ teacherId: string }>();
  const navigate = useNavigate();
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [selectedTeacherId, setSelectedTeacherId] = useState(teacherId || '');
  const [loading, setLoading] = useState(true);
  const [loadInfo, setLoadInfo] = useState({ current: 0, max: 30 });

  const teacher = teachers.find(t => t.id === selectedTeacherId);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const [allTeachers, tchSchedules] = await Promise.all([
        getTeachers(),
        selectedTeacherId ? getTeacherSchedule(selectedTeacherId) : Promise.resolve([])
      ]);
      setTeachers(allTeachers);
      setSchedules(tchSchedules);

      if (selectedTeacherId) {
        const currentLoad = await getTeacherWeeklyLoad(selectedTeacherId);
        const tch = allTeachers.find(t => t.id === selectedTeacherId);
        setLoadInfo({ current: currentLoad, max: tch?.max_weekly_hours || 30 });
      }
      setLoading(false);
    };
    fetchData();
  }, [selectedTeacherId]);

  const processedSchedules = useMemo(() => {
    const timeToRow = (t: string) => {
      const [h, m] = t.split(':').map(Number);
      return (h - 8) * 2 + (m >= 30 ? 1 : 0) + 1;
    };

    const dayGrouped: Record<string, RenderSchedule[]> = {};
    DAYS.forEach(day => {
      dayGrouped[day] = schedules
        .filter(s => s.day === day)
        .map(s => ({
          ...s,
          gridRowStart: timeToRow(s.start_time),
          gridRowEnd: timeToRow(s.end_time)
        }));
    });
    return dayGrouped;
  }, [schedules]);

  const loadPercentage = (loadInfo.current / loadInfo.max) * 100;
  const isOverloaded = loadPercentage >= 80;

  return (
    <div className="space-y-6 animate-in fade-in duration-700 pb-10">
      <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100 flex flex-col md:flex-row justify-between items-center gap-8">
        <div className="flex items-center gap-6">
          <button onClick={() => navigate('/teachers')} className="p-3 bg-gray-50 text-gray-400 hover:text-najmPurple rounded-2xl transition-all"><ArrowRight size={24} /></button>
          <div>
            <h1 className="text-3xl font-black text-gray-800 tracking-tight">جدول الأستاذ المخصص</h1>
            <div className="flex items-center gap-4 mt-2">
              <select
                value={selectedTeacherId}
                onChange={(e) => setSelectedTeacherId(e.target.value)}
                className="bg-najmPurple/10 border-none rounded-xl text-sm font-black text-najmPurple px-4 py-2 outline-none cursor-pointer"
              >
                <option value="">اختر الأستاذ لعرض جدوله...</option>
                {teachers.map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}
              </select>
            </div>
          </div>
        </div>

        {teacher && (
          <div className="flex items-center gap-6 bg-gray-50 p-6 rounded-[2rem] border border-gray-100">
            <div className="text-right">
              <p className="text-[10px] font-black text-gray-400 uppercase mb-1">الحمل الأسبوعي</p>
              <div className="flex items-center gap-2">
                <span className={`text-xl font-black ${isOverloaded ? 'text-danger' : 'text-success'}`}>{loadInfo.current} / {loadInfo.max} ساعة</span>
              </div>
            </div>
            <div className="w-32 h-3 bg-gray-200 rounded-full overflow-hidden">
              <div className={`h-full transition-all duration-1000 ${isOverloaded ? 'bg-danger' : 'bg-success'}`} style={{ width: `${Math.min(loadPercentage, 100)}%` }}></div>
            </div>
            {isOverloaded && (
              <div className="bg-danger/10 text-danger p-2 rounded-xl animate-pulse">
                <AlertTriangle size={20} />
              </div>
            )}
          </div>
        )}
      </div>

      <div className="bg-white rounded-[3rem] shadow-2xl border border-gray-50 overflow-hidden flex flex-col h-[800px]">
        <div className="grid grid-cols-[100px_repeat(7,1fr)] bg-gray-50 border-b sticky top-0 z-40 shadow-sm">
          <div className="py-6 border-l border-gray-100 flex items-center justify-center"><Clock className="text-gray-300" size={20} /></div>
          {DAYS.map(day => (
            <div key={day} className="py-6 text-center font-black text-gray-700 text-xs border-l border-gray-100 last:border-0 flex flex-col gap-1 items-center">
              <span className="text-gray-400 text-[10px] opacity-60">يوم</span>
              <span className="text-lg tracking-tight">{day}</span>
            </div>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto relative custom-scrollbar">
          <div className="grid grid-cols-[100px_repeat(7,1fr)] relative min-w-[1200px]">
            <div className="bg-gray-50/30 border-l border-gray-100">
              {TIME_SLOTS.map((time) => (
                <div key={time} className="h-[60px] border-b border-gray-100/50 flex flex-col items-center justify-center text-[10px] font-black text-gray-300 relative group">
                  <span className="group-hover:text-najmPurple transition-colors">{time}</span>
                </div>
              ))}
            </div>

            {DAYS.map(day => (
              <div key={day} className="relative border-l border-gray-100 last:border-0 bg-white grid grid-rows-[repeat(24,60px)]">
                {Array.from({ length: 24 }).map((_, i) => <div key={i} className="border-b border-gray-50/50 pointer-events-none"></div>)}
                {processedSchedules[day].map(s => (
                  <div key={s.id} className="absolute p-1 transition-all duration-300 z-10 hover:z-50 w-full"
                    style={{
                      top: `${(s.gridRowStart - 1) * 60}px`,
                      height: `${(s.gridRowEnd - s.gridRowStart) * 60}px`,
                    }}
                  >
                    <div className="h-full rounded-2xl p-4 bg-najmPurple text-white shadow-lg flex flex-col relative overflow-hidden border-2 border-white/20">
                      <div className="absolute top-0 left-0 px-3 py-1 bg-white/20 backdrop-blur-md rounded-br-xl text-[9px] font-black">قاعة {s.room}</div>
                      <div className="mt-4 flex flex-col h-full">
                        <h4 className="text-sm font-black leading-tight line-clamp-2">{s.subject_name}</h4>
                        <div className="mt-2 space-y-1">
                          <p className="text-[10px] font-black opacity-60 flex items-center gap-1"><BookOpen size={10} /> {s.registration_type === 'SUPPORT_LESSONS' ? `${s.phase} • ${s.school_year}` : `مستوى ${s.level}`}</p>
                        </div>
                        <div className="mt-auto pt-2 border-t border-white/10 flex justify-between">
                          <span className="text-[9px] font-black flex items-center gap-1"><Clock size={10} /> {s.start_time} - {s.end_time}</span>
                          <span className="text-[8px] font-bold opacity-60">{s.duration} ساعة</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeacherSchedulePage;
