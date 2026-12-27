import React from "react";
import { ShieldCheck, Sparkles, AlertTriangle } from "lucide-react";
import { Badge } from "./ui";

export function SourceBadge({
  sourceType,
  verificationStatus,
}: {
  sourceType?: string;
  verificationStatus?: string;
}) {
  if (sourceType === "pyq" && verificationStatus === "verified_official") {
    return (
      <Badge tone="emerald">
        <ShieldCheck className="h-3 w-3" />
        Verified Official PYQ
      </Badge>
    );
  }
  if (sourceType === "pyq") {
    return (
      <Badge tone="amber">
        <AlertTriangle className="h-3 w-3" />
        PYQ (Pending Verification)
      </Badge>
    );
  }
  if (sourceType === "practice" || verificationStatus === "ai_practice") {
    return (
      <Badge tone="sky">
        <Sparkles className="h-3 w-3" />
        AI Practice
      </Badge>
    );
  }
  return (
    <Badge tone="amber">
      <span title="Starter question created for practice — NOT an official past exam paper">
        Sample Question
      </span>
    </Badge>
  );
}
