<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

/*
 * Every route here is served under /api and returns JSON.
 * Keep the endpoint list in the root README.md in step with this file.
 */

Route::get('/health', fn () => response()->json(['status' => 'ok']))->name('health');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', fn (Request $request) => $request->user())->name('user');
});
