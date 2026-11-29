import { Link } from 'react-router-dom';
import BrandLogo from '../ui/BrandLogo';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <BrandLogo to="/" />
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-500">
              Lost something? Find it on campus. A centralized lost &amp; found portal built for university
              students, finders, and campus proctor verification.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900">Platform</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link to="/items" className="hover:text-indigo-600 transition-colors">
                  Browse Items
                </Link>
              </li>
              <li>
                <Link to="/report" className="hover:text-indigo-600 transition-colors">
                  Report Lost or Found
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-indigo-600 transition-colors">
                  Student Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900">Account</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link to="/login" className="hover:text-indigo-600 transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-indigo-600 transition-colors">
                  Register
                </Link>
              </li>
              <li>
                <Link to="/my-claims" className="hover:text-indigo-600 transition-colors">
                  Track Claims
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} CampusFind — Campus Lost &amp; Found System.</p>
          <p>Microservices Architecture · PostgreSQL · Redis Cache-Aside</p>
        </div>
      </div>
    </footer>
  );
}

