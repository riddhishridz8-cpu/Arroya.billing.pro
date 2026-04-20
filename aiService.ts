@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap');
@import "tailwindcss";

@theme {
  --font-sans: "Inter", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;

  --color-bg: #f8fafc;
  --color-panel: #ffffff;
  --color-brand-header: #1e293b;
  --color-brand-primary: #3b82f6;
  --color-brand-success: #10b981;
  --color-brand-danger: #ef4444;
  --color-brand-main: #334155;
  --color-brand-muted: #64748b;
  --color-brand-border: #e2e8f0;

  /* Overrides for html2canvas compatibility (avoiding oklch) */
  --color-slate-50: #f8fafc;
  --color-slate-100: #f1f5f9;
  --color-slate-200: #e2e8f0;
  --color-slate-300: #cbd5e1;
  --color-slate-400: #94a3b8;
  --color-slate-500: #64748b;
  --color-slate-600: #475569;
  --color-slate-700: #334155;
  --color-slate-800: #1e293b;
  --color-slate-900: #0f172a;

  --color-blue-50: #eff6ff;
  --color-blue-600: #2563eb;

  --color-red-50: #fef2f2;
  --color-red-100: #fee2e2;
  --color-red-600: #dc2626;
  --color-red-700: #b91c1c;

  --color-indigo-100: #e0e7ff;
  --color-indigo-700: #4338ca;
}

@layer base {
  body {
    @apply antialiased text-brand-main bg-bg;
  }
}

@layer components {
  .btn-polish {
    @apply px-5 py-2.5 rounded-md font-semibold text-sm transition-all cursor-pointer;
  }
  
  .input-polish {
    @apply w-full px-3 py-2 border border-brand-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all;
  }
}

@media print {
  body * {
    visibility: hidden;
  }
  .fixed.inset-0.z-50, .fixed.inset-0.z-50 * {
    visibility: visible;
  }
  .fixed.inset-0.z-50 {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    margin: 0;
    padding: 0;
  }
  .print\:hidden {
    display: none !important;
  }
}
