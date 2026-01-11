
import React, { useState, useEffect } from 'react';
import {
    BookOpen,
    Users,
    GraduationCap,
    Languages,
    Search,
    ChevronRight,
    Star,
    Calendar,
    Clock3
} from 'lucide-react';
import { getStudentSubjects, getAvailableCourses } from '../services/supabaseServices';
import { StudentSubject, RegistrationType, Course } from '../types';

interface GroupedCourse {
    id: string;
    subject_name: string;
    registration_type: RegistrationType;
    teacher_name: string;
    student_count: number;
    duration_type?: 'INTENSIVE' | 'LONG';
    duration_days?: number;
    duration_months?: number;
    sessions_per_week?: number;
}

const TrainingCoursesList: React.FC = () => {
    const [courses, setCourses] = useState<GroupedCourse[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        const fetchCourses = async () => {
            try {
                const [subjects, available] = await Promise.all([
                    getStudentSubjects(),
                    getAvailableCourses('TRAINING_COURSE')
                ]);

                // Filter only TRAINING_COURSE
                const trainingSubjects = subjects.filter(s => s.registration_type === 'TRAINING_COURSE');

                // Group subjects into courses
                const groups: Record<string, GroupedCourse> = {};

                trainingSubjects.forEach(sub => {
                    const key = `${sub.subject_name}-${sub.teacher_id || 'no-teacher'}`;

                    if (!groups[key]) {
                        const courseMeta = available.find(a => a.name === sub.subject_name);
                        groups[key] = {
                            id: key,
                            subject_name: sub.subject_name,
                            registration_type: sub.registration_type,
                            teacher_name: sub.teacher?.full_name || 'غير محدد',
                            student_count: 0,
                            duration_type: courseMeta?.duration_type,
                            duration_days: courseMeta?.duration_days,
                            duration_months: courseMeta?.duration_months,
                            sessions_per_week: courseMeta?.sessions_per_week
                        };
                    }
                    groups[key].student_count += 1;
                });

                setCourses(Object.values(groups));
            } catch (error) {
                console.error('Error fetching training courses:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchCourses();
    }, []);

    const filteredCourses = courses.filter(course =>
        course.subject_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        course.teacher_name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const stats = {
        total: courses.length,
        students: courses.reduce((acc, c) => acc + c.student_count, 0)
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-500 pb-20 max-w-[1400px] mx-auto">
            {/* Header & Stats */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                <div className="lg:col-span-2 bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100 flex flex-col justify-center">
                    <h1 className="text-3xl font-black text-gray-800">قائمة الدورات التكوينية</h1>
                    <p className="text-gray-400 font-bold mt-1">عرض الدورات المهنية والتدريبية النشطة</p>
                </div>

                <div className="grid grid-cols-2 lg:col-span-2 gap-4">
                    <div className="bg-najmPurple/5 p-6 rounded-[2.5rem] border border-najmPurple/10 flex items-center gap-4">
                        <div className="w-14 h-14 bg-najmPurple text-white rounded-2xl flex items-center justify-center shadow-lg shadow-najmPurple/20">
                            <Star size={28} />
                        </div>
                        <div>
                            <p className="text-[10px] font-black text-najmPurple/60 uppercase">إجمالي البرامج</p>
                            <h4 className="text-2xl font-black text-najmPurple">{stats.total}</h4>
                        </div>
                    </div>
                    <div className="bg-success/5 p-6 rounded-[2.5rem] border border-success/10 flex items-center gap-4">
                        <div className="w-14 h-14 bg-success text-white rounded-2xl flex items-center justify-center shadow-lg shadow-success/20">
                            <Users size={28} />
                        </div>
                        <div>
                            <p className="text-[10px] font-black text-success/60 uppercase">المسجلين حالياً</p>
                            <h4 className="text-2xl font-black text-success">{stats.students}</h4>
                        </div>
                    </div>
                </div>
            </div>

            {/* Controls */}
            <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-gray-100 flex flex-col md:flex-row justify-between gap-6">
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                    <input
                        type="text"
                        placeholder="بحث عن دورة أو مكون..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pr-12 pl-6 py-3.5 bg-gray-50 border border-transparent rounded-2xl focus:bg-white focus:ring-4 focus:ring-najmPurple/5 focus:border-najmPurple/20 outline-none font-bold transition-all"
                    />
                </div>
            </div>

            {/* Course Cards Grid */}
            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[1, 2, 3].map(i => (
                        <div key={i} className="h-56 bg-gray-100 rounded-[2.5rem] animate-pulse"></div>
                    ))}
                </div>
            ) : filteredCourses.length === 0 ? (
                <div className="bg-white rounded-[2.5rem] py-32 text-center border border-gray-100">
                    <div className="flex flex-col items-center gap-4">
                        <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center">
                            <BookOpen size={40} className="text-gray-200" />
                        </div>
                        <p className="text-xl font-black text-gray-400">لا توجد دورات تكوينية مسجلة حالياً</p>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredCourses.map((course) => (
                        <div key={course.id} className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm hover:shadow-xl hover:shadow-najmPurple/5 hover:border-najmPurple/20 transition-all group overflow-hidden relative">
                            <div className="absolute top-0 left-0 w-2 h-full bg-najmPurple/20 group-hover:bg-najmPurple transition-colors" />

                            <div className="flex items-start justify-between mb-8">
                                <div className="p-4 rounded-2xl bg-najmPurple/10 text-najmPurple group-hover:bg-najmPurple group-hover:text-white transition-all">
                                    <BookOpen size={28} />
                                </div>
                                <div className="flex flex-col items-end">
                                    <span className="px-3 py-1 bg-success/10 text-success rounded-lg text-[10px] font-black uppercase tracking-widest mb-2">
                                        دورة نشطة
                                    </span>
                                    <div className="flex items-center gap-1.5 text-gray-500">
                                        <Users size={14} className="text-najmPurple" />
                                        <span className="text-sm font-black">{course.student_count} طالب</span>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-2 mb-8">
                                <h3 className="text-2xl font-black text-gray-800">{course.subject_name}</h3>

                                <div className="flex flex-wrap gap-2 mt-2">
                                    {course.duration_type === 'INTENSIVE' ? (
                                        <span className="flex items-center gap-1 px-3 py-1 bg-najmOrange/10 text-najmOrange rounded-lg text-[10px] font-black">
                                            <Calendar size={12} /> مكثفة ({course.duration_days} يوم)
                                        </span>
                                    ) : course.duration_type === 'LONG' ? (
                                        <>
                                            <span className="flex items-center gap-1 px-3 py-1 bg-success/10 text-success rounded-lg text-[10px] font-black">
                                                <Calendar size={12} /> طويلة ({course.duration_months} أشهر)
                                            </span>
                                            <span className="flex items-center gap-1 px-3 py-1 bg-najmPurple/10 text-najmPurple rounded-lg text-[10px] font-black">
                                                <Clock3 size={12} /> {course.sessions_per_week} حصص/أسبوع
                                            </span>
                                        </>
                                    ) : null}
                                </div>

                                <p className="text-gray-400 font-bold flex items-center gap-2 mt-4">
                                    المؤطر: <span className="text-gray-700">{course.teacher_name}</span>
                                </p>
                            </div>

                            <div className="pt-6 border-t border-gray-50 flex items-center justify-between">
                                <div className="bg-gray-50 px-4 py-2 rounded-xl text-[10px] font-black text-gray-400 uppercase">
                                    دورة تكوينية مهنية
                                </div>
                                <button className="w-12 h-12 rounded-2xl bg-najmPurple/5 text-najmPurple flex items-center justify-center group-hover:bg-najmPurple group-hover:text-white transition-all">
                                    <ChevronRight size={24} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default TrainingCoursesList;
