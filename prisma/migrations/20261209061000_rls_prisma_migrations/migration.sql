-- Prisma 마이그레이션 기록 테이블도 Supabase Data API 로 노출되지 않도록 RLS 활성화 (정책 없음 = API 접근 거부)
DO $$
BEGIN
  IF to_regclass('_prisma_migrations') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE "_prisma_migrations" ENABLE ROW LEVEL SECURITY';
  END IF;
END $$;
