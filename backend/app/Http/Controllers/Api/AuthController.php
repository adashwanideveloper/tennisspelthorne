<?php

namespace App\Http\Controllers\Api;

use App\Enums\CodePurpose;
use App\Enums\Role;
use App\Http\Requests\PersonRules;
use App\Http\Resources\ProfileResource;
use App\Models\Player;
use App\Models\User;
use App\Services\Accounts;
use App\Services\MemberCodes;
use App\Services\SocialLogin;
use App\Services\VerificationCodes;
use App\Support\ApiError;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\Rules\Unique;
use Illuminate\Validation\ValidationException;

/** Sign-up and login for the mobile app. */
class AuthController
{
    /** Who logs in to the app with an email address. */
    private const WITH_EMAIL = [Role::Parent, Role::Coach];

    public function __construct(private VerificationCodes $codes, private Accounts $accounts, private MemberCodes $memberCodes, private SocialLogin $social) {}

    public function register(Request $request): JsonResponse
    {
        PersonRules::prepare($request);

        // Everything except "already taken" first, so nothing is cleared for an invalid form.
        $rules = array_map(fn (array $rules) => array_filter($rules, fn ($rule) => ! $rule instanceof Unique), PersonRules::rules());
        $data = $request->validate([
            ...$rules,
            'password' => ['required', 'string', Password::min(8), 'max:200'],
            'accept_terms' => ['accepted'],
        ], [...PersonRules::messages(), 'accept_terms.accepted' => 'Please accept the terms and privacy policy.']);

        $this->accounts->clearAbandonedSignUps($data['email'], $data['mobile']);
        $request->validate(Arr::only(PersonRules::rules(), ['email', 'mobile']), PersonRules::messages());

        $user = $this->accounts->registerParent(Arr::except($data, 'accept_terms'));
        $wait = $this->codes->send($user->email, CodePurpose::Register, $user->first_name);

        return response()->json(['data' => ['email' => $user->email, 'resend_in' => $wait]], 201);
    }

    public function verify(Request $request): JsonResponse
    {
        PersonRules::prepare($request);
        $data = $request->validate(['email' => ['required', 'email'], 'code' => ['required', 'digits:6']]);

        $user = User::where('email', $data['email'])->where('role', Role::Parent)->first();

        if (! $user || ! $this->codes->redeem($data['email'], CodePurpose::Register, $data['code'])) {
            throw ValidationException::withMessages(['code' => 'That code is not right or has expired. Check the latest email or ask for a new code.']);
        }

        $user->update(['email_verified_at' => now()]);

        return $this->loggedIn($user);
    }

    public function resendCode(Request $request): JsonResponse
    {
        PersonRules::prepare($request);
        $data = $request->validate(['email' => ['required', 'email']]);

        $user = User::where('email', $data['email'])->where('role', Role::Parent)->whereNull('email_verified_at')->first();
        $wait = $user
            ? $this->codes->send($user->email, CodePurpose::Register, $user->first_name)
            : config('club.codes.resend_seconds');

        return response()->json(['data' => ['resend_in' => $wait]]);
    }

    /** `login` is an email address for parents and coaches, and a Player ID for children. */
    public function login(Request $request): JsonResponse
    {
        $data = $request->validate(['login' => ['required', 'string', 'max:255'], 'password' => ['required', 'string', 'max:200']]);
        $login = trim($data['login']);

        $user = str_contains($login, '@')
            ? User::where('email', mb_strtolower($login))->whereIn('role', self::WITH_EMAIL)->first()
            : Player::where('code', mb_strtoupper($login))->first()?->user;

        if (! $user?->password || ! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages(['login' => 'These details do not match an account. Check them and try again.']);
        }

        if (! $user->canUseAccount()) {
            throw new ApiError('account_inactive', 'This account is switched off. Please contact the club.', 403);
        }

        if ($user->role === Role::Parent && $user->email_verified_at === null) {
            $this->codes->send($user->email, CodePurpose::Register, $user->first_name);

            throw new ApiError('email_not_verified', 'Please verify your email address first. We have sent you a code.', 403);
        }

        return $this->loggedIn($user);
    }

    /** A code instead of a password, by email or to the mobile. */
    public function sendLoginCode(Request $request): JsonResponse
    {
        $data = $request->validate(['login' => ['required', 'string', 'max:255']], ['login.required' => 'Please enter your email or mobile.']);

        return response()->json(['data' => $this->memberCodes->send($data['login'], CodePurpose::Login, self::WITH_EMAIL)]);
    }

    public function loginWithCode(Request $request): JsonResponse
    {
        $data = $request->validate(['login' => ['required', 'string', 'max:255'], 'code' => ['required', 'digits:6']], ['code.*' => 'Enter the six numbers of the code.']);
        $user = $this->memberCodes->redeem($data['login'], $data['code'], CodePurpose::Login, self::WITH_EMAIL)
            ?? throw ValidationException::withMessages(['code' => 'That code is not right or has expired. Check the latest message or ask for a new code.']);

        return $this->loggedIn($user);
    }

    /** The app comes back from Google with a ticket. */
    public function loginWithTicket(Request $request): JsonResponse
    {
        $data = $request->validate(['ticket' => ['required', 'string', 'max:100'], 'secret' => ['required', 'string', 'max:200']]);
        $user = $this->social->userOf($data['ticket'], $data['secret']) ?? throw new ApiError('ticket', 'The login took too long. Please try again.');

        return $this->loggedIn($this->usable($user));
    }

    public function loginWithApple(Request $request): JsonResponse
    {
        abort_unless($this->social->hasApple(), 404);
        $data = $request->validate(['identity_token' => ['required', 'string', 'max:5000'], 'first_name' => ['nullable', 'string', 'max:80'], 'last_name' => ['nullable', 'string', 'max:80']]);

        return $this->loggedIn($this->usable($this->social->appleUser($data['identity_token'], $data['first_name'] ?? null, $data['last_name'] ?? null)));
    }

    private function usable(User $user): User
    {
        if (! $user->canUseAccount()) {
            throw new ApiError('account_inactive', 'This account is switched off. Please contact the club.', 403);
        }

        return $user;
    }

    public function logout(Request $request): JsonResponse
    {
        // This phone gets no more notifications for the account.
        if (is_string($request->input('push_token'))) {
            $request->user()->pushTokens()->where('token', $request->input('push_token'))->delete();
        }
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Logged out.']);
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        PersonRules::prepare($request);
        $data = $request->validate(['email' => ['required', 'email']]);

        $user = User::where('email', $data['email'])->whereIn('role', self::WITH_EMAIL)->first();
        if ($user?->canUseAccount()) {
            $this->codes->send($user->email, CodePurpose::ResetPassword, $user->first_name);
        }

        // The same answer either way, so this cannot be used to find out who has an account.
        return response()->json([
            'message' => 'If this email has an account, we have sent a code to it.',
            'data' => ['resend_in' => config('club.codes.resend_seconds')],
        ]);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        PersonRules::prepare($request);
        $data = $request->validate([
            'email' => ['required', 'email'],
            'code' => ['required', 'digits:6'],
            'password' => ['required', 'string', Password::min(8), 'max:200'],
        ]);

        $user = User::where('email', $data['email'])->whereIn('role', self::WITH_EMAIL)->first();

        if (! $user?->canUseAccount() || ! $this->codes->redeem($data['email'], CodePurpose::ResetPassword, $data['code'])) {
            throw ValidationException::withMessages(['code' => 'That code is not right or has expired. Check the latest email or ask for a new code.']);
        }

        // The code arrived by email, so it also proves the address is theirs.
        $user->update(['password' => $data['password'], 'email_verified_at' => $user->email_verified_at ?? now()]);
        $user->tokens()->delete();

        return $this->loggedIn($user);
    }

    private function loggedIn(User $user): JsonResponse
    {
        $user->update(['last_login_at' => now()]);
        $token = $user->createToken('app', ['app'], now()->addDays(config('club.token_days.app')));

        return response()->json(['data' => [
            'token' => $token->plainTextToken,
            'user' => new ProfileResource($user->load('guardian', 'player', 'coach')),
        ]]);
    }
}
