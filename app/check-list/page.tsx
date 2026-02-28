"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { TopNav } from "@/components/TopNav";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { ensureProfileForUser } from "@/lib/ensureProfile";
import { Loader2, Check } from "lucide-react";

const DAYS = ["월요일", "화요일", "수요일", "목요일", "금요일", "토요일"] as const;
const ITEMS = [
  { key: "bible_read", label: "성경읽기", color: "yellow", msg: ["잘했어!", "귀하다!", "축복해요!"] },
  { key: "prayer", label: "기도", color: "pink", msg: ["귀하다!", "잘했어!", "주님께 드려요!"] },
  { key: "evangelism", label: "전도", color: "green", msg: ["잘했어!", "귀하다!", "복음이에요!"] },
] as const;

type DayKey = (typeof DAYS)[number];
type ItemKey = (typeof ITEMS)[number]["key"];

const ENCOURAGE_MSGS = ["잘했어!", "귀하다!", "축복해요!", "사랑해요!"];

export default function CheckListPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const [effectiveStudentId, setEffectiveStudentId] = useState<string | null>(null);
  const [checks, setChecks] = useState<Record<string, Record<ItemKey, boolean>>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [encourage, setEncourage] = useState<{ key: string; msg: string } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    (async () => {
      const { data: authData } = await supabase.auth.getUser();
      const profile = await ensureProfileForUser(supabase, {
        authUserId: authData?.user?.id ?? undefined,
        authUserEmail: authData?.user?.email ?? undefined,
        contextUserId: user.id,
        contextUserName: user.name ?? undefined,
      });
      if (!profile) {
        router.replace("/login");
        return;
      }
      setEffectiveStudentId(profile.id);
    })();
  }, [user, authLoading, router]);

  const studentId = effectiveStudentId;

  useEffect(() => {
    if (!studentId) return;
    const now = new Date();
    const mon = new Date(now);
    mon.setDate(now.getDate() - (now.getDay() === 0 ? 6 : now.getDay() - 1));
    const sat = new Date(mon);
    sat.setDate(mon.getDate() + 5);
    const startStr = mon.toISOString().slice(0, 10);
    const endStr = sat.toISOString().slice(0, 10);

    supabase
      .from("faith_checks")
      .select("check_date, bible_read, prayer, evangelism")
      .eq("student_id", studentId)
      .gte("check_date", startStr)
      .lte("check_date", endStr)
      .then(({ data }) => {
        setLoading(false);
        if (!data?.length) return;
        const dayOrder: DayKey[] = ["월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];
        const byDay: Record<string, Record<ItemKey, boolean>> = {};
        data.forEach((row) => {
          const d = new Date(row.check_date + "Z");
          const dayIdx = d.getDay() === 0 ? 5 : d.getDay() - 1;
          if (dayIdx < 0 || dayIdx > 5) return;
          const dayKey = dayOrder[dayIdx];
          byDay[dayKey] = {
            bible_read: row.bible_read ?? false,
            prayer: row.prayer ?? false,
            evangelism: row.evangelism ?? false,
          };
        });
        setChecks((prev) => ({ ...prev, ...byDay }));
      });
  }, [studentId]);

  function getDateForDay(dayIndex: number): string {
    const now = new Date();
    const mon = new Date(now);
    mon.setDate(now.getDate() - (now.getDay() === 0 ? 6 : now.getDay() - 1));
    const d = new Date(mon);
    d.setDate(mon.getDate() + dayIndex);
    return d.toISOString().slice(0, 10);
  }

  async function toggle(dayIndex: number, itemKey: ItemKey) {
    const currentUserId = studentId;
    if (!currentUserId) return;
    const dateStr = getDateForDay(dayIndex);
    const dayKey = DAYS[dayIndex];
    const current = checks[dayKey] ?? { bible_read: false, prayer: false, evangelism: false };
    const next = !current[itemKey];
    const nextRow = { ...current, [itemKey]: next };

    setChecks((prev) => ({
      ...prev,
      [dayKey]: nextRow,
    }));

    if (next) {
      const item = ITEMS.find((i) => i.key === itemKey);
      const msg = item ? item.msg[Math.floor(Math.random() * item.msg.length)] : ENCOURAGE_MSGS[Math.floor(Math.random() * ENCOURAGE_MSGS.length)];
      setEncourage({ key: `${dayKey}-${itemKey}`, msg });
      setTimeout(() => setEncourage(null), 1600);
    }

    setSaving(`${dayKey}-${itemKey}`);
    const { error } = await supabase
      .from("faith_checks")
      .upsert(
        {
          student_id: currentUserId,
          check_date: dateStr,
          bible_read: nextRow.bible_read,
          prayer: nextRow.prayer,
          evangelism: nextRow.evangelism,
        },
        { onConflict: "student_id,check_date" }
      );
    setSaving(null);
    if (error) {
      alert("저장 실패: " + error.message);
      return;
    }
    setToastMessage("저장되었습니다");
    setTimeout(() => setToastMessage(null), 2500);
  }

  function getItemStyles(item: (typeof ITEMS)[number], checked: boolean) {
    const base = "rounded-2xl border-2 px-4 py-3 text-left transition ";
    if (item.color === "yellow") {
      return base + (checked
        ? "border-amber-300 bg-amber-50/90 text-amber-900 shadow-sm"
        : "border-amber-100 bg-yellow-50/60 text-amber-900/80 hover:border-amber-200 hover:bg-amber-50/70");
    }
    if (item.color === "pink") {
      return base + (checked
        ? "border-pink-300 bg-pink-50/90 text-pink-900 shadow-sm"
        : "border-pink-100 bg-pink-50/50 text-pink-900/80 hover:border-pink-200 hover:bg-pink-50/70");
    }
    return base + (checked
      ? "border-emerald-300 bg-emerald-50/90 text-emerald-900 shadow-sm"
      : "border-emerald-100 bg-emerald-50/50 text-emerald-900/80 hover:border-emerald-200 hover:bg-emerald-50/70");
  }

  function getCheckboxStyles(item: (typeof ITEMS)[number], checked: boolean) {
    const base = "flex size-9 shrink-0 items-center justify-center rounded-xl transition ";
    if (item.color === "yellow") {
      return base + (checked ? "bg-amber-400 text-white shadow" : "bg-amber-100/80 text-amber-600/50");
    }
    if (item.color === "pink") {
      return base + (checked ? "bg-pink-400 text-white shadow" : "bg-pink-100/80 text-pink-600/50");
    }
    return base + (checked ? "bg-emerald-400 text-white shadow" : "bg-emerald-100/80 text-emerald-600/50");
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-[#fdf8f3]">
        <TopNav title="신앙 체크리스트" />
        <div className="flex flex-1 flex-col items-center justify-center py-16">
          <Loader2 className="size-10 animate-spin text-amber-400" />
          <p className="mt-4 text-sm text-amber-800/70">불러오는 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#fdf8f3]">
      {toastMessage && (
        <div className="fixed left-1/2 top-6 z-50 -translate-x-1/2 rounded-2xl bg-amber-500 px-6 py-3 text-sm font-medium text-white shadow-lg">
          {toastMessage}
        </div>
      )}
      <TopNav title="신앙 체크리스트" />

      <main className="relative flex-1 px-5 py-6 pb-8">
        <p className="mb-6 text-center text-lg font-medium text-amber-900/90">
          오늘도 주님과 함께 한 걸음!
        </p>

        {/* 격려 문구 작은 애니메이션 */}
        {encourage && (
          <div
            key={encourage.key}
            className="fixed left-1/2 top-1/2 z-30 -translate-x-1/2 -translate-y-1/2 animate-bounce rounded-2xl border border-amber-200 bg-amber-50 px-6 py-3 text-lg font-semibold text-amber-800 shadow-lg"
          >
            {encourage.msg}
          </div>
        )}

        <div className="mx-auto max-w-md space-y-5">
          {DAYS.map((day, dayIndex) => (
            <div
              key={day}
              className="rounded-2xl border border-amber-100 bg-white/90 p-5 shadow-sm"
            >
              <h3 className="mb-4 font-semibold text-amber-900/90">{day}</h3>
              <ul className="space-y-3">
                {ITEMS.map((item) => {
                  const checked = checks[day]?.[item.key] ?? false;
                  const key = `${day}-${item.key}`;
                  return (
                    <li key={key}>
                      <button
                        type="button"
                        onClick={() => toggle(dayIndex, item.key)}
                        disabled={!!saving}
                        className={`flex w-full items-center gap-4 ${getItemStyles(item, checked)}`}
                      >
                        <span className={getCheckboxStyles(item, checked)}>
                          {checked && <Check className="size-5" strokeWidth={2.5} />}
                        </span>
                        <span className="font-medium">{item.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
