"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { 
  loginWithPassword, 
  loginWithGoogle,
  sendVerificationOTP, 
  verifyOTPAndLogin,
  forgotPassword,
  resetPassword 
} from "@/app/actions/messaging";
import { verifyResetOTP, verifyGoogleForReset } from "@/app/actions/auth";
import { GoogleOAuthProvider, GoogleLogin, type CredentialResponse } from "@react-oauth/google";
import { 
  generateAuthenticationOptionsAction, 
  verifyAuthenticationAction
} from "@/app/actions/webauthn";
import { verifyTOTPCode } from "@/app/actions/totp";
import { startAuthentication } from "@simplewebauthn/browser";
import { Loader2, ArrowLeft, Mail, ShieldCheck, Key, Lock, Eye, EyeOff, Fingerprint, Smartphone, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useProfileStore } from "@/store/use-profile-store";
import { useTranslation } from "@/hooks/use-translation";

function LoginForm() {
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const router = useRouter();
  
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [mode, setMode] = useState<"password" | "otp" | "forgot" | "passkey-2fa" | "register">("password");
  const [forgotEligible, setForgotEligible] = useState(false);
  const [step, setStep] = useState(1); // 1: Input, 2: Verification
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);

  const [isNewUserFromContact, setIsNewUserFromContact] = useState(false);
  const [totp2faUserId, setTotp2faUserId] = useState("");
  
  // MFA Sub-steps: "choice", "totp", "admin-otp"
  const [mfaSubStep, setMfaSubStep] = useState<"choice" | "totp" | "admin-otp">("choice");
  const [isAdminOtpRequested, setIsAdminOtpRequested] = useState(false);

  // MFA Enrollment Prompt
  const { setActiveTab } = useProfileStore();
  const [showMfaPrompt, setShowMfaPrompt] = useState(false);

  const callbackUrl = searchParams?.get("callbackUrl") || "/dashboard";

  useEffect(() => {
    const emailParam = searchParams?.get("email");
    if (emailParam) setEmail(emailParam);
  }, [searchParams]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (countdown > 0) timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  // Handle Google Login
  const handleGoogleSuccess = async (credentialResponse: CredentialResponse) => {
    if (!credentialResponse?.credential) {
      toast.error(t.common.auth.googleAuthFailed);
      return;
    }

    setLoading(true);
    try {
      const res = await loginWithGoogle(credentialResponse.credential);
      if (res.success) {
        toast.success(t.common.auth.welcomeBack);
        router.push(callbackUrl);
        router.refresh();
      } else {
        toast.error(res.error || t.common.auth.googleLoginFailed);
      }
    } catch (err) {
      console.error(err);
      toast.error(t.common.auth.googleLoginError);
    } finally {
      setLoading(false);
    }
  };

  // Handle Login with Password
  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setLoading(true);
    try {
      const res = await loginWithPassword(email, password);
      if (res.success) {
        if (res.requires2FA) {
          toast.info(t.common.auth.securityVerificationRequired);
          setMode("passkey-2fa");
          setStep(2);
          setMfaSubStep("choice");
          if (res.userId) setTotp2faUserId(res.userId);
        } else {
          // No MFA required, check if we should show enrollment prompt
           const shouldPrompt = res.user?.showMfaEnrollment;
           if (shouldPrompt) {
             setShowMfaPrompt(true);
           } else {
             toast.success(t.common.auth.welcomeBack);
             router.push(callbackUrl);
             router.refresh();
           }
        }
      } else {
        toast.error(res.error || t.common.auth.loginFailed);
      }
    } catch (err) {
      toast.error(t.common.auth.somethingWentWrong);
    } finally {
      setLoading(false);
    }
  };

  // Handle Passkey Authentication
  const handlePasskeyAuth = async (targetEmail?: string) => {
    const mailToUse = targetEmail || email;
    if (!mailToUse) {
      toast.error(t.common.auth.enterEmailFirst);
      return;
    }

    setLoading(true);
    try {
      const optionsResult = await generateAuthenticationOptionsAction(mailToUse);
      if (!optionsResult.success || !optionsResult.options) {
        toast.error(optionsResult.error);
        return;
      }

      const assertionRes = await startAuthentication({ optionsJSON: optionsResult.options });
      
      const verificationResult = await verifyAuthenticationAction(assertionRes);
      if (verificationResult.success) {
        toast.success(t.common.auth.authenticatedSuccess);
        router.push(callbackUrl);
        router.refresh();
      } else {
        toast.error(verificationResult.error);
      }
    } catch (error: unknown) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : t.common.auth.passkeyAuthFailed);
    } finally {
      setLoading(false);
    }
  };

  // Handle OTP Request (Standard flow)
  const handleRequestOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    try {
      const res = await sendVerificationOTP(email);
      if (res.success) {
        toast.success(res.message || t.common.auth.otpRequested);
        // If registering, we know they are a new user. 
        if (mode === "register") {
          setIsNewUserFromContact(true); // Reusing this state to ensure they enter a new password
        }
        setStep(2);
        setCountdown(60);
      } else {
        toast.error(res.error || t.common.auth.otpGenerateFailed);
      }
    } catch (err) {
      toast.error(t.common.auth.somethingWentWrong);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!otp || otp.length < 6) return;
    if (isNewUserFromContact || mode === "register") {
      if (!password || password.length < 6) {
        toast.error(t.common.auth.passwordMinLength);
        return;
      }
      if (password !== confirmNewPassword) {
        toast.error(t.common.auth.confirmPasswordMismatch);
        return;
      }
    }
    
    setLoading(true);
    try {
      const res = await verifyOTPAndLogin(email, otp, isNewUserFromContact ? password : undefined);
      if (res.success) {
        toast.success(t.common.auth.verifiedSuccess);
        router.push(callbackUrl);
        router.refresh();
      } else {
        toast.error(res.error || t.common.auth.invalidOtp);
      }
    } catch (err) {
      toast.error(t.common.auth.verificationFailed);
    } finally {
      setLoading(false);
    }
  };

  // Handle TOTP Verification (2FA)
  const handleVerifyTOTP = async () => {
    if (!otp || otp.length < 6) return;
    setLoading(true);
    try {
      const res = await verifyTOTPCode(totp2faUserId, otp);
      if (res.success) {
        toast.success(t.common.auth.verifiedSuccess);
        router.push(callbackUrl);
        router.refresh();
      } else {
        toast.error(res.error || t.common.auth.invalidAuthenticatorCode);
      }
    } catch (err) {
      toast.error(t.common.auth.verifyCodeFailed);
    } finally {
      setLoading(false);
    }
  };

  // Handle Forgot Password
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    try {
      const res = await forgotPassword(email);
      if (res.success) {
        toast.success(res.message || t.common.auth.resetRequestSent);
        setForgotEligible(false);
        setStep(2);
        setCountdown(60);
      } else {
        toast.error(res.error || t.common.auth.resetRequestFailed);
      }
    } catch (err) {
      toast.error(t.common.auth.somethingWentWrong);
    } finally {
      setLoading(false);
    }
  };

  // Verify Reset OTP eligibility before allowing password change
  const handleVerifyResetOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || otp.length < 6) return;
    setLoading(true);
    try {
      const res = await verifyResetOTP(email, otp);
      if (res.success) {
        toast.success(t.common.auth.resetOtpVerified);
        setForgotEligible(true);
      } else {
        toast.error(res.error || t.common.auth.resetOtpInvalid);
      }
    } catch (err) {
      toast.error(t.common.auth.resetOtpVerifyFailed);
    } finally {
      setLoading(false);
    }
  };

  // Verify Google account eligibility for password reset
  const handleGoogleResetSuccess = async (credentialResponse: CredentialResponse) => {
    if (!credentialResponse.credential) {
      toast.error(t.common.auth.googleAuthFailed);
      return;
    }
    setLoading(true);
    try {
      const res = await verifyGoogleForReset(credentialResponse.credential);
      if (res.success && res.email && res.resetToken) {
        setEmail(res.email);
        setOtp(res.resetToken);
        setForgotEligible(true);
        setStep(2);
        toast.success(t.common.auth.googleResetVerified);
      } else {
        toast.error(res.error || t.common.auth.googleResetIneligible);
      }
    } catch (err) {
      toast.error(t.common.auth.googleResetVerifyFailed);
    } finally {
      setLoading(false);
    }
  };

  // Handle Reset Password
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp || !password || !confirmNewPassword) return;
    if (password !== confirmNewPassword) {
      toast.error(t.common.auth.confirmPasswordMismatch);
      return;
    }
    setLoading(true);
    try {
      const res = await resetPassword(email, otp, password);
      if (res.success) {
        toast.success(t.common.auth.passwordResetSuccess);
        setMode("password");
        setStep(1);
        setForgotEligible(false);
        setPassword("");
        setConfirmNewPassword("");
        setOtp("");
      } else {
        toast.error(res.error || t.common.auth.resetFailed);
      }
    } catch (err) {
      toast.error(t.common.auth.resetFailed);
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!email || countdown > 0) return;
    setLoading(true);
    try {
      const res = mode === "forgot" ? await forgotPassword(email) : await sendVerificationOTP(email);
      if (res.success) {
        toast.success(res.message || t.common.auth.resendCodeSent);
        setCountdown(60);
      } else {
        toast.error(res.error || t.common.auth.resendCodeGenerateFailed);
      }
    } catch (err) {
      toast.error(t.common.auth.resendCodeFailed);
    } finally {
      setLoading(false);
    }
  };

  const requestAdminOtp = async () => {
    setLoading(true);
    try {
      const res = await sendVerificationOTP(email);
      if (res.success) {
        toast.success(t.common.auth.adminOtpRequested);
        setIsAdminOtpRequested(true);
        setMfaSubStep("admin-otp");
        setCountdown(60);
        setOtp("");
      } else {
        toast.error(res.error);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSkipMfa = async () => {
    setLoading(true);
    try {
      const dismissedAt = new Date().toISOString();
      const response = await fetch("/api/mfa/dismiss", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dismissedAt }),
      });

      const dismissResult = await response.json();
      if (!response.ok || !dismissResult.success) {
        toast.error(dismissResult.error || t.common.auth.mfaDismissFailed);
        return;
      }

      setShowMfaPrompt(false);
      toast.success(t.common.auth.welcomeBack);
      router.push(callbackUrl);
      router.refresh();
    } catch (error) {
      toast.error(t.common.auth.mfaSkipFailed);
    } finally {
      setLoading(false);
    }
  };

  const handleActivateMfaNow = () => {
    setActiveTab("security");
    router.push("/dashboard/profile");
    router.refresh();
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4 relative">
      <Dialog open={showMfaPrompt} onOpenChange={(open) => !open && handleSkipMfa()}>
        <DialogContent className="max-w-sm rounded-2xl text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand/15 text-brand-text">
            <ShieldCheck className="h-7 w-7" />
          </span>
          <DialogTitle className="text-xl">{t.common.auth.mfaTitle}</DialogTitle>
          <DialogDescription>{t.common.auth.mfaDesc}</DialogDescription>
          <div className="grid gap-2">
            <Button onClick={handleActivateMfaNow} className="h-11 rounded-full bg-brand text-brand-foreground hover:bg-brand/90">
              {t.common.auth.mfaEnable}
            </Button>
            <Button variant="ghost" onClick={handleSkipMfa} disabled={loading} className="h-11 rounded-full text-muted-foreground">
              {t.common.auth.mfaSkip}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <div className="w-full max-w-md bg-card border rounded-3xl shadow-2xl p-8 space-y-8 animate-in fade-in zoom-in duration-500">
        
        {/* Header Section */}
        <div className="text-center space-y-2">
          <div className="mx-auto w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-4 transition-transform hover:scale-110">
            {mode === "otp" && (step === 1 ? <Mail className="h-8 w-8 text-primary" /> : <ShieldCheck className="h-8 w-8 text-primary" />)}
            {mode === "password" && <Lock className="h-8 w-8 text-primary" />}
            {mode === "forgot" && <Key className="h-8 w-8 text-primary" />}
            {mode === "passkey-2fa" && <ShieldCheck className="h-8 w-8 text-primary animate-pulse" />}
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">
            {mode === "forgot" ? t.common.auth.resetPasswordTitle : mode === "passkey-2fa" ? t.common.auth.verificationTitle : mode === "register" ? t.common.auth.createAccountTitle : t.common.auth.welcomeBackTitle}
          </h1>
          <p className="text-muted-foreground text-sm">
             {mode === "otp" && (step === 1 ? t.common.auth.otpSubtitle : t.common.auth.otpVerifySubtitle)}
             {mode === "register" && (step === 1 ? t.common.auth.registerSubtitle : t.common.auth.registerVerifySubtitle)}
             {mode === "password" && t.common.auth.passwordSubtitle}
             {mode === "forgot" && (step === 1 ? t.common.auth.forgotSubtitle : t.common.auth.forgotVerifySubtitle)}
             {mode === "passkey-2fa" && (
                mfaSubStep === "choice" ? t.common.auth.mfaChoiceSubtitle : 
                mfaSubStep === "totp" ? t.common.auth.mfaTotpSubtitle :
                t.common.auth.mfaAdminOtpSubtitle
             )}
          </p>
        </div>

        {/* STEP 1: Login Inputs */}
        {step === 1 ? (
          <div className="space-y-6">
            <form onSubmit={mode === "password" ? handlePasswordLogin : mode === "otp" || mode === "register" ? handleRequestOTP : handleForgotPassword} className="space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">{t.common.auth.email}</label>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="rounded-xl h-12 bg-muted/30 focus:bg-background border-muted" disabled={loading} />
              </div>

              {mode === "password" && (
                <div className="space-y-2">
                  <div className="flex justify-between items-center ml-1">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{t.common.auth.password}</label>
                    <button type="button" onClick={() => { setMode("forgot"); setStep(1); }} className="text-[10px] text-primary hover:underline font-bold">{t.common.auth.forgotPassword}</button>
                  </div>
                  <div className="relative">
                    <Input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="rounded-xl h-12 bg-muted/30 focus:bg-background border-muted pr-12"
                      disabled={loading}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute inset-y-0 right-0 flex items-center pr-4 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-3 pt-2">
                <Button type="submit" className="w-full h-12 rounded-xl text-base font-bold shadow-lg shadow-primary/20 transition-all hover:scale-[1.02] active:scale-[0.98]" disabled={loading || !email}>
                  {loading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : (mode === "password" ? t.common.auth.signIn : mode === "register" ? t.common.auth.sendOtp : t.common.auth.sendOtp)}
                </Button>
                
                {mode === "forgot" && (
                  <div className="space-y-2.5">
                    <div className="relative flex py-1 items-center">
                      <div className="flex-grow border-t border-muted"></div>
                      <span className="flex-shrink mx-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{t.common.auth.orVerifyWith}</span>
                      <div className="flex-grow border-t border-muted"></div>
                    </div>
                    {process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID && (
                      <div className="flex justify-center w-full">
                        <GoogleOAuthProvider clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID}>
                          <GoogleLogin
                            onSuccess={handleGoogleResetSuccess}
                            onError={() => toast.error(t.common.auth.googleVerifyFailed)}
                            theme="outline"
                            size="large"
                            text="continue_with"
                            shape="pill"
                            width="100%"
                          />
                        </GoogleOAuthProvider>
                      </div>
                    )}
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => handlePasskeyAuth()}
                      className="w-full h-12 rounded-xl text-xs font-bold border-primary/20 text-primary hover:bg-primary/5"
                      disabled={loading}
                    >
                      <Fingerprint className="mr-2 h-4 w-4" /> {t.common.auth.verifyWithPasskey}
                    </Button>
                  </div>
                )}
                
                {mode === "password" && (
                  <div className="text-center mt-2">
                    <p className="text-xs text-muted-foreground">{t.common.auth.noAccount} <button type="button" onClick={() => { setMode("register"); setStep(1); }} className="text-primary hover:underline font-bold">{t.common.auth.register}</button></p>
                  </div>
                )}
                
                {mode === "register" && (
                  <div className="text-center mt-2">
                    <p className="text-xs text-muted-foreground">{t.common.auth.hasAccount} <button type="button" onClick={() => { setMode("password"); setStep(1); }} className="text-primary hover:underline font-bold">{t.common.auth.signIn}</button></p>
                  </div>
                )}

                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-muted" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-card px-2 text-muted-foreground font-semibold">{t.common.auth.orContinueWith}</span>
                  </div>
                </div>

                <div className="flex justify-center w-full">
                  <GoogleOAuthProvider clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "510065617704-ahj3vvslkfh3jqlq0dds04mdmjsk6hvm.apps.googleusercontent.com"}>
                    <GoogleLogin
                      onSuccess={handleGoogleSuccess}
                      onError={() => toast.error(t.common.auth.googleSignInCancelled)}
                      shape="pill"
                      size="large"
                      width="100%"
                      theme="outline"
                    />
                  </GoogleOAuthProvider>
                </div>
              </div>
            </form>
          </div>
        ) : (
          /* STEP 2: MFA/OTP/Reset Flows */
          <div className="space-y-6">
            {mode === "passkey-2fa" ? (
              <div className="space-y-6">
                {/* CHOICE VIEW */}
                {mfaSubStep === "choice" && (
                  <div className="space-y-3 animate-in slide-in-from-bottom-4 duration-300">
                    <button 
                      onClick={() => setMfaSubStep("totp")}
                      className="w-full flex items-center justify-between p-5 rounded-2xl bg-emerald-500/5 border border-emerald-500/10 hover:border-emerald-500/40 hover:bg-emerald-500/10 transition-all group"
                    >
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-600 group-hover:scale-110 transition-transform">
                          <Smartphone className="h-6 w-6" />
                        </div>
                        <div className="text-left">
                          <p className="font-bold">{t.common.auth.authenticatorApp}</p>
                          <p className="text-[10px] text-muted-foreground">{t.common.auth.authenticatorAppDesc}</p>
                        </div>
                      </div>
                      <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:translate-x-1 transition-transform" />
                    </button>

                    <button 
                      onClick={requestAdminOtp}
                      className="w-full flex items-center justify-between p-5 rounded-2xl bg-amber-500/5 border border-amber-500/10 hover:border-amber-500/40 hover:bg-amber-500/10 transition-all group"
                    >
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-600 group-hover:scale-110 transition-transform">
                          <Mail className="h-6 w-6" />
                        </div>
                        <div className="text-left">
                          <p className="font-bold">{t.common.auth.otpToAdmin}</p>
                          <p className="text-[10px] text-muted-foreground">{t.common.auth.otpToAdminDesc}</p>
                        </div>
                      </div>
                      <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:translate-x-1 transition-transform" />
                    </button>

                    <button 
                      onClick={() => handlePasskeyAuth()}
                      className="w-full flex items-center justify-between p-5 rounded-2xl bg-primary/5 border border-primary/10 hover:border-primary/40 hover:bg-primary/10 transition-all group"
                    >
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-xl bg-primary/20 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
                          <Fingerprint className="h-6 w-6" />
                        </div>
                        <div className="text-left">
                          <p className="font-bold">{t.common.auth.passkey}</p>
                          <p className="text-[10px] text-muted-foreground">{t.common.auth.passkeyDesc}</p>
                        </div>
                      </div>
                      <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:translate-x-1 transition-transform" />
                    </button>

                    <Button 
                      variant="ghost" 
                      onClick={() => { setMode("password"); setStep(1); }} 
                      className="w-full text-[10px] font-bold text-muted-foreground mt-4"
                    >
                      <ArrowLeft className="h-3 w-3 mr-1" /> {t.common.auth.logoutAndRetry}
                    </Button>
                  </div>
                )}

                {/* TOTP VIEW */}
                {mfaSubStep === "totp" && (
                   <div className="space-y-6 animate-in zoom-in-95 duration-200">
                      <div className="space-y-4">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">{t.common.auth.sixDigitCode}</label>
                        <Input 
                          type="text" 
                          maxLength={6} 
                          value={otp} 
                          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} 
                          placeholder="000000"
                          className="rounded-xl h-14 text-center text-3xl tracking-[0.5em] font-mono bg-muted/30 focus:bg-background border-muted" 
                          disabled={loading} 
                          autoFocus 
                        />
                        <Button 
                          onClick={handleVerifyTOTP}
                          disabled={loading || otp.length < 6}
                          className="w-full h-12 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-700 shadow-lg shadow-emerald-500/20"
                        >
                          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ShieldCheck className="mr-2 h-4 w-4" />} {t.common.auth.verifyCode}
                        </Button>
                      </div>
                      <button 
                        onClick={() => { setMfaSubStep("choice"); setOtp(""); }}
                        className="w-full text-xs font-bold text-primary hover:underline flex items-center justify-center"
                      >
                         <ArrowLeft className="h-3 w-3 mr-1" /> {t.common.auth.chooseDifferentMethod}
                      </button>
                   </div>
                )}

                {/* ADMIN OTP VIEW */}
                {mfaSubStep === "admin-otp" && (
                   <div className="space-y-6 animate-in zoom-in-95 duration-200">
                      <div className="space-y-4 text-center">
                        <p className="text-[10px] font-bold text-amber-600 uppercase tracking-widest">{t.common.auth.waitingAdminCode}</p>
                        <Input 
                          type="text" 
                          maxLength={6} 
                          value={otp} 
                          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} 
                          placeholder="000000"
                          className="rounded-xl h-14 text-center text-3xl tracking-[0.5em] font-mono bg-muted/30 focus:bg-background border-muted" 
                          disabled={loading} 
                          autoFocus 
                        />
                        <Button 
                          onClick={() => handleVerifyOTP()}
                          disabled={loading || otp.length < 6}
                          className="w-full h-12 rounded-xl font-bold bg-amber-600 hover:bg-amber-700 shadow-lg shadow-amber-500/20"
                        >
                          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ShieldCheck className="mr-2 h-4 w-4" />} {t.common.auth.loginWithAdminOtp}
                        </Button>
                        
                        <div className="pt-2">
                           <button 
                             onClick={requestAdminOtp} 
                             disabled={countdown > 0} 
                             className="text-xs text-muted-foreground hover:text-foreground disabled:opacity-50"
                           >
                             {countdown > 0 ? t.common.auth.resendRequestIn.replace("{seconds}", String(countdown)) : t.common.auth.resendRequest}
                           </button>
                        </div>
                      </div>
                      <button 
                        onClick={() => { setMfaSubStep("choice"); setOtp(""); }}
                        className="w-full text-xs font-bold text-primary hover:underline flex items-center justify-center"
                      >
                         <ArrowLeft className="h-3 w-3 mr-1" /> {t.common.auth.chooseDifferentMethod}
                      </button>
                   </div>
                )}
              </div>
            ) : (
              /* Standard OTP / Forgot Password Form */
              <form onSubmit={mode === "forgot" ? (forgotEligible ? handleResetPassword : handleVerifyResetOTP) : handleVerifyOTP} className="space-y-4">
                {!(mode === "forgot" && forgotEligible) && (
                  <div className="space-y-2">
                    <div className="flex justify-between items-center ml-1">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{t.common.auth.verificationCode}</label>
                      <button type="button" onClick={() => { setStep(1); setForgotEligible(false); }} className="text-[10px] text-primary hover:underline flex items-center font-bold">
                        <ArrowLeft className="mr-1 h-3 w-3" /> {t.common.auth.changeEmail}
                      </button>
                    </div>
                    <Input type="text" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} required className="rounded-xl h-12 text-center text-2xl tracking-[0.5em] font-mono bg-muted/30 focus:bg-background border-muted" disabled={loading} autoFocus />
                  </div>
                )}
    
                {((mode === "forgot" && forgotEligible) || mode === "register" || (mode === "otp" && isNewUserFromContact)) && (
                   <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">{mode === "forgot" ? t.common.auth.newPassword : t.common.auth.setPassword}</label>
                      <div className="relative">
                        <Input
                          type={showNewPassword ? "text" : "password"}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                          className="rounded-xl h-12 bg-muted/30 focus:bg-background border-muted pr-12"
                          disabled={loading}
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword((prev) => !prev)}
                          className="absolute inset-y-0 right-0 flex items-center pr-4 text-muted-foreground hover:text-foreground"
                        >
                          {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                   </div>
                )}
    
                {((mode === "forgot" && forgotEligible) || mode === "register" || (mode === "otp" && isNewUserFromContact)) && (
                   <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">{mode === "forgot" ? t.common.auth.confirmNewPassword : t.common.auth.confirmPassword}</label>
                      <div className="relative">
                        <Input
                          type={showConfirmNewPassword ? "text" : "password"}
                          value={confirmNewPassword}
                          onChange={(e) => setConfirmNewPassword(e.target.value)}
                          required
                          className="rounded-xl h-12 bg-muted/30 focus:bg-background border-muted pr-12"
                          disabled={loading}
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmNewPassword((prev) => !prev)}
                          className="absolute inset-y-0 right-0 flex items-center pr-4 text-muted-foreground hover:text-foreground"
                        >
                          {showConfirmNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      {confirmNewPassword && password !== confirmNewPassword && (
                        <p className="text-[10px] text-red-500 ml-1">{t.common.auth.confirmPasswordMismatch}</p>
                      )}
                   </div>
                )}
    
                <Button type="submit" className="w-full h-12 rounded-xl text-base font-bold shadow-lg shadow-primary/20" disabled={loading || (!(mode === "forgot" && forgotEligible) && otp.length < 6)}>
                  {loading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : (mode === "forgot" ? (forgotEligible ? t.common.auth.resetAndUpdate : t.common.auth.verifyOtp) : mode === "register" || isNewUserFromContact ? t.common.auth.registerAndLogin : t.common.auth.verifyAndLogin)}
                </Button>
                
                {!(mode === "forgot" && forgotEligible) && (
                  <div className="text-center">
                    <button type="button" onClick={handleResendCode} disabled={countdown > 0 || loading} className="text-xs text-muted-foreground hover:text-primary transition-colors disabled:opacity-50 font-medium">
                      {countdown > 0 ? t.common.auth.resendCodeIn.replace("{seconds}", String(countdown)) : t.common.auth.resendCode}
                    </button>
                  </div>
                )}
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-[80vh] flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}>
      <LoginForm />
    </Suspense>
  );
}
