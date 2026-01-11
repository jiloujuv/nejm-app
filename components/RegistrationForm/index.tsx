
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Save,
  User,
  Phone,
  BookOpen,
  GraduationCap,
  Languages,
  Trash2,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  Plus,
  Search,
  Star
} from 'lucide-react';
import { createStudentWithSubjects, getTeachers, getStaff, getAvailableCourses } from '../../services/supabaseServices';
import {
  RegistrationType,
  Phase,
  ConversationGroup,
  Language,
  Level,
  ACADEMIC_MAP,
  SUPPORT_SUBJECTS,
  PHASE_SUBJECTS,
  CONVERSATION_LANGUAGES,
  Teacher,
  Staff,
  Course
} from '../../types';

interface SubjectDetail {
  subject_name: string;
  sessions_limit: number;
  payment_status: 'PAID' | 'UNPAID' | 'PARTIAL';
  total_amount: number;
  discount_amount: number;
  paid_amount: number;
  teacher_id?: string;
  language?: Language;
  group?: ConversationGroup;
  level?: Level;
  // Metadata for training courses
  duration_type?: 'INTENSIVE' | 'LONG';
  duration_days?: number;
  duration_months?: number;
  sessions_per_week?: number;
  group_id?: string;
  group_name?: string;
}

const RegistrationForm: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [availableCourses, setAvailableCourses] = useState<Course[]>([]);
  const [selectedStaffId, setSelectedStaffId] = useState('');

  // 1. Student Data
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [birthPlace, setBirthPlace] = useState('');

  // 2. Type & Academic (Conditional)
  const [regType, setRegType] = useState<RegistrationType>('SUPPORT_LESSONS');
  const [phase, setPhase] = useState<Phase>('PRIMARY');
  const [year, setYear] = useState('أولى');

  // 3. Subjects Selection & Details
  const [selectedSubjects, setSelectedSubjects] = useState<SubjectDetail[]>([]);

  useEffect(() => {
    getTeachers().then(setTeachers);
    getStaff().then(data => setStaff(data.filter(s => s.is_active)));
    getAvailableCourses('TRAINING_COURSE').then(setAvailableCourses);
  }, []);

  const getSessionsLimit = (type: RegistrationType, group?: ConversationGroup, level?: Level) => {
    if (type === 'SUPPORT_LESSONS') return 4;
    if (type === 'TRAINING_COURSE') return 4; // Better default for training
    if (group === 'KIDS') return 8;
    if (level === 'A1' || level === 'A2') return 8;
    if (level === 'B1' || level === 'B2') return 6;
    if (level === 'C1' || level === 'TCF' || level === 'IELTS') return 4;
    return 4;
  };

  const getFilteredTeachers = (sub: SubjectDetail) => {
    return teachers.filter(t => {
      if (regType === 'SUPPORT_LESSONS') {
        return t.expertise_subjects.includes(sub.subject_name) &&
          t.expertise_phases.includes(phase);
      } else if (regType === 'CONVERSATION') {
        return t.expertise_languages.includes(sub.subject_name as Language);
      } else {
        // Training Courses: Filter by course name in expertise_training_courses
        return t.expertise_training_courses?.includes(sub.subject_name);
      }
    });
  };

  const toggleSubjectSelection = (subjectName: string, course?: Course) => {
    const exists = selectedSubjects.find(s => s.subject_name === subjectName);
    if (exists) {
      setSelectedSubjects(selectedSubjects.filter(s => s.subject_name !== subjectName));
    } else {
      const total_amount = course?.default_price || 0;
      const newSubject: SubjectDetail = {
        subject_name: subjectName,
        sessions_limit: getSessionsLimit(regType),
        payment_status: total_amount > 0 ? 'PAID' : 'PAID', // simplified
        total_amount,
        discount_amount: 0,
        paid_amount: total_amount,
        teacher_id: '',
        duration_type: course?.duration_type,
        duration_days: course?.duration_days,
        duration_months: course?.duration_months,
        sessions_per_week: course?.sessions_per_week
      };

      if (regType === 'TRAINING_COURSE' && course) {
        if (course.duration_type === 'INTENSIVE') {
          newSubject.sessions_limit = course.duration_days || 1;
        } else if (course.duration_type === 'LONG') {
          newSubject.sessions_limit = (course.sessions_per_week || 2) * 4;
        }
      }

      if (regType === 'CONVERSATION') {
        newSubject.language = subjectName as Language;
        newSubject.group = 'ADULTS';
        newSubject.level = selectedSubjects.length > 0 ? selectedSubjects[0].level : 'A1';
        newSubject.sessions_limit = getSessionsLimit('CONVERSATION', newSubject.group, newSubject.level);
        newSubject.total_amount = 0;
        newSubject.paid_amount = 0;
      }

      // Try to auto-select if only one teacher matches
      const filtered = getFilteredTeachers(newSubject);
      if (filtered.length === 1) {
        newSubject.teacher_id = filtered[0].id;
      }

      // Auto-select group if only one exists
      if (regType === 'TRAINING_COURSE' && course && course.groups && course.groups.length === 1) {
        newSubject.group_id = course.groups[0].id;
        newSubject.group_name = course.groups[0].name;
      }

      setSelectedSubjects([...selectedSubjects, newSubject]);
    }
  };

  const updateSubject = (index: number, updates: Partial<SubjectDetail>) => {
    const updated = [...selectedSubjects];
    const item = { ...updated[index], ...updates };

    if (updates.group || updates.level) {
      item.sessions_limit = getSessionsLimit('CONVERSATION', item.group, item.level);
    }

    if (updates.payment_status === 'PAID' || (updates.total_amount !== undefined && item.payment_status === 'PAID') || (updates.discount_amount !== undefined && item.payment_status === 'PAID')) {
      item.paid_amount = item.total_amount - (item.discount_amount || 0);
    }

    // Auto-calculate status based on amounts (considering discount)
    const effectiveTotal = item.total_amount - (item.discount_amount || 0);
    if (item.paid_amount >= effectiveTotal) {
      item.payment_status = 'PAID';
    } else if (item.paid_amount > 0) {
      item.payment_status = 'PARTIAL';
    } else {
      item.payment_status = 'UNPAID';
    }

    updated[index] = item;
    setSelectedSubjects(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName || !lastName || !phone) {
      alert('يرجى إكمال بيانات الطالب الأساسية');
      return;
    }
    if (selectedSubjects.length === 0) {
      alert('يرجى اختيار مادة واحدة على الأقل');
      return;
    }

    // Check if staff is selected for cash logging
    const hasPayment = selectedSubjects.some(s => s.paid_amount > 0);
    if (hasPayment && !selectedStaffId) {
      alert('يرجى اختيار الموظف المسؤول عن استلام المبالغ المالية أسفل الصفحة');
      document.getElementById('staff-selection')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    // Check if all subjects have a teacher
    const missingTeacher = selectedSubjects.find(s => !s.teacher_id);
    if (missingTeacher) {
      alert(`يرجى اختيار أستاذ لمادة: ${missingTeacher.subject_name}`);
      return;
    }

    setLoading(true);
    try {
      const full_name = `${firstName.trim()} ${lastName.trim()}`;
      if (!full_name.trim()) {
        alert('يرجى إدخال اسم الطالب كاملاً');
        setLoading(false);
        return;
      }

      const studentData = {
        full_name: full_name,
        phone: phone.trim(),
        address: address.trim(),
        birth_date: birthDate || undefined,
        birth_place: birthPlace.trim()
      };
      const subjectsPayload = selectedSubjects.map(s => ({
        registration_type: regType,
        subject_name: s.subject_name,
        teacher_id: s.teacher_id,
        phase: regType === 'SUPPORT_LESSONS' ? phase : undefined,
        school_year: regType === 'SUPPORT_LESSONS' ? year : undefined,
        language: regType === 'CONVERSATION' ? s.language : undefined,
        conversation_group: regType === 'CONVERSATION' ? s.group : undefined,
        level: regType === 'CONVERSATION' && s.group === 'ADULTS' ? s.level : undefined,
        monthly_sessions_limit: s.sessions_limit,
        monthly_sessions_used: 0,
        payment_status: s.payment_status,
        total_amount: s.total_amount,
        discount_amount: s.discount_amount || 0,
        paid_amount: s.paid_amount,
        last_payment_month: null,
        group_id: s.group_id,
        group_name: s.group_name
      } as any));

      const result = await createStudentWithSubjects(studentData, subjectsPayload, selectedStaffId);
      if (result.success) {
        alert('تم تسجيل الطالب وتخصيص الأساتذة بنجاح! 🎉');
        navigate('/students');
      } else {
        console.error("Registration Failure:", result.error);
        alert(`فشل التسجيل: ${result.error || 'خطأ غير معروف'}`);
      }
    } catch (err: any) {
      console.error("Registration Error:", err);
      alert('حدث خطأ غير متوقع أثناء التسجيل. يرجى مراجعة الاتصال بالإنترنت.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-20 animate-in fade-in duration-500">
      <div className="flex items-center justify-between bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-najmPurple rounded-2xl flex items-center justify-center text-white shadow-lg shadow-najmPurple/20">
            <Plus size={32} />
          </div>
          <div>
            <h1 className="text-3xl font-black text-gray-800">تسجيل طالب جديد</h1>
            <p className="text-gray-500">نظام Najm: تخصيص الأساتذة وإدارة المدفوعات</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">

        {/* 1. Student Information */}
        <section className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 space-y-6">
          <h2 className="text-xl font-bold text-najmPurple flex items-center gap-2 pb-2 border-b">
            <User size={20} /> 1. بيانات الطالب الأساسية
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-600">الاسم الشخصي</label>
              <input required value={firstName} onChange={e => setFirstName(e.target.value)} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-najmPurple/10 outline-none" placeholder="أدخل الاسم..." />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-600">اللقب</label>
              <input required value={lastName} onChange={e => setLastName(e.target.value)} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-najmPurple/10 outline-none" placeholder="أدخل اللقب..." />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-600">رقم الهاتف</label>
              <div className="relative">
                <Phone size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input required value={phone} onChange={e => setPhone(e.target.value)} className="w-full pl-4 pr-10 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-najmPurple/10 outline-none text-left" placeholder="05 / 06 / 07..." dir="ltr" />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-600">تاريخ الازدياد</label>
              <input type="date" value={birthDate} onChange={e => setBirthDate(e.target.value)} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-najmPurple/10 outline-none text-right" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-600">مكان الازدياد</label>
              <input value={birthPlace} onChange={e => setBirthPlace(e.target.value)} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-najmPurple/10 outline-none" placeholder="أدخل مكان الازدياد..." />
            </div>
            <div className="md:col-span-3 space-y-2">
              <label className="text-sm font-bold text-gray-600">العنوان الشخصي</label>
              <input value={address} onChange={e => setAddress(e.target.value)} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-najmPurple/10 outline-none" placeholder="أدخل العنوان الكامل..." />
            </div>
          </div>
        </section>

        {/* 2. Registration Type & Academic details */}
        <section className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 space-y-6">
          <h2 className="text-xl font-bold text-najmPurple flex items-center gap-2 pb-2 border-b">
            <BookOpen size={20} /> 2. نوع التسجيل والمسار الدراسي
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-600">نوع البرنامج</label>
              <select
                value={regType}
                onChange={e => { setRegType(e.target.value as RegistrationType); setSelectedSubjects([]); }}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-najmPurple/10 outline-none font-bold text-najmPurple"
              >
                <option value="SUPPORT_LESSONS">دروس الدعم الدراسي</option>
                <option value="CONVERSATION">محادثة لغات أجنبية</option>
                <option value="TRAINING_COURSE">دورة تكوينية مهنية</option>
              </select>
            </div>

            {regType === 'SUPPORT_LESSONS' && (
              <>
                <div className="space-y-2 animate-in slide-in-from-right">
                  <label className="text-sm font-bold text-gray-600">الطور التعليمي</label>
                  <select
                    value={phase}
                    onChange={e => { setPhase(e.target.value as Phase); setYear(ACADEMIC_MAP[e.target.value as Phase][0]); setSelectedSubjects([]); }}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-najmPurple/10 outline-none"
                  >
                    <option value="PRIMARY">ابتدائي</option>
                    <option value="MIDDLE">متوسط</option>
                    <option value="SECONDARY">ثانوي</option>
                  </select>
                </div>
                <div className="space-y-2 animate-in slide-in-from-right">
                  <label className="text-sm font-bold text-gray-600">السنة الدراسية</label>
                  <select
                    value={year}
                    onChange={e => { setYear(e.target.value); setSelectedSubjects([]); }}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-najmPurple/10 outline-none"
                  >
                    {ACADEMIC_MAP[phase].map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                </div>
              </>
            )}

            {regType === 'CONVERSATION' && (
              <div className="md:col-span-2 space-y-2 animate-in slide-in-from-right">
                <p className="text-sm font-bold text-orange-500">يرجى اختيار المستوى لكل لغة في الأسفل بعد اختيارها</p>
              </div>
            )}

            {regType === 'TRAINING_COURSE' && (
              <div className="md:col-span-2 space-y-2 animate-in slide-in-from-right flex items-center gap-3">
                <div className="p-2 bg-najmPurple/10 text-najmPurple rounded-xl">
                  <AlertCircle size={20} />
                </div>
                <p className="text-sm font-black text-najmPurple">برنامج تدريبي متخصص: اختر من الدورات المتوفرة في الأسفل</p>
              </div>
            )}
          </div>
        </section>

        {/* 3. Subjects Selection */}
        <section className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 space-y-6">
          <h2 className="text-xl font-bold text-najmPurple flex items-center gap-2 pb-2 border-b">
            <GraduationCap size={20} /> 3. اختيار المواد واللغات والدورات
          </h2>
          <div className="flex flex-wrap gap-3">
            {regType === 'SUPPORT_LESSONS' && PHASE_SUBJECTS[phase].map(subject => {
              const isSelected = selectedSubjects.some(s => s.subject_name === subject);
              return (
                <button
                  key={subject}
                  type="button"
                  onClick={() => toggleSubjectSelection(subject)}
                  className={`px-6 py-3 rounded-2xl font-black transition-all border-2 flex items-center gap-2 ${isSelected
                    ? 'bg-najmPurple text-white border-najmPurple shadow-lg'
                    : 'bg-white text-gray-400 border-gray-100 hover:border-najmPurple/20 hover:text-najmPurple'
                    }`}
                >
                  {subject}
                </button>
              );
            })}

            {regType === 'CONVERSATION' && CONVERSATION_LANGUAGES.map(subject => {
              const isSelected = selectedSubjects.some(s => s.subject_name === subject);
              return (
                <button
                  key={subject}
                  type="button"
                  onClick={() => toggleSubjectSelection(subject)}
                  className={`px-6 py-3 rounded-2xl font-black transition-all border-2 flex items-center gap-2 ${isSelected
                    ? 'bg-najmOrange text-white border-najmOrange shadow-lg'
                    : 'bg-white text-gray-400 border-gray-100 hover:border-najmOrange/20 hover:text-najmOrange'
                    }`}
                >
                  <Languages size={18} /> {subject}
                </button>
              );
            })}

            {regType === 'TRAINING_COURSE' && (
              availableCourses.length === 0 ? (
                <p className="text-gray-400 font-bold p-4 bg-gray-50 rounded-2xl w-full text-center">لا توجد دورات تدريبية متوفرة حالياً. يمكنك إضافتها من صفحة إدارة الدورات.</p>
              ) : (
                availableCourses.map(course => {
                  const isSelected = selectedSubjects.some(s => s.subject_name === course.name);
                  return (
                    <button
                      key={course.id}
                      type="button"
                      onClick={() => toggleSubjectSelection(course.name, course)}
                      className={`px-6 py-3 rounded-2xl font-black transition-all border-2 flex items-center gap-2 ${isSelected
                        ? 'bg-najmPurple text-white border-najmPurple shadow-lg'
                        : 'bg-white text-gray-400 border-gray-100 hover:border-najmPurple/20 hover:text-najmPurple'
                        }`}
                    >
                      <Star size={18} /> {course.name}
                    </button>
                  );
                })
              )
            )}
          </div>
        </section>

        {/* 4. Subject Detail Cards with Teacher Assignment */}
        {selectedSubjects.length > 0 && (
          <section className="space-y-6">
            <h2 className="text-2xl font-black text-gray-800 px-4">تفاصيل المواد وتخصيص الأساتذة</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {selectedSubjects.map((s, idx) => {
                const availableTeachers = getFilteredTeachers(s);
                return (
                  <div key={idx} className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-xl space-y-6 animate-in zoom-in-95">
                    <div className="flex justify-between items-center border-b pb-4">
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-lg bg-najmPurple/10 text-najmPurple flex items-center justify-center font-bold">{idx + 1}</span>
                        <span className="text-xl font-black text-najmPurple">{s.subject_name}</span>
                      </div>
                      <button type="button" onClick={() => setSelectedSubjects(selectedSubjects.filter((_, i) => i !== idx))} className="text-danger hover:bg-danger/10 p-2 rounded-xl"><Trash2 size={20} /></button>
                    </div>

                    {/* Teacher Assignment */}
                    <div className="space-y-2">
                      <label className="text-sm font-black text-gray-600 flex items-center gap-2">
                        👨‍🏫 {regType === 'TRAINING_COURSE' ? 'مؤطر الدورة' : 'أستاذ المادة'}
                      </label>
                      {availableTeachers.length > 0 ? (
                        <select
                          required
                          value={s.teacher_id}
                          onChange={e => updateSubject(idx, { teacher_id: e.target.value })}
                          className={`w-full px-4 py-3 border-2 rounded-2xl font-bold outline-none transition-all ${s.teacher_id ? 'border-success/30 bg-success/5' : 'border-najmPurple/30 bg-najmPurple/5'
                            }`}
                        >
                          <option value="">اختر {regType === 'TRAINING_COURSE' ? 'المؤطر' : 'الأستاذ'}...</option>
                          {availableTeachers.map(t => (
                            <option key={t.id} value={t.id}>{t.full_name} ({t.phone})</option>
                          ))}
                        </select>
                      ) : (
                        <div className="bg-danger/10 text-danger p-4 rounded-2xl flex items-center gap-3">
                          <AlertCircle size={20} />
                          <span className="text-xs font-bold">لا يوجد أستاذ مسجل لهذه المادة حالياً</span>
                        </div>
                      )}
                    </div>

                    {/* Group Selection for Training Courses */}
                    {regType === 'TRAINING_COURSE' && (
                      <div className="space-y-2">
                        <label className="text-sm font-black text-gray-600 flex items-center gap-2">
                          📅 الفوج (الموعد)
                        </label>
                        {availableCourses.find(c => c.name === s.subject_name)?.groups && availableCourses.find(c => c.name === s.subject_name)!.groups!.length > 0 ? (
                          <select
                            required
                            value={s.group_id || ''}
                            onChange={e => {
                              const group = availableCourses.find(c => c.name === s.subject_name)?.groups?.find(g => g.id === e.target.value);
                              updateSubject(idx, {
                                group_id: e.target.value,
                                group_name: group?.name
                              });
                            }}
                            className={`w-full px-4 py-3 border-2 rounded-2xl font-bold outline-none transition-all ${s.group_id ? 'border-success/30 bg-success/5' : 'border-najmPurple/30 bg-najmPurple/5'}`}
                          >
                            <option value="">اختر الفوج...</option>
                            {availableCourses.find(c => c.name === s.subject_name)?.groups?.map(g => (
                              <option key={g.id} value={g.id}>{g.name} ({g.day} {g.start_time}-{g.end_time})</option>
                            ))}
                          </select>
                        ) : (
                          <div className="bg-najmOrange/10 text-najmOrange p-4 rounded-2xl flex items-center gap-3">
                            <AlertCircle size={20} />
                            <span className="text-xs font-bold">لا يوجد أفواج مضافة لهذه الدورة حالياً</span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Level Selection (Specific for Language) */}
                    {regType === 'CONVERSATION' && (
                      <div className="space-y-3">
                        <label className="text-xs font-black text-gray-400">حدد مستوى لغة {s.subject_name}</label>
                        <div className="flex bg-najmOrange/5 p-1 rounded-2xl border border-najmOrange/10">
                          {['A1', 'A2', 'B1', 'B2', 'C1'].map((lvl) => (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() => updateSubject(idx, {
                                level: lvl as Level,
                                sessions_limit: getSessionsLimit('CONVERSATION', s.group, lvl as Level)
                              })}
                              className={`flex-1 py-3 rounded-xl font-black text-[11px] transition-all ${s.level === lvl ? 'bg-white text-najmOrange shadow-sm border border-orange-100' : 'text-gray-400 hover:text-gray-500'}`}
                            >
                              {lvl}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-gray-400">
                          {regType === 'TRAINING_COURSE'
                            ? (s.duration_type === 'INTENSIVE' ? 'عدد الحصص (دورة مكثفة)' : 'الحصص بالشهر (دورة طويلة)')
                            : 'الحصص بالدورة'}
                        </label>
                        <input
                          type="number"
                          value={s.sessions_limit}
                          onChange={e => updateSubject(idx, { sessions_limit: Number(e.target.value) })}
                          className="w-full px-4 py-2 bg-gray-50 rounded-xl text-center font-black text-najmPurple text-sm outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-gray-400">
                          {regType === 'TRAINING_COURSE' && s.duration_type === 'LONG' ? 'المبلغ الشهري' : 'المبلغ الكامل'}
                        </label>
                        <input type="number" value={s.total_amount} onChange={e => updateSubject(idx, { total_amount: Number(e.target.value) })} className="w-full px-4 py-2 bg-gray-50 rounded-xl text-center font-black text-sm" />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-danger/60">التخفيض (خصم)</label>
                        <input type="number" value={s.discount_amount} onChange={e => updateSubject(idx, { discount_amount: Number(e.target.value) })} className="w-full px-4 py-2 bg-danger/5 text-danger rounded-xl text-center font-black text-sm" />
                      </div>
                    </div>

                    {s.discount_amount > 0 && (
                      <div className="px-4 py-2 bg-success/5 border border-success/10 rounded-xl flex justify-between items-center animate-in slide-in-from-top-2">
                        <span className="text-[10px] font-black text-success">المبلغ المطلوب بعد الخصم:</span>
                        <span className="text-sm font-black text-success">{(s.total_amount - s.discount_amount).toLocaleString()} دج</span>
                      </div>
                    )}

                    <div className="space-y-4 pt-2">
                      <div className="flex gap-4">
                        <button type="button" onClick={() => updateSubject(idx, { payment_status: s.paid_amount >= s.total_amount ? 'PAID' : 'PARTIAL' })} className={`flex-1 py-3 rounded-2xl border-2 font-black text-xs flex items-center justify-center gap-2 ${s.payment_status === 'PAID' ? 'bg-success border-success text-white shadow-lg' : s.payment_status === 'PARTIAL' ? 'bg-success/20 border-success text-success' : 'bg-white text-gray-300 border-gray-100'}`}><CheckCircle2 size={16} /> {s.payment_status === 'PARTIAL' ? 'دفع جزئي' : 'تم الدفع'}</button>
                        <button type="button" onClick={() => updateSubject(idx, { payment_status: 'UNPAID', paid_amount: 0 })} className={`flex-1 py-3 rounded-2xl border-2 font-black text-xs flex items-center justify-center gap-2 ${s.payment_status === 'UNPAID' ? 'bg-danger border-danger text-white shadow-lg' : 'bg-white text-gray-300 border-gray-100'}`}><AlertCircle size={16} /> لم يتم الدفع</button>
                      </div>
                      {(s.payment_status === 'UNPAID' || s.payment_status === 'PARTIAL') && (
                        <div className="space-y-1 animate-in slide-in-from-top-2">
                          <label className="text-xs font-bold text-danger">المبلغ المدفوع حالياً (د.ج)</label>
                          <input type="number" value={s.paid_amount} onChange={e => updateSubject(idx, { paid_amount: Number(e.target.value) })} className="w-full px-4 py-3 bg-danger/5 border-2 border-danger/20 rounded-2xl font-black text-danger outline-none" placeholder="0" />
                          {s.payment_status === 'PARTIAL' && <p className="text-[10px] font-bold text-orange-500 mt-1">المتبقي: {(s.total_amount - s.discount_amount - s.paid_amount).toLocaleString()} دج</p>}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 5. Submit */}
        <div className="sticky bottom-8 bg-white/80 backdrop-blur-md p-6 rounded-3xl border border-gray-100 shadow-2xl flex items-center justify-between gap-6 z-50">
          <div className="flex items-center gap-8">
            <div>
              <p className="text-sm font-bold text-gray-400">إجمالي المواد</p>
              <h4 className="text-2xl font-black text-najmPurple">{selectedSubjects.length} مواد</h4>
            </div>

            <div className="h-10 w-px bg-gray-100" />

            <div id="staff-selection" className={`space-y-1 min-w-[200px] p-2 rounded-xl transition-all ${!selectedStaffId && selectedSubjects.some(s => s.paid_amount > 0) ? 'bg-danger/5 ring-2 ring-danger/20' : ''}`}>
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1 flex items-center gap-1">
                {(!selectedStaffId && selectedSubjects.some(s => s.paid_amount > 0)) && <AlertCircle size={10} className="text-danger" />}
                الموظف المستلم
              </label>
              <select
                required
                value={selectedStaffId}
                onChange={e => setSelectedStaffId(e.target.value)}
                className="w-full bg-transparent border-none outline-none font-black text-najmPurple text-sm cursor-pointer"
              >
                <option value="">اختر الموظف...</option>
                {staff.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
              </select>
            </div>
          </div>

          <button type="submit" disabled={loading} className="px-16 py-4 bg-najmPurple text-white rounded-2xl font-black shadow-xl flex items-center gap-3 hover:scale-105 transition-all disabled:opacity-50">
            {loading ? <div className="w-6 h-6 border-4 border-white border-t-transparent rounded-full animate-spin"></div> : <><Save size={24} /> تأكيد التسجيل</>}
          </button>
        </div>
      </form>
    </div>
  );
};

export default RegistrationForm;
