/* Admin page only: sets the colour theme before the page paints. A separate file because the admin page doesn't allow scripts inside the page. */
(function(){var q=new URLSearchParams(location.search).get("theme"),t=q==="off"?"":(["emerald","violet","sunset"].indexOf(q)>-1?q:(localStorage.getItem("ajfx_theme_preview")||"violet"));if(t)document.documentElement.dataset.theme=t;})();
