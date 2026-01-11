import React, { useState, useEffect } from 'react';
import {
    Plus,
    Search,
    Edit2,
    Trash2,
    X,
    BookOpen,
    GraduationCap,
    Languages,
    Calendar,
    Clock3,
} from 'lucide-react';
import {
    getAvailableCourses,
    createAvailableCourse,
    updateAvailableCourse,
    deleteAvailableCourse,
    createCourseGroup,
    updateCourseGroup,
    deleteCourseGroup
} from '../services/supabaseServices';
import { Course, RegistrationType, CourseGroup } from '../types';

const CourseManagement: React.FC = () => {
    const [courses, setCourses] = useState<Course[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingCourse, setEditingCourse] = useState<Course | null>(null);
    const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'PROGRAMMED' | 'INACTIVE'>('ALL');

    // Group Management State
    const [isGroupsModalOpen, setIsGroupsModalOpen] = useState(false);
    const [selectedCourseForGroups, setSelectedCourseForGroups] = useState<Course | null>(null);
    const [groups, setGroups] = useState<CourseGroup[]>([]);
    const [isGroupFormOpen, setIsGroupFormOpen] = useState(false);
    const [editingGroup, setEditingGroup] = useState<CourseGroup | null>(null);
    const [groupFormData, setGroupFormData] = useState({
        name: '',
        day: 'السبت',
        start_time: '09:00',
        end_time: '12:00'
    });

    // Form state
    const [formData, setFormData] = useState({
        name: '',
        type: 'TRAINING_COURSE' as RegistrationType,
        description: '',
        default_price: 0,
        duration_type: 'INTENSIVE' as 'INTENSIVE' | 'LONG',
        duration_days: 0,
        duration_months: 0,
        sessions_per_week: 0,
        status: 'ACTIVE' as 'ACTIVE' | 'PROGRAMMED' | 'INACTIVE',
        start_date: '',
        end_date: ''
    });

    const fetchCourses = async () => {
        setLoading(true);
        try {
            const data = await getAvailableCourses();

            // Auto-activation logic
            const today = new Date().toISOString().split('T')[0];
            const coursesToActivate = data.filter(c =>
                c.status === 'PROGRAMMED' &&
                c.start_date &&
                c.start_date <= today
            );

            // Auto-archive logic
            const coursesToArchive = data.filter(c =>
                c.status === 'ACTIVE' &&
                c.end_date &&
                c.end_date < today
            );

            if (coursesToActivate.length > 0 || coursesToArchive.length > 0) {
                for (const course of coursesToActivate) {
                    await updateAvailableCourse(course.id, { ...course, status: 'ACTIVE' });
                }
                for (const course of coursesToArchive) {
                    await updateAvailableCourse(course.id, { ...course, status: 'INACTIVE' });
                }
                const updatedData = await getAvailableCourses();
                setCourses(updatedData);
            } else {
                setCourses(data);
            }
        } catch (error) {
            console.error('Error fetching courses:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCourses();
    }, []);

    const handleOpenModal = (course?: Course) => {
        if (course) {
            setEditingCourse(course);
            setFormData({
                name: course.name,
                type: course.type,
                description: course.description || '',
                default_price: course.default_price || 0,
                duration_type: course.duration_type || 'INTENSIVE',
                duration_days: course.duration_days || 0,
                duration_months: course.duration_months || 0,
                sessions_per_week: course.sessions_per_week || 0,
                status: course.status || 'ACTIVE',
                start_date: course.start_date || '',
                end_date: course.end_date || ''
            });
        } else {
            setEditingCourse(null);
            setFormData({
                name: '',
                type: 'TRAINING_COURSE',
                description: '',
                default_price: 0,
                duration_type: 'INTENSIVE',
                duration_days: 0,
                duration_months: 0,
                sessions_per_week: 0,
                status: 'ACTIVE',
                start_date: '',
                end_date: ''
            });
        }
        setIsModalOpen(true);
    };

    const handleOpenGroupsModal = (course: Course) => {
        setSelectedCourseForGroups(course);
        setGroups(course.groups || []);
        setIsGroupsModalOpen(true);
        setIsGroupFormOpen(false);
    };

    const handleOpenGroupForm = (group?: CourseGroup) => {
        if (group) {
            setEditingGroup(group);
            setGroupFormData({
                name: group.name,
                day: group.day,
                start_time: group.start_time,
                end_time: group.end_time
            });
        } else {
            setEditingGroup(null);
            setGroupFormData({
                name: '',
                day: 'السبت',
                start_time: '09:00',
                end_time: '12:00'
            });
        }
        setIsGroupFormOpen(true);
    };

    const handleGroupSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedCourseForGroups) return;

        try {
            if (editingGroup) {
                await updateCourseGroup(editingGroup.id, groupFormData);
            } else {
                await createCourseGroup({
                    ...groupFormData,
                    course_id: selectedCourseForGroups.id
                });
            }
            setIsGroupFormOpen(false);
            // Refresh courses to get updated groups
            fetchCourses();
            // Also refresh local groups state
            const updated = await getAvailableCourses();
            const current = updated.find(c => c.id === selectedCourseForGroups.id);
            if (current) setGroups(current.groups || []);
        } catch (error: any) {
            alert('خطأ في حفظ الفوج: ' + error.message);
        }
    };

    const handleGroupDelete = async (id: string) => {
        if (window.confirm('هل أنت متأكد من حذف هذا الفوج؟')) {
            try {
                await deleteCourseGroup(id);
                fetchCourses();
                setGroups(prev => prev.filter(g => g.id !== id));
            } catch (error) {
                alert('خطأ في حذف الفوج');
            }
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            // Sanitize dates: convert empty strings to null or undefined for the DB
            const sanitizedData = {
                ...formData,
                start_date: formData.start_date || null,
                end_date: formData.end_date || null
            };

            if (editingCourse) {
                await updateAvailableCourse(editingCourse.id, sanitizedData as any);
            } else {
                await createAvailableCourse(sanitizedData as any);
            }
            setIsModalOpen(false);
            fetchCourses();
        } catch (error: any) {
            alert('حدث خطأ أثناء حفظ الدورة: ' + (error.message || 'خطأ غير معروف'));
        }
    };

    const handleDelete = async (id: string) => {
        if (window.confirm('هل أنت متأكد من حذف هذه الدورة؟')) {
            try {
                await deleteAvailableCourse(id);
                fetchCourses();
            } catch (error) {
                alert('حدث خطأ أثناء الحذف');
            }
        }
    };

    const filteredCourses = courses.filter(c => {
        const matchesSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    const getIcon = (type: RegistrationType) => {
        switch (type) {
            case 'SUPPORT_LESSONS': return <GraduationCap size={20} />;
            case 'CONVERSATION': return <Languages size={20} />;
            case 'TRAINING_COURSE': return <BookOpen size={20} />;
            default: return <BookOpen size={20} />;
        }
    };

    const getTypeName = (type: RegistrationType) => {
        switch (type) {
            case 'SUPPORT_LESSONS': return 'دعم مدرسي';
            case 'CONVERSATION': return 'محادثة';
            case 'TRAINING_COURSE': return 'دورة تكوينية';
            default: return type;
        }
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-500 pb-20 max-w-[1400px] mx-auto">
            {/* Header section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100">
                <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-najmPurple text-white rounded-2xl flex items-center justify-center shadow-lg shadow-najmPurple/20">
                        <BookOpen size={30} />
                    </div>
                    <div>
                        <h1 className="text-3xl font-black text-gray-800">إدارة الدورات</h1>
                        <p className="text-gray-500 font-bold">إضافة وتعديل الدورات المتاحة في النظام</p>
                    </div>
                </div>
                <button
                    onClick={() => handleOpenModal()}
                    className="flex items-center justify-center gap-2 px-8 py-4 bg-najmPurple text-white rounded-2xl font-black shadow-xl shadow-najmPurple/20 hover:scale-105 active:scale-95 transition-all"
                >
                    <Plus size={20} /> إضافة دورة جديدة
                </button>
            </div>

            {/* Countdown Alerts */}
            {courses.some(c => {
                const today = new Date().setHours(0, 0, 0, 0);
                if (c.status === 'PROGRAMMED' && c.start_date) {
                    const diff = Math.ceil((new Date(c.start_date).getTime() - today) / (1000 * 60 * 60 * 24));
                    if (diff > 0 && diff <= 3) return true;
                }
                if (c.status === 'ACTIVE' && c.end_date) {
                    const diff = Math.ceil((new Date(c.end_date).getTime() - today) / (1000 * 60 * 60 * 24));
                    if (diff >= 0 && diff <= 3) return true;
                }
                return false;
            }) && (
                    <div className="space-y-3">
                        {courses
                            .map(c => {
                                const today = new Date().setHours(0, 0, 0, 0);

                                // Start alerts
                                if (c.status === 'PROGRAMMED' && c.start_date) {
                                    const diff = Math.ceil((new Date(c.start_date).getTime() - today) / (1000 * 60 * 60 * 24));
                                    if (diff > 0 && diff <= 3) {
                                        const daysText = diff === 1 ? 'يوم واحد' : diff === 2 ? 'يومين' : '3 أيام';
                                        return (
                                            <div key={`start-${c.id}`} className="bg-najmOrange/10 border border-najmOrange/20 p-4 rounded-2xl flex items-center justify-between animate-in slide-in-from-right duration-500">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 bg-najmOrange text-white rounded-xl flex items-center justify-center shadow-lg shadow-najmOrange/20">
                                                        <Clock3 size={20} />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-black text-gray-800">اقتراب موعد انطلاق دورة: <span className="text-najmOrange">{c.name}</span></p>
                                                        <p className="text-xs font-bold text-gray-500">بقي {daysText} على الانطلاق ({c.start_date})</p>
                                                    </div>
                                                </div>
                                                <div className="px-4 py-1.5 bg-white rounded-lg text-[10px] font-black text-najmOrange shadow-sm border border-najmOrange/10 uppercase tracking-widest">
                                                    تنبيه اقتراب
                                                </div>
                                            </div>
                                        );
                                    }
                                }

                                // End alerts
                                if (c.status === 'ACTIVE' && c.end_date) {
                                    const diff = Math.ceil((new Date(c.end_date).getTime() - today) / (1000 * 60 * 60 * 24));
                                    if (diff >= 0 && diff <= 3) {
                                        const daysText = diff === 0 ? 'اليوم هو الأخير' : diff === 1 ? 'يوم واحد' : diff === 2 ? 'يومين' : '3 أيام';
                                        return (
                                            <div key={`end-${c.id}`} className="bg-danger/10 border border-danger/20 p-4 rounded-2xl flex items-center justify-between animate-in slide-in-from-right duration-500">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 bg-danger text-white rounded-xl flex items-center justify-center shadow-lg shadow-danger/20">
                                                        <X size={20} />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-black text-gray-800">اقتراب موعد انتهاء دورة: <span className="text-danger">{c.name}</span></p>
                                                        <p className="text-xs font-bold text-gray-500">بقي {daysText} على النهاية ({c.end_date})</p>
                                                    </div>
                                                </div>
                                                <div className="px-4 py-1.5 bg-white rounded-lg text-[10px] font-black text-danger shadow-sm border border-danger/10 uppercase tracking-widest">
                                                    تنبيه انتهاء
                                                </div>
                                            </div>
                                        );
                                    }
                                }
                                return null;
                            })
                            .filter(Boolean)
                        }
                    </div>
                )}

            {/* Controls */}
            <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-gray-100 flex flex-col xl:flex-row justify-between gap-6">
                <div className="flex flex-col md:flex-row gap-6 flex-1">
                    <div className="relative flex-1 max-w-md">
                        <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                        <input
                            type="text"
                            placeholder="بحث عن دورة..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pr-12 pl-6 py-3.5 bg-gray-50 border border-transparent rounded-2xl focus:bg-white focus:ring-4 focus:ring-najmPurple/5 focus:border-najmPurple/20 outline-none font-bold transition-all"
                        />
                    </div>

                    <div className="flex p-1 bg-gray-50 rounded-2xl border border-gray-100 min-w-[320px]">
                        <button
                            onClick={() => setStatusFilter('ALL')}
                            className={`flex-1 px-4 py-2.5 rounded-xl font-black text-xs transition-all ${statusFilter === 'ALL' ? 'bg-white text-najmPurple shadow-sm border border-gray-100' : 'text-gray-400 hover:text-gray-600'}`}
                        >
                            الكل
                        </button>
                        <button
                            onClick={() => setStatusFilter('ACTIVE')}
                            className={`flex-1 px-4 py-2.5 rounded-xl font-black text-xs transition-all ${statusFilter === 'ACTIVE' ? 'bg-white text-success shadow-sm border border-gray-100' : 'text-gray-400 hover:text-gray-600'}`}
                        >
                            النشطة
                        </button>
                        <button
                            onClick={() => setStatusFilter('PROGRAMMED')}
                            className={`flex-1 px-4 py-2.5 rounded-xl font-black text-xs transition-all ${statusFilter === 'PROGRAMMED' ? 'bg-white text-najmOrange shadow-sm border border-gray-100' : 'text-gray-400 hover:text-gray-600'}`}
                        >
                            المبرمجة
                        </button>
                        <button
                            onClick={() => setStatusFilter('INACTIVE')}
                            className={`flex-1 px-4 py-2.5 rounded-xl font-black text-xs transition-all ${statusFilter === 'INACTIVE' ? 'bg-white text-danger shadow-sm border border-gray-100' : 'text-gray-400 hover:text-gray-600'}`}
                        >
                            الملغاة
                        </button>
                    </div>
                </div>

                <div className="flex items-center gap-4 text-gray-400 text-sm font-bold bg-gray-50/50 px-6 py-3 rounded-2xl border border-gray-100/50">
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-najmPurple"></div>
                        <span>إجمالي المعروض: {filteredCourses.length}</span>
                    </div>
                    <div className="w-px h-4 bg-gray-200 mx-2"></div>
                    <span>الكلي: {courses.length}</span>
                </div>
            </div>

            {/* List */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {loading ? (
                    [1, 2, 3].map(i => <div key={i} className="h-64 bg-gray-100 rounded-[2.5rem] animate-pulse"></div>)
                ) : filteredCourses.length === 0 ? (
                    <div className="col-span-full bg-white rounded-[2.5rem] py-20 text-center border border-dashed border-gray-200">
                        <p className="text-gray-400 font-bold">لا توجد دورات مضافة حالياً</p>
                    </div>
                ) : (
                    filteredCourses.map(course => (
                        <div key={course.id} className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm hover:shadow-xl hover:shadow-najmPurple/5 transition-all group relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-najmPurple/5 rounded-full -mr-16 -mt-16 transition-transform group-hover:scale-110" />

                            <div className="relative space-y-6">
                                <div className="flex justify-between items-start">
                                    <div className={`p-3 rounded-xl ${course.type === 'TRAINING_COURSE' ? 'bg-najmPurple/10 text-najmPurple' :
                                        course.type === 'CONVERSATION' ? 'bg-najmOrange/10 text-najmOrange' :
                                            'bg-success/10 text-success'
                                        }`}>
                                        {getIcon(course.type)}
                                    </div>
                                    <div className="flex gap-2">
                                        <button onClick={() => handleOpenGroupsModal(course)} className="flex items-center gap-1.5 px-3 py-1 bg-najmPurple/5 text-najmPurple rounded-lg text-[10px] font-black hover:bg-najmPurple/10 transition-colors">
                                            <Plus size={12} /> إدارة الأفواج ({course.groups?.length || 0})
                                        </button>
                                        <button onClick={() => handleOpenModal(course)} className="p-2 text-gray-400 hover:text-najmPurple hover:bg-najmPurple/10 rounded-lg transition-colors">
                                            <Edit2 size={18} />
                                        </button>
                                        <button onClick={() => handleDelete(course.id)} className="p-2 text-gray-400 hover:text-danger hover:bg-danger/10 rounded-lg transition-colors">
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <div className="flex items-center justify-between mb-1">
                                        <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                                            {getTypeName(course.type)}
                                        </span>
                                        <div className="flex gap-1">
                                            {course.status === 'ACTIVE' && <span className="text-[10px] font-black px-2 py-0.5 bg-success/10 text-success rounded-full">نشطة</span>}
                                            {course.status === 'PROGRAMMED' && <span className="text-[10px] font-black px-2 py-0.5 bg-najmOrange/10 text-najmOrange rounded-full">مبرمجة</span>}
                                            {course.status === 'INACTIVE' && <span className="text-[10px] font-black px-2 py-0.5 bg-danger/10 text-danger rounded-full">ملغاة</span>}
                                        </div>
                                    </div>
                                    <h3 className="text-xl font-black text-gray-800">{course.name}</h3>

                                    <div className="flex flex-wrap gap-2 mt-3">
                                        <div className="flex items-center gap-1.5 px-3 py-1 bg-gray-50 text-gray-400 rounded-lg text-[10px] font-black uppercase tracking-wider">
                                            {course.duration_type === 'INTENSIVE' ? (
                                                <><Calendar size={10} /> {course.duration_days} أيام</>
                                            ) : (
                                                <><Clock3 size={10} /> {course.duration_months} أشهر</>
                                            )}
                                        </div>
                                        {course.start_date && (
                                            <div className="flex items-center gap-1.5 px-3 py-1 bg-najmOrange/10 text-najmOrange rounded-lg text-[10px] font-black uppercase tracking-wider">
                                                <Calendar size={10} /> البداية: {course.start_date}
                                            </div>
                                        )}
                                        {course.end_date && (
                                            <div className="flex items-center gap-1.5 px-3 py-1 bg-danger/10 text-danger rounded-lg text-[10px] font-black uppercase tracking-wider">
                                                <X size={10} /> النهاية: {course.end_date}
                                            </div>
                                        )}
                                    </div>

                                    {course.description && (
                                        <p className="text-gray-400 text-sm font-bold mt-4 line-clamp-2 leading-relaxed">
                                            {course.description}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6">
                    <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm animate-in fade-in" onClick={() => setIsModalOpen(false)} />
                    <div className="relative bg-white w-full max-w-xl rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
                        <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                            <div>
                                <h2 className="text-2xl font-black text-gray-800">{editingCourse ? 'تعديل الدورة' : 'إضافة دورة جديدة'}</h2>
                                <p className="text-gray-400 text-sm font-bold">أكمل البيانات التالية لحفظ الدورة</p>
                            </div>
                            <button onClick={() => setIsModalOpen(false)} className="p-3 hover:bg-white rounded-2xl transition-colors text-gray-400 shadow-sm border border-transparent hover:border-gray-100"><X size={24} /></button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-8 space-y-6 max-h-[70vh] overflow-y-auto">
                            <div className="space-y-2">
                                <label className="text-sm font-black text-gray-600">اسم الدورة</label>
                                <input
                                    required
                                    value={formData.name}
                                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                                    className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:bg-white focus:ring-4 focus:ring-najmPurple/5 focus:border-najmPurple/20 outline-none font-bold transition-all"
                                    placeholder="مثال: دورة الإعلام الآلي"
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div className="space-y-2">
                                    <label className="text-sm font-black text-gray-600">نوع الدورة</label>
                                    <select
                                        value={formData.type}
                                        onChange={e => setFormData({ ...formData, type: e.target.value as RegistrationType })}
                                        className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:bg-white outline-none font-black text-najmPurple"
                                    >
                                        <option value="TRAINING_COURSE">دورة تكوينية</option>
                                        <option value="SUPPORT_LESSONS">دعم مدرسي</option>
                                        <option value="CONVERSATION">محادثة</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-black text-gray-600">حالة الدورة</label>
                                    <select
                                        value={formData.status}
                                        onChange={e => setFormData({ ...formData, status: e.target.value as any })}
                                        className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:bg-white outline-none font-black text-gray-700"
                                    >
                                        <option value="ACTIVE">النشطة</option>
                                        <option value="PROGRAMMED">المبرمجة</option>
                                        <option value="INACTIVE">الملغاة / المتوقفة</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-black text-gray-600">السعر (دج)</label>
                                    <input
                                        type="number"
                                        value={formData.default_price}
                                        onChange={e => setFormData({ ...formData, default_price: Number(e.target.value) })}
                                        className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:bg-white outline-none font-black"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {formData.status === 'PROGRAMMED' && (
                                    <div className="space-y-2 animate-in slide-in-from-top-2 duration-300">
                                        <label className="text-sm font-black text-najmOrange flex items-center gap-2">
                                            <Calendar size={18} /> تاريخ الانطلاق
                                        </label>
                                        <input
                                            type="date"
                                            required={formData.status === 'PROGRAMMED'}
                                            value={formData.start_date}
                                            onChange={e => setFormData({ ...formData, start_date: e.target.value })}
                                            className="w-full px-6 py-4 bg-najmOrange/5 border border-najmOrange/20 rounded-2xl focus:bg-white outline-none font-black text-najmOrange"
                                        />
                                    </div>
                                )}

                                {(formData.status === 'ACTIVE' || formData.status === 'PROGRAMMED') && (
                                    <div className="space-y-2 animate-in slide-in-from-top-2 duration-300">
                                        <label className="text-sm font-black text-danger flex items-center gap-2">
                                            <X size={18} /> تاريخ النهاية
                                        </label>
                                        <input
                                            type="date"
                                            value={formData.end_date}
                                            onChange={e => setFormData({ ...formData, end_date: e.target.value })}
                                            className="w-full px-6 py-4 bg-danger/5 border border-danger/20 rounded-2xl focus:bg-white outline-none font-black text-danger"
                                        />
                                    </div>
                                )}
                            </div>

                            {(formData.status === 'ACTIVE' || formData.status === 'PROGRAMMED') && (
                                <p className="text-[10px] font-bold text-gray-400 -mt-4 pr-2">
                                    {formData.status === 'PROGRAMMED' ? 'سيتم التفعيل والأرشفة تلقائياً بناءً على التواريخ المحددة' : 'سيتم أرشفة الدورة (إيقافها) تلقائياً في تاريخ النهاية المحدد'}
                                </p>
                            )}

                            <div className="space-y-4 p-6 bg-gray-50 rounded-[2rem] border border-gray-100/50">
                                <label className="text-sm font-black text-gray-600 block">مدة الدورة</label>
                                <div className="flex gap-4 p-1 bg-white rounded-2xl border border-gray-100 shadow-sm">
                                    <button
                                        type="button"
                                        onClick={() => setFormData({ ...formData, duration_type: 'INTENSIVE' })}
                                        className={`flex-1 py-3 rounded-xl font-black text-sm transition-all ${formData.duration_type === 'INTENSIVE' ? 'bg-najmPurple text-white shadow-lg' : 'text-gray-400'}`}
                                    >
                                        مكثفة (أيام)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setFormData({ ...formData, duration_type: 'LONG' })}
                                        className={`flex-1 py-3 rounded-xl font-black text-sm transition-all ${formData.duration_type === 'LONG' ? 'bg-najmPurple text-white shadow-lg' : 'text-gray-400'}`}
                                    >
                                        طويلة (أشهر)
                                    </button>
                                </div>

                                {formData.duration_type === 'INTENSIVE' ? (
                                    <div className="animate-in slide-in-from-top-2 duration-300">
                                        <div className="space-y-2">
                                            <label className="text-xs font-black text-gray-400">عدد الأيام</label>
                                            <input
                                                type="number"
                                                value={formData.duration_days}
                                                onChange={e => setFormData({ ...formData, duration_days: Number(e.target.value) })}
                                                className="w-full px-6 py-3 bg-white border border-gray-100 rounded-xl focus:ring-2 focus:ring-najmPurple/10 outline-none font-bold"
                                                placeholder="مثال: 5"
                                            />
                                        </div>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-2 gap-4 animate-in slide-in-from-top-2 duration-300">
                                        <div className="space-y-2">
                                            <label className="text-xs font-black text-gray-400">عدد الأشهر</label>
                                            <input
                                                type="number"
                                                value={formData.duration_months}
                                                onChange={e => setFormData({ ...formData, duration_months: Number(e.target.value) })}
                                                className="w-full px-6 py-3 bg-white border border-gray-100 rounded-xl focus:ring-2 focus:ring-najmPurple/10 outline-none font-bold"
                                                placeholder="مثال: 3"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-xs font-black text-gray-400">حصص في الأسبوع</label>
                                            <input
                                                type="number"
                                                value={formData.sessions_per_week}
                                                onChange={e => setFormData({ ...formData, sessions_per_week: Number(e.target.value) })}
                                                className="w-full px-6 py-3 bg-white border border-gray-100 rounded-xl focus:ring-2 focus:ring-najmPurple/10 outline-none font-bold"
                                                placeholder="مثال: 2"
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>

                            <button
                                type="submit"
                                className="w-full py-5 bg-najmPurple text-white rounded-2xl font-black text-lg shadow-xl shadow-najmPurple/20 hover:bg-najmPurple/90 transition-all flex items-center justify-center gap-2"
                            >
                                <Plus size={24} /> {editingCourse ? 'حفظ التعديلات' : 'إضافة الدورة'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Groups Management Modal */}
            {isGroupsModalOpen && selectedCourseForGroups && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6">
                    <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm animate-in fade-in" onClick={() => setIsGroupsModalOpen(false)} />
                    <div className="relative bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
                        <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                            <div>
                                <h2 className="text-2xl font-black text-gray-800">إدارة أفواج دورة: {selectedCourseForGroups.name}</h2>
                                <p className="text-gray-400 text-sm font-bold">إضافة وتعديل المواعيد والأفواج</p>
                            </div>
                            <button onClick={() => setIsGroupsModalOpen(false)} className="p-3 hover:bg-white rounded-2xl transition-colors text-gray-400 shadow-sm border border-transparent hover:border-gray-100"><X size={24} /></button>
                        </div>

                        <div className="p-8 space-y-6 max-h-[70vh] overflow-y-auto">
                            {!isGroupFormOpen ? (
                                <>
                                    <button
                                        onClick={() => handleOpenGroupForm()}
                                        className="w-full py-4 border-2 border-dashed border-najmPurple/20 text-najmPurple rounded-2xl font-black hover:bg-najmPurple/5 transition-all flex items-center justify-center gap-2"
                                    >
                                        <Plus size={20} /> إضافة فوج جديد
                                    </button>

                                    <div className="space-y-4">
                                        {groups.length === 0 ? (
                                            <div className="text-center py-10 text-gray-400 font-bold">لا توجد أفواج مضافة</div>
                                        ) : (
                                            groups.map(group => (
                                                <div key={group.id} className="p-6 bg-gray-50 rounded-3xl border border-gray-100 flex justify-between items-center">
                                                    <div>
                                                        <h4 className="font-black text-gray-800 text-lg">{group.name}</h4>
                                                        <div className="flex gap-4 mt-1 text-sm text-gray-500 font-bold">
                                                            <span className="flex items-center gap-1"><Calendar size={14} /> {group.day}</span>
                                                            <span className="flex items-center gap-1"><Clock3 size={14} /> {group.start_time} - {group.end_time}</span>
                                                        </div>
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <button onClick={() => handleOpenGroupForm(group)} className="p-2 text-gray-400 hover:text-najmPurple transition-colors"><Edit2 size={18} /></button>
                                                        <button onClick={() => handleGroupDelete(group.id)} className="p-2 text-gray-400 hover:text-danger transition-colors"><Trash2 size={18} /></button>
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </>
                            ) : (
                                <form onSubmit={handleGroupSubmit} className="space-y-6 animate-in slide-in-from-bottom-4 duration-300">
                                    <h3 className={editingGroup ? "text-lg font-black text-najmPurple" : "text-lg font-black text-najmPurple"}>
                                        {editingGroup ? 'تعديل الفوج' : 'إضافة فوج جديد'}
                                    </h3>

                                    <div className="space-y-2">
                                        <label className="text-sm font-black text-gray-600">اسم الفوج</label>
                                        <input
                                            required
                                            value={groupFormData.name}
                                            onChange={e => setGroupFormData({ ...groupFormData, name: e.target.value })}
                                            className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:bg-white outline-none font-bold"
                                            placeholder="مثال: الفوج الأول"
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <label className="text-sm font-black text-gray-600">اليوم</label>
                                            <select
                                                value={groupFormData.day}
                                                onChange={e => setGroupFormData({ ...groupFormData, day: e.target.value })}
                                                className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:bg-white outline-none font-bold"
                                            >
                                                {['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'].map(d => <option key={d} value={d}>{d}</option>)}
                                            </select>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <label className="text-sm font-black text-gray-600">من</label>
                                                <input
                                                    type="time"
                                                    value={groupFormData.start_time}
                                                    onChange={e => setGroupFormData({ ...groupFormData, start_time: e.target.value })}
                                                    className="w-full px-4 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:bg-white outline-none font-bold"
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-sm font-black text-gray-600">إلى</label>
                                                <input
                                                    type="time"
                                                    value={groupFormData.end_time}
                                                    onChange={e => setGroupFormData({ ...groupFormData, end_time: e.target.value })}
                                                    className="w-full px-4 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:bg-white outline-none font-bold"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex gap-4 pt-4">
                                        <button
                                            type="submit"
                                            className="flex-1 py-4 bg-najmPurple text-white rounded-2xl font-black shadow-lg hover:bg-najmPurple/90 transition-all"
                                        >
                                            حفظ الفوج
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setIsGroupFormOpen(false)}
                                            className="px-8 py-4 bg-gray-100 text-gray-500 rounded-2xl font-black hover:bg-gray-200 transition-all"
                                        >
                                            إلغاء
                                        </button>
                                    </div>
                                </form>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CourseManagement;
