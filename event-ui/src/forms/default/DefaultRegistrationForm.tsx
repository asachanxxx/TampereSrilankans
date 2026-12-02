"use client";

import { useState, FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Trash2, PlusCircle, User, Users, UtensilsCrossed, ShieldCheck } from "lucide-react";
import type { RegistrationFormData } from "@/models/registration";
import type { RegistrationFormProps } from "../types";

/**
 * "Default" registration form design: personal details, family details
 * (children names and ages), hidden meal preferences, and data consent.
 * Answers go to their own columns in event_registrations, except the
 * "moved to Finland in June 2025 or later" tick box, which goes in extraAnswers.
 */
const MOVED_TO_FINLAND_2025 = "Moved to Finland June 2025 or later";

export function DefaultRegistrationForm({
  childrenAgeThreshold,
  submitting: loading,
  showMessage: showMsg,
  onSubmit,
  onCancel,
}: RegistrationFormProps) {
  const [formData, setFormData] = useState<RegistrationFormData>({
    fullName: "",
    email: "",
    whatsappNumber: "",
    spouseName: "",
    childrenUnder7Count: 0,
    childrenOver7Count: 0,
    children: [],
    vegetarianMealCount: 0,
    nonVegetarianMealCount: 0,
    kidsMealCount: 0,
    otherPreferences: "",
    consentToStorePersonalData: false,
  });

  const [movedToFinland2025, setMovedToFinland2025] = useState(false);

  const setField = <K extends keyof RegistrationFormData>(key: K, value: RegistrationFormData[K]) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    if (!formData.fullName || formData.fullName.trim().length === 0) {
      showMsg("error", "Full Name Required", "Please enter your full name to continue.");
      return;
    }

    if (!formData.email) {
      showMsg("error", "Email Required", "Please provide your email address so we can send your ticket.");
      return;
    }

    if (!formData.whatsappNumber) {
      showMsg("error", "WhatsApp Number Required", "Please enter your WhatsApp number to continue.");
      return;
    }
    const whatsappPattern = /^\+358\d{6,12}$|^\+94\d{7,12}$/;
    const whatsappCleaned = formData.whatsappNumber.replace(/\s/g, "");
    if (!whatsappPattern.test(whatsappCleaned)) {
      showMsg("error", "Invalid WhatsApp Number", "Your WhatsApp number must start with +358 (Finland) or +94 (Sri Lanka).");
      return;
    }

    if (!formData.consentToStorePersonalData) {
      showMsg("warning", "Consent Required", "You must agree to storing your personal data to complete the registration.");
      return;
    }

    onSubmit({
      ...formData,
      extraAnswers: { [MOVED_TO_FINLAND_2025]: movedToFinland2025 },
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Personal Details */}
      <section className="space-y-4">
        <div className="border-l-4 border-primary pl-4">
          <div className="flex items-center gap-2 mb-0.5">
            <User className="h-4 w-4 text-primary" aria-hidden="true" />
            <h3 className="font-display text-lg font-semibold">Personal Details</h3>
          </div>
          <p className="text-xs text-muted-foreground">Your contact information for this registration</p>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="fullName">Full Name <span className="text-destructive">*</span></Label>
            <Input
              id="fullName"
              value={formData.fullName}
              onChange={(e) => setField("fullName", e.target.value)}
              placeholder="John Doe"
              disabled={loading}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">
              Email <span className="text-destructive">*</span>
              <span className="ml-1 text-xs font-normal text-muted-foreground">(ticket sent here)</span>
            </Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => setField("email", e.target.value)}
              disabled={loading}
              placeholder="your@email.com"
              required
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="whatsappNumber">WhatsApp Number <span className="text-destructive">*</span></Label>
          <Input
            id="whatsappNumber"
            type="tel"
            value={formData.whatsappNumber}
            onChange={(e) => setField("whatsappNumber", e.target.value)}
            placeholder="+358 40 123 4567 or +94 77 123 4567"
            disabled={loading}
            required
          />
          <p className="text-xs text-muted-foreground">Must start with +358 (Finland) or +94 (Sri Lanka)</p>
        </div>
        <div className="flex items-start gap-3">
          <Checkbox
            id="movedToFinland2025"
            checked={movedToFinland2025}
            onCheckedChange={(checked) => setMovedToFinland2025(checked === true)}
            disabled={loading}
          />
          <Label htmlFor="movedToFinland2025" className="cursor-pointer leading-relaxed">
            I moved to Finland in June 2025 or later
          </Label>
        </div>
      </section>

      {/* Family Details */}
      <section className="space-y-4">
        <div className="border-l-4 border-primary pl-4">
          <div className="flex items-center gap-2 mb-0.5">
            <Users className="h-4 w-4 text-primary" aria-hidden="true" />
            <h3 className="font-display text-lg font-semibold">Family Details</h3>
          </div>
          <p className="text-xs text-muted-foreground">Spouse / partner and children accompanying you</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="spouseName">Spouse / Partner Name</Label>
          <Input
            id="spouseName"
            value={formData.spouseName}
            onChange={(e) => setField("spouseName", e.target.value)}
            placeholder="Jane Doe"
            disabled={loading}
          />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="childrenUnder7">Children Under {childrenAgeThreshold}</Label>
            <Input
              id="childrenUnder7"
              type="number"
              value={formData.childrenUnder7Count}
              readOnly
              className="bg-muted cursor-not-allowed"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="childrenOver7">Children {childrenAgeThreshold}+</Label>
            <Input
              id="childrenOver7"
              type="number"
              value={formData.childrenOver7Count}
              readOnly
              className="bg-muted cursor-not-allowed"
            />
          </div>
        </div>

        {/* Dynamic children detail rows */}
        <div className="space-y-3">
          {(formData.children ?? []).length > 0 && (
            <>
              <Label>Children Names &amp; Ages</Label>
              {(formData.children ?? []).map((child, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <Input
                  placeholder={`Child ${idx + 1} name`}
                  value={child.childName}
                  onChange={(e) => {
                    const updated = [...(formData.children ?? [])];
                    updated[idx] = { ...updated[idx], childName: e.target.value };
                    setField("children", updated);
                  }}
                  disabled={loading}
                  className="flex-1"
                />
                <Input
                  type="number"
                  placeholder="Age"
                  min={0}
                  max={18}
                  value={child.childAge || ""}
                  onChange={(e) => {
                    const updated = [...(formData.children ?? [])];
                    updated[idx] = { ...updated[idx], childAge: parseInt(e.target.value) || 0 };
                    setField("children", updated);
                  }}
                  disabled={loading}
                  className="w-20"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="shrink-0 text-muted-foreground hover:text-destructive"
                  disabled={loading}
                  onClick={() => {
                    const updated = (formData.children ?? []).filter((_, i) => i !== idx);
                    const isOver = child.childAge >= childrenAgeThreshold;
                    setFormData((prev) => ({
                      ...prev,
                      children: updated,
                      childrenUnder7Count: isOver ? (prev.childrenUnder7Count ?? 0) : Math.max(0, (prev.childrenUnder7Count ?? 0) - 1),
                      childrenOver7Count: isOver ? Math.max(0, (prev.childrenOver7Count ?? 0) - 1) : (prev.childrenOver7Count ?? 0),
                    }));
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            </>
          )}
          <div className="grid sm:grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loading}
                onClick={() => {
                  setFormData((prev) => ({
                    ...prev,
                    children: [...(prev.children ?? []), { childName: "", childAge: 0 }],
                    childrenUnder7Count: (prev.childrenUnder7Count ?? 0) + 1,
                  }));
                }}
              >
                <PlusCircle className="h-4 w-4 mr-2" />
                Add Child Under {childrenAgeThreshold}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loading}
                onClick={() => {
                  setFormData((prev) => ({
                    ...prev,
                    children: [...(prev.children ?? []), { childName: "", childAge: childrenAgeThreshold }],
                    childrenOver7Count: (prev.childrenOver7Count ?? 0) + 1,
                  }));
                }}
              >
                <PlusCircle className="h-4 w-4 mr-2" />
                Add Child {childrenAgeThreshold}+
              </Button>
            </div>
        </div>
      </section>

      {/* Meal Preferences — hidden, defaults (0) submitted silently */}
      {false && (
      <section className="space-y-4">
        <div className="border-l-4 border-gold pl-4">
          <div className="flex items-center gap-2 mb-0.5">
            <UtensilsCrossed className="h-4 w-4 text-ochre" aria-hidden="true" />
            <h3 className="font-display text-lg font-semibold">Meal Preferences</h3>
          </div>
          <p className="text-xs text-muted-foreground">Help us prepare the right meals for you</p>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="vegetarianMeals">No Of Vegetarian Meals</Label>
            <Input
              id="vegetarianMeals"
              type="number"
              min={0}
              value={formData.vegetarianMealCount}
              onChange={(e) => setField("vegetarianMealCount", parseInt(e.target.value) || 0)}
              disabled={loading}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="nonVegetarianMeals">No Of Non-Vegetarian Meals</Label>
            <Input
              id="nonVegetarianMeals"
              type="number"
              min={0}
              value={formData.nonVegetarianMealCount}
              onChange={(e) => setField("nonVegetarianMealCount", parseInt(e.target.value) || 0)}
              disabled={loading}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="kidsMeals">No Of Kid&apos;s Meals</Label>
            <Input
              id="kidsMeals"
              type="number"
              min={0}
              value={formData.kidsMealCount}
              onChange={(e) => setField("kidsMealCount", parseInt(e.target.value) || 0)}
              disabled={loading}
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="otherPreferences">Other Dietary Preferences / Allergies</Label>
          <Textarea
            id="otherPreferences"
            value={formData.otherPreferences}
            onChange={(e) => setField("otherPreferences", e.target.value)}
            placeholder="e.g. Nut allergy, Gluten-free, Halal..."
            rows={2}
            disabled={loading}
          />
        </div>
      </section>
      )}

      {/* Consent */}
      <section className="space-y-4">
        <div className="border-l-4 border-input pl-4">
          <div className="flex items-center gap-2 mb-0.5">
            <ShieldCheck className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            <h3 className="font-display text-lg font-semibold">Data Consent</h3>
          </div>
          <p className="text-xs text-muted-foreground">Required to complete your registration</p>
        </div>
        <div className="flex items-start gap-3">
          <Checkbox
            id="consent"
            checked={formData.consentToStorePersonalData}
            onCheckedChange={(checked) =>
              setField("consentToStorePersonalData", checked === true)
            }
            disabled={loading}
          />
          <Label htmlFor="consent" className="leading-relaxed cursor-pointer">
            I consent to the Tampere Sri Lankans association storing my personal data provided
            in this form for the purpose of event management. My data may be used to send
            event notifications via WhatsApp (Meta) and email. Data is retained for up to
            6 months after the event and will not be disclosed to any other third parties.{" "}
            <span className="text-destructive">*</span>
          </Label>
        </div>
      </section>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-3 pt-2">
        <Button type="submit" className="flex-1 hover:bg-primary-hover" disabled={loading}>
          {loading ? "Submitting..." : "Complete Registration"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => onCancel()}
          disabled={loading}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
