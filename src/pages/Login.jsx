// استيراد useState من React لحفظ القيم المتغيرة في النموذج (الإيميل، الباسورد، الأخطاء، التحميل)
import { useState } from 'react';

// استيراد useNavigate من react-router-dom لتوجيه المستخدم لصفحة أخرى بعد نجاح تسجيل الدخول
import { useNavigate } from 'react-router-dom';

// استيراد الأيقونات من مكتبة lucide-react
import { Eye, EyeOff, Loader2, Dumbbell } from 'lucide-react';

// استيراد دالة login من الـ AuthContext لإدارة جلسة المستخدم والتوكن
import { useAuth } from '../context/AuthContext';

export default function Login() {
  // حفظ قيمة البريد الإلكتروني المدخلة
  const [email, setEmail] = useState('');

  // حفظ قيمة كلمة المرور المدخلة
  const [password, setPassword] = useState('');

  // حالة إظهار أو إخفاء كلمة المرور (false = مخفية بنقاط)
  const [showPassword, setShowPassword] = useState(false);

  // حفظ رسالة الخطأ لعرضها للمستخدم إذا فشل تسجيل الدخول
  const [error, setError] = useState('');

  // حالة الإرسال (true أثناء انتظار رد السيرفر لمنع الضغط المتكرر على الزر)
  const [submitting, setSubmitting] = useState(false);

  // استخراج دالة تسجيل الدخول من السياق العام (AuthContext)
  const { login } = useAuth();

  // تجهيز أداة التنقل بين الصفحات
  const navigate = useNavigate();

  /**
   * دالة معالجة إرسال نموذج تسجيل الدخول
   */
  const handleSubmit = async (e) => {
    e.preventDefault(); // منع إعادة تحميل الصفحة الافتراضية عند إرسال الفورم
    setError('');       // مسح أي رسالة خطأ سابقة
    setSubmitting(true); // تفعيل حالة التحميل وتعطيل زر الدخول مؤقتاً

    try {
      // إرسال الإيميل وكلمة المرور للباك-إند وانتظار بيانات المستخدم
      const user = await login(email, password);

      // توجيه المستخدم للصفحة المناسبة حسب دوره (role)
      if (user.role === 'admin') {
        navigate('/admin/dashboard'); // المسؤول يذهب إلى لوحة المسؤول
      } else if (user.role === 'coach') {
        navigate('/coach/trainees');  // المدرب يذهب إلى صفحة المدرب
      } else {
        // منع المتدرب (trainee) من الدخول إلى لوحة الويب
        setError('لوحة الويب مخصصة للمسؤولين والمدربين فقط.');
      }
    } catch (err) {
      // عرض رسالة الخطأ القادمة من السيرفر أو رسالة افتراضية واضحة
      setError(err.response?.data?.message || 'فشل تسجيل الدخول. تأكد من البريد الإلكتروني وكلمة المرور.');
    } finally {
      // إيقاف حالة التحميل وإعادة تفعيل الزر في جميع الحالات
      setSubmitting(false);
    }
  };

  return (
    // حاوية خارجية تملأ الشاشة بالكامل وتوسّط بطاقة تسجيل الدخول
    <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4">
      {/* بطاقة تسجيل الدخول */}
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-xl">
        {/* شعار واسم النظام */}
        <div className="flex flex-col items-center mb-6">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-3">
            <Dumbbell className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold text-white">FitPulse | نبض اللياقة</h1>
          <p className="text-slate-400 text-sm mt-1">لوحة تحكم المسؤول والمدرب</p>
        </div>

        {/* مربع رسالة الخطأ (يظهر فقط إذا كان متغير error غير فارغ) */}
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
            {error}
          </div>
        )}

        {/* نموذج تسجيل الدخول */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* حقل البريد الإلكتروني */}
          <div>
            <label className="block text-sm text-slate-300 mb-1.5">البريد الإلكتروني</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="coach@fitpulse.local"
              className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* حقل كلمة المرور مع زر الإظهار/الإخفاء */}
          <div>
            <label className="block text-sm text-slate-300 mb-1.5">كلمة المرور</label>
            <div className="relative">
              <input
                // تغيير نوع الحقل ديناميكياً بين نص عادي وكلمة مرور
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 pl-10"
              />
              {/* زر أيقونة العين لتبديل حالة إظهار كلمة المرور */}
              <button
                type="button" // type="button" حتى لا يقوم بإرسال الفورم عند الضغط عليه
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* زر إرسال النموذج (يتعطل ويظهر أيقونة دوران أثناء الإرسال) */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold flex items-center justify-center gap-2 transition"
          >
            {submitting && <Loader2 className="w-5 h-5 animate-spin" />}
            تسجيل الدخول
          </button>
        </form>
      </div>
    </div>
  );
}