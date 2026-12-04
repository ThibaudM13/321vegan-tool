import { useQuery } from "@tanstack/react-query";

import { getSearchProducts } from "@/services/apiProducts";
import { useCountProducts } from "@/features/dashboard/useCountProducts";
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
// The search endpoint supports every filter field, including the derived
// brand_contact one that /products/count does not know.
function useSessionSearchCount(filters) {
  const { data } = useQuery({
    queryKey: productsKeys.list(filters, "", 1, 1),
    queryFn: () => getSearchProducts({ filters, sortBy: "", page: 1, size: 1 }),
  });
  return data?.count || 0;
}

// Real totals, counted exactly like the dashboard does: one /products/count
// query per contact state, then summed.
export function useContactSessionCounts() {
  const needContact = useCountProducts([
    { field: "state", value: "NEED_CONTACT" },
  ]);
  const waitingReply = useCountProducts([
    { field: "state", value: "WAITING_BRAND_REPLY" },
  ]);
  const toInvestigate = useCountProducts([
    { field: "state", value: "TO_INVESTIGATE" },
  ]);

  const total =
    (needContact.count || 0) +
    (waitingReply.count || 0) +
    (toInvestigate.count || 0);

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

// Real number of products matching the current setup selection.
export function useSessionFilteredCount(contacts, types) {
  const filters = [...SESSION_FILTERS];
  if (contacts.length === 1) {
    filters.push(
      contacts[0] === "WITHOUT_CONTACT"
        ? { field: "brand_contact", value: "none" }
        : { field: "brand_contact__in", value: "email,form" },
    );
  }
  if (types.length > 0) {
    filters.push(
      types.length === 1
        ? { field: "product_type", value: types[0] }
        : { field: "product_type__in", value: types.join(",") },
    );
  }
  return useSessionSearchCount(filters);
}
