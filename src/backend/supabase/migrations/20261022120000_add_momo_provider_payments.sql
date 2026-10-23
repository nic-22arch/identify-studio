-- Add support for provider-verified MTN MoMo payments.
-- Existing manual payment records remain manual.

alter table public.assessment_payments
    add column if not exists payment_origin text not null default 'manual',
    add column if not exists currency text not null default 'GHS',
    add column if not exists provider_reference uuid,
    add column if not exists external_id text;

alter table public.assessment_payments
    add constraint assessment_payments_origin_check
    check (payment_origin in ('manual', 'mtn_api'));

alter table public.assessment_payments
    add constraint assessment_payments_currency_check
    check (currency ~ '^[A-Z]{3}$');

create unique index if not exists assessment_payments_provider_reference_unique
    on public.assessment_payments (provider_reference)
    where provider_reference is not null;

create unique index if not exists assessment_payments_external_id_unique
    on public.assessment_payments (external_id)
    where external_id is not null;
