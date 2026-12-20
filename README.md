<div align="center">

<a href="https://amirui123.github.io/jjli/">
  <img src="docs/hero.svg" alt="RTL Motion Lab" width="100%" />
</a>

# RTL Motion Lab

آزمایشگاه موشن فارسی — میزکار مرورگری برای طراحی تایپوگرافی، موشن، کامپوننت، صدا و شیدر در رابط‌های راست‌به‌چپ.

[نسخه زنده](https://amirui123.github.io/jjli/) · [ورک‌فلوی دیپلوی](https://github.com/amirui123/jjli/actions/workflows/pages.yml) · [نقشه پروژه](docs/PROJECT-MAP.fa.md) · [نسخه ۱٫۰٫۰](package.json)

</div>

<br />

<div dir="rtl">

## معرفی

RTL Motion Lab یک محیط کاری بدون بک‌اند است که تماماً در مرورگر اجرا می‌شود. به‌جای جابه‌جایی میان فایل‌های ایستا، ابزارهای تایپوگرافی فارسی، شبیه‌سازی فیزیک فنر، مرورگر سورس کامپوننت‌ها، سنتز صدای Web Audio و شیدرهای GLSL همگی در یک رابط واحد با معماری راست‌به‌چپ و پشتیبانی کامل از صفحه‌کلید (`⌘K`) کنار هم قرار گرفته‌اند.

همه آمارهای نمایش‌داده‌شده در رابط کاربری و این مستند به‌صورت خودکار توسط اسکریپت‌های بیلد از فایل‌های واقعی مخزن خوانده و در `src/data/toolkitStats.ts` ثبت می‌شوند.

</div>

<br />

<div dir="rtl">

## استودیوها و داشبورد

| بخش | مسیر | شرح و ظرفیت فعلی |
| :--- | :--- | :--- |
| **خانه** | `#/` | صفحه معرفی با توالی ورود اختصاصی (`IntroFilm.tsx`) |
| **داشبورد** | `#/dashboard` | نمای کلی و دسترسی سریع به تمام استودیوها و آمارهای سنجیده‌شده |
| **استودیو فونت** | `#/studio/fonts` | آزمون زنده **۹۳ خانواده فونت** فارسی، عربی و انگلیسی با خروجی CSS و Tailwind |
| **استودیو موشن** | `#/studio/motion` | محاسبه فیزیک فنر (`stiffness / damping / mass`)، تایم‌لاین و تولید کد زنده |
| **استودیو کامپوننت** | `#/studio/components` | **۳٬۱۶۰ فایل کامپوننت** (`۳٬۱۰۲` فایل `.tsx`) در **۱۲ رجیستری** متن‌باز |
| **استودیو صدا** | `#/studio/sounds` | **۲۹۱ افکت صوتی** سنتزشده با Web Audio API بدون نیاز به دانلود MP3 |
| **استودیو اسکیل و مخزن** | `#/studio/skills` | **۱۸۲ سند مهارت**، **۸۴ سیستم برند** و **۴٬۰۵۴ فایل** در ۱۲ شاخه `design-lab/` |
| **آزمایشگاه شیدر و موتورها** | `#/studio/engines` | **۲۶ شیدر زنده GLSL** و موتورهای بومی فارسی و اعتبارسنجی (**۱۸ بانک**) |
| **استودیو هوش مصنوعی** | `#/studio/ai` | محیط بررسی دیتاست و پیکربندی QLoRA |

</div>

<br />

<div dir="rtl">

## معماری مخزن

ساختار اصلی پروژه بر پایه React 18، TypeScript، Vite 6 و Tailwind CSS 4 پیاده‌سازی شده است. تمام مسیرهای برنامه با هش‌روتر بدون وابستگی (`src/lib/router.tsx`) مدیریت می‌شوند تا روی هر هاست ایستایی بدون تنظیمات بازنویسی مسیر کار کنند.

</div>

```text
jjli/
├── design-lab/              # مخزن دانش ۱۲ شاخه‌ای (۴٬۰۵۴ فایل)
├── docs/
│   ├── hero.svg             # بنر هدر
│   ├── architecture.svg     # نمودار معماری
│   └── PROJECT-MAP.fa.md    # نقشه ساختار پروژه
├── e2e/                     # آزمون‌های سرتاسری Playwright
├── public/                  # دارایی‌های استاتیک، فونت‌ها و تکه‌های JSON
├── scripts/                 # اسکریپت‌های همگام‌سازی، تولید مانیفست و تست دود
├── share/
│   ├── jjli-home-single.html
│   └── rtl-motion-lab-standalone.html
├── src/
│   ├── App.tsx              # تقسیم کد مسیرها، ErrorBoundary و سیاست موشن
│   ├── components/
│   │   ├── IntroFilm.tsx    # انیمیشن ورود اولیه
│   │   ├── ShaderSurface.tsx
│   │   ├── MotionVisualizers.tsx
│   │   └── RegistryLivePreviews.tsx
│   ├── data/                # مانیفست‌های خودکار و آمارهای مخزن (toolkitStats.ts)
│   ├── engines/             # سنتز صدا، انکودر WAV، شیدرهای GLSL و موتورهای فارسی
│   ├── lib/                 # روتر، store، حل‌کننده فنر، دانلود و ساخت ZIP
│   ├── pages/               # صفحات اصلی و استودیوها
│   ├── shell/               # پوسته برنامه، ناوبری و نوار کناری
│   └── ui/                  # اجزای پایه رابط کاربری
├── tools/                   # ابزارهای ممیزی دسترسی‌پذیری و عملکرد
├── vite.config.ts           # پیکربندی Vite با پشتیبانی از VITE_BASE
└── package.json
```

<br />

<div dir="rtl">

## راه‌اندازی محلی

پیش‌نیاز: **Node.js `22.x`**

</div>

```bash
npm ci
npm run dev
```

<div dir="rtl">

سرور توسعه پس از اجرای خودکار اسکریپت‌های تولید مانیفست، روی نشانی `http://127.0.0.1:5173` بالا می‌آید.

</div>

```bash
# بیلد نسخه نهایی (پیش‌فرض مسیر ریشه /)
npm run build

# بیلد با زیرمسیر مخصوص GitHub Pages
VITE_BASE=/jjli/ npm run build

# پیش‌نمایش محلی بیلد تولیدی
npm run preview

# تولید نسخه تک‌فایل آفلاین در پوشه share/
npm run single
```

<br />

<div dir="rtl">

## کیفیت و ابزارها

کنترل کیفیت پروژه در ورک‌فلوی [`.github/workflows/audit.yml`](.github/workflows/audit.yml) و اسکریپت‌های `package.json` به‌صورت لایه‌ای تعریف شده است:

- **بررسی ایستا و قالب:** TypeScript (`typecheck`)، ESLint همراه با `jsx-a11y` و `react-hooks`، Stylelint، `html-validate` و Prettier.
- **سلامت کد و اندازه باندل:** Knip برای شناسایی کدهای استفاده‌نشده، Secretlint و `size-limit` برای پایش سقف حجم باندل‌های JS و CSS.
- **آزمون‌ها:** تست‌های واحد (`npm run test:unit`)، تست دود بیلد (`npm run smoke`) و تست‌های سرتاسری Playwright (`npm run test:e2e`).
- **ممیزی دسترسی‌پذیری و کارایی:** `axe-core`، `pa11y-ci`، Lighthouse CI و مقایسه بصری BackstopJS.

</div>

```bash
npm run health       # اجرای typecheck + eslint + build + audit:size
npm run test:unit    # اجرای تست‌های واحد اسکریپت‌ها
npm run smoke        # بیلد و اجرای تست دود مسیرها
npm run test:e2e     # اجرای تست‌های Playwright
```

<br />

<div dir="rtl">

## انتشار و مجوز

**انتشار خودکار:** با هر پوش روی شاخه `main`، ورک‌فلوی [`.github/workflows/pages.yml`](.github/workflows/pages.yml) پروژه را با `VITE_BASE=/jjli/` می‌سازد، `dist/index.html` را به `dist/404.html` کپی می‌کند و خروجی را روی [GitHub Pages](https://amirui123.github.io/jjli/) منتشر می‌کند.

**مجوز:** در حال حاضر فایل `LICENSE` مستقلی در ریشه مخزن ثبت نشده است. فونت‌ها، رجیستری‌های کامپوننت و اسناد مهارت گردآوری‌شده در مخزن مشمول مجوزهای اصلی ناشران خود هستند.

</div>
