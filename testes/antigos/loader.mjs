const root=new URL('../web/vendor/three/',import.meta.url);
export async function resolve(specifier,context,next){if(specifier==='three')return next(new URL('three.module.min.js',root).href,context);if(specifier.startsWith('three/addons/'))return next(new URL(specifier.slice(6),root).href,context);return next(specifier,context);}
