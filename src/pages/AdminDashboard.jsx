// استيراد الأدوات الأساسية من React:
// useState: لتخزين البيانات والحالات المتغيرة في الصفحة
// useEffect: لتنفيذ كود جلب البيانات أول ما تفتح الصفحة
import { useEffect, useState } from 'react';

// استيراد الأيقونات من مكتبة lucide-react
import { Users, Dumbbell, Video, Shield, Loader2, Search, CheckCircle2 } from 'lucide-react';

// استيراد axiosClient المجهز بـ رابط السيرفر والتوكن
import axiosClient from '../api/axiosClient';

export default function AdminDashboard() {
  // قائمة المستخدمين القادمة من قاعدة البيانات
  const [users, setUsers] = useState([]);

  // قائمة الرفعات اللي حالتها "قيد المراجعة" (pending)
  const [lifts, setLifts] = useState([]);

  // حالة التحميل لإظهار مؤشر الانتظار أثناء جلب البيانات
  const [loading, setLoading] = useState(true);

  // نص البحث لتصفية جدول المستخدمين حسب الاسم أو الإيميل
  const [search, setSearch] = useState('');

  // رسالة الخطأ في حال فشل أحد الطلبات
  const [error, setError] = useState('');

  // رسالة التنبيه المؤقتة (Toast) عند نجاح تعديل دور مستخدم
  const [toast, setToast] = useState('');

  // حفظ معرّف (id) المستخدم اللي جاري تحديث دوره حالياً عشان نعطّل قائمته مؤقتاً
  const [updatingId, setUpdatingId] = useState(null);

  // جلب البيانات من السيرفر مرة واحدة عند فتح الصفحة
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError('');
      try {
        // تنفيذ الطلبين معاً بنفس الوقت باستخدام Promise.allSettled
        // الفائدة: حتى لو فشل واحد منهم، الثاني بكمل شغل وما بضرب الصفحة كلها
        const [usersRes, liftsRes] = await Promise.allSettled([
          axiosClient.get('/admin/users'),
          axiosClient.get('/lifts/competition?status=pending'),
        ]);

        // إذا نجح طلب جلب المستخدمين، نخزنهم في users
        if (usersRes.status === 'fulfilled') {
          setUsers(usersRes.value.data.data || []);
        } else {
          // لو فشل، نعرض رسالة توضيحية للمسؤول
          setError('مسار جلب المستخدمين (/admin/users) غير متاح حالياً في الباك-إند.');
        }

        // إذا نجح طلب الرفعات قيد المراجعة، نخزنهم في lifts
        if (liftsRes.status === 'fulfilled') {
          setLifts(liftsRes.value.data.data || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        // إيقاف أيقونة التحميل في جميع الحالات
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  /**
   * دالة تغيير دور المستخدم (متدرب / مدرب / مسؤول)
   * @param {number} userId - رقم المستخدم
   * @param {string} newRole - الدور الجديد ('trainee' | 'coach' | 'admin')
   */
  const handleRoleChange = async (userId, newRole) => {
    setUpdatingId(userId); // إظهار سبينر بجانب هذا المستخدم
    setToast('');
    setError('');
    try {
      // إرسال طلب PATCH للباك-إند لتحديث الدور في قاعدة البيانات
      const res = await axiosClient.patch(`/admin/users/${userId}/role`, { role: newRole });
      if (res.data?.success) {
        // تحديث الحالة محلياً (state) فوراً عشان تتحدث البطاقات والجدول بدون Refresh
        setUsers((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
        );
        setToast('تم تحديث دور المستخدم بنجاح');
        // إخفاء رسالة النجاح تلقائياً بعد 3 ثوانٍ
        setTimeout(() => setToast(''), 3000);
      }
    } catch (err) {
      console.error(err);
      setError('فشل تحديث دور المستخدم. تأكد من الصلاحيات أو اتصال السيرفر.');
    } finally {
      // إعادة تفعيل القائمة المنسدلة بعد انتهاء الطلب
      setUpdatingId(null);
    }
  };

  // تصفية المستخدمين حسب نص البحث (بدون حساسية لحالة الأحرف)
  const filteredUsers = users.filter(
    (u) =>
      u.name?.toLowerCase().includes(search.toLowerCase()) ||
      u.email?.toLowerCase().includes(search.toLowerCase())
  );

  // حساب عدد المتدربين والمدربين لعرضهم في بطاقات الإحصائيات
  const traineesCount = users.filter((u) => u.role === 'trainee').length;
  const coachesCount = users.filter((u) => u.role === 'coach').length;

  // تجهيز مصفوفة بطاقات الإحصائيات لتوليدها بشكل ديناميكي عبر map
  const stats = [
    { label: 'إجمالي المستخدمين', value: users.length, icon: Users, color: 'text-sky-400 bg-sky-500/10' },
    { label: 'المتدربين', value: traineesCount, icon: Dumbbell, color: 'text-emerald-400 bg-emerald-500/10' },
    { label: 'المدربين', value: coachesCount, icon: Shield, color: 'text-purple-400 bg-purple-500/10' },
    { label: 'رفعات قيد المراجعة', value: lifts.length, icon: Video, color: 'text-amber-400 bg-amber-500/10' },
  ];

  return (
    <div className="space-y-6">
      {/* رأس الصفحة + رسالة النجاح المؤقتة */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">لوحة تحكم المسؤول</h1>
          <p className="text-slate-400 text-sm mt-1">نظرة عامة على النظام وإدارة المستخدمين</p>
        </div>

        {/* تظهر هذه الرسالة فقط عند نجاح تحديث دور مستخدم */}
        {toast && (
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm">
            <CheckCircle2 className="w-4 h-4" />
            {toast}
          </div>
        )}
      </div>

      {/* بطاقات الإحصائيات (4 بطاقات متجاوبة) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex items-center gap-4"
            >
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${stat.color}`}>
                <Icon className="w-6 h-6" />
              </div>
              <div>
                <p className="text-slate-400 text-xs">{stat.label}</p>
                {/* عرض شرطة أثناء التحميل، والرقم الفعلي بعد انتهائه */}
                <p className="text-2xl font-bold mt-0.5">{loading ? '—' : stat.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* عرض رسالة الخطأ إن وجدت */}
      {error && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-sm">
          {error}
        </div>
      )}

      {/* قسم جدول المستخدمين */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        {/* شريط العنوان وحقل البحث */}
        <div className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-bold text-lg">المستخدمين</h2>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="ابحث بالاسم أو الإيميل..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pr-9 pl-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        {/* حالة التحميل / حالة عدم وجود نتائج / عرض الجدول */}
        {loading ? (
          <div className="flex items-center justify-center py-12 text-slate-400 gap-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            جاري التحميل...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-sm">
            لا يوجد مستخدمين لعرضهم حالياً.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">#</th>
                  <th className="py-3 px-4">الاسم</th>
                  <th className="py-3 px-4">البريد الإلكتروني</th>
                  <th className="py-3 px-4">الدور</th>
                  <th className="py-3 px-4">تغيير الدور</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="border-b border-slate-800/60 hover:bg-slate-800/30">
                    <td className="py-3 px-4 text-slate-400">{u.id}</td>
                    <td className="py-3 px-4 font-medium">{u.name}</td>
                    <td className="py-3 px-4 text-slate-300">{u.email}</td>
                    {/* شارة الدور بلون مختلف لكل صلاحية */}
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                          u.role === 'admin'
                            ? 'bg-red-500/10 text-red-400'
                            : u.role === 'coach'
                            ? 'bg-purple-500/10 text-purple-400'
                            : 'bg-emerald-500/10 text-emerald-400'
                        }`}
                      >
                        {u.role === 'admin' ? 'مسؤول' : u.role === 'coach' ? 'مدرب' : 'متدرب'}
                      </span>
                    </td>
                    {/* قائمة منسدلة لتغيير دور المستخدم مباشرة */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <select
                          value={u.role}
                          disabled={updatingId === u.id} // تعطيل القائمة أثناء التحديث
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                          className="bg-slate-950 border border-slate-700 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-emerald-500 disabled:opacity-50"
                        >
                          <option value="trainee">متدرب</option>
                          <option value="coach">مدرب</option>
                          <option value="admin">مسؤول</option>
                        </select>
                        {/* إظهار أيقونة التحميل بجانب الصف اللي بيتحدث */}
                        {updatingId === u.id && (
                          <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}