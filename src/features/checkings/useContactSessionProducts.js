import { useQuery } from "@tanstack/react-query";

import { getSearchProducts } from "@/services/apiProducts";
import { productsKeys } from "@/features/products/queryKeyFactory";

// 20 products per session is already a lot of brand contacts for a single contributor.
const SESSION_PAGE_SIZE = 20;

// Only products that still need to be contacted: NEED_CONTACT everywhere,
// plus TO_INVESTIGATE ("Cosmétique à vérif") for cosmetic and household products.
// WAITING_BRAND_REPLY ("Contacté") is already contacted, so it is out of scope.
const SESSION_STATES = ["NEED_CONTACT", "TO_INVESTIGATE"];

const TYPE_STATES = {
  FOOD: ["NEED_CONTACT"],
  COSMETIC: ["NEED_CONTACT", "TO_INVESTIGATE"],
  HOUSEHOLD: ["NEED_CONTACT", "TO_INVESTIGATE"],
};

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

// Filters used to fetch the session products: type/state scope from the
// selected types, plus brand_contact=none server-side when only "without
// contact" is selected ("with contact" is applied client-side, since
// brand_contact has no "not none" operator).
export function buildSessionFilters(types, contacts) {
  const filters = scopedFilters(types);
  if (contacts.length === 1 && contacts[0] === "WITHOUT_CONTACT") {
    filters.push({ field: "brand_contact", value: "none" });
  }
  return filters;
}

export function useContactSessionProducts(filters, enabled = false) {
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

// Product type counts for the currently selected contact option (used by the
// setup so they update when the user checks avec/sans contact).
// brand_contact only accepts email/form/none (no __in), so "with contact"
// is computed as type total minus type "none".
export function useTypeOptionCounts(contacts) {
  const onlyWithout =
    contacts.length === 1 && contacts[0] === "WITHOUT_CONTACT";
  const onlyWith = contacts.length === 1 && contacts[0] === "WITH_CONTACT";

  function typeFilters(type) {
    return [
      { field: "state__in", value: TYPE_STATES[type].join(",") },
      { field: "product_type", value: type },
    ];
  }

  const foodAll = useSessionSearchCount(typeFilters("FOOD"));
  const foodNone = useSessionSearchCount([
    ...typeFilters("FOOD"),
    { field: "brand_contact", value: "none" },
  ]);
  const cosmeticAll = useSessionSearchCount(typeFilters("COSMETIC"));
  const cosmeticNone = useSessionSearchCount([
    ...typeFilters("COSMETIC"),
    { field: "brand_contact", value: "none" },
  ]);
  const householdAll = useSessionSearchCount(typeFilters("HOUSEHOLD"));
  const householdNone = useSessionSearchCount([
    ...typeFilters("HOUSEHOLD"),
    { field: "brand_contact", value: "none" },
  ]);

  function pick(all, none) {
    if (onlyWithout) return none;
    if (onlyWith) return Math.max(all - none, 0);
    return all;
  }

  return {
    FOOD: pick(foodAll, foodNone),
    COSMETIC: pick(cosmeticAll, cosmeticNone),
    HOUSEHOLD: pick(householdAll, householdNone),
  };
}

// Filters for a given type selection. The state scope depends on the
// selected types: FOOD only looks at NEED_CONTACT, cosmetic/household
// also include TO_INVESTIGATE.
function scopedFilters(types) {
  const states =
    types.length === 0 ||
    types.includes("COSMETIC") ||
    types.includes("HOUSEHOLD")
      ? SESSION_STATES
      : TYPE_STATES.FOOD;

  const filters = [{ field: "state__in", value: states.join(",") }];
  if (types.length > 0) {
    filters.push(
      types.length === 1
        ? { field: "product_type", value: types[0] }
        : { field: "product_type__in", value: types.join(",") },
    );
  }
  return filters;
}

// brand_contact only accepts email/form/none (no __in), so "with contact"
// is computed as scoped total minus scoped "none".
function useScopedContactCounts(baseFilters) {
  const all = useSessionSearchCount(baseFilters);
  const withoutContact = useSessionSearchCount([
    ...baseFilters,
    { field: "brand_contact", value: "none" },
  ]);
  return {
    all,
    withoutContact,
    counts: {
      WITH_CONTACT: Math.max(all - withoutContact, 0),
      WITHOUT_CONTACT: withoutContact,
    },
  };
}

// Contact option counts for the currently selected types (used by the setup
// so they update when the user checks alimentaire / cosmétique / entretien).
export function useContactOptionCounts(types) {
  return useScopedContactCounts(scopedFilters(types)).counts;
}

// Real number of products matching the current setup selection.
export function useSessionFilteredCount(contacts, types) {
  const { all, withoutContact } = useScopedContactCounts(scopedFilters(types));

  if (contacts.length !== 1) return all;
  if (contacts[0] === "WITHOUT_CONTACT") return withoutContact;
  return Math.max(all - withoutContact, 0);
}
