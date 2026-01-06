
import React, { useState, useEffect, useMemo } from 'react';
import {
  Bell,
  CheckCheck,
  AlertTriangle,
  Wallet,
  Clock,
  CheckCircle,
  MessageSquare,
  Smartphone,
  Trash2,
  Filter,
  Info,
  Calendar,
  Sparkles
} from 'lucide-react';
import {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  deleteAllNotifications,
  generateInitialNotifications
} from '../services/supabaseServices';
import { NajmNotification } from '../types';

const NotificationsPage: React.FC = () => {
  const [notifications, setNotifications] = useState<NajmNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'ALL' | 'PAYMENT' | 'PAYMENT_DELAY' | 'PAYMENT_REMINDER'>('ALL');

  const fetchNotifs = async () => {
    setLoading(true);
    const data = await getNotifications();
    setNotifications(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchNotifs();
    window.addEventListener('najm_notification_update', fetchNotifs);
    return () => window.removeEventListener('najm_notification_update', fetchNotifs);
  }, []);

  const handleRead = async (id: string) => {
    await markNotificationAsRead(id);
  };

  const handleReadAll = async () => {
    if (window.confirm('هل تريد تعليم كل الإشعارات كمقروءة؟')) {
      await markAllNotificationsAsRead();
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('هل أنت متأكد من حذف هذا التنبيه؟')) {
      const success = await deleteNotification(id);
      if (success) fetchNotifs();
    }
  };

  const handleDeleteAll = async () => {
    if (window.confirm('هل أنت متأكد من حذف جميع الإشعارات نهائياً؟')) {
      const success = await deleteAllNotifications();
      if (success) fetchNotifs();
    }
  };

  const handleSync = async () => {
    setLoading(true);
    const success = await generateInitialNotifications();
    if (success) {
      alert('تمت مزامنة الإشعارات بنجاح ✅');
      fetchNotifs();
    } else {
      alert('فشلت المزامنة');
      setLoading(false);
    }
  };

  const filteredNotifs = useMemo(() => {
    return notifications.filter(n => {
      if (activeTab === 'ALL') return true;
      return n.type === activeTab;
    });
  }, [notifications, activeTab]);

  // Grouping Logic
  const groupedNotifs = useMemo(() => {
    const today = new Date().toLocaleDateString('en-CA');
    const yesterday = new Date(Date.now() - 86400000).toLocaleDateString('en-CA');

    const groups: Record<string, NajmNotification[]> = {
      'اليوم': [],
      'أمس': [],
      'سابقاً': []
    };

    filteredNotifs.forEach(n => {
      const date = new Date(n.created_at).toLocaleDateString('en-CA');
      if (date === today) groups['اليوم'].push(n);
      else if (date === yesterday) groups['أمس'].push(n);
      else groups['سابقاً'].push(n);
    });

    return groups;
  }, [filteredNotifs]);

  const TabButton = ({ id, label, icon: Icon, color }: any) => (
    <button
      onClick={() => setActiveTab(id)}
      className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-black text-xs transition-all border-2 ${activeTab === id
        ? `${color} text-white shadow-lg`
        : 'bg-white border-gray-100 text-gray-400 hover:border-najmPurple/20'
        }`}
    >
      <Icon size={16} />
      {label}
    </button>
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20 max-w-6xl mx-auto">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-6 bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-64 h-64 bg-najmPurple/5 rounded-full -mr-32 -mt-32 transition-transform group-hover:scale-110 pointer-events-none" />
        <div className="flex items-center gap-4 relative">
          <div className="w-16 h-16 bg-najmPurple text-white rounded-2xl flex items-center justify-center shadow-xl shadow-najmPurple/20">
            <Bell size={32} />
          </div>
          <div>
            <h1 className="text-3xl font-black text-gray-800">مركز التنبيهات</h1>
            <p className="text-gray-400 font-bold flex items-center gap-2">
              <Sparkles size={14} className="text-najmPurple" />
              إظهار أحدث المستجدات وتذكيرات النظام
            </p>
          </div>
        </div>
        <div className="flex gap-3 relative">
          <button
            onClick={handleReadAll}
            className="bg-najmPurple/10 text-najmPurple px-6 py-3 rounded-2xl font-black text-sm flex items-center gap-2 hover:bg-najmPurple hover:text-white transition-all shadow-sm"
          >
            <CheckCheck size={18} /> تعليم الكل كمقروء
          </button>
          <button
            onClick={handleSync}
            className="bg-najmOrange/10 text-najmOrange px-6 py-3 rounded-2xl font-black text-sm flex items-center gap-2 hover:bg-najmOrange hover:text-white transition-all shadow-sm"
            title="مزامنة الإشعارات من البيانات الحالية"
          >
            <Clock size={18} /> مزامنة
          </button>
          <button
            onClick={handleDeleteAll}
            className="bg-danger/10 text-danger px-6 py-3 rounded-2xl font-black text-sm flex items-center gap-2 hover:bg-danger hover:text-white transition-all shadow-sm"
          >
            <Trash2 size={18} /> مسح السجل
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-4 px-2">
        <TabButton id="ALL" label="الكل" icon={Info} color="bg-najmPurple border-najmPurple" />
        <TabButton id="PAYMENT" label="مدفوعات ناجحة" icon={CheckCircle} color="bg-success border-success" />
        <TabButton id="PAYMENT_DELAY" label="تأخر في الدفع" icon={AlertTriangle} color="bg-danger border-danger" />
        <TabButton id="PAYMENT_REMINDER" label="تذكيرات" icon={Clock} color="bg-najmOrange border-najmOrange" />
      </div>

      {/* Notifications List Container */}
      <div className="space-y-8">
        {loading ? (
          <div className="bg-white p-20 rounded-[2.5rem] border border-gray-100 text-center text-gray-400 font-black animate-pulse">جاري جلب سجل الإشعارات...</div>
        ) : filteredNotifs.length === 0 ? (
          <div className="bg-white p-32 rounded-[2.5rem] border border-gray-100 text-center">
            <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6 text-gray-200 animate-bounce">
              <Bell size={48} />
            </div>
            <h3 className="text-xl font-black text-gray-400">لا توجد تنبيهات حالياً</h3>
            <p className="text-gray-300 font-bold mt-2">سيظهر لك هنا كل ما يتعلق بالمدفوعات والحضور</p>
          </div>
        ) : (
          Object.entries(groupedNotifs).map(([title, items]) => items.length > 0 && (
            <div key={title} className="space-y-4 animate-in slide-in-from-bottom-4 duration-500">
              <div className="flex items-center gap-4 px-6">
                <div className="h-px flex-1 bg-gradient-to-l from-gray-100 to-transparent" />
                <span className="text-xs font-black text-gray-400 uppercase tracking-widest">{title}</span>
                <div className="h-px flex-1 bg-gradient-to-r from-gray-100 to-transparent" />
              </div>

              <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm divide-y divide-gray-50 overflow-hidden">
                {items.map(n => (
                  <div
                    key={n.id}
                    className={`p-6 flex flex-col md:flex-row items-center justify-between gap-6 hover:bg-gray-50/50 transition-all relative ${!n.is_read ? 'bg-najmPurple/[0.01]' : ''}`}
                  >
                    {!n.is_read && <div className="absolute top-0 right-0 w-1 h-full bg-najmPurple" />}

                    <div className="flex items-start gap-5 w-full">
                      <div className={`shrink-0 w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg transform rotate-3 transition-transform hover:rotate-0 ${n.type === 'PAYMENT_DELAY' ? 'bg-danger/10 text-danger shadow-danger/10' :
                        n.type === 'PAYMENT_REMINDER' ? 'bg-najmOrange/10 text-najmOrange shadow-najmOrange/10' :
                          'bg-success/10 text-success shadow-success/10'
                        }`}>
                        {n.type === 'PAYMENT_DELAY' ? <AlertTriangle size={24} /> :
                          n.type === 'PAYMENT_REMINDER' ? <Clock size={24} /> :
                            <Wallet size={24} />}
                      </div>
                      <div className="space-y-2 flex-1">
                        <div className="flex items-center flex-wrap gap-2">
                          <h4 className={`font-black text-[15px] leading-snug ${!n.is_read ? 'text-gray-900' : 'text-gray-500'}`}>{n.message}</h4>
                          {!n.is_read && <span className="px-2 py-0.5 bg-najmPurple text-white text-[8px] font-black rounded-full uppercase tracking-widest">جديد</span>}
                        </div>
                        <div className="flex flex-wrap items-center gap-6">
                          <div className="flex items-center gap-1.5 text-[11px] text-gray-400 font-bold">
                            <Calendar size={13} /> {new Date(n.created_at).toLocaleDateString('ar-DZ')}
                            <span className="mx-1">•</span>
                            <Clock size={13} /> {new Date(n.created_at).toLocaleTimeString('ar-DZ', { hour: '2-digit', minute: '2-digit' })}
                          </div>
                          {n.sent_via && (
                            <div className="flex items-center gap-1.5 text-[10px] font-black text-najmPurple/40 bg-najmPurple/5 px-2 py-0.5 rounded-lg border border-najmPurple/10">
                              {n.sent_via === 'WHATSAPP' ? <MessageSquare size={12} /> : <Smartphone size={12} />}
                              عبر {n.sent_via}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2 shrink-0 self-center">
                      {!n.is_read && (
                        <button
                          onClick={() => handleRead(n.id)}
                          className="flex items-center gap-2 px-5 py-2.5 bg-white border-2 border-success/20 text-success text-[11px] font-black rounded-xl hover:bg-success hover:text-white hover:border-success transition-all shadow-sm"
                        >
                          <CheckCircle size={16} /> مقروء
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(n.id)}
                        className="p-3 text-gray-300 hover:text-danger hover:bg-danger/5 rounded-xl transition-all border-2 border-transparent hover:border-danger/10"
                        title="حذف التنبيه"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;
