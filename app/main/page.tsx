"use client";

import Link from "next/link";
import { FileText, BookOpen, CheckSquare } from "lucide-react";
import { TopNav } from "@/components/TopNav";

// 기도제목 나누기 메뉴는 숨김 처리 (app/prayer 폴더는 유지)
const cards = [
  {
    title: "신앙 체크리스트",
    href: "/check-list",
    icon: CheckSquare,
    color: "bg-sky-50 border-sky-300 text-sky-800 shadow-sm border-2",
    featured: true,
  },
  {
    title: "주보 확인",
    href: "/bulletin",
    icon: FileText,
    color: "bg-amber-50 border-amber-200 text-amber-800",
    featured: false,
  },
  {
    title: "TUNE IN 바이블스터디",
    href: "/bible-study",
    icon: BookOpen,
    color: "bg-emerald-50 border-emerald-200 text-emerald-800",
    featured: false,
  },
];

export default function MainMenuPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#fdf8f3]">
      <TopNav title="메뉴" />

      <main className="flex-1 px-5 py-8">
        <p className="mb-6 text-center text-zinc-600">
          오늘도 주님과 함께해요
        </p>
        <div className="mx-auto grid max-w-md grid-cols-1 gap-4 sm:grid-cols-2">
          {cards.map((card) => (
            <Link
              key={card.title}
              href={card.href}
              className={`flex flex-col items-center justify-center gap-3 rounded-2xl border-2 p-6 transition active:scale-[0.98] ${card.color} ${card.featured ? "min-h-[160px] sm:col-span-2 order-first" : "min-h-[140px]"}`}
            >
              <card.icon className={card.featured ? "size-12" : "size-10"} strokeWidth={1.8} />
              <span className={`text-center font-semibold ${card.featured ? "text-lg" : "text-base"}`}>{card.title}</span>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
