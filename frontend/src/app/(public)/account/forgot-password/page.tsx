"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail, ArrowRight, ArrowLeft, CheckCircle2, ShieldCheck, KeyRound } from "lucide-react";
import Breadcrumbs from "@/components/storefront/Breadcrumbs";
import { requestForgotPassword } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setLoading(true);

    const res = await requestForgotPassword(email.trim());
    setLoading(false);

    if (res.success) {
      setSuccessMsg(res.message || "Password reset instructions have been dispatched.");
    } else {
      setErrorMsg(res.error || "Failed to submit request.");
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 space-y-6">
      <Breadcrumbs items={[{ label: "Client Portal", href: "/account/login" }, { label: "Forgotten Password" }]} />

      <div className="bg-card border border-line p-6 sm:p-8 rounded-lg shadow-sm space-y-6">
        <div className="text-center space-y-1">
          <div className="w-12 h-12 bg-raise text-fg-2 rounded-md flex items-center justify-center mx-auto mb-2">
            <KeyRound className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-fg">Forgotten Password</h1>
          <p className="text-xs text-fg-2">
            Enter your registered school, corporate, or buyer account email address.
          </p>
        </div>

        {successMsg ? (
          <div className="bg-ok/10 border border-ok/30 text-ok p-4 rounded-md text-xs space-y-3">
            <div className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="w-4 h-4 text-ok" />
              <span>Reset Request Dispatched</span>
            </div>
            <p className="leading-relaxed">
              If an account is associated with <strong>{email}</strong>, a password reset link has been dispatched to your inbox.
            </p>
            <div className="pt-2">
              <Link
                href="/account/login"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-fg hover:underline"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Return to Login</span>
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs sm:text-sm">
            {errorMsg && (
              <div className="bg-bad/10 border border-bad/40 text-bad p-3 rounded-md text-xs font-semibold">
                {errorMsg}
              </div>
            )}

            <div>
              <label htmlFor="field-registered-email-address" className="block font-bold text-fg mb-1">Registered Email Address</label>
              <div className="relative">
                <input id="field-registered-email-address"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="procurement@school.edu.in"
                  className="w-full bg-raise border border-line focus:border-fg focus:bg-card rounded-md pl-9 pr-3 py-2.5 text-fg outline-none"
                />
                <Mail className="w-4 h-4 text-fg-3 absolute left-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-brand hover:bg-brand-hover text-on-brand py-3 rounded-md font-bold text-xs sm:text-sm transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? <span>Dispatching link...</span> : <span>Send Password Reset Link</span>}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        <div className="text-center pt-2 border-t border-line text-xs text-fg-2 flex items-center justify-between">
          <Link href="/account/login" className="text-fg-3 hover:text-fg flex items-center gap-1 font-semibold">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Login</span>
          </Link>

          <Link href="/corporate" className="text-fg-2 font-bold hover:underline">
            New Bulk Inquiry
          </Link>
        </div>
      </div>
    </div>
  );
}
