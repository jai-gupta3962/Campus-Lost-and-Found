import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function BrandLogo({ to = '/', size = 'md', subtitle = false }) {
  const iconSizes = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
  const textSizes = size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group focus:outline-none">
      <div
        className={`${iconSizes} flex items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm transition-colors group-hover:bg-indigo-700`}
      >
        <Compass className="h-5 w-5" />
      </div>
      <div className="flex flex-col">
        <span className={`${textSizes} font-display font-bold tracking-tight text-slate-900 leading-none`}>
          Campus<span className="text-indigo-600">Find</span>
        </span>
        {subtitle && (
          <span className="mt-0.5 text-[11px] font-medium text-slate-500 leading-none">
            Campus Lost &amp; Found
          </span>
        )}
      </div>
    </Link>
  );
}

