import { createClient, SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

if (typeof window !== "undefined") {
  if (!supabaseUrl || !supabaseAnonKey) {
    console.error("[Supabase] 환경 변수가 비어 있습니다.", {
      hasUrl: !!supabaseUrl,
      hasKey: !!supabaseAnonKey,
      tip: "Next.js는 프로젝트 루트(package.json 있는 폴더)의 .env.local 만 로드합니다. app/.env.local 이 아니라 루트에 .env.local 을 두고 dev 서버를 재시작하세요.",
    });
  }
}

function getSupabaseClient(): SupabaseClient {
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Supabase URL/Key가 없습니다. 프로젝트 루트에 .env.local 파일을 두고 NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY 를 설정한 뒤 dev 서버를 재시작하세요. (app/.env.local 은 로드되지 않습니다.)"
    );
  }
  return createClient(supabaseUrl, supabaseAnonKey);
}

export const supabase = getSupabaseClient();
