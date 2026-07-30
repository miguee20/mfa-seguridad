"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { KeyRound, UserCircle2, ArrowRight, Loader2, ShieldCheck, Mail, Fingerprint, LockKeyhole } from "lucide-react";
import { cn } from "@/lib/utils";

export default function LoginForm() {
  const [step, setStep] = useState(1);
  const [carnet, setCarnet] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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
      
      // Send OTP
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

  return (
    <div className="w-full max-w-md mx-auto p-8 rounded-3xl bg-white/10 backdrop-blur-2xl border border-white/20 shadow-[0_8px_32px_0_rgba(0,0,0,0.3)]">
      <div className="flex flex-col items-center mb-8">
        <div className="w-16 h-16 bg-gradient-to-tr from-blue-500 to-purple-500 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-purple-500/30">
          <ShieldCheck className="w-8 h-8 text-white" />
        </div>
        <h2 className="text-2xl font-bold text-white tracking-tight">Acceso Seguro</h2>
        <p className="text-gray-400 text-sm mt-2 text-center">Autenticación Multifactor Requerida</p>
      </div>

      <AnimatePresence mode="wait">
        {error && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mb-6 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm text-center"
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative overflow-hidden">
        <AnimatePresence mode="wait" custom={step}>
          {step === 1 && (
            <motion.form
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              onSubmit={handleIdentify}
              className="flex flex-col gap-4"
            >
              <div className="space-y-1">
                <label className="text-xs font-medium text-gray-400 uppercase tracking-wider pl-1">Identificación</label>
                <div className="relative">
                  <UserCircle2 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    value={carnet}
                    onChange={(e) => setCarnet(e.target.value)}
                    placeholder="Ingresa tu carnet"
                    className="w-full bg-black/20 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
                    required
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading || !carnet}
                className="mt-4 w-full bg-white text-black hover:bg-gray-100 rounded-xl py-3 font-semibold flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                  <>Continuar <ArrowRight className="w-4 h-4" /></>
                )}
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
              className="flex flex-col gap-4"
            >
              <div className="space-y-1">
                <label className="text-xs font-medium text-gray-400 uppercase tracking-wider pl-1">Contraseña</label>
                <div className="relative">
                  <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Ingresa tu contraseña"
                    className="w-full bg-black/20 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
                    required
                  />
                </div>
              </div>
              <div className="flex gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-white font-medium transition-all"
                >
                  Volver
                </button>
                <button
                  type="submit"
                  disabled={loading || !password}
                  className="flex-1 bg-white text-black hover:bg-gray-100 rounded-xl py-3 font-semibold flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Verificar"}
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
              className="flex flex-col gap-4"
            >
              <div className="text-center mb-2">
                <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Mail className="w-6 h-6 text-purple-400" />
                </div>
                <h3 className="text-white font-medium">Revisa tu correo</h3>
                <p className="text-gray-400 text-xs mt-1">Hemos enviado un código de seguridad a tu bandeja de entrada.</p>
              </div>
              
              <div className="space-y-1">
                <div className="relative">
                  <LockKeyhole className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="Código de 6 dígitos"
                    maxLength={6}
                    className="w-full bg-black/20 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all text-center tracking-widest text-lg"
                    required
                  />
                </div>
              </div>
              
              <button
                type="submit"
                disabled={loading || otp.length < 6}
                className="mt-4 w-full bg-white text-black hover:bg-gray-100 rounded-xl py-3 font-semibold flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Validar Código"}
              </button>
            </motion.form>
          )}

          {step === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="text-center py-6"
            >
              <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
                <Fingerprint className="w-8 h-8 text-blue-400" />
              </div>
              <h3 className="text-white font-medium text-lg">Verificación Biométrica</h3>
              <p className="text-gray-400 text-sm mt-2">Usa tu huella, FaceID o PIN del dispositivo para finalizar.</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      
      {/* Step Indicators */}
      <div className="flex justify-center gap-2 mt-8">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className={cn(
              "h-1.5 rounded-full transition-all duration-300",
              step === i ? "w-8 bg-purple-500" : 
              step > i ? "w-4 bg-purple-500/50" : "w-4 bg-white/10"
            )}
          />
        ))}
      </div>
    </div>
  );
}
