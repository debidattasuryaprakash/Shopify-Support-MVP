"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, CircleAlert, X } from "lucide-react";

type Toast = {
  id: string;
  title: string;
  description?: string;
  variant?: "success" | "error" | "info";
};

type ToastContextValue = {
  showToast: (input: Omit<Toast, "id">) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((input: Omit<Toast, "id">) => {
    const id = crypto.randomUUID();
    setToasts((current) => [...current, { id, ...input }]);

    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, 3200);
  }, []);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed bottom-6 right-6 z-[100] flex w-full max-w-sm flex-col gap-3">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              initial={{ opacity: 0, y: 16 }}
              className="pointer-events-auto rounded-[1.75rem] border border-slate-200 bg-white/95 p-4 shadow-xl shadow-slate-950/10 backdrop-blur"
            >
              <div className="flex items-start gap-3">
                {toast.variant === "error" ? (
                  <CircleAlert className="mt-0.5 h-5 w-5 text-rose-500" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-500" />
                )}
                <div className="flex-1">
                  <p className="font-medium text-slate-950">{toast.title}</p>
                  {toast.description ? <p className="mt-1 text-sm text-slate-600">{toast.description}</p> : null}
                </div>
                <button
                  className="text-slate-400 transition-colors hover:text-slate-700"
                  onClick={() => setToasts((current) => current.filter((item) => item.id !== toast.id))}
                  type="button"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error("useToast must be used within ToastProvider");
  }

  return context;
}
