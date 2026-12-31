<?php

namespace App\Support;

use Illuminate\Http\Exceptions\HttpResponseException;

/** An error the apps can act on: `code` is stable, `message` is shown to the person. */
class ApiError extends HttpResponseException
{
    public function __construct(string $code, public readonly string $text, int $status = 422)
    {
        parent::__construct(response()->json(['code' => $code, 'message' => $text], $status));
    }
}
