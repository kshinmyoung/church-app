"use client";

import { useState, useEffect } from "react";
import { TopNav } from "@/components/TopNav";
import { supabase } from "@/lib/supabase/client";
import { Loader2 } from "lucide-react";

interface BibleStudy {
  id: string;
  title: string;
  preview_text: string;
  verse: string;
  deep_study: string;
  questions: string;
}

export default function BibleStudyPage() {
  const [data, setData] = useState<BibleStudy | null>(null);
  const [loading, setLoading] = useState(true);
  const [answer, setAnswer] = useState("");

  useEffect(() => {
    supabase
      .from("bible_studies")
      .select("id, title, preview_text, verse, deep_study, questions")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data: res }) => {
        setLoading(false);
        if (res) setData(res as BibleStudy);
      });
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#fdf8f3]">
      <TopNav title="TUNE IN 바이블스터디" />

      <main className="flex-1 px-5 py-6 pb-8">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <Loader2 className="size-10 animate-spin text-emerald-500" />
            <p className="mt-4 text-sm text-amber-800/70">불러오는 중...</p>
          </div>
        ) : !data ? (
          <p className="py-12 text-center text-amber-900/60">등록된 스터디가 없습니다.</p>
        ) : (
          <div className="mx-auto max-w-md space-y-5">
            <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
              <div className="bg-emerald-600 px-5 py-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-100">TUNE IN</span>
                <h2 className="mt-1 text-lg font-bold text-white">{data.title || "바이블 스터디"}</h2>
                {data.preview_text && <p className="mt-1 text-sm text-emerald-100">{data.preview_text}</p>}
              </div>
            </div>

            <div className="rounded-2xl border border-amber-100 bg-white px-6 py-5 shadow-sm">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-amber-800/60">성경 구절</h3>
              <div className="mt-3 whitespace-pre-wrap text-base leading-loose text-amber-900/90">
                {data.verse
                  ? data.verse.split("\n").map((line, i) => {
                      const match = line.match(/^(\s*)(\d+)(\s*)(.*)$/);
                      if (match) {
                        const [, spaceBefore, num, spaceAfter, rest] = match;
                        return (
                          <span key={i} className="block">
                            {spaceBefore}
                            <span className="font-semibold text-amber-700">{num}</span>
                            {spaceAfter}
                            {rest}
                          </span>
                        );
                      }
                      return <span key={i} className="block">{line || " "}</span>;
                    })
                  : "—"}
              </div>
            </div>

            <div className="rounded-2xl border border-amber-100 bg-white p-5 shadow-sm">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-amber-800/60">깊이보기</h3>
              <div className="mt-2 whitespace-pre-wrap text-amber-900/80 leading-relaxed">{data.deep_study || "—"}</div>
            </div>

            <div className="rounded-2xl border border-amber-100 bg-white p-5 shadow-sm">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-amber-800/60">나눔 질문</h3>
              <div className="mt-2 whitespace-pre-wrap text-amber-900/80 leading-relaxed">{data.questions || "—"}</div>
              <label className="mt-4 block">
                <span className="mb-2 block text-sm font-medium text-amber-900/70">나의 답변</span>
                <textarea
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="질문에 대한 생각을 적어보세요"
                  rows={4}
                  className="w-full rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/50 px-4 py-3 text-sm placeholder-amber-800/40 focus:border-emerald-400 focus:outline-none"
                />
              </label>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
