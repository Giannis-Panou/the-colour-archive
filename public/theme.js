// Applies a saved theme before the page paints, so it never flashes the wrong one.
// Loaded as a file rather than inline so the Content-Security-Policy can stay script-src 'self'.
// The font list matches THEME_FONTS in src/hooks/useTheme.ts.
try {
  var theme = localStorage.getItem("the-colour-archive-theme");
  var fonts = {
    lamplight: "family=Cinzel:wght@500;600;700&family=Alegreya+Sans:wght@400;500;700&family=IBM+Plex+Mono:wght@400;500",
    atelier: "family=Cormorant+Garamond:wght@500;600;700&family=Karla:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500",
  };
  if (theme === "light" || theme === "dark" || theme === "lamplight" || theme === "atelier") {
    document.documentElement.dataset.theme = theme;
  }
  if (fonts[theme]) {
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?" + fonts[theme] + "&display=swap";
    link.setAttribute("data-theme-fonts", theme);
    document.head.appendChild(link);
  }
} catch (error) {
  // Storage blocked: follow the device setting.
}
