"use client";

import { useRouter } from "next/navigation";
import { Church, ArrowRight } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

export default function LandingPage() {
  const router = useRouter();
  const { user } = useAuth();

  function handleStart() {
    // 로그인된 경우에만 role에 따라 이동, 비로그인 시 반드시 로그인 페이지로
    if (user) {
      router.push(user.role === "admin" ? "/admin" : "/main");
    } else {
      router.push("/login");
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-amber-50 to-white">
      <div className="flex flex-1 flex-col items-center justify-center px-8 py-12">
        <p className="mb-6 text-center text-lg text-zinc-600">
          반가워요, 오늘도 주님과 함께해요
        </p>
        <div className="mb-10 flex size-32 items-center justify-center rounded-3xl bg-amber-100 shadow-inner">
          <Church className="size-16 text-amber-600" aria-hidden />
        </div>
        <p className="mb-2 text-center text-xl font-bold text-zinc-800">
          대구온누리교회
        </p>
        <p className="mb-12 text-center text-sm text-zinc-500">
          중고등부 & 청년부
        </p>
        <button
          type="button"
          onClick={handleStart}
          className="flex w-full max-w-xs items-center justify-center gap-2 rounded-2xl bg-amber-500 px-8 py-4 text-lg font-semibold text-white shadow-lg transition active:scale-[0.98] hover:bg-amber-600"
        >
          시작하기
          <ArrowRight className="size-5" />
        </button>
      </div>
    </div>
  );
}
