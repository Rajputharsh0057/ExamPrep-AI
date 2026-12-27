import React from "react";
import { Badge } from "./ui";

export function SourceBadge({ sourceType }: { sourceType?: string }) {
  if (sourceType === "pyq") {
    return <Badge tone="emerald">Official PYQ</Badge>;
  }
  if (sourceType === "practice") {
    return <Badge tone="sky">Practice</Badge>;
  }
  return (
    <Badge tone="amber">
      <span title="Starter question created for practice — NOT an official past exam paper">
        Sample Question
      </span>
    </Badge>
  );
}
