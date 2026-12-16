/*
  MAISON | pricing.js

  - توحيد التعامل مع الأسعار والخصومات.
  - الاعتماد على finalPrice القادم من السيرفر عند توفره.
  - حساب مجموع سعر القطع حسب الكمية.
  - إعطاء الأولوية لمجاميع السلة القادمة من السيرفر.
  - منع تطبيق الخصم على السعر النهائي مرتين.
*/


// التأكد من صلاحية السعر مع السماح بقيمة صفر
function amount(value) {
  if (
    typeof value !== "number" &&
    typeof value !== "string"
  ) return null;

  if (
    typeof value === "string" &&
    !value.trim()
  ) return null;

  const number = Number(value);

  return Number.isFinite(number) && number >= 0
    ? number
    : null;
}

// استخراج السعر الأصلي والنهائي ونسبة الخصم
export function productPricing(product) {
  const base = amount(
    product.price ?? product.unitPrice
  );

  // السعر النهائي جاهز من الباك إند
  const final = amount(product.finalPrice);

  const price = final ?? base;

  // دعم المنتجات المحفوظة سابقاً
  const previous = amount(
    product.oldPrice ?? product.originalPrice
  );

  const oldPrice =
    final != null && base > final
      ? base
      : previous ?? base;

  const validPrice = price != null;

  const hasDiscount =
    validPrice && oldPrice > price;

  const percent = amount(product.discount);

  let discount = 0;

  if (hasDiscount) {
    discount =
      percent > 0 && percent <= 100
        ? percent
        : Math.round(
            (oldPrice - price) * 10000 / oldPrice
          ) / 100;
  }

  return {
    price,
    oldPrice,
    validPrice,
    hasDiscount,
    discount,
  };
}

// حساب مجموع المنتج حسب الكمية بعد الخصم
export function lineTotal(price, count) {
  if (
    price == null ||
    !Number.isInteger(count) ||
    count < 1
  ) return null;

  return Math.round(price * 100) * count / 100;
}

// استخراج المجاميع من استجابة السلة
export function cartTotals(data, rows) {
  let before = 0;
  let after = 0;

  for (const row of rows) {
    const original = lineTotal(
      row.oldPrice ?? row.price,
      row.count
    );

    const current = lineTotal(
      row.price,
      row.count
    );

    if (original == null || current == null) {
      before = NaN;
      after = NaN;
      break;
    }

    before += Math.round(original * 100);
    after += Math.round(current * 100);
  }

  // المجموع قبل الخصم
  const subTotal =
    amount(data?.subTotal ?? data?.subtotal) ??
    before / 100;

  // قيمة التوفير
  const savings = amount(data?.totalDiscount);

  // المبلغ النهائي المطلوب دفعه
  const payable = amount(
    data?.cartTotal ??
    data?.totalPrice ??
    data?.total
  );

  // نعتمد المجموع النهائي من السيرفر
  // ونمنع تطبيق الخصم مرتين
  const total =
    payable ??
    (
      savings == null
        ? after / 100
        : Math.round(
            (subTotal - savings) * 100
          ) / 100
    );

  const totalDiscount =
    savings ??
    Math.max(
      0,
      Math.round((subTotal - total) * 100) / 100
    );

  return {
    subTotal,
    totalDiscount,
    total,
  };
}
