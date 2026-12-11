import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarCheck2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/app/PageHeader";
import { sessionTimeRange } from "@/components/app/SessionLine";
import { EmptyState, ErrorState, LoadingRows } from "@/components/app/states";
import { Button } from "@/components/ui/button";
import { useAppSession } from "@/hooks/use-app-session";
import { friendlyError, myEnrollmentsQuery, sessionsQuery } from "@/lib/backend/queries";
import {
  cancelReservation,
  myReservationsQuery,
  occurrencesQuery,
  reserveOccurrence,
} from "@/lib/backend/sessions";
import type { ClassSessionRow, OccurrenceRow, ReservationRow } from "@/lib/backend/types";
import { addDaysIso, formatDateFa, todayIsoTehran, toPersianDigits } from "@/lib/domain/persian";
import {
  canCancelReservation,
  isActiveReservation,
  OCCURRENCE_STATE_LABEL,
  occurrenceState,
  reserveBlocker,
  seatsLeft,
} from "@/lib/domain/reservations";
import { meetingDates, sessionTitle } from "@/lib/domain/schedule";

export const Route = createFileRoute("/app/student/reservations")({
  head: () => ({
    meta: [
      { title: "رزرو جلسات | تنالیته" },
      {
        name: "description",
        content: "مشاهدهٔ جلسات منتشرشده و رزرو یا لغو جای هنرجو در کلاس‌های تنالیته.",
      },
      { property: "og:title", content: "رزرو جلسات | تنالیته" },
      { property: "og:description", content: "رزرو جای هنرجو در جلسات منتشرشدهٔ تنالیته." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: StudentReservationsPage,
});

type DatedMeeting = { session: ClassSessionRow; date: string };

function occurrenceKey(classId: string, date: string) {
  return `${classId}:${date}`;
}

function StudentReservationsPage() {
  const { user } = useAppSession();
  const queryClient = useQueryClient();
  const from = useMemo(() => todayIsoTehran(), []);
  const to = useMemo(() => addDaysIso(from, 56), [from]);
  const sessions = useQuery(sessionsQuery());
  const occurrences = useQuery(occurrencesQuery(from, to));
  const enrollments = useQuery(myEnrollmentsQuery(user.id));
  const mine = useQuery(myReservationsQuery(user.id));

  const meetings = useMemo<DatedMeeting[]>(
    () =>
      (sessions.data ?? [])
        .filter((session) => session.is_active !== false)
        .flatMap((session) => meetingDates(session, from, to).map((date) => ({ session, date })))
        .sort(
          (a, b) =>
            a.date.localeCompare(b.date) ||
            (a.session.start_time ?? "").localeCompare(b.session.start_time ?? ""),
        ),
    [sessions.data, from, to],
  );
  const occurrenceByMeeting = useMemo(() => {
    const map = new Map<string, OccurrenceRow>();
    for (const row of occurrences.data ?? [])
      map.set(occurrenceKey(String(row.class_session_id), row.session_date.slice(0, 10)), row);
    return map;
  }, [occurrences.data]);
  const ownByOccurrence = useMemo(() => {
    const map = new Map<string, ReservationRow>();
    for (const row of mine.data ?? []) {
      if (isActiveReservation(row)) map.set(String(row.occurrence_id), row);
    }
    return map;
  }, [mine.data]);
  const enrolledIds = useMemo(
    () => new Set((enrollments.data ?? []).map((row) => String(row.class_id))),
    [enrollments.data],
  );

  const mutation = useMutation({
    mutationFn: async ({ occurrenceId, action }: { occurrenceId: string; action: "reserve" | "cancel" }) => {
      if (action === "reserve") await reserveOccurrence(user.id, occurrenceId);
      else await cancelReservation(user.id, occurrenceId);
      return action;
    },
    onSuccess: (action) =>
      toast.success(action === "reserve" ? "جای شما در این جلسه رزرو شد." : "رزرو شما لغو شد."),
    onError: (error) => toast.error(friendlyError(error)),
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["occurrences"] }),
        queryClient.invalidateQueries({ queryKey: ["reservations"] }),
      ]);
    },
  });

  const loading = sessions.isPending || occurrences.isPending || enrollments.isPending || mine.isPending;
  const error = sessions.error ?? occurrences.error ?? enrollments.error ?? mine.error;

  return (
    <>
      <PageHeader
        back={{ to: "/app/student", label: "خانه" }}
        eyebrow="جلسات تاریخ‌دار"
        title="رزرو جلسات"
        description="جلسات منتشرشدهٔ هشت هفتهٔ آینده را ببینید و جای خود را رزرو کنید. رزرو، ثبت‌نام هفتگی شما را تغییر نمی‌دهد."
      />
      {loading ? (
        <LoadingRows rows={5} />
      ) : error ? (
        <ErrorState
          error={error}
          onRetry={() => {
            void sessions.refetch();
            void occurrences.refetch();
            void enrollments.refetch();
            void mine.refetch();
          }}
        />
      ) : meetings.length === 0 ? (
        <EmptyState
          title="جلسه‌ای در هشت هفتهٔ آینده نیست"
          description="برنامهٔ کلاس‌ها یا تاریخ شروع کلاس یک هفته در میان هنوز کامل نشده است."
        />
      ) : (
        <div className="space-y-4">
          {meetings.map(({ session, date }) => {
            const occurrence = occurrenceByMeeting.get(occurrenceKey(String(session.id), date));
            const own = occurrence ? ownByOccurrence.get(String(occurrence.id)) : undefined;
            const state = occurrenceState(occurrence, from);
            const booked = occurrence?.booked_count ?? 0;
            const blocker = occurrence
              ? reserveBlocker({ occurrence, todayIso: from, booked, alreadyReserved: Boolean(own) })
              : "این جلسه هنوز برای رزرو منتشر نشده است.";
            const remaining = occurrence ? seatsLeft(occurrence.capacity, booked) : null;
            const canCancel = Boolean(own && occurrence && canCancelReservation(occurrence, from));
            return (
              <article key={occurrenceKey(String(session.id), date)} className="surface min-w-0 space-y-4 p-4 sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-lg font-semibold">{sessionTitle(session)}</h2>
                      {enrolledIds.has(String(session.id)) && (
                        <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                          کلاس ثبت‌نام‌شدهٔ من
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {formatDateFa(date, true)} · {sessionTimeRange(session)}
                    </p>
                  </div>
                  <span className="w-fit rounded-full border border-bronze/30 bg-bronze-soft px-3 py-1 text-xs">
                    {own ? "رزرو شده برای شما" : OCCURRENCE_STATE_LABEL[state]}
                  </span>
                </div>

                <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm leading-6 text-muted-foreground">
                    {occurrence?.capacity === null && occurrence
                      ? "ظرفیت نامحدود"
                      : remaining !== null
                        ? `${toPersianDigits(remaining)} جای خالی از ${toPersianDigits(occurrence?.capacity ?? 0)}`
                        : "ظرفیت پس از انتشار مشخص می‌شود"}
                  </p>
                  {own && occurrence ? (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!canCancel || mutation.isPending}
                      onClick={() => mutation.mutate({ occurrenceId: String(occurrence.id), action: "cancel" })}
                    >
                      <CheckCircle2 /> {canCancel ? "لغو رزرو من" : "مهلت لغو رزرو گذشته است"}
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      disabled={!occurrence || Boolean(blocker) || mutation.isPending}
                      title={blocker ?? undefined}
                      onClick={() => {
                        if (occurrence)
                          mutation.mutate({ occurrenceId: String(occurrence.id), action: "reserve" });
                      }}
                    >
                      <CalendarCheck2 /> رزرو این جلسه
                    </Button>
                  )}
                </div>
                {!own && blocker && <p className="text-xs leading-6 text-muted-foreground">{blocker}</p>}
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
