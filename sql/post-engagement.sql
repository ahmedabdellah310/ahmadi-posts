-- منشورات الأحمدي — تفاعل المنشورات: إعجابات + تعليقات (مشروع Supabase nusus)
-- الصق هذا الملف كاملاً في Supabase Dashboard > SQL Editor ثم اضغط Run.
-- يعتمد على جدول alahmady_posts الموجود (schema.sql) — لازم يتنفذ schema.sql أولاً.
-- القراءة عامة للجميع؛ الإدخال العام مسموح للايكات والتعليقات فقط؛
-- الحذف والتعديل والتثبيت للسيرفر فقط عبر SUPABASE_SERVICE_KEY
-- (لا توجد سياسات update/delete لغير service key — الأدمن يدير التعليقات من /api/admin-engage).

-- ============ جدول الإعجابات ============
create table if not exists public.post_likes (
  id bigint generated always as identity primary key,
  post_id bigint not null references public.alahmady_posts (id) on delete cascade,
  device_id text not null,
  created_at timestamptz not null default now(),
  unique (post_id, device_id)
);

create index if not exists post_likes_post_id_idx
  on public.post_likes (post_id);

alter table public.post_likes enable row level security;

-- القراءة عامة: أي زائر يشوف عدد الإعجابات.
drop policy if exists "post_likes_public_read" on public.post_likes;
create policy "post_likes_public_read"
  on public.post_likes for select using (true);

-- الإدخال عام: أي زائر يعمل إعجاب (القيْد الفريد يمنع إعجابين من نفس الجهاز لنفس المنشور).
drop policy if exists "post_likes_public_insert" on public.post_likes;
create policy "post_likes_public_insert"
  on public.post_likes for insert with check (true);

-- لا سياسات update/delete: إلغاء الإعجاب يتم من السيرفر فقط عبر /api/engage
-- بمفتاح service_role (يتجاوز RLS).

-- ============ جدول التعليقات ============
create table if not exists public.post_comments (
  id bigint generated always as identity primary key,
  post_id bigint not null references public.alahmady_posts (id) on delete cascade,
  author_name text not null default 'زائر',
  body text not null,
  device_id text not null,
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists post_comments_post_id_idx
  on public.post_comments (post_id);

alter table public.post_comments enable row level security;

-- القراءة عامة: أي زائر يشوف التعليقات.
drop policy if exists "post_comments_public_read" on public.post_comments;
create policy "post_comments_public_read"
  on public.post_comments for select using (true);

-- الإدخال عام: أي زائر يكتب تعليقاً.
drop policy if exists "post_comments_public_insert" on public.post_comments;
create policy "post_comments_public_insert"
  on public.post_comments for insert with check (true);

-- لا سياسات update/delete: التثبيت وإلغاء التثبيت والحذف للأدمن فقط،
-- من السيرفر عبر /api/admin-engage بمفتاح service_role (يتجاوز RLS).
