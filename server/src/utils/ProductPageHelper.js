import { ShopifyCredential } from "../models/credential.model.js";
import { ProductPageReels } from "../models/productPage.model.js";
import { ProductPageStory } from "../models/productPageStory.model.js";
import { ProductStatus } from "../models/productStaus.model.js";
import { StoryPlaylist } from "../models/storyplaylist.model.js";
import { handleErrorResponse } from "./ApiError.js";

// get single product data
const fetchProductPageDetails = async (shop, productId, accessToken, productPage, fieldName) => {
    try {
        const productGid = `gid://shopify/Product/${productId}`;

        // GraphQL query
        const query = `
            query getProductById($id: ID!) {
                product(id: $id) {
                    id
                    title
                    handle
                    status
                    images(first: 1) {
                        edges {
                            node {
                                src
                            }
                        }
                    }
                }
            }
        `;

        // Shopify API request
        const shopifyRequest = fetch(`https://${shop}/admin/api/2025-10/graphql.json`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-Shopify-Access-Token": accessToken
            },
            body: JSON.stringify({ query, variables: { id: productGid } })
        });

        // Fetch Shopify product data and MongoDB record in parallel
        const [shopifyResponse, productPageRecord] = await Promise.all([
            shopifyRequest.then((res) => res.json()),
            productPage.findOne({ shop, productId })
        ]);

        const { data, errors } = shopifyResponse;

        // Handle Shopify API errors
        if (errors) {
            return { productData: null, error: errors[0]?.message || "Failed to fetch product" };
        }
        if (!data?.product) {
            return { productData: null, error: "Product not found in Shopify." };
        }

        const product = data.product;

        const productData = {
            id: productId,
            title: product.title,
            imageUrl: product.images.edges[0]?.node?.src || null,
            handle: product.handle,
            [fieldName]: productPageRecord?.[fieldName] || []
        };

        return { productData, error: null };
    } catch (error) {
        return { productData: null, error: error.message };
    }
};

const cursorCache = {};
const API_TIMEOUT = 20000; // 20 sec timeout

// Helper: Safe Fetch with Timeout + Retry
const safeFetch = async (url, options, retries = 3, timeout = API_TIMEOUT) => {
    for (let i = 0; i < retries; i++) {
        try {
            const controller = new AbortController();
            const id = setTimeout(() => controller.abort(), timeout);

            const response = await fetch(url, { ...options, signal: controller.signal });
            clearTimeout(id);

            if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            return await response.json();
        } catch (err) {
            if (i === retries - 1) throw err;
            await new Promise((res) => setTimeout(res, 500 * (i + 1))); // backoff
        }
    }
};

// Helper: Get Nth Page Cursor
const getNthPageCursor = async (shop, accessToken, searchFilter, itemsPerPage, page) => {
    try {
        const cacheKey = `${shop}_${searchFilter}_${itemsPerPage}`;
        if (!cursorCache[cacheKey]) cursorCache[cacheKey] = { 1: null };

        if (cursorCache[cacheKey]?.[page]) return cursorCache[cacheKey][page];

        let lastKnownPage = Math.max(...Object.keys(cursorCache[cacheKey]).map(Number));
        let cursor = cursorCache[cacheKey][lastKnownPage];
        let hasNextPage = true;

        for (let i = lastKnownPage + 1; i <= page && hasNextPage; i++) {
            const query = `
             query getCursors($first: Int!, $after: String, $query: String) {
                 products(first: $first, after: $after, query: $query) {
                     edges { cursor }
                     pageInfo { hasNextPage }
                 }
             }`;

            const variables = { first: itemsPerPage, after: cursor, query: searchFilter };

            const result = await safeFetch(`https://${shop}/admin/api/2025-10/graphql.json`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-Shopify-Access-Token": accessToken
                },
                body: JSON.stringify({ query, variables })
            });

            const edges = result?.data?.products?.edges || [];
            if (edges.length > 0) {
                cursor = edges[edges.length - 1].cursor;
                cursorCache[cacheKey][i] = cursor;
            }
            hasNextPage = result?.data?.products?.pageInfo?.hasNextPage ?? false;
        }

        return cursorCache[cacheKey][page] || null;
    } catch (error) {
        console.error("getNthPageCursor Error:", error.message);
        return null;
    }
};

// Helper: Fetch Shopify Products
const fetchShopifyProducts = async (
    shop,
    accessToken,
    searchFilter,
    itemsPerPage,
    startCursor = null
) => {
    const query = `
        query getProducts($first: Int!, $after: String, $query: String) {
            products(first: $first, after: $after, query: $query) {
                edges {
                    cursor
                    node {
                        id
                        title
                        handle
                        status
                        images(first: 1) { edges { node { src } } }
                    }
                }
                pageInfo { hasNextPage }
            }
        }`;

    const variables = { first: itemsPerPage, after: startCursor, query: searchFilter };

    try {
        const result = await safeFetch(`https://${shop}/admin/api/2025-10/graphql.json`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-Shopify-Access-Token": accessToken
            },
            body: JSON.stringify({ query, variables })
        });

        const { edges = [], pageInfo } = result?.data?.products || {};
        return {
            products: edges.map(({ node, cursor }) => ({ ...node, cursor })),
            totalFetched: edges.length,
            hasNextPage: pageInfo?.hasNextPage || false
        };
    } catch (error) {
        console.error("fetchShopifyProducts Error:", error.message);
        return { products: [], totalFetched: 0, error: error.message };
    }
};

const getAllProducts = async (req, res, type = "reels") => {
    const { shop, limit, page, search, sort } = req.query;

    if (!shop?.trim()) {
        return handleErrorResponse(res, "Shop is required", 400);
    }

    const itemsPerPage = Math.max(parseInt(limit, 10) || 10, 1);
    const currentPage = Math.max(parseInt(page, 10) || 1, 1);
    
    try {
        const [shopifyCredential, productPageStatus] = await Promise.all([
            ShopifyCredential.findOne({ shop: shop.trim() }),
            ProductStatus.findOne({ shopName: shop }).lean()
        ]);

        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        const collection = type === "reels" ? ProductPageReels : ProductPageStory;
        const fieldName = type === "reels" ? "selectedReels" : "selectedStory";
        const isStory = type === "stories";

        // Filtered by reels/stories
        if (["reels", "stories"].includes(sort?.trim())) {
            const filter =
                type === "reels"
                    ? { shop, selectedReels: { $exists: true, $ne: [] } }
                    : { shop, selectedStory: { $exists: true, $ne: null } };

            const productPages = await collection
                .find(filter, { productId: 1, [fieldName]: 1 })
                .skip((currentPage - 1) * itemsPerPage)
                .limit(itemsPerPage + 1) // overfetch to check nextPage
                .lean();

            if (!productPages?.length) {
                return res.status(200).json({
                    message: "No products with attached reels/stories found",
                    data: [],
                    productPageStatus: {
                        reelStatus: productPageStatus?.reelStatus ?? true,
                        storyStatus: productPageStatus?.storyStatus ?? true
                    },
                    pagination: {
                        currentPage,
                        limit: itemsPerPage,
                        itemsPerPage: 0,
                        hasNextPage: false,
                        hasPreviousPage: currentPage > 1
                    }
                });
            }

            // Map Product → field value
            const productIdMap = Object.fromEntries(
                productPages.map((p) => [p.productId, p[fieldName] || (isStory ? "" : [])])
            );

            const productIds = Object.keys(productIdMap).map((id) => `gid://shopify/Product/${id}`);

            // If stories: fetch story names
            let storyNameMap = {};
            if (isStory) {
                const storyIds = productPages
                    .map((p) => p.selectedStory)
                    .filter((id) => !!id) // filter out null/undefined
                    .map((id) => id.toString()); // convert ObjectId -> string

                if (storyIds.length) {
                    const stories = await StoryPlaylist.find(
                        { _id: { $in: storyIds } },
                        { _id: 1, title: 1 }
                    ).lean();

                    storyNameMap = Object.fromEntries(
                        stories.map((s) => [s._id.toString(), s.title])
                    );
                }
            }

            // Fetch Shopify product details
            const query = `
                query ($ids: [ID!]!) {
                  nodes(ids: $ids) {
                    ... on Product {
                      id
                      title
                      handle
                      images(first: 1) { edges { node { src } } }
                    }
                  }
                }`;

            let response;
            try {
                response = await safeFetch(`https://${shop}/admin/api/2025-10/graphql.json`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "X-Shopify-Access-Token": shopifyCredential.accessToken
                    },
                    body: JSON.stringify({ query, variables: { ids: productIds } })
                });
            } catch (err) {
                console.error("Shopify nodes fetch error:", err.message);
                return handleErrorResponse(res, "Failed to fetch Shopify product details", 502);
            }

            let shopifyProducts = response?.data?.nodes?.filter(Boolean) || [];

            // Apply search filter
            if (search?.trim()) {
                const s = search.trim().toLowerCase();
                shopifyProducts = shopifyProducts.filter(
                    (p) => p.title?.toLowerCase().includes(s) || p.handle?.toLowerCase().includes(s)
                );
            }

            // Merge Shopify + Local DB Data
            const mergedData = shopifyProducts.map((product) => {
                const id = product.id.split("/").pop();
                return {
                    id,
                    title: product.title,
                    imageUrl: product.images?.edges?.[0]?.node?.src || null,
                    handle: product.handle,
                    [fieldName]: isStory
                        ? storyNameMap[productIdMap[id]] || ""
                        : productIdMap[id] || []
                };
            });

            const paginatedData = mergedData.slice(0, itemsPerPage);
            const hasNextPage = productPages.length > itemsPerPage;

            return res.status(200).json({
                message: "Filtered products with attached reels/stories fetched",
                data: paginatedData,
                productPageStatus: {
                    reelStatus: productPageStatus?.reelStatus ?? true,
                    storyStatus: productPageStatus?.storyStatus ?? true
                },
                pagination: {
                    currentPage,
                    limit: itemsPerPage,
                    itemsPerPage: paginatedData.length,
                    hasNextPage,
                    hasPreviousPage: currentPage > 1
                }
            });
        }

        // Default Shopify cursor pagination
        const searchFilter = search?.trim()
            ? `title:*${search.trim()}* status:active`
            : "status:active";

        let cursor = null;
        if (currentPage > 1) {
            try {
                cursor = await getNthPageCursor(
                    shop,
                    shopifyCredential.accessToken,
                    searchFilter,
                    itemsPerPage,
                    currentPage
                );
            } catch (err) {
                console.error("getNthPageCursor Error:", err.message);
                return handleErrorResponse(res, "Failed to calculate pagination cursor", 500);
            }
        }

        const { products, error, hasNextPage } = await fetchShopifyProducts(
            shop,
            shopifyCredential.accessToken,
            searchFilter,
            itemsPerPage,
            cursor
        );

        if (error) {
            return handleErrorResponse(res, error, 502);
        }

        const productIds = products.map((p) => p.id.split("/").pop());
        const productPages = await collection
            .find({ shop, productId: { $in: productIds } }, { productId: 1, [fieldName]: 1 })
            .lean();

        const productReelMap = Object.fromEntries(
            productPages.map((p) => [p.productId, p[fieldName] || (isStory ? "" : [])])
        );

        // If stories → convert story IDs to names
        let storyNameMap = {};

        if (isStory) {
            const storyIds = productPages
                .map((p) => p.selectedStory)
                .filter((id) => !!id) // filter out null/undefined
                .map((id) => id.toString()); // convert ObjectId -> string

            if (storyIds.length) {
                const stories = await StoryPlaylist.find(
                    { _id: { $in: storyIds } },
                    { _id: 1, title: 1 }
                ).lean();

                storyNameMap = Object.fromEntries(stories.map((s) => [s._id.toString(), s.title]));
            }
        }

        const productData = products.map((product) => {
            const id = product.id.split("/").pop();
            const storyValue =
                type === "stories"
                    ? storyNameMap[productReelMap[id]] || ""
                    : productReelMap[id] || [];
            return {
                id,
                title: product.title,
                imageUrl: product.images?.edges?.[0]?.node?.src || null,
                handle: product.handle,
                [fieldName]: storyValue
            };
        });

        return res.status(200).json({
            message: "Products fetched successfully",
            data: productData,
            productPageStatus: {
                reelStatus: productPageStatus?.reelStatus ?? true,
                storyStatus: productPageStatus?.storyStatus ?? true
            },
            pagination: {
                currentPage,
                limit: itemsPerPage,
                itemsPerPage: productData.length,
                hasNextPage,
                hasPreviousPage: currentPage > 1
            }
        });
    } catch (err) {
        console.error("getAllProducts Fatal Error:", err);
        return handleErrorResponse(res, "Failed to fetch products", 500);
    }
};

export { fetchShopifyProducts, fetchProductPageDetails, getAllProducts };
