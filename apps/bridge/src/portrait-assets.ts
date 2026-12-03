import {stat} from 'node:fs/promises';
import {join} from 'node:path';

// Only generated registry and hash-named WebP files may be served from public.
export function portraitAssetName(pathname:string):string|null {
 const match=/^\/maps\/portraits\/(registry\.json|[a-f0-9]{32}\.webp)$/.exec(pathname);
 return match?.[1]??null;
}
export async function portraitAssetPath(name:string,generated:string,bundled:string):Promise<string>{
 if(portraitAssetName('/maps/portraits/'+name)!==name)throw Error('Invalid portrait asset');
 // A generated registry selects the entire generated set, not a mixture of revisions.
 // In a packaged distribution without a local registry, use the bundled set.
 let root=bundled;
 try{if((await stat(join(generated,'registry.json'))).isFile())root=generated;}
 catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}
 return join(root,name);
}
