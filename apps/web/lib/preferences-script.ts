// Server-safe: the inline script runs before first paint so stored preferences never flash.
export const PREFERENCES_KEY = "couloir:preferences";

export const PREFERENCES_SCRIPT = `(function(){try{var p=JSON.parse(localStorage.getItem(${JSON.stringify(
  PREFERENCES_KEY,
)})||"{}"),d=document.documentElement;d.dataset.text=p.textSize==="s"||p.textSize==="l"?p.textSize:"m";d.dataset.contrast=p.contrast===true?"high":"normal";d.dataset.reduce=p.reduceMotion===true?"true":"false";d.dataset.dyslexia=p.dyslexiaFont===true?"true":"false";}catch(e){}})();`;
