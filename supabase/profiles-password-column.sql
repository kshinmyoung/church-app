-- profiles 테이블에 password 컬럼이 없을 경우 아래 SQL을 Supabase SQL Editor에서 실행하세요.
-- (이미 있으면 "column already exists" 오류가 나므로 무시하거나, 먼저 확인 후 실행)

ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS password text;

-- 참고: 현재 앱은 로그인 대조용으로 평문 저장합니다. 보안이 필요하면 나중에 bcrypt 등으로 해시 저장 후 로그인 시 비교하도록 변경할 수 있습니다.
