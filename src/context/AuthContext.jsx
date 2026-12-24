// استيراد الأدوات الأساسية من React:
// createContext: لإنشاء سياق (Context) يشارك بيانات المستخدم في كل التطبيق
// useContext: لاستخدام هذا السياق داخل أي مكون أو صفحة بسهولة
// useState / useEffect: لإدارة الحالة والتحقق من الجلسة عند فتح التطبيق
import { createContext, useContext, useState, useEffect } from 'react';

// استيراد axiosClient المجهز برابط السيرفر والتوكن
import axiosClient from '../api/axiosClient';

// إنشاء سياق المصادقة (قيمته الابتدائية null)
const AuthContext = createContext(null);

/**
 * مزوّد المصادقة (AuthProvider)
 * يغلّف التطبيق بالكامل ويوفر: بيانات المستخدم، حالة التحميل، دالة الدخول، ودالة الخروج
 */
export function AuthProvider({ children }) {
  // حفظ بيانات المستخدم المسجّل دخول حالياً (null إذا غير مسجّل)
  const [user, setUser] = useState(null);

  // حالة التحقق الأولي من الجلسة عند فتح أو تحديث الصفحة
  const [loading, setLoading] = useState(true);

  // يعمل مرة واحدة عند تشغيل التطبيق للتحقق مما إذا كان هناك توكن محفوظ مسبقاً
  useEffect(() => {
    // جلب التوكن من ذاكرة المتصفح (localStorage)
    const token = localStorage.getItem('fitpulse_token');

    // إذا ما في توكن محفوظ، نوقف التحميل مباشرة ونترك user = null
    if (!token) {
      setLoading(false);
      return;
    }

    // إذا في توكن، نتحقق من صلاحيته عبر طلب بيانات المستخدم من السيرفر (/auth/me)
    axiosClient
      .get('/auth/me')
      .then((res) => {
        // التوكن صالح -> حفظ بيانات المستخدم في الحالة
        setUser(res.data.data);
      })
      .catch(() => {
        // التوكن منتهي أو غير صالح -> نحذفه من المتصفح ونصفر بيانات المستخدم
        localStorage.removeItem('fitpulse_token');
        setUser(null);
      })
      .finally(() => {
        // إيقاف حالة التحميل في جميع الحالات
        setLoading(false);
      });
  }, []);

  /**
   * دالة تسجيل الدخول
   * ترسل الإيميل وكلمة المرور للباك-إند، وتحفظ التوكن وبيانات المستخدم عند النجاح
   */
  const login = async (email, password) => {
    const res = await axiosClient.post('/auth/login', { email, password });
    // استخراج بيانات المستخدم والتوكن من استجابة السيرفر
    const { user: loggedInUser, token } = res.data.data;

    // حفظ التوكن في المتصفح حتى تبقى الجلسة شغالة بعد عمل Refresh
    localStorage.setItem('fitpulse_token', token);
    // تحديث بيانات المستخدم في الحالة العامة
    setUser(loggedInUser);

    // إرجاع بيانات المستخدم (عشان صفحة Login تعرف توجهه حسب دوره)
    return loggedInUser;
  };

  /**
   * دالة تسجيل الخروج
   * تحذف التوكن من المتصفح وتمسح بيانات المستخدم من الذاكرة
   */
  const logout = () => {
    localStorage.removeItem('fitpulse_token');
    setUser(null);
  };

  return (
    // مشاركة القيم والدوال مع جميع المكونات الموجودة داخل AuthProvider
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * هوك مخصص (Custom Hook) لتسهيل استخدام بيانات المصادقة في أي صفحة
 * بدل ما نستورد useContext و AuthContext في كل ملف
 */
export function useAuth() {
  return useContext(AuthContext);
}