import { Playlist } from "../models/playList.model.js";
import { ProductStatus } from "../models/productStaus.model.js";
import { ReelPops } from "../models/reelsPops.model.js";
import { StoryPlaylist } from "../models/storyplaylist.model.js";
import { credential, handleErrorResponse } from "../utils/ApiError.js";
import axios from "axios";

const changeStatus = async (req, res) => {
    try {
        const { shopName } = req.query;
        const { reelStatus, storyStatus } = req.body;

        // Validate shop query parameter
        if (!shopName?.trim()) {
            return handleErrorResponse(res, "Shop query parameter is required", 400);
        }

        if (reelStatus !== undefined && typeof reelStatus !== "boolean") {
            return handleErrorResponse(res, "reelStatus must be either true or false", 400);
        }

        if (storyStatus !== undefined && typeof storyStatus !== "boolean") {
            return handleErrorResponse(res, "storyStatus must be either true or false", 400);
        }

        await ProductStatus.findOneAndUpdate(
            { shopName },
            {
                reelStatus,
                storyStatus
            },
            { upsert: true, new: true }
        );

        return res.status(201).json({ message: "The status has been successfully updated" });
    } catch (error) {
        return handleErrorResponse(res, "Failed to change status", 500);
    }
};

const countRecords = async (req, res) => {
    const { shopName } = req.query;

    if (!shopName?.trim()) {
        return handleErrorResponse(res, "Missing shop name", 400);
    }

    try {
        // Count total, published, and unpublished records for each collection
        const [
            playlistTotal,
            playlistPublished,
            playlistUnpublished,
            storyPlaylistTotal,
            storyPlaylistPublished,
            storyPlaylistUnpublished,
            reelPopsTotal,
            reelPopsPublished,
            reelPopsUnpublished
        ] = await Promise.all([
            Playlist.countDocuments({ shopName }),
            Playlist.countDocuments({ shopName, isPublish: true }),
            Playlist.countDocuments({ shopName, isPublish: false }),

            StoryPlaylist.countDocuments({ shopName }),
            StoryPlaylist.countDocuments({ shopName, isPublish: true }),
            StoryPlaylist.countDocuments({ shopName, isPublish: false }),

            ReelPops.countDocuments({ shop: shopName }),
            ReelPops.countDocuments({ shop: shopName, isPublish: true }),
            ReelPops.countDocuments({ shop: shopName, isPublish: false })
        ]);

        return res.status(200).json({
            data: {
                Playlist: {
                    total: playlistTotal,
                    published: playlistPublished,
                    unpublished: playlistUnpublished
                },
                StoryPlaylist: {
                    total: storyPlaylistTotal,
                    published: storyPlaylistPublished,
                    unpublished: storyPlaylistUnpublished
                },
                ReelPops: {
                    total: reelPopsTotal,
                    published: reelPopsPublished,
                    unpublished: reelPopsUnpublished
                }
            }
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch data", 500);
    }
};

const getShopifyPages = async (req, res) => {
    const { shop } = req.query;

    if (!shop?.trim()) {
        return handleErrorResponse(res, "Missing shop name", 400);
    }

    try {
        // Fetch Shopify credentials
        const shopData = await credential(shop);
        if (!shopData) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        const { accessToken } = shopData;

        // Shopify GraphQL endpoint
        const URL = `https://${shop.trim()}/admin/api/2025-10/graphql.json`;

        // GraphQL query for pages
        const query = `
        {
          pages(first: 250) {
            edges {
              node {
                id
                title
                handle
              }
            }
          }
        }`;

        const response = await axios.post(
            URL,
            { query },
            {
                headers: {
                    "X-Shopify-Access-Token": accessToken,
                    "Content-Type": "application/json"
                }
            }
        );

        const pagesData = response?.data?.data?.pages;
        if (!pagesData || !pagesData.edges) {
            return handleErrorResponse(res, "Invalid response from Shopify API", 502);
        }

        const pages = pagesData.edges.map((edge) => edge.node) || [];

        return res.status(200).json({
            success: true,
            pages: pages
        });
    } catch (error) {
        return handleErrorResponse(res, "Error fetching store pages", 500);
    }
};

export { changeStatus, countRecords, getShopifyPages };
