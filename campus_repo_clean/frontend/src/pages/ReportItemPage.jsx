import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Upload,
  X,
  AlertCircle,
  BadgeCheck,
  SearchX,
  CheckCircle2,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import { itemsApi, resolveImageUrl } from '../api/client';
import { CAMPUS_LOCATIONS, ITEM_CATEGORIES, formatDateInput } from '../constants/campus';
import { useToast } from '../context/ToastContext';

export default function ReportItemPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  const initialType =
    searchParams.get('type')?.toUpperCase() === 'FOUND' ? 'FOUND' : 'LOST';

  const [type, setType] = useState(initialType);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(ITEM_CATEGORIES[0]);
  const [location, setLocation] = useState('');
  const [eventDate, setEventDate] = useState(formatDateInput());
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageData, setImageData] = useState('');
  const [previewSrc, setPreviewSrc] = useState('');

  const [loadingItem, setLoadingItem] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEdit) return;
    let active = true;
    async function loadExisting() {
      setLoadingItem(true);
      try {
        const res = await itemsApi.getById(id);
        const item = res.data;
        if (!active) return;
        setType(item.type);
        setTitle(item.title);
        setCategory(item.category);
        setLocation(item.location);
        setEventDate(formatDateInput(item.event_date || item.created_at));
        setDescription(item.description);
        setImageUrl(item.image_url || '');
        setPreviewSrc(resolveImageUrl(item.image_url) || '');
      } catch (err) {
        setError(err.userMessage || 'Unable to load item for editing.');
      } finally {
        if (active) setLoadingItem(false);
      }
    }
    loadExisting();
    return () => {
      active = false;
    };
  }, [id, isEdit]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file (PNG, JPG, WEBP).');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      toast.error('Image must be smaller than 3 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      setImageData(result);
      setPreviewSrc(result);
    };
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    setImageData('');
    setImageUrl('');
    setPreviewSrc('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (title.trim().length < 3) {
      setError('Title must be at least 3 characters.');
      return;
    }
    if (location.trim().length < 2) {
      setError('Please enter the campus building or location.');
      return;
    }
    if (description.trim().length < 10) {
      setError('Description must be at least 10 characters so others can identify the item.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        type,
        title: title.trim(),
        category,
        location: location.trim(),
        eventDate,
        description: description.trim(),
      };

      if (imageData) {
        payload.imageData = imageData;
      } else if (isEdit) {
        payload.imageUrl = imageUrl || null;
      } else if (imageUrl.trim()) {
        payload.imageUrl = imageUrl.trim();
      }

      if (isEdit) {
        await itemsApi.update(id, payload);
        toast.success('Item post updated successfully!');
        navigate(`/items/${id}`, { replace: true });
      } else {
        const res = await itemsApi.create(payload);
        toast.success('Item post published!');
        navigate(`/items/${res.data.id}`, { replace: true });
      }
    } catch (err) {
      setError(err.userMessage || 'Unable to save item.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout title={isEdit ? 'Edit Item Post' : 'Report Lost / Found Item'}>
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to={isEdit ? `/items/${id}` : '/dashboard'}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            {isEdit ? 'Back to Item' : 'Back to Dashboard'}
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              {isEdit ? 'Update Item Report' : 'Report a Lost or Found Item'}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Provide accurate details so the rightful owner or finder can verify and reconnect.
            </p>
          </div>

          {error && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loadingItem ? (
            <div className="mt-6 space-y-4 animate-pulse">
              <div className="h-20 rounded-xl bg-slate-100" />
              <div className="h-12 rounded-xl bg-slate-100" />
              <div className="h-32 rounded-xl bg-slate-100" />
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-6">
              {/* LOST / FOUND Selection Cards */}
              <div>
                <label className="block text-sm font-medium text-slate-700">Report Type</label>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setType('LOST')}
                    className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-all ${
                      type === 'LOST'
                        ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <SearchX
                      className={`mt-0.5 h-5 w-5 shrink-0 ${
                        type === 'LOST' ? 'text-indigo-600' : 'text-slate-400'
                      }`}
                    />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">I Lost Something</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Looking for a misplaced belonging
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setType('FOUND')}
                    className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-all ${
                      type === 'FOUND'
                        ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <BadgeCheck
                      className={`mt-0.5 h-5 w-5 shrink-0 ${
                        type === 'FOUND' ? 'text-indigo-600' : 'text-slate-400'
                      }`}
                    />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">I Found Something</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Holding an item for its owner
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Title */}
              <div>
                <label htmlFor="title" className="block text-sm font-medium text-slate-700">
                  Item Title
                </label>
                <input
                  id="title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Blue Nike Backpack or Casio fx-991EX Calculator"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
                  required
                />
              </div>

              {/* Category & Date */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="category" className="block text-sm font-medium text-slate-700">
                    Category
                  </label>
                  <select
                    id="category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
                  >
                    {ITEM_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="eventDate" className="block text-sm font-medium text-slate-700">
                    Date {type === 'LOST' ? 'Lost' : 'Found'}
                  </label>
                  <input
                    id="eventDate"
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
                  />
                </div>
              </div>

              {/* Location */}
              <div>
                <label htmlFor="location" className="block text-sm font-medium text-slate-700">
                  Campus Location
                </label>
                <input
                  id="location"
                  type="text"
                  list="campus-locations"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., Central Library 2nd Floor, Block B Room 204"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
                  required
                />
                <datalist id="campus-locations">
                  {CAMPUS_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc} />
                  ))}
                </datalist>
              </div>

              {/* Description */}
              <div>
                <label htmlFor="description" className="block text-sm font-medium text-slate-700">
                  Description &amp; Identifying Details
                </label>
                <textarea
                  id="description"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe color, brand, notable marks, or contents. Tip: for Found items, keep one detail private so claimants can prove ownership."
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
                  required
                />
              </div>

              {/* Image Upload */}
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Item Photo <span className="font-normal text-slate-400">(optional, max 3 MB)</span>
                </label>

                {previewSrc ? (
                  <div className="relative mt-2 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                    <img
                      src={previewSrc}
                      alt="Preview"
                      className="h-52 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={clearImage}
                      className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-lg bg-slate-900/80 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-slate-900"
                    >
                      <X className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                ) : (
                  <label className="mt-2 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-8 text-center transition-colors hover:border-indigo-400 hover:bg-indigo-50/30">
                    <Upload className="h-7 w-7 text-slate-400" />
                    <span className="mt-2 text-sm font-medium text-slate-700">
                      Click to upload an image
                    </span>
                    <span className="mt-0.5 text-xs text-slate-500">
                      PNG, JPG, WEBP up to 3 MB
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-5">
                <Link
                  to={isEdit ? `/items/${id}` : '/dashboard'}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {submitting
                    ? isEdit
                      ? 'Saving Changes...'
                      : 'Publishing Post...'
                    : isEdit
                    ? 'Save Changes'
                    : 'Submit Report'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </AppLayout>
  );
}

