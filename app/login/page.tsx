"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { TopNav } from "@/components/TopNav";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export default function LoginPage() {
  const router = useRouter();
  const { user, setUser, logout } = useAuth();
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!userId.trim() || !password.trim()) {
      setError("아이디와 비밀번호를 입력하세요.");
      return;
    }
    const { data, error: err } = await supabase
      .from("profiles")
      .select("id, name, role")
      .eq("login_id", userId.trim())
      .eq("password", password)
      .maybeSingle();

    if (err) {
      setError("로그인에 실패했습니다.");
      return;
    }
    if (!data) {
      setError("아이디 또는 비밀번호가 맞지 않습니다.");
      return;
    }

    const role = (data.role as string) ?? "student";
    setUser({
      id: data.id,
      name: (data.name as string) ?? "",
      role,
    });
    if (role === "admin") {
      router.push("/admin");
    } else {
      router.push("/main");
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#fdfbf7]">
      <TopNav showBack={true} showHome={false} title="로그인" />

      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12">
        <h1 className="mb-6 text-center text-2xl font-bold text-zinc-800">
          중고등부 & 청년부
        </h1>

        {user && (
          <div className="mb-6 w-full max-w-sm rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3">
            <p className="text-sm font-medium text-amber-900">
              {user.name}님으로 로그인되어 있습니다.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => router.push(user.role === "admin" ? "/admin" : "/main")}
                className="rounded-2xl bg-amber-500 px-4 py-2 text-sm font-medium text-white hover:bg-amber-600"
              >
                {user.role === "admin" ? "관리자로 이동" : "메인으로 이동"}
              </button>
              <button
                type="button"
                onClick={() => { logout(); setError(""); }}
                className="rounded-2xl border border-amber-300 bg-white px-4 py-2 text-sm font-medium text-amber-800 hover:bg-amber-50"
              >
                로그아웃 후 다시 로그인
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-5">
          {error && (
            <p className="rounded-2xl bg-rose-50 px-4 py-2 text-sm text-rose-700">
              {error}
            </p>
          )}
          <div>
            <label htmlFor="userId" className="mb-2 block text-sm font-medium text-zinc-600">
              아이디
            </label>
            <input
              id="userId"
              type="text"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder="아이디를 입력하세요"
              autoComplete="username"
              className="w-full rounded-2xl border-2 border-amber-100 bg-white px-5 py-4 text-base text-zinc-800 placeholder-zinc-400 transition focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-2 block text-sm font-medium text-zinc-600">
              비밀번호
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="비밀번호를 입력하세요"
              autoComplete="current-password"
              className="w-full rounded-2xl border-2 border-amber-100 bg-white px-5 py-4 text-base text-zinc-800 placeholder-zinc-400 transition focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-2xl bg-amber-500 px-5 py-4 text-lg font-semibold text-white shadow-md transition active:scale-[0.98] hover:bg-amber-600"
          >
            로그인
          </button>
        </form>
      </div>

      <footer className="px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-6 text-center">
        <p className="text-sm text-zinc-500">아이디를 모르겠다면 목사님께 문의하세요</p>
        <p className="mt-3 text-base font-medium text-zinc-700">대구온누리교회</p>
      </footer>
    </div>
  );
}
