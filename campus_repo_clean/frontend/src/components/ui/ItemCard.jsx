import { Link } from 'react-router-dom';
import {
  MapPin,
  Calendar,
  Tag,
  ArrowUpRight,
  Laptop,
  CreditCard,
  Briefcase,
  BookOpen,
  KeyRound,
  Watch,
  Shirt,
  Package,
} from 'lucide-react';
import { resolveImageUrl } from '../../api/client';
import { formatDate } from '../../constants/campus';
import { ItemStatusBadge, TypeBadge } from './StatusBadge';

const CATEGORY_ICONS = {
  Electronics: Laptop,
  'Cards & IDs': CreditCard,
  Bags: Briefcase,
  Books: BookOpen,
  'Keys & Wallets': KeyRound,
  Accessories: Watch,
  Clothing: Shirt,
  Other: Package,
};

export default function ItemCard({ item }) {
  const CategoryIcon = CATEGORY_ICONS[item.category] || Package;
  const imgSrc = resolveImageUrl(item.image_url);

  return (
    <Link
      to={`/items/${item.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
    >
      <div className="relative h-44 w-full overflow-hidden bg-slate-100">
        {imgSrc ? (
          <img
            src={imgSrc}
            alt={item.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-slate-50 text-slate-400">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200/80 bg-white text-indigo-600 shadow-xs">
              <CategoryIcon className="h-6 w-6" />
            </div>
            <span className="text-xs font-medium text-slate-400">{item.category}</span>
          </div>
        )}

        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <TypeBadge type={item.type} />
        </div>
        <div className="absolute right-3 top-3">
          <ItemStatusBadge status={item.status} />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 text-base font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors">
            {item.title}
          </h3>
          <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-indigo-600" />
        </div>

        <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-600">
          {item.description}
        </p>

        <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 truncate">
              <Tag className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="truncate font-medium text-slate-700">{item.category}</span>
            </span>
            <span className="inline-flex items-center gap-1 shrink-0">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              {formatDate(item.event_date || item.created_at)}
            </span>
          </div>
          <div className="flex items-center gap-1.5 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{item.location}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}

