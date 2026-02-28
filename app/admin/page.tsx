"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

type TabId = "students" | "bulletin" | "bible" | "stats"; // "prayer" 기도제목 탭 숨김 (복구 시 추가)

interface Student {
  id: string;
  name: string;
  department: string;
  loginId: string;
  password?: string;
}

interface BulletinRow {
  id: string;
  left: string;
  middle: string;
  right: string;
}

const DEFAULT_BULLETIN_LEFT = [
  "찬양",
  "기도",
  "말씀읽기",
  "설교",
  "봉헌",
  "축도",
];

interface PrayerItem {
  id: string;
  student_name: string;
  content: string;
  is_public: boolean;
  created_at: string;
}

function nextId(): string {
  return Math.random().toString(36).slice(2, 11);
}

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<TabId>("students");

  // 1. 학생 관리
  const [students, setStudents] = useState<Student[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formStudent, setFormStudent] = useState<Partial<Student>>({});
  const [showAddForm, setShowAddForm] = useState(false);
  const [studentsLoading, setStudentsLoading] = useState(true);
  const [studentsError, setStudentsError] = useState<string | null>(null);
  const [studentActionLoading, setStudentActionLoading] = useState(false);

  // 2. 주보 관리
  const [bulletinRows, setBulletinRows] = useState<BulletinRow[]>(
    DEFAULT_BULLETIN_LEFT.map((left) => ({
      id: nextId(),
      left,
      middle: "",
      right: "",
    }))
  );
  const [bulletinLoading, setBulletinLoading] = useState(false);
  const [bulletinSaveLoading, setBulletinSaveLoading] = useState(false);

  // 3. 바이블 스터디
  const [bibleStudy, setBibleStudy] = useState({
    title: "",
    preview: "",
    verse: "",
    deepLook: "",
    shareQuestion: "",
  });
  const [studentDeepLook, setStudentDeepLook] = useState("");
  const [studentShareAnswer, setStudentShareAnswer] = useState("");
  const [bibleStudyLoading, setBibleStudyLoading] = useState(false);
  const [bibleStudySaveLoading, setBibleStudySaveLoading] = useState(false);

  // 4. 기도제목
  const [prayerList, setPrayerList] = useState<PrayerItem[]>([]);
  const [prayerLoading, setPrayerLoading] = useState(true);

  // 5. 신앙 통계
  const [statsRows, setStatsRows] = useState<{ studentId: string; name: string; bible_read: number; prayer: number; evangelism: number }[]>([]);
  const [statsDetail, setStatsDetail] = useState<{ check_date: string; bible_read: boolean; prayer: boolean; evangelism: boolean }[]>([]);
  const [statsLoading, setStatsLoading] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  const router = useRouter();
  const { user, logout, isLoading: authLoading } = useAuth();

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/");
      return;
    }
    if (user.role !== "admin") {
      router.replace("/main");
      return;
    }
  }, [user, authLoading, router]);

  const tabs: { id: TabId; label: string }[] = [
    { id: "students", label: "학생 관리" },
    { id: "bulletin", label: "주보 관리" },
    { id: "bible", label: "바이블 스터디" },
    // { id: "prayer", label: "기도제목 확인" }, // 숨김
    { id: "stats", label: "신앙 통계" },
  ];

  // ---------- 학생 관리: Supabase profiles (Auth 미사용, 직접 insert) ----------
  const fetchStudents = useCallback(async () => {
    setStudentsLoading(true);
    setStudentsError(null);
    const { data, error } = await supabase
      .from("profiles")
      .select("id, name, department, login_id")
      .order("created_at", { ascending: false });
    if (error) {
      setStudentsError(error.message);
      setStudents([]);
    } else {
      setStudents(
        (data ?? []).map((r) => ({
          id: r.id,
          name: r.name ?? "",
          department: r.department ?? "",
          loginId: r.login_id ?? "",
        }))
      );
    }
    setStudentsLoading(false);
  }, []);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  async function handleSaveStudent() {
    if (!formStudent.name || !formStudent.loginId) return;
    if (editingId) {
      setStudentActionLoading(true);
      const updatePayload: { name: string; department: string; login_id: string; password?: string } = {
        name: formStudent.name,
        department: formStudent.department ?? "",
        login_id: formStudent.loginId ?? "",
      };
      if (formStudent.password && formStudent.password.trim() !== "") {
        updatePayload.password = formStudent.password;
      }
      const { error } = await supabase
        .from("profiles")
        .update(updatePayload)
        .eq("id", editingId);
      setStudentActionLoading(false);
      if (error) {
        setStudentsError(error.message);
        return;
      }
      setEditingId(null);
      setFormStudent({});
      fetchStudents();
      return;
    }
    if (!formStudent.password) return;
    setStudentActionLoading(true);
    setStudentsError(null);
    const { error } = await supabase.from("profiles").insert({
      login_id: formStudent.loginId,
      name: formStudent.name,
      department: formStudent.department ?? "",
      password: formStudent.password,
    });
    setStudentActionLoading(false);
    if (error) {
      setStudentsError(error.message);
      return;
    }
    setFormStudent({});
    setShowAddForm(false);
    fetchStudents();
  }

  function handleEditStudent(s: Student) {
    setEditingId(s.id);
    setFormStudent({ ...s });
    setShowAddForm(false);
  }

  async function handleDeleteStudent(id: string) {
    setStudentActionLoading(true);
    const { error } = await supabase.from("profiles").delete().eq("id", id);
    setStudentActionLoading(false);
    if (error) {
      setStudentsError(error.message);
      return;
    }
    if (editingId === id) setEditingId(null);
    fetchStudents();
  }

  // ---------- 주보 관리: Supabase bulletins ----------
  useEffect(() => {
    if (activeTab !== "bulletin") return;
    setBulletinLoading(true);
    supabase
      .from("bulletins")
      .select("content")
      .order("created_at", { ascending: false })
      .limit(1)
      .single()
      .then(({ data, error }) => {
        setBulletinLoading(false);
        if (!error && data?.content && Array.isArray(data.content)) {
          setBulletinRows(
            data.content.map((row: { left?: string; middle?: string; right?: string }) => ({
              id: nextId(),
              left: row.left ?? "",
              middle: row.middle ?? "",
              right: row.right ?? "",
            }))
          );
        }
      });
  }, [activeTab]);

  async function handleSaveBulletin() {
    setBulletinSaveLoading(true);
    const content = bulletinRows.map((r) => ({ left: r.left, middle: r.middle, right: r.right }));
    const { error } = await supabase.from("bulletins").insert({ content });
    setBulletinSaveLoading(false);
    if (error) alert("주보 저장 실패: " + error.message);
  }

  // ---------- 바이블 스터디: Supabase bible_studies (title, preview_text, verse, deep_study, questions) ----------
  useEffect(() => {
    if (activeTab !== "bible") return;
    setBibleStudyLoading(true);
    supabase
      .from("bible_studies")
      .select("title, preview_text, verse, deep_study, questions")
      .order("created_at", { ascending: false })
      .limit(1)
      .single()
      .then(({ data, error }) => {
        setBibleStudyLoading(false);
        if (!error && data) {
          setBibleStudy({
            title: data.title ?? "",
            preview: data.preview_text ?? "",
            verse: data.verse ?? "",
            deepLook: data.deep_study ?? "",
            shareQuestion: data.questions ?? "",
          });
        }
      });
  }, [activeTab]);

  async function handleSaveBibleStudy() {
    const { title, preview, verse, deepLook, shareQuestion } = bibleStudy;
    const trimmed = {
      title: title.trim(),
      preview: preview.trim(),
      verse: verse.trim(),
      deepLook: deepLook.trim(),
      shareQuestion: shareQuestion.trim(),
    };
    if (!trimmed.title || !trimmed.preview || !trimmed.verse || !trimmed.deepLook || !trimmed.shareQuestion) {
      alert("제목, 요약글, 성경구절, 깊이보기, 나눔질문을 모두 입력해 주세요.");
      return;
    }
    setBibleStudySaveLoading(true);
    const { error } = await supabase.from("bible_studies").insert({
      title: trimmed.title,
      preview_text: trimmed.preview,
      verse: trimmed.verse,
      deep_study: trimmed.deepLook,
      questions: trimmed.shareQuestion,
    });
    setBibleStudySaveLoading(false);
    if (error) alert("바이블 스터디 저장 실패: " + error.message);
  }

  // ---------- 신앙 통계: faith_checks 이번 주 요약 ----------
  useEffect(() => {
    if (activeTab !== "stats") return;
    setStatsLoading(true);
    const now = new Date();
    const mon = new Date(now);
    mon.setDate(now.getDate() - (now.getDay() === 0 ? 6 : now.getDay() - 1));
    const sat = new Date(mon);
    sat.setDate(mon.getDate() + 5);
    const startStr = mon.toISOString().slice(0, 10);
    const endStr = sat.toISOString().slice(0, 10);

    supabase
      .from("faith_checks")
      .select("student_id, check_date, bible_read, prayer, evangelism")
      .gte("check_date", startStr)
      .lte("check_date", endStr)
      .then(({ data: checks }) => {
        if (!checks?.length) {
          setStatsRows([]);
          setStatsLoading(false);
          return;
        }
        supabase
          .from("profiles")
          .select("id, name")
          .then(({ data: profiles }) => {
            const names = new Map((profiles ?? []).map((p) => [p.id, p.name ?? ""]));
            const byStudent = new Map<string, { bible_read: number; prayer: number; evangelism: number }>();
            checks.forEach((r) => {
              const cur = byStudent.get(r.student_id) ?? { bible_read: 0, prayer: 0, evangelism: 0 };
              if (r.bible_read) cur.bible_read++;
              if (r.prayer) cur.prayer++;
              if (r.evangelism) cur.evangelism++;
              byStudent.set(r.student_id, cur);
            });
            setStatsRows(
              Array.from(byStudent.entries()).map(([studentId, counts]) => ({
                studentId,
                name: names.get(studentId) ?? "—",
                bible_read: counts.bible_read,
                prayer: counts.prayer,
                evangelism: counts.evangelism,
              }))
            );
            setStatsLoading(false);
          });
      });
  }, [activeTab]);

  async function loadStudentDetail(studentId: string) {
    setSelectedStudentId(studentId);
    const now = new Date();
    const mon = new Date(now);
    mon.setDate(now.getDate() - (now.getDay() === 0 ? 6 : now.getDay() - 1));
    const sat = new Date(mon);
    sat.setDate(mon.getDate() + 5);
    const startStr = mon.toISOString().slice(0, 10);
    const endStr = sat.toISOString().slice(0, 10);
    const { data } = await supabase
      .from("faith_checks")
      .select("check_date, bible_read, prayer, evangelism")
      .eq("student_id", studentId)
      .gte("check_date", startStr)
      .lte("check_date", endStr)
      .order("check_date");
    setStatsDetail((data ?? []) as { check_date: string; bible_read: boolean; prayer: boolean; evangelism: boolean }[]);
  }

  // ---------- 기도제목: Supabase prayers 실시간 ----------
  const fetchPrayers = useCallback(async () => {
    setPrayerLoading(true);
    const { data, error } = await supabase
      .from("prayers")
      .select("id, student_name, content, is_public, created_at")
      .order("created_at", { ascending: false });
    setPrayerLoading(false);
    if (error) {
      setPrayerList([]);
      return;
    }
    setPrayerList((data ?? []).map((r) => ({ ...r, is_public: r.is_public ?? false })));
  }, []);

  useEffect(() => {
    fetchPrayers();
    const channel = supabase
      .channel("prayers-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "prayers" },
        () => fetchPrayers()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchPrayers]);

  function handleMoveBulletin(index: number, dir: "up" | "down") {
    const next = [...bulletinRows];
    const target = dir === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setBulletinRows(next);
  }

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-100">
        <p className="text-zinc-500">확인 중…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-100">
      {/* 상단 헤더 */}
      <header className="sticky top-0 z-20 border-b border-amber-100 bg-white shadow-sm">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 py-4">
          <h1 className="text-xl font-bold text-zinc-800">종합 관리자</h1>
          <div className="flex items-center gap-2">
            <Link
              href="/main"
              className="rounded-2xl bg-amber-100 px-4 py-2 text-sm font-medium text-amber-800 hover:bg-amber-200"
            >
              홈으로
            </Link>
            <button
              type="button"
              onClick={async () => {
                await supabase.auth.signOut();
                logout();
                router.push("/");
              }}
              className="rounded-2xl border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100"
            >
              로그아웃
            </button>
          </div>
        </div>

        {/* 탭 메뉴 */}
        <div className="flex gap-1 overflow-x-auto px-2 pb-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`whitespace-nowrap rounded-2xl px-4 py-3 text-sm font-medium transition ${
                activeTab === tab.id
                  ? "bg-amber-500 text-white shadow"
                  : "bg-zinc-200 text-zinc-600 hover:bg-zinc-300"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-4 py-6">
        {/* 1. 학생 관리 */}
        {activeTab === "students" && (
          <section className="rounded-2xl bg-white p-6 shadow-sm">
            {studentsError && (
              <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                {studentsError}
              </div>
            )}
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-zinc-800">학생 관리</h2>
              <button
                onClick={() => {
                  setShowAddForm(true);
                  setEditingId(null);
                  setFormStudent({});
                }}
                className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-medium text-white hover:bg-amber-600"
              >
                + 학생 추가
              </button>
            </div>

            {showAddForm && (
              <div className="mb-6 rounded-xl border-2 border-amber-200 bg-amber-50/50 p-4">
                <h3 className="mb-3 font-medium text-zinc-700">새 학생 등록</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    placeholder="이름"
                    value={formStudent.name ?? ""}
                    onChange={(e) => setFormStudent((f) => ({ ...f, name: e.target.value }))}
                    className="rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                  />
                  <input
                    placeholder="소속 (예: 중등부, 고등부)"
                    value={formStudent.department ?? ""}
                    onChange={(e) => setFormStudent((f) => ({ ...f, department: e.target.value }))}
                    className="rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                  />
                  <input
                    placeholder="아이디"
                    value={formStudent.loginId ?? ""}
                    onChange={(e) => setFormStudent((f) => ({ ...f, loginId: e.target.value }))}
                    className="rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                  />
                  <input
                    placeholder="비밀번호"
                    type="password"
                    value={formStudent.password ?? ""}
                    onChange={(e) => setFormStudent((f) => ({ ...f, password: e.target.value }))}
                    className="rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={handleSaveStudent}
                    disabled={studentActionLoading}
                    className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-white hover:bg-amber-600 disabled:opacity-60"
                  >
                    {studentActionLoading ? "저장 중…" : "저장"}
                  </button>
                  <button
                    onClick={() => setShowAddForm(false)}
                    className="rounded-lg bg-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-300"
                  >
                    취소
                  </button>
                </div>
              </div>
            )}

            {editingId && (
              <div className="mb-6 rounded-xl border-2 border-sky-200 bg-sky-50/50 p-4">
                <h3 className="mb-3 font-medium text-zinc-700">학생 수정</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    placeholder="이름"
                    value={formStudent.name ?? ""}
                    onChange={(e) => setFormStudent((f) => ({ ...f, name: e.target.value }))}
                    className="rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                  />
                  <input
                    placeholder="소속"
                    value={formStudent.department ?? ""}
                    onChange={(e) => setFormStudent((f) => ({ ...f, department: e.target.value }))}
                    className="rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                  />
                  <input
                    placeholder="아이디"
                    value={formStudent.loginId ?? ""}
                    onChange={(e) => setFormStudent((f) => ({ ...f, loginId: e.target.value }))}
                    className="rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                  />
                  <input
                    placeholder="비밀번호"
                    type="password"
                    value={formStudent.password ?? ""}
                    onChange={(e) => setFormStudent((f) => ({ ...f, password: e.target.value }))}
                    className="rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={handleSaveStudent}
                    disabled={studentActionLoading}
                    className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-white hover:bg-sky-600 disabled:opacity-60"
                  >
                    {studentActionLoading ? "저장 중…" : "수정 완료"}
                  </button>
                  <button
                    onClick={() => { setEditingId(null); setFormStudent({}); }}
                    className="rounded-lg bg-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-300"
                  >
                    취소
                  </button>
                </div>
              </div>
            )}

            {studentsLoading ? (
              <p className="py-6 text-center text-sm text-zinc-500">학생 목록 불러오는 중…</p>
            ) : (
            <div className="overflow-x-auto rounded-xl border border-zinc-200">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-50">
                    <th className="px-4 py-3 font-semibold text-zinc-700">이름</th>
                    <th className="px-4 py-3 font-semibold text-zinc-700">소속</th>
                    <th className="px-4 py-3 font-semibold text-zinc-700">아이디</th>
                    <th className="px-4 py-3 font-semibold text-zinc-700">비밀번호</th>
                    <th className="px-4 py-3 font-semibold text-zinc-700">관리</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s) => (
                    <tr key={s.id} className="border-b border-zinc-100 hover:bg-zinc-50">
                      <td className="px-4 py-3">{s.name}</td>
                      <td className="px-4 py-3">{s.department}</td>
                      <td className="px-4 py-3 font-mono text-zinc-600">{s.loginId}</td>
                      <td className="px-4 py-3 text-zinc-500">••••••</td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleEditStudent(s)}
                          className="mr-2 text-sky-600 hover:underline"
                        >
                          수정
                        </button>
                        <button
                          onClick={() => handleDeleteStudent(s.id)}
                          className="text-red-600 hover:underline"
                        >
                          삭제
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            )}
          </section>
        )}

        {/* 2. 주보 관리 */}
        {activeTab === "bulletin" && (
          <section className="rounded-2xl bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-zinc-800">주보 관리 (3단 구성)</h2>
            <p className="mb-4 text-sm text-zinc-500">왼쪽 항목 / 중간 내용 / 오른쪽 담당자. 행 추가·삭제 및 순서 변경 가능.</p>

            <div className="space-y-3">
              {bulletinRows.map((row, index) => (
                <div
                  key={row.id}
                  className="flex items-stretch gap-3 rounded-xl border border-zinc-200 bg-zinc-50/50 p-2"
                >
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleMoveBulletin(index, "up")}
                      disabled={index === 0}
                      className="rounded-lg bg-zinc-200 p-2 disabled:opacity-40"
                      aria-label="위로"
                    >
                      <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveBulletin(index, "down")}
                      disabled={index === bulletinRows.length - 1}
                      className="rounded-lg bg-zinc-200 p-2 disabled:opacity-40"
                      aria-label="아래로"
                    >
                      <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  </div>
                  <div className="grid min-w-0 flex-1 grid-cols-3 gap-3">
                    <input
                      value={row.left}
                      onChange={(e) =>
                        setBulletinRows((prev) =>
                          prev.map((r) => (r.id === row.id ? { ...r, left: e.target.value } : r))
                        )
                      }
                      className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-left"
                      placeholder="왼쪽 항목"
                    />
                    <input
                      value={row.middle}
                      onChange={(e) =>
                        setBulletinRows((prev) =>
                          prev.map((r) => (r.id === row.id ? { ...r, middle: e.target.value } : r))
                        )
                      }
                      className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-center text-sm font-medium"
                      placeholder="내용"
                    />
                    <input
                      value={row.right}
                      onChange={(e) =>
                        setBulletinRows((prev) =>
                          prev.map((r) => (r.id === row.id ? { ...r, right: e.target.value } : r))
                        )
                      }
                      className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-right text-sm"
                      placeholder="담당자"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setBulletinRows((prev) => prev.filter((r) => r.id !== row.id))}
                    className="rounded-lg bg-red-100 p-2 text-red-600 hover:bg-red-200"
                    aria-label="행 삭제"
                  >
                    <svg className="size-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() =>
                  setBulletinRows((prev) => [
                    ...prev,
                    { id: nextId(), left: "", middle: "", right: "" },
                  ])
                }
                className="rounded-xl border-2 border-dashed border-zinc-300 bg-zinc-50 px-4 py-3 text-sm font-medium text-zinc-600 hover:border-amber-400 hover:bg-amber-50"
              >
                + 행 추가
              </button>
              <button
                type="button"
                onClick={handleSaveBulletin}
                disabled={bulletinSaveLoading}
                className="rounded-xl bg-amber-500 px-6 py-3 text-sm font-medium text-white hover:bg-amber-600 disabled:opacity-60"
              >
                {bulletinSaveLoading ? "저장 중…" : "저장"}
              </button>
            </div>
            {bulletinLoading && (
              <p className="mt-3 text-sm text-zinc-500">주보 불러오는 중…</p>
            )}
          </section>
        )}

        {/* 3. 바이블 스터디 (TUNE IN) */}
        {activeTab === "bible" && (
          <section className="rounded-2xl bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-zinc-800">바이블 스터디 (TUNE IN) 설정</h2>

            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-zinc-600">제목</label>
                <input
                  value={bibleStudy.title}
                  onChange={(e) => setBibleStudy((b) => ({ ...b, title: e.target.value }))}
                  placeholder="스터디 제목"
                  className="w-full rounded-xl border border-zinc-300 px-4 py-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-zinc-600">미리보기 문구</label>
                <input
                  value={bibleStudy.preview}
                  onChange={(e) => setBibleStudy((b) => ({ ...b, preview: e.target.value }))}
                  placeholder="목록/카드에 보일 미리보기 문구"
                  className="w-full rounded-xl border border-zinc-300 px-4 py-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-zinc-600">성경구절</label>
                <textarea
                  value={bibleStudy.verse}
                  onChange={(e) => setBibleStudy((b) => ({ ...b, verse: e.target.value }))}
                  placeholder={"예: 요한복음 3:16\n16 하나님이 세상을 ...\n17 하나님이 ..."}
                  rows={5}
                  className="min-h-[120px] w-full resize-y rounded-xl border border-zinc-300 px-4 py-3 text-sm leading-relaxed"
                />
                <p className="mt-1 text-xs text-zinc-500">엔터(줄바꿈)가 그대로 저장·표시됩니다.</p>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-zinc-600">깊이보기 (관리자 입력)</label>
                <textarea
                  value={bibleStudy.deepLook}
                  onChange={(e) => setBibleStudy((b) => ({ ...b, deepLook: e.target.value }))}
                  placeholder="깊이보기 내용을 입력하세요"
                  rows={4}
                  className="w-full rounded-xl border border-zinc-300 px-4 py-3 text-sm"
                />
                <p className="mt-2 text-xs text-zinc-500">아래는 학생이 답변 작성 영역입니다.</p>
                <textarea
                  value={studentDeepLook}
                  onChange={(e) => setStudentDeepLook(e.target.value)}
                  placeholder="학생 답변 작성 (깊이보기)"
                  rows={3}
                  className="mt-2 w-full rounded-xl border-2 border-dashed border-amber-200 bg-amber-50/50 px-4 py-3 text-sm placeholder-zinc-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-zinc-600">나눔질문 (관리자 입력)</label>
                <textarea
                  value={bibleStudy.shareQuestion}
                  onChange={(e) => setBibleStudy((b) => ({ ...b, shareQuestion: e.target.value }))}
                  placeholder="나눔 질문을 입력하세요"
                  rows={3}
                  className="w-full rounded-xl border border-zinc-300 px-4 py-3 text-sm"
                />
                <p className="mt-2 text-xs text-zinc-500">아래는 학생이 답변 작성 영역입니다.</p>
                <textarea
                  value={studentShareAnswer}
                  onChange={(e) => setStudentShareAnswer(e.target.value)}
                  placeholder="학생 답변 작성 (나눔질문)"
                  rows={3}
                  className="mt-2 w-full rounded-xl border-2 border-dashed border-amber-200 bg-amber-50/50 px-4 py-3 text-sm placeholder-zinc-400"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleSaveBibleStudy}
              disabled={bibleStudySaveLoading}
              className="mt-6 rounded-xl bg-amber-500 px-6 py-3 text-sm font-medium text-white hover:bg-amber-600 disabled:opacity-60"
            >
              {bibleStudySaveLoading ? "저장 중…" : "저장"}
            </button>
            {bibleStudyLoading && (
              <p className="mt-3 text-sm text-zinc-500">바이블 스터디 불러오는 중…</p>
            )}
          </section>
        )}

        {/* 5. 신앙 통계 */}
        {activeTab === "stats" && (
          <section className="rounded-2xl bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-zinc-800">신앙 통계 (이번 주)</h2>
            {statsLoading ? (
              <p className="py-6 text-center text-sm text-zinc-500">불러오는 중…</p>
            ) : (
              <>
                <div className="overflow-x-auto rounded-2xl border border-zinc-200">
                  <table className="w-full min-w-[400px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-zinc-200 bg-amber-50/50">
                        <th className="px-4 py-3 font-semibold text-zinc-700">학생</th>
                        <th className="px-4 py-3 font-semibold text-zinc-700">성경읽기</th>
                        <th className="px-4 py-3 font-semibold text-zinc-700">기도</th>
                        <th className="px-4 py-3 font-semibold text-zinc-700">전도</th>
                      </tr>
                    </thead>
                    <tbody>
                      {statsRows.map((r) => (
                        <tr
                          key={r.studentId}
                          className="cursor-pointer border-b border-zinc-100 hover:bg-amber-50/30"
                          onClick={() => loadStudentDetail(r.studentId)}
                        >
                          <td className="px-4 py-3 font-medium text-amber-800 underline decoration-amber-200">{r.name}</td>
                          <td className="px-4 py-3 text-zinc-600">{r.bible_read}회</td>
                          <td className="px-4 py-3 text-zinc-600">{r.prayer}회</td>
                          <td className="px-4 py-3 text-zinc-600">{r.evangelism}회</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {statsRows.length === 0 && !statsLoading && (
                  <p className="py-8 text-center text-sm text-zinc-500">이번 주 체크 기록이 없습니다.</p>
                )}
                {selectedStudentId && (
                  <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/30 p-4">
                    <h3 className="mb-3 font-semibold text-zinc-800">
                      요일별 상세 · {statsRows.find((r) => r.studentId === selectedStudentId)?.name ?? ""}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSelectedStudentId(null)}
                      className="mb-3 text-sm text-zinc-500 underline"
                    >
                      닫기
                    </button>
                    <ul className="space-y-2 text-sm">
                      {statsDetail.map((d) => (
                        <li key={d.check_date} className="flex items-center gap-3 rounded-xl bg-white px-3 py-2">
                          <span className="font-medium text-zinc-700">{d.check_date}</span>
                          <span className={d.bible_read ? "text-emerald-600" : "text-zinc-400"}>성경✓</span>
                          <span className={d.prayer ? "text-emerald-600" : "text-zinc-400"}>기도✓</span>
                          <span className={d.evangelism ? "text-emerald-600" : "text-zinc-400"}>전도✓</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {/* 4. 기도제목 확인 - 숨김 (복구 시 activeTab === "prayer" 조건과 탭 추가) */}
        {/* activeTab === "prayer" && ( ... 기도제목 확인 섹션 ... ) */}
      </div>
    </div>
  );
}
