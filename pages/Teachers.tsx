
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    GraduationCap,
    Plus,
    Phone,
    BookOpen,
    User,
    X,
    Save,
    Trash2,
    Edit2,
    AlertTriangle,
    Info,
    Calendar,
    Activity,
    Search,
    Users,
    Clock,
    Hash,
    MoreHorizontal,
    ChevronLeft,
    Languages
} from 'lucide-react';
import { getTeachers, createTeacher, updateTeacher, deleteTeacher, getTeacherWeeklyLoad, getAvailableCourses } from '../services/supabaseServices';
import { Teacher, Phase, SUPPORT_SUBJECTS, PHASE_SUBJECTS, ACADEMIC_MAP, CONVERSATION_LANGUAGES, Language, Course } from '../types';

const Teachers: React.FC = () => {
    const navigate = useNavigate();
    const [teachers, setTeachers] = useState<Teacher[]>([]);
    const [teacherLoads, setTeacherLoads] = useState<Record<string, number>>({});
    const [loading, setLoading] = useState(true);
    const [showAdd, setShowAdd] = useState(false);
    const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
    const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [trainingCourses, setTrainingCourses] = useState<Course[]>([]);
    const [activeTab, setActiveTab] = useState<'ALL' | 'SUPPORT' | 'CONVERSATION' | 'TRAINING'>('ALL');
    const [formCategory, setFormCategory] = useState<'SUPPORT' | 'CONVERSATION' | 'TRAINING'>('SUPPORT');

    const [formData, setFormData] = useState<Omit<Teacher, 'id'>>({
        full_name: '',
        phone: '',
        expertise_subjects: [],
        expertise_phases: [],
        expertise_languages: [],
        expertise_training_courses: [],
        default_percentage: 50,
        payout_method: 'PERCENTAGE',
        payout_value: 50
    });

    const fetchTeachers = async () => {
        setLoading(true);
        const data = await getTeachers();
        setTeachers(data);

        // Fetch loads for each teacher
        const loads: Record<string, number> = {};
        for (const t of data) {
            loads[t.id] = await getTeacherWeeklyLoad(t.id);
        }
        setTeacherLoads(loads);

        const courses = await getAvailableCourses('TRAINING_COURSE');
        setTrainingCourses(courses);

        setLoading(false);
    };

    useEffect(() => {
        fetchTeachers();
    }, []);

    // Filter teachers based on search query
    const filteredTeachers = useMemo(() => {
        return teachers.filter(t => {
            const matchesSearch = t.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                t.phone.includes(searchQuery);

            if (!matchesSearch) return false;

            if (activeTab === 'SUPPORT') {
                return t.expertise_subjects.length > 0;
            } else if (activeTab === 'CONVERSATION') {
                return t.expertise_languages.length > 0;
            } else if (activeTab === 'TRAINING') {
                return (t.expertise_training_courses?.length || 0) > 0;
            }

            return true;
        });
    }, [teachers, searchQuery, activeTab]);

    // Calculate stats
    const stats = useMemo(() => {
        const total = teachers.length;
        const totalHours = Object.values(teacherLoads).reduce((acc, curr) => acc + curr, 0);
        const avgLoad = total > 0 ? (totalHours / total).toFixed(1) : 0;
        const overloaded = teachers.filter(t => {
            const load = teacherLoads[t.id] || 0;
            const max = t.max_weekly_hours || 30;
            return load >= max * 0.8;
        }).length;

        return { total, avgLoad, overloaded };
    }, [teachers, teacherLoads]);

    const toggleExpertise = (field: keyof typeof formData, value: any) => {
        const current = formData[field] as any[];
        if (Array.isArray(current)) {
            if (current.includes(value)) {
                setFormData({ ...formData, [field]: current.filter(v => v !== value) });
            } else {
                setFormData({ ...formData, [field]: [...current, value] });
            }
        }
    };

    const handleOpenEdit = (teacher: Teacher) => {
        setEditingTeacher(teacher);
        setFormData({
            full_name: teacher.full_name,
            phone: teacher.phone,
            expertise_subjects: teacher.expertise_subjects || [],
            expertise_phases: teacher.expertise_phases || [],
            expertise_languages: teacher.expertise_languages || [],
            expertise_training_courses: teacher.expertise_training_courses || [],
            default_percentage: teacher.default_percentage || 50,
            payout_method: teacher.payout_method || 'PERCENTAGE',
            payout_value: teacher.payout_value || teacher.default_percentage || 50
        });

        // Set form category based on existing expertise
        if (teacher.expertise_subjects.length > 0) setFormCategory('SUPPORT');
        else if (teacher.expertise_languages.length > 0) setFormCategory('CONVERSATION');
        else if (teacher.expertise_training_courses?.length > 0) setFormCategory('TRAINING');

        setShowAdd(true);
    };

    const handleCloseModal = () => {
        setShowAdd(false);
        setEditingTeacher(null);
        setFormData({
            full_name: '',
            phone: '',
            expertise_subjects: [],
            expertise_phases: [],
            expertise_languages: [],
            expertise_training_courses: [],
            default_percentage: 50,
            payout_method: 'PERCENTAGE',
            payout_value: 50
        });
        setFormCategory('SUPPORT');
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (formData.full_name && formData.phone) {
            if (editingTeacher) {
                const success = await updateTeacher(editingTeacher.id, formData);
                if (success) {
                    handleCloseModal();
                    fetchTeachers();
                } else {
                    alert('فشل تحديث بيانات الأستاذ');
                }
            } else {
                const result = await createTeacher(formData);
                if (result.success && result.data) {
                    handleCloseModal();
                    fetchTeachers();
                } else {
                    alert(`فشل إضافة الأستاذ: ${result.error}`);
                }
            }
        }
    };

    const handleDelete = async () => {
        if (!deleteConfirmId) return;
        const success = await deleteTeacher(deleteConfirmId);
        if (success) {
            setTeachers(prev => prev.filter(t => t.id !== deleteConfirmId));
            setDeleteConfirmId(null);
        } else {
            alert('حدث خطأ أثناء حذف الأستاذ');
        }
    };

    const selectedTeacherForDelete = teachers.find(t => t.id === deleteConfirmId);

    return (
        <div className="space-y-6 animate-in fade-in duration-500 pb-10">
            {/* Header Area */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
                <div>
                    <h1 className="text-3xl font-extrabold text-gray-800">إدارة الأساتذة</h1>
                    <p className="text-gray-500">متابعة أحمال العمل وتوزيع المواد التعليمية</p>
                </div>
                <button
                    onClick={() => setShowAdd(true)}
                    className="px-6 py-3 bg-najmPurple text-white rounded-xl shadow-lg shadow-najmPurple/20 flex items-center justify-center gap-2 font-bold hover:bg-najmPurple/90 transition-all active:scale-95"
                >
                    <Plus size={18} /> إضافة أستاذ جديد
                </button>
            </div>

            {/* Statistics Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-5">
                    <div className="w-14 h-14 rounded-2xl bg-najmPurple/10 text-najmPurple flex items-center justify-center">
                        <Users size={28} />
                    </div>
                    <div>
                        <p className="text-sm font-bold text-gray-400">إجمالي الأساتذة</p>
                        <h3 className="text-2xl font-black text-gray-800">{stats.total}</h3>
                    </div>
                </div>
                <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-5">
                    <div className="w-14 h-14 rounded-2xl bg-success/10 text-success flex items-center justify-center">
                        <Clock size={28} />
                    </div>
                    <div>
                        <p className="text-sm font-bold text-gray-400">متوسط الحمل</p>
                        <h3 className="text-2xl font-black text-gray-800">{stats.avgLoad} <span className="text-sm font-bold text-gray-400">ساعة/أسبوع</span></h3>
                    </div>
                </div>
                <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-5">
                    <div className="w-14 h-14 rounded-2xl bg-danger/10 text-danger flex items-center justify-center">
                        <Activity size={28} />
                    </div>
                    <div>
                        <p className="text-sm font-bold text-gray-400">ضغط مرتفع</p>
                        <h3 className="text-2xl font-black text-gray-800">{stats.overloaded} <span className="text-sm font-bold text-gray-400">أساتذة</span></h3>
                    </div>
                </div>
            </div>

            {/* Search and Filters */}
            <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-6">
                <div className="flex flex-col xl:flex-row justify-between gap-6">
                    {/* Main Tabs */}
                    <div className="flex bg-gray-100 p-1.5 rounded-2xl w-fit">
                        <button onClick={() => setActiveTab('ALL')} className={`px-8 py-2.5 rounded-xl font-black text-sm transition-all ${activeTab === 'ALL' ? 'bg-white text-najmPurple shadow-md' : 'text-gray-500 hover:text-gray-700'}`}>الكل</button>
                        <button onClick={() => setActiveTab('SUPPORT')} className={`px-8 py-2.5 rounded-xl font-black text-sm transition-all ${activeTab === 'SUPPORT' ? 'bg-white text-najmPurple shadow-md' : 'text-gray-500 hover:text-gray-700'}`}>دروس الدعم</button>
                        <button onClick={() => setActiveTab('CONVERSATION')} className={`px-8 py-2.5 rounded-xl font-black text-sm transition-all ${activeTab === 'CONVERSATION' ? 'bg-white text-najmPurple shadow-md' : 'text-gray-500 hover:text-gray-700'}`}>المحادثة</button>
                        <button onClick={() => setActiveTab('TRAINING')} className={`px-8 py-2.5 rounded-xl font-black text-sm transition-all ${activeTab === 'TRAINING' ? 'bg-white text-najmPurple shadow-md' : 'text-gray-500 hover:text-gray-700'}`}>الدورات</button>
                    </div>

                    <div className="relative flex-1 max-w-md">
                        <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                        <input
                            type="text"
                            placeholder="ابحث عن أستاذ بالاسم أو رقم الهاتف..."
                            className="w-full pr-12 pl-4 py-3.5 bg-gray-50 border border-transparent rounded-2xl focus:bg-white focus:ring-4 focus:ring-najmPurple/5 focus:border-najmPurple/20 outline-none font-bold transition-all"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            {/* Teachers List */}
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-right border-collapse">
                        <thead>
                            <tr className="bg-gray-50/50 border-b border-gray-50">
                                <th className="px-6 py-4 text-sm font-black text-gray-400 uppercase tracking-wider">الأستاذ</th>
                                <th className="px-6 py-4 text-sm font-black text-gray-400 uppercase tracking-wider">المواد واللغات</th>
                                <th className="px-6 py-4 text-sm font-black text-gray-400 uppercase tracking-wider">الحمل الأسبوعي</th>
                                <th className="px-6 py-4 text-sm font-black text-gray-400 uppercase tracking-wider">النسبة (%)</th>
                                <th className="px-6 py-4 text-sm font-black text-gray-400 uppercase tracking-wider">الإجراءات</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {loading ? (
                                <tr>
                                    <td colSpan={4} className="px-6 py-20 text-center text-gray-400 font-bold animate-pulse">جاري تحميل البيانات...</td>
                                </tr>
                            ) : filteredTeachers.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="px-6 py-20 text-center text-gray-400 font-bold">لا يوجد نتائج تطابق بحثك</td>
                                </tr>
                            ) : filteredTeachers.map((teacher) => {
                                const load = teacherLoads[teacher.id] || 0;
                                const max = teacher.max_weekly_hours || 30;
                                const percentage = Math.min((load / max) * 100, 100);
                                const isCritical = percentage >= 80;

                                return (
                                    <tr key={teacher.id} className="hover:bg-gray-50/50 transition-colors group">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center gap-4">
                                                <div className="w-11 h-11 rounded-xl bg-najmPurple/10 text-najmPurple flex items-center justify-center text-lg font-black group-hover:bg-najmPurple group-hover:text-white transition-all">
                                                    {teacher.full_name[0]}
                                                </div>
                                                <div>
                                                    <div className="text-base font-black text-gray-800">{teacher.full_name}</div>
                                                    <div className="text-xs font-bold text-gray-400 flex items-center gap-1">
                                                        <Phone size={10} /> {teacher.phone}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-wrap gap-1 max-w-[250px]">
                                                {teacher.expertise_subjects.slice(0, 2).map(s => (
                                                    <span key={s} className="px-2 py-0.5 bg-najmPurple/5 text-najmPurple text-[10px] font-black rounded-lg border border-najmPurple/10">{s}</span>
                                                ))}
                                                {teacher.expertise_languages.slice(0, 1).map(l => (
                                                    <span key={l} className="px-2 py-0.5 bg-najmOrange/5 text-najmOrange text-[10px] font-black rounded-lg border border-najmOrange/10">{l}</span>
                                                ))}
                                                {teacher.expertise_training_courses?.slice(0, 1).map(c => (
                                                    <span key={c} className="px-2 py-0.5 bg-success/5 text-success text-[10px] font-black rounded-lg border border-success/10">{c}</span>
                                                ))}
                                                {(teacher.expertise_subjects.length > 2 || teacher.expertise_languages.length > 1 || (teacher.expertise_training_courses?.length || 0) > 1) && (
                                                    <span className="text-[10px] font-bold text-gray-400 p-1">
                                                        +{Math.max(0, teacher.expertise_subjects.length - 2) +
                                                            Math.max(0, teacher.expertise_languages.length - 1) +
                                                            Math.max(0, (teacher.expertise_training_courses?.length || 0) - 1)} أكثر
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="w-48">
                                                <div className="flex justify-between items-center mb-1.5">
                                                    <span className={`text-[10px] font-black ${isCritical ? 'text-danger' : 'text-gray-500'}`}>
                                                        {load} / {max} ساعة
                                                    </span>
                                                    <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-md ${isCritical ? 'bg-danger/10 text-danger' : 'bg-success/10 text-success'}`}>
                                                        {isCritical ? 'حمل مرتفع' : 'طبيعي'}
                                                    </span>
                                                </div>
                                                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                                                    <div
                                                        className={`h-full transition-all duration-500 ${isCritical ? 'bg-danger' : 'bg-success'}`}
                                                        style={{ width: `${percentage}%` }}
                                                    ></div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="font-black text-najmPurple bg-najmPurple/5 px-2 py-1 rounded-lg border border-najmPurple/10">
                                                {teacher.payout_method === 'PERCENTAGE' ? `${teacher.payout_value || teacher.default_percentage}%` :
                                                    teacher.payout_method === 'PER_SESSION' ? `${teacher.payout_value} دج/حصة` :
                                                        teacher.payout_method === 'PER_HOUR' ? `${teacher.payout_value} دج/ساعة` :
                                                            teacher.payout_method === 'TOTAL_DIV_3' ? 'إجمالي / 3' :
                                                                'إجمالي - مصاريف / 2'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center gap-2">
                                                <button
                                                    onClick={() => navigate(`/teacher-schedule/${teacher.id}`)}
                                                    className="p-2.5 bg-gray-50 text-najmPurple rounded-xl hover:bg-najmPurple hover:text-white transition-all shadow-sm"
                                                    title="عرض الجدول"
                                                >
                                                    <Calendar size={18} />
                                                </button>
                                                <button
                                                    onClick={() => handleOpenEdit(teacher)}
                                                    className="p-2.5 bg-gray-50 text-gray-600 rounded-xl hover:bg-gray-200 transition-all shadow-sm"
                                                    title="تعديل"
                                                >
                                                    <Edit2 size={18} />
                                                </button>
                                                <button
                                                    onClick={() => setDeleteConfirmId(teacher.id)}
                                                    className="p-2.5 bg-gray-50 text-danger/60 rounded-xl hover:bg-danger hover:text-white transition-all shadow-sm"
                                                    title="حذف"
                                                >
                                                    <Trash2 size={18} />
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

            {/* Modals remain similarly styled to maintain consistency but with some polish */}
            {showAdd && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
                    <div className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
                        <div className="bg-najmPurple p-6 text-white flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-white/20 rounded-xl">
                                    {editingTeacher ? <Edit2 size={24} /> : <User size={24} />}
                                </div>
                                <h2 className="text-xl font-black">{editingTeacher ? 'تعديل بيانات الأستاذ' : 'إضافة أستاذ جديد'}</h2>
                            </div>
                            <button onClick={handleCloseModal} className="hover:bg-white/10 p-2 rounded-xl transition-colors"><X size={24} /></button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-8 space-y-6 max-h-[80vh] overflow-y-auto custom-scrollbar">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <label className="text-sm font-black text-gray-600">الاسم الكامل</label>
                                    <input required value={formData.full_name} onChange={e => setFormData({ ...formData, full_name: e.target.value })} className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-najmPurple/10 outline-none font-bold" placeholder="أ. فلان بن فلان" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-sm font-black text-gray-600">رقم الهاتف</label>
                                    <input required value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-najmPurple/10 outline-none text-left font-bold" dir="ltr" placeholder="05/06/07..." />
                                </div>

                                <div className="space-y-1">
                                    <label className="text-sm font-black text-gray-600">مجال التدريس</label>
                                    <select
                                        value={formCategory}
                                        onChange={(e) => setFormCategory(e.target.value as any)}
                                        className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-najmPurple/10 outline-none font-bold appearance-none cursor-pointer"
                                    >
                                        <option value="SUPPORT">دروس الدعم</option>
                                        <option value="CONVERSATION">المحادثة</option>
                                        <option value="TRAINING">الدورات التكوينية</option>
                                    </select>
                                </div>

                                <div className="space-y-1">
                                    <label className="text-sm font-black text-gray-600">طريقة دفع المستحقات</label>
                                    <select
                                        value={formData.payout_method}
                                        onChange={(e) => setFormData({ ...formData, payout_method: e.target.value as any })}
                                        className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-najmPurple/10 outline-none font-bold appearance-none cursor-pointer"
                                    >
                                        <option value="PERCENTAGE">نسبة مئوية</option>
                                        <option value="PER_SESSION">بالحصة</option>
                                        <option value="PER_HOUR">بالساعة</option>
                                        <option value="TOTAL_DIV_3">إجمالي المبلغ / 3</option>
                                        <option value="TOTAL_MINUS_EXP_DIV_2">إجمالي المبلغ - المصاريف / 2</option>
                                    </select>
                                </div>

                                {(['PERCENTAGE', 'PER_SESSION', 'PER_HOUR'].includes(formData.payout_method)) && (
                                    <div className="space-y-1 col-span-2">
                                        <label className="text-sm font-black text-gray-600">
                                            {formData.payout_method === 'PERCENTAGE' ? 'نسبة الربح (%)' : 'القيمة المالية (دج)'}
                                        </label>
                                        <input
                                            required
                                            type="number"
                                            min="0"
                                            value={formData.payout_value}
                                            onChange={e => setFormData({ ...formData, payout_value: Number(e.target.value), default_percentage: formData.payout_method === 'PERCENTAGE' ? Number(e.target.value) : formData.default_percentage })}
                                            className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-najmPurple/10 outline-none font-bold"
                                            placeholder={formData.payout_method === 'PERCENTAGE' ? "50" : "1000"}
                                        />
                                    </div>
                                )}
                            </div>

                            <div className="space-y-4">
                                {formCategory === 'SUPPORT' && (
                                    <div className="space-y-4 pt-4 border-t border-gray-100 animate-in fade-in slide-in-from-top-2 duration-300">
                                        <div className="flex items-center gap-3 mb-2">
                                            <div className="w-8 h-8 rounded-lg bg-najmPurple/10 text-najmPurple flex items-center justify-center"><GraduationCap size={18} /></div>
                                            <p className="text-sm font-black text-gray-800">تفاصيل دروس الدعم</p>
                                        </div>

                                        <div className="bg-gray-50/50 p-4 rounded-2xl space-y-4">
                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">الأطوار التعليمية</label>
                                                <div className="flex flex-wrap gap-2">
                                                    {['PRIMARY', 'MIDDLE', 'SECONDARY'].map((p) => (
                                                        <button key={p} type="button" onClick={() => toggleExpertise('expertise_phases', p)} className={`px-5 py-2 rounded-xl text-xs font-black border-2 transition-all ${formData.expertise_phases.includes(p as Phase) ? 'bg-najmPurple border-najmPurple text-white shadow-md' : 'bg-white text-gray-400 border-gray-100 hover:border-najmPurple/20'}`}>
                                                            {p === 'PRIMARY' ? 'ابتدائي' : p === 'MIDDLE' ? 'متوسط' : 'ثانوي'}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>

                                            {['PRIMARY', 'MIDDLE', 'SECONDARY'].map((p) => {
                                                const phaseName = p === 'PRIMARY' ? 'الابتدائي' : p === 'MIDDLE' ? 'المتوسط' : 'الثانوي';
                                                const isPhaseSelected = formData.expertise_phases.includes(p as Phase);
                                                if (!isPhaseSelected) return null;

                                                return (
                                                    <div key={p} className="space-y-2 animate-in slide-in-from-right duration-300">
                                                        <label className="text-[10px] font-black text-najmPurple uppercase tracking-widest flex items-center gap-2">
                                                            <div className="w-1 h-3 bg-najmPurple rounded-full"></div> مواد طور {phaseName}
                                                        </label>
                                                        <div className="flex flex-wrap gap-2">
                                                            {PHASE_SUBJECTS[p as Phase].map((s) => (
                                                                <button key={s} type="button" onClick={() => toggleExpertise('expertise_subjects', s)} className={`px-4 py-2 rounded-xl text-[11px] font-black border-2 transition-all ${formData.expertise_subjects.includes(s) ? 'bg-najmPurple/10 border-najmPurple text-najmPurple shadow-sm' : 'bg-white text-gray-400 border-gray-100 hover:border-najmPurple/20'}`}>
                                                                    {s}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {formCategory === 'CONVERSATION' && (
                                    <div className="space-y-4 pt-6 border-t border-gray-100 animate-in fade-in slide-in-from-top-2 duration-300">
                                        <div className="flex items-center gap-3 mb-2">
                                            <div className="w-8 h-8 rounded-lg bg-najmOrange/10 text-najmOrange flex items-center justify-center"><Languages size={18} /></div>
                                            <p className="text-sm font-black text-gray-800">تفاصيل المحادثة (اللغات)</p>
                                        </div>
                                        <div className="bg-najmOrange/5 p-4 rounded-2xl">
                                            <div className="flex flex-wrap gap-2">
                                                {CONVERSATION_LANGUAGES.map((l) => (
                                                    <button key={l} type="button" onClick={() => toggleExpertise('expertise_languages', l)} className={`px-5 py-2 rounded-xl text-xs font-black border-2 transition-all ${formData.expertise_languages.includes(l) ? 'bg-najmOrange border-najmOrange text-white shadow-md' : 'bg-white text-gray-400 border-gray-100 hover:border-najmOrange/20'}`}>
                                                        {l}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {formCategory === 'TRAINING' && (
                                    <div className="space-y-4 pt-6 border-t border-gray-100 animate-in fade-in slide-in-from-top-2 duration-300">
                                        <div className="flex items-center gap-3 mb-2">
                                            <div className="w-8 h-8 rounded-lg bg-success/10 text-success flex items-center justify-center"><BookOpen size={18} /></div>
                                            <p className="text-sm font-black text-gray-800">تفاصيل الدورات التكوينية</p>
                                        </div>
                                        <div className="bg-success/5 p-4 rounded-2xl">
                                            <div className="flex flex-wrap gap-2">
                                                {trainingCourses.length === 0 ? (
                                                    <p className="text-xs font-bold text-gray-400">لا توجد دورات تكوينية مضافة حالياً</p>
                                                ) : (
                                                    trainingCourses.map((c) => (
                                                        <button key={c.id} type="button" onClick={() => toggleExpertise('expertise_training_courses', c.name)} className={`px-5 py-2 rounded-xl text-xs font-black border-2 transition-all ${formData.expertise_training_courses?.includes(c.name) ? 'bg-success border-success text-white shadow-md' : 'bg-white text-gray-400 border-gray-100 hover:border-success/20'}`}>
                                                            {c.name}
                                                        </button>
                                                    ))
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="pt-6 flex gap-4">
                                <button type="button" onClick={handleCloseModal} className="flex-1 py-4 bg-gray-100 text-gray-600 rounded-2xl font-black transition-all hover:bg-gray-200">إلغاء</button>
                                <button type="submit" className="flex-2 px-12 py-4 bg-najmPurple text-white rounded-2xl font-black shadow-xl shadow-najmPurple/20 flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95 transition-all">
                                    <Save size={20} /> {editingTeacher ? 'حفظ التغييرات' : 'إضافة الأستاذ'}
                                </button>
                            </div>
                        </form>
                    </div >
                </div >
            )}

            {
                deleteConfirmId && (
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[60] flex items-center justify-center p-4">
                        <div className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
                            <div className="p-8 text-center space-y-6">
                                <div className="w-20 h-20 bg-danger/10 text-danger rounded-full flex items-center justify-center mx-auto">
                                    <AlertTriangle size={40} />
                                </div>
                                <div>
                                    <h3 className="text-2xl font-black text-gray-800">تأكيد حذف الأستاذ</h3>
                                    <p className="text-gray-500 mt-2 font-bold">
                                        هل أنت متأكد من حذف <span className="text-danger">"{selectedTeacherForDelete?.full_name}"</span>؟
                                    </p>
                                </div>
                                <div className="flex gap-4 pt-2">
                                    <button onClick={() => setDeleteConfirmId(null)} className="flex-1 py-4 bg-gray-100 text-gray-600 rounded-2xl font-black hover:bg-gray-200 transition-all">إلغاء</button>
                                    <button onClick={handleDelete} className="flex-1 py-4 bg-danger text-white rounded-2xl font-black shadow-xl shadow-danger/30 hover:scale-105 transition-all">نعم، حذف</button>
                                </div>
                            </div>
                        </div>
                    </div>
                )
            }
        </div >
    );
};

export default Teachers;
