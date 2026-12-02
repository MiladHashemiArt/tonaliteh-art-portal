-- Add a second, explicit capability for accounts that are both staff and students.
-- Existing role values remain unchanged; public sign-up still defaults to student.

alter table public.profiles
  add column if not exists has_student_access boolean not null default false;

-- Only the account owner/manager should grant this capability after verifying identity.
-- Example (replace the placeholder with the verified manager profile UUID):
-- update public.profiles
-- set has_student_access = true
-- where id = '00000000-0000-0000-0000-000000000000'
--   and role = 'manager';

drop policy if exists "Students submit own pending expenses" on public.student_expenses;

create policy "Students submit own pending expenses"
on public.student_expenses
for insert
to authenticated
with check (
  student_id = (select auth.uid())
  and exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and (p.role = 'student' or p.has_student_access is true)
  )
  and submitted_by = (select auth.uid())
  and status = 'pending'
  and reviewed_by is null
  and reviewed_at is null
  and payment_id is null
);
