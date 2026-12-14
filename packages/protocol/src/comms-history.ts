export interface HistoryEntry {
 id:string; ordinal:number; type:'news'|'talk'|'live'; receiveTimeRaw:string;
 day:string; time:string; captionHex:string; bodyHex:string; textureHex:string; icon:string|null;
}
export interface HistoryDay {day:string; count:number; news:number; talk:number; live?:number}
export interface HistorySource {saveName:string; saveSha256:string; registrySha256:string; owner:number; version:6; savedTimeRaw:string; savedDay:string; savedTime:string}
export interface HistoryArchive {schema:1; source:HistorySource; summary:{total:number}; days:HistoryDay[]; entriesByDay:Record<string,HistoryEntry[]>}
export interface HistoryPage {source:HistorySource; days:HistoryDay[]; day:string; total:number; page:number; pageCount:number; limit:number; entries:HistoryEntry[]}
