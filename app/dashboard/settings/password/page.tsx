"use client";

import { useState, useEffect } from "react";
import { KeyRound, Loader2, Check, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  changePassword,
  getPasswordStatus,
  forgotPassword,
  verifyResetOTP,
  resetPassword,
} from "@/app/actions/auth";
import { toast } from "sonner";
import { useTranslation } from "@/hooks/use-translation";

export default function PasswordSettingsPage() {
  const { t } = useTranslation();
  const [hasPassword, setHasPassword] = useState<boolean | null>(null);
  const [userEmail, setUserEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  // Forgot password inline flow
  const [forgotMode, setForgotMode] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpVerified, setOtpVerified] = useState(false);

  useEffect(() => {
    getPasswordStatus().then((res) => {
      setHasPassword(res.hasPassword);
      setUserEmail(res.email);
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((hasPassword && !currentPassword) || !newPassword || !confirmPassword) {
      toast.error(t.settings.password.allRequired);
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error(t.settings.password.mismatch);
      return;
    }

    if (newPassword.length < 6) {
      toast.error(t.settings.password.tooShort);
      return;
    }

    try {
      setLoading(true);
      const res = await changePassword({
        currentPassword: hasPassword ? currentPassword : "",
        newPassword,
      });
      if (res.success) {
        toast.success(hasPassword ? t.settings.password.success : "Password berhasil dibuat!");
        setHasPassword(true);
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        toast.error(res.error || t.settings.password.failed);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleStartForgot = async () => {
    if (!userEmail) {
      toast.error("Email akun tidak ditemukan");
      return;
    }
    setLoading(true);
    try {
      const res = await forgotPassword(userEmail);
      if (res.success) {
        toast.success(res.message || "Kode OTP dikirim! Silakan minta kode ke admin.");
        setForgotMode(true);
        setOtpVerified(false);
        setOtp("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        toast.error(res.error || "Gagal mengirim permintaan reset password");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userEmail || otp.length < 6) return;
    setLoading(true);
    try {
      const res = await verifyResetOTP(userEmail, otp);
      if (res.success) {
        toast.success("OTP terverifikasi! Silakan buat password baru.");
        setOtpVerified(true);
      } else {
        toast.error(res.error || "Kode OTP tidak valid atau sudah kadaluarsa");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || !confirmPassword) {
      toast.error("Semua kolom harus diisi");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Konfirmasi password baru tidak cocok");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("Password baru minimal 6 karakter");
      return;
    }
    setLoading(true);
    try {
      const res = await resetPassword(userEmail, otp, newPassword);
      if (res.success) {
        toast.success("Password berhasil direset!");
        setForgotMode(false);
        setOtpVerified(false);
        setOtp("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        toast.error(res.error || "Gagal mereset password");
      }
    } finally {
      setLoading(false);
    }
  };

  if (hasPassword === null) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-2xl animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-black italic uppercase tracking-tight flex items-center gap-3">
          <KeyRound className="h-8 w-8 text-primary" />
          {forgotMode
            ? "Reset Password"
            : hasPassword
            ? t.settings.password.title
            : "Buat Password Baru"}
        </h1>
        <p className="text-muted-foreground text-xs font-bold uppercase tracking-widest mt-1">
          {forgotMode
            ? otpVerified
              ? "Masukkan password baru untuk akun Anda"
              : "Verifikasi kode OTP sebelum membuat password baru"
            : hasPassword
            ? t.settings.password.subtitle
            : "Buat kata sandi untuk akun Anda"}
        </p>
      </div>

      <div className="space-y-6">
        {forgotMode ? (
          <form
            onSubmit={otpVerified ? handleResetPassword : handleVerifyOtp}
            className="space-y-5"
          >
            <button
              type="button"
              onClick={() => {
                setForgotMode(false);
                setOtpVerified(false);
                setOtp("");
              }}
              className="text-xs text-primary hover:underline flex items-center font-bold"
            >
              <ArrowLeft className="mr-1 h-3.5 w-3.5" /> Kembali
            </button>

            {!otpVerified ? (
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Kode OTP
                </label>
                <Input
                  type="text"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  placeholder="6 digit kode OTP"
                  className="rounded-xl h-11 text-center text-xl tracking-[0.4em] font-mono bg-background/50"
                  disabled={loading}
                  autoFocus
                />
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {t.settings.password.new}
                  </label>
                  <Input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={t.settings.password.newPlaceholder}
                    className="rounded-xl h-11 text-sm bg-background/50"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {t.settings.password.confirm}
                  </label>
                  <Input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={t.settings.password.confirmPlaceholder}
                    className="rounded-xl h-11 text-sm bg-background/50"
                  />
                </div>
              </>
            )}

            <Button
              type="submit"
              disabled={loading || (!otpVerified && otp.length < 6)}
              className="w-full sm:w-auto rounded-xl font-bold h-11 px-8 text-xs uppercase tracking-wider"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Check className="h-4 w-4 mr-2" />}
              {otpVerified ? "Reset Password" : "Verifikasi OTP"}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {hasPassword && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {t.settings.password.current}
                  </label>
                  <button
                    type="button"
                    onClick={handleStartForgot}
                    disabled={loading}
                    className="text-xs text-primary hover:underline font-bold"
                  >
                    {t.common.auth.forgotPassword}
                  </button>
                </div>
                <Input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="rounded-xl h-11 text-sm bg-background/50"
                />
              </div>
            )}

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {hasPassword ? t.settings.password.new : t.common.auth.password}
              </label>
              <Input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t.settings.password.newPlaceholder}
                className="rounded-xl h-11 text-sm bg-background/50"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {hasPassword ? t.settings.password.confirm : t.common.auth.confirmPassword}
              </label>
              <Input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={t.settings.password.confirmPlaceholder}
                className="rounded-xl h-11 text-sm bg-background/50"
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto rounded-xl font-bold h-11 px-8 text-xs uppercase tracking-wider"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Check className="h-4 w-4 mr-2" />}
              {hasPassword ? t.settings.password.submit : "Buat Password"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
