import React, { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp } from 'lucide-react';

interface FinancialArticle {
  id: string;
  title: string;
  category: string;
  readTime: string;
  summary: string;
  paragraphs: string[];
  takeaway: string;
}

const ARTICLES: FinancialArticle[] = [
  {
    id: 'art-50-30-20',
    title: 'قاعدة 50 / 30 / 20 لتوزيع الراتب الشهري بذكاء',
    category: 'تخطيط الميزانية',
    readTime: '3 دقائق قراءة',
    summary:
      'منهجية عملية وبسيطة تساعدك على تقسيم دخلك الشهري بين الالتزامات الأساسية والرغبات والادخار دون حرمان أو تعقيد.',
    paragraphs: [
      'تقوم قاعدة 50 / 30 / 20 على تقسيم صافي دخلك الشهري إلى ثلاثة مسارات واضحة: 50% للالتزامات الضرورية مثل السكن والفواتير والغذاء والمواصلات الأساسية، و30% للنفقات الشخصية والترفيه والتسوق، و20% للادخار وسداد الديون وبناء الأهداف المستقبلية.',
      'لنجاح هذه القاعدة، ابدأ بتحويل نسبة الـ 20% إلى حساب ادخار منفصل أو ربطها بهدف ادخار واضح فور استلام الراتب، بدلاً من انتظار ما يتبقى في نهاية الشهر.',
      'إذا كانت التزاماتك الأساسية تتجاوز 50% حالياً، يمكنك البدء بنسبة ادخار 10% ثم رفعها تدريجياً كلما قلّصت الفواتير أو ارتفع دخلك.',
    ],
    takeaway: 'القاعدة الذهبية: ادّخر أولاً فور استلام الدخل، ثم أنفق من المبلغ المتبقي.',
  },
  {
    id: 'art-48-hours',
    title: 'كيف تتغلب على الشراء العشوائي بقاعدة الـ 48 ساعة؟',
    category: 'سلوك الإنفاق',
    readTime: '3 دقائق قراءة',
    summary:
      'حيلة نفسية مجربة توقف القرارات الشرائية الاندفاعية وتوفر مئات الوحدات النقدية شهرياً دون أن تشعر بالضغط.',
    paragraphs: [
      'تستهدف المتاجر والعروض الترويجية مشاعر الاستعجال والخوف من فوات الفرصة، مما يدفعنا لشراء منتجات لا نحتاجها فعلاً بعد أيام قليلة.',
      'قاعدة الـ 48 ساعة بسيطة: عند رغبتك في شراء أي سلعة غير أساسية، أضفها إلى قائمة الانتظار وانتظر يومين كاملين قبل الدفع. غالباً ما يختفي الحماس اللحظي بعد مرور 48 ساعة وتكتشف أنك لست بحاجة حقيقية إليها.',
      'اسأل نفسك خلال فترة الانتظار: كم ساعة عمل كلّفني هذا المبلغ؟ وهل سيضيف هذا الشراء قيمة دائمة لي بعد شهر من الآن؟',
    ],
    takeaway: 'تأجيل الشراء ليومين يقلل النفقات غير الضرورية بنسبة تصل إلى 35% شهرياً.',
  },
  {
    id: 'art-emergency-fund',
    title: 'صندوق الطوارئ: خط الدفاع الأول لاستقرارك المالي',
    category: 'الأمان المالي',
    readTime: '4 دقائق قراءة',
    summary:
      'لماذا تحتاج إلى صندوق طوارئ مستقل، وما الحجم المثالي له، وكيف تبدأ ببنائه بمبالغ صغيرة منتظمة؟',
    paragraphs: [
      'صندوق الطوارئ هو مبلغ نقدي مخصص حصرياً للمواقف غير المتوقعة مثل الأعطال المفاجئة للسيارة، المصاريف الصحية الطارئة، أو فترات انقطاع الدخل.',
      'يُوصى بأن يغطي الصندوق ما يعادل 3 إلى 6 أشهر من نفقاتك الأساسية الشهرية، لكن لا تدع هذا الرقم الكبير يُشعرك بالعجز؛ ابدأ بهدف أولي بسيط يعادل مصاريف أسبوعين أو شهر واحد.',
      'وجود هذا الصندوق يمنعك من اللجوء إلى الاقتراض أو البطاقات الائتمانية ذات الفوائد العالية عند حدوث أي ظرف طارئ.',
    ],
    takeaway: 'ابدأ بوضع مبلغ ثابت صغير أسبوعياً في هدف «صندوق الطوارئ» ولا تستخدمه إلا للضرورة القصوى.',
  },
  {
    id: 'art-micro-leaks',
    title: 'اكتشاف «التسربات المالية» الصغيرة في يومك',
    category: 'مراقبة المصاريف',
    readTime: '3 دقائق قراءة',
    summary:
      'المشتريات الصغيرة المتكررة تبدو غير مؤثرة لحظياً، لكنها تلتهم حصة كبيرة من ميزانيتك الشهرية دون أن تنتبه.',
    paragraphs: [
      'القهوة اليومية الجاهزة، رسوم التوصيل المتكررة، والاشتراكات الرقمية التي لم تعد تستخدمها تُعرف بالتسربات المالية لأنها لا تترك أثراً كبيراً في كل مرة، لكنها تتضخم عند جمعها آخر الشهر.',
      'سجّل جميع مصاريفك الصغيرة يومياً لمدة 14 يوماً متواصلة. ستتفاجأ عند مراجعة الرسم البياني للفئات بأن مبالغ بسيطة مثل 15 أو 25 يومياً تتحول إلى بند ضخم شهرياً.',
      'لست مضطراً لمنع نفسك تماماً، بل يكفي تقليص التكرار إلى النصف وتحويل الفارق مباشرة نحو أحد أهدافك الادخارية.',
    ],
    takeaway: 'مراجعة الاشتراكات الشهرية وإلغاء غير المستخدم منها هو أسرع توفير فوري يمكنك تنفيذه اليوم.',
  },
  {
    id: 'art-weekly-challenges',
    title: 'تحديات الادخار الأسبوعية لتحويل التوفير إلى عادة ممتعة',
    category: 'تنمية المدخرات',
    readTime: '3 دقائق قراءة',
    summary:
      'استبدل الملل في إدارة الميزانية بتحديات أسبوعية قصيرة وملموسة تحافظ على حماسك وتبني سلسلة التزام قوية.',
    paragraphs: [
      'يلتزم الإنسان بالعادات المالية أكثر عندما يراها كتحدٍ قصير قابل للقياس بدلاً من التزامات طويلة ومجردة.',
      'جرّب «تحدي الأيام الخالية من الإنفاق» ليومين في الأسبوع حيث تعتمد بالكامل على ما هو متوفر في المنزل، أو «تحدي الفكة» بتحويل كل فائض يومي بسيط إلى هدف الادخار.',
      'اربط كل نجاح أسبوعي في البقاء تحت الحد اليومي بمكافأة معنوية بسيطة، وراقب نمو شريط التقدم نحو هدفك القادم.',
    ],
    takeaway: 'الاستمرارية في الخطوات الصغيرة تتفوق دائماً على الخطط المثالية التي لا تستمر.',
  },
];

export const FinancialTipsView: React.FC = () => {
  const [expandedId, setExpandedId] = useState<string | null>(ARTICLES[0].id);

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              مكتبة النصائح المالية
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              مقالات عملية مختصرة تساعدك على ضبط الميزانية، تجنّب الشراء العشوائي، وبناء مدخرات مستدامة.
            </p>
          </div>
        </div>
      </section>

      <div className="space-y-4">
        {ARTICLES.map((article, idx) => {
          const isOpen = expandedId === article.id;
          return (
            <article
              key={article.id}
              className="rounded-2xl border border-slate-200 bg-white transition-colors dark:border-slate-800 dark:bg-slate-900"
            >
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? null : article.id)}
                aria-expanded={isOpen}
                className="flex w-full items-start justify-between gap-4 p-5 text-right sm:p-6"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                      0{idx + 1}. {article.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{article.readTime}</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 sm:text-lg dark:text-white">
                    {article.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {article.summary}
                  </p>
                </div>

                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {isOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                </span>
              </button>

              {isOpen && (
                <div className="border-t border-slate-100 px-5 pt-4 pb-6 sm:px-6 dark:border-slate-800">
                  <div className="space-y-3 text-sm leading-7 text-slate-700 dark:text-slate-300">
                    {article.paragraphs.map((p, pIdx) => (
                      <p key={pIdx}>{p}</p>
                    ))}
                  </div>
                  <div className="mt-4 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-3 text-xs font-bold text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                    {article.takeaway}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};
