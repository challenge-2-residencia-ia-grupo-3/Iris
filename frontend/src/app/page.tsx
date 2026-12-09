"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Contrast,
  Eye,
  EyeOff,
  FolderClock,
  Home,
  Info,
  Loader2,
  Lock,
  Mail,
  Moon,
  Sun,
  User,
} from "lucide-react";
import { AccessibilityTriggerButton } from "@/components/AccessibilityTriggerButton";
import { IrisEyeMark } from "@/components/IrisEyeMark";
import { IrisIntroOverlay } from "@/components/iris-intro/IrisIntroOverlay";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { AuthApiError, buildGoogleOAuthStartUrl } from "@/services/authApi";

type AuthMode = "login" | "register";

interface FormErrors {
  name?: string;
  email?: string;
  password?: string;
  general?: string;
}

/**
 * Tela de Login / Autenticação da Plataforma Íris (/)
 * - Porta de entrada exclusiva do sistema.
 * - Após autenticação bem-sucedida, direciona o docente para a Home interna (/inicio).
 */
export default function HomePage() {
  const router = useRouter();
  const { darkMode, toggleDarkMode, highContrast, toggleHighContrast } = useTheme();
  const { teacher, isAuthenticated, isLoading: authLoading, providers, login, register, logout } = useAuth();

  const [showIntro, setShowIntro] = useState(true);
  const [loginRevealed, setLoginRevealed] = useState(false);
  const [mode, setMode] = useState<AuthMode>("login");
  const [nomeExibicao, setNomeExibicao] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (mode === "register") {
      const trimmedName = nomeExibicao.trim();
      if (trimmedName.length < 2 || trimmedName.length > 100) {
        newErrors.name = "Informe um nome de exibição entre 2 e 100 caracteres.";
      }
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      newErrors.email = "Informe seu e-mail para acessar.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      newErrors.email = "Formato de e-mail inválido. Exemplo: docente@escola.edu.br";
    }

    if (!password) {
      newErrors.password = "Informe sua senha para continuar.";
    } else if (mode === "register" && password.length < 8) {
      newErrors.password = "A senha deve ter no mínimo 8 caracteres para cadastro.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInfoMessage(null);

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    setErrors({});
    try {
      const trimmedEmail = email.trim();
      if (mode === "register") {
        await register(trimmedEmail, nomeExibicao.trim(), password);
      } else {
        await login(trimmedEmail, password);
      }
      router.push("/inicio");
    } catch (err) {
      if (err instanceof AuthApiError) {
        setErrors({ general: err.message });
      } else {
        setErrors({
          general: "Não foi possível autenticar no momento. Você pode continuar no Modo Convidado.",
        });
      }
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    window.location.assign(buildGoogleOAuthStartUrl("/inicio"));
  };

  const handleSwitchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrors({});
    setInfoMessage(null);
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNomeExibicao(e.target.value);
    if (errors.name) {
      setErrors((prev) => ({ ...prev, name: undefined }));
    }
  };

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
    if (errors.email) {
      setErrors((prev) => ({ ...prev, email: undefined }));
    }
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(e.target.value);
    if (errors.password) {
      setErrors((prev) => ({ ...prev, password: undefined }));
    }
  };

  return (
    <>
      {showIntro && (
        <IrisIntroOverlay
          onExitStart={() => setLoginRevealed(true)}
          onFinished={() => {
            setLoginRevealed(true);
            setShowIntro(false);
          }}
        />
      )}

      <div
        aria-hidden={showIntro}
        className="relative overflow-hidden min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-[#FDF6F6] dark:bg-[#150429] text-[#16062C] dark:text-[#F5EDF0] antialiased selection:bg-[#D13B1E]/20 selection:text-[#D13B1E]"
      >
        {/* ========================================================================= */}
        {/* LADO ESQUERDO: Apresentação da Íris (Identidade Visual & Órbitas)           */}
        {/* ========================================================================= */}
        <aside
          aria-label="Apresentação da plataforma Íris"
          className="relative flex flex-col justify-center bg-[#150429] text-white px-8 py-12 sm:px-14 lg:px-16 xl:px-20 overflow-hidden dark:lg:overflow-visible min-h-[460px] lg:min-h-screen select-none"
        >
          {/* Camada gráfica orbital de fundo */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden dark:lg:overflow-visible"
          >
            {/* Arco roxo luminoso + arco fino coral + esfera coral luminosa (canto superior esquerdo) */}
            <svg
              className="absolute top-0 left-0 w-[340px] h-[340px] sm:w-[420px] sm:h-[420px] pointer-events-none"
              viewBox="0 0 420 420"
              fill="none"
            >
              <defs>
                <radialGradient id="login-orb-glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#FF6B35" stopOpacity="0.85" />
                  <stop offset="35%" stopColor="#F2542D" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#F2542D" stopOpacity="0" />
                </radialGradient>
              </defs>

              <circle
                cx="0"
                cy="-35"
                r="245"
                stroke="#6D28D9"
                strokeWidth="1.5"
                strokeOpacity="0.8"
              />
              <circle
                cx="-18"
                cy="108"
                r="106"
                stroke="#E85D2A"
                strokeWidth="1.1"
                strokeOpacity="0.45"
              />
              <g
                className="iris-orb-pulse motion-reduce:animate-none"
                style={{ transformOrigin: "78px 62px" }}
              >
                <circle cx="78" cy="62" r="32" fill="url(#login-orb-glow)" />
                <circle cx="78" cy="62" r="8.5" fill="#F55928" />
              </g>
            </svg>

            {/* Esfera translúcida com halo laranja giratório (canto inferior direito) */}
            <svg
              className="absolute bottom-0 right-0 w-[260px] h-[260px] sm:w-[320px] sm:h-[320px] pointer-events-none dark:lg:overflow-visible"
              viewBox="0 0 320 320"
              fill="none"
            >
              <defs>
                <linearGradient id="login-planet-fill" x1="0%" y1="0%" x2="85%" y2="85%">
                  <stop offset="0%" stopColor="#2D4C6E" stopOpacity="0.30" />
                  <stop offset="55%" stopColor="#162442" stopOpacity="0.15" />
                  <stop offset="100%" stopColor="#0D0E26" stopOpacity="0.05" />
                </linearGradient>
                <linearGradient id="login-halo-sweep" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#EC5829" stopOpacity="0" />
                  <stop offset="38%" stopColor="#EC5829" stopOpacity="0.85" />
                  <stop offset="52%" stopColor="#FF8A5B" stopOpacity="1" />
                  <stop offset="100%" stopColor="#EC5829" stopOpacity="0" />
                </linearGradient>
                <filter id="login-halo-blur" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="3.5" />
                </filter>
              </defs>
              <circle
                cx="260"
                cy="305"
                r="195"
                fill="url(#login-planet-fill)"
                stroke="#EC5829"
                strokeWidth="1.5"
                strokeOpacity="0.22"
              />
              <g
                className="iris-halo-spin motion-reduce:animate-none"
                style={{ transformOrigin: "260px 305px" }}
              >
                <circle
                  cx="260"
                  cy="305"
                  r="195"
                  stroke="url(#login-halo-sweep)"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray="300 925"
                  filter="url(#login-halo-blur)"
                  opacity="0.75"
                />
                <circle
                  cx="260"
                  cy="305"
                  r="195"
                  stroke="url(#login-halo-sweep)"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeDasharray="300 925"
                />
              </g>
            </svg>
          </div>

          {/* Bloco de Textos centralizado */}
          <div
            className={`relative z-10 max-w-[460px] my-auto transition-opacity duration-500 ease-out delay-150 motion-reduce:transition-none ${
              loginRevealed ? "opacity-100" : "opacity-0"
            }`}
          >
            <p className="mt-5 sm:mt-6 text-xs sm:text-[13px] font-semibold tracking-[0.08em] uppercase text-[#E55A2E]">
              PLATAFORMA INTELIGENTE PARA PROFESSORES
            </p>
            <div
              className="mt-2.5 mb-5 sm:mb-6 w-[52px] h-[3.5px] bg-[#EC5526] rounded-[1px]"
              aria-hidden="true"
            />

            <h1 className="text-4xl sm:text-[2.75rem] lg:text-[3.1rem] xl:text-[3.4rem] font-extrabold leading-[1.08] tracking-[-0.025em] text-white">
              Amplie as formas
              <br />
              de aprender.
              <br />
              <span className="text-[#EC5526]">Adapte materiais.</span>
            </h1>

            <p className="mt-5 sm:mt-6 text-sm sm:text-[15.5px] text-[#D8D2E3] font-normal leading-[1.6] max-w-[385px]">
              A Íris usa inteligência artificial para adaptar materiais do Ensino
              Fundamental II às diferentes necessidades dos seus alunos.
            </p>
          </div>
        </aside>

        {/* ========================================================================= */}
        {/* LADO DIREITO: Autenticação & Acessibilidade                                 */}
        {/* ========================================================================= */}
        <main
          id="conteudo-principal"
          className="relative flex flex-col justify-between p-6 sm:p-8 lg:px-14 lg:py-7 bg-[#FDF6F6] dark:bg-transparent min-h-[540px] lg:min-h-screen transition-colors duration-200"
        >
          {/* Canto superior direito: Central de Acessibilidade, Alto Contraste e alternância de tema */}
          <div
            className={`relative z-10 w-full flex flex-wrap items-center justify-end gap-2 transition-opacity duration-500 ease-out delay-100 motion-reduce:transition-none ${
              loginRevealed ? "opacity-100" : "opacity-0"
            }`}
          >
            <AccessibilityTriggerButton variant="login" />

            <button
              type="button"
              onClick={toggleHighContrast}
              aria-pressed={highContrast}
              aria-label="Alternar modo de alto contraste"
              title="Alternar modo de alto contraste (WCAG 2.1 AA)"
              className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 px-3 rounded-full text-xs font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D13B1E] cursor-pointer ${
                highContrast
                  ? "bg-[#0D0221] text-white border-[#0D0221] dark:bg-white dark:text-[#0D0221] dark:border-white"
                  : "bg-white/90 dark:bg-[#0D0221]/90 text-[#0D0221] dark:text-white border-black/15 dark:border-white/20 hover:border-[#D13B1E]"
              }`}
            >
              <Contrast
                className={`w-4 h-4 ${highContrast ? "text-white dark:text-[#0D0221]" : "text-[#B53319] dark:text-[#FF8A70]"}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline leading-none">Alto Contraste</span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={darkMode}
              aria-label={
                darkMode
                  ? "Modo escuro ativado. Pressione Enter ou Espaço para mudar para o modo claro."
                  : "Modo claro ativado. Pressione Enter ou Espaço para mudar para o modo escuro."
              }
              onClick={toggleDarkMode}
              className="inline-flex min-h-[44px] min-w-[44px] items-center p-[4px] rounded-full bg-[#16062C] dark:bg-[#231044] border border-[#16062C] dark:border-white/25 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D13B1E] focus-visible:ring-offset-2 transition-all cursor-pointer"
            >
              <span
                className={`px-2.5 py-2 rounded-full transition-all flex items-center justify-center ${
                  !darkMode
                    ? "bg-white text-[#16062C] shadow-sm"
                    : "text-white/75"
                }`}
                aria-hidden="true"
              >
                <Sun className="w-4 h-4" />
              </span>
              <span
                className={`px-2.5 py-2 rounded-full transition-all flex items-center justify-center ${
                  darkMode
                    ? "bg-white text-[#16062C] shadow-sm"
                    : "text-white"
                }`}
                aria-hidden="true"
              >
                <Moon className="w-4 h-4" />
              </span>
            </button>
          </div>

          {/* Área centralizada do Formulário */}
          <div
            className={`relative z-10 w-full max-w-[420px] mx-auto my-auto py-2 sm:py-3 space-y-4 transition-opacity duration-500 ease-out delay-[220ms] motion-reduce:transition-none ${
              loginRevealed ? "opacity-100" : "opacity-0"
            }`}
          >
            {/* Logo oficial da Íris no lado claro */}
            <div
              data-testid="logo-lado-claro"
              className="inline-flex items-center gap-3 select-none"
            >
              <IrisEyeMark className="w-[68px] h-[44px] shrink-0" />
              <span className="text-[2.45rem] font-normal tracking-[-0.02em] text-[#16062C] dark:text-white leading-none">
                Íris
              </span>
            </div>

            {!authLoading && isAuthenticated && teacher ? (
              <div className="rounded-2xl bg-white dark:bg-[#0D0221] border border-[#335C67]/25 dark:border-white/15 p-6 shadow-sm space-y-5">
                <div className="space-y-1">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#335C67] dark:text-[#9fd0de]">
                    Sessão ativa
                  </p>
                  <h2 className="text-2xl font-extrabold text-[#16062C] dark:text-white">
                    Olá, {teacher.nome_exibicao}
                  </h2>
                  <p className="text-xs text-[#544C66] dark:text-white/75">{teacher.email}</p>
                </div>

                <div className="space-y-3">
                  <Link
                    href="/inicio"
                    className="w-full min-h-[44px] py-3 px-5 rounded-lg bg-[#D13B1E] hover:bg-[#B73318] active:bg-[#9E2B14] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D13B1E] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0D0221]"
                  >
                    <Home className="w-4 h-4" aria-hidden="true" />
                    <span>Ir para Início</span>
                  </Link>
                  <Link
                    href="/etapa-1"
                    className="w-full min-h-[44px] py-3 px-5 rounded-lg bg-[#335C67] hover:bg-[#274851] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#335C67] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0D0221]"
                  >
                    <span>Nova Adaptação (Etapa 1)</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/historico"
                    className="w-full min-h-[44px] py-2.5 px-4 rounded-lg border border-[#335C67]/30 dark:border-white/20 text-xs font-bold text-[#16062C] dark:text-white hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D13B1E]"
                  >
                    <FolderClock className="w-4 h-4" aria-hidden="true" />
                    <span>Minhas Atividades</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => logout()}
                    className="w-full min-h-[44px] py-2.5 px-4 rounded-lg border border-[#DDD6DF] dark:border-white/20 text-xs font-bold text-[#16062C] dark:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D13B1E]"
                  >
                    Sair e trocar de conta
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Cabeçalho do formulário */}
                <div className="space-y-1.5">
                  <h2 className="text-[1.85rem] sm:text-[2rem] font-extrabold tracking-tight text-[#16062C] dark:text-white leading-tight">
                    {mode === "login" ? "Acesse sua conta" : "Crie sua conta docente"}
                  </h2>
                  <p className="text-[15px] text-[#544C66] dark:text-white/75 font-normal leading-snug max-w-[340px]">
                    {mode === "login"
                      ? "Entre para continuar criando caminhos de aprendizagem."
                      : "Salve suas atividades sanitizadas com privacidade Zero-Database de estudantes."}
                  </p>
                </div>

                {/* Feedback Geral de Erro (se houver) */}
                {errors.general && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs sm:text-sm font-medium"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{errors.general}</span>
                  </div>
                )}

                {infoMessage && (
                  <div
                    role="status"
                    className="flex items-start gap-2.5 p-3.5 rounded-lg bg-[#335C67]/10 dark:bg-[#335C67]/25 border border-[#335C67]/30 text-[#16062C] dark:text-white text-xs sm:text-sm"
                  >
                    <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#335C67] dark:text-[#9FD0DE]" aria-hidden="true" />
                    <span>{infoMessage}</span>
                  </div>
                )}

                <form
                  onSubmit={handleLoginSubmit}
                  noValidate
                  className="space-y-3"
                  aria-label="Formulário de acesso à plataforma Íris"
                >
                  {mode === "register" && (
                    <div className="space-y-1.5">
                      <label
                        htmlFor="register-name"
                        className="block text-[13px] font-bold text-[#16062C] dark:text-white"
                      >
                        Nome de exibição
                      </label>
                      <div className="relative flex items-center">
                        <User
                          className="w-[17px] h-[17px] stroke-[1.6] text-[#5B526B] dark:text-white/60 absolute left-3.5 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          id="register-name"
                          name="nome_exibicao"
                          type="text"
                          autoComplete="name"
                          required
                          minLength={2}
                          maxLength={100}
                          value={nomeExibicao}
                          onChange={handleNameChange}
                          placeholder="Ex.: Profa. Marina Alves"
                          aria-invalid={errors.name ? "true" : "false"}
                          aria-describedby={errors.name ? "register-name-error" : undefined}
                          disabled={isLoading}
                          className={`w-full min-h-[44px] pl-11 pr-4 py-2.5 sm:py-3 rounded-lg bg-white dark:bg-[#0D0221] border ${
                            errors.name
                              ? "border-red-500 dark:border-red-500 focus:border-red-600 focus:ring-red-500/25"
                              : "border-[#DDD6DF] dark:border-white/20 focus:border-[#D13B1E] focus:ring-[#D13B1E]/20"
                          } text-sm text-[#16062C] dark:text-white placeholder:text-[#6E667A] dark:placeholder:text-white/65 focus:ring-2 focus:outline-none transition-colors disabled:opacity-60 disabled:cursor-not-allowed`}
                        />
                      </div>
                      {errors.name && (
                        <p
                          id="register-name-error"
                          role="alert"
                          className="flex items-center gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400 mt-1"
                        >
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{errors.name}</span>
                        </p>
                      )}
                    </div>
                  )}

                  {/* 1. Campo E-mail */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="login-email"
                      className="block text-[13px] font-bold text-[#16062C] dark:text-white"
                    >
                      E-mail
                    </label>
                    <div className="relative flex items-center">
                      <Mail
                        className="w-[17px] h-[17px] stroke-[1.6] text-[#5B526B] dark:text-white/60 absolute left-3.5 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="login-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={handleEmailChange}
                        placeholder="Seu e-mail"
                        aria-invalid={errors.email ? "true" : "false"}
                        aria-describedby={errors.email ? "login-email-error" : undefined}
                        disabled={isLoading}
                        className={`w-full min-h-[44px] pl-11 pr-4 py-2.5 sm:py-3 rounded-lg bg-white dark:bg-[#0D0221] border ${
                          errors.email
                            ? "border-red-500 dark:border-red-500 focus:border-red-600 focus:ring-red-500/25"
                            : "border-[#DDD6DF] dark:border-white/20 focus:border-[#D13B1E] focus:ring-[#D13B1E]/20"
                        } text-sm text-[#16062C] dark:text-white placeholder:text-[#6E667A] dark:placeholder:text-white/65 focus:ring-2 focus:outline-none transition-colors disabled:opacity-60 disabled:cursor-not-allowed`}
                      />
                    </div>
                    {errors.email && (
                      <p
                        id="login-email-error"
                        role="alert"
                        className="flex items-center gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400 mt-1"
                      >
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{errors.email}</span>
                      </p>
                    )}
                  </div>

                  {/* 2. Campo Senha */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="login-password"
                      className="block text-[13px] font-bold text-[#16062C] dark:text-white"
                    >
                      Senha{" "}
                      {mode === "register" && (
                        <span className="font-normal text-[#544C66] dark:text-white/75">(mínimo 8 caracteres)</span>
                      )}
                    </label>
                    <div className="relative flex items-center">
                      <Lock
                        className="w-[17px] h-[17px] stroke-[1.6] text-[#5B526B] dark:text-white/60 absolute left-3.5 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="login-password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete={mode === "register" ? "new-password" : "current-password"}
                        required
                        value={password}
                        onChange={handlePasswordChange}
                        placeholder="Sua senha"
                        aria-invalid={errors.password ? "true" : "false"}
                        aria-describedby={errors.password ? "login-password-error" : undefined}
                        disabled={isLoading}
                        className={`w-full min-h-[44px] pl-11 pr-12 py-2.5 sm:py-3 rounded-lg bg-white dark:bg-[#0D0221] border ${
                          errors.password
                            ? "border-red-500 dark:border-red-500 focus:border-red-600 focus:ring-red-500/25"
                            : "border-[#DDD6DF] dark:border-white/20 focus:border-[#D13B1E] focus:ring-[#D13B1E]/20"
                        } text-sm text-[#16062C] dark:text-white placeholder:text-[#6E667A] dark:placeholder:text-white/65 focus:ring-2 focus:outline-none transition-colors disabled:opacity-60 disabled:cursor-not-allowed`}
                      />

                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Ocultar senha" : "Exibir senha em texto claro"}
                        aria-pressed={showPassword}
                        disabled={isLoading}
                        className="absolute right-1 min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-[#5B526B] dark:text-white/60 hover:text-[#16062C] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D13B1E] transition-colors"
                      >
                        {showPassword ? (
                          <EyeOff className="w-[17px] h-[17px] stroke-[1.6]" aria-hidden="true" />
                        ) : (
                          <Eye className="w-[17px] h-[17px] stroke-[1.6]" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    {errors.password && (
                      <p
                        id="login-password-error"
                        role="alert"
                        className="flex items-center gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400 mt-1"
                      >
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{errors.password}</span>
                      </p>
                    )}
                  </div>

                  {/* Link "Esqueci minha senha" */}
                  {mode === "login" && (
                    <div className="flex justify-end -mt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setInfoMessage(
                            "A recuperação automática por e-mail ainda não está configurada. Você pode entrar com Google ou continuar no Modo Convidado."
                          )
                        }
                        className="min-h-[44px] inline-flex items-center px-2 text-xs font-medium text-[#4E2BC8] dark:text-[#A894FF] underline underline-offset-2 hover:text-[#3A1FA3] dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D13B1E] rounded-sm transition-colors cursor-pointer"
                      >
                        Esqueci minha senha
                      </button>
                    </div>
                  )}

                  {/* Botão principal "Entrar" / "Criar conta" */}
                  <button
                    type="submit"
                    disabled={isLoading}
                    aria-busy={isLoading}
                    className="w-full min-h-[46px] py-2.5 px-6 rounded-lg bg-[#D13B1E] hover:bg-[#B73318] active:bg-[#9E2B14] text-white font-semibold text-base flex items-center justify-center gap-2 shadow-[0_8px_18px_-4px_rgba(209,59,30,0.45)] hover:shadow-[0_10px_22px_-4px_rgba(209,59,30,0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D13B1E] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#150429] disabled:opacity-75 disabled:cursor-not-allowed transition-all cursor-pointer group"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none shrink-0" aria-hidden="true" />
                        <span>{mode === "login" ? "Entrando..." : "Criando conta..."}</span>
                      </>
                    ) : (
                      <>
                        <span>{mode === "login" ? "Entrar" : "Criar conta"}</span>
                        <ArrowRight
                          className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-1"
                          aria-hidden="true"
                        />
                      </>
                    )}
                  </button>
                </form>

                {/* Separador e Login OAuth Google / Modo Convidado */}
                <div className="relative flex items-center py-0.5">
                  <div className="flex-grow border-t border-[#DDD6DF] dark:border-white/15" />
                  <span className="mx-3 text-[11px] font-medium uppercase tracking-wider text-[#6B627D] dark:text-white/70">
                    ou
                  </span>
                  <div className="flex-grow border-t border-[#DDD6DF] dark:border-white/15" />
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={!providers.google_enabled}
                    onClick={handleGoogleLogin}
                    title={!providers.google_enabled ? "Login com Google indisponível neste ambiente" : undefined}
                    className="w-full min-h-[44px] py-2 px-5 rounded-lg bg-white dark:bg-white/[0.04] border border-[#DDD6DF] dark:border-white/15 hover:bg-[#F7F1F4] dark:hover:bg-white/[0.08] disabled:opacity-55 disabled:cursor-not-allowed text-sm font-semibold text-[#16062C] dark:text-white flex items-center justify-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D13B1E] transition-colors cursor-pointer"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                      />
                    </svg>
                    <span>Continuar com Google</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => router.push("/etapa-1")}
                    className="w-full min-h-[44px] py-2 px-4 rounded-lg border border-transparent hover:border-[#4E2BC8]/20 hover:bg-[#4E2BC8]/[0.06] dark:hover:border-white/15 dark:hover:bg-white/[0.06] text-xs sm:text-[13px] font-semibold text-[#4E2BC8] dark:text-[#A894FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D13B1E] transition-colors cursor-pointer"
                  >
                    Continuar sem conta (Modo Convidado — 100% em memória)
                  </button>
                </div>

                {/* Alternância Login / Cadastro */}
                <p className="pt-1 text-center text-sm text-[#4E4660] dark:text-white/75">
                  {mode === "login" ? (
                    <>
                      Ainda não tem conta?{" "}
                      <button
                        type="button"
                        onClick={() => handleSwitchMode("register")}
                        className="min-h-[44px] inline-flex items-center px-2 font-bold text-[#4E2BC8] dark:text-[#A894FF] underline underline-offset-2 hover:text-[#3A1FA3] dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D13B1E] rounded-sm transition-colors cursor-pointer"
                      >
                        Criar conta
                      </button>
                    </>
                  ) : (
                    <>
                      Já tem uma conta?{" "}
                      <button
                        type="button"
                        onClick={() => handleSwitchMode("login")}
                        className="min-h-[44px] inline-flex items-center px-2 font-bold text-[#4E2BC8] dark:text-[#A894FF] underline underline-offset-2 hover:text-[#3A1FA3] dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D13B1E] rounded-sm transition-colors cursor-pointer"
                      >
                        Entrar
                      </button>
                    </>
                  )}
                </p>
              </>
            )}
          </div>

          <div aria-hidden="true" className="hidden" />
        </main>
      </div>
    </>
  );
}
