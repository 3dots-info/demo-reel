import { PLAYLIST_CUSTOMIZE_DESIGN } from "../constant.js";
import { Customize } from "../models/customize.model.js";
import { Reel } from "../models/reel.model.js";
import { ShopifyObject } from "./Shopify.js";
import { v4 as uuidv4 } from "uuid";

// create a random playlist id
export function generateRandomId() {
    const randomString = Math.random().toString(36).substring(2, 5); // Generates a random 3-character string
    const randomNumber = Math.floor(100 + Math.random() * 900); // Generates a 3-digit number
    return `${randomString}_${randomNumber}`;
}

const fetchAndMergePlaylistData = async (playlistData, shopifyCredential) => {
    try {
        const shopify = ShopifyObject(shopifyCredential.shop, shopifyCredential.accessToken);
        const reelIds = playlistData.videoDetails;

        // Fetch reels
        const reels = await Reel.find({ _id: { $in: reelIds } }).select(
            "reelUploadLink trimmedVideoUploadLink productIds reelTitle billingViews trialViews"
        );

        // Extract unique product IDs
        const productIds = Array.from(new Set(reels.flatMap((reel) => reel.productIds)));

        // Fetch product details for each product ID
        const productDetailsMap = {};
        const productFetchPromises = productIds.map(async (productId) => {
            try {
                const productInfo = await fetchProductWithRetry(shopify, productId);

                productDetailsMap[productId] = productInfo;
            } catch (error) {
                console.error(`Failed to fetch product ${productId}:`, error);
                productDetailsMap[productId] = null;
            }
        });

        await Promise.all(productFetchPromises);

        // fetch customize settings
        let customizeSettings = await Customize.findOne({
            shopName: playlistData.shopName
        });

        if (customizeSettings && customizeSettings?.reelPlaylist[0]) {
            customizeSettings = customizeSettings?.reelPlaylist[0];
        } else {
            customizeSettings = PLAYLIST_CUSTOMIZE_DESIGN;
        }

        // Attach enriched data to each playlist's reels
        const enrichedData = {
            videoDetails: playlistData.videoDetails
                .map((reelId) => {
                    const reel = reels.find((reel) => reel._id.toString() === reelId.toString());
                    if (reel) {
                        return {
                            productDetails: reel.productIds.map(
                                (id) => productDetailsMap[id] || {}
                            ),
                            videoDetails: {
                                shortVideoLink: reel.trimmedVideoUploadLink,
                                fullVideoLink: reel.reelUploadLink,
                                reelTitle: reel.reelTitle,
                                videoId: reel._id,
                                totalViews: reel.trialViews + reel.billingViews
                            }
                        };
                    }
                    return null;
                })
                .filter(Boolean),
            isPublish: playlistData.isPublish,
            customizeSettings: customizeSettings,
            playlistName: playlistData.playListName,
            currencyCode: shopifyCredential.currencyCode
        };

        return { data: enrichedData };
    } catch (error) {
        console.error("Error in fetchAndMergePlaylistData:", error);
        return { data: [] };
    }
};

const generateUniqueTitleName = (originalName) => {
    // Trim whitespace and handle case-insensitivity
    const trimmedName = originalName.trim();

    // Check if the original name is exactly "Copy of" (case-insensitive)
    if (/^Copy of$/i.test(trimmedName)) {
        return `Copy of_${uuidv4().slice(0, 6)}`;
    }

    // Remove any existing "Copy of" prefix and trailing UUID
    const baseName = trimmedName.replace(/^Copy of\s+/i, "").replace(/_\w{6}$/, "");

    // Generate the new unique name
    return `Copy of ${baseName}_${uuidv4().slice(0, 6)}`;
};


const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const fetchProductWithRetry = async (shopify, productId, retries = 5, initialRetryDelay = 5) => {
    let attempt = 1;
    let retryDelay = initialRetryDelay; // Start with an initial retry delay.

    // Define the GraphQL query
    const query = `
query getProduct($id: ID!) {
  product(id: $id) {
    id
    title
    handle
    vendor
    productType
    status
    descriptionHtml
    images(first: 20) {
      edges {
        node {
          originalSrc
        }
      }
    }
    variants(first: 10) {
      edges {
        node {
          id
          inventoryQuantity
          inventoryPolicy
          price
          sku
          title
          compareAtPrice
          inventoryItem {
            id
          }
          image {
            transformedSrc
          }
        }
      }
    }
    options {
      name
      position
      values
    }
  }
}
`;

    while (attempt <= retries) {
        try {
            // Attempt to fetch product using GraphQL
            const response = await shopify.graphql(query, {
                id: `gid://shopify/Product/${productId}`
            });

            const product = response.product;
            if (!product) {
                throw new Error(`Product not found for ID: ${productId}`);
            }

            // Dynamically transform the product data to the required format
            return {
                title: product.title.replace(/<\/?[^>]+(>|$)/g, ""),
                description: product.descriptionHtml.replace(/<\/?[^>]+(>|$)/g, "") || null, // Handle missing descriptions
                price: product.variants.edges[0]?.node.price || null,
                regularPrice: product.variants.edges[0]?.node.compareAtPrice || null,
                // imageUrl: product.images.edges[0]?.node.originalSrc || null,
                imageUrl: product.images?.edges?.map((edge) => edge.node.originalSrc) || [],
                id: parseInt(product.id.split("/").pop(), 10),
                handle: product.handle,
                options: product.options
                    ? product.options.map((option) => ({
                          name: option.name,
                          position: option.position,
                          values: option.values
                      }))
                    : [],
                variants: product.variants.edges
                    ? product.variants.edges.map((edge) => ({
                          variantId: parseInt(edge.node.id.split("/").pop(), 10),
                          variantTitle: edge.node.title,
                          variantPrice: edge.node.price || null,
                          regularPrice: edge.node.compareAtPrice || null,
                          inventoryItemId: parseInt(
                              edge.node.inventoryItem.id.split("/").pop(),
                              10
                          ),
                          inventoryQuantity: edge.node.inventoryQuantity || 0,
                          oldInventoryQuantity: edge.node.inventoryQuantity, // Set old inventory to current
                          variantImage: edge.node.image?.transformedSrc || null // Default if no variant image
                      }))
                    : []
            };
        } catch (error) {
            if (
                error.extensions?.code === "THROTTLED" ||
                (error.response && error.response.status === 429)
            ) {
                console.warn(
                    `Throttled for product ${productId}. Retrying in ${retryDelay}ms (Attempt ${attempt}/${retries})`
                );

                await delay(retryDelay);
                retryDelay = Math.min(retryDelay * 2, 5000); // exponential backoff (max 5s)
            } else {
                console.error(
                    `Failed to fetch product ${productId} on attempt ${attempt}:`,
                    error.message
                );
                throw error;
            }
        }

        // Increment attempt count for the next retry
        attempt++;
    }

    // If all retries fail, throw an error
    throw new Error(`Failed to fetch product ${productId} after ${retries} retries.`);
};

// first playlist data helper
const getReelProductDetails = async (shopify, productId, retries = 5, initialRetryDelay = 5) => {
    let attempt = 1;
    let retryDelay = initialRetryDelay; // Start with an initial retry delay.

    // Define the GraphQL query
    const query = `
    query getProduct($id: ID!) {
      product(id: $id) {
        id
        title
        images(first: 1) {
          edges {
            node {
              originalSrc
            }
          }
        }
        variants(first: 1) {
          edges {
            node {
              id
              inventoryQuantity
              price
              compareAtPrice
              image {
                transformedSrc
              }
            }
          }
        }
      }
    }
  `;

    while (attempt <= retries) {
        try {
            // Attempt to fetch product using GraphQL
            const response = await shopify.graphql(query, {
                id: `gid://shopify/Product/${productId}`
            });

            const product = response.product;
            if (!product) {
                throw new Error(`Product not found for ID: ${productId}`);
            }

            // Dynamically transform the product data to the required format
            return {
                id: product.id.split("/").pop(),
                title: product.title,
                imageUrl: product.images?.edges?.length
                    ? product.images.edges.map((edge) => edge.node?.originalSrc)
                    : [],
                price: product.variants?.edges?.[0]?.node?.price || null,
                regularPrice: product.variants?.edges?.[0]?.node?.compareAtPrice || null,
                variants:
                    product.variants?.edges?.map((edge) => ({
                        variantId: edge.node.id.split("/").pop(),
                        inventoryQuantity: edge.node.inventoryQuantity ?? 0
                    })) || []
            };
        } catch (error) {
            if (
                error.extensions?.code === "THROTTLED" ||
                (error.response && error.response.status === 429)
            ) {
                console.warn(
                    `Throttled for product ${productId}. Retrying in ${retryDelay}ms (Attempt ${attempt}/${retries})`
                );

                await delay(retryDelay);
                retryDelay = Math.min(retryDelay * 2, 5000); // exponential backoff (max 5s)
            } else {
                console.error(
                    `Failed to fetch product ${productId} on attempt ${attempt}:`,
                    error.message
                );
                throw error;
            }
        }

        // Increment attempt count for the next retry
        attempt++;
    }

    // If all retries fail, throw an error
    throw new Error(`Failed to fetch product ${productId} after ${retries} retries.`);
};

const fetchPlaylistReelProductDetails = async (shopify, productIds) => {
  const productDetails = [];
  const BATCH_SIZE = 5;   // bigger batch
  const BATCH_DELAY = 100; // smaller delay

  for (let i = 0; i < productIds.length; i += BATCH_SIZE) {
    const batch = productIds.slice(i, i + BATCH_SIZE);

    // fetch all batch products in parallel
    const results = await Promise.all(
      batch.map((productId) => getReelProductDetails(shopify, productId))
    );

    productDetails.push(...results);

    if (i + BATCH_SIZE < productIds.length) {
      await delay(BATCH_DELAY);
    }
  }

  return productDetails;
};


// click playlist, reel pops and PP reels video data helper
const getReelClickProductDetails = async (
    shopify,
    productId,
    fullDetails = false,
    retries = 5,
    initialRetryDelay = 5
) => {
    let attempt = 1;
    let retryDelay = initialRetryDelay;

    // GraphQL query (full details)
    const fullQuery = `
    query getProduct($id: ID!) {
      product(id: $id) {
        id
        title
        handle
        vendor
        productType
        status
        descriptionHtml
        images(first: 20) {
          edges {
            node { originalSrc }
          }
        }
        variants(first: 10) {
          edges {
            node {
              id
              inventoryQuantity
              inventoryPolicy
              price
              sku
              title
              compareAtPrice
              inventoryItem { id }
              image { transformedSrc }
            }
          }
        }
        options {
          name
          position
          values
        }
      }
    }
  `;

    // GraphQL query (lightweight)
    const lightQuery = `
    query getProduct($id: ID!) {
      product(id: $id) {
        id
        handle
        images(first: 1) {
          edges { node { originalSrc } }
        }
        variants(first: 1) {
          edges {
            node {
              id
              inventoryQuantity
            }
          }
        }
      }
    }
  `;

    const query = fullDetails ? fullQuery : lightQuery;

    while (attempt <= retries) {
        try {
            const response = await shopify.graphql(query, {
                id: `gid://shopify/Product/${productId}`
            });

            const product = response.product;
            if (!product) throw new Error(`Product not found for ID: ${productId}`);

            if (fullDetails) {
                // return full product details
                return {
                    id: parseInt(product.id.split("/").pop(), 10),
                    handle: product.handle,
                    title: product.title?.replace(/<\/?[^>]+(>|$)/g, ""),
                    description: product.descriptionHtml?.replace(/<\/?[^>]+(>|$)/g, "") || null,
                    price: product.variants.edges[0]?.node.price || null,
                    regularPrice: product.variants.edges[0]?.node.compareAtPrice || null,
                    imageUrl: product.images?.edges?.map((e) => e.node.originalSrc) || [],
                    options:
                        product.options?.map((opt) => ({
                            name: opt.name,
                            position: opt.position,
                            values: opt.values
                        })) || [],
                    variants:
                        product.variants.edges?.map((edge) => ({
                            variantId: parseInt(edge.node.id.split("/").pop(), 10),
                            variantTitle: edge.node.title,
                            variantPrice: edge.node.price || null,
                            regularPrice: edge.node.compareAtPrice || null,
                            inventoryItemId: parseInt(
                                edge.node.inventoryItem.id.split("/").pop(),
                                10
                            ),
                            inventoryQuantity: edge.node.inventoryQuantity || 0,
                            oldInventoryQuantity: edge.node.inventoryQuantity,
                            variantImage: edge.node.image?.transformedSrc || null
                        })) || []
                };
            } else {
                // return lightweight product
                return {
                    id: parseInt(product.id.split("/").pop(), 10),
                    handle: product.handle,
                    imageUrl: product.images?.edges?.length
                        ? [product.images.edges[0].node.originalSrc]
                        : [],
                    variants: product.variants?.edges?.length
                        ? [
                              {
                                  variantId: parseInt(
                                      product.variants.edges[0].node.id.split("/").pop(),
                                      10
                                  ),
                                  inventoryQuantity:
                                      product.variants.edges[0].node.inventoryQuantity ?? 0
                              }
                          ]
                        : []
                };
            }
        } catch (error) {
            if (error.extensions?.code === "THROTTLED" || error.response?.status === 429) {
                console.warn(
                    `Throttled for product ${productId}. Retrying in ${retryDelay}ms (Attempt ${attempt}/${retries})`
                );
                await delay(retryDelay);
                retryDelay = Math.min(retryDelay * 2, 5000);
            } else {
                console.error(
                    `Failed to fetch product ${productId} on attempt ${attempt}:`,
                    error.message
                );
                throw error;
            }
        }
        attempt++;
    }
    throw new Error(`Failed to fetch product ${productId} after ${retries} retries.`);
};

const fetchReelClickProductDetails = async (shopify, productIds) => {
    const productDetails = [];
    const BATCH_SIZE = 5; // bigger batch
    const BATCH_DELAY = 100; // lower delay

    for (let i = 0; i < productIds.length; i += BATCH_SIZE) {
        const batch = productIds.slice(i, i + BATCH_SIZE);

        const results = await Promise.all(
            batch.map((productId, j) => {
                const isFirst = i === 0 && j === 0; // first product overall
                return getReelClickProductDetails(shopify, productId, isFirst);
            })
        );

        productDetails.push(...results);

        if (i + BATCH_SIZE < productIds.length) {
            await delay(BATCH_DELAY);
        }
    }

    return productDetails;
};

// quiz find product handle
const getProductHandleOnly = async (shopify, productId) => {
    if (!shopify || !productId) {
        throw new Error("Missing required parameters: shopify instance or productId");
    }

    const query = `
    query getProduct($id: ID!) {
      product(id: $id) {
        handle
      }
    }
  `;

    try {
        const response = await shopify.graphql(query, {
            id: `gid://shopify/Product/${productId}`
        });

        if (!response?.product) {
            console.warn(` Product not found for ID: ${productId}`);
            return null;
        }

        return response.product.handle || null;
    } catch (error) {
        return null; // safe fallback
    }
};

// Helper function to generate random numeric ID
const generateRandomNumericId = () => {
    return Math.floor(Math.random() * 1e12); // Generate a random number up to 12 digits
};

export {
    fetchAndMergePlaylistData,
    generateUniqueTitleName,
    fetchProductWithRetry,
    generateRandomNumericId,
    fetchPlaylistReelProductDetails,
    getProductHandleOnly,
    fetchReelClickProductDetails
};