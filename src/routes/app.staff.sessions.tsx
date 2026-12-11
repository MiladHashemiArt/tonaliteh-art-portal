import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarCheck2, Users } from "lucide-react";
import { toast } from "sonner";

import { PageHeader, Section } from "@/components/app/PageHeader";
import { sessionTimeRange } from "@/components/app/SessionLine";
import { EmptyState, ErrorState, LoadingRows } from "@/components/app/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAppSession } from "@/hooks/use-app-session";
import { friendlyError, sessionsQuery } from "@/lib/backend/queries";
import { allProfilesQuery } from "@/lib/backend/queries";
import {
  occurrencesQuery,
  publishOccurrence,
  reservationsForQuery,
  updateOccurrence,
} from "@/lib/backend/sessions";
import type {
  ClassSessionRow,
  OccurrenceRow,
  ProfileRow,
  ReservationRow,
} from "@/lib/backend/types";
import { addDaysIso, formatDateFa, todayIsoTehran, toPersianDigits } from "@/lib/domain/persian";
import {
  isActiveReservation,
  OCCURRENCE_STATE_LABEL,
  occurrenceState,
  parseCapacity,
  seatsLeft,
} from "@/lib/domain/reservations";
import { meetingDates, sessionTitle } from "@/lib/domain/schedule";

export const Route = createFileRoute("/app/staff/sessions")({
  head: () => ({
    meta: [
      { title: "انتشار و رزرو جلسات | تنالیته" },
      {
        name: "description",
        content: "انتشار جلسات تاریخ‌دار، مدیریت ظرفیت و مشاهدهٔ فهرست رزروهای هنرجویان تنالیته.",
      },
      { property: "og:title", content: "انتشار و رزرو جلسات | تنالیته" },
      {
        property: "og:description",
        content: "مدیریت جلسات تاریخ‌دار و رزروهای هنرجویان تنالیته.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: StaffSessionsPage,
});

type DatedMeeting = { session: ClassSessionRow; date: string };

function upcomingMeetings(sessions: ClassSessionRow[], from: string, to: string): DatedMeeting[] {
  return sessions
    .filter((session) => session.is_active !== false)
    .flatMap((session) => meetingDates(session, from, to).map((date) => ({ session, date })))
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) || (a.session.start_time ?? "").localeCompare(b.session.start_time ?? ""),
    );
}

function occurrenceKey(classId: string, date: string) {
  return `${classId}:${date}`;
}

function StaffSessionsPage() {
  const from = useMemo(() => todayIsoTehran(), []);
  const to = useMemo(() => addDaysIso(from, 56), [from]);
  const sessions = useQuery(sessionsQuery());
  const occurrences = useQuery(occurrencesQuery(from, to));
  const profiles = useQuery(allProfilesQuery());
  const meetings = useMemo(() => upcomingMeetings(sessions.data ?? [], from, to), [sessions.data, from, to]);
  const occurrenceByMeeting = useMemo(() => {
    const map = new Map<string, OccurrenceRow>();
    for (const row of occurrences.data ?? [])
      map.set(occurrenceKey(String(row.class_session_id), row.session_date.slice(0, 10)), row);
    return map;
  }, [occurrences.data]);
  const occurrenceIds = useMemo(
    () => (occurrences.data ?? []).map((row) => String(row.id)).sort(),
    [occurrences.data],
  );
  const reservations = useQuery(reservationsForQuery(occurrenceIds));
  const reservationsByOccurrence = useMemo(() => {
    const map = new Map<string, ReservationRow[]>();
    for (const row of reservations.data ?? []) {
      const id = String(row.occurrence_id);
      map.set(id, [...(map.get(id) ?? []), row]);
    }
    return map;
  }, [reservations.data]);

  const loading = sessions.isPending || occurrences.isPending || profiles.isPending;
  const error = sessions.error ?? occurrences.error ?? profiles.error ?? reservations.error;

  return (
    <>
      <PageHeader
        back={{ to: "/app", label: "بازگشت به پنل" }}
        eyebrow="مدیریت جلسات"
        title="انتشار و رزرو جلسات"
        description="جلسات هشت هفتهٔ آینده را منتشر کنید، ظرفیت و وضعیت رزرو را تغییر دهید و فهرست رزروها را ببینید."
      />
      {loading ? (
        <LoadingRows rows={5} />
      ) : error ? (
        <ErrorState
          error={error}
          onRetry={() => {
            void sessions.refetch();
            void occurrences.refetch();
            void profiles.refetch();
            void reservations.refetch();
          }}
        />
      ) : meetings.length === 0 ? (
        <EmptyState
          title="جلسه‌ای در هشت هفتهٔ آینده برنامه‌ریزی نشده است"
          description="ابتدا برنامه و تاریخ شروع کلاس‌های یک هفته در میان را در صفحهٔ کلاس‌ها بررسی کنید."
        />
      ) : (
        <Section title={`جلسات آینده · ${toPersianDigits(meetings.length)}`}>
          <div className="space-y-4">
            {meetings.map(({ session, date }) => {
              const occurrence = occurrenceByMeeting.get(occurrenceKey(String(session.id), date));
              const rows = occurrence ? (reservationsByOccurrence.get(String(occurrence.id)) ?? []) : [];
              return (
                <OccurrenceCard
                  key={occurrenceKey(String(session.id), date)}
                  session={session}
                  date={date}
                  occurrence={occurrence}
                  reservations={rows}
                  profiles={profiles.data ?? []}
                  today={from}
                />
              );
            })}
          </div>
        </Section>
      )}
    </>
  );
}

type OccurrenceAction =
  | { kind: "publish"; capacity: number | null }
  | {
      kind: "update";
      values: Partial<Pick<OccurrenceRow, "is_open" | "is_cancelled" | "capacity">>;
      message: string;
    };

function OccurrenceCard({
  session,
  date,
  occurrence,
  reservations,
  profiles,
  today,
}: {
  session: ClassSessionRow;
  date: string;
  occurrence: OccurrenceRow | undefined;
  reservations: ReservationRow[];
  profiles: ProfileRow[];
  today: string;
}) {
  const { user } = useAppSession();
  const queryClient = useQueryClient();
  const activeReservations = useMemo(() => reservations.filter(isActiveReservation), [reservations]);
  const [capacity, setCapacity] = useState(occurrence?.capacity?.toString() ?? "");

  useEffect(() => {
    setCapacity(occurrence?.capacity?.toString() ?? "");
  }, [occurrence?.id, occurrence?.capacity]);

  const parsedCapacity = parseCapacity(capacity);
  const capacityTooSmall =
    parsedCapacity.ok && parsedCapacity.value !== null && parsedCapacity.value < activeReservations.length;
  const capacityInvalid = !parsedCapacity.ok || capacityTooSmall;
  const state = occurrenceState(occurrence, today);
  const names = new Map(profiles.map((profile) => [String(profile.id), profile.full_name || "هنرجوی بدون نام"]));
  const remaining = occurrence ? seatsLeft(occurrence.capacity, activeReservations.length) : null;

  const mutation = useMutation({
    mutationFn: async (action: OccurrenceAction) => {
      if (action.kind === "publish") {
        await publishOccurrence({
          userId: user.id,
          classId: String(session.id),
          date,
          capacity: action.capacity,
          existingId: occurrence?.id,
        });
        return "جلسه منتشر و رزرو آن باز شد.";
      }
      if (!occurrence) throw new Error("ابتدا جلسه را منتشر کنید.");
      await updateOccurrence(String(occurrence.id), action.values);
      return action.message;
    },
    onSuccess: (message) => toast.success(message),
    onError: (error) => toast.error(friendlyError(error)),
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["occurrences"] }),
        queryClient.invalidateQueries({ queryKey: ["reservations"] }),
      ]);
    },
  });

  function publish() {
    if (!parsedCapacity.ok || capacityTooSmall) {
      toast.error("ظرفیت را درست وارد کنید؛ ظرفیت نمی‌تواند کمتر از شمار رزروهای فعال باشد.");
      return;
    }
    mutation.mutate({ kind: "publish", capacity: parsedCapacity.value });
  }

  function update(
    values: Partial<Pick<OccurrenceRow, "is_open" | "is_cancelled" | "capacity">>,
    message: string,
  ) {
    mutation.mutate({ kind: "update", values, message });
  }

  const savedCapacity = occurrence?.capacity ?? null;
  const capacityChanged = parsedCapacity.ok && parsedCapacity.value !== savedCapacity;

  return (
    <article className="surface min-w-0 space-y-4 p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="font-display text-lg font-semibold">{sessionTitle(session)}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {formatDateFa(date, true)} · {sessionTimeRange(session)}
          </p>
        </div>
        <span className="w-fit rounded-full border border-bronze/30 bg-bronze-soft px-3 py-1 text-xs text-foreground">
          {OCCURRENCE_STATE_LABEL[state]}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div className="space-y-2">
          <label htmlFor={`capacity-${occurrence?.id ?? `${session.id}-${date}`}`} className="text-sm font-medium">
            ظرفیت رزرو (خالی = نامحدود)
          </label>
          <Input
            id={`capacity-${occurrence?.id ?? `${session.id}-${date}`}`}
            inputMode="numeric"
            dir="ltr"
            value={capacity}
            onChange={(event) => setCapacity(event.target.value)}
            aria-invalid={capacityInvalid}
            placeholder="مثلاً ۱۲"
          />
          {capacityInvalid && (
            <p className="text-xs text-destructive">
              عددی از ۱ تا ۲۰۰ وارد کنید؛ کمتر از شمار رزروهای فعال مجاز نیست.
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Users className="size-4 text-bronze" aria-hidden />
          <span>
            {toPersianDigits(activeReservations.length)} رزرو فعال
            {remaining !== null && ` · ${toPersianDigits(remaining)} جای خالی`}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        {(state === "draft" || state === "cancelled") && (
          <Button size="sm" disabled={mutation.isPending || capacityInvalid} onClick={publish}>
            <CalendarCheck2 /> {state === "cancelled" ? "انتشار دوباره و باز کردن رزرو" : "انتشار و باز کردن رزرو"}
          </Button>
        )}
        {occurrence && state !== "draft" && state !== "cancelled" && (
          <>
            <Button
              size="sm"
              variant="outline"
              disabled={mutation.isPending}
              onClick={() =>
                update(
                  { is_open: !occurrence.is_open },
                  occurrence.is_open ? "رزرو جلسه بسته شد." : "رزرو جلسه باز شد.",
                )
              }
            >
              {occurrence.is_open ? "بستن رزرو" : "باز کردن رزرو"}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={mutation.isPending || capacityInvalid || !capacityChanged}
              onClick={() => {
                if (parsedCapacity.ok) update({ capacity: parsedCapacity.value }, "ظرفیت جلسه ذخیره شد.");
              }}
            >
              ذخیرهٔ ظرفیت
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="text-destructive"
              disabled={mutation.isPending}
              onClick={() => {
                if (window.confirm("این جلسه لغو شود؟ سوابق رزرو حذف نمی‌شوند."))
                  update({ is_cancelled: true, is_open: false }, "جلسه لغو شد؛ سوابق رزرو حفظ شدند.");
              }}
            >
              لغو جلسه
            </Button>
          </>
        )}
      </div>

      {occurrence && (
        <details className="rounded-xl border border-border bg-muted/30 p-3">
          <summary className="cursor-pointer text-sm font-medium">
            فهرست رزروها ({toPersianDigits(activeReservations.length)} نفر)
          </summary>
          {activeReservations.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">هنوز رزرو فعالی ثبت نشده است.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {activeReservations
                .sort((a, b) => (names.get(String(a.student_id)) ?? "").localeCompare(names.get(String(b.student_id)) ?? "", "fa"))
                .map((row, index) => (
                  <li key={row.id} className="flex items-center gap-2 text-sm">
                    <span className="text-muted-foreground">{toPersianDigits(index + 1)}.</span>
                    <span>{names.get(String(row.student_id)) ?? "نام هنرجو در دسترس نیست"}</span>
                  </li>
                ))}
            </ul>
          )}
        </details>
      )}
    </article>
  );
}
