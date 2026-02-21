import { Reel } from "../models/reel.model.js";
import { credential, handleErrorResponse } from "../utils/ApiError.js";
import { ShopifyObject } from "../utils/Shopify.js";
import axios from "axios";

// get all collections
const getCollections = async (req, res) => {
    const { shop, after, before, limit = 10, search } = req.query;

    // validate shop
    if (!shop?.trim()) {
        return handleErrorResponse(res, "Shop query parameter is required", 400);
    }

    // validate limit
    const itemsPerPage = parseInt(limit, 10);
    if (isNaN(itemsPerPage) || itemsPerPage <= 0) {
        return handleErrorResponse(res, "Invalid limit parameter", 400);
    }

    try {
        const trimmedShop = shop.trim();

        const shopifyCredential = await credential(trimmedShop);
        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        const shopify = ShopifyObject(trimmedShop, shopifyCredential.accessToken);

        // GraphQL query (supports both next + previous)
        const query = `
            query getCollections($first: Int, $last: Int, $after: String, $before: String, $query: String) {
                collections(first: $first, last: $last, after: $after, before: $before, query: $query) {
                    edges {
                        cursor
                        node {
                            id
                            title
                            handle
                            updatedAt
                            sortOrder
                            image {
                                src
                                altText
                            }
                        }
                    }
                    pageInfo {
                        hasNextPage
                        hasPreviousPage
                        startCursor
                        endCursor
                    }
                }
            }
        `;

        const searchQuery = search?.trim() ? `title:*${search.trim()}*` : null;

        // build variables dynamically
        const variables = { query: searchQuery };

        if (before) {
            variables.last = itemsPerPage;
            variables.before = before;
        } else {
            variables.first = itemsPerPage;
            variables.after = after || null;
        }

        // Fetch collections
        const response = await shopify.graphql(query, variables);
        if (!response?.collections) {
            return handleErrorResponse(res, "Failed to fetch collections", 500);
        }

        const { edges = [], pageInfo = {} } = response.collections;
        if (!edges.length) {
            return res.status(200).json({
                message: "No collections found",
                data: [],
                pagination: {
                    hasNextPage: pageInfo.hasNextPage,
                    hasPreviousPage: pageInfo.hasPreviousPage,
                    startCursor: pageInfo.startCursor,
                    endCursor: pageInfo.endCursor
                }
            });
        }

        // Format result
        const collections = edges.map(({ cursor, node }) => ({
            ...node,
            cursor
        }));

        return res.status(200).json({
            message: "Collections fetched successfully",
            data: collections,
            pagination: {
                hasNextPage: pageInfo.hasNextPage,
                hasPreviousPage: pageInfo.hasPreviousPage,
                startCursor: pageInfo.startCursor,
                endCursor: pageInfo.endCursor
            }
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to Fetch Collections", 500);
    }
};

// ids wise find product details
const fetchProductDetails = async (shop, accessToken, productIds) => {
    try {
        // Encode product IDs into global ID format
        const encodedIds = productIds.map((id) => `gid://shopify/Product/${id}`);

        // Define the GraphQL query
        const query = `
            query($ids: [ID!]!) {
                nodes(ids: $ids) {
                    ... on Product {
                        id
                        title
                        handle
                        status
                        resourcePublications(first: 100) {
                            nodes {
                                isPublished
                            }
                        }
                        images(first: 1) {
                            edges {
                                node {
                                    src
                                }
                            }
                        }
                    }
                }
            }
        `;

        // Fetch product details using GraphQL
        const response = await axios.post(
            `https://${shop}/admin/api/2025-10/graphql.json`,
            {
                query: query,
                variables: { ids: encodedIds }
            },
            {
                headers: {
                    "X-Shopify-Access-Token": accessToken,
                    "Content-Type": "application/json"
                }
            }
        );

        const products = response?.data?.data?.nodes;

        // Filter only ACTIVE products published in a sales channel
        const filteredProducts = products
            .filter((product) => product?.status === "ACTIVE")
            .filter((product) =>
                product?.resourcePublications?.nodes?.some((pub) => pub.isPublished)
            );

        if (filteredProducts.length === 0) {
            console.log("No products found for the given IDs");
            return [];
        }

        // Map the product data to the required format
        return filteredProducts.map((product) => ({
            id: product.id.split("/").pop(),
            title: product.title,
            imageUrl: product.images.edges[0]?.node?.src || null, // Get the first image URL if available
            handle: product.handle
        }));
    } catch (error) {
        return [];
    }
};

// format product data
const formatProductData = (product) => {
    return {
        title: product.title.replace(/<\/?[^>]+(>|$)/g, ""),
        description: product.descriptionHtml?.replace(/<\/?[^>]+(>|$)/g, "") || null,
        price: product.variants.edges[0]?.node.price || null,
        regularPrice: product.variants.edges[0]?.node.compareAtPrice || null,
        // imageUrl: product.images.edges[0]?.node.originalSrc || null,
        imageUrl: product.images?.edges?.map((edge) => edge.node.originalSrc) || [],
        id: product.id.split("/").pop(),
        handle: product.handle,
        options: product.options.map((option) => ({
            name: option.name,
            position: option.position,
            values: option.values
        })),
        variants: product.variants.edges.map(({ node }) => ({
            variantId: parseInt(node.id.split("/").pop(), 10),
            variantTitle: node.title,
            variantPrice: node.price,
            regularPrice: node.compareAtPrice || "0.00",
            inventoryItemId: node.inventoryItem.id,
            inventoryQuantity: node.inventoryQuantity,
            variantImage: node.image?.transformedSrc || null
        }))
    };
};

// tag product reels wise fetch products
const getProducts = async (req, res) => {
    const { shop, reelId, cursor = null, limit = 10, search, filter = "" } = req.query;

    if (!shop?.trim()) return handleErrorResponse(res, "Shop query parameter is required", 400);

    try {
        // validate credential and reel data
        const trimShop = shop.trim();
        const shopifyCredential = await credential(trimShop);
        if (!shopifyCredential) return handleErrorResponse(res, "Shop not found", 404);

        const reelData = await Reel.findById(reelId).select("productIds").lean();
        if (!reelData) return handleErrorResponse(res, "Reel not found", 404);

        let mainQuery = "";
        let variables = {};
        let isTaggedQuery = false;

        // Tagged products filter
        if (filter?.trim() === "tagged") {
            isTaggedQuery = true;
            const ids = reelData?.productIds.map((id) => `gid://shopify/Product/${id}`);

            mainQuery = `
              query getProductsByIds($ids: [ID!]!) {
                nodes(ids: $ids) {
                  ... on Product {
                    id
                    title
                    handle
                    images(first: 1) {
                      edges {
                        node {
                          src
                        }
                      }
                    }
                  }
                }
              }
            `;

            variables = { ids };
        } else {
            // All products search
            let shopifyQuery = `status:active published_status:published`;
            if (search?.trim()) {
                const keyword = search.trim();
                shopifyQuery += ` AND (title:*${keyword}* OR handle:*${keyword}*)`;
            }

            mainQuery = `
              query getProducts($first: Int!, $after: String, $query: String) {
                products(first: $first, after: $after, query: $query) {
                  edges {
                    cursor
                    node {
                      id
                      title
                      handle
                      images(first: 1) {
                        edges {
                          node {
                            src
                          }
                        }
                      }
                    }
                  }
                  pageInfo {
                    hasNextPage
                    endCursor
                  }
                }
              }
            `;

            variables = {
                first: Number(limit),
                after: cursor || null,
                query: shopifyQuery
            };
        }

        // Fetch
        const response = await fetch(`https://${trimShop}/admin/api/2025-10/graphql.json`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-Shopify-Access-Token": shopifyCredential.accessToken
            },
            body: JSON.stringify({ query: mainQuery, variables })
        });

        if (!response.ok)
            return handleErrorResponse(
                res,
                `Shopify API Error: ${response.statusText}`,
                response.status
            );

        const json = await response.json();
        const { data, errors } = json;

        if (errors?.length)
            return handleErrorResponse(res, errors[0]?.message || "Failed to fetch products", 500);

        // Format output based on query type
        let products = [];
        let pageInfo = { hasNextPage: false, endCursor: null };

        if (isTaggedQuery) {
            products = data?.nodes?.filter(Boolean).map((node) => ({
                id: node.id.split("/").pop(),
                title: node.title,
                handle: node.handle,
                imageUrl: node.images?.edges?.[0]?.node?.src || null,
                isChecked: true
            }));

            // Apply search filter in JS
            if (search?.trim()) {
                const keyword = search.trim().toLowerCase();
                products = products.filter(
                    (p) =>
                        p.title.toLowerCase().includes(keyword) ||
                        p.handle.toLowerCase().includes(keyword)
                );
            }
        } else {
            if (!data?.products) return handleErrorResponse(res, "No products found", 404);

            products = data.products.edges.map(({ node }) => ({
                id: node.id.split("/").pop(),
                title: node.title,
                handle: node.handle,
                imageUrl: node.images?.edges?.[0]?.node?.src || null,
                isChecked: reelData?.productIds?.includes(Number(node.id.split("/").pop()))
            }));

            pageInfo = data.products.pageInfo;
        }

        return res.status(200).json({
            message: "Products fetched successfully",
            data: products,
            pageInfo,
            currentTagProducts: reelData?.productIds || []
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch products", 500);
    }
};

// find single product data
const getSingleProduct = async (req, res) => {
    const { shop, productId } = req.body;

    // Validate query parameters
    if (!shop?.trim()) {
        return handleErrorResponse(res, "Shop query parameter is required", 400);
    }

    try {
        // Fetch Shopify credentials for the given shop
        const shopifyCredential = await credential(shop);
        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        const { accessToken } = shopifyCredential;
        // GraphQL query to fetch the product details
        const query = `
        {
            product(id: "gid://shopify/Product/${productId}") {
                id
                title
                handle
                descriptionHtml
                status
                images(first: 20) {
                    edges {
                        node {
                            id
                            originalSrc
                            transformedSrc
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
                    id
                    name
                    position
                    values
                }
                resourcePublications(first: 10) {
                    nodes {
                        isPublished
                    }
                }
            }
        }`;

        // Send the GraphQL request using fetch
        const response = await fetch(`https://${shop}/admin/api/2025-10/graphql.json`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-Shopify-Access-Token": accessToken
            },
            body: JSON.stringify({ query })
        });

        if (!response.ok) {
            return handleErrorResponse(res, "Failed to fetch product", 404);
        }

        const responseData = await response.json();
        const productData = responseData.data?.product;

        // Ensure the product is ACTIVE and published in a sales channel
        if (
            !productData ||
            productData.status !== "ACTIVE" ||
            !productData.resourcePublications?.nodes?.some((pub) => pub.isPublished)
        ) {
            return handleErrorResponse(res, "No active and published product found", 404);
        }

        // Format the product data
        const formattedProduct = formatProductData(productData);

        return res.status(200).json({ product: formattedProduct });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch product", 500);
    }
};

// check collection inner product exist or not
const isProductInAnyCollection = async (shop, accessToken, productId, collectionIds = []) => {
    try {
        // Parameter validation
        if (!shop?.trim()) throw new Error("Shop parameter is required");
        if (!productId) throw new Error("Product ID is required");
        if (!Array.isArray(collectionIds) || collectionIds.length === 0) {
            throw new Error("Collection IDs must be a non-empty array");
        }

        const shopify = ShopifyObject(shop, accessToken);
        const productGid = `gid://shopify/Product/${productId}`;

        // Check product in each collection
        for (const collectionId of collectionIds) {
            const query = `
                query CheckProductInCollection($productId: ID!, $collectionId: ID!) {
                    product(id: $productId) {
                        id
                        inCollection(id: $collectionId)
                    }
                }
            `;

            const response = await shopify.graphql(query, {
                productId: productGid,
                collectionId: collectionId
            });

            if (response?.product?.inCollection) {
                return true; // Product exists in at least one collection
            }
        }

        return false; // Product not found in any collection
    } catch (error) {
        console.error(`Error in isProductInAnyCollection: ${error.message}`);
        return false; // Fail-safe
    }
};

// find all products
const productsList = async (req, res) => {
    const { shop, after, before, limit = 10, search } = req.query;

    // Validate shop param
    if (!shop?.trim()) {
        return handleErrorResponse(res, "Shop query parameter is required", 400);
    }

    // Validate & parse limit
    const parsedLimit = parseInt(limit, 10);
    if (isNaN(parsedLimit) || parsedLimit <= 0 || parsedLimit > 20) {
        return handleErrorResponse(res, "Limit must be a positive integer up to 20", 400);
    }

    try {
        // shop credentials
        const shopData = await credential(shop.trim());
        if (!shopData) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        const { accessToken } = shopData;

        // GraphQL query
        const query = `
      query getProducts($first: Int, $last: Int, $after: String, $before: String, $query: String) {
        products(first: $first, last: $last, after: $after, before: $before, query: $query) {
          edges {
            cursor
            node {
              id
              title
              handle
              images(first: 1) {
                edges {
                  node {
                    src
                  }
                }
              }
            }
          }
          pageInfo {
            hasNextPage
            hasPreviousPage
          }
        }
      }
    `;

        // Search filter
        const searchQuery = search?.trim()
            ? `status:active title:*${search.trim()}*`
            : "status:active";

        // Pagination variables
        const variables = {
            first: before ? null : parsedLimit,
            last: before ? parsedLimit : null,
            after: after || null,
            before: before || null,
            query: searchQuery
        };

        // Shopify API call wrapper with better error handling
        const shopifyResponse = await fetch(
            `https://${shop.trim()}/admin/api/2025-10/graphql.json`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-Shopify-Access-Token": accessToken
                },
                body: JSON.stringify({ query, variables })
            }
        );

        if (!shopifyResponse.ok) {
            return handleErrorResponse(
                res,
                `Shopify API error: ${shopifyResponse.statusText}`,
                shopifyResponse.status
            );
        }

        const { data, errors } = await shopifyResponse.json();

        if (errors?.length) {
            return handleErrorResponse(res, errors[0]?.message || "GraphQL error", 500);
        }

        const edges = data?.products?.edges || [];
        if (!edges.length) {
            return res.status(200).json({
                message: "No products found",
                data: [],
                pagination: {
                    hasNextPage: false,
                    hasPreviousPage: !!before,
                    startCursor: null,
                    endCursor: null
                }
            });
        }

        const products = edges.map(({ node }) => ({
            id: node.id?.split("/").pop() || null,
            title: node.title,
            handle: node.handle,
            imageUrl: node.images?.edges?.[0]?.node?.src || null
        }));

        const pageInfo = data.products.pageInfo;
        const startCursor = edges[0]?.cursor || null;
        const endCursor = edges[edges.length - 1]?.cursor || null;

        return res.status(200).json({
            message: "Products fetched successfully",
            data: products,
            pagination: {
                hasNextPage: pageInfo.hasNextPage && edges.length === parsedLimit,
                hasPreviousPage: pageInfo.hasPreviousPage || false,
                startCursor,
                endCursor
            }
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch products", 500);
    }
};

export {
    getProducts,
    getSingleProduct,
    fetchProductDetails,
    getCollections,
    isProductInAnyCollection,
    productsList
};
