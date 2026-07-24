import type { HistoryItem } from "../types/history";

const KEY = "stck_history";

export function getHistory(): HistoryItem[] {
  try {
    const data = localStorage.getItem(KEY);

    if (!data) return [];

    return JSON.parse(data) as HistoryItem[];
  } catch (error) {
    console.error("Gagal membaca history:", error);
    return [];
  }
}

export function saveHistory(item: HistoryItem) {
  const history = getHistory();

  history.unshift(item);

  localStorage.setItem(KEY, JSON.stringify(history));
}

export function clearHistory() {
  localStorage.removeItem(KEY);
}

export function removeHistory(id: string) {
  const history = getHistory().filter(
    (item) => item.id !== id
  );

  localStorage.setItem(KEY, JSON.stringify(history));
}

export function updateHistory(history: HistoryItem[]) {
  localStorage.setItem(
    KEY,
    JSON.stringify(history)
  );
}