// استيراد الأدوات الأساسية من React:
// useState: لحفظ البيانات والحالات المتغيرة (مثل الرفعات، التحميل، الفلتر)
// useEffect: لتنفيذ كود معين أول ما تفتح الصفحة (جلب البيانات من السيرفر)
// useMemo: لتحسين الأداء، عشان ما يعيد الحسابات والفلترة إلا إذا تغيرت البيانات
import { useEffect, useMemo, useState } from 'react';

// استيراد أيقونات الكأس وعلامة التحميل من مكتبة lucide-react
import { Trophy, Loader2 } from 'lucide-react';

// استيراد ملف axiosClient المجهز بـ رابط السيرفر والتوكن
import axiosClient from '../api/axiosClient';

/**
 * دالة مساعدة لتوحيد أسماء الرفعات
 * مثال: لو السيرفر رجّع "bench_press" و "Bench Press"
 * الاثنين يتحولوا لـ "Bench Press" عشان ما يصير تكرار بالجدول
 */
function normalizeLiftType(type = '') {
  // تحويل النص لأحرف صغيرة، إزالة المسافات الزائدة، واستبدال _ أو - بمسافة عادية
  const cleaned = type.toLowerCase().trim().replace(/[_-]+/g, ' ');

  // توحيد أشهر أنواع الرفعات
  if (cleaned === 'bench press') return 'Bench Press';
  if (cleaned === 'deadlift') return 'Deadlift';
  if (cleaned === 'squat') return 'Squat';

  // لأي نوع رفعة ثاني، نكبّر أول حرف من كل كلمة
  return type
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function Leaderboard() {
  // حفظ قائمة الرفعات المعتمدة اللي بتيجي من الباك-إند
  const [lifts, setLifts] = useState([]);

  // حالة التحميل (true يعني جاري جلب البيانات من السيرفر)
  const [loading, setLoading] = useState(true);

  // نوع الرفعة المختار للفلترة ('all' يعني عرض الكل)
  const [selectedType, setSelectedType] = useState('all');

  // خيار إظهار أعلى رفعة فقط لكل متدرب (مفعّل افتراضياً)
  const [uniquePerUser, setUniquePerUser] = useState(true);

  // جلب الرفعات المعتمدة من السيرفر مرة واحدة أول ما تفتح الصفحة
  useEffect(() => {
    const fetchLeaderboard = async () => {
      setLoading(true);
      try {
        // طلب GET على مسار الرفعات مع شرط إن حالتها تكون approved (معتمدة)
        const res = await axiosClient.get('/lifts/competition?status=approved');
        // تخزين البيانات في state، وإذا فاضية نخزن مصفوفة فاضية []
        setLifts(res.data?.data || []);
      } catch (err) {
        // طباعة الخطأ في الكونسول لو صار مشكلة بالاتصال
        console.error(err);
      } finally {
        // إيقاف أيقونة التحميل سواء نجح الطلب أو فشل
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, []);

  // استخراج أنواع الرفعات الموجودة تلقائياً لعمل أزرار الفلترة بدون تكرار
  const liftTypes = useMemo(() => {
    // استخدام Set لمنع تكرار نفس نوع الرفعة
    const set = new Set(lifts.map((l) => normalizeLiftType(l.lift_type)));
    // إضافة خيار 'all' في البداية قبل باقي الأنواع
    return ['all', ...Array.from(set)];
  }, [lifts]);

  // تجهيز البيانات النهائية اللي رح تنعرض في الجدول (توحيد + فلترة + ترتيب + منع تكرار)
  const displayedLifts = useMemo(() => {
    // إضافة خاصية normalizedType لكل رفعة عشان نستخدم الاسم الموحّد
    let data = lifts.map((l) => ({
      ...l,
      normalizedType: normalizeLiftType(l.lift_type),
    }));

    // إذا المستخدم اختار نوع رفعة محدد (مش 'all')، نفلتر الجدول عليه
    if (selectedType !== 'all') {
      data = data.filter((l) => l.normalizedType === selectedType);
    }

    // ترتيب الرفعات تنازلياً حسب الوزن (الأعلى وزناً في الأعلى)
    data.sort((a, b) => Number(b.weight_lifted) - Number(a.weight_lifted));

    // إذا خيار "أعلى رفعة لكل متدرب فقط" مفعّل
    if (uniquePerUser) {
      const seen = new Set(); // لتتبع المتدربين اللي أخذنا أعلى رفعة إلهم
      data = data.filter((l) => {
        // عمل مفتاح فريد يجمع بين معرّف المتدرب ونوع الرفعة
        const key = `${l.trainee_id || l.trainee_name}-${l.normalizedType}`;
        // إذا شفنا نفس المتدرب بنفس الرفعة قبل هيك، نتجاهلها (لأنها أقل وزن بسبب الترتيب)
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    }

    return data;
  }, [lifts, selectedType, uniquePerUser]);

  // دالة تعطي ألوان مميزة لأول 3 مراكز (ذهبي، فضي، برونزي)
  const getRankBadge = (index) => {
    if (index === 0) return 'text-amber-400 font-extrabold'; // المركز الأول (ذهبي)
    if (index === 1) return 'text-slate-300 font-bold';      // المركز الثاني (فضي)
    if (index === 2) return 'text-orange-400 font-bold';     // المركز الثالث (برونزي)
    return 'text-slate-400';                                 // باقي المراكز
  };

  return (
    <div className="space-y-6">
      {/* رأس الصفحة: العنوان + خيار أعلى رفعة لكل متدرب */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
            <Trophy className="w-6 h-6 text-amber-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">لوحة التصدر</h1>
            <p className="text-slate-400 text-sm">أفضل الرفعات المعتمدة مرتبة حسب الوزن</p>
          </div>
        </div>

        {/* Checkbox للتحكم في إظهار أعلى رفعة فقط لكل متدرب */}
        <label className="flex items-center gap-2 text-sm text-slate-300 bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl cursor-pointer select-none">
          <input
            type="checkbox"
            checked={uniquePerUser}
            onChange={(e) => setUniquePerUser(e.target.checked)}
            className="accent-emerald-500 w-4 h-4"
          />
          أعلى رفعة لكل متدرب فقط
        </label>
      </div>

      {/* أزرار الفلترة حسب نوع الرفعة */}
      <div className="flex flex-wrap gap-2">
        {liftTypes.map((type) => (
          <button
            key={type}
            onClick={() => setSelectedType(type)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
              selectedType === type
                ? 'bg-emerald-500 text-slate-950' // لون الزر المختار حالياً
                : 'bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800' // لون باقي الأزرار
            }`}
          >
            {type === 'all' ? 'الكل' : type}
          </button>
        ))}
      </div>

      {/* حاوية جدول لوحة التصدر */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        {/* عرض أيقونة التحميل إذا البيانات لسا ما وصلت */}
        {loading ? (
          <div className="flex items-center justify-center py-12 text-slate-400 gap-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            جاري التحميل...
          </div>
        ) : displayedLifts.length === 0 ? (
          /* عرض رسالة إذا ما في أي رفعات معتمدة */
          <div className="py-12 text-center text-slate-400 text-sm">
            لا توجد رفعات معتمدة في هذا التصنيف حالياً.
          </div>
        ) : (
          /* عرض الجدول مع إمكانية التمرير الأفقي على الشاشات الصغيرة */
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              {/* رأس الجدول */}
              <thead className="bg-slate-950 text-slate-300 border-b border-slate-800">
                <tr>
                  <th className="py-3.5 px-4">#</th>
                  <th className="py-3.5 px-4">المتدرب</th>
                  <th className="py-3.5 px-4">نوع الرفعة</th>
                  <th className="py-3.5 px-4">الوزن (كجم)</th>
                </tr>
              </thead>
              {/* صفوف الجدول */}
              <tbody>
                {displayedLifts.map((lift, index) => (
                  <tr
                    key={lift.id}
                    className="border-b border-slate-800/60 hover:bg-slate-800/40 transition-colors"
                  >
                    {/* رقم الترتيب */}
                    <td className={`py-3.5 px-4 text-base ${getRankBadge(index)}`}>
                      {index + 1}
                    </td>
                    {/* اسم المتدرب (أو رقمه إذا الاسم مش موجود) */}
                    <td className="py-3.5 px-4 font-semibold text-white">
                      {lift.trainee_name || `متدرب #${lift.trainee_id}`}
                    </td>
                    {/* نوع الرفعة بعد التوحيد */}
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 text-xs font-medium">
                        {lift.normalizedType}
                      </span>
                    </td>
                    {/* الوزن المرفوع بالكيلوجرام */}
                    <td className="py-3.5 px-4 font-bold text-emerald-400 text-base">
                      {lift.weight_lifted}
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