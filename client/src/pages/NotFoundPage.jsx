import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F4F6FB] px-6">
      <div className="max-w-md text-center">
        <p className="text-sm font-semibold text-indigo-600">404</p>
        <h1 className="mt-2 text-3xl font-semibold text-slate-900">This page is not part of FocusFlow</h1>
        <p className="mt-2 text-sm text-slate-500">The link may be outdated. Head back to your workspace.</p>
        <Link to="/" className="mt-6 inline-flex rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white">
          Go to dashboard
        </Link>
      </div>
    </div>
  );
}
