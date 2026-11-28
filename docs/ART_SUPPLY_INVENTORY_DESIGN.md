# Tonaliteh — Art Supply Inventory Design

Status: proposal only. This document does not create tables, change policies, or alter production data.

## Stage 2 scope
Track art supplies with stock quantity, purchases, distribution, consumption, returns, adjustments, and cost reporting. Initial version should be small, mobile-friendly, and free of paid integrations.

## Principles
- Inventory is a ledger: stock changes have permanent transaction records. No hard-deleting history; correct mistakes with reversals/adjustments.
- Each item has a consistent base unit (piece, sheet, gram, ml, meter). Never mix units.
- Costs are snapshotted on purchase and issue; later price changes do not rewrite history.
- Prevent negative stock through transactional validation and item-row locking.
- Students can see only their own distributions/consumption if a student-facing view is enabled. Staff can manage inventory/reports. Do not expose profile addresses or unrelated financial data.
- UI dates are Persian/Jalali; database timestamps remain timestamptz.
- No supplier integration, barcode, or paid services in the first version.

## Proposed tables

### art_supply_items
- id uuid primary key
- name text not null
- category text nullable
- base_unit text not null
- current_unit_cost_toman bigint not null default 0 check >= 0
- reorder_threshold numeric not null default 0 check >= 0
- is_active boolean not null default true
- notes text nullable
- created_by uuid references profiles(id)
- created_at, updated_at timestamptz

### art_supply_transactions (append-only ledger)
- id uuid primary key
- item_id uuid references art_supply_items(id) on delete restrict
- transaction_type: purchase, issue_to_student, return_from_student, consumption, adjustment_in, adjustment_out, reversal
- quantity numeric > 0 (always positive; transaction type determines direction)
- unit_cost_toman bigint >= 0
- total_cost_toman bigint >= 0 (snapshotted)
- student_id uuid nullable references profiles(id) on delete restrict
- related_transaction_id uuid nullable references art_supply_transactions(id) on delete restrict
- class_session_id uuid nullable references class_sessions(id) on delete restrict
- occurred_at timestamptz not null default now()
- created_by uuid references profiles(id)
- note text nullable
- idempotency_key text nullable unique

Purchases and adjustments-in increase stock; issue/consumption/adjustments-out decrease stock; return increases stock only if reusable. Waste/consumption should be separately reportable.

### Optional art_supply_requests (can defer)
id, student_id, item_id, requested_quantity, status (pending/approved/rejected/fulfilled/cancelled), notes, decided_by, timestamps. Staff can record issues directly in v1.

## Transaction rules
- Purchase: record quantity, price, optional receipt/note; increase stock.
- Distribution: record recipient and quantity; decrease stock; snapshot cost.
- Consumption: record consumed amount, optionally linked to student/session; no stock increase.
- Return: increase stock only if reusable; record condition/reason.
- Adjustment: required reason; never edit prior ledger transaction.
- Reversal: link original; allow at most one reversal unless a reviewed correction flow exists.
- Stock balance is derived from signed ledger entries or cached and updated atomically. Reconciliation compares cache to ledger.
- All writes use a transaction/RPC with row lock; UI must not write ledger directly.

## RLS and authorization
- Enable RLS on all inventory tables.
- Teacher/manager only for catalog and ledger; use trusted server-side role helper.
- Students may read only their own distribution/request rows if enabled.
- No anon access; no blanket authenticated INSERT/UPDATE on ledger.
- SECURITY DEFINER RPCs only when necessary, fixed search_path, explicit auth checks, and revoke PUBLIC/anon execute.
- Confirm existing helper and role policies before migration. No migration until correct Supabase project access, read-only preflight, and test environment are available.

## Minimal screens
1. Overview: search, current quantity, low-stock badge, estimated value.
2. Item detail: ledger history + purchase, issue, consumption, return, adjustment.
3. Low-stock view.
4. Reports: purchases, issued/consumed quantities, material cost per student, stock value; Jalali filters.
5. Optional student profile section: their own received/consumed materials; internal prices hidden unless staff chooses.

## Tests before release
- Quantity precision and base-unit consistency.
- Atomic writes and no negative stock under concurrent issues.
- Idempotent retries prevent duplicate entries.
- Correct signed balances per transaction type.
- Reversal and immutability.
- Staff/student/anonymous RLS.
- Report totals and Jalali filters.
- Mobile workflow.
- Migration only after test environment and reviewed preflight.
