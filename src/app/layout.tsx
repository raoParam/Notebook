import type { Metadata, Viewport } from 'next';
import 'katex/dist/katex.min.css';
import './globals.css';
import { ThemeProvider } from '@/components/ThemeProvider';
import {
  DEFAULT_DARK_THEME_ID,
  DEFAULT_LIGHT_THEME_ID,
  LEGACY_THEME_FALLBACKS,
  THEME_PRESETS,
} from '@/design-system/theme';

const BOOTSTRAP_PRESETS = Object.fromEntries(
  Object.entries(THEME_PRESETS).map(([id, p]) => [
    id,
    [
      p.isDark ? 1 : 0,
      p.colors.bgApp,
      p.colors.bgPaper,
      p.colors.bgSidebar,
      p.colors.ink,
      p.colors.accent,
      p.colors.border,
      p.derived.accentText,
    ],
  ])
);

const THEME_BOOTSTRAP_SCRIPT = `
(function(){
  try{
    var P=${JSON.stringify(BOOTSTRAP_PRESETS)};
    var L=${JSON.stringify(LEGACY_THEME_FALLBACKS)};
    var s=localStorage.getItem('nb-theme-id');
    var d=window.matchMedia&&window.matchMedia('(prefers-color-scheme:dark)').matches;
    var id=s?(L[s]||s):(d?'${DEFAULT_DARK_THEME_ID}':'${DEFAULT_LIGHT_THEME_ID}');
    var t=P[id];
    var r=document.documentElement;
    if(t){
      r.classList.toggle('dark',!!t[0]);
      r.style.setProperty('--bg-app',t[1]);
      r.style.setProperty('--bg-paper',t[2]);
      r.style.setProperty('--bg-sidebar',t[3]);
      r.style.setProperty('--ink',t[4]);
      r.style.setProperty('--accent',t[5]);
      r.style.setProperty('--border',t[6]);
      r.style.setProperty('--color-action-primary-text',t[7]);
    }else if(s==='custom-draft'||(s&&s.indexOf('custom-')===0)){
      var raw=localStorage.getItem('nb-custom-colors');
      if(raw){
        var c=JSON.parse(raw);
        if(c&&c.bgApp){
          var hex=String(c.bgApp).replace('#','');
          if(hex.length>=6){
            var n=parseInt(hex.slice(0,6),16);
            var luma=0.2126*((n>>16)&255)+0.7152*((n>>8)&255)+0.0722*(n&255);
            r.classList.toggle('dark',luma<128);
          }
          r.style.setProperty('--bg-app',c.bgApp);
          if(c.bgPaper)r.style.setProperty('--bg-paper',c.bgPaper);
          if(c.bgSidebar)r.style.setProperty('--bg-sidebar',c.bgSidebar);
          if(c.ink)r.style.setProperty('--ink',c.ink);
          if(c.accent)r.style.setProperty('--accent',c.accent);
        }
      }
    }
  }catch(e){}
})();
`;

export const metadata: Metadata = {
  title: 'Notebook — Local-first notes with peer sync',
  description:
    'A local-first markdown notebook with live preview, drawing, image attachments, PDF export, and optional P2P device sync powered by Trystero WebRTC.',
  keywords: ['notebook', 'markdown', 'notes', 'sync', 'local-first', 'offline'],
  icons: {
    icon: '/icon.svg',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <script
          dangerouslySetInnerHTML={{
            __html: THEME_BOOTSTRAP_SCRIPT,
          }}
        />
      </head>
      <body className="h-full overflow-hidden">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
