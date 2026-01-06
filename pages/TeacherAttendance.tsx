import React, { useState, useEffect, useMemo } from 'react';
import {
    ClipboardCheck,
    Save,
    CheckCircle2,
    XCircle,
    Calendar,
    Search,
    Users,
    AlertCircle,
    UserCheck,
    UserX,
    Hash
} from 'lucide-react';
import {
    getTeachers,
    recordTeacherAttendance,
    getTeacherAttendanceByDate
} from '../services/supabaseServices';
import { Teacher, TeacherAttendance as ITeacherAttendance } from '../types';

const TeacherAttendance: React.FC = () => {
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [teachers, setTeachers] = useState<Teacher[]>([]);
    const [attendanceMap, setAttendanceMap] = useState<Record<string, 'PRESENT' | 'ABSENT'>>({});

    const fetchData = async () => {
        setLoading(true);
        try {
            const allTeachers = await getTeachers();
            setTeachers(allTeachers);

            const existingAttendance = await getTeacherAttendanceByDate(date);
            const map: Record<string, 'PRESENT' | 'ABSENT'> = {};
            existingAttendance.forEach(a => {
                map[a.teacher_id] = a.status;
            });
            setAttendanceMap(map);
        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [date]);

    const filteredTeachers = useMemo(() => {
        return teachers.filter(t =>
            t.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            t.phone.includes(searchTerm)
        );
    }, [teachers, searchTerm]);

    const stats = useMemo(() => {
        const total = filteredTeachers.length;
        let present = 0;
        let absent = 0;
        filteredTeachers.forEach(t => {
            if (attendanceMap[t.id] === 'PRESENT') present++;
            if (attendanceMap[t.id] === 'ABSENT') absent++;
        });
        return { total, present, absent };
    }, [filteredTeachers, attendanceMap]);

    const handleToggleAttendance = (teacherId: string, status: 'PRESENT' | 'ABSENT') => {
        setAttendanceMap(prev => ({
            ...prev,
            [teacherId]: prev[teacherId] === status ? undefined : status
        } as any));
    };

    const handleSave = async () => {
        const recordsToSave = filteredTeachers
            .filter(t => attendanceMap[t.id])
            .map(t => ({
                teacher_id: t.id,
                attendance_date: date,
                status: attendanceMap[t.id] as 'PRESENT' | 'ABSENT'
            }));

        if (recordsToSave.length === 0) {
            alert('يرجى تسجيل الحضور لأستاذ واحد على الأقل');
            return;
        }

        setSaving(true);
        try {
            // Upsert records one by one or batch if service supports it
            // Batching for efficiency
            await Promise.all(recordsToSave.map(r => recordTeacherAttendance(r)));
            alert('تم حفظ حضور الأساتذة بنجاح ✅');
        } catch (error) {
            console.error('Attendance Save Error:', error);
            alert('حدث خطأ أثناء حفظ الحضور');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-500 pb-20">
            {/* Header Area */}
            <div className="flex flex-col md:flex-row justify-between items-center gap-6 bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100">
                <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-najmPurple rounded-2xl flex items-center justify-center text-white shadow-xl shadow-najmPurple/20">
                        <ClipboardCheck size={32} />
                    </div>
                    <div>
                        <h1 className="text-3xl font-black text-gray-800">حضور الأساتذة</h1>
                        <p className="text-gray-500 font-bold">تسجيل ومتابعة حضور الطاقم التعليمي</p>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <div className="relative">
                        <Calendar className="absolute right-4 top-1/2 -translate-y-1/2 text-najmPurple" size={20} />
                        <input
                            type="date"
                            value={date}
                            onChange={e => setDate(e.target.value)}
                            className="pr-12 pl-6 py-3.5 bg-gray-50 rounded-[1.5rem] border-none font-black text-najmPurple outline-none focus:ring-2 focus:ring-najmPurple/10 transition-all cursor-pointer"
                        />
                    </div>
                    <button
                        onClick={handleSave}
                        disabled={saving || loading}
                        className="bg-success text-white px-10 py-3.5 rounded-[1.5rem] flex items-center gap-3 font-black shadow-xl shadow-success/20 hover:scale-[1.05] active:scale-95 transition-all disabled:opacity-50"
                    >
                        {saving ? (
                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                            <><Save size={20} /> حفظ الحضور</>
                        )}
                    </button>
                </div>
            </div>

            <div className="space-y-6">
                {/* Stats & Search */}
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                    <div className="lg:col-span-2 bg-white p-4 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4">
                        <div className="relative flex-1">
                            <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                            <input
                                type="text"
                                placeholder="ابحث باسم الأستاذ..."
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                className="w-full pr-12 pl-4 py-3 bg-gray-50 border-none rounded-2xl font-bold text-gray-700 outline-none focus:ring-2 focus:ring-najmPurple/20"
                            />
                        </div>
                    </div>
                    <div className="bg-white px-6 py-4 rounded-3xl border border-gray-100 shadow-sm flex items-center justify-between">
                        <div className="flex flex-col">
                            <span className="text-[10px] font-black text-gray-400 uppercase">إجمالي الأساتذة</span>
                            <span className="text-xl font-black text-gray-800">{stats.total}</span>
                        </div>
                        <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center text-gray-400">
                            <Users size={20} />
                        </div>
                    </div>
                    <div className="bg-white px-6 py-4 rounded-3xl border border-gray-100 shadow-sm flex items-center justify-between">
                        <div className="flex flex-col">
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">الحضور اليوم</span>
                            <span className="text-xl font-black text-success">{stats.present} / {stats.total}</span>
                        </div>
                        <div className="w-10 h-10 bg-success/10 rounded-xl flex items-center justify-center text-success">
                            <UserCheck size={20} />
                        </div>
                    </div>
                </div>

                {/* Table */}
                <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-right border-collapse">
                            <thead>
                                <tr className="bg-gray-50/50 border-b border-gray-100">
                                    <th className="px-8 py-5 text-sm font-black text-gray-400 uppercase tracking-widest">الأستاذ</th>
                                    <th className="px-8 py-5 text-sm font-black text-gray-400 uppercase tracking-widest">رقم الهاتف</th>
                                    <th className="px-8 py-5 text-sm font-black text-gray-400 uppercase tracking-widest text-center">تسجيل الحضور</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {loading ? (
                                    <tr><td colSpan={3} className="px-8 py-20 text-center text-gray-400 font-bold animate-pulse">جاري تحميل قائمة الأساتذة...</td></tr>
                                ) : filteredTeachers.length === 0 ? (
                                    <tr><td colSpan={3} className="px-8 py-32 text-center text-gray-400 font-bold">لا يوجد أساتذة مسجلين حالياً</td></tr>
                                ) : filteredTeachers.map(teacher => {
                                    const isPresent = attendanceMap[teacher.id] === 'PRESENT';
                                    const isAbsent = attendanceMap[teacher.id] === 'ABSENT';

                                    return (
                                        <tr key={teacher.id} className={`group hover:bg-gray-50 transition-all ${isPresent ? 'bg-success/[0.02]' : isAbsent ? 'bg-danger/[0.02]' : ''}`}>
                                            <td className="px-8 py-5 whitespace-nowrap">
                                                <div className="flex items-center gap-4">
                                                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-lg font-black ${isPresent ? 'bg-success text-white' : isAbsent ? 'bg-danger text-white' : 'bg-najmPurple/10 text-najmPurple group-hover:bg-najmPurple group-hover:text-white transition-all'}`}>
                                                        {teacher.full_name[0]}
                                                    </div>
                                                    <div className="text-base font-black text-gray-800">{teacher.full_name}</div>
                                                </div>
                                            </td>
                                            <td className="px-8 py-5 whitespace-nowrap">
                                                <div className="text-xs font-bold text-gray-400 flex items-center gap-1"><Hash size={10} /> {teacher.phone}</div>
                                            </td>
                                            <td className="px-8 py-5 whitespace-nowrap">
                                                <div className="flex items-center justify-center gap-2">
                                                    <button
                                                        onClick={() => handleToggleAttendance(teacher.id, 'PRESENT')}
                                                        className={`px-6 py-2.5 rounded-xl text-xs font-black transition-all border-2 flex items-center gap-2 ${isPresent ? 'bg-success border-success text-white shadow-lg' : 'bg-white border-gray-100 text-gray-400 hover:border-success/30 hover:text-success'}`}
                                                    >
                                                        <UserCheck size={16} /> حاضر
                                                    </button>
                                                    <button
                                                        onClick={() => handleToggleAttendance(teacher.id, 'ABSENT')}
                                                        className={`px-6 py-2.5 rounded-xl text-xs font-black transition-all border-2 flex items-center gap-2 ${isAbsent ? 'bg-danger border-danger text-white shadow-lg' : 'bg-white border-gray-100 text-gray-400 hover:border-danger/30 hover:text-danger'}`}
                                                    >
                                                        <UserX size={16} /> غائب
                                                    </button>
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
        </div>
    );
};

export default TeacherAttendance;
