"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, ArrowRight, CheckCircle2, ShieldCheck, KeyRound } from "lucide-react";
import Breadcrumbs from "@/components/storefront/Breadcrumbs";
import { confirmPasswordReset } from "@/lib/api";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const uid = searchParams.get("uid") || "";
  const token = searchParams.get("token") || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (newPassword.length < 8) {
      setErrorMsg("Password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setLoading(true);
    const res = await confirmPasswordReset({ uid, token, new_password: newPassword });
    setLoading(false);

    if (res.success) {
      setSuccess(true);
    } else {
      setErrorMsg(res.error || "Failed to reset password. Link may have expired.");
    }
  };

  return (
    <div className="bg-card border border-line p-6 sm:p-8 rounded-lg shadow-sm space-y-6">
      <div className="text-center space-y-1">
        <div className="w-12 h-12 bg-raise text-fg-2 rounded-md flex items-center justify-center mx-auto mb-2">
          <KeyRound className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-extrabold text-fg">Set New Password</h1>
        <p className="text-xs text-fg-2">
          Enter your new account password below to regain access.
        </p>
      </div>

      {success ? (
        <div className="bg-ok/10 border border-ok/30 text-ok p-5 rounded-md text-center space-y-3">
          <CheckCircle2 className="w-10 h-10 text-ok mx-auto" />
          <h3 className="font-bold text-sm">Password Reset Successful!</h3>
          <p className="text-xs text-fg-2">
            Your password has been securely updated. You can now log into your client orders dashboard.
          </p>
          <div className="pt-2">
            <Link
              href="/account/login"
              className="inline-block bg-brand hover:bg-brand-hover text-on-brand px-5 py-2.5 rounded-md text-xs font-bold transition-all shadow-sm"
            >
              Log in to My Account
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
            <label htmlFor="field-new-password" className="block font-bold text-fg mb-1">New Password *</label>
            <div className="relative">
              <input id="field-new-password"
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full bg-raise border border-line focus:border-fg focus:bg-card rounded-md pl-9 pr-3 py-2.5 text-fg outline-none"
              />
              <Lock className="w-4 h-4 text-fg-3 absolute left-3 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <div>
            <label htmlFor="field-confirm-new-password" className="block font-bold text-fg mb-1">Confirm New Password *</label>
            <div className="relative">
              <input id="field-confirm-new-password"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full bg-raise border border-line focus:border-fg focus:bg-card rounded-md pl-9 pr-3 py-2.5 text-fg outline-none"
              />
              <Lock className="w-4 h-4 text-fg-3 absolute left-3 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !uid || !token}
            title={!uid || !token ? "Open the link from your reset email" : undefined}
            className="w-full bg-brand hover:bg-brand-hover text-on-brand py-3 rounded-md font-bold text-xs sm:text-sm transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading ? <span>Updating password...</span> : <span>Save New Password</span>}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      )}

      <div className="text-center pt-2 border-t border-line text-xs text-fg-2">
        <Link href="/account/login" className="text-fg-3 hover:text-fg font-semibold underline">
          Back to Login
        </Link>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="max-w-md mx-auto px-4 py-12 space-y-6">
      <Breadcrumbs items={[{ label: "Client Portal", href: "/account/login" }, { label: "Reset Password" }]} />
      <Suspense fallback={<div className="p-12 text-center text-xs text-fg-3">Loading reset form...</div>}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
