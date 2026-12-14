export interface WatchList { id: string; name: string; symbols: string[] }
const KEY = "nivesh.watchlists.v1";

export function loadLists(): WatchList[] {
  try {
    const raw = localStorage.getItem(KEY);
    const lists = raw ? (JSON.parse(raw) as WatchList[]) : [];
    if (Array.isArray(lists) && lists.length) return lists;
  } catch {}
  return [{ id: "main", name: "My watchlist", symbols: [] }];
}

export function saveLists(lists: WatchList[]) {
  localStorage.setItem(KEY, JSON.stringify(lists));
}

export function newId() {
  return Math.random().toString(36).slice(2, 9);
}
