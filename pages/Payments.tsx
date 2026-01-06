
import React, { useState, useEffect } from 'react';
import {
  Wallet,
  CheckCircle2,
  Search,
  Filter,
  GraduationCap,
  Languages,
  AlertCircle,
  Phone
} from 'lucide-react';
import { getUnpaidPayments, markPaymentAsPaid, getStaff } from '../services/supabaseServices';
import { StudentSubject, Staff } from '../types';

const Payments: React.FC = () => {
  const [payments, setPayments] = useState<StudentSubject[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [selectedStaffId, setSelectedStaffId] = useState<string>('');

  const fetchUnpaidPayments = async () => {
    setLoading(true);
    try {
      const data = await getUnpaidPayments();
      setPayments(data);
    } catch (error) {
      console.error("Failed to fetch unpaid payments:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUnpaidPayments();
    getStaff().then(data => setStaff(data.filter(s => s.is_active)));
  }, []);

  const handlePay = async (p: StudentSubject) => {
    if (!selectedStaffId) {
      alert('يرجى اختيار الموظف المستلم للمبلغ أولاً');
      return;
    }

    if (window.confirm('تأكيد استلام المبلغ؟ سيؤدي ذلك لتحديث حالة الطالب وتصفير عداد الحصص للمادة.')) {
      setActionLoadingId(p.id);
      try {
        const amount = p.total_amount - (p.discount_amount || 0) - p.paid_amount;
        const result = await markPaymentAsPaid(p.id, amount, selectedStaffId);
        if (result.success) {
          setPayments(prev => prev.filter(item => item.id !== p.id));
          window.dispatchEvent(new CustomEvent('najm_payment_update'));
          alert('تم السداد وتحديث النظام بنجاح! ✅');
        } else {
          alert(`فشل السداد: ${result.error || 'خطأ غير معروف'}`);
        }
      } catch (err: any) {
        alert(`حدث خطأ غير متوقع: ${err.message || err}`);
      } finally {
        setActionLoadingId(null);
      }
    }
  };

  const filtered = payments.filter(p =>
    (p.student?.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.subject_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.student?.phone.includes(searchTerm)
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-20">
      <div className="flex flex-col md:flex-row justify-between items-center gap-6 bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
        <div>
          <h1 className="text-3xl font-black text-gray-800">مستحقات الدفع</h1>
          <p className="text-gray-500 font-bold mt-1 flex items-center gap-2">
            <AlertCircle size={16} className="text-danger" />
            عرض الطلبة غير المسددين فقط ({payments.length} مادة معلقة)
          </p>
        </div>
        <div className="flex flex-wrap gap-4 w-full md:w-auto">
          <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-2xl px-4 py-2 min-w-[200px]">
            <span className="text-xs font-black text-gray-400 whitespace-nowrap">المستلم:</span>
            <select
              value={selectedStaffId}
              onChange={(e) => setSelectedStaffId(e.target.value)}
              className="bg-transparent border-none outline-none font-bold text-sm text-najmPurple flex-1"
            >
              <option value="">اختر موظفاً...</option>
              {staff.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
            </select>
          </div>
          <div className="relative flex-1 min-w-[250px]">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="بحث بالاسم، المادة، أو الهاتف..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pr-10 pl-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl shadow-sm focus:ring-2 focus:ring-najmPurple/10 outline-none font-bold"
            />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-gray-50/50 border-b border-gray-100">
                <th className="px-6 py-6 text-xs font-black text-gray-600">الطالب / الهاتف</th>
                <th className="px-6 py-6 text-xs font-black text-gray-600">نوع البرنامج</th>
                <th className="px-6 py-6 text-xs font-black text-gray-600">الطور / السنة</th>
                <th className="px-6 py-6 text-xs font-black text-gray-600">المادة / اللغة</th>
                <th className="px-6 py-6 text-xs font-black text-gray-600 text-center">المبلغ</th>
                <th className="px-6 py-6 text-xs font-black text-gray-600">الحالة</th>
                <th className="px-6 py-6 text-xs font-black text-gray-600 text-center">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr><td colSpan={7} className="px-6 py-20 text-center text-gray-400 font-bold animate-pulse">جاري جلب قائمة المستحقات...</td></tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-20 text-center text-gray-400 font-bold">
                    <div className="flex flex-col items-center gap-4">
                      <div className="w-20 h-20 bg-success/10 text-success rounded-full flex items-center justify-center">
                        <CheckCircle2 size={40} />
                      </div>
                      <p className="text-xl">لا توجد ديون معلقة حالياً!</p>
                      <p className="text-sm font-normal">جميع الطلبة مسددون للمواد المسجلة.</p>
                    </div>
                  </td>
                </tr>
              ) : filtered.map((p) => {
                const isSupport = p.registration_type === 'SUPPORT_LESSONS';
                return (
                  <tr key={p.id} className="hover:bg-gray-50/50 transition-colors group">
                    <td className="px-6 py-6">
                      <div className="flex flex-col">
                        <span className="font-black text-gray-800 text-sm">{p.student?.full_name}</span>
                        <span className="text-[10px] text-gray-400 font-bold flex items-center gap-1 mt-1">
                          <Phone size={10} /> {p.student?.phone}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-6">
                      <span className={`px-3 py-1 rounded-lg text-[10px] font-black ${isSupport ? 'bg-najmPurple/10 text-najmPurple' : 'bg-najmOrange/10 text-najmOrange'}`}>
                        {isSupport ? 'دروس دعم' : 'محادثة لغات'}
                      </span>
                    </td>
                    <td className="px-6 py-6">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs font-black text-gray-700">{p.phase || '-'}</span>
                        <span className="text-[10px] font-bold text-gray-400">{p.school_year || p.level || '-'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-6">
                      <div className="flex items-center gap-2">
                        {isSupport ? <GraduationCap size={14} className="text-najmPurple" /> : <Languages size={14} className="text-najmOrange" />}
                        <span className="text-xs font-black text-gray-800">{p.subject_name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-6 text-center">
                      <div className="flex flex-col items-center">
                        <span className="text-sm font-black text-danger">{p.total_amount - (p.discount_amount || 0) - p.paid_amount} دج</span>
                        {(p.discount_amount || 0) > 0 && (
                          <span className="text-[9px] font-bold text-gray-400">تخفيض: {p.discount_amount} دج</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-6">
                      {p.payment_status === 'PARTIAL' ? (
                        <span className="text-amber-600 font-black text-[10px] bg-amber-50 px-3 py-1.5 rounded-full border border-amber-200 flex items-center gap-1 w-fit">
                          <AlertCircle size={10} /> دفع جزئي
                        </span>
                      ) : (
                        <span className="text-danger font-black text-[10px] bg-danger/5 px-3 py-1.5 rounded-full border border-danger/20 flex items-center gap-1 w-fit">
                          <AlertCircle size={10} /> غير مسدد
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-6">
                      <div className="flex justify-center">
                        <button
                          onClick={() => handlePay(p)}
                          disabled={actionLoadingId === p.id}
                          className="px-6 py-2.5 bg-najmPurple text-white text-xs font-black rounded-xl shadow-lg shadow-najmPurple/20 hover:scale-105 transition-all flex items-center gap-2 disabled:opacity-50"
                        >
                          {actionLoadingId === p.id ? (
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          ) : (
                            <><Wallet size={14} /> تم السداد</>
                          )}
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
  );
};

export default Payments;
