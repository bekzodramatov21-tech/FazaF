'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

export default function AuthCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const err = params.get('error');
    const token = params.get('token');
    const name = params.get('name');
    const email = params.get('email');
    const avatar = params.get('avatar');

    if (err) {
      setError(`Google bilan kirishda xatolik: ${err}`);
      return;
    }

    if (token) {
      localStorage.setItem('fazaf_token', token);
      localStorage.setItem(
        'fazaf_user',
        JSON.stringify({ name: name || 'Talaba', email: email || '', avatar: avatar || '' })
      );
      router.replace('/');
    } else {
      setError('Avtorizatsiya tokeni topilmadi.');
    }
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-200 p-6">
      {error ? (
        <div className="rounded-2xl bg-slate-900 border border-rose-500/40 p-6 max-w-md text-center space-y-4">
          <p className="text-rose-400 text-sm">{error}</p>
          <button
            onClick={() => router.replace('/')}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium"
          >
            Bosh sahifaga qaytish
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-3 text-sm text-slate-300">
          <Loader2 className="w-5 h-5 animate-spin text-violet-400" />
          Google orqali tizimga kirilmoqda...
        </div>
      )}
    </div>
  );
}
