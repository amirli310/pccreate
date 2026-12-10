import React, { useState } from 'react';
import { Mail, MapPin, Phone, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Breadcrumb } from '../components/SharedUI';

export const AboutPage: React.FC = () => (
  <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-8">
    <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'درباره ما' }]} />
    <div className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-6 sm:p-10 space-y-4">
      <h1 className="text-2xl font-extrabold text-[#202938] dark:text-white">درباره پلتفرم تخصصی pccreate.ir</h1>
      <p className="text-sm leading-8 text-[#3B3D40] dark:text-slate-300">
        pccreate.ir با هدف ارائه ابزارهای دقیق مهندسی برای انتخاب، بررسی سازگاری و اسمبل آنلاین کامپیوتر طراحی شده است. تمرکز ما به‌جای تبلیغات پراکنده، کمک به کاربران برای تصمیم‌گیری فنی بدون خطا است.
      </p>
      <p className="text-sm leading-8 text-[#3B3D40] dark:text-slate-300">
        موتور بررسی سازگاری این پلتفرم بیش از ۱۳ معیار کلیدی شامل سوکت، نسخه بایوس، نسل و ظرفیت رم، ابعاد فیزیکی کیس و گرافیک، توان پاور و کانکتورهای برق را کنترل می‌کند.
      </p>
    </div>
  </div>
);

export const ContactPage: React.FC = () => {
  const { settings, showToast } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  return (
    <div className="max-w-[1000px] mx-auto px-4 sm:px-6 py-8">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'تماس با ما' }]} />
      <div className="grid gap-6 md:grid-cols-12">
        <div className="md:col-span-5 rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-6 space-y-4">
          <h1 className="text-xl font-extrabold">راه‌های ارتباطی</h1>
          <div className="space-y-3 text-xs text-[#7A8595]">
            <div className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-[#277CEA]" />
              <span className="font-mono-tech">{settings?.contactEmail || 'support@pccreate.ir'}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-[#277CEA]" />
              <span className="font-mono-tech">{settings?.contactPhone || '021-88401200'}</span>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#277CEA] shrink-0 mt-0.5" />
              <span>{settings?.address || 'تهران، مرکز تخصصی سخت‌افزار pccreate'}</span>
            </div>
          </div>
        </div>

        <div className="md:col-span-7 rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-6">
          <h2 className="text-lg font-bold mb-4">ارسال پیام</h2>
          {sent ? (
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 p-5 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>پیام شما با موفقیت ثبت شد. تیم فنی pccreate.ir در اسرع وقت پاسخگو خواهد بود.</span>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSent(true);
                showToast('پیام شما ثبت شد.', 'success');
              }}
              className="space-y-3.5 text-xs"
            >
              <div>
                <label htmlFor="c-name" className="block font-semibold mb-1">نام شما</label>
                <input
                  id="c-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2.5"
                />
              </div>
              <div>
                <label htmlFor="c-email" className="block font-semibold mb-1">ایمیل</label>
                <input
                  id="c-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  dir="ltr"
                  className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2.5 text-left"
                />
              </div>
              <div>
                <label htmlFor="c-msg" className="block font-semibold mb-1">متن پیام</label>
                <textarea
                  id="c-msg"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2.5"
                />
              </div>
              <button type="submit" className="rounded-xl bg-[#277CEA] px-5 py-2.5 font-semibold text-white">
                ارسال پیام
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export const RulesPage: React.FC = () => (
  <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-8">
    <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'قوانین و شفافیت داده‌ها' }]} />
    <div className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-6 sm:p-10 space-y-4">
      <h1 className="text-2xl font-extrabold">قوانین استفاده و شفافیت اطلاعات فنی</h1>
      <p className="text-sm leading-8 text-[#3B3D40] dark:text-slate-300">
        ۱. در ابزار بررسی سازگاری، در صورتی که مشخصات فنی یک قطعه در دیتابیس ناقص باشد، وضعیت به‌صورت شفاف «اطلاعات ناکافی» اعلام می‌شود و هرگز سازگاری تاییدشده نمایش داده نمی‌شود.
      </p>
      <p className="text-sm leading-8 text-[#3B3D40] dark:text-slate-300">
        ۲. اعداد فریم‌ریت در ابزار بررسی عملکرد بازی‌ها بر مبنای مدل بنچمارک داخلی و به‌عنوان تخمین مهندسی ارائه می‌شوند.
      </p>
      <p className="text-sm leading-8 text-[#3B3D40] dark:text-slate-300">
        ۳. قیمت‌های نمایشی درج‌شده جهت شبیه‌سازی اسمبل هستند و قیمت واقعی خرید از فروشگاه‌های معتبر می‌تواند متفاوت باشد.
      </p>
    </div>
  </div>
);
