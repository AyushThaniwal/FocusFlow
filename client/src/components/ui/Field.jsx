import { cn } from '../../utils/cn';

export function Field({ label, hint, error, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>
      {children}
      {error ? <span className="mt-1.5 block text-xs text-rose-600">{error}</span> : null}
      {!error && hint ? <span className="mt-1.5 block text-xs text-slate-500">{hint}</span> : null}
    </label>
  );
}

export const controlClass = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100';

export function TextInput(props) {
  return <input className={cn(controlClass, props.className)} {...props} />;
}

export function TextArea(props) {
  return <textarea className={cn(controlClass, 'min-h-24 resize-y', props.className)} {...props} />;
}

export function SelectInput(props) {
  return <select className={cn(controlClass, props.className)} {...props} />;
}
