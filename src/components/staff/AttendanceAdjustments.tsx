import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Section } from "@/components/app/PageHeader";
import { EmptyState, ErrorState, LoadingRows } from "@/components/app/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAppSession } from "@/hooks/use-app-session";
import { createPayment } from "@/lib/backend/payments";
import { friendlyError, qk, settingsQuery } from "@/lib/backend/queries";
import {
  adjustmentsQuery,
  createAdjustment,
  linkAdjustmentPayment,
} from "@/lib/backend/sessions";
import type { AttendanceRecordRow } from "@/lib/backend/types";
import {
  ADJUSTMENT_LABEL,
  ADJUSTMENT_TYPES,
  ADJUSTMENT_UNIT,
  adjustmentAmount,
  adjustmentDescription,
  adjustmentLabel,
  adjustmentQuantity,
  parseQuantity,
  validateAdjustment,
  type AdjustmentErrors,
  type AdjustmentForm,
  type AdjustmentType,
  type RosterEntry,
} from "@/lib/domain/attendance";
import { parseAmount } from "@/lib/domain/payments";
import { formatAmountFa, formatDateFa, todayIsoTehran, toPersianDigits } from "@/lib/domain/persian";

export function AttendanceAdjustments({
  classId,
  date,
  roster,
  attendanceByStudent,
}: {
  classId: string;
  date: string;
  roster: RosterEntry[];
  attendanceByStudent: Map<string, AttendanceRecordRow>;
}) {
  const { user } = useAppSession();
  const queryClient = useQueryClient();
  const settings = useQuery(settingsQuery());
  const adjustments = useQuery(adjustmentsQuery(classId, date));
  const [form, setForm] = useState<AdjustmentForm>({
    student_id: "",
    type: "extra_slot",
    quantity: "1",
    unit_rate: "",
    note: "",
  });
  const [errors, setErrors] = useState<AdjustmentErrors>({});
  const [withPayment, setWithPayment] = useState(false);
  const rates = settings.data?.values;
  const configuredRate = form.type === "extra_slot" ? rates?.rate_extra_slot : rates?.rate_overtime_hour;

  useEffect(() => {
    setForm((old) => ({ ...old, unit_rate: configuredRate ?? "" }));
  }, [configuredRate]);

  const quantity = parseQuantity(form.quantity);
  const rate = parseAmount(form.unit_rate);
  const previewAmount = quantity !== null && rate !== null && rate > 0 ? adjustmentAmount(quantity, rate) : null;
  const profileNames = useMemo(
    () => new Map(roster.map((entry) => [String(entry.profile.id), entry.profile.full_name || "هنرجوی بدون نام"])),
    [roster],
  );

  const save = useMutation({
    mutationFn: async () => {
      const found = validateAdjustment(form);
      setErrors(found);
      if (Object.keys(found).length) throw new Error("لطفاً موارد مشخص‌شده را اصلاح کنید.");
      const validQuantity = parseQuantity(form.quantity);
      const validRate = parseAmount(form.unit_rate);
      if (validQuantity === null || validRate === null) throw new Error("تعداد و نرخ را درست وارد کنید.");
      const amount = adjustmentAmount(validQuantity, validRate);
      const description = adjustmentDescription(form.type, validQuantity, form.note);
      const adjustmentId = await createAdjustment({
        student_id: form.student_id,
        class_id: classId,
        session_date: date,
        adjustment_type: form.type,
        unit_rate: validRate,
        amount,
        description,
        attendance_id: attendanceByStudent.get(form.student_id)?.id ?? null,
        recorded_by: user.id,
      });
      if (withPayment) {
        try {
          const paymentId = await createPayment({
            student_id: form.student_id,
            amount: String(amount),
            payment_date: todayIsoTehran(),
            description,
            status: "pending",
          });
          await linkAdjustmentPayment(adjustmentId, paymentId);
        } catch (error) {
          throw new Error(
            `مورد اضافه ثبت شد، اما ساخت یا اتصال پرداخت کامل نشد. در فهرست پرداخت‌ها بررسی کنید. ${friendlyError(error)}`,
          );
        }
      }
      return withPayment;
    },
    onSuccess: (paymentCreated) => {
      toast.success(paymentCreated ? "مورد اضافه و پرداخت در انتظار ثبت شدند." : "مورد اضافه ثبت شد؛ پرداختی ساخته نشد.");
      setForm((old) => ({ ...old, student_id: "", quantity: "1", note: "" }));
      setWithPayment(false);
      setErrors({});
    },
    onError: (error) => toast.error(friendlyError(error)),
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["attendance_adjustments"] }),
        queryClient.invalidateQueries({ queryKey: qk.allPayments }),
        queryClient.invalidateQueries({ queryKey: ["payments"] }),
      ]);
    },
  });

  return (
    <Section title="حضور در سانس دوم و اضافه‌زمان">
      <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        <form
          className="surface space-y-4 p-4 sm:p-5"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            const found = validateAdjustment(form);
            setErrors(found);
            if (!Object.keys(found).length) save.mutate();
          }}
        >
          <p className="text-xs leading-6 text-muted-foreground">
            ثبت این فرم عمدی و دستی است. پرداخت فقط در صورت انتخاب گزینهٔ پایین و با وضعیت «در
            انتظار» ساخته می‌شود.
          </p>
          {roster.length === 0 ? (
            <EmptyState title="برای ثبت مورد اضافه، ابتدا هنرجو در فهرست جلسه لازم است" />
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="adjustment-student">هنرجو</Label>
                <select
                  id="adjustment-student"
                  className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  value={form.student_id}
                  onChange={(event) => setForm((old) => ({ ...old, student_id: event.target.value }))}
                  aria-invalid={Boolean(errors.student_id)}
                >
                  <option value="">انتخاب کنید</option>
                  {roster.map((entry) => (
                    <option key={entry.profile.id} value={entry.profile.id}>
                      {entry.profile.full_name || "هنرجوی بدون نام"}
                    </option>
                  ))}
                </select>
                {errors.student_id && <p className="text-xs text-destructive">{errors.student_id}</p>}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="adjustment-type">نوع</Label>
                  <select
                    id="adjustment-type"
                    className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    value={form.type}
                    onChange={(event) =>
                      setForm((old) => ({ ...old, type: event.target.value as AdjustmentType }))
                    }
                  >
                    {ADJUSTMENT_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {ADJUSTMENT_LABEL[type]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="adjustment-quantity">تعداد ({ADJUSTMENT_UNIT[form.type]})</Label>
                  <Input
                    id="adjustment-quantity"
                    inputMode="decimal"
                    dir="ltr"
                    value={form.quantity}
                    onChange={(event) => setForm((old) => ({ ...old, quantity: event.target.value }))}
                    aria-invalid={Boolean(errors.quantity)}
                  />
                  {errors.quantity && <p className="text-xs text-destructive">{errors.quantity}</p>}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="adjustment-rate">نرخ هر {ADJUSTMENT_UNIT[form.type]} (تومان)</Label>
                <Input
                  id="adjustment-rate"
                  inputMode="numeric"
                  dir="ltr"
                  value={form.unit_rate}
                  onChange={(event) => setForm((old) => ({ ...old, unit_rate: event.target.value }))}
                  aria-invalid={Boolean(errors.unit_rate)}
                  placeholder="نرخ را دستی وارد کنید"
                />
                {errors.unit_rate && <p className="text-xs text-destructive">{errors.unit_rate}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="adjustment-note">توضیح (اختیاری)</Label>
                <Textarea
                  id="adjustment-note"
                  rows={2}
                  maxLength={300}
                  value={form.note}
                  onChange={(event) => setForm((old) => ({ ...old, note: event.target.value }))}
                />
                {errors.note && <p className="text-xs text-destructive">{errors.note}</p>}
              </div>
              <div className="rounded-xl bg-muted/60 p-3 text-sm" aria-live="polite">
                مبلغ محاسبه‌شده: <strong>{previewAmount === null ? "—" : formatAmountFa(previewAmount)}</strong>
              </div>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3 text-sm leading-6">
                <input
                  type="checkbox"
                  className="mt-1 size-4 accent-[var(--bronze)]"
                  checked={withPayment}
                  onChange={(event) => setWithPayment(event.target.checked)}
                />
                <span>یک پرداخت «در انتظار» با همین مبلغ بساز و به این مورد متصل کن.</span>
              </label>
              <Button type="submit" disabled={save.isPending}>
                {save.isPending ? "در حال ثبت…" : "ثبت مورد اضافه"}
              </Button>
            </>
          )}
        </form>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold">موارد ثبت‌شده در {formatDateFa(date)}</h3>
          {adjustments.isPending ? (
            <LoadingRows rows={2} />
          ) : adjustments.error ? (
            <ErrorState error={adjustments.error} onRetry={() => void adjustments.refetch()} />
          ) : !adjustments.data?.length ? (
            <EmptyState title="مورد اضافه‌ای برای این جلسه ثبت نشده است" />
          ) : (
            <ul className="space-y-3">
              {adjustments.data.map((row) => {
                const adjustmentType = ADJUSTMENT_TYPES.includes(row.adjustment_type as AdjustmentType)
                  ? (row.adjustment_type as AdjustmentType)
                  : null;
                const count = adjustmentQuantity(row);
                return (
                  <li key={row.id} className="surface space-y-2 p-4 text-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">{profileNames.get(String(row.student_id)) ?? "هنرجوی این جلسه"}</p>
                        <p className="mt-1 text-muted-foreground">{adjustmentLabel(row.adjustment_type)}</p>
                      </div>
                      <p className="shrink-0 font-semibold">{formatAmountFa(row.amount)}</p>
                    </div>
                    <p className="text-xs leading-6 text-muted-foreground">
                      {count !== null && adjustmentType
                        ? `${toPersianDigits(count)} ${ADJUSTMENT_UNIT[adjustmentType]} · نرخ ${formatAmountFa(row.unit_rate)}`
                        : "تعداد از مبلغ و نرخ قابل محاسبه نیست"}
                    </p>
                    {row.description && <p className="text-xs leading-6 text-muted-foreground">{row.description}</p>}
                    <p className="text-xs text-muted-foreground">
                      {row.payment_id ? "پرداخت متصل شده است" : "بدون پرداخت متصل"}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </Section>
  );
}
