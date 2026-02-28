import type { SupabaseClient } from "@supabase/supabase-js";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUUID(value: unknown): value is string {
  return typeof value === "string" && UUID_REGEX.test(value.trim());
}

export interface EnsureProfileInput {
  /** Supabase Auth user id (from auth.getUser()) */
  authUserId?: string | null;
  /** Auth user email (for name/login_id fallback) */
  authUserEmail?: string | null;
  /** Current session user id (e.g. AuthContext user.id from profiles login) */
  contextUserId?: string | null;
  /** Current session user name */
  contextUserName?: string | null;
}

export interface EnsureProfileResult {
  id: string;
  name: string;
  created: boolean;
}

/**
 * 프로필이 없으면 자동 생성 후, 항상 profiles에 있는 사용자 정보를 반환합니다.
 * 기도제목·신앙체크리스트 저장 전에 호출하여 FK 오류를 방지합니다.
 */
export async function ensureProfileForUser(
  supabase: SupabaseClient,
  input: EnsureProfileInput
): Promise<EnsureProfileResult | null> {
  const rawUserId = input.authUserId ?? input.contextUserId;
  if (rawUserId == null || rawUserId === "") return null;

  const candidateId = String(rawUserId).trim();
  if (!isValidUUID(candidateId)) return null;

  const { data: profile, error: fetchError } = await supabase
    .from("profiles")
    .select("id, name")
    .eq("id", candidateId)
    .maybeSingle();

  if (!fetchError && profile) {
    return { id: profile.id, name: profile.name ?? "", created: false };
  }

  // 프로필 없음 → 자동 생성 (id, name, role, department, login_id)
  const name =
    (input.contextUserName && input.contextUserName.trim()) ||
    (input.authUserEmail ? input.authUserEmail.split("@")[0].trim() : null) ||
    "무명";
  const loginId =
    input.authUserEmail?.trim() || `user_${candidateId.slice(0, 8)}`;

  const { error: insertError } = await supabase.from("profiles").insert({
    id: candidateId,
    name: name || "무명",
    role: "student",
    department: "",
    login_id: loginId,
  });

  if (insertError) {
    return null;
  }

  return { id: candidateId, name: name || "무명", created: true };
}
