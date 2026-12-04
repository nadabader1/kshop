import { useList } from "./catalogApi.js";
export function useCategories() {
  return useList("Categories");
}