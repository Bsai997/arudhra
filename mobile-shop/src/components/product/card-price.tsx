import "./card-price.css";

const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function CardPrice({ price, mrp }: { price?: number; mrp?: number | null }) {
  if (price == null) return <p className="text-sm font-semibold">Unavailable</p>;

  const discounted = mrp != null && Number.isFinite(mrp) && Number.isFinite(price) && price > 0 && mrp > price;
  return (
    <div className="card-price">
      <span className="card-price-label">Arudhra&apos;s price</span>
      <div className="card-price-row">
        {discounted && <s className="card-price-mrp">{money.format(mrp)}</s>}
        <strong className="card-price-selling">{money.format(price)}</strong>
      </div>
    </div>
  );
}
