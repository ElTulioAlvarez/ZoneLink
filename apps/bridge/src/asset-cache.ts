/** Static assets only; never use for login, commands, or telemetry. */
export function assetCache(path:string,size:number,mtimeMs:number){
 const image=/^\/maps\/(?:atlas|portraits)\/[a-zA-Z0-9_./-]+\.webp$/.test(path);
 if(image)return {policy:'private, max-age=300, must-revalidate',etag:`W/"${size.toString(16)}-${Math.trunc(mtimeMs*1000).toString(16)}"`};
 if(/^\/maps\/(?:atlas|portraits)\/(?:lod\/)?registry\.json$/.test(path))return {policy:'private, no-cache',etag:`W/"${size.toString(16)}-${Math.trunc(mtimeMs*1000).toString(16)}"`};
 return null;
}
export function matchesAssetTag(header:string|undefined,etag:string){
 return !!header&&header.split(',').some(v=>{const token=v.trim();return token==='*'||token.replace(/^W\//,'')===etag.replace(/^W\//,'');});
}
