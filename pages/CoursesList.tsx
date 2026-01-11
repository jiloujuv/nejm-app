
import React, { useState, useEffect } from 'react';
import {
    BookOpen,
    Users,
    GraduationCap,
    Languages,
    Search,
    Filter,
    ChevronRight,
    Calendar,
    Clock
} from 'lucide-react';
import { getStudentSubjects } from '../services/supabaseServices';
import { StudentSubject, Phase, Language, RegistrationType } from '../types';

interface GroupedCourse {
    id: string;
    subject_name: string;
    registration_type: RegistrationType;
    phase?: Phase;
    school_year?: string;
    language?: Language;
    level?: string;
    teacher_name: string;
    student_count: number;
}

const CoursesList: React.FC = () => {
    const [courses, setCourses] = useState<GroupedCourse[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterType, setFilterType] = useState<'ALL' | 'SUPPORT' | 'CONVERSATION'>('ALL');

    useEffect(() => {
        const fetchCourses = async () => {
            try {
                const subjects = await getStudentSubjects();

                // Group subjects into courses
                const groups: Record<string, GroupedCourse> = {};

                subjects.forEach(sub => {
                    let key = '';
                    if (sub.registration_type === 'SUPPORT_LESSONS') {
                        key = `${sub.subject_name}-${sub.phase}-${sub.school_year}-${sub.teacher_id || 'no-teacher'}`;
                    } else {
                        key = `${sub.subject_name}-${sub.language}-${sub.level}-${sub.teacher_id || 'no-teacher'}`;
                    }

                    if (!groups[key]) {
                        groups[key] = {
                            id: key,
                            subject_name: sub.subject_name,
                            registration_type: sub.registration_type,
                            phase: sub.phase,
                            school_year: sub.school_year,
                            language: sub.language,
                            level: sub.level,
                            teacher_name: sub.teacher?.full_name || 'غير محدد',
                            student_count: 0
                        };
                    }
                    groups[key].student_count += 1;
                });

                setCourses(Object.values(groups));
            } catch (error) {
                console.error('Error fetching courses:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchCourses();
    }, []);

    const filteredCourses = courses.filter(course => {
        const matchesSearch = course.subject_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            course.teacher_name.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesType = filterType === 'ALL' ||
            (filterType === 'SUPPORT' && course.registration_type === 'SUPPORT_LESSONS') ||
            (filterType === 'CONVERSATION' && course.registration_type === 'CONVERSATION');

        return matchesSearch && matchesType;
    });

    const stats = {
        total: courses.length,
        students: courses.reduce((acc, c) => acc + c.student_count, 0),
        support: courses.filter(c => c.registration_type === 'SUPPORT_LESSONS').length,
        conversation: courses.filter(c => c.registration_type === 'CONVERSATION').length
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-500 pb-20 max-w-[1400px] mx-auto">
            {/* Header & Stats */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                <div className="lg:col-span-1 bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col justify-center">
                    <h1 className="text-2xl font-black text-gray-800">قائمة الدورات</h1>
                    <p className="text-gray-400 text-sm font-bold mt-1">إجمالي الحصص والمجموعات النشطة</p>
                </div>

                <div className="grid grid-cols-3 lg:col-span-3 gap-4">
                    <div className="bg-najmPurple/5 p-4 rounded-3xl border border-najmPurple/10 flex items-center gap-4">
                        <div className="w-12 h-12 bg-najmPurple text-white rounded-2xl flex items-center justify-center shadow-lg shadow-najmPurple/20">
                            <BookOpen size={24} />
                        </div>
                        <div>
                            <p className="text-[10px] font-black text-najmPurple/60 uppercase">إجمالي الدورات</p>
                            <h4 className="text-xl font-black text-najmPurple">{stats.total}</h4>
                        </div>
                    </div>
                    <div className="bg-success/5 p-4 rounded-3xl border border-success/10 flex items-center gap-4">
                        <div className="w-12 h-12 bg-success text-white rounded-2xl flex items-center justify-center shadow-lg shadow-success/20">
                            <Users size={24} />
                        </div>
                        <div>
                            <p className="text-[10px] font-black text-success/60 uppercase">إجمالي الطلبة</p>
                            <h4 className="text-xl font-black text-success">{stats.students}</h4>
                        </div>
                    </div>
                    <div className="bg-najmOrange/5 p-4 rounded-3xl border border-najmOrange/10 flex items-center gap-4">
                        <div className="w-12 h-12 bg-najmOrange text-white rounded-2xl flex items-center justify-center shadow-lg shadow-najmOrange/20">
                            <GraduationCap size={24} />
                        </div>
                        <div>
                            <p className="text-[10px] font-black text-najmOrange/60 uppercase">مجموعات الدعم</p>
                            <h4 className="text-xl font-black text-najmOrange">{stats.support}</h4>
                        </div>
                    </div>
                </div>
            </div>

            {/* Controls */}
            <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-gray-100 flex flex-col md:flex-row justify-between gap-6">
                <div className="flex bg-gray-100 p-1.5 rounded-2xl w-fit">
                    <button onClick={() => setFilterType('ALL')} className={`px-8 py-2.5 rounded-xl font-black text-sm transition-all ${filterType === 'ALL' ? 'bg-white text-najmPurple shadow-md' : 'text-gray-500 hover:text-gray-700'}`}>الكل</button>
                    <button onClick={() => setFilterType('SUPPORT')} className={`px-8 py-2.5 rounded-xl font-black text-sm transition-all ${filterType === 'SUPPORT' ? 'bg-white text-najmPurple shadow-md' : 'text-gray-500 hover:text-gray-700'}`}>دروس الدعم</button>
                    <button onClick={() => setFilterType('CONVERSATION')} className={`px-8 py-2.5 rounded-xl font-black text-sm transition-all ${filterType === 'CONVERSATION' ? 'bg-white text-najmPurple shadow-md' : 'text-gray-500 hover:text-gray-700'}`}>المحادثة</button>
                </div>

                <div className="relative flex-1 max-w-md">
                    <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                    <input
                        type="text"
                        placeholder="بحث عن دورة أو أستاذ..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pr-12 pl-6 py-3.5 bg-gray-50 border border-transparent rounded-2xl focus:bg-white focus:ring-4 focus:ring-najmPurple/5 focus:border-najmPurple/20 outline-none font-bold transition-all"
                    />
                </div>
            </div>

            {/* Course Cards Grid */}
            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[1, 2, 3, 4, 5, 6].map(i => (
                        <div key={i} className="h-48 bg-gray-100 rounded-[2.5rem] animate-pulse"></div>
                    ))}
                </div>
            ) : filteredCourses.length === 0 ? (
                <div className="bg-white rounded-[2.5rem] py-32 text-center border border-gray-100">
                    <div className="flex flex-col items-center gap-4">
                        <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center">
                            <BookOpen size={40} className="text-gray-200" />
                        </div>
                        <p className="text-xl font-black text-gray-400">لا توجد دورات مطابقة للبحث</p>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredCourses.map((course) => (
                        <div key={course.id} className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-sm hover:shadow-xl hover:shadow-najmPurple/5 hover:border-najmPurple/20 transition-all group">
                            <div className="flex items-start justify-between mb-6">
                                <div className={`p-4 rounded-2xl ${course.registration_type === 'SUPPORT_LESSONS' ? 'bg-najmPurple/10 text-najmPurple' : 'bg-najmOrange/10 text-najmOrange'}`}>
                                    {course.registration_type === 'SUPPORT_LESSONS' ? <GraduationCap size={24} /> : <Languages size={24} />}
                                </div>
                                <div className="flex flex-col items-end">
                                    <span className="px-3 py-1 bg-gray-50 text-gray-400 rounded-lg text-[10px] font-black uppercase tracking-widest">
                                        {course.registration_type === 'SUPPORT_LESSONS' ? 'دعم مدرسي' : 'محادثة'}
                                    </span>
                                    <div className="flex items-center gap-1.5 mt-2 text-success">
                                        <Users size={14} />
                                        <span className="text-sm font-black">{course.student_count} طالب</span>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-1 mb-6">
                                <h3 className="text-xl font-black text-gray-800 group-hover:text-najmPurple transition-colors">{course.subject_name}</h3>
                                <p className="text-gray-400 font-bold flex items-center gap-2">
                                    الأستاذ: <span className="text-gray-600">{course.teacher_name}</span>
                                </p>
                            </div>

                            <div className="grid grid-cols-2 gap-3 pt-6 border-t border-gray-50">
                                <div className="bg-gray-50 p-3 rounded-2xl">
                                    <p className="text-[9px] font-black text-gray-400 uppercase mb-1">المستوى/السنة</p>
                                    <p className="text-xs font-black text-gray-700">
                                        {course.registration_type === 'SUPPORT_LESSONS' ? `${course.phase} - ${course.school_year}` : `${course.language} - ${course.level}`}
                                    </p>
                                </div>
                                <div className="bg-gray-50 p-3 rounded-2xl flex items-center justify-center">
                                    <ChevronRight className="text-gray-300 group-hover:text-najmPurple group-hover:translate-x-[-4px] transition-all" size={20} />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default CoursesList;
