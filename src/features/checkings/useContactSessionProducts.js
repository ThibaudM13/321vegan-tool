import { useQuery } from "@tanstack/react-query";

import { getSearchProducts } from "@/services/apiProducts";
import { productsKeys } from "@/features/products/queryKeyFactory";

// Same limit as the product validator: more would cause issues on backend side
// due to limitations of the search endpoint.
const SESSION_PAGE_SIZE = 100;

// TO_INVESTIGATE ("Cosmétique à vérif") is the contact state used for
// cosmetic and household products instead of NEED_CONTACT.
const CONTACT_STATES = [
  "NEED_CONTACT",
  "WAITING_BRAND_REPLY",
  "TO_INVESTIGATE",
];

export const CONTACT_OPTIONS = {
  WITH_CONTACT: "Avec contact (mail ou formulaire)",
  WITHOUT_CONTACT: "Sans contact",
};

export function hasBrandContact(product) {
  return Boolean(
    product.brand?.root_email || product.brand?.root_contact_form_url,
  );
}

export function contactOptionOf(product) {
  return hasBrandContact(product) ? "WITH_CONTACT" : "WITHOUT_CONTACT";
}

// A product matches when it fits at least one selected contact option (or none
// selected) and at least one selected product type (or none selected).
export function matchesSessionFilters(product, { contacts = [], types = [] }) {
  const contactMatch =
    contacts.length === 0 || contacts.includes(contactOptionOf(product));
  const typeMatch =
    types.length === 0 || types.includes(product.product_type);
  return contactMatch && typeMatch;
}

export function useContactSessionProducts(enabled = false) {
  const filters = [{ field: "state__in", value: CONTACT_STATES.join(",") }];
  const sortBy = "requested_on-desc";

  const {
    isPending,
    data: { data: products, count: totalCount } = {},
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

  return { isPending, error, products: products || [], totalCount };
}
