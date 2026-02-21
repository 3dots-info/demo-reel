import { MAX_FILE_SIZE_MB, VALID_EXTENSIONS } from "../constant.js";
import { ReelPops } from "../models/reelsPops.model.js";
import { fetchProductWithRetry } from "./PlaylistHelper.js";

// basic validate require fields
const validateFields = (fields = {}) => {
    try {
        const {
            title,
            priority,
            displayOn,
            otherPage,
            displayDevice,
            productPage,
            collectionPage,
            selectedReels
        } = fields;

        // Basic required field validation
        if (
            [title, priority, displayDevice].some(
                (item) => !item || (typeof item === "string" && item.trim() === "")
            ) ||
            ((!Array.isArray(displayOn) || displayOn.length === 0) &&
                (!Array.isArray(otherPage) || otherPage.length === 0))
        ) {
            return { isValid: false, message: "All fields are required!" };
        }

        // Product Page Validation
        if (productPage) {
            if (typeof productPage !== "object" || !Object.keys(productPage).length) {
                return { isValid: false, message: "Please select a product" };
            }

            if (productPage.playlist !== "allProduct") {
                if (
                    productPage.playlist === "specificProduct" &&
                    !productPage.selectProductId?.length
                ) {
                    return { isValid: false, message: "Please select a specific product" };
                }

                if (
                    productPage.playlist === "allProductCollection" &&
                    !productPage.selectCollectionId?.length
                ) {
                    return { isValid: false, message: "Please select a collection" };
                }
            }
        }

        // Collection Page Validation
        if (collectionPage) {
            if (typeof collectionPage !== "object" || !Object.keys(collectionPage).length) {
                return { isValid: false, message: "Please select a collection" };
            }

            if (
                collectionPage.collection === "specificCollection" &&
                !collectionPage.selectCollectionId?.length
            ) {
                return { isValid: false, message: "Please select a specific collection" };
            }
        }

        // Reels Validation
        if (!Array.isArray(selectedReels) || selectedReels.length === 0) {
            return { isValid: false, message: "Please select at least one reel" };
        }

        // Everything OK
        return { isValid: true };
    } catch (error) {
        return {
            isValid: false,
            message: "Validation failed due to unexpected error. Please try again."
        };
    }
};

// unique pops conflicts validate
const validatePopConflicts = async ({
    shop,
    accessToken,
    currentId,
    productPage,
    collectionPage,
    displayOn,
    otherPage
}) => {
    try {
        const query = { shop };
        if (currentId) query._id = { $ne: currentId }; // skip current record in update
        const existingPops = await ReelPops.find(query).lean();

        // Home Page Conflict
        if (displayOn?.includes("Home Page")) {
            const homeConflict = existingPops.find((p) => p.displayOn?.includes("Home Page"));
            if (homeConflict)
                return { isValid: false, message: "Home page already assigned to another pop." };
        }

        // Other Pages Conflict
        if (otherPage?.length) {
            for (let page of otherPage) {
                const otherConflict = existingPops.find((p) => p.otherPage?.includes(page));
                if (otherConflict)
                    return {
                        isValid: false,
                        message: `${page} page already assigned to another pop.`
                    };
            }
        }

        // Collection Page Conflict
        if (collectionPage?.collection === "allCollection") {
            const conflict = existingPops.find((p) => p.collectionPage?.collection);
            if (conflict)
                return {
                    isValid: false,
                    message:
                        "All collection cannot be selected when specific collections is already assigned."
                };
        }

        if (collectionPage?.collection === "specificCollection") {
            const allCollectionConflict = existingPops.find(
                (p) => p.collectionPage?.collection === "allCollection"
            );
            if (allCollectionConflict)
                return {
                    isValid: false,
                    message:
                        "Specific collection cannot be selected when All collections is already assigned."
                };

            for (let colId of collectionPage.selectCollectionId || []) {
                const dup = existingPops.find((p) =>
                    p.collectionPage?.selectCollectionId?.includes(colId)
                );
                if (dup)
                    return {
                        isValid: false,
                        message: `Collection ${colId.replace("gid://shopify/Collection/", "")} already assigned to another pop.`
                    };
            }
        }

        // Product Page Conflict
        const allProductPops = existingPops.filter((p) => p.productPage?.playlist === "allProduct");
        const specificProductPops = existingPops.filter(
            (p) => p.productPage?.playlist === "specificProduct"
        );
        const allProductCollectionPops = existingPops.filter(
            (p) => p.productPage?.playlist === "allProductCollection"
        );

        // New pop is All Products
        if (
            productPage?.playlist === "allProduct" &&
            existingPops.some((p) => p.productPage?.playlist)
        ) {
            return {
                isValid: false,
                message: "All products can not selected, when specific product assigned."
            };
        }

        // New pop is Specific Product
        if (productPage?.playlist === "specificProduct") {
            if (allProductPops.length)
                return {
                    isValid: false,
                    message:
                        "Specific product cannot be selected when All products is already assigned."
                };

            // Check duplicate products
            for (let prodId of productPage.selectProductId || []) {
                if (
                    specificProductPops.some((p) =>
                        p.productPage?.selectProductId?.includes(prodId)
                    )
                ) {
                    return {
                        isValid: false,
                        message: `Product ${prodId} already assigned to another pop.`
                    };
                }
            }

            // Check against All Product Collection pops
            for (let prodId of productPage.selectProductId || []) {
                for (let pop of allProductCollectionPops) {
                    const colIds = pop.productPage.selectCollectionId || [];
                    const checks = colIds.map((colId) =>
                        isProductInCollection(shop, accessToken, prodId, colId)
                    );
                    const results = await Promise.all(checks);
                    if (results.some(Boolean)) {
                        return {
                            isValid: false,
                            message: `Product ${prodId} already exists in a collection assigned to another All Product Collection pop.`
                        };
                    }
                }
            }
        }

        // New pop is All Product Collection
        if (productPage?.playlist === "allProductCollection") {
            if (allProductPops.length)
                return {
                    isValid: false,
                    message:
                        "All product collections cannot be selected when All products is already assigned."
                };

            const colIds = productPage.selectCollectionId || [];
            const batchSize = 5; // Shopify rate-limit friendly

            // Check duplicate collections in existing All Product Collection pops
            for (let colId of colIds) {
                const dup = allProductCollectionPops.find((p) =>
                    p.productPage?.selectCollectionId?.includes(colId)
                );
                if (dup) {
                    return {
                        isValid: false,
                        message: `Selected collection already assigned in another All Product Collection pop.`
                    };
                }
            }

            // Check against existing Specific Product pops
            for (let colId of colIds) {
                for (let i = 0; i < specificProductPops.length; i += batchSize) {
                    const batch = specificProductPops.slice(i, i + batchSize);
                    const checks = batch.map((pop) =>
                        Promise.all(
                            (pop.productPage.selectProductId || []).map((prodId) =>
                                isProductInCollection(shop, accessToken, prodId, colId)
                            )
                        )
                    );
                    const results = await Promise.all(checks);
                    for (let r of results.flat()) {
                        if (r)
                            return {
                                isValid: false,
                                message: `Product in collection ${colId.replace("gid://shopify/Collection/", "")} already assigned in another reel pop.`
                            };
                    }
                }
            }
        }

        return { isValid: true };
    } catch (error) {
        console.error("Error validating pop conflicts:", error);
        return { isValid: false, message: "Failed to validate pop conflicts. Please try again." };
    }
};

const isProductInCollection = async (shop, accessToken, productId, collectionId) => {
    try {
        const productGid = `gid://shopify/Product/${productId}`;
        const graphqlQuery = `
            query getProductCollections($id: ID!) {
                node(id: $id) {
                    ... on Product {
                        id
                        collections(first: 250) {
                            edges {
                                node {
                                    id
                                }
                            }
                        }
                    }
                }
            }
        `;

        const response = await fetch(`https://${shop}/admin/api/2025-10/graphql.json`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-Shopify-Access-Token": accessToken
            },
            body: JSON.stringify({ query: graphqlQuery, variables: { id: productGid } }),
            timeout: 10000 // 10s timeout
        });

        if (!response.ok) {
            throw new Error(`Network error: ${response.status} ${response.statusText}`);
        }

        const result = await response.json();

        if (result.errors) {
            throw new Error(`GraphQL Error: ${JSON.stringify(result.errors)}`);
        }

        const productNode = result?.data?.node;
        if (!productNode || !productNode.collections?.edges) return false;

        return productNode.collections.edges.some((edge) => edge.node.id === collectionId);
    } catch (error) {
        console.error(
            `Error checking product ${productGid} in collection ${collectionId}:`,
            error.message
        );
        // Fail safe: assume product is NOT in collection if error occurs
        return false;
    }
};

const validateStoryRequest = (
    shop,
    title,
    priority,
    displayDevice,
    displayOn,
    otherPage,
    stories
) => {
    if (
        [title, priority, shop, displayDevice].some((item) => !item?.trim()) ||
        ((!Array.isArray(displayOn) || displayOn.length === 0) &&
            (!Array.isArray(otherPage) || otherPage.length === 0))
    ) {
        return "Missing required fields";
    }

    if (!stories || !Array.isArray(stories) || stories.length === 0) {
        return "At least one story is required";
    }
    if (stories.length > 10) {
        return "Only 10 stories can be uploaded at a time.";
    }

    for (const story of stories) {
        if (!story.highlightTitle?.trim()) {
            return "Each story must include a highlight title";
        }
        if (!story.selectedReels || story.selectedReels.length === 0) {
            return "Each story must include at least one selected reel";
        }
    }

    return null; // No errors
};

const validateFiles = (req) => {
    for (const key in req.files) {
        const file = req.files[key]?.[0];
        if (file) {
            const fileExtension = file.originalname.split(".").pop().toLowerCase();
            if (!VALID_EXTENSIONS.includes(fileExtension)) {
                return "Invalid image format. Allowed: jpeg, jpg, png, webp, heic";
            }

            if (file.size > MAX_FILE_SIZE_MB) {
                return "Image file size exceeds the 20MB limit";
            }
        }
    }
    return null; // No errors
};

// Fetch Single Collection by ID
const fetchCollectionById = async (shop, accessToken, collectionId) => {
    try {
        if (!shop?.trim()) throw new Error("Shop parameter is required");
        if (!accessToken?.trim()) throw new Error("Access token is required");
        if (!collectionId?.trim()) throw new Error("Collection ID is required");

        const graphqlQuery = `
            query getCollection($id: ID!) {
                node(id: $id) {
                    ... on Collection {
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
            }
        `;

        const response = await fetch(`https://${shop}/admin/api/2025-10/graphql.json`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-Shopify-Access-Token": accessToken
            },
            body: JSON.stringify({ query: graphqlQuery, variables: { id: collectionId } })
        });

        if (!response.ok) {
            throw new Error(`HTTP Error: ${response.status} ${response.statusText}`);
        }

        const result = await response.json();

        if (result.errors) {
            throw new Error(`GraphQL Error: ${JSON.stringify(result.errors)}`);
        }

        if (!result?.data?.node) {
            throw new Error(`Collection not found for ID: ${collectionId}`);
        }

        return result.data.node; // Collection data
    } catch (error) {
        console.error(`Error in fetchCollectionById (${collectionId}):`, error.message);
        return null; // Fail-safe return
    }
};

// Fetch Multiple Collections
const fetchCollectionsByIds = async (shop, accessToken, collectionIds) => {
    try {
        if (!Array.isArray(collectionIds) || collectionIds.length === 0) {
            throw new Error("Collection IDs must be a non-empty array");
        }

        const fetchPromises = collectionIds.map((collectionId) =>
            fetchCollectionById(shop, accessToken, collectionId)
                .then((collection) => ({ success: true, data: collection }))
                .catch((error) => ({
                    success: false,
                    error: `Error fetching collection ${collectionId}: ${error.message}`
                }))
        );

        const results = await Promise.allSettled(fetchPromises);

        // Extract valid collections and log any errors
        const collections = results
            .filter(
                (result) =>
                    result.status === "fulfilled" && result.value.success && result.value.data
            )
            .map((result) => result.value.data);

        results.forEach((result) => {
            if (result.status === "fulfilled" && !result.value.success) {
                console.error(result.value.error);
            } else if (result.status === "rejected") {
                console.error(`Promise rejected: ${result.reason}`);
            }
        });

        return collections;
    } catch (error) {
        console.error("Error in fetchCollectionsByIds:", error.message);
        return []; // Fail-safe return empty array
    }
};

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const fetchReelProductDetails = async (shopify, productIds) => {
    const productDetails = [];
    const BATCH_SIZE = 2; // smaller batch to avoid throttle
    const BATCH_DELAY = 300; // 0.3s gap between batches

    for (let i = 0; i < productIds.length; i += BATCH_SIZE) {
        const batch = productIds.slice(i, i + BATCH_SIZE);

        const results = [];
        for (const productId of batch) {
            results.push(await fetchProductWithRetry(shopify, productId));
        }

        productDetails.push(...results);

        if (i + BATCH_SIZE < productIds.length) {
            await delay(BATCH_DELAY);
        }
    }
    return productDetails;
};

export {
    validateFiles,
    validateStoryRequest,
    validateFields,
    validatePopConflicts,
    fetchCollectionsByIds,
    fetchReelProductDetails
};
