import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowUpLeft,
  Brush,
  GraduationCap,
  Landmark,
  Palette,
  PencilRuler,
  Sparkles,
} from "lucide-react";

import atelierStudy from "@/assets/atelier-study.jpg";
import { BrandMark, Wordmark } from "@/components/brand/Wordmark";
import { supabase } from "@/lib/backend/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "گروه هنری تنالیته | خانهٔ هنر" },
      {
        name: "description",
        content:
          "تنالیته؛ فضای آموختن، تمرین و همراهی در مسیر طراحی، طراحی چهره و کار با رنگ.",
      },
      { property: "og:title", content: "گروه هنری تنالیته" },
      {
        property: "og:description",
        content: "آتلیهٔ طراحی و رنگ تنالیته؛ جایی برای دیدن دقیق‌تر و خلق کردن.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Welcome,
});

const ROLES = [
  {
    role: "student" as const,
    title: "هنرجو",
    text: "کلاس‌ها، ثبت‌نام، غیبت و پرداخت‌ها",
    icon: GraduationCap,
    number: "۰۱",
  },
  {
    role: "teacher" as const,
    title: "استاد",
    text: "کلاس‌ها، هنرجویان و اطلاعیه‌ها",
    icon: Brush,
    number: "۰۲",
  },
  {
    role: "manager" as const,
    title: "مدیریت",
    text: "مدیریت مجموعه و امور آموزشگاه",
    icon: Landmark,
    number: "۰۳",
  },
];

const DISCIPLINES = [
  {
    icon: PencilRuler,
    title: "طراحی و مشاهده",
    text: "تمرین دیدن، شناخت فرم و ساختن تصویر با خط و سایه.",
    index: "01",
  },
  {
    icon: Palette,
    title: "رنگ و بیان",
    text: "کاوش در رنگ، ترکیب‌بندی و زبان شخصی در خلق اثر.",
    index: "02",
  },
  {
    icon: Sparkles,
    title: "از تمرین تا تجربه",
    text: "مسیر یادگیری در کنار استاد و همراهی با جامعه‌ای هنری.",
    index: "03",
  },
];

function Welcome() {
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) setSignedIn(Boolean(data.session));
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="paper-grain min-h-dvh overflow-hidden bg-background text-foreground">
      <header className="relative z-10 mx-auto flex max-w-[1440px] items-center justify-between px-5 py-5 sm:px-8 lg:px-14 lg:py-7">
        <Link
          to="/"
          className="flex items-center gap-3"
          aria-label="تنالیته — صفحهٔ نخست"
        >
          <BrandMark className="size-10 sm:size-11" />
          <span className="text-xs tracking-[0.18em] text-muted-foreground sm:text-sm">
            گروه هنری
          </span>
        </Link>

        <nav className="hidden items-center gap-9 text-sm text-muted-foreground md:flex" aria-label="ناوبری اصلی">
          <a className="transition-colors hover:text-foreground" href="#about">دربارهٔ تنالیته</a>
          <a className="transition-colors hover:text-foreground" href="#disciplines">فضای آتلیه</a>
          <a className="transition-colors hover:text-foreground" href="#entry">ورود اعضا</a>
        </nav>

        <a
          href="#entry"
          className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-card/70 px-4 text-xs font-medium transition-colors hover:border-bronze/60 hover:bg-card sm:px-5 sm:text-sm"
        >
          ورود به تنالیته
          <ArrowLeft className="size-4" aria-hidden />
        </a>
      </header>

      <main>
        <section className="mx-auto grid max-w-[1440px] gap-9 px-5 pb-16 pt-5 sm:px-8 sm:pb-24 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-14 lg:px-14 lg:pb-28 lg:pt-8">
          <div className="relative z-10 order-2 flex flex-col lg:order-1">
            <div className="mb-7 flex items-center gap-3 text-xs tracking-[0.12em] text-bronze sm:text-sm">
              <span className="h-px w-9 bg-bronze" />
              آتلیهٔ طراحی و رنگ
            </div>

            <h1 className="max-w-2xl">
              <Wordmark className="text-[5.2rem] sm:text-[7.2rem] lg:text-[8.4rem]" />
            </h1>

            <p className="mt-4 max-w-xl font-display text-2xl leading-[2.1] text-foreground/90 sm:text-[2rem] lg:text-[2.35rem]">
              هنر، از <span className="text-bronze">دقیق‌تر دیدن</span> آغاز می‌شود.
            </p>

            <p className="mt-5 max-w-lg text-sm leading-8 text-muted-foreground sm:text-base sm:leading-9">
              فضایی برای آموختن، تجربه‌کردن و همراهی در مسیر هنرهای تجسمی؛
              جایی که هر خط و هر رنگ، فرصتی تازه برای کشف نگاه شخصی توست.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <a
                href="#entry"
                className="group inline-flex min-h-12 items-center gap-5 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground shadow-lift transition-transform hover:-translate-y-0.5"
              >
                ورود به فضای اعضا
                <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" aria-hidden />
              </a>
              <a
                href="#about"
                className="inline-flex min-h-12 items-center gap-2 rounded-full px-5 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                بیشتر دربارهٔ ما
                <ArrowUpLeft className="size-4" aria-hidden />
              </a>
            </div>

            {signedIn && (
              <Link
                to="/app"
                className="mt-5 flex w-fit items-center gap-3 rounded-xl border border-bronze/40 bg-bronze-soft/40 px-4 py-3 text-sm font-medium text-foreground transition-colors hover:bg-bronze-soft"
              >
                ادامهٔ فعالیت در پنل من
                <ArrowLeft className="size-4" aria-hidden />
              </Link>
            )}

            <div className="mt-12 flex items-center gap-5 border-t border-border pt-6 sm:mt-16">
              <span className="font-display text-3xl text-bronze">۰۱</span>
              <p className="max-w-xs text-xs leading-6 text-muted-foreground">
                دیدن، آموختن، تجربه‌کردن؛ سه گام در مسیر شکل‌گیری نگاه هنری.
              </p>
            </div>
          </div>

          <div className="order-1 lg:order-2">
            <div className="relative mx-auto max-w-[680px]">
              <div className="absolute -left-4 -top-4 h-28 w-28 border-l border-t border-bronze/70 sm:-left-6 sm:-top-6 sm:h-40 sm:w-40" aria-hidden />
              <div className="absolute -bottom-4 -right-4 h-28 w-28 border-b border-r border-bronze/70 sm:-bottom-6 sm:-right-6 sm:h-40 sm:w-40" aria-hidden />
              <div className="relative aspect-[4/4.7] overflow-hidden rounded-[48%_48%_1.25rem_1.25rem] border border-border bg-secondary shadow-lift sm:aspect-[5/5.2] lg:aspect-[5/6]">
                <img
                  src={atelierStudy}
                  alt="فضای هنری و تمرین در آتلیه"
                  width={1280}
                  height={1600}
                  fetchPriority="high"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/55 via-transparent to-transparent" />
                <div className="absolute bottom-0 right-0 left-0 flex items-end justify-between p-5 text-primary-foreground sm:p-8">
                  <div>
                    <p className="text-[10px] tracking-[0.2em] text-primary-foreground/75 sm:text-xs">THE ART OF SEEING</p>
                    <p className="mt-2 font-display text-xl sm:text-2xl">هر اثر، روایتی از نگاه تو</p>
                  </div>
                  <span className="mb-1 hidden rounded-full border border-white/40 px-3 py-1 text-[10px] tracking-widest sm:block">TONALITEH</span>
                </div>
              </div>
              <div className="absolute -bottom-5 right-5 rounded-full border border-border bg-card px-4 py-2 text-[10px] tracking-[0.16em] text-muted-foreground shadow-paper sm:right-9 sm:px-5 sm:py-3 sm:text-xs">
                EST. IN ART & PRACTICE
              </div>
            </div>
          </div>
        </section>

        <section id="about" className="border-y border-border bg-card/55">
          <div className="mx-auto grid max-w-[1440px] gap-7 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[0.7fr_1.3fr] lg:gap-20 lg:px-14">
            <div>
              <p className="text-xs tracking-[0.18em] text-bronze">OUR PHILOSOPHY</p>
              <h2 className="mt-4 font-display text-3xl leading-[1.8] sm:text-4xl">
                خانه‌ای برای <span className="text-bronze">نگاه هنرمندانه</span>
              </h2>
            </div>
            <div className="flex flex-col justify-center">
              <p className="max-w-3xl text-sm leading-9 text-muted-foreground sm:text-base sm:leading-10">
                در تنالیته، یادگیری هنر فقط به ساختن یک تصویر محدود نیست؛
                تمرینی است برای دقیق‌تر دیدن جهان، شناخت فرم و نور، و پیدا کردن
                راهی شخصی برای بیان آنچه می‌بینیم و احساس می‌کنیم.
              </p>
              <div className="mt-7 h-px w-full max-w-2xl bg-gradient-to-l from-bronze/70 via-border to-transparent" />
            </div>
          </div>
        </section>

        <section id="disciplines" className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 sm:py-24 lg:px-14">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="text-xs tracking-[0.18em] text-bronze">INSIDE THE ATELIER</p>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl">مسیر تجربه و آفرینش</h2>
            </div>
            <p className="max-w-sm text-xs leading-7 text-muted-foreground sm:text-sm">
              از شناخت پایه‌ها تا تجربهٔ بیان شخصی؛ هنر در مسیر تمرین جان می‌گیرد.
            </p>
          </div>

          <div className="mt-9 grid gap-3 md:grid-cols-3 md:gap-5">
            {DISCIPLINES.map(({ icon: Icon, title, text, index }) => (
              <article key={index} className="group relative min-h-[220px] overflow-hidden rounded-2xl border border-border bg-card p-6 transition-all hover:-translate-y-1 hover:border-bronze/50 hover:shadow-lift sm:p-8">
                <div className="flex items-center justify-between">
                  <span className="flex size-11 items-center justify-center rounded-full bg-bronze-soft text-accent-foreground">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className="font-display text-3xl text-bronze/50">{index}</span>
                </div>
                <h3 className="mt-8 font-display text-xl font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-8 text-muted-foreground">{text}</p>
                <div className="absolute bottom-0 right-0 h-1 w-0 bg-bronze transition-all duration-300 group-hover:w-full" />
              </article>
            ))}
          </div>
        </section>

        <section id="entry" className="bg-ink text-ink-foreground">
          <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 sm:py-20 lg:px-14">
            <div className="flex flex-col justify-between gap-5 border-b border-ink-foreground/15 pb-8 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs tracking-[0.18em] text-bronze-soft">A PLACE FOR EVERY ARTIST</p>
                <h2 className="mt-3 font-display text-3xl sm:text-4xl">به جمع تنالیته خوش آمدی</h2>
              </div>
              <p className="max-w-sm text-xs leading-7 text-ink-foreground/65 sm:text-sm">
                برای ورود یا ثبت‌نام، فضای متناسب با نقش خود را انتخاب کن.
              </p>
            </div>

            <ul className="mt-7 grid gap-3 md:grid-cols-3 md:gap-4">
              {ROLES.map(({ role, title, text, icon: Icon, number }) => (
                <li key={role}>
                  <Link
                    to="/auth"
                    search={{ role }}
                    className="group flex min-h-[126px] items-center gap-4 rounded-2xl border border-ink-foreground/20 bg-ink-foreground/[0.04] p-5 transition-all hover:-translate-y-1 hover:border-bronze-soft/70 hover:bg-ink-foreground/[0.08] sm:p-6"
                  >
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-full border border-ink-foreground/20 text-bronze-soft">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[10px] tracking-[0.16em] text-ink-foreground/45">{number}</span>
                      <span className="mt-1 block font-display text-xl">{title}</span>
                      <span className="mt-1 block text-xs leading-6 text-ink-foreground/60">{text}</span>
                    </span>
                    <ArrowLeft className="size-4 shrink-0 text-bronze-soft transition-transform group-hover:-translate-x-1" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-[1440px] flex-col gap-3 px-5 py-7 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-14">
        <div className="flex items-center gap-3">
          <BrandMark className="size-8" />
          <span>گروه هنری تنالیته</span>
        </div>
        <span>© تمامی حقوق برای گروه هنری تنالیته محفوظ است.</span>
        <a href="#" className="transition-colors hover:text-foreground">بازگشت به بالا ↑</a>
      </footer>
    </div>
  );
}
