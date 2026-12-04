import { useQuery } from "@tanstack/react-query";

import { getSearchProducts } from "@/services/apiProducts";
import { productsKeys } from "@/features/products/queryKeyFactory";

// 20 products per session is already a lot of brand contacts for a single contributor.
const SESSION_PAGE_SIZE = 20;

// TO_INVESTIGATE ("Cosmétique à vérif") is the contact state used for
// cosmetic and household products instead of NEED_CONTACT.
const CONTACT_STATES = [
  "NEED_CONTACT",
  "WAITING_BRAND_REPLY",
  "TO_INVESTIGATE",
];

const SESSION_FILTERS = [
  { field: "state__in", value: CONTACT_STATES.join(",") },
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
  const filters = SESSION_FILTERS;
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

// Total matching a filter, read from the search endpoint (page 1, size 1).
// The search endpoint is used on purpose: unlike /products/count, it supports
// every filter field, including the derived brand_contact one.
function useSessionSearchCount(filters) {
  const { data } = useQuery({
    queryKey: productsKeys.list(filters, "", 1, 1),
    queryFn: () => getSearchProducts({ filters, sortBy: "", page: 1, size: 1 }),
  });
  return data?.count || 0;
}

// Real totals per category, so the setup shows the true number of products to
// handle even though the session itself is capped at SESSION_PAGE_SIZE items.
export function useContactSessionCounts() {
  const total = useSessionSearchCount(SESSION_FILTERS);
  const withoutContact = useSessionSearchCount([
    ...SESSION_FILTERS,
    { field: "brand_contact", value: "none" },
  ]);
  const food = useSessionSearchCount([
    ...SESSION_FILTERS,
    { field: "product_type", value: "FOOD" },
  ]);
  const cosmetic = useSessionSearchCount([
    ...SESSION_FILTERS,
    { field: "product_type", value: "COSMETIC" },
  ]);
  const household = useSessionSearchCount([
    ...SESSION_FILTERS,
    { field: "product_type", value: "HOUSEHOLD" },
  ]);

  const counts = {
    WITH_CONTACT: Math.max(total - withoutContact, 0),
    WITHOUT_CONTACT: withoutContact,
    FOOD: food,
    COSMETIC: cosmetic,
    HOUSEHOLD: household,
  };

  return { counts, total };
}
