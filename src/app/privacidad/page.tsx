import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Lock, EyeOff, Trash2, ArrowLeft } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { buttonClasses } from '@/components/ui/button';

export const metadata = {
  title: 'Política de Privacidad — Promedia',
  description:
    'Conoce cómo Promedia protege tu información: tus notas viven solo en tu dispositivo, sin cuentas ni servidores de calificaciones.',
};

export default function PrivacidadPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 pb-16">
      <div>
        <Link
          href="/ajustes"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-brand)] hover:underline"
        >
          <ArrowLeft size={14} />
          <span>Volver a Ajustes</span>
        </Link>
        <h1 className="mt-2 font-serif-heading text-3xl font-bold tracking-tight text-[var(--color-text-primary)] md:text-4xl">
          Política de Privacidad
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Última actualización: Noviembre 2026 · Escrita en lenguaje claro para estudiantes y familias.
        </p>
      </div>

      {/* Resumen en 3 pilares */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="space-y-2 p-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-brand-soft)] text-[var(--color-brand)]">
            <Lock size={18} />
          </div>
          <h2 className="text-sm font-bold text-[var(--color-text-primary)]">
            100% en tu dispositivo
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
            Tus materias, notas y nombre se guardan únicamente en la memoria local de tu celular o computador (IndexedDB).
          </p>
        </Card>

        <Card className="space-y-2 p-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-brand-soft)] text-[var(--color-brand)]">
            <EyeOff size={18} />
          </div>
          <h2 className="text-sm font-bold text-[var(--color-text-primary)]">
            Sin cuentas ni rastreo
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
            No pedimos correo, teléfono, contraseña ni colegio. Nadie externo puede ver tus calificaciones.
          </p>
        </Card>

        <Card className="space-y-2 p-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-brand-soft)] text-[var(--color-brand)]">
            <Trash2 size={18} />
          </div>
          <h2 className="text-sm font-bold text-[var(--color-text-primary)]">
            Control total
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
            Puedes exportar tus datos en un archivo JSON o borrarlos por completo cuando quieras desde Ajustes.
          </p>
        </Card>
      </div>

      {/* Detalle completo y honesto */}
      <Card className="space-y-5 text-sm text-[var(--color-text-secondary)] leading-relaxed">
        <section className="space-y-2">
          <h2 className="font-sans text-base font-bold text-[var(--color-text-primary)]">
            1. ¿Qué datos guarda Promedia y dónde viven?
          </h2>
          <p>
            Promedia funciona como una libreta académica digital privada. Las materias que creas, los porcentajes de evaluación, las notas que registras y el nombre opcional que escribes en tu perfil se almacenan <strong>exclusivamente dentro del navegador de tu dispositivo</strong> mediante la tecnología estándar <code>IndexedDB</code> y <code>localStorage</code>.
          </p>
          <p>
            Esos datos académicos <strong>jamás se envían a ningún servidor de Promedia</strong>. Si usas la app en modo avión, todo sigue funcionando exactamente igual.
          </p>
        </section>

        <section className="space-y-2 border-t border-[var(--color-border)] pt-4">
          <h2 className="font-sans text-base font-bold text-[var(--color-text-primary)]">
            2. ¿Qué medimos de forma anónima y cómo apagarlo?
          </h2>
          <p>
            Para mejorar la aplicación durante la etapa beta, Promedia puede registrar conteos de uso estrictamente anónimos (por ejemplo: cuántas veces se completó la bienvenida, cuántas veces se abrió el simulador o si se visitó la pantalla Pro).
          </p>
          <ul className="list-disc pl-5 space-y-1 text-xs">
            <li>
              <strong>Nunca se envían</strong> tus notas, ni los nombres de tus materias, ni tu nombre personal.
            </li>
            <li>
              <strong>Puedes desactivarlo en cualquier momento:</strong> entra a <Link href="/ajustes" className="text-[var(--color-brand)] underline">Ajustes</Link> y apaga la opción <em>&ldquo;Ayuda a mejorar Promedia (anónimo)&rdquo;</em>. Al apagarla, no se registra ni se envía ningún evento.
            </li>
          </ul>
        </section>

        <section className="space-y-2 border-t border-[var(--color-border)] pt-4">
          <h2 className="font-sans text-base font-bold text-[var(--color-text-primary)]">
            3. Menores de edad y uso escolar
          </h2>
          <p>
            Promedia está diseñada para estudiantes de educación básica, media y superior. Al no recolectar datos personales identificables ni crear perfiles en la nube, los estudiantes pueden usarla sin exponer su identidad ni su historial académico en internet.
          </p>
        </section>

        <section className="space-y-2 border-t border-[var(--color-border)] pt-4">
          <h2 className="font-sans text-base font-bold text-[var(--color-text-primary)]">
            4. Respaldo, eliminación y contacto
          </h2>
          <p>
            Como tus datos viven únicamente en tu dispositivo, si borras los datos del navegador o cambias de celular sin haber exportado una copia de seguridad, tus notas no podrán recuperarse desde internet. Te recomendamos usar el botón <strong>Exportar copia (.json)</strong> en Ajustes periódicamente.
          </p>
          <p>
            Si tienes dudas sobre privacidad o deseas reportar un problema durante la beta, puedes usar el botón <strong>Reportar un problema</strong> en la pantalla de Ajustes o escribir a <code>soporte.promedia@gmail.com</code>.
          </p>
        </section>

        <section className="space-y-2 border-t border-[var(--color-border)] pt-4">
          <h2 className="font-sans text-base font-bold text-[var(--color-text-primary)]">
            5. Versión móvil APK (Android): anuncios no personalizados y actualizaciones
          </h2>
          <p>
            En la versión gratuita de la aplicación móvil Android (APK), se muestran banners publicitarios a través de Google AdMob configurados estrictamente en modo <strong>no personalizado</strong> (<code>requestNonPersonalizedAdsOnly: true</code>) y con clasificación de contenido para todo público (<code>maxAdContentRating: &quot;G&quot;</code>), sin compartir jamás tus notas ni materias.
          </p>
          <p>
            Además, la app móvil consulta una vez al día el archivo público <code>version-manifest.json</code> para avisarte si existe un APK nuevo disponible en <Link href="/descargar" className="text-[var(--color-brand)] underline">/descargar</Link>, y registra reportes técnicos de cierres inesperados (únicamente trazas de código, sin datos personales ni calificaciones).
          </p>
        </section>
      </Card>

      <div className="flex items-center justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-4">
        <div className="flex items-center gap-2.5 text-xs text-[var(--color-text-secondary)]">
          <ShieldCheck size={18} className="shrink-0 text-[var(--color-brand)]" />
          <span>Privacidad primero: tus calificaciones te pertenecen solo a ti.</span>
        </div>
        <Link href="/" className={buttonClasses({ variant: 'secondary', size: 'sm' })}>
          Ir al inicio
        </Link>
      </div>
    </div>
  );
}
