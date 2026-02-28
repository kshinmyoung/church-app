"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { TopNav } from "@/components/TopNav";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { ensureProfileForUser } from "@/lib/ensureProfile";
import { Loader2, Heart, Send } from "lucide-react";

interface Prayer {
  id: string;
  student_name: string;
  content: string;
  is_public: boolean;
  created_at: string;
}

export default function PrayerPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const currentStudent = user ? { id: user.id, name: user.name } : null;
  const [publicPrayers, setPublicPrayers] = useState<Prayer[]>([]);
  const [content, setContent] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    supabase
      .from("prayers")
      .select("id, student_name, content, is_public, created_at")
      .eq("is_public", true)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setLoading(false);
        if (data) setPublicPrayers(data as Prayer[]);
      });
  }, [user, authLoading, router]);

  async function handleSave() {
    if (!content.trim()) return;

    const { data: authData } = await supabase.auth.getUser();
    const profileResult = await ensureProfileForUser(supabase, {
      authUserId: authData?.user?.id ?? undefined,
      authUserEmail: authData?.user?.email ?? undefined,
      contextUserId: user?.id ?? undefined,
      contextUserName: user?.name ?? undefined,
    });

    if (!profileResult) {
      alert("로그인이 필요합니다.");
      router.replace("/login");
      return;
    }

    setSaving(true);

    // id 필드 없음. 오직 4개 필드만 전송 → DB가 gen_random_uuid()로 새 id 부여 (409 방지)
    const { error } = await supabase.from("prayers").insert({
      student_id: profileResult.id,
      student_name: profileResult.name,
      content: content.trim(),
      is_public: isPublic,
    });
    setSaving(false);

    if (error) {
      alert("저장 실패: " + error.message);
      return;
    }

    setContent("");
    setToastMessage("기도제목이 등록되었습니다");
    setTimeout(() => setToastMessage(null), 2500);

    // 목록 새로고침: DB에서 공개 기도제목 다시 조회
    const { data } = await supabase
      .from("prayers")
      .select("id, student_name, content, is_public, created_at")
      .eq("is_public", true)
      .order("created_at", { ascending: false });
    if (data) setPublicPrayers(data as Prayer[]);
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#fdf8f3]">
      {toastMessage && (
        <div className="fixed left-1/2 top-6 z-50 -translate-x-1/2 rounded-2xl bg-rose-600 px-6 py-3 text-sm font-medium text-white shadow-lg">
          {toastMessage}
        </div>
      )}
      <TopNav title="기도제목 나누기" />

      <main className="flex-1 px-5 py-6 pb-8">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <Loader2 className="size-10 animate-spin text-rose-500" />
            <p className="mt-4 text-sm text-amber-800/70">불러오는 중...</p>
          </div>
        ) : (
          <div className="mx-auto max-w-md space-y-8">
            <section className="rounded-2xl border border-rose-100 bg-white/90 p-6 shadow-sm">
              <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-rose-900/90">
                <Heart className="size-5 text-rose-500" />
                기도제목 작성
              </h2>
              {currentStudent && <p className="mb-3 text-sm text-rose-700/80">작성자: {currentStudent.name}</p>}
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="기도제목을 입력하세요"
                rows={4}
                className="w-full rounded-2xl border border-rose-200 bg-rose-50/30 px-4 py-3 text-sm text-rose-900/90 placeholder-rose-400 focus:border-rose-300 focus:outline-none focus:ring-2 focus:ring-rose-200/50"
              />
              <label className="mt-4 flex cursor-pointer items-center gap-2">
                <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} className="size-4 rounded border-rose-300 text-rose-500" />
                <span className="text-sm text-rose-800/80">공개 (친구들도 볼 수 있어요)</span>
              </label>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving || !content.trim() || !currentStudent}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-rose-500 py-3 text-sm font-semibold text-white shadow-sm hover:bg-rose-600 disabled:opacity-50"
              >
                <Send className="size-4" />
                {saving ? "저장 중…" : "저장"}
              </button>
            </section>

            <section className="rounded-2xl border border-rose-100 bg-white/90 p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-semibold text-rose-900/90">친구들 기도제목 (공개)</h2>
              {publicPrayers.length === 0 ? (
                <p className="py-6 text-center text-sm text-rose-800/60">아직 공개된 기도제목이 없어요.</p>
              ) : (
                <ul className="space-y-4">
                  {publicPrayers.map((p) => (
                    <li key={p.id} className="rounded-2xl border border-rose-100 bg-gradient-to-br from-rose-50/80 to-pink-50/60 p-5 shadow-sm">
                      <p className="whitespace-pre-wrap text-sm text-rose-900/90 leading-relaxed">{p.content}</p>
                      <p className="mt-3 text-xs text-rose-700/70">{p.student_name} · {p.created_at}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
