// Applies the saved look (Workbench, Lamplight or Atelier) and light or dark mode before the page
// paints, so it never flashes the wrong one. Loaded as a file rather than inline so the
// Content-Security-Policy can stay script-src 'self'. Mirrors src/hooks/useTheme.ts.
try {
  // Plain older JavaScript (var), because this file is served exactly as written, without the build step.
  var root = document.documentElement;
  var mode = localStorage.getItem("the-colour-archive-theme");
  var look = localStorage.getItem("the-colour-archive-look");
  var fonts = {
    lamplight: "family=Cinzel:wght@500;600;700&family=Alegreya+Sans:wght@400;500;700&family=IBM+Plex+Mono:wght@400;500",
    atelier: "family=Cormorant+Garamond:wght@500;600;700&family=Karla:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500",
  };
  // Nothing saved means follow the device.
  if (mode === "light" || mode === "dark") root.dataset.theme = mode;
  else mode = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  root.dataset.scheme = mode;
  if (look === "lamplight" || look === "atelier") {
    root.dataset.look = look;
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?" + fonts[look] + "&display=swap";
    link.setAttribute("data-theme-fonts", look);
    document.head.appendChild(link);
  }
} catch (error) {
  // Storage blocked: Workbench, following the device setting.
}
