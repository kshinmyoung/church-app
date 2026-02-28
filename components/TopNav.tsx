"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Home, LogOut } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase/client";

interface TopNavProps {
  title?: string;
  showBack?: boolean;
  showHome?: boolean;
}

export function TopNav({ title = "", showBack = true, showHome = true }: TopNavProps) {
  const router = useRouter();
  const { user, logout } = useAuth();

  const homeHref = user ? "/main" : "/";

  async function handleLogout() {
    await supabase.auth.signOut();
    logout();
    router.push("/");
  }

  return (
    <nav className="sticky top-0 z-20 grid grid-cols-3 items-center border-b border-amber-100 bg-white px-2 py-3 shadow-sm">
      <div className="flex justify-start">
        {showBack && (
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center gap-1 rounded-2xl p-2 text-zinc-600 transition hover:bg-zinc-100"
            aria-label="뒤로가기"
          >
            <ArrowLeft className="size-5" />
            <span className="text-sm font-medium">뒤로가기</span>
          </button>
        )}
      </div>
      {title ? (
        <h1 className="truncate text-center text-lg font-semibold text-zinc-800">
          {title}
        </h1>
      ) : (
        <div />
      )}
      <div className="flex justify-end gap-1">
        {showHome && (
          <Link
            href={homeHref}
            className="flex items-center gap-1 rounded-2xl p-2 text-amber-600 transition hover:bg-amber-50"
            aria-label="홈"
          >
            <Home className="size-5" />
            <span className="text-sm font-medium">홈</span>
          </Link>
        )}
        {user && (
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-1 rounded-2xl p-2 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-700"
            aria-label="로그아웃"
          >
            <LogOut className="size-5" />
            <span className="text-sm font-medium">로그아웃</span>
          </button>
        )}
      </div>
    </nav>
  );
}
