'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  ChevronRight,
  TrendingUp,
  Sliders,
  CheckCircle2,
  AlertCircle,
  Plus,
  BookOpen,
  Atom,
  Languages,
  Compass,
  Calculator,
  Moon,
  Sun,
  Smartphone,
  Maximize2,
  RotateCcw,
  Info,
  Layers,
  ArrowLeft,
} from 'lucide-react';

interface MockSubject {
  id: string;
  name: string;
  code: string;
  color: string; // Apple tint
  icon: typeof Calculator;
  currentGrade: number;
  targetGrade: number;
  requiredExamGrade: number;
  status: 'safe' | 'warning' | 'danger';
  weight: number;
  evaluations: { name: string; weight: number; score: number | null }[];
}

const INITIAL_SUBJECTS: MockSubject[] = [
  {
    id: 'mat',
    name: 'Cálculo Diferencial',
    code: 'MAT-201',
    color: '#007AFF', // Apple Blue
    icon: Calculator,
    currentGrade: 4.3,
    targetGrade: 3.5,
    requiredExamGrade: 2.1,
    status: 'safe',
    weight: 25,
    evaluations: [
      { name: 'Parcial 1', weight: 25, score: 4.5 },
      { name: 'Talleres & Quices', weight: 20, score: 4.8 },
      { name: 'Parcial 2', weight: 25, score: 4.0 },
      { name: 'Examen Final', weight: 30, score: null },
    ],
  },
  {
    id: 'fis',
    name: 'Física Mecánica',
    code: 'FIS-102',
    color: '#5856D6', // Apple Purple
    icon: Atom,
    currentGrade: 3.7,
    targetGrade: 3.5,
    requiredExamGrade: 3.1,
    status: 'safe',
    weight: 20,
    evaluations: [
      { name: 'Laboratorios (5)', weight: 30, score: 4.0 },
      { name: 'Parcial Teórico', weight: 35, score: 3.4 },
      { name: 'Proyecto Final', weight: 35, score: null },
    ],
  },
  {
    id: 'qui',
    name: 'Química General',
    code: 'QUI-101',
    color: '#34C759', // Apple Green
    icon: Compass,
    currentGrade: 4.6,
    targetGrade: 3.8,
    requiredExamGrade: 1.8,
    status: 'safe',
    weight: 15,
    evaluations: [
      { name: 'Informe Prácticas', weight: 25, score: 4.9 },
      { name: 'Evaluación Corta', weight: 25, score: 4.5 },
      { name: 'Seminario Grupal', weight: 20, score: 4.4 },
      { name: 'Examen de Período', weight: 30, score: null },
    ],
  },
  {
    id: 'ing',
    name: 'Inglés Académico III',
    code: 'IDI-301',
    color: '#FF9500', // Apple Orange
    icon: Languages,
    currentGrade: 3.2,
    targetGrade: 3.5,
    requiredExamGrade: 3.9,
    status: 'warning',
    weight: 15,
    evaluations: [
      { name: 'Oral Presentation', weight: 30, score: 3.0 },
      { name: 'Essay 1', weight: 20, score: 3.5 },
      { name: 'Listening & Grammar', weight: 20, score: 3.2 },
      { name: 'Final Exam', weight: 30, score: null },
    ],
  },
  {
    id: 'fil',
    name: 'Filosofía & Ética',
    code: 'HUM-104',
    color: '#FF2D55', // Apple Pink/Rose
    icon: BookOpen,
    currentGrade: 4.8,
    targetGrade: 3.5,
    requiredExamGrade: 1.0,
    status: 'safe',
    weight: 10,
    evaluations: [
      { name: 'Ensayos Críticos', weight: 40, score: 4.9 },
      { name: 'Debates en Clase', weight: 30, score: 4.7 },
      { name: 'Coloquio Final', weight: 30, score: null },
    ],
  },
];

export default function AppleDemoPage() {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [deviceFrame, setDeviceFrame] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState<number>(1);
  const [expandedSubject, setExpandedSubject] = useState<string | null>('mat');
  const [showDetailedMode, setShowDetailedMode] = useState(false);
  const [simulatedGrade, setSimulatedGrade] = useState<number>(4.0);

  // Overall calculations
  const average = 4.24;
  const subjectsSafe = 4;
  const subjectsWarning = 1;

  return (
    <div
      className={`min-h-screen transition-colors duration-300 font-sans selection:bg-[#007AFF]/20 ${
        isDarkMode
          ? 'bg-[#000000] text-[#FFFFFF]'
          : 'bg-[#F2F2F7] text-[#000000]'
      }`}
      style={{
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Helvetica Neue", sans-serif',
      }}
    >
      {/* Top Banner: Antigravity Apple Design Lab info bar */}
      <header
        className={`sticky top-0 z-50 px-4 py-3 border-b backdrop-blur-xl transition-colors ${
          isDarkMode
            ? 'bg-[#1C1C1E]/80 border-white/10 text-white'
            : 'bg-white/80 border-black/10 text-black'
        }`}
      >
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold transition ${
                isDarkMode
                  ? 'bg-white/10 hover:bg-white/15 text-white'
                  : 'bg-black/5 hover:bg-black/10 text-black'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Volver a la App
            </Link>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-gradient-to-br from-[#007AFF] to-[#5856D6] text-white text-[10px] font-bold">
                
              </span>
              <span className="font-semibold tracking-tight text-sm">
                Promedia • Apple HIG Design Demo
              </span>
            </div>
          </div>

          {/* Controls: Theme & View Mode */}
          <div className="flex items-center gap-2">
            {/* Dark / Light Mode Switch */}
            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition ${
                isDarkMode
                  ? 'bg-white/15 text-white hover:bg-white/20'
                  : 'bg-black/5 text-black hover:bg-black/10'
              }`}
              title="Alternar Modo Claro / Oscuro tipo iOS"
            >
              {isDarkMode ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-[#FFD60A]" />
                  <span>iOS Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-[#5856D6]" />
                  <span>iOS Dark</span>
                </>
              )}
            </button>

            {/* Frame toggle */}
            <button
              onClick={() => setDeviceFrame(!deviceFrame)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition ${
                isDarkMode
                  ? 'bg-white/15 text-white hover:bg-white/20'
                  : 'bg-black/5 text-black hover:bg-black/10'
              }`}
              title="Ver en marco de iPhone o pantalla completa"
            >
              {deviceFrame ? (
                <>
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Pantalla Completa</span>
                </>
              ) : (
                <>
                  <Smartphone className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Marco iPhone</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="py-6 px-4 flex justify-center items-center">
        {/* Device Frame or Fluid Container */}
        <div
          className={`w-full transition-all duration-300 ${
            deviceFrame
              ? `max-w-[420px] rounded-[52px] p-3 shadow-2xl border-4 ${
                  isDarkMode
                    ? 'bg-[#151516] border-[#38383A] shadow-black/80'
                    : 'bg-[#E5E5EA] border-[#D1D1D6] shadow-black/20'
                }`
              : 'max-w-2xl'
          }`}
        >
          {/* Inner Phone Screen */}
          <div
            className={`w-full overflow-hidden transition-colors ${
              deviceFrame ? 'rounded-[44px] min-h-[860px] relative' : 'rounded-3xl'
            } ${isDarkMode ? 'bg-[#000000]' : 'bg-[#F2F2F7]'}`}
          >
            {/* Dynamic Island (only visible in deviceFrame mode) */}
            {deviceFrame && (
              <div className="pt-3 pb-2 px-6 flex justify-between items-center z-40 relative">
                <span
                  className={`text-xs font-semibold tracking-tight ${
                    isDarkMode ? 'text-white' : 'text-black'
                  }`}
                >
                  9:41
                </span>
                {/* Dynamic Island Pill */}
                <div className="w-28 h-7 bg-black rounded-full flex items-center justify-between px-3.5 mx-auto shadow-sm">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#1C1C1E] border border-white/10" />
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#30D158] animate-pulse" />
                    <span className="text-[10px] text-white/90 font-medium font-mono">
                      4.24
                    </span>
                  </div>
                </div>
                {/* Icons Status */}
                <div
                  className={`flex items-center gap-1 text-xs font-semibold ${
                    isDarkMode ? 'text-white' : 'text-black'
                  }`}
                >
                  <span className="text-[10px]">5G</span>
                  <div className="w-5 h-2.5 border border-current rounded-sm p-[1px]">
                    <div className="w-full h-full bg-current rounded-[1px]" />
                  </div>
                </div>
              </div>
            )}

            {/* Scrollable iOS Content */}
            <div className="px-4 pb-28 pt-2">
              {/* iOS Large Title Header */}
              <div className="flex items-end justify-between mb-4 pt-2">
                <div>
                  <p
                    className={`text-xs font-semibold uppercase tracking-wider ${
                      isDarkMode ? 'text-[#8E8E93]' : 'text-[#8E8E93]'
                    }`}
                  >
                    Primer Semestre • 2026
                  </p>
                  <h1 className="text-3xl font-bold tracking-tight">Promedia</h1>
                </div>
                <button
                  className={`w-9 h-9 rounded-full flex items-center justify-center font-medium transition active:scale-95 ${
                    isDarkMode
                      ? 'bg-[#1C1C1E] text-[#0A84FF] hover:bg-[#2C2C2E]'
                      : 'bg-white text-[#007AFF] shadow-sm hover:bg-neutral-50'
                  }`}
                  title="Añadir materia"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>

              {/* Apple Segmented Control (Pill selector) */}
              <div
                className={`p-1 rounded-2xl flex items-center justify-between mb-5 transition-colors ${
                  isDarkMode ? 'bg-[#1C1C1E]' : 'bg-[#E5E5EA]'
                }`}
              >
                {[1, 2, 3, 4].map((period) => (
                  <button
                    key={period}
                    onClick={() => setSelectedPeriod(period)}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-xl transition-all duration-200 ${
                      selectedPeriod === period
                        ? isDarkMode
                          ? 'bg-[#636366] text-white shadow-md'
                          : 'bg-white text-black shadow-sm'
                        : isDarkMode
                        ? 'text-[#8E8E93] hover:text-white'
                        : 'text-[#8E8E93] hover:text-black'
                    }`}
                  >
                    {period}° Período
                  </button>
                ))}
              </div>

              {/* Apple Widget: Academic Health Ring & GPA Hero */}
              <div
                className={`p-5 rounded-3xl mb-5 transition-all relative overflow-hidden ${
                  isDarkMode
                    ? 'bg-[#1C1C1E] text-white border border-white/[0.08]'
                    : 'bg-white text-black shadow-sm border border-black/[0.04]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#34C759]">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Desempeño Sobresaliente</span>
                    </div>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-4xl font-extrabold tracking-tight tabular-nums">
                        {average.toFixed(2)}
                      </span>
                      <span
                        className={`text-sm font-medium ${
                          isDarkMode ? 'text-[#8E8E93]' : 'text-[#8E8E93]'
                        }`}
                      >
                        / 5.0
                      </span>
                    </div>
                    <p
                      className={`text-xs mt-1 ${
                        isDarkMode ? 'text-[#8E8E93]' : 'text-[#636366]'
                      }`}
                    >
                      {subjectsSafe} materias aseguradas • {subjectsWarning} en observación
                    </p>
                  </div>

                  {/* Concentric Progress Ring (Apple Activity Style) */}
                  <div className="relative w-20 h-20 flex items-center justify-center">
                    <svg className="w-20 h-20 -rotate-90">
                      {/* Background circle */}
                      <circle
                        cx="40"
                        cy="40"
                        r="32"
                        className={
                          isDarkMode
                            ? 'stroke-white/10'
                            : 'stroke-black/[0.06]'
                        }
                        strokeWidth="7"
                        fill="none"
                      />
                      {/* Animated gradient progress circle */}
                      <circle
                        cx="40"
                        cy="40"
                        r="32"
                        stroke="url(#appleGradient)"
                        strokeWidth="7"
                        strokeDasharray={201}
                        strokeDashoffset={201 - (201 * (average / 5))}
                        strokeLinecap="round"
                        fill="none"
                      />
                      <defs>
                        <linearGradient
                          id="appleGradient"
                          x1="0%"
                          y1="0%"
                          x2="100%"
                          y2="100%"
                        >
                          <stop offset="0%" stopColor="#30D158" />
                          <stop offset="100%" stopColor="#007AFF" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <div className="absolute flex flex-col items-center justify-center">
                      <TrendingUp className="w-5 h-5 text-[#30D158]" />
                    </div>
                  </div>
                </div>

                {/* Sub-metrics Pills */}
                <div
                  className={`mt-4 pt-3 border-t grid grid-cols-3 gap-2 text-center text-xs ${
                    isDarkMode ? 'border-white/10' : 'border-black/[0.06]'
                  }`}
                >
                  <div>
                    <span
                      className={`block text-[10px] uppercase font-semibold ${
                        isDarkMode ? 'text-[#8E8E93]' : 'text-[#8E8E93]'
                      }`}
                    >
                      Meta Semestre
                    </span>
                    <span className="font-bold tabular-nums">3.50</span>
                  </div>
                  <div>
                    <span
                      className={`block text-[10px] uppercase font-semibold ${
                        isDarkMode ? 'text-[#8E8E93]' : 'text-[#8E8E93]'
                      }`}
                    >
                      Mínima Aprob.
                    </span>
                    <span className="font-bold tabular-nums">3.00</span>
                  </div>
                  <div>
                    <span
                      className={`block text-[10px] uppercase font-semibold ${
                        isDarkMode ? 'text-[#8E8E93]' : 'text-[#8E8E93]'
                      }`}
                    >
                      Proyección Fin
                    </span>
                    <span className="font-bold text-[#30D158] tabular-nums">
                      4.38
                    </span>
                  </div>
                </div>
              </div>

              {/* Progressive Disclosure Toggle (Apple Style Segmented) */}
              <div className="flex items-center justify-between mb-3 px-1">
                <h2
                  className={`text-xs font-semibold uppercase tracking-wider ${
                    isDarkMode ? 'text-[#8E8E93]' : 'text-[#8E8E93]'
                  }`}
                >
                  Tus Materias ({INITIAL_SUBJECTS.length})
                </h2>
                <button
                  onClick={() => setShowDetailedMode(!showDetailedMode)}
                  className={`text-xs font-semibold flex items-center gap-1 transition ${
                    isDarkMode ? 'text-[#0A84FF]' : 'text-[#007AFF]'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  {showDetailedMode ? 'Vista Compacta' : 'Detallar Evaluaciones'}
                </button>
              </div>

              {/* Apple Inset Grouped Table / Cards */}
              <div
                className={`rounded-3xl overflow-hidden divide-y transition-all ${
                  isDarkMode
                    ? 'bg-[#1C1C1E] divide-white/[0.08] border border-white/[0.08]'
                    : 'bg-white divide-black/[0.05] shadow-sm border border-black/[0.04]'
                }`}
              >
                {INITIAL_SUBJECTS.map((subject) => {
                  const Icon = subject.icon;
                  const isExpanded =
                    expandedSubject === subject.id || showDetailedMode;

                  return (
                    <div key={subject.id} className="transition-colors">
                      {/* Row Item Header */}
                      <div
                        onClick={() =>
                          setExpandedSubject(
                            expandedSubject === subject.id ? null : subject.id
                          )
                        }
                        className={`p-4 flex items-center justify-between cursor-pointer transition active:bg-black/5 dark:active:bg-white/5`}
                      >
                        <div className="flex items-center gap-3">
                          {/* Apple App-like Squircle Icon Badge */}
                          <div
                            className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-sm"
                            style={{ backgroundColor: subject.color }}
                          >
                            <Icon className="w-5 h-5" />
                          </div>

                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-semibold text-sm tracking-tight">
                                {subject.name}
                              </h3>
                              {subject.status === 'warning' && (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#FF9500]/15 text-[#FF9500]">
                                  Atención
                                </span>
                              )}
                            </div>
                            <p
                              className={`text-xs ${
                                isDarkMode ? 'text-[#8E8E93]' : 'text-[#8E8E93]'
                              }`}
                            >
                              {subject.code} • Peso {subject.weight}%
                            </p>
                          </div>
                        </div>

                        {/* Grade & Chevron */}
                        <div className="flex items-center gap-2.5 text-right">
                          <div>
                            <span className="font-bold text-base tabular-nums">
                              {subject.currentGrade.toFixed(1)}
                            </span>
                            <span
                              className={`block text-[10px] ${
                                isDarkMode ? 'text-[#8E8E93]' : 'text-[#8E8E93]'
                              }`}
                            >
                              Req. {subject.requiredExamGrade.toFixed(1)}
                            </span>
                          </div>
                          <ChevronRight
                            className={`w-4 h-4 transition-transform duration-200 ${
                              isExpanded ? 'rotate-90' : ''
                            } ${isDarkMode ? 'text-[#8E8E93]' : 'text-[#C7C7CC]'}`}
                          />
                        </div>
                      </div>

                      {/* Expanded Section (Evaluations & Simulator) */}
                      {isExpanded && (
                        <div
                          className={`px-4 pb-4 pt-1 transition-all ${
                            isDarkMode ? 'bg-[#151516]' : 'bg-[#F9F9FB]'
                          }`}
                        >
                          <div
                            className={`p-3 rounded-2xl mb-3 text-xs ${
                              isDarkMode
                                ? 'bg-[#2C2C2E]/60 text-white'
                                : 'bg-white text-black shadow-sm'
                            }`}
                          >
                            <div className="flex justify-between items-center mb-2 font-semibold text-[11px] uppercase tracking-wider text-[#8E8E93]">
                              <span>Desglose de notas</span>
                              <span>Ponderación</span>
                            </div>
                            <div className="space-y-2">
                              {subject.evaluations.map((ev, i) => (
                                <div
                                  key={i}
                                  className="flex items-center justify-between"
                                >
                                  <div className="flex items-center gap-2">
                                    <span
                                      className={`w-1.5 h-1.5 rounded-full ${
                                        ev.score !== null
                                          ? 'bg-[#30D158]'
                                          : 'bg-[#FF9500]'
                                      }`}
                                    />
                                    <span>{ev.name}</span>
                                  </div>
                                  <div className="flex items-center gap-3">
                                    <span className="text-[#8E8E93] text-[11px]">
                                      {ev.weight}%
                                    </span>
                                    <span className="font-semibold tabular-nums w-8 text-right">
                                      {ev.score !== null ? ev.score.toFixed(1) : '—'}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Interactive Apple-style Slider Simulator */}
                          <div
                            className={`p-3 rounded-2xl text-xs ${
                              isDarkMode
                                ? 'bg-[#2C2C2E]/60 text-white'
                                : 'bg-white text-black shadow-sm'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <span className="font-semibold flex items-center gap-1.5">
                                <Sliders className="w-3.5 h-3.5 text-[#007AFF]" />
                                Simulador de Examen Final
                              </span>
                              <span className="font-bold text-[#007AFF] text-sm tabular-nums">
                                {simulatedGrade.toFixed(1)}
                              </span>
                            </div>

                            {/* Apple slider */}
                            <input
                              type="range"
                              min="0"
                              max="5"
                              step="0.1"
                              value={simulatedGrade}
                              onChange={(e) =>
                                setSimulatedGrade(parseFloat(e.target.value))
                              }
                              className="w-full accent-[#007AFF] cursor-pointer h-2 bg-black/10 dark:bg-white/20 rounded-lg appearance-none"
                            />

                            <div className="mt-2 flex justify-between text-[11px] text-[#8E8E93]">
                              <span>Si sacas {simulatedGrade.toFixed(1)}:</span>
                              <span className="font-semibold text-black dark:text-white">
                                {simulatedGrade >= subject.requiredExamGrade ? (
                                  <span className="text-[#30D158] flex items-center gap-1">
                                    <CheckCircle2 className="w-3 h-3" /> Materia
                                    Aprobada
                                  </span>
                                ) : (
                                  <span className="text-[#FF453A] flex items-center gap-1">
                                    <AlertCircle className="w-3 h-3" /> Por debajo
                                    de la meta
                                  </span>
                                )}
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Apple HIG Info Pill */}
              <div
                className={`mt-6 p-4 rounded-3xl flex items-start gap-3 text-xs ${
                  isDarkMode
                    ? 'bg-[#1C1C1E] text-[#8E8E93] border border-white/[0.08]'
                    : 'bg-white text-[#636366] shadow-sm border border-black/[0.04]'
                }`}
              >
                <Info className="w-4 h-4 text-[#007AFF] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-black dark:text-white mb-0.5">
                    Principios de Diseño Apple aplicados:
                  </p>
                  <p>
                    Tipografía nativa San Francisco con jerarquía Large Title y
                    tablas con cifras tabulares; tarjetas inset con curvatura
                    continua (squircles); colores semánticos con contraste
                    accesible; y selector de períodos estilo segmented control.
                  </p>
                </div>
              </div>
            </div>

            {/* Apple Floating Glass Tab Bar */}
            <div
              className={`absolute bottom-0 left-0 right-0 px-6 py-3.5 backdrop-blur-2xl border-t transition-colors z-40 flex justify-around items-center ${
                isDarkMode
                  ? 'bg-[#1C1C1E]/80 border-white/10 text-white'
                  : 'bg-white/80 border-black/10 text-black'
              }`}
            >
              <button className="flex flex-col items-center gap-0.5 text-[#007AFF]">
                <TrendingUp className="w-5 h-5" />
                <span className="text-[10px] font-semibold">Resumen</span>
              </button>
              <button
                className={`flex flex-col items-center gap-0.5 transition ${
                  isDarkMode ? 'text-[#8E8E93]' : 'text-[#8E8E93]'
                }`}
              >
                <BookOpen className="w-5 h-5" />
                <span className="text-[10px] font-medium">Materias</span>
              </button>
              <button
                className={`flex flex-col items-center gap-0.5 transition ${
                  isDarkMode ? 'text-[#8E8E93]' : 'text-[#8E8E93]'
                }`}
              >
                <Sliders className="w-5 h-5" />
                <span className="text-[10px] font-medium">Simulador</span>
              </button>
              <button
                className={`flex flex-col items-center gap-0.5 transition ${
                  isDarkMode ? 'text-[#8E8E93]' : 'text-[#8E8E93]'
                }`}
              >
                <Sparkles className="w-5 h-5" />
                <span className="text-[10px] font-medium">Metas</span>
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
