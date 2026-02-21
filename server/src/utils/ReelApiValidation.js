import { MAX_FILE_SIZE_MB, VALID_EXTENSIONS } from "../constant.js";
import { handleErrorResponse } from "./ApiError.js";
import fs from "fs";
import axios from "axios";
import FormData from "form-data";
import {
    downloadInstagramReel,
    downloadReelFromUrl,
    downloadTikTokVideo
} from "./DownloadVideo.js";
import ffmpeg from "fluent-ffmpeg";
import ffmpegPath from "ffmpeg-static";
import ffprobePath from "@ffprobe-installer/ffprobe";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import { fileURLToPath } from "url";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Set ffmpeg and ffprobe paths
ffmpeg.setFfmpegPath(ffmpegPath);
ffmpeg.setFfprobePath(ffprobePath.path);

// Request data validation
const validateRequest = (shop, importFrom, reelLink, files, res) => {
    if (!shop?.trim()) {
        return handleErrorResponse(res, "Shop query parameter is required", 404);
    }

    if (!importFrom?.trim()) {
        return handleErrorResponse(res, "Please select import source", 400);
    }

    const source = importFrom.toLowerCase().trim();

    if (source === "device") {
        if (!files?.length) {
            return handleErrorResponse(res, "Reel files are required", 400);
        }

        // upload a maximum of 5 videos
        if (files.length > 5) {
            files.forEach((f) => f?.path && fs.unlinkSync(f.path)); // cleanup
            return handleErrorResponse(res, "You can upload a maximum of 5 videos at a time", 400);
        }

        // Validate video types
        if (!validateVideoTypes(files, res)) {
            return handleErrorResponse(
                res,
                "Invalid video format. Only MP4, MOV, and WEBM formats are allowed.",
                400
            );
        }

        // File size validation (20MB)
        const invalidFile = files.find((f) => f.size > MAX_FILE_SIZE_MB);
        if (invalidFile) {
            files.forEach((f) => f?.path && fs.unlinkSync(f.path)); // cleanup once
            return handleErrorResponse(res, "File size exceeds the 20MB limit", 400);
        }
    }

    // Instagram/TikTok link validation
    if ((source === "instagram" || source === "tiktok") && !reelLink?.trim()) {
        return handleErrorResponse(
            res,
            `${source === "instagram" ? "Reel" : "Video"} link is required`,
            400
        );
    }
};

// Video data import based on source
const processFileImport = async (importFrom, reelLink, files, res) => {
    const processedFiles = [];
    try {
        const source = importFrom.trim().toLowerCase();

        if (source === "instagram") {
            if (files) cleanUpFiles(files);

            // let fileInfo = await downloadInstagramReel(reelLink, res);
            let fileInfo = await downloadReelFromUrl(reelLink);
            if (!fileInfo?.success) {
                return handleErrorResponse(res, fileInfo.error, 400);
            }

            processedFiles.push(fileInfo?.data);
        } else if (source === "tiktok") {
            if (files) cleanUpFiles(files);

            let fileInfo = await downloadTikTokVideo(reelLink, res);

            if (fileInfo.size > MAX_FILE_SIZE_MB) {
                fs.unlinkSync(fileInfo.path);
                return handleErrorResponse(
                    res,
                    "Downloaded TikTok video exceeds the 20MB limit!",
                    400
                );
            }

            processedFiles.push(fileInfo);
        } else if (source === "device" && files) {
            for (const file of files) {
                processedFiles.push(file);
            }
        }

        return processedFiles;
    } catch (error) {
        return handleErrorResponse(res, "Something went wrong", 500);
    }
};

// Validate video file types
const validateVideoTypes = (files, res) => {
    const allowedFormats = ["video/mp4", "video/webm", "video/quicktime"];

    for (const file of files) {
        if (!allowedFormats.includes(file.mimetype)) {
            fs.unlinkSync(file.path);
            return false;
        }
    }
    return true;
};

const deleteFileFromShopify = async (shop, accessToken, fileId) => {
    try {
        const shopifyAdminUrl = `https://${shop}/admin/api/2025-10/graphql.json`;

        // GraphQL mutation for deleting a file by ID
        const deleteFileQuery = `mutation fileDelete($fileIds: [ID!]!) {
      fileDelete(fileIds: $fileIds) {
        deletedFileIds
        userErrors {
          field
          message
        }
      }
    }`;

        // Make the API request to delete the file
        const response = await axios.post(
            shopifyAdminUrl,
            {
                query: deleteFileQuery,
                variables: { fileIds: [fileId] }
            },
            {
                headers: {
                    "X-Shopify-Access-Token": accessToken,
                    "Content-Type": "application/json"
                },
                timeout: 10000 // fail-fast (10s max wait)
            }
        );

        // Check the response for errors
        const { deletedFileIds, userErrors } = response.data?.data?.fileDelete || {};

        if (userErrors?.length) {
            console.error("Shopify file deletion error:", userErrors);
            return null;
        }

        return deletedFileIds?.length ? deletedFileIds : null;
    } catch (error) {
        return null;
    }
};

const uploadVideoToShopify = async (shop, accessToken, fileInfo, res) => {
    try {
        const shopifyAdminUrl = `https://${shop}/admin/api/2025-10/graphql.json`;

        // Create staged upload in Shopify
        const stagedUploadsQuery = `
      mutation stagedUploadsCreate($input: [StagedUploadInput!]!) {
        stagedUploadsCreate(input: $input) {
          stagedTargets {
            resourceUrl
            url
            parameters {
              name
              value
            }
          }
          userErrors {
            field
            message
          }
        }
      }
    `;

        const stagedUploadsVariables = {
            input: [
                {
                    resource: "FILE",
                    filename: fileInfo.originalname,
                    mimeType: fileInfo.mimetype,
                    fileSize: fileInfo.size.toString(),
                    httpMethod: "POST"
                }
            ]
        };

        const stagedUploadsQueryResult = await axios.post(
            shopifyAdminUrl,
            {
                query: stagedUploadsQuery,
                variables: stagedUploadsVariables
            },
            {
                headers: {
                    "X-Shopify-Access-Token": accessToken,
                    "Content-Type": "application/json"
                }
            }
        );

        const stagedUploadsData = stagedUploadsQueryResult.data?.data?.stagedUploadsCreate;
        if (!stagedUploadsData || stagedUploadsData.userErrors.length) {
            console.error("Error in staged upload:", stagedUploadsData?.userErrors);
            return handleErrorResponse(res, "Failed to create staged upload in Shopify", 500);
        }

        const { url, resourceUrl, parameters } = stagedUploadsData.stagedTargets[0];

        // Upload the video file to the temporary target
        const form = new FormData();
        parameters.forEach(({ name, value }) => form.append(name, value));

        const fileStream = fs.createReadStream(fileInfo.path);
        form.append("file", fileStream, {
            filename: fileInfo.originalname,
            contentType: fileInfo.mimetype
        });

        await axios.post(url, form, {
            headers: form.getHeaders(),
            maxContentLength: Infinity,
            maxBodyLength: Infinity,
            timeout: 60000
        });

        fileStream.close(); // Close file stream after use

        // Create the file in Shopify using the resource URL
        const createFileQuery = `
      mutation fileCreate($files: [FileCreateInput!]!) {
        fileCreate(files: $files) {
          files {
            alt
            id
          }
          userErrors {
            field
            message
          }
        }
      }
    `;

        const createFileVariables = {
            files: [
                {
                    alt: "Uploaded Video",
                    contentType: "FILE",
                    originalSource: resourceUrl
                }
            ]
        };

        const createFileQueryResult = await axios.post(
            shopifyAdminUrl,
            {
                query: createFileQuery,
                variables: createFileVariables
            },
            {
                headers: {
                    "X-Shopify-Access-Token": accessToken,
                    "Content-Type": "application/json"
                }
            }
        );

        const { files, userErrors: fileCreationErrors } =
            createFileQueryResult.data.data.fileCreate;
        if (fileCreationErrors.length) {
            console.error("Error in file creation:", fileCreationErrors);
            return handleErrorResponse(res, "Failed to create file in Shopify", 500);
        }

        const fileId = files[0].id;

        // Fetch file details using the file ID
        const query = `
      query {
        node(id: "${fileId}") {
          ... on GenericFile {
            id
            alt
            createdAt
            updatedAt
            url
          }
        }
      }
    `;

        await new Promise((resolve) => setTimeout(resolve, 2000)); // 2 seconds delay

        const response = await axios.post(
            shopifyAdminUrl,
            { query },
            {
                headers: {
                    "X-Shopify-Access-Token": accessToken,
                    "Content-Type": "application/json"
                }
            }
        );

        const videoUrl = response?.data?.data?.node?.url;

        if (!videoUrl) {
            console.error("Video URL not found after file creation");
            return handleErrorResponse(res, "Failed to upload video in Shopify", 500);
        }

        return { videoUrl, fileId };
    } catch (error) {
        console.error("Error uploading video to Shopify:", error.message || error);
        return handleErrorResponse(res, "Unexpected error uploading video to Shopify", 500);
    }
};

// upload image to shopify store
const uploadThumbnailToShopify = async (shop, accessToken, fileInfo, res) => {
    try {
        const shopifyAdminUrl = `https://${shop}/admin/api/2025-10/graphql.json`;

        // Create staged upload in Shopify
        const stagedUploadsQuery = `
      mutation stagedUploadsCreate($input: [StagedUploadInput!]!) {
        stagedUploadsCreate(input: $input) {
          stagedTargets {
            resourceUrl
            url
            parameters {
              name
              value
            }
          }
          userErrors {
            field
            message
          }
        }
      }
    `;

        const stagedUploadsVariables = {
            input: [
                {
                    resource: "FILE",
                    filename: fileInfo.originalname,
                    mimeType: fileInfo.mimetype,
                    fileSize: fileInfo.size.toString(),
                    httpMethod: "POST"
                }
            ]
        };

        const stagedUploadsQueryResult = await axios.post(
            shopifyAdminUrl,
            {
                query: stagedUploadsQuery,
                variables: stagedUploadsVariables
            },
            {
                headers: {
                    "X-Shopify-Access-Token": accessToken,
                    "Content-Type": "application/json"
                }
            }
        );

        const stagedUploadsData = stagedUploadsQueryResult.data?.data?.stagedUploadsCreate;
        if (!stagedUploadsData || stagedUploadsData.userErrors.length) {
            return handleErrorResponse(
                res,
                "Failed to create staged upload for thumbnail in Shopify",
                500
            );
        }

        const { url, resourceUrl, parameters } = stagedUploadsData.stagedTargets[0];

        // Upload the thumbnail image file to the temporary target
        const form = new FormData();
        parameters.forEach(({ name, value }) => form.append(name, value));

        const fileStream = fs.createReadStream(fileInfo.path);
        form.append("file", fileStream, {
            filename: fileInfo.originalname,
            contentType: fileInfo.mimetype
        });

        await axios.post(url, form, {
            headers: form.getHeaders(),
            maxContentLength: Infinity,
            maxBodyLength: Infinity,
            timeout: 60000
        });

        fileStream.close(); // Close file stream after use

        // Create the file in Shopify using the resource URL
        const createFileQuery = `
      mutation fileCreate($files: [FileCreateInput!]!) {
        fileCreate(files: $files) {
          files {
            alt
            id
          }
          userErrors {
            field
            message
          }
        }
      }
    `;

        const createFileVariables = {
            files: [
                {
                    alt: "Uploaded Thumbnail Image",
                    contentType: "FILE",
                    originalSource: resourceUrl
                }
            ]
        };

        const createFileQueryResult = await axios.post(
            shopifyAdminUrl,
            {
                query: createFileQuery,
                variables: createFileVariables
            },
            {
                headers: {
                    "X-Shopify-Access-Token": accessToken,
                    "Content-Type": "application/json"
                }
            }
        );

        const { files, userErrors: fileCreationErrors } =
            createFileQueryResult.data.data.fileCreate;
        if (fileCreationErrors.length) {
            return handleErrorResponse(res, "Failed to create thumbnail file in Shopify", 500);
        }

        const fileId = files[0].id;

        // Fetch file details using the file ID
        const query = `
      query {
        node(id: "${fileId}") {
          ... on GenericFile {
            id
            alt
            createdAt
            updatedAt
            url
          }
        }
      }
    `;

        await new Promise((resolve) => setTimeout(resolve, 2000)); // 2 seconds delay

        const response = await axios.post(
            shopifyAdminUrl,
            { query },
            {
                headers: {
                    "X-Shopify-Access-Token": accessToken,
                    "Content-Type": "application/json"
                }
            }
        );

        const thumbnailUrl = response?.data?.data?.node?.url;
        if (!thumbnailUrl) {
            return handleErrorResponse(res, "Failed to retrieve thumbnail URL from Shopify", 500);
        }

        return { thumbnailUrl, fileId };
    } catch (error) {
        return null;
    }
};

// validate image type
const validateThumbnailImage = async (imageFile) => {
    // Extract the file extension from the file name
    const fileExtension = imageFile.originalname.split(".").pop().toLowerCase();

    // Check if the file extension is in the list of valid extensions
    if (!VALID_EXTENSIONS.includes(fileExtension)) {
        fs.unlinkSync(imageFile.path);
        return "Invalid image format. Only jpeg, jpg, webp, heic and png formats are allowed";
    }

    // Check image size
    if (imageFile.size > 2 * 1024 * 1024) {
        // 2 MB
        fs.unlinkSync(imageFile.path);
        return "Image file size exceeds the 2 MB limit";
    }
};

// trim video processing function
const processVideo = async (url, startTime, endTime, res) => {
    const videoPath = `./public/temp/${uuidv4()}.mp4`;
    const outputVideoPath = `./public/temp/trimmed_${uuidv4()}.mp4`;

    // Helper function to get MIME type based on file extension
    const getMimeType = (filePath) => {
        const extname = path.extname(filePath).toLowerCase();
        const mimeTypes = {
            ".mp4": "video/mp4",
            ".mov": "video/quicktime",
            ".avi": "video/x-msvideo",
            ".wmv": "video/x-ms-wmv"
        };
        return mimeTypes[extname] || "application/octet-stream";
    };

    // Helper function to get file information
    const getFileInfo = (filePath) => {
        try {
            const stats = fs.statSync(filePath);
            return {
                originalname: path.basename(filePath),
                mimetype: getMimeType(filePath),
                size: stats.size.toString(),
                path: filePath
            };
        } catch (error) {
            return null;
        }
    };

    // Helper function to download the video from the URL
    const downloadVideo = async (downloadUrl, outputPath) => {
        const writer = fs.createWriteStream(outputPath);
        try {
            const response = await axios({
                url: downloadUrl,
                method: "GET",
                responseType: "stream"
            });

            response.data.pipe(writer);

            return new Promise((resolve, reject) => {
                writer.on("finish", () => resolve(true));
                writer.on("error", reject);
            });
        } catch (error) {
            return null;
        }
    };

    // Helper function to trim the video
    const trimVideo = (inputPath, outputPath, startTime, duration) => {
        return new Promise((resolve, reject) => {
            ffmpeg(inputPath)
                .setStartTime(startTime)
                .setDuration(duration)
                .videoBitrate("500k")
                .size("480x?") // Resize video width to 480px (auto height)
                .outputOptions([
                    "-crf 28", // Quality factor (18 = high, 28 = low; 28 is smaller file)
                    "-preset veryfast"
                ])
                .videoCodec("libx264") // Ensure proper encoding for compatibility
                .format("mp4") // Output format to ensure playability
                .output(outputPath)
                .on("end", () => resolve(true))
                .on("error", reject)
                .run();
        });
    };

    try {
        // Step 1: Download the original video
        const isDownloaded = await downloadVideo(url, videoPath);
        if (!isDownloaded) {
            return handleErrorResponse(res, "Video download failed.", 500);
        }

        // Step 2: Trim the video
        const isTrimmed = await trimVideo(
            videoPath,
            outputVideoPath,
            startTime,
            endTime - startTime
        );
        if (!isTrimmed) {
            // Clean up if trimming fails
            fs.unlinkSync(videoPath);
            return handleErrorResponse(res, "Video trimming failed. Check input parameters.", 500);
        }

        // Step 3: Delete the original downloaded video
        fs.unlinkSync(videoPath);

        // Step 4: Get file information for the trimmed video
        const trimmedFileInfo = getFileInfo(outputVideoPath);
        if (!trimmedFileInfo) {
            fs.unlinkSync(outputVideoPath); // Clean up the trimmed file if info retrieval fails
            return null;
        }

        return trimmedFileInfo; // Return file info if everything is successful
    } catch (error) {
        return null;
    }
};

// Helper to clean up files
const cleanUpFiles = (files) => {
    for (const file of files) {
        if (file) fs.unlinkSync(file.path);
    }
};

const extractFileNameFromUrl = (url) => {
    try {
        const decodedUrl = decodeURIComponent(url); // Decode the URL to handle encoded characters
        const parts = decodedUrl.split("/");
        const fileNameWithExtension = parts[parts.length - 1].split("?")[0]; // Extract file name without query params
        const fileNameWithoutExtension = fileNameWithExtension.split(".").slice(0, -1).join("."); // Remove the last extension
        return fileNameWithoutExtension;
    } catch {
        return "Unknown File";
    }
};

// Download file with cleanup guarantee
async function downloadFile(url, filePath) {
    let writer;
    try {
        const response = await axios.get(url, { responseType: "stream", timeout: 20000 });
        writer = fs.createWriteStream(filePath);

        return new Promise((resolve, reject) => {
            response.data.pipe(writer);
            writer.on("finish", resolve);
            writer.on("error", async (err) => {
                await fs.promises.unlink(filePath).catch(() => {}); // cleanup if failed
                reject(err);
            });
        });
    } catch (err) {
        await fs.promises.unlink(filePath).catch(() => {}); // cleanup if failed before write
        throw new Error(`Download failed: ${err.message}`);
    }
}

// Utility delay
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const generateAndUploadVideoPoster = async (videoSrc, shop, accessToken, seekTimeSeconds = 0) => {
    const tmpDir = path.join(__dirname, "../../public/temp");
    const outName = `${uuidv4()}.jpg`;
    const outPath = path.join(tmpDir, outName);
    const tmpVideoPath = path.join(tmpDir, `${uuidv4()}.mp4`);

    let fileId = null;

    try {
        // Download remote video if URL
        if (/^https?:\/\//.test(videoSrc)) {
            await downloadFile(videoSrc, tmpVideoPath);
        }
        const inputVideo = await fs.promises
            .access(tmpVideoPath)
            .then(() => tmpVideoPath)
            .catch(() => videoSrc);

        // Generate poster with FFmpeg
        await new Promise((resolve, reject) => {
            ffmpeg(inputVideo)
                .on("error", (err) => reject(new Error(`FFmpeg failed: ${err.message}`)))
                .on("end", resolve)
                .screenshots({
                    timestamps: [seekTimeSeconds],
                    filename: outName,
                    folder: tmpDir,
                    size: "480x?"
                });
        });

        // Get staged upload URL
        const shopifyAdminUrl = `https://${shop}/admin/api/2025-10/graphql.json`;
        const stats = await fs.promises.stat(outPath);

        const stagedRes = await axios.post(
            shopifyAdminUrl,
            {
                query: `
          mutation stagedUploadsCreate($input: [StagedUploadInput!]!) {
            stagedUploadsCreate(input: $input) {
              stagedTargets { resourceUrl url parameters { name value } }
              userErrors { field message }
            }
          }
        `,
                variables: {
                    input: [
                        {
                            resource: "FILE",
                            filename: outName,
                            mimeType: "image/jpeg",
                            fileSize: stats.size.toString(),
                            httpMethod: "POST"
                        }
                    ]
                }
            },
            { headers: { "X-Shopify-Access-Token": accessToken }, timeout: 15000 }
        );

        const stagedData = stagedRes.data?.data?.stagedUploadsCreate;
        if (!stagedData || stagedData.userErrors?.length) {
            throw new Error(`Staged upload failed: ${JSON.stringify(stagedData?.userErrors)}`);
        }

        const { url, resourceUrl, parameters } = stagedData.stagedTargets[0];

        // Upload to S3
        const form = new FormData();
        parameters.forEach(({ name, value }) => form.append(name, value));
        form.append("file", fs.createReadStream(outPath));

        await axios.post(url, form, {
            headers: form.getHeaders(),
            timeout: 30000,
            maxContentLength: Infinity,
            maxBodyLength: Infinity
        });

        // Create File in Shopify
        const fileCreateRes = await axios.post(
            shopifyAdminUrl,
            {
                query: `
          mutation fileCreate($files: [FileCreateInput!]!) {
            fileCreate(files: $files) {
              files { id alt }
              userErrors { field message }
            }
          }
        `,
                variables: {
                    files: [
                        {
                            alt: "Uploaded Poster Thumbnail",
                            contentType: "FILE",
                            originalSource: resourceUrl
                        }
                    ]
                }
            },
            { headers: { "X-Shopify-Access-Token": accessToken }, timeout: 15000 }
        );

        const { files, userErrors } = fileCreateRes.data.data.fileCreate;
        if (userErrors?.length) {
            throw new Error(`File create failed: ${JSON.stringify(userErrors)}`);
        }

        fileId = files[0].id;

        // Fetch URL with retries
        let thumbnailUrl = null;
        for (let i = 0; i < 3; i++) {
            const detailsRes = await axios.post(
                shopifyAdminUrl,
                {
                    query: `
            query {
              node(id: "${fileId}") {
                ... on GenericFile { id url }
              }
            }
          `
                },
                { headers: { "X-Shopify-Access-Token": accessToken }, timeout: 10000 }
            );

            thumbnailUrl = detailsRes?.data?.data?.node?.url;
            if (thumbnailUrl) break;
            await wait(300);
        }

        if (!thumbnailUrl) {
            throw new Error(`Failed to fetch thumbnail URL for file: ${fileId}`);
        }

        return { thumbnailUrl, fileId };
    } catch (err) {
        console.error("[Poster Process Error]", err.message);
        return { thumbnailUrl: null, fileId: null };
    } finally {
        // strict cleanup - nothing stays locally
        await fs.promises.unlink(outPath).catch(() => {});
        await fs.promises.unlink(tmpVideoPath).catch(() => {});
    }
};

// fetch instagram by username reels data
async function fetchInstagramReels( apikey, username, cursor, limit = 12 ) {
    // Validate input
    if (!apikey) {
        return { success: false };
    }
    if (!username && !cursor) {
        return { success: false };
    }

    const BASE_URL = "https://api.scrapecreators.com/v1/instagram/user/reels";

    try {
        // Build query params
        const queryParams = new URLSearchParams();
        if (username) queryParams.append("handle", username);
        if (cursor) queryParams.append("max_id", cursor);
        if (limit) queryParams.append("count", limit);

        const apiUrl = `${BASE_URL}?${queryParams.toString()}`;

        // Fetch data
        const response = await axios.get(apiUrl, {
            headers: {
                "x-api-key": apikey,
                "Content-Type": "application/json"
            },
            timeout: 30000
        });

        const data = response?.data;
        if (!data) {
            return { success: false };
        }

        // Extract reels array (handle multiple formats)
        let reelsArray = [];
        if (Array.isArray(data)) reelsArray = data;
        else if (Array.isArray(data?.items)) reelsArray = data.items;
        else if (Array.isArray(data?.reels)) reelsArray = data.reels;
        else if (Array.isArray(data?.data)) reelsArray = data.data;
        else if (data?.media) reelsArray = [data];

        if (reelsArray.length === 0) {
            return { success: false };
        }

        // Clean + normalize reels data
        const cleanReels = reelsArray.map((item) => {
            const media = item.media || item;

            // Best video
            const videoVersions = media.video_versions || [];
            const bestVideo = videoVersions.reduce(
                (best, current) =>
                    !best || current.width * current.height > best.width * best.height
                        ? current
                        : best,
                null
            );

            // Best thumbnail
            const imageVersions = media.image_versions2?.candidates || [];
            const bestThumbnail = imageVersions.reduce(
                (best, current) =>
                    !best || current.width * current.height > best.width * best.height
                        ? current
                        : best,
                null
            );

            return {
                video_id: media.id || media.pk || null,
                platform: "IG",
                download_url: bestVideo?.url || media.display_uri || null,
                original_url: bestVideo?.url || media.url || null,
                has_audio: media.has_audio ?? true,
                video_thumbnail: bestThumbnail?.url || media.display_uri || null,
                video_duration: media.video_duration || null,
                title: media.caption?.text || "",
                code: media.code || null
            };
        });

        // Pagination
        const pagingInfo = data?.paging_info || {};
        return {
            success: true,
            reels: cleanReels,
            has_more: pagingInfo.more_available ?? false,
            next_page_key: pagingInfo.max_id || null,
        };
    } catch (err) {
        console.error("Error in fetchInstagramReels:", err?.response?.data || err.message);
        return {
            success: false
        };
    }
}

export {
    validateRequest,
    processFileImport,
    validateVideoTypes,
    deleteFileFromShopify,
    uploadVideoToShopify,
    uploadThumbnailToShopify,
    validateThumbnailImage,
    processVideo,
    cleanUpFiles,
    extractFileNameFromUrl,
    generateAndUploadVideoPoster,
    fetchInstagramReels
};
