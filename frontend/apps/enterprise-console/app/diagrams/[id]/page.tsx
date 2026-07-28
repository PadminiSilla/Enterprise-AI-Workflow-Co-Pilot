"use client";

import React, { use } from "react";
import ExcalidrawEditor from "../../components/ExcalidrawEditor";

export default function DiagramPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <main className="p-6">
      <ExcalidrawEditor diagramId={id} />
    </main>
  );
}
