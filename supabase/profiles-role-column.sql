-- 관리자 로그인을 위해 profiles 테이블에 role 컬럼 추가
-- Supabase SQL Editor에서 실행하세요.

ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'student';

-- 관리자로 지정할 프로필만 'admin'으로 업데이트 (예: 특정 id 또는 login_id)
-- UPDATE public.profiles SET role = 'admin' WHERE login_id = 'admin';
