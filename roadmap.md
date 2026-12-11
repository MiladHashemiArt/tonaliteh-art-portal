# Roadmap
- [x] Design system, landing, auth (sign in / student sign-up / reset), app shell, quote footer
- [x] Student: dashboard, schedule multi-enroll, absences, payments
- [x] Teacher / manager dashboards (shared staff dashboard)
- [x] Full pages: announcements (staff create/edit/delete), notifications (mark read), profile edit
- [ ] Blocked on owner: run docs/setup/003_private_national_id.sql to enable private national ID
- [x] Staff settings page: teacher contact (name, phone, Instagram)
- [x] Staff pages: classes (alternating-week anchor date editor), absences, payments, payment/group settings
- [x] QA pass: student count rule, student record page address, attendance/classes/absences fixes, lint clean
- [ ] Blocked on owner: review & run docs/setup/004_new_student_notification.sql, then test with a real student sign-up
- [x] README setup notes (owner scripts, staff promotion)
- [ ] Blocked on user: link existing backend (Settings → General → External Supabase) and run docs/setup/001_site_settings.sql

- [ ] Jalali-native date picker: replace remaining browser-native Gregorian date controls with Persian-calendar inputs across absences, class setup, attendance, makeups and payments.
- [x] Reject negative, fractional and malformed teacher rates; add regression tests
- [ ] Session publishing + reservations (staff publish/open/close/cancel occurrences, student reserve/cancel, roster/count)
- [ ] Attendance: roster from enrollments + reservations, advance absence notices pre-filled
- [ ] Extra-slot / overtime billing entries (teacher rates in settings, explicit entry, optional pending payment link)
- [ ] Blocked on owner: review & run docs/setup/005_session_reservations.sql (no-duplicate + capacity guarantee in the database)
