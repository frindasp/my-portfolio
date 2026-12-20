"use client";

import { useState, useEffect } from "react";
import { User, Mail, Shield, Loader2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getCurrentUser, updateCurrentUserFullName } from "@/app/actions/auth";
import { Combobox } from "@/components/ui/combobox";
import { toast } from "sonner";
import { useTranslation } from "@/hooks/use-translation";

export default function ProfileSettingsPage() {
  const { t } = useTranslation();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [fullName, setFullName] = useState("");
  const [gender, setGender] = useState("unspecified");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getCurrentUser().then((u) => {
      setUser(u);
      setFullName(u?.name || "");
      setLoading(false);
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      toast.error(t.settings.profile.emptyName);
      return;
    }

    try {
      setSaving(true);
      const res = await updateCurrentUserFullName(fullName);
      if (res.success) {
        toast.success(t.settings.profile.saved);
        setUser((prev: any) => ({ ...prev, name: fullName.trim() }));
      } else {
        toast.error(res.error || t.settings.profile.failed);
      }
    } finally {
      setSaving(false);
    }
  };

  const roleOptions = [
    { value: user?.role?.name || "User", label: user?.role?.name || "User" },
  ];

  const genderOptions = [
    { value: "unspecified", label: t.settings.profile.genderOptions.unspecified },
    { value: "male", label: t.settings.profile.genderOptions.male },
    { value: "female", label: t.settings.profile.genderOptions.female },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary opacity-50" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-2xl animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-black italic uppercase tracking-tight flex items-center gap-3">
          <User className="h-8 w-8 text-primary" />
          {t.settings.profile.title}
        </h1>
        <p className="text-muted-foreground text-xs font-bold uppercase tracking-widest mt-1">
          {t.settings.profile.subtitle}
        </p>
      </div>

      <div className="space-y-6">
        <form onSubmit={handleSave} className="space-y-5">
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {t.settings.profile.fullName}
            </label>
            <Input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={t.settings.profile.fullNamePlaceholder}
              className="rounded-xl h-11 text-sm bg-background/50"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {t.settings.profile.emailReadonly}
            </label>
            <Input
              value={user?.email || ""}
              disabled
              className="rounded-xl h-11 text-sm bg-muted/50 cursor-not-allowed"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {t.settings.profile.role}
            </label>
            <Combobox
              options={roleOptions}
              value={user?.role?.name || "User"}
              onChange={() => {}}
              disabled
              placeholder={t.settings.profile.role}
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {t.settings.profile.gender}
            </label>
            <Combobox
              options={genderOptions}
              value={gender}
              onChange={setGender}
              placeholder={t.settings.profile.genderPlaceholder}
              searchPlaceholder={t.settings.profile.genderSearch}
            />
          </div>

          <Button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto rounded-xl font-bold h-11 px-8 text-xs uppercase tracking-wider"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Check className="h-4 w-4 mr-2" />}
            {t.settings.profile.save}
          </Button>
        </form>
      </div>
    </div>
  );
}

