import fs from "fs-extra";
import path from "path";
import axios from "axios";
import { fileURLToPath } from "url";
import { v4 as uuidv4 } from "uuid";
import pkg from "nayan-videos-downloader";
import { handleErrorResponse } from "./ApiError.js";
import { MAX_FILE_SIZE_MB } from "../constant.js";
import { pipeline } from "stream/promises"; // Use Node.js stream promises

const { ndown, tikdown } = pkg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const relativeFolderPath = "../../public/temp";
const folderPath = path.join(__dirname, relativeFolderPath);

// import { instagramGetUrl } from "instagram-url-direct"
// async function downloadInstagramReel(reelUrl, res) {
//     if (!isValidInstagramReelLink(reelUrl)) {
//         return handleErrorResponse(res, "Invalid Instagram reel link", 400);
//     }

//     // remove extra query
//     reelUrl = cleanInstagramUrl(reelUrl);

//     try {
//         const videoData = await instagramGetUrl(reelUrl);

//         if (videoData?.results_number > 0 && videoData?.url_list?.length > 0) {
//             const videoUrl = videoData.url_list[0]; // first video url
//             let originalName = videoData.post_info?.owner_username || null;

//             if (!originalName) {
//                 const handleMatch = reelUrl.match(/instagram\.com\/(?:reel|p|tv)\/([^\/\?\&]+)/i);
//                 originalName = handleMatch ? handleMatch[1] : "unknown_user";
//             }

//             if (!originalName.endsWith(".mp4")) {
//                 originalName = `${originalName}.mp4`;
//             }

//             const videoPath = path.join(folderPath, originalName);

//             // ensure folder exists
//             if (!fs.existsSync(folderPath)) {
//                 await fs.ensureDir(folderPath);
//             }

//             // download video
//             const response = await axios({
//                 url: videoUrl,
//                 method: "GET",
//                 responseType: "stream"
//             });

//             await new Promise((resolve, reject) => {
//                 const writer = fs.createWriteStream(videoPath);
//                 pipeline(response.data, writer)
//                     .then(resolve)
//                     .catch((err) => {
//                         if (fs.existsSync(videoPath)) fs.unlinkSync(videoPath);
//                         reject(err);
//                     });
//             });

//             // check file size
//             const fileSize = fs.statSync(videoPath).size;
//             if (fileSize > MAX_FILE_SIZE_MB) {
//                 fs.unlinkSync(videoPath);
//                 return handleErrorResponse(res, "File size exceeds the 20MB limit!", 400);
//             }

//             // return file info
//             return {
//                 fieldname: "video",
//                 originalname: originalName,
//                 encoding: "7bit",
//                 mimetype: "video/mp4",
//                 destination: folderPath,
//                 filename: originalName,
//                 path: videoPath,
//                 size: fileSize
//             };
//         } else {
//             return handleErrorResponse(res, "No video URL found.", 404);
//         }
//     } catch (error) {
//         return handleErrorResponse(res, `Failed to download reel: ${error.message}`, 500);
//     }
// }


async function downloadInstagramReel(reelUrl, res) {
    if (!isValidInstagramReelLink(reelUrl)) {
        return handleErrorResponse(res, "Invalid Instagram reel link", 400);
    }

    // remove extra query
    reelUrl = cleanInstagramUrl(reelUrl);

    try {
        const videoData = await ndown(reelUrl);
        if (videoData.status && videoData.data.length > 0) {
            const videoUrl = videoData.data[0].url;
            // const originalName = `video-${uuidv4()}.mp4`;
            let originalName = videoData.author?.username || null;

            if (!originalName) {
                // Try to get something meaningful from the URL
                const handleMatch = reelUrl.match(/instagram\.com\/(?:reel|p|tv)\/([^\/\?\&]+)/i);
                originalName = handleMatch ? handleMatch[1] : "unknown_user";
            }

            if (!originalName.endsWith(".mp4")) {
                originalName = `${originalName}.mp4`;
            }

            const videoPath = path.join(folderPath, originalName);
            // Check if directory exists
            if (!fs.existsSync(folderPath)) {
                // If it doesn't exist, create the directory
                await fs.ensureDir(folderPath);
            }

            const response = await axios({
                url: videoUrl,
                method: "GET",
                responseType: "stream"
            });

            await new Promise((resolve, reject) => {
                const writer = fs.createWriteStream(videoPath);
                pipeline(response.data, writer)
                    .then(() => resolve())
                    .catch((err) => {
                        fs.unlinkSync(videoPath); // Cleanup incomplete file
                        reject(err);
                    });
            });

            // Validate that the downloaded file size is under 20MB
            const fileSize = fs.statSync(videoPath).size;
          
            if (fileSize > MAX_FILE_SIZE_MB) {
                fs.unlinkSync(videoPath); // Delete the file if it exceeds the size limit
                return handleErrorResponse(res, "File size exceeds the 20MB limit!", 400);
            }

            const fileInfo = {
                fieldname: "video",
                originalname: originalName,
                encoding: "7bit", // Assuming standard encoding
                mimetype: "video/mp4", // Assuming mp4 format
                destination: folderPath,
                filename: originalName,
                path: videoPath,
                size: fileSize
            };
            return fileInfo;
        } else {
            return handleErrorResponse(res, "No video URL found.", 404);
        }
    } catch (error) {
        return handleErrorResponse(res, `Failed to download reel: ${error.message}`, 500);
    }
}

function isValidInstagramReelLink(url) {
    // Regular expression to match both Instagram Reel and TV URLs
    const instagramUrlPattern =
        /^https:\/\/www\.instagram\.com\/(reel|tv)\/[A-Za-z0-9_-]+\/?(\?.*)?$/;

    // Test the URL against the pattern and return a boolean
    return instagramUrlPattern.test(url);
}

// remove extra query
function cleanInstagramUrl(url) {
    try {
        const parsedUrl = new URL(url);
        // Keep only the path up to the reel ID
        const pathMatch = parsedUrl.pathname.match(/\/reel\/[^\/]+/);
        if (pathMatch) {
            return `https://www.instagram.com${pathMatch[0]}/`;
        }
    } catch (e) {
        return url; // fallback if parsing fails
    }
    return url;
}

async function downloadTikTokVideo(tiktokUrl, res) {
    if (!isValidTikTokLink(tiktokUrl)) {
        return handleErrorResponse(res, "Invalid TikTok link", 400);
    }

    // remove extra query
    tiktokUrl = cleanTikTokUrl(tiktokUrl);

    try {
        const videoData = await tikdown(tiktokUrl);
        if (videoData.status && videoData.data && videoData.data.video) {
            const videoUrl = videoData.data.video;
            // const originalName = `video-${uuidv4()}.mp4`;
            let originalName = videoData.data?.author?.nickname || "unknown_user";
            if (!originalName.endsWith(".mp4")) {
                originalName = `${originalName}.mp4`;
            }

            const videoPath = path.join(folderPath, originalName);

            // Check if directory exists
            if (!fs.existsSync(folderPath)) {
                // If it doesn't exist, create the directory
                await fs.ensureDir(folderPath);
            }

            const response = await axios({
                url: videoUrl,
                method: "GET",
                responseType: "stream"
            });

            await new Promise((resolve, reject) => {
                const writer = fs.createWriteStream(videoPath);
                pipeline(response.data, writer)
                    .then(() => resolve())
                    .catch((err) => {
                        fs.unlinkSync(videoPath); // Cleanup incomplete file
                        reject(err);
                    });
            });

            // Validate that the downloaded file size is under 20MB
            const fileSize = fs.statSync(videoPath).size;
            if (fileSize > MAX_FILE_SIZE_MB) {
                fs.unlinkSync(videoPath); // Delete the file if it exceeds the size limit
                return handleErrorResponse(res, "File size exceeds the 20MB limit!", 400);
            }

            const fileInfo = {
                fieldname: "video",
                originalname: originalName,
                encoding: "7bit", // Assuming standard encoding
                mimetype: "video/mp4", // Assuming mp4 format
                destination: folderPath,
                filename: originalName,
                path: videoPath,
                size: fileSize
            };

            return fileInfo;
        } else {
            return handleErrorResponse(res, "No video URL found.", 404);
        }
    } catch (error) {
        return handleErrorResponse(res, `Failed to download TikTok video: ${error.message}`, 500);
    }
}

function isValidTikTokLink(url) {
    // Regular expression to match TikTok URLs
    const tiktokUrlPattern = /^https:\/\/www\.tiktok\.com\/@[A-Za-z0-9_.-]+\/video\/[0-9]+(\?.*)?$/;

    // Test the URL against the pattern and return a boolean
    return tiktokUrlPattern.test(url);
}

// remove extra query
function cleanTikTokUrl(url) {
    try {
        const parsedUrl = new URL(url);
        // Retain only protocol, host, and pathname
        return `${parsedUrl.origin}${parsedUrl.pathname}`;
    } catch (e) {
        return url;
    }
}

// download instagram reel local server
async function downloadReelFromUrl(downloadUrl) {
    const result = { success: false };

    if (!downloadUrl) {
        result.error = "Missing download URL";
        return result;
    }

    let filePath = null;
    try {
        if (!fs.existsSync(folderPath)) {
            // If it doesn't exist, create the directory
            await fs.ensureDir(folderPath);
        }

        const filename = `${uuidv4()}.mp4`;
        filePath = path.join(folderPath, filename);

        // request stream with timeout
        const response = await axios({
            url: downloadUrl,
            method: "GET",
            responseType: "stream",
            timeout: 60000
        });

        // save stream to file
        await pipeline(response.data, fs.createWriteStream(filePath));

        const fileSize = fs.statSync(filePath).size;

        if (fileSize > MAX_FILE_SIZE_MB) {
            fs.unlinkSync(filePath);
            result.error = `File exceeds ${MAX_FILE_SIZE_MB}MB limit`;
            return result;
        }

        result.success = true;
        result.data = {
            fieldname: "video",
            originalname: filename,
            encoding: "7bit",
            mimetype: "video/mp4",
            destination: folderPath,
            filename,
            path: filePath,
            size: fileSize
        };

        return result;
    } catch (err) {
        // try to cleanup partial file if exists
        try {
            if (filePath && (await fs.pathExists(filePath))) fs.unlinkSync(filePath);
        } catch (e) {}
        result.error = "Something went wrong";
        return result;
    }
}

export { downloadInstagramReel, downloadTikTokVideo, downloadReelFromUrl };
