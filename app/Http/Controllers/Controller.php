<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

abstract class Controller
{
    /**
     * Safely read a scalar string query parameter (never throws on array params like ?search[]=x).
     */
    protected function queryStringParam(Request $request, string $key, string $default = ''): string
    {
        $value = $request->query($key, $default);

        return is_string($value) ? $value : $default;
    }

    /**
     * Escape SQL LIKE wildcards using portable ANSI '!' escape character
     * (safe across SQLite, MySQL, MariaDB, and PostgreSQL regardless of NO_BACKSLASH_ESCAPES).
     */
    protected function escapeLike(string $value): string
    {
        return str_replace(['!', '%', '_'], ['!!', '!%', '!_'], $value);
    }
}
