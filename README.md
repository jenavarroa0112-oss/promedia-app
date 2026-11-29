# 🎓 Promedia

> **Tu año escolar bajo control.** Plataforma y aplicación móvil de seguimiento, proyección académica y simulación de notas 100% privada y offline.

---

## 📱 ¿Qué es Promedia?

Promedia es una aplicación diseñada para que estudiantes de colegio y bachillerato puedan llevar el control de sus materias, conocer su promedio ponderado en tiempo real, saber qué notas necesitan para aprobar y simular escenarios académicos ("¿Qué pasa si...?").

### ✨ Características Principales

* 🔒 **100% Privada y Offline:** Tus notas y materias viven únicamente en tu teléfono o computador (SQLite / IndexedDB). No requiere cuentas de usuario, correos ni conexión a servidores.
* 🚦 **Semáforo Visual y Diagnóstico:** Visualiza al instante el estado de cada materia (Aprobada, En riesgo o Punto de no retorno).
* 🎯 **Simulador "¿Qué necesito?":** Calcula la nota exacta que necesitas en los exámenes restantes para salvar el período o ganar el año.
* ⚡ **Golden Path (<10s):** Registra una nota calificada o pendiente con atajos rápidos de escala decimal en segundos.
* 📂 **Copia de Seguridad Portátil:** Exporta e importa tus datos en formato `.json` para intercambiarlos entre tu teléfono y tu computador.
* 🎨 **Diseño Editorial & Intelligence:** Modo oscuro esmeralda con soporte táctil nativo y modo de alto contraste accesible.

---

## 📥 Descarga para Android

Puedes descargar el instalador oficial `.apk` directamente desde la sección de **Releases** de este repositorio:

* 👉 **[Descargar Promedia APK (v1.0.0)](https://github.com/jenavarroa0112-oss/promedia-app/releases/latest/download/promedia-v1.0.0.apk)**

---

## 🛠️ Stack Tecnológico

* **Frontend:** [Next.js 16](https://nextjs.org/) (App Router) + [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
* **Estilos:** [Tailwind CSS v4](https://tailwindcss.com/)
* **Iconos:** [Lucide React](https://lucide.dev/)
* **Persistencia:** [Dexie.js](https://dexie.org/) (IndexedDB para Web/PWA) y [SQLite](https://sqlite.org/) (Nativo)
* **Estado Global:** [Zustand](https://github.com/pmndrs/zustand)
* **Capa Nativa:** [Capacitor 8](https://capacitorjs.com/) (Android nativo)
* **Testing:** [Vitest](https://vitest.dev/) (76 pruebas unitarias y de integración)

---

## 🚀 Instalación y Desarrollo Local

### 1. Clonar el repositorio
```bash
git clone https://github.com/jenavarroa0112-oss/promedia-app.git
cd promedia-app
```

### 2. Instalar dependencias
```bash
npm install
```

### 3. Ejecutar servidor de desarrollo
```bash
npm run dev
```
Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

### 4. Ejecutar pruebas unitarias
```bash
npm run test
```

### 5. Compilar la aplicación web y PWA
```bash
npm run build
```

---

## 📲 Compilación para Android (Capacitor)

Para compilar y sincronizar la aplicación nativa de Android:

```bash
# 1. Compilar los recursos estáticos de Next.js
npm run build

# 2. Sincronizar con el proyecto de Android
npx cap sync android

# 3. Abrir en Android Studio o ejecutar en dispositivo conectado
npx cap run android
```

---

## 📄 Licencia

Este proyecto es de uso privado y personal. Todos los derechos reservados.
