"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { startRegistration, startAuthentication } from "@simplewebauthn/browser";

export default function LoginForm() {
  const [step, setStep] = useState(1);
  const [carnet, setCarnet] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [isWebauthnRegistered, setIsWebauthnRegistered] = useState<boolean | null>(null);

  useEffect(() => {
    if (step === 4) {
      fetch('/api/webauthn/check').then(r => r.json()).then(d => {
        setIsWebauthnRegistered(d.registered);
      });
    }
  }, [step]);

  const handleIdentify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ carnet }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Error al verificar usuario");
      setStep(2);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ carnet, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Contraseña incorrecta");
      
      const otpRes = await fetch("/api/auth/send-otp", { method: "POST" });
      if (!otpRes.ok) throw new Error("Error enviando correo OTP");

      setStep(3);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ codigo: otp }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "OTP incorrecto");
      
      setStep(4);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleWebAuthn = async () => {
    setError("");
    setLoading(true);
    try {
      if (isWebauthnRegistered) {
        const resp = await fetch('/api/webauthn/authenticate/generate-options');
        const opts = await resp.json();
        const authResp = await startAuthentication({ optionsJSON: opts });
        const verificationResp = await fetch('/api/webauthn/authenticate/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(authResp),
        });
        const verification = await verificationResp.json();
        if (verification.verified) window.location.href = '/dashboard';
        else throw new Error("Fallo en la verificación biométrica");
      } else {
        const resp = await fetch('/api/webauthn/register/generate-options');
        const opts = await resp.json();
        const attResp = await startRegistration({ optionsJSON: opts });
        const verificationResp = await fetch('/api/webauthn/register/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(attResp),
        });
        const verification = await verificationResp.json();
        if (verification.verified) window.location.href = '/dashboard';
        else throw new Error("Fallo en el registro biométrico");
      }
    } catch (err: any) {
      setError(err.message || "Cancelado o error en el sensor");
    } finally {
      setLoading(false);
    }
  };

  const getStatus = (nodeStep: number) => {
    const activeMapping = { 1: step <= 2, 2: step === 3, 3: step === 4 };
    const completedMapping = { 1: step > 2, 2: step > 3, 3: step > 4 };
    if (completedMapping[nodeStep as keyof typeof completedMapping]) return 'completed';
    if (activeMapping[nodeStep as keyof typeof activeMapping]) return 'active';
    return 'pending';
  };

  const nexusNodes = [
    { id: 1, title: 'Identidad', desc: 'Algo que sé (Contraseña/PIN)' },
    { id: 2, title: 'Verificación', desc: 'Algo que tengo (Código OTP)' },
    { id: 3, title: 'Confianza', desc: 'Algo que soy (Biometría)' }
  ];

  return (
    <div className="flex flex-col md:flex-row w-full min-h-screen font-sans">
      
      {/* LEFT PANE: SECURITY NEXUS */}
      <div className="w-full md:w-[40%] bg-[var(--color-navy-900)] text-white p-12 md:p-16 flex flex-col justify-center relative">
        <div className="relative z-10 max-w-sm mx-auto w-full">
          <div className="mb-20">
            <h1 className="text-[10px] font-bold tracking-[0.2em] text-[var(--color-steel-gray)] uppercase mb-2">Autenticación</h1>
            <p className="text-3xl font-light font-display">Proceso MFA</p>
          </div>

          <div className="relative">
            {/* The vertical connection line */}
            <div className="absolute left-3 top-2 bottom-2 w-[1px] bg-white/10 z-0"></div>

            <div className="flex flex-col gap-12 relative z-10">
              {nexusNodes.map((node) => {
                const status = getStatus(node.id);
                return (
                  <div key={node.id} className="flex items-start gap-8 group">
                    <div className="relative mt-1.5 flex flex-col items-center">
                      
                      {/* Node Circle */}
                      <div className={cn(
                        "w-6 h-6 rounded-full flex items-center justify-center relative z-10 transition-all duration-500",
                        status === 'completed' ? "bg-[var(--color-secure-emerald)]" :
                        status === 'active' ? "bg-[var(--color-auth-gold)]" :
                        "bg-[var(--color-navy-900)] border border-white/20"
                      )}>
                        {status === 'active' && (
                          <div className="absolute inset-0 rounded-full animate-pulse-3 pointer-events-none" />
                        )}
                        {status === 'completed' && <Check className="w-3.5 h-3.5 text-[var(--color-navy-900)]" />}
                      </div>
                      
                      {/* Dynamic completion line */}
                      {status === 'completed' && node.id !== 3 && (
                        <motion.div 
                          initial={{ height: 0 }} 
                          animate={{ height: "48px" }} 
                          transition={{ duration: 0.5 }}
                          className="absolute top-6 w-[1px] bg-[var(--color-secure-emerald)] z-0" 
                        />
                      )}
                    </div>
                    
                    <div className="flex flex-col">
                      <h3 className={cn(
                        "font-light text-xl transition-colors duration-300",
                        status === 'active' ? "text-white" :
                        status === 'completed' ? "text-[var(--color-secure-emerald)]" :
                        "text-white/40"
                      )}>
                        {node.title}
                      </h3>
                      <p className="text-white/40 text-sm mt-1">{node.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT PANE: INTERACTIVE FORMS */}
      <div className="w-full md:w-[60%] bg-[var(--color-clean-white)] flex flex-col justify-center p-12 md:p-24 z-20">
        <div className="w-full max-w-sm mx-auto">
          
          <AnimatePresence mode="wait">
            {error && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mb-8 text-red-500 text-sm font-medium border-l-2 border-red-500 pl-4 py-1"
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="relative">
            <AnimatePresence mode="wait" custom={step}>
              
              {step === 1 && (
                <motion.form
                  key="step1"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  onSubmit={handleIdentify}
                  className="flex flex-col gap-10"
                >
                  <div>
                    <h2 className="text-2xl font-light text-[var(--color-navy-900)] mb-2 font-display">Identificación</h2>
                    <p className="text-gray-500 text-sm">Ingresa tu número de carnet para continuar.</p>
                  </div>

                  <div className="space-y-2 border-b border-gray-300 focus-within:border-[var(--color-auth-gold)] transition-colors pb-1">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Carnet</label>
                    <input
                      type="text"
                      value={carnet}
                      onChange={(e) => setCarnet(e.target.value)}
                      placeholder="Ej. 123456"
                      className="w-full bg-transparent py-1 text-lg text-[var(--color-navy-900)] placeholder:text-gray-300 focus:outline-none"
                      required
                    />
                  </div>
                  
                  <button
                    type="submit"
                    disabled={loading || !carnet}
                    className="mt-4 w-full bg-[var(--color-navy-900)] hover:bg-black text-white py-3.5 text-sm tracking-widest font-medium uppercase transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Siguiente"}
                  </button>
                </motion.form>
              )}

              {step === 2 && (
                <motion.form
                  key="step2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  onSubmit={handlePassword}
                  className="flex flex-col gap-10"
                >
                  <div>
                    <h2 className="text-2xl font-light text-[var(--color-navy-900)] mb-2 font-display">Contraseña</h2>
                    <p className="text-gray-500 text-sm">Verificando identidad para: <span className="font-medium text-[var(--color-navy-900)]">{carnet}</span></p>
                  </div>

                  <div className="space-y-2 border-b border-gray-300 focus-within:border-[var(--color-auth-gold)] transition-colors pb-1">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Contraseña</label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-transparent py-1 text-lg text-[var(--color-navy-900)] placeholder:text-gray-300 focus:outline-none"
                      required
                    />
                  </div>
                  
                  <div className="flex gap-4 mt-4">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="px-6 py-3.5 text-xs uppercase tracking-widest text-gray-400 hover:text-[var(--color-navy-900)] font-medium transition-colors"
                    >
                      Atrás
                    </button>
                    <button
                      type="submit"
                      disabled={loading || !password}
                      className="flex-1 bg-[var(--color-navy-900)] hover:bg-black text-white py-3.5 text-sm tracking-widest font-medium uppercase transition-all disabled:opacity-50 flex items-center justify-center"
                    >
                      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Verificar"}
                    </button>
                  </div>
                </motion.form>
              )}

              {step === 3 && (
                <motion.form
                  key="step3"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  onSubmit={handleOTP}
                  className="flex flex-col gap-10"
                >
                  <div>
                    <h2 className="text-2xl font-light text-[var(--color-navy-900)] mb-2 font-display">Código de Seguridad</h2>
                    <p className="text-gray-500 text-sm">Ingresa el código OTP enviado a tu correo.</p>
                  </div>
                  
                  <div className="space-y-2 border-b border-gray-300 focus-within:border-[var(--color-auth-gold)] transition-colors pb-1">
                    <input
                      type="text"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="000000"
                      maxLength={6}
                      className="w-full bg-transparent py-2 text-center tracking-[0.5em] text-3xl font-mono text-[var(--color-navy-900)] placeholder:text-gray-200 focus:outline-none"
                      required
                    />
                  </div>
                  
                  <button
                    type="submit"
                    disabled={loading || otp.length < 6}
                    className="mt-4 w-full bg-[var(--color-navy-900)] hover:bg-black text-white py-3.5 text-sm tracking-widest font-medium uppercase transition-all disabled:opacity-50 flex items-center justify-center"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Validar"}
                  </button>
                </motion.form>
              )}

              {step === 4 && (
                <motion.div
                  key="step4"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="flex flex-col gap-10"
                >
                  <div>
                    <h2 className="text-2xl font-light text-[var(--color-navy-900)] mb-2 font-display">Biometría</h2>
                    <p className="text-gray-500 text-sm">Último factor de autenticación requerido.</p>
                  </div>
                  
                  <div className="py-8 flex flex-col items-center justify-center text-center">
                    {isWebauthnRegistered === null ? (
                      <div className="flex flex-col items-center gap-4 text-gray-400">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span className="text-sm">Consultando estado...</span>
                      </div>
                    ) : (
                      <div className="w-full flex flex-col items-center">
                        <p className="text-sm text-gray-500 mb-8 max-w-[250px]">
                          {isWebauthnRegistered 
                            ? "Confirma tu identidad usando el sensor de tu dispositivo (WebAuthn)."
                            : "Registra este dispositivo para habilitar el acceso seguro."}
                        </p>
                        
                        <button
                          onClick={handleWebAuthn}
                          disabled={loading}
                          className="w-full bg-[var(--color-navy-900)] hover:bg-black text-[var(--color-auth-gold)] py-4 text-sm tracking-widest font-medium uppercase transition-all disabled:opacity-50 flex justify-center items-center"
                        >
                          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 
                            (isWebauthnRegistered ? "Escanear Biometría" : "Registrar Dispositivo")}
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

        </div>
      </div>
    </div>
  );
}
