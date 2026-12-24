// استيراد مكونات التوجيه (Routing) من مكتبة react-router-dom:
// BrowserRouter: لتفعيل التنقل بين الصفحات داخل التطبيق
// Routes / Route: لتعريف جميع المسارات (الروابط) والصفحة المقابلة لكل مسار
// Navigate: لإعادة توجيه المستخدم تلقائياً إلى مسار آخر
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// استيراد AuthProvider (لتوفير بيانات المستخدم والتوكن لكل التطبيق)
// و useAuth (للوصول إلى بيانات المستخدم الحالية داخل المكونات)
import { AuthProvider, useAuth } from './context/AuthContext';

// استيراد القالب العام للوحة التحكم (القائمة الجانبية + الهيدر)
import DashboardLayout from './components/DashboardLayout';

// استيراد صفحات التطبيق الرئيسية
import Login from './pages/Login';
import AdminDashboard from './pages/AdminDashboard';
import LiftsReview from './pages/LiftsReview';
import Leaderboard from './pages/Leaderboard';

/**
 * مكون حماية المسارات (ProtectedRoute)
 * يمنع أي شخص غير مسجّل دخول أو ليس مدرباً/مسؤولاً من فتح صفحات الداشبورد
 */
function ProtectedRoute({ children }) {
  // جلب بيانات المستخدم الحالي وحالة التحقق من الجلسة
  const { user, loading } = useAuth();

  // أثناء التحقق من صلاحية التوكن عند فتح الصفحة، نعرض شاشة انتظار بسيطة
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-400 flex items-center justify-center">
        جاري التحقق من الجلسة...
      </div>
    );
  }

  // إذا ما في مستخدم مسجّل دخول أو دوره مش 'coach' ولا 'admin'، نرجّعه لصفحة تسجيل الدخول
  if (!user || !['coach', 'admin'].includes(user.role)) {
    return <Navigate to="/login" replace />;
  }

  // إذا التحقق نجح، نعرض الصفحة المطلوبة داخل قالب الداشبورد (DashboardLayout)
  return <DashboardLayout>{children}</DashboardLayout>;
}

export default function App() {
  return (
    // تغليف التطبيق بالكامل بـ AuthProvider عشان كل الصفحات تقدر توصل لحالة تسجيل الدخول
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* مسار صفحة تسجيل الدخول (متاح للجميع) */}
          <Route path="/login" element={<Login />} />

          {/* مسار لوحة تحكم المسؤول (محمي) */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          {/* تحويل تلقائي من /coach/trainees إلى صفحة مراجعة الرفعات */}
          <Route
            path="/coach/trainees"
            element={<Navigate to="/coach/lifts-review" replace />}
          />

          {/* مسار صفحة مراجعة فيديوهات الرفعات (محمي) */}
          <Route
            path="/coach/lifts-review"
            element={
              <ProtectedRoute>
                <LiftsReview />
              </ProtectedRoute>
            }
          />

          {/* مسار صفحة لوحة التصدر (محمي) */}
          <Route
            path="/coach/leaderboard"
            element={
              <ProtectedRoute>
                <Leaderboard />
              </ProtectedRoute>
            }
          />

          {/* أي رابط غير معروف أو غير موجود يحوّل المستخدم تلقائياً إلى صفحة تسجيل الدخول */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}