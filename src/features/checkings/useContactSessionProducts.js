import { useQuery } from "@tanstack/react-query";

import { getSearchProducts } from "@/services/apiProducts";
import { productsKeys } from "@/features/products/queryKeyFactory";

// Same limit as the product validator: more would cause issues on backend side
// due to limitations of the search endpoint.
const SESSION_PAGE_SIZE = 100;

const CONTACT_STATES = ["NEED_CONTACT", "WAITING_BRAND_REPLY"];

export function useContactSessionProducts(states, enabled = false) {
  const filters = [{ field: "state__in", value: CONTACT_STATES.join(",") }];
  const sortBy = "requested_on-desc";

  const {
    isPending,
    data: { data: allProducts, count: totalCount } = {},
    error,
  } = useQuery({
    queryKey: productsKeys.checking(filters, sortBy, 1, SESSION_PAGE_SIZE),
    queryFn: () =>
      getSearchProducts({
        filters,
        sortBy,
        page: 1,
        size: SESSION_PAGE_SIZE,
      }),
    enabled,
  });

  const products =
    states.length > 0
      ? allProducts?.filter((p) => states.includes(p.state)) || []
      : allProducts || [];

  return { isPending, error, products, count: products.length, totalCount };
}
