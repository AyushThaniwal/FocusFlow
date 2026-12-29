import { Timer } from 'lucide-react';

export function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <section className="hidden flex-col justify-between bg-[#0B1220] px-12 py-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-500/20">
            <Timer size={20} />
          </div>
          <span className="text-lg font-semibold">FocusFlow</span>
        </div>
        <div>
          <h1 className="max-w-md text-4xl font-semibold leading-tight tracking-tight">A quieter way to study, and a clearer record of how you work.</h1>
          <ul className="mt-8 space-y-3 text-sm text-slate-300">
            <li>Pomodoro sessions that survive page changes.</li>
            <li>Tasks, distractions, and history tied to your account.</li>
            <li>A focus score you can explain, not a black box.</li>
          </ul>
        </div>
        <p className="text-xs text-slate-500">Built for students who want an honest view of their study habits.</p>
      </section>
      <section className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <p className="text-sm font-semibold text-indigo-600">FocusFlow</p>
          </div>
          <h2 className="text-3xl font-semibold tracking-tight text-slate-900">{title}</h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </section>
    </div>
  );
}
