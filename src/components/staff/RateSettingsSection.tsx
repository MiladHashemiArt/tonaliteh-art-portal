import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Section } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAppSession } from "@/hooks/use-app-session";
import { qk } from "@/lib/backend/queries";
import { saveSettings } from "@/lib/backend/settings";
import {
  normalizeRates,
  RATE_KEYS,
  ratesFromSettings,
  validateRates,
  type RateErrors,
  type RateForm,
  type RateKey,
  type Settings,
} from "@/lib/domain/settings";

const RATE_LABEL: Record<RateKey, string> = {
  rate_extra_slot: "نرخ هر سانس دوم (تومان)",
  rate_overtime_hour: "نرخ هر ساعت اضافه‌زمان (تومان)",
};

export function RateSettingsSection({ values }: { values: Settings }) {
  const { user } = useAppSession();
  const queryClient = useQueryClient();
  const initial = ratesFromSettings(values);
  const [form, setForm] = useState<RateForm>(initial);
  const [errors, setErrors] = useState<RateErrors>({});
  const initialKey = RATE_KEYS.map((key) => initial[key]).join("\u0000");

  useEffect(() => {
    setForm(ratesFromSettings(values));
    // Re-sync only when the saved values change, not while staff are typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialKey]);

  const dirty = RATE_KEYS.some((key) => form[key] !== initial[key]);
  const save = useMutation({
    mutationFn: async () => {
      const clean = normalizeRates(form);
      await saveSettings(user.id, clean);
      return clean;
    },
    onSuccess: async (clean) => {
      setForm(clean);
      setErrors({});
      await queryClient.invalidateQueries({ queryKey: qk.settings });
      toast.success("نرخ‌های حضور اضافه ذخیره شدند.");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "ذخیره انجام نشد."),
  });

  return (
    <Section title="نرخ حضور در سانس دوم و اضافه‌زمان">
      <form
        className="surface space-y-5 p-5 sm:p-6"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const found = validateRates(form);
          setErrors(found);
          if (Object.keys(found).length) return;
          save.mutate();
        }}
      >
        <p className="text-sm leading-7 text-muted-foreground">
          این نرخ‌ها اختیاری‌اند و فقط مقدار اولیهٔ فرم ثبت حضور اضافه را پر می‌کنند. اگر نرخی مشخص
          نیست، خالی بگذارید؛ هیچ مبلغ یا پرداختی به‌صورت خودکار ساخته نمی‌شود.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          {RATE_KEYS.map((key) => (
            <div key={key} className="space-y-2">
              <Label htmlFor={key}>{RATE_LABEL[key]}</Label>
              <Input
                id={key}
                inputMode="numeric"
                dir="ltr"
                autoComplete="off"
                value={form[key]}
                onChange={(event) => setForm((old) => ({ ...old, [key]: event.target.value }))}
                aria-invalid={Boolean(errors[key])}
                aria-describedby={errors[key] ? `${key}-err` : undefined}
                placeholder="خالی = تعیین نشده"
              />
              {errors[key] && (
                <p id={`${key}-err`} className="text-xs text-destructive">
                  {errors[key]}
                </p>
              )}
            </div>
          ))}
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {dirty && (
            <Button
              type="button"
              variant="ghost"
              disabled={save.isPending}
              onClick={() => {
                setForm(initial);
                setErrors({});
              }}
            >
              بازگردانی
            </Button>
          )}
          <Button type="submit" disabled={!dirty || save.isPending}>
            {save.isPending ? "در حال ذخیره…" : "ذخیرهٔ نرخ‌ها"}
          </Button>
        </div>
      </form>
    </Section>
  );
}
