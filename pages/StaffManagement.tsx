import React, { useState, useEffect } from 'react';
import {
    Users2,
    Plus,
    Search,
    Calendar,
    Clock,
    CheckCircle2,
    XCircle,
    Phone,
    Briefcase,
    DollarSign,
    AlertCircle,
    LogIn,
    LogOut,
    CheckCircle,
    MoreVertical,
    UserCircle,
    Edit,
    Trash2,
    X
} from 'lucide-react';
import {
    getStaff,
    createStaff,
    updateStaff,
    deleteStaff,
    recordStaffAttendance,
    getStaffAttendanceByDate,
    ensureDailyStaffAttendance
} from '../services/supabaseServices';
import { Staff, StaffAttendance } from '../types';

const StaffManagement: React.FC = () => {
    const [staff, setStaff] = useState<Staff[]>([]);
    const [attendance, setAttendance] = useState<StaffAttendance[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
    const [showAddModal, setShowAddModal] = useState(false);
    const [newStaff, setNewStaff] = useState({
        full_name: '',
        role: '',
        phone: '',
        daily_rate: 0
    });
    const [editingStaffId, setEditingStaffId] = useState<string | null>(null);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [staffData, attData] = await Promise.all([
                getStaff(),
                getStaffAttendanceByDate(selectedDate)
            ]);
            setStaff(staffData);
            setAttendance(attData);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [selectedDate]);

    const handleSaveStaff = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingStaffId) {
                await updateStaff(editingStaffId, newStaff);
                alert('تم تحديث بيانات العامل بنجاح ✅');
            } else {
                await createStaff({ ...newStaff, is_active: true });
                alert('تمت إضافة العامل بنجاح ✅');
            }
            setShowAddModal(false);
            setEditingStaffId(null);
            setNewStaff({ full_name: '', role: '', phone: '', daily_rate: 0 });
            fetchData();
        } catch (err: any) {
            console.error(err);
            alert(`فشل الحفظ: ${err.message}`);
        }
    };

    const handleDeleteStaff = async (id: string) => {
        if (!window.confirm('هل أنت متأكد من حذف هذا العامل؟ لا يمكن التراجع عن هذا الإجراء.')) return;
        try {
            await deleteStaff(id);
            alert('تم حذف العامل بنجاح ✅');
            fetchData();
        } catch (err: any) {
            console.error(err);
            alert(`فشل الحذف: ${err.message}`);
        }
    };

    const handleAttendance = async (staffId: string, status: 'present' | 'absent', times: Partial<StaffAttendance> = {}) => {
        try {
            await recordStaffAttendance({
                staff_id: staffId,
                attendance_date: selectedDate,
                status,
                ...times
            });
            alert('تم تسجيل العملية بنجاح ✅');
            fetchData();
        } catch (err: any) {
            console.error("Attendance UI Error:", err);
            alert(`فشل تسجيل العملية ⛔: ${err.message || 'خطأ غير معروف'}`);
        }
    };

    const filteredStaff = staff.filter(s =>
        s.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.role.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-6 animate-in fade-in duration-500 pb-20 text-right" dir="rtl">
            {/* Header & Controls */}
            <div className="flex flex-col gap-6 bg-white p-6 md:p-8 rounded-[2rem] shadow-sm border border-gray-100">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex items-center gap-4">
                        <div className="w-14 h-14 bg-najmPurple rounded-2xl flex items-center justify-center text-white shadow-lg shadow-najmPurple/20">
                            <Users2 size={28} />
                        </div>
                        <div>
                            <h1 className="text-2xl font-black text-gray-800 tracking-tight">قائمة عمال المدرسة</h1>
                            <p className="text-gray-400 text-sm font-bold">إدارة منظمة للحضور، الانصراف والرواتب</p>
                        </div>
                    </div>

                    <button
                        onClick={() => setShowAddModal(true)}
                        className="flex items-center justify-center gap-2 bg-najmPurple text-white px-6 py-3.5 rounded-2xl font-black hover:shadow-xl hover:shadow-najmPurple/30 transition-all active:scale-95 text-sm"
                    >
                        <Plus size={18} />
                        إضافة عامل جديد
                    </button>
                </div>

                <div className="h-px bg-gray-50 w-full" />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="relative group">
                        <Search size={20} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-najmPurple transition-colors" />
                        <input
                            type="text"
                            placeholder="ابحث باسم العامل أو الوظيفة..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pr-12 pl-4 py-3.5 bg-gray-50 border border-transparent rounded-[1.25rem] font-black text-gray-700 outline-none focus:bg-white focus:border-najmPurple/20 focus:ring-4 focus:ring-najmPurple/5 transition-all"
                        />
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="relative flex-1">
                            <Calendar size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                                type="date"
                                value={selectedDate}
                                onChange={(e) => setSelectedDate(e.target.value)}
                                className="w-full pr-12 pl-4 py-3.5 bg-gray-50 border border-transparent rounded-[1.25rem] font-black text-gray-700 outline-none focus:bg-white focus:border-najmPurple/20 transition-all"
                            />
                        </div>
                        <div className="px-5 py-3.5 bg-gray-100 rounded-[1.25rem] font-black text-gray-400 flex items-center gap-2 min-w-[120px] justify-center text-sm">
                            <Users2 size={16} />
                            {staff.length} عامل
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content Table */}
            <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-right border-collapse min-w-[800px]">
                        <thead>
                            <tr className="bg-gray-50/50">
                                <th className="px-8 py-5 text-[11px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">العامل</th>
                                <th className="px-8 py-5 text-[11px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-50 text-center">الوظيفة والراتب</th>
                                <th className="px-8 py-5 text-[11px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-50 text-center">حالة اليوم</th>
                                <th className="px-8 py-5 text-[11px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-50 text-center">أوقات العمل</th>
                                <th className="px-8 py-5 text-[11px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-50 text-center">الإجراءات والسجلات</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {loading ? (
                                <tr>
                                    <td colSpan={5} className="py-20 text-center">
                                        <div className="w-10 h-10 border-4 border-najmPurple border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                                        <p className="text-gray-400 font-black">جاري تحديث البيانات...</p>
                                    </td>
                                </tr>
                            ) : filteredStaff.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="py-20 text-center">
                                        <AlertCircle size={40} className="mx-auto text-gray-200 mb-3" />
                                        <p className="text-gray-400 font-black">لا يوجد نتائج تطابق البحث</p>
                                    </td>
                                </tr>
                            ) : (
                                filteredStaff.map((s) => {
                                    const att = attendance.find(a => a.staff_id === s.id);

                                    return (
                                        <tr key={s.id} className="hover:bg-gray-50/50 transition-colors group">
                                            {/* Worker Info */}
                                            <td className="px-8 py-5 whitespace-nowrap">
                                                <div className="flex items-center gap-4">
                                                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black transition-all bg-success/10 text-success`}>
                                                        {s.full_name[0]}
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <span className="font-black text-gray-800 text-sm">{s.full_name}</span>
                                                        <span className="text-xs text-gray-400 font-bold flex items-center gap-1">
                                                            <Phone size={10} /> {s.phone || 'بدون رقم'}
                                                        </span>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Role & Rate */}
                                            <td className="px-8 py-5 text-center">
                                                <div className="flex flex-col items-center">
                                                    <span className="px-3 py-1 bg-najmPurple/5 text-najmPurple rounded-full text-[10px] font-black mb-1">{s.role}</span>
                                                    <span className="text-xs text-gray-400 font-black">{(s.daily_rate || 0).toLocaleString()} دج / شهر</span>
                                                </div>
                                            </td>

                                            {/* Daily Status Badge */}
                                            <td className="px-8 py-5 text-center">
                                                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-success/10 text-success rounded-xl text-[10px] font-black uppercase tracking-widest">
                                                    <CheckCircle2 size={14} /> حاضر (تلقائي)
                                                </div>
                                            </td>

                                            {/* Times */}
                                            <td className="px-8 py-5 text-center">
                                                <div className="flex items-center justify-center gap-4">
                                                    <div className="flex flex-col items-center">
                                                        <span className="text-[9px] font-black text-gray-400 uppercase mb-0.5">الدخول</span>
                                                        <span className={`text-xs font-black ${att?.check_in_time ? 'text-gray-700' : 'text-gray-300'}`}>{att?.check_in_time || '--:--'}</span>
                                                    </div>
                                                    <div className="w-px h-8 bg-gray-100" />
                                                    <div className="flex flex-col items-center">
                                                        <span className="text-[9px] font-black text-gray-400 uppercase mb-0.5">الخروج</span>
                                                        <span className={`text-xs font-black ${att?.check_out_time ? 'text-gray-700' : 'text-gray-300'}`}>{att?.check_out_time || '--:--'}</span>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Actions */}
                                            <td className="px-8 py-5 text-center">
                                                <div className="flex items-center justify-center gap-2">
                                                    <div className="w-px h-6 bg-gray-100 mx-1" />

                                                    <button
                                                        onClick={() => {
                                                            setEditingStaffId(s.id);
                                                            setNewStaff({
                                                                full_name: s.full_name,
                                                                role: s.role,
                                                                phone: s.phone || '',
                                                                daily_rate: s.daily_rate || 0
                                                            });
                                                            setShowAddModal(true);
                                                        }}
                                                        className="p-2 text-najmPurple hover:bg-najmPurple/10 rounded-lg transition-colors"
                                                        title="تعديل"
                                                    >
                                                        <Edit size={16} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDeleteStaff(s.id)}
                                                        className="p-2 text-danger hover:bg-danger/10 rounded-lg transition-colors"
                                                        title="حذف"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Add Staff Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
                    <div className="bg-white w-full max-w-md rounded-[2.5rem] p-10 animate-in zoom-in duration-300">
                        <div className="flex items-center justify-between mb-8">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-najmPurple/10 text-najmPurple rounded-2xl flex items-center justify-center">
                                    {editingStaffId ? <Edit size={24} /> : <Plus size={24} />}
                                </div>
                                <h2 className="text-2xl font-black text-gray-800 tracking-tight">
                                    {editingStaffId ? 'تعديل بيانات عامل' : 'إضافة عامل جديد'}
                                </h2>
                            </div>
                            <button
                                onClick={() => {
                                    setShowAddModal(false);
                                    setEditingStaffId(null);
                                    setNewStaff({ full_name: '', role: '', phone: '', daily_rate: 0 });
                                }}
                                className="text-gray-400 hover:text-gray-600"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSaveStaff} className="space-y-6">
                            <div className="space-y-2">
                                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest px-1">الاسم الكامل</label>
                                <input
                                    required
                                    type="text"
                                    value={newStaff.full_name}
                                    onChange={e => setNewStaff({ ...newStaff, full_name: e.target.value })}
                                    className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none focus:bg-white focus:border-najmPurple/20 focus:ring-4 focus:ring-najmPurple/5 font-black text-gray-700 transition-all"
                                    placeholder="مثلاً: محمد علي"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest px-1">الوظيفة / الدور</label>
                                <input
                                    required
                                    type="text"
                                    value={newStaff.role}
                                    onChange={e => setNewStaff({ ...newStaff, role: e.target.value })}
                                    className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none focus:bg-white focus:border-najmPurple/20 focus:ring-4 focus:ring-najmPurple/5 font-black text-gray-700 transition-all"
                                    placeholder="مثلاً: حارس أمن"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest px-1">رقم الهاتف</label>
                                <input
                                    type="tel"
                                    value={newStaff.phone}
                                    onChange={e => setNewStaff({ ...newStaff, phone: e.target.value })}
                                    className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none focus:bg-white focus:border-najmPurple/20 focus:ring-4 focus:ring-najmPurple/5 font-black text-gray-700 text-left transition-all"
                                    placeholder="05..."
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest px-1">الراتب الشهري (دج)</label>
                                <input
                                    required
                                    type="number"
                                    value={newStaff.daily_rate || ''}
                                    onChange={e => setNewStaff({ ...newStaff, daily_rate: Number(e.target.value) })}
                                    className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none focus:bg-white focus:border-najmPurple/20 focus:ring-4 focus:ring-najmPurple/5 font-black text-gray-700 transition-all"
                                    placeholder="0"
                                />
                            </div>

                            <div className="flex gap-4 pt-4">
                                <button type="submit" className="flex-1 bg-najmPurple text-white py-4 rounded-[1.25rem] font-black hover:shadow-xl hover:shadow-najmPurple/20 transition-all active:scale-95">
                                    {editingStaffId ? 'تحديث البيانات' : 'حفظ البيانات'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowAddModal(false);
                                        setEditingStaffId(null);
                                        setNewStaff({ full_name: '', role: '', phone: '', daily_rate: 0 });
                                    }}
                                    className="flex-1 bg-gray-100 text-gray-400 py-4 rounded-[1.25rem] font-black hover:bg-gray-200 transition-all"
                                >
                                    إلغاء
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default StaffManagement;
