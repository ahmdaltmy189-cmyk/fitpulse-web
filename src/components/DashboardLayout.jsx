// استيراد أدوات التنقل من react-router-dom:
// Link: للتنقل بين الصفحات بدون إعادة تحميل الصفحة (SPA)
// useLocation: لمعرفة الرابط الحالي عشان نميّز الزر النشط في القائمة الجانبية
// useNavigate: لتوجيه المستخدم لصفحة تسجيل الدخول بعد الخروج
import { Link, useLocation, useNavigate } from 'react-router-dom';

// استيراد الأيقونات من مكتبة lucide-react
import { Dumbbell, Video, Trophy, Users, LogOut } from 'lucide-react';

// استيراد الهوك useAuth للوصول لبيانات المستخدم الحالي ودالة تسجيل الخروج
import { useAuth } from '../context/AuthContext';

/**
 * القالب العام للوحة التحكم (DashboardLayout)
 * يحتوي على القائمة الجانبية (Sidebar) ويعرض بجانبها محتوى الصفحة الحالية ({children})
 */
export default function DashboardLayout({ children }) {
  // استخراج بيانات المستخدم ودالة الخروج من AuthContext
  const { user, logout } = useAuth();

  // الحصول على معلومات الرابط الحالي (مثل /admin/dashboard)
  const location = useLocation();

  // تجهيز أداة التوجيه البرمجي بين الصفحات
  const navigate = useNavigate();

  /**
   * دالة تسجيل الخروج: تحذف التوكن وتمسح الجلسة ثم تعيد المستخدم لصفحة Login
   */
  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // بناء قائمة روابط التنقل الجانبية بشكل ديناميكي
  const navItems = [
    // إظهار رابط "لوحة المسؤول" فقط إذا كان دور المستخدم 'admin'
    ...(user?.role === 'admin'
      ? [{ label: 'لوحة المسؤول', path: '/admin/dashboard', icon: Users }]
      : []),
    // روابط مشتركة للمدرب والمسؤول
    { label: 'مراجعة الرفعات', path: '/coach/lifts-review', icon: Video },
    { label: 'لوحة التصدر', path: '/coach/leaderboard', icon: Trophy },
  ];

  return (
    // حاوية خارجية تملأ الشاشة بالكامل وتقسمها لقسمين بجانب بعض (flex)
    <div className="min-h-screen bg-slate-950 text-white flex">
      {/* القائمة الجانبية (Sidebar) */}
      <aside className="w-64 bg-slate-900 border-l border-slate-800 flex flex-col">
        {/* شعار النظام واسم المشروع ودور المستخدم الحالي */}
        <div className="p-6 flex items-center gap-3 border-b border-slate-800">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
            <Dumbbell className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-bold text-lg leading-tight">FitPulse</h2>
            <p className="text-xs text-slate-400">
              {user?.role === 'admin' ? 'مسؤول النظام' : 'مدرب'}
            </p>
          </div>
        </div>

        {/* روابط التنقل بين صفحات لوحة التحكم */}
        <nav className="flex-1 p-4 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            // التحقق مما إذا كان الرابط يطابق الصفحة المفتوحة حالياً لتلوينه باللون الأخضر
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition ${
                  active
                    ? 'bg-emerald-600 text-white' // ستايل الصفحة النشطة
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white' // ستايل باقي الروابط
                }`}
              >
                <Icon className="w-5 h-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* أسفل القائمة الجانبية: معلومات المستخدم الحالي + زر تسجيل الخروج */}
        <div className="p-4 border-t border-slate-800">
          <div className="mb-3 px-2">
            {/* truncate تقص النص وتضيف ... إذا كان الاسم أو الإيميل طويلاً */}
            <p className="text-sm font-semibold truncate">{user?.name || 'مستخدم'}</p>
            <p className="text-xs text-slate-400 truncate">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 text-sm transition"
          >
            <LogOut className="w-4 h-4" />
            تسجيل الخروج
          </button>
        </div>
      </aside>

      {/* المحتوى الرئيسي (تظهر هنا الصفحة المختارة مثل لوحة المسؤول أو لوحة التصدر) */}
      <main className="flex-1 p-6 overflow-y-auto">{children}</main>
    </div>
  );
}