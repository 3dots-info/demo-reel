<?php

namespace App\Services;

use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

/**
 * VideoService
 * Handles all FFmpeg video processing operations.
 * Replaces: utils/ReelApiValidation.js (processVideo, generateAndUploadVideoPoster),
 *           utils/DownloadVideo.js
 */
class VideoService
{
    private string $ffmpegBin;
    private string $ffprobeBin;

    public function __construct()
    {
        // Use system ffmpeg or path from env
        $this->ffmpegBin = env('FFMPEG_PATH', 'ffmpeg');
        $this->ffprobeBin = env('FFPROBE_PATH', 'ffprobe');
    }

    /**
     * Trim a video from $startTime to $endTime seconds.
     * Returns the local path of the trimmed video file, or null on failure.
     * Replaces: processVideo() in ReelApiValidation.js
     */
    public function trimVideo(string $videoUrl, int $startTime, int $endTime): ?string
    {
        try {
            $outputPath = storage_path('app/tmp_uploads/' . Str::uuid() . '_trimmed.mp4');
            $duration = $endTime - $startTime;

            @mkdir(dirname($outputPath), 0755, true);

            $cmd = sprintf(
                '%s -y -ss %d -t %d -i %s -c:v copy -c:a copy %s 2>&1',
                escapeshellcmd($this->ffmpegBin),
                $startTime,
                $duration,
                escapeshellarg($videoUrl),
                escapeshellarg($outputPath)
            );

            exec($cmd, $output, $returnCode);

            if ($returnCode !== 0) {
                Log::error('FFmpeg trim failed: ' . implode("\n", $output));
                return null;
            }

            return $outputPath;
        }
        catch (\Exception $e) {
            Log::error('trimVideo error: ' . $e->getMessage());
            return null;
        }
    }

    /**
     * Generate a poster/thumbnail image from a video URL at a given timestamp.
     * Returns local path of the generated image, or null on failure.
     * Replaces: generateAndUploadVideoPoster() in ReelApiValidation.js
     */
    public function generatePoster(string $videoUrl, int $timestamp = 0): ?string
    {
        try {
            $outputPath = storage_path('app/tmp_uploads/' . Str::uuid() . '_poster.jpg');
            @mkdir(dirname($outputPath), 0755, true);

            $cmd = sprintf(
                '%s -y -ss %d -i %s -vframes 1 -q:v 2 %s 2>&1',
                escapeshellcmd($this->ffmpegBin),
                $timestamp,
                escapeshellarg($videoUrl),
                escapeshellarg($outputPath)
            );

            exec($cmd, $output, $returnCode);

            if ($returnCode !== 0 || !file_exists($outputPath)) {
                Log::error('FFmpeg poster generation failed: ' . implode("\n", $output));
                return null;
            }

            return $outputPath;
        }
        catch (\Exception $e) {
            Log::error('generatePoster error: ' . $e->getMessage());
            return null;
        }
    }

    /**
     * Get video duration in seconds using ffprobe.
     */
    public function getDuration(string $videoPath): int
    {
        try {
            $cmd = sprintf(
                '%s -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 %s 2>&1',
                escapeshellcmd($this->ffprobeBin),
                escapeshellarg($videoPath)
            );
            $output = shell_exec($cmd);
            return (int)round((float)trim($output));
        }
        catch (\Exception $e) {
            return 0;
        }
    }

    /**
     * Download a video from a remote URL to local storage.
     * Replaces: utils/DownloadVideo.js
     */
    public function downloadFromUrl(string $url): ?string
    {
        try {
            $client = new \GuzzleHttp\Client(['timeout' => 60]);
            $outputPath = storage_path('app/tmp_uploads/' . Str::uuid() . '_download.mp4');
            @mkdir(dirname($outputPath), 0755, true);

            $response = $client->get($url, ['sink' => $outputPath]);

            if ($response->getStatusCode() !== 200) {
                @unlink($outputPath);
                return null;
            }

            return $outputPath;
        }
        catch (\Exception $e) {
            Log::error('downloadFromUrl error: ' . $e->getMessage());
            return null;
        }
    }

    /**
     * Validate that a file is an accepted video type and within size limit.
     */
    public function validateVideoFile(string $localPath, int $maxSizeMb = 500): ?string
    {
        if (!file_exists($localPath)) {
            return 'File not found';
        }

        $sizeMb = filesize($localPath) / (1024 * 1024);
        $mimeType = mime_content_type($localPath);
        $validMimes = ['video/mp4', 'video/quicktime', 'video/mpeg', 'video/webm'];

        if (!in_array($mimeType, $validMimes)) {
            return "Invalid file type: {$mimeType}";
        }

        if ($sizeMb > $maxSizeMb) {
            return "File size exceeds {$maxSizeMb}MB limit";
        }

        return null; // null = valid
    }
}