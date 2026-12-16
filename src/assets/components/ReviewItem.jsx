/*
  MAISON | ReviewItem.jsx

  - عرض مراجعة واحدة خاصة بالمنتج.
  - تنظيم بيانات التقييم ومحتوى المراجعة.
*/

import { Rating } from "@mui/material";

import { useText } from "./hooks/catalogApi.js";

export default function ReviewItem({ review }) {
  const t = useText();

  // التأكد أن التقييم يقع بين صفر وخمس نجوم
  const rating = Math.min(
    5,
    Math.max(
      0,
      Number(review.rating ?? review.rate) || 0
    )
  );

  const userName =
    review.userName ||
    review.user?.name ||
    t("Customer", "عميل");

  return (
    <article className="pd-review-card">

      <div className="pd-review-header">

        {/* الحرف الأول من اسم المستخدم */}
        <div className="pd-avatar">
          {userName.charAt(0).toUpperCase()}
        </div>

        <div>
          <strong>{userName}</strong>

          <Rating
            value={rating}
            precision={0.5}
            readOnly
            size="small"
          />
        </div>
      </div>

      {/* تعليق المستخدم */}
      <p>{review.comment}</p>
    </article>
  );
}