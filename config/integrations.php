<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Cloudflare R2
    |--------------------------------------------------------------------------
    |
    | R2 is S3-compatible. A shared account is configured here via environment
    | variables. Each workspace stores only its own bucket and path prefix in
    | the database. Never store access keys in the database.
    |
    */

    'cloudflare_r2' => [
        'key' => env('CLOUDFLARE_R2_ACCESS_KEY_ID'),
        'secret' => env('CLOUDFLARE_R2_SECRET_ACCESS_KEY'),
        'endpoint' => env('CLOUDFLARE_R2_ENDPOINT'),
        'region' => env('CLOUDFLARE_R2_REGION', 'auto'),
    ],

];
