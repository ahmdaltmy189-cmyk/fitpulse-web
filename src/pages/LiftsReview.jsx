// استيراد الأدوات الأساسية من React:
// useState: لحفظ البيانات والحالات المتغيرة (الرفعات، التحميل، الفلتر، الملاحظات)
// useEffect: لتنفيذ دالة جلب الرفعات أول ما تفتح الصفحة أو كل ما يتغير الفلتر
import { useEffect, useState } from 'react';

// استيراد الأيقونات من مكتبة lucide-react
import { CheckCircle, XCircle, Loader2, Video } from 'lucide-react';

// استيراد axiosClient المجهز برابط السيرفر والتوكن
import axiosClient from '../api/axiosClient';

// رابط السيرفر الأساسي عشان ندمجه مع مسار الفيديو النسبي (مثلاً /videos/test.mp4)
const SERVER_ORIGIN = 'https://fitpulse.tail9e70b6.ts.net';

export default function LiftsReview() {
  // قائمة الرفعات اللي بتيجي من الباك-إند
  const [lifts, setLifts] = useState([]);

  // حالة التحميل لإظهار مؤشر الانتظار
  const [loading, setLoading] = useState(true);

  // الفلتر الحالي (pending = قيد المراجعة افتراضياً)
  const [filter, setFilter] = useState('pending');

  // كائن لحفظ ملاحظة المدرب لكل رفعة بشكل منفصل حسب الـ id تبعها: { [liftId]: "ملاحظة" }
  const [feedbackMap, setFeedbackMap] = useState({});

  // حفظ id الرفعة اللي جاري اعتمادها أو رفضها حالياً عشان نعطّل أزرارها مؤقتاً
  const [actionId, setActionId] = useState(null);

  /**
   * دالة جلب الرفعات من السيرفر حسب الفلتر المختار
   */
  const fetchLifts = async () => {
    setLoading(true);
    try {
      // إذا الفلتر 'all' ما بنبعت query، غير هيك بنبعت ?status=...
      const query = filter === 'all' ? '' : `?status=${filter}`;
      const res = await axiosClient.get(`/lifts/competition${query}`);
      // تخزين البيانات في state، وإذا ما في بيانات نخزن مصفوفة فاضية
      setLifts(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      // إيقاف أيقونة التحميل سواء نجح الطلب أو فشل
      setLoading(false);
    }
  };

  // إعادة جلب الرفعات تلقائياً عند فتح الصفحة أو عند تغيير تبويب الفلتر
  useEffect(() => {
    fetchLifts();
  }, [filter]);

  /**
   * دالة اعتماد أو رفض رفعة معينة
   * @param {number} id - رقم الرفعة
   * @param {string} status - الحالة الجديدة ('approved' أو 'rejected')
   */
  const handleReview = async (id, status) => {
    setActionId(id); // تعطيل أزرار هذه الرفعة أثناء إرسال الطلب
    try {
      // إرسال طلب PATCH للباك-إند لتحديث حالة الرفعة مع ملاحظة المدرب
      await axiosClient.patch(`/lifts/competition/${id}/review`, {
        status,
        coach_feedback: feedbackMap[id] || '',
      });
      // إعادة تحميل القائمة عشان تختفي الرفعة من "قيد المراجعة" وتروح للتبويب الجديد
      await fetchLifts();
    } catch (err) {
      // إظهار رسالة الخطأ القادمة من السيرفر أو رسالة عامة
      alert(err.response?.data?.message || 'حدث خطأ أثناء المراجعة');
    } finally {
      // إعادة تفعيل الأزرار بعد انتهاء الطلب
      setActionId(null);
    }
  };

  return (
    <div>
      {/* رأس الصفحة: العنوان + أزرار الفلترة حسب حالة الرفعة */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold">مراجعة فيديوهات الرفعات</h1>
        <div className="flex gap-2">
          {[
            { key: 'pending', label: 'قيد المراجعة' },
            { key: 'approved', label: 'معتمدة' },
            { key: 'rejected', label: 'مرفوضة' },
            { key: 'all', label: 'الكل' },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              className={`px-4 py-1.5 rounded-lg text-sm transition ${
                filter === tab.key
                  ? 'bg-emerald-600 text-white' // لون التبويب المختار
                  : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* حالة التحميل / حالة عدم وجود رفعات / عرض شبكة بطاقات الرفعات */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400 gap-2">
          <Loader2 className="w-6 h-6 animate-spin" />
          جاري التحميل...
        </div>
      ) : lifts.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center text-slate-400">
          <Video className="w-10 h-10 mx-auto mb-3 opacity-50" />
          لا توجد رفعات في هذا التصنيف حالياً.
        </div>
      ) : (
        /* شبكة متجاوبة: عمود واحد على الموبايل، وعمودين على الشاشات الكبيرة */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {lifts.map((lift) => {
            // تجهيز رابط الفيديو: إذا كان يبدأ بـ http نستخدمه كما هو، وإلا نضيف رابط السيرفر قبله
            const videoSrc = lift.video_url?.startsWith('http')
              ? lift.video_url
              : `${SERVER_ORIGIN}${lift.video_url}`;

            return (
              <div
                key={lift.id}
                className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden flex flex-col"
              >
                {/* مشغل الفيديو */}
                <video
                  src={videoSrc}
                  controls
                  className="w-full h-56 bg-black object-contain"
                />

                {/* تفاصيل الرفعة وأزرار المراجعة */}
                <div className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-lg">{lift.lift_type}</h3>
                      <p className="text-sm text-slate-400">
                        الوزن: {lift.weight_lifted} كجم • رقم المتدرب: #{lift.trainee_id}
                      </p>
                    </div>

                    {/* شارة حالة الرفعة (معتمدة / مرفوضة / قيد المراجعة) */}
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                        lift.status === 'approved'
                          ? 'bg-emerald-500/10 text-emerald-400'
                          : lift.status === 'rejected'
                          ? 'bg-red-500/10 text-red-400'
                          : 'bg-amber-500/10 text-amber-400'
                      }`}
                    >
                      {lift.status === 'approved'
                        ? 'معتمدة'
                        : lift.status === 'rejected'
                        ? 'مرفوضة'
                        : 'قيد المراجعة'}
                    </span>
                  </div>

                  {/* إظهار حقل الملاحظة وأزرار الاعتماد/الرفض فقط إذا كانت الرفعة "قيد المراجعة" */}
                  {lift.status === 'pending' && (
                    <>
                      <input
                        type="text"
                        placeholder="ملاحظة المدرب (اختياري)..."
                        value={feedbackMap[lift.id] || ''}
                        onChange={(e) =>
                          // تحديث ملاحظة هذه الرفعة فقط دون مسح ملاحظات باقي الرفعات
                          setFeedbackMap((prev) => ({
                            ...prev,
                            [lift.id]: e.target.value,
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                      />
                      <div className="flex gap-2">
                        {/* زر اعتماد الرفعة */}
                        <button
                          disabled={actionId === lift.id}
                          onClick={() => handleReview(lift.id, 'approved')}
                          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-sm font-medium transition"
                        >
                          <CheckCircle className="w-4 h-4" />
                          اعتماد
                        </button>
                        {/* زر رفض الرفعة */}
                        <button
                          disabled={actionId === lift.id}
                          onClick={() => handleReview(lift.id, 'rejected')}
                          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-50 text-sm font-medium transition"
                        >
                          <XCircle className="w-4 h-4" />
                          رفض
                        </button>
                      </div>
                    </>
                  )}

                  {/* عرض ملاحظة المدرب إن وجدت بعد مراجعة الرفعة */}
                  {lift.coach_feedback && lift.status !== 'pending' && (
                    <p className="text-xs text-slate-300 bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                      ملاحظة المدرب: {lift.coach_feedback}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}