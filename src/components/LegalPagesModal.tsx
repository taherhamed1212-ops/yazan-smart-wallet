import React, { useState } from 'react';
import { X, Shield, FileText, Info, Mail, CheckCircle2 } from 'lucide-react';
import type { LegalPageId } from '../types';

interface LegalPagesModalProps {
  activePage: LegalPageId | null;
  onSelectPage: (page: LegalPageId) => void;
  onClose: () => void;
}

export const LegalPagesModal: React.FC<LegalPagesModalProps> = ({
  activePage,
  onSelectPage,
  onClose,
}) => {
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!activePage) return null;

  const tabs: Array<{ id: LegalPageId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'privacy', label: 'سياسة الخصوصية', icon: Shield },
    { id: 'terms', label: 'شروط الاستخدام', icon: FileText },
    { id: 'about', label: 'من نحن', icon: Info },
    { id: 'contact', label: 'اتصل بنا', icon: Mail },
  ];

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderName.trim() || !senderEmail.trim() || !message.trim()) return;
    setSubmitted(true);
    setSenderName('');
    setSenderEmail('');
    setMessage('');
    setTimeout(() => setSubmitted(false), 4000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden dark:bg-slate-700" />

        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="legal-modal-title" className="text-lg font-bold text-slate-900 dark:text-white">
            {activePage === 'terms'
              ? 'شروط الاستخدام وإخلاء المسؤولية'
              : tabs.find((t) => t.id === activePage)?.label}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 sm:grid-cols-4 dark:bg-slate-800">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isSelected = activePage === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectPage(tab.id)}
                className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-bold transition-colors ${
                  isSelected
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Page Content */}
        {activePage === 'privacy' && (
          <div className="space-y-4 text-sm leading-7 text-slate-700 dark:text-slate-300">
            <p>
              تحترم منصة <strong>«يَزَن - مساعدك المالي الذكي» (Yazan AI)</strong> خصوصية بياناتك المالية وتلتزم بحمايتها بأعلى درجة ممكنة من الشفافية.
            </p>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              1. حفظ البيانات محلياً على جهازك
            </h3>
            <p>
              تُخزَّن جميع معاملاتك وأهداف الادخار وإعدادات الميزانية محلياً على جهازك باستخدام تقنيتي IndexedDB و LocalStorage، ولا نقوم ببيع أو مشاركة سجلاتك المالية الشخصية مع أي طرف ثالث. يمكنك في أي وقت تصدير نسخة احتياطية أو مسح بياناتك بالكامل من صفحة الإعدادات.
            </p>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              2. استخدام ميزات الذكاء الاصطناعي
            </h3>
            <p>
              عند استخدام «الإدخال السريع الذكي» أو «المستشار الذكي»، يتم إرسال ملخص الطلب أو نص المعاملة بشكل آمن عبر الخادم لمعالجتها وإعادة النتائج إليك دون استخدامها لأغراض إعلانية.
            </p>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              3. الإعلانات وملفات تعريف الارتباط (Google AdSense)
            </h3>
            <p>
              قد يعرض التطبيق إعلانات عبر شبكة Google AdSense في المساحات المخصصة لذلك. قد تستخدم Google وشركاؤها ملفات تعريف الارتباط لعرض إعلانات ملائمة وفقاً لسياسات الخصوصية المعتمدة لديها، مع إمكانية تعطيل الإعلانات عبر الترقية للنسخة الاحترافية.
            </p>
          </div>
        )}

        {activePage === 'terms' && (
          <div className="space-y-4 text-sm leading-7 text-slate-700 dark:text-slate-300">
            <p>
              باستخدامك لتطبيق <strong>«يَزَن - مساعدك المالي الذكي» (Yazan AI)</strong>، فإنك توافق على الالتزام بشروط الاستخدام وإخلاء المسؤولية التالية:
            </p>

            <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <h3 className="mb-1.5 text-base font-bold text-slate-900 dark:text-white">
                1. الملكية الفكرية
              </h3>
              <p>
                جميع التصاميم وواجهات الاستخدام، والهوية البصرية والعلامة التجارية <strong>«يَزَن - Yazan AI»</strong>، والشعارات، والمحتوى التحريري، والشفرة البرمجية (Software Code) هي ملكية حصرية لمطوّر ومالك التطبيق، ومحمية بموجب قوانين حقوق النشر والملكية الفكرية. يُحظر تماماً نسخ أي جزء من التطبيق أو تقليده أو تعديله أو إعادة توزيعه أو استخدامه تجارياً دون إذن خطي مسبق.
              </p>
            </section>

            <section className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-4 dark:border-amber-900/50 dark:bg-amber-950/30">
              <h3 className="mb-1.5 text-base font-bold text-slate-900 dark:text-white">
                2. إخلاء المسؤولية المالية
              </h3>
              <p>
                كافة التحليلات، والملخصات، والتقارير، والنصائح المولّدة عبر الذكاء الاصطناعي في تطبيق <strong>«يَزَن»</strong> مُعدّة حصرياً لأغراض تنظيم الميزانية الشخصية والتوعية العامة فقط، ولا تُعد بأي حال من الأحوال استشارة مالية معتمدة أو ضريبية أو محاسبية أو قانونية أو استثمارية. يتحمل المستخدم وحده كامل المسؤولية عن قراراته المالية وتصرفاته بناءً على البيانات المعروضة في التطبيق.
              </p>
            </section>

            <section className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/30">
              <h3 className="mb-1.5 text-base font-bold text-slate-900 dark:text-white">
                3. خصوصية البيانات
              </h3>
              <p>
                نلتزم بحماية خصوصيتك؛ حيث تُحفظ جميع قيودك ومعاملاتك المالية وأهدافك الادخارية محلياً على جهازك الشخصي، وتبقى تحت سيطرتك الكاملة، ولا يتم بيعها أو تأجيرها أو المتاجرة بها مع أي أطراف ثالثة مطلقاً. يُنصح بالاحتفاظ بنسخة احتياطية دورية عبر ميزة «حفظ نسخة احتياطية» في الإعدادات.
              </p>
            </section>

            <p className="border-t border-slate-200 pt-3 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
              © 2026 تطبيق يَزَن (Yazan AI). جميع الحقوق محفوظة.
            </p>
          </div>
        )}

        {activePage === 'about' && (
          <div className="space-y-4 text-sm leading-7 text-slate-700 dark:text-slate-300">
            <p>
              <strong>«يَزَن - مساعدك المالي الذكي» (Yazan AI)</strong> هو تطبيق ويب تقدمي (PWA) عربي يهدف إلى تبسيط إدارة المال الشخصي للأفراد والعائلات في العالم العربي.
            </p>
            <p>
              صُمم «يَزَن» ليعمل بسلاسة فائقة على هواتف Android و iPhone وأجهزة الكمبيوتر دون الحاجة إلى إعدادات معقدة، مع دعم العمل بدون إنترنت، وأدوات ذكية مثل الإدخال السريع باللغة العربية والصوت، وأهداف الادخار التحفيزية، والمستشار المالي بالذكاء الاصطناعي.
            </p>
            <p>
              رؤيتنا في <strong>Yazan AI</strong> هي تمكين كل مستخدم عربي من اتخاذ قرارات مالية أكثر وعياً وتحقيق أهدافه الادخارية بخطوات يومية بسيطة وواضحة.
            </p>
          </div>
        )}

        {activePage === 'contact' && (
          <div className="space-y-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            <p>
              نسعد باستقبال استفساراتكم واقتراحاتكم لتطوير «يَزَن - مساعدك المالي الذكي» أو أي ملاحظات متعلقة بالدعم الفني والشراكات.
            </p>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-950">
              <span className="text-slate-500 dark:text-slate-400">البريد الإلكتروني للدعم: </span>
              <a
                href="mailto:support@yazan.ai"
                className="font-num font-bold text-emerald-700 hover:underline dark:text-emerald-400"
                dir="ltr"
              >
                support@yazan.ai
              </a>
            </div>

            {submitted ? (
              <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>تم استلام رسالتك بنجاح! سنراجعها ونتواصل معك في أقرب وقت.</span>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    placeholder="الاسم الكامل"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                  <input
                    type="email"
                    required
                    placeholder="البريد الإلكتروني"
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <textarea
                  rows={3}
                  required
                  placeholder="اكتب رسالتك أو اقتراحك هنا..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <button
                  type="submit"
                  className="min-h-[44px] w-full rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white transition-colors hover:bg-emerald-700 sm:w-auto"
                >
                  إرسال الرسالة
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
