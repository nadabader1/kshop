import { useParams } from "react-router-dom";
import ProductDetails from "./assets/pages/ProductDetails.jsx";

function ProductRoute() {
  const { id } = useParams();

  return <ProductDetails key={id} />;
}

export default ProductRoute;
