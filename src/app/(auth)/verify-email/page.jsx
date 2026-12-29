"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import toast from "react-hot-toast";
import { MailCheck, RefreshCw, ShieldCheck, ArrowRight } from "lucide-react";
import authService from "@/services/auth.service";
import { useAuthStore } from "@/store/authStore";
import { DASHBOARD_KEYS } from "@/hooks/dashboard/dashboardOverview.utils";
import { Card, CardContent } from "@/components/ui/card";

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <VerifyEmailContent />
    </Suspense>
  );
}

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { user, setUser } = useAuthStore();

  const rawRedirect = searchParams.get("redirect") || "/dashboard/user";
  const emailParam = searchParams.get("email") || user?.email || "";
  const initialSentParam = searchParams.get("sent");

  const [otp, setOtp] = useState("");
  const [email, setEmail] = useState(emailParam);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState("");
  const [deliveryNotice, setDeliveryNotice] = useState(
    initialSentParam === "false"
      ? "We could not deliver your verification code automatically. Please click Resend Code to try again."
      : ""
  );

  useEffect(() => {
    if (!email && user?.email) {
      setEmail(user.email);
    }
  }, [user, email]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const getSafeDestination = () => {
    if (user?.role === "admin") return "/dashboard/admin";
    const isScanRedirect = rawRedirect.startsWith("/t/") || rawRedirect.startsWith("/tag/");
    if (rawRedirect.startsWith("/dashboard/admin") || rawRedirect.startsWith("/admin") || isScanRedirect) {
      return "/dashboard/user";
    }
    return rawRedirect.startsWith("/") ? rawRedirect : "/dashboard/user";
  };

  useEffect(() => {
    if (user?.isEmailVerified) {
      router.replace(getSafeDestination());
    }
  }, [user?.isEmailVerified]);

  const handleOtpChange = (e) => {
    const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 6);
    setOtp(digitsOnly);
    if (error) setError("");
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    if (isVerifying) return;

    if (!/^\d{6}$/.test(otp)) {
      const msg = "Please enter the 6-digit verification code sent to your email.";
      setError(msg);
      toast.error(msg);
      return;
    }

    setIsVerifying(true);
    setError("");

    try {
      const res = await authService.verifyEmail({
        otp,
        ...(email ? { email: email.trim() } : {}),
      });

      const verifiedUser = res?.data?.user;
      if (verifiedUser) {
        setUser(verifiedUser);
      }
      queryClient.invalidateQueries({ queryKey: DASHBOARD_KEYS.overview });

      const claimed = res?.data?.guestClaimResult;
      if (claimed && (claimed.ordersClaimed > 0 || claimed.tagsClaimed > 0)) {
        toast.success(
          `Email verified! Claimed ${claimed.ordersClaimed || 0} order(s) and ${claimed.tagsClaimed || 0} tag(s).`,
          { duration: 5000 }
        );
      } else {
        toast.success("Email verified successfully!");
      }

      router.push(getSafeDestination());
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Invalid or expired verification code.";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (isResending || cooldown > 0) return;
    setIsResending(true);
    setError("");
    setDeliveryNotice("");
    try {
      const res = await authService.resendVerification(email ? { email: email.trim() } : {});
      const payload = res?.data || {};

      if (payload.alreadyVerified) {
        toast.success("Your email is already verified.");
        router.replace(getSafeDestination());
        return;
      }

      if (payload.sent === true) {
        toast.success("A new 6-digit verification code has been sent to your email.");
        setCooldown(60);
      } else if (payload.simulated === true) {
        const msg = "Email delivery is simulated in local development because SMTP is not configured.";
        setDeliveryNotice(msg);
        toast(msg);
      } else {
        const msg = "Verification email could not be delivered right now. Please try again.";
        setError(msg);
        toast.error(msg);
      }
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Unable to resend verification code right now.";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md rounded-2xl border border-border/80 bg-card shadow-xl">
        <CardContent className="p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 border border-accent/20 text-accent">
              <MailCheck size={28} />
            </div>
            <h1 className="text-2xl font-bold text-foreground">Verify Your Email</h1>
            <p className="text-sm text-foreground-secondary">
              Enter the 6-digit verification code sent to{" "}
              <span className="font-medium text-foreground">{email || "your email"}</span>.
            </p>
          </div>

          {deliveryNotice && !error && (
            <div className="rounded-lg border border-warning-border bg-warning-subtle px-3.5 py-2.5 text-sm text-warning">
              {deliveryNotice}
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive">
              {error}
            </div>
          )}

          <form onSubmit={handleVerify} className="space-y-4">
            {!user && (
              <div>
                <label className="block text-xs font-medium text-foreground-secondary mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="w-full h-11 px-3.5 rounded-md border border-border bg-background text-foreground text-sm focus:outline-none focus:border-accent"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-foreground-secondary mb-1.5">
                6-Digit Verification Code
              </label>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={otp}
                onChange={handleOtpChange}
                placeholder="000000"
                className="w-full h-14 text-center text-2xl font-mono font-bold tracking-[0.5em] rounded-md border border-border bg-background text-foreground focus:outline-none focus:border-accent"
              />
            </div>

            <button
              type="submit"
              disabled={isVerifying || otp.length !== 6}
              className="w-full h-12 rounded-md bg-accent text-accent-foreground font-semibold text-sm flex items-center justify-center gap-2 hover:bg-accent/90 transition disabled:opacity-50 cursor-pointer"
            >
              <ShieldCheck size={16} />
              {isVerifying ? "Verifying..." : "Verify Email"}
            </button>
          </form>

          <div className="flex items-center justify-between pt-2 border-t border-border/60 text-xs">
            <button
              type="button"
              onClick={handleResend}
              disabled={isResending || cooldown > 0}
              className="inline-flex items-center gap-1.5 font-medium text-accent hover:underline disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw size={13} className={isResending ? "animate-spin" : ""} />
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend Code"}
            </button>

            <Link
              href={getSafeDestination()}
              className="inline-flex items-center gap-1 text-foreground-secondary hover:text-foreground"
            >
              Continue to Dashboard
              <ArrowRight size={13} />
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
