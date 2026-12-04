import { useList } from "./catalogApi.js";
export function useProducts(path = "Products") {
  return useList(path);
}