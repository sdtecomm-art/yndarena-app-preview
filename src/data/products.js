// Yndarena product categories (v21, 2026-12-09, owner): Care starts by choosing the product, because each one has its
// own care and cleaning. Today there is one category, cutting boards. A new category adds an entry here with its own
// routine; the Care tab picks it up. Cleaning lives in a short video on Yndarena's social accounts (owner, 2026-11-08:
// no everyday-care text in the app), so each product only holds the link.
export const PRODUCTS = {
  'cutting-boards': {
    name: 'Cutting boards',
    set: 'Your 3-board set',
    routine: 'water-test', // the care routine this product uses (see Care.jsx)
    cleanVideo: null, // put the cleaning video address here (Instagram, TikTok or YouTube)
    available: true,
  },
};
export const DEFAULT_PRODUCT = 'cutting-boards';
export const productsOf = (user) => {
  const list = (user.products || [DEFAULT_PRODUCT]).filter((k) => PRODUCTS[k]);
  return list.length ? list : [DEFAULT_PRODUCT];
};
export const currentProduct = (user) => (PRODUCTS[user.careProduct] && productsOf(user).includes(user.careProduct) ? user.careProduct : productsOf(user)[0]);
