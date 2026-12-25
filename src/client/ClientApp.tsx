"use client";
import dynamic from "next/dynamic";

// Приложение читает localStorage и matchMedia, поэтому рендерится только в браузере.
const App = dynamic(() => import("./App"), { ssr: false });

export default function ClientApp() {
  return <App />;
}
