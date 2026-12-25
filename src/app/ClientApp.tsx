"use client";

import dynamic from "next/dynamic";

// Приложение читает настройки из localStorage, поэтому рендерится только в браузере
const App = dynamic(() => import("@/mpt/App"), {
  ssr: false,
  loading: () => <p style={{ textAlign: "center", padding: 48 }}>Загрузка…</p>,
});

export default function ClientApp() {
  return <App />;
}
