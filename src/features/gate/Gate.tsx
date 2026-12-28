import { lazy, Suspense, useState } from 'react';
import { motion } from 'motion/react';
import { Loader2, TriangleAlert } from 'lucide-react';
import { useT } from '@/i18n';
import { useSession } from '@/stores/session';
import { useSettings } from '@/stores/settings';
import { api } from '@/api/nukva';
import { ApiError, DEFAULT_BASE_URL, normalizeBaseUrl, transportProblem } from '@/api/client';
import { ease } from '@/lib/motion';
import { useIntro } from '@/stores/intro';

const TsaritsaScene = lazy(() => import('@/components/three/TsaritsaScene'));

/** Login screen, themed for game version 7.3 (the Tsaritsa). */
export function Gate() {
  const t = useT();
  const lang = useSettings((s) => s.lang);
  const setSettings = useSettings((s) => s.set);
  const storedUrl = useSession((s) => s.baseUrl);
  const connect = useSession((s) => s.connect);
  const enterPreview = useSession((s) => s.enterPreview);

  const [url, setUrl] = useState(storedUrl);
  const [remember, setRemember] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'probe' | 'auth'>('idle');
  const [error, setError] = useState<string | null>(null);

  // The opening cutscene ends on this very frame: load it only once that starts to dissolve.
  const showScene = useIntro((st) => !st.script || st.closing);

  const origin = typeof location !== 'undefined' ? location.origin : '';

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    let base: string;
    try {
      base = normalizeBaseUrl(url);
    } catch {
      setError(t('gate.invalidUrl'));
      return;
    }
    const problem = transportProblem(base);
    if (problem === 'invalid-url') return setError(t('gate.invalidUrl'));
    if (problem === 'not-local') return setError(t('gate.notLocal'));
    try {
      setPhase('probe');
      await api.health({ baseUrl: base });
      setPhase('auth');
      await connect(base, remember);
    } catch (err) {
      if (err instanceof ApiError) {
        // A refused origin gets no CORS headers, so the browser reports it as NETWORK.
        if (err.code === 'ORIGIN_NOT_ALLOWED' || err.code === 'NETWORK') setError(`${err.message} → allowedOrigins: "${origin}"`);
        else setError(`${err.code}: ${err.message}`);
      } else setError(String(err));
    } finally {
      setPhase('idle');
    }
  };

  const link = phase !== 'idle' ? 'linking' : error ? 'error' : 'idle';

  return (
    <div className="gate-ice relative min-h-dvh overflow-hidden">
      <div className="gate-scene absolute inset-x-0 top-0 h-[58svh] lg:h-full" aria-hidden>
        {showScene && (
          <Suspense fallback={null}>
            <TsaritsaScene state={link} />
          </Suspense>
        )}
      </div>
      <motion.div className="pointer-events-none absolute inset-0 bg-[#f1f9ff]" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 1.6, ease }} aria-hidden />

      <div className="relative z-10 flex min-h-dvh flex-col px-5 py-5 md:px-10 md:py-7">
        <header className="flex items-center justify-between">
          <h1 className="font-display text-base font-medium tracking-[0.06em] md:text-lg">{t('brand.console')}</h1>
          <button className="btn btn-ghost btn-sm" onClick={() => setSettings({ lang: lang === 'en' ? 'th' : 'en' })}>
            {lang === 'en' ? 'ภาษาไทย' : 'English'}
          </button>
        </header>

        <main className="grid flex-1 gap-6 pt-[38svh] lg:grid-cols-[1fr_minmax(0,400px)] lg:pt-0">
          <div className="self-end text-center lg:pb-4 lg:text-left">
            <p className="gate-name font-display" lang="en">
              Anastasya
            </p>
            <p className="mt-2 text-base text-ivory md:text-lg">{t('gate.archon')}</p>
            <p className="mt-1 text-sm text-mist">{t('gate.theme')}</p>
          </div>

          <section className="gate-slab w-full max-w-md self-center justify-self-center lg:justify-self-end" aria-labelledby="gate-title">
            <h2 id="gate-title" className="text-xl font-semibold">
              {t('gate.title')}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-mist">{t('gate.lead')}</p>

            <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
              <div>
                <label className="mb-1.5 block text-sm font-medium" htmlFor="gate-url">
                  {t('gate.serverUrl')}
                </label>
                <input id="gate-url" className="field font-mono text-sm" placeholder={DEFAULT_BASE_URL} value={url} onChange={(e) => setUrl(e.target.value)} autoComplete="url" spellCheck={false} required aria-describedby="gate-url-hint" />
                <p id="gate-url-hint" className="mt-1.5 text-xs leading-relaxed text-mist">
                  {t('gate.serverUrlHint')}
                </p>
              </div>
              <label className="flex cursor-pointer items-start gap-3 text-sm">
                <input type="checkbox" className="mt-1 accent-[#8fd6ff]" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                <span>
                  {t('gate.remember')}
                  <span className="block text-xs text-mist">{t('gate.rememberHint')}</span>
                </span>
              </label>

              {error && (
                <div role="alert" className="flex gap-2.5 rounded-md border border-danger/40 bg-[#2a1226]/70 px-3.5 py-3 text-sm text-[#ffb3ba]">
                  <TriangleAlert size={16} className="mt-0.5 shrink-0" />
                  <span className="min-w-0 break-words">{error}</span>
                </div>
              )}

              <button className="btn btn-primary w-full py-3" type="submit" disabled={phase !== 'idle' || !url.trim()}>
                {phase !== 'idle' && <Loader2 size={16} className="animate-spin" />}
                {phase === 'probe' ? t('gate.checking') : phase === 'auth' ? t('gate.authenticating') : t('gate.connect')}
              </button>
            </form>

            <button className="btn btn-ghost mt-3 w-full" onClick={enterPreview}>
              {t('gate.preview')}
            </button>
            <p className="mt-2 text-xs leading-relaxed text-mist">{t('gate.previewHint')}</p>
          </section>
        </main>

        <footer className="pt-6 text-center text-xs text-mist lg:text-left">{t('gate.footnote')}</footer>
      </div>
    </div>
  );
}
