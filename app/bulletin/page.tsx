"use client";

import { useState, useEffect } from "react";
import { TopNav } from "@/components/TopNav";
import { supabase } from "@/lib/supabase/client";
import { Loader2 } from "lucide-react";

interface BulletinRow {
  left: string;
  middle: string;
  right: string;
}

export default function BulletinPage() {
  const [rows, setRows] = useState<BulletinRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from("bulletins")
      .select("content")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data, error }) => {
        setLoading(false);
        if (!error && data?.content && Array.isArray(data.content)) {
          setRows(data.content as BulletinRow[]);
        }
      });
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#fdf8f3]">
      <TopNav title="주보" />

      <main className="flex-1 px-5 py-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <Loader2 className="size-10 animate-spin text-amber-500" />
            <p className="mt-4 text-sm text-amber-800/70">불러오는 중...</p>
          </div>
        ) : rows.length === 0 ? (
          <p className="py-12 text-center text-amber-900/60">등록된 주보가 없습니다.</p>
        ) : (
          <div className="mx-auto max-w-md space-y-3">
            {rows.map((row, i) => (
              <div
                key={i}
                className="grid grid-cols-3 gap-4 rounded-2xl border border-amber-100 bg-white/90 p-4 shadow-sm"
              >
                <span className="text-left text-sm font-semibold text-amber-800">{row.left || `${i + 1}`}</span>
                <span className="text-center text-base font-medium text-amber-900/90">{row.middle || "—"}</span>
                <span className="text-right text-sm text-amber-800/70">{row.right || "—"}</span>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
