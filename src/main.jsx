/*
  MAISON | main.jsx

  - نقطة البداية لتشغيل تطبيق React.
  - ربط التطبيق بعنصر root الموجود في HTML.
  - تحميل التنسيقات والخطوط الأساسية.
*/

import { createRoot } from "react-dom/client";
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-500.css";
import "@fontsource/poppins/latin-600.css";
import "@fontsource-variable/cairo/index.css";
import "./i18n.js";
import "./index.css";
import App from "./App.jsx";
createRoot(document.getElementById("root")).render(<App />);