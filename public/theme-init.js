try {
  var t = localStorage.getItem('soulgold-atlas:theme');
  if (t === 'light' || t === 'dark') {
    document.documentElement.dataset.theme = t;
  }
} catch (e) {}
