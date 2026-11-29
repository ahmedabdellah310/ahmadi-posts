-- منشورات الأحمدي — جدول alahmady_posts (مشروع Supabase nusus)
-- الصق هذا الملف كاملاً في Supabase Dashboard > SQL Editor ثم اضغط Run.
-- القراءة عامة للجميع؛ الكتابة (إدخال/تعديل/حذف) للسيرفر فقط عبر SUPABASE_SERVICE_KEY
-- (لا توجد سياسات كتابة لغير service key — النشر المفتوح للعامة ممنوع).

create table if not exists public.alahmady_posts (
  id bigint generated always as identity primary key,
  title text not null,
  body text not null default '',
  media_url text,
  media_type text not null default 'none'
    check (media_type in ('none', 'image', 'audio', 'video')),
  created_at timestamptz not null default now()
);

create index if not exists alahmady_posts_created_at_idx
  on public.alahmady_posts (created_at desc);

alter table public.alahmady_posts enable row level security;

drop policy if exists "alahmady_posts_public_read" on public.alahmady_posts;
create policy "alahmady_posts_public_read"
  on public.alahmady_posts for select using (true);

-- لا سياسات insert/update/delete: أي كتابة بمفتاح anon تُرفض،
-- والسيرفر (Vercel) يكتب بمفتاح service_role فيتجاوز RLS.
