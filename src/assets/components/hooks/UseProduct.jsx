/*
  MAISON | UseProduct.jsx

  - هوك مخصص لجلب تفاصيل منتج واحد.
  - استخدام معرف المنتج واللغة ضمن مفتاح الاستعلام.
  - الاحتفاظ بالبيانات كبيانات حديثة لمدة خمس دقائق.
  - منع إرسال الطلب عند غياب معرف المنتج.
*/

import { useLanguageStore } from "../../../store/languageStore.js";
import { useQuery } from "@tanstack/react-query";
import axiosInstance from "../../../api/authAxiosInstance.js";

export default function useProduct(id) {
  // حفظ تفاصيل المنتج حسب اللغة الحالية
  const language = useLanguageStore(
    (state) => state.language
  );
  const getProductDetails = async ({ signal }) => {
    const response = await axiosInstance.get(
      `Products/${encodeURIComponent(id)}`,
      { signal }
    );

    return response.data.response ?? null;
  };

  return useQuery({
    queryKey: ["product", id, language],
    queryFn: getProductDetails,
    enabled: Boolean(id),
    staleTime: 5 * 60 * 1000,
  });
}