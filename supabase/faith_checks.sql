-- 신앙 체크리스트용 faith_checks 테이블
-- Supabase SQL Editor에서 실행하세요.
-- Upsert: (student_id, check_date)가 같으면 기존 행의 체크 값만 업데이트됩니다.

CREATE TABLE IF NOT EXISTS public.faith_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  check_date date NOT NULL,
  bible_read boolean NOT NULL DEFAULT false,
  prayer boolean NOT NULL DEFAULT false,
  evangelism boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(student_id, check_date)
);

-- ON CONFLICT 에러가 나면: 테이블에 위 UNIQUE 제약이 없을 수 있습니다. 아래로 추가하세요.
-- ALTER TABLE public.faith_checks ADD CONSTRAINT faith_checks_student_date_uniq UNIQUE (student_id, check_date);

-- RLS (Row Level Security) 예시: 본인만 자신의 체크 조회/수정
-- ALTER TABLE public.faith_checks ENABLE ROW LEVEL SECURITY;
-- CREATE POLICY "Users can manage own checks" ON public.faith_checks
--   FOR ALL USING (auth.uid() = student_id);

-- updated_at 자동 갱신 (선택)
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS faith_checks_updated_at ON public.faith_checks;
CREATE TRIGGER faith_checks_updated_at
  BEFORE UPDATE ON public.faith_checks
  FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();
