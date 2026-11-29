import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Download,
  Smartphone,
  ShieldCheck,
  CheckCircle2,
  Globe,
  ArrowRight,
  Lock,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { buttonClasses } from '@/components/ui/button';

export const metadata = {
  title: 'Descargar Promedia para Android (APK) y Web PWA',
  description:
    'Descarga el instalador oficial APK de Promedia para Android o úsala como PWA instalable en iOS, Android y computador.',
};

const INSTALL_STEPS = [
  {
    step: 1,
    title: 'Descarga el archivo APK oficial',
    desc: 'Toca el botón "Descargar APK (v1.0.0)" de esta página para bajar el instalador firmado.',
  },
  {
    step: 2,
    title: 'Si Chrome pregunta, elige "Descargar de todas formas"',
    desc: 'Es un aviso estándar de Android para apps directas fuera de la tienda. El archivo está firmado y libre de rastreadores.',
  },
  {
    step: 3,
    title: 'Permite "Instalar apps desconocidas"',
    desc: 'Al abrir el APK por primera vez, tu celular pedirá autorización para instalar desde el navegador.',
  },
  {
    step: 4,
    title: '¡Instala y abre Promedia!',
    desc: 'Tus notas se guardan en SQLite dentro de tu teléfono y puedes intercambiar copias JSON con la versión web.',
  },
];

export default function DescargarPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 pb-16">
      {/* Hero de descarga */}
      <Card className="space-y-6 p-6 sm:p-8 border-[var(--color-brand)]/40">
        <div className="flex flex-col items-center text-center gap-3 sm:flex-row sm:text-left sm:justify-between">
          <div className="flex flex-col items-center gap-3 sm:flex-row">
            <Image
              src="/icons/icon-192.png"
              alt="Logo Promedia"
              width={64}
              height={64}
              className="h-16 w-16 rounded-2xl shadow-sm"
            />
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-brand-soft)] px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[var(--color-brand)]">
                Android APK Oficial · v1.0.0
              </span>
              <h1 className="mt-1 font-serif-heading text-3xl font-bold tracking-tight text-[var(--color-text-primary)]">
                Promedia para Android
              </h1>
              <p className="text-sm text-[var(--color-text-secondary)]">
                100% offline · Motor académico colombiano · Copia JSON compatible con la web
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <a
            href="https://github.com/jenavarroa0112-oss/promedia-app/releases/download/v1.0.0/promedia-v1.0.0.apk"
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClasses({
              variant: 'primary',
              size: 'lg',
              className: 'flex-1 py-3.5 text-base font-bold',
            })}
          >
            <Download size={18} />
            <span>Descargar APK — v1.0.0</span>
          </a>

          <Link
            href="/"
            className={buttonClasses({
              variant: 'secondary',
              size: 'lg',
              className: 'flex-1 py-3.5',
            })}
          >
            <Globe size={18} className="text-[var(--color-brand)]" />
            <span>¿Prefieres la web? Usar sin APK →</span>
          </Link>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 border-t border-[var(--color-border)] pt-4 text-xs text-[var(--color-text-muted)] sm:justify-between">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck size={15} className="text-[var(--color-brand)]" />
            APK firmado con keystore oficial (conserva tus datos al actualizar)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Lock size={14} className="text-[var(--color-brand)]" />
            Requiere Android 8.0 o superior
          </span>
        </div>
      </Card>

      {/* Paso a paso ilustrado */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--color-text-primary)]">
          <Smartphone size={18} className="text-[var(--color-brand)]" />
          <h2>Cómo instalar el APK en 4 pasos</h2>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {INSTALL_STEPS.map((item) => (
            <div
              key={item.step}
              className="flex items-start gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)]/60 p-4"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-brand-solid)] font-number text-xs font-extrabold text-[var(--color-on-brand)]">
                {item.step}
              </span>
              <div>
                <p className="text-sm font-bold text-[var(--color-text-primary)]">
                  {item.title}
                </p>
                <p className="mt-1 text-xs text-[var(--color-text-secondary)] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Canal principal PWA + QR */}
      <Card variant="muted" className="flex flex-col items-center justify-between gap-4 sm:flex-row">
        <div className="space-y-1.5">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-brand)]">
            ¿Usas iPhone (iOS) o prefieres no bajar APK?
          </span>
          <h3 className="font-serif-heading text-xl font-bold text-[var(--color-text-primary)]">
            La PWA web tiene exactamente las mismas funciones
          </h3>
          <p className="text-xs text-[var(--color-text-secondary)] max-w-md leading-relaxed">
            Puedes añadir Promedia a tu pantalla de inicio desde Chrome o Safari en 2 toques: se actualiza sola y funciona sin internet.
          </p>
          <div className="pt-1">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-bold text-[var(--color-brand)] hover:underline"
            >
              <span>Abrir Promedia Web (PWA)</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-xs text-[var(--color-text-secondary)]">
          <CheckCircle2 size={18} className="text-[var(--color-success)] shrink-0" />
          <div>
            <p className="font-bold text-[var(--color-text-primary)]">Paridad 100%</p>
            <p className="text-[11px] text-[var(--color-text-muted)]">
              Backup JSON compatible Web ↔ APK
            </p>
          </div>
        </div>
      </Card>

      <div className="text-center text-xs text-[var(--color-text-muted)]">
        Consulta nuestra{' '}
        <Link href="/privacidad" className="font-semibold text-[var(--color-brand)] underline">
          Política de Privacidad
        </Link>{' '}
        (datos académicos 100% locales y anuncios aptos para todo público).
      </div>
    </div>
  );
}
