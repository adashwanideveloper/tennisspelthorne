<?php

namespace Tests;

use App\Models\User;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    /** Sends the next requests with a real token, as the app does. */
    protected function loginAs(User $user): static
    {
        // Otherwise the user from an earlier request in the same test would be remembered.
        $this->app['auth']->forgetGuards();

        return $this->withToken($user->createToken('test')->plainTextToken);
    }
}
