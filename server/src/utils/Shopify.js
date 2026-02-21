import Shopify from "shopify-api-node";

export function ShopifyObject(shopName, accessToken) {
  try {
    const shopify = new Shopify({
      shopName: shopName,
      accessToken: accessToken,
      apiVersion: "2025-10",
    });
    return shopify;
  } catch (error) {
    return null;
  }
}
