import React from "react";
import { Compass, Home } from "lucide-react";
import { navigate, ROUTES } from "../lib/router";
import { Panel } from "../ui/kit";

export const NotFound: React.FC = () => (
  <div className="mx-auto max-w-3xl py-10">
    <Panel className="border-white/[0.09] bg-[#080B12] text-center shadow-[0_28px_80px_-24px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.06)]">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[color:var(--accent)]/25 bg-[color:var(--accent)]/10">
        <Compass className="h-6 w-6 text-[color:var(--accent)]" />
      </div>
      <h1 className="mt-4 font-hasti text-[42px] leading-tight text-white">گم شدی؟</h1>
      <p className="mt-1.5 text-[13px] text-zinc-400">
        این مسیر وجود ندارد. یکی از استودیوها را انتخاب کن.
      </p>
      <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {ROUTES.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => navigate(r.path)}
            className="rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 py-2.5 text-[11.5px] font-medium text-zinc-200 transition-colors hover:border-[color:var(--accent)]/45 hover:bg-white/[0.05] hover:text-white"
          >
            {r.labelFa}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => navigate("/")}
        className="mt-5 inline-flex items-center gap-1.5 rounded-xl border border-[color:var(--accent)]/45 bg-[color:var(--accent)]/14 px-4 py-2 text-[12px] font-bold text-[color:var(--accent)] transition-colors hover:bg-[color:var(--accent)]/22"
      >
        <Home className="h-3.5 w-3.5" />
        <span>بازگشت به خانه</span>
      </button>
    </Panel>
  </div>
);

/** @alias */
export default NotFound;
