<?php

use Illuminate\Support\Facades\Route;

/*
 |--------------------------------------------------------------------------
 | Web Routes
 |--------------------------------------------------------------------------
 | Handles: login page, privacy policy, and SPA catch-all for React frontend.
 | Replaces: Express static serving + catch-all in server/src/app.js
 */

// Root — serve login.html (Shopify app install page)
Route::get('/', function () {
    $loginPath = public_path('assets/login.html');
    if (file_exists($loginPath)) {
        return response()->file($loginPath);
    }
    return response()->file(public_path('index.html'));
});

// Privacy policy static page
Route::get('/privacy-policy', function () {
    $path = public_path('assets/privacy-policy.html');
    if (file_exists($path)) {
        return response()->file($path);
    }
    abort(404, 'Page not found');
});

// Catch-all: serve React SPA index.html for all other routes
// This enables client-side routing (React Router) for /welcome, /dashboard, /pricing, etc.
Route::get('/{any}', function () {
    return response()->file(public_path('index.html'));
})->where('any', '^(?!api).*$');