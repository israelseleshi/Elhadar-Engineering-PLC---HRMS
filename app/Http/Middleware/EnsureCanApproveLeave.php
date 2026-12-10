<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureCanApproveLeave
{
    /**
     * Block users who have no leave approval authority.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        abort_unless($user && $user->canApproveLeave(), 403, 'Unauthorized access: leave approvals are restricted to managerial staff.');

        return $next($request);
    }
}
