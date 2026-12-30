<?php

namespace App\Services;

use App\Enums\Role;
use App\Mail\InviteMail;
use App\Models\Coach;
use App\Models\Guardian;
use App\Models\Page;
use App\Models\Player;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;

/** Creating accounts and switching them on and off, shared by the app and the Admin Panel. */
class Accounts
{
    /**
     * Removes sign-ups that were never verified and use this email or mobile,
     * so a mistyped or abandoned attempt cannot block it for good.
     */
    public function clearAbandonedSignUps(string $email, string $mobile): void
    {
        User::where('role', Role::Parent)
            ->whereNull('email_verified_at')
            ->whereNotNull('password')
            ->whereNull('last_login_at')
            ->whereDoesntHave('guardian.players')
            ->where(fn ($query) => $query->where('email', $email)->orWhere('mobile', $mobile))
            ->get()->each->delete();
    }

    /** A parent signing up in the app. The account cannot be used until the email is verified. */
    public function registerParent(array $data): User
    {
        return DB::transaction(function () use ($data) {
            $user = User::create([
                ...$data,
                'role' => Role::Parent,
                'terms_accepted_at' => now(),
                'terms_version' => Page::termsVersion(),
            ]);
            $user->guardian()->create();

            return $user;
        });
    }

    /** A parent added by the Admin. They choose their own password through "Forgot password". */
    public function addParent(array $user, array $details, bool $invite): Guardian
    {
        $guardian = DB::transaction(fn () => User::create([...$user, 'role' => Role::Parent])->guardian()->create($details));

        if ($invite) {
            Mail::to($guardian->user->email)->send(new InviteMail($guardian->user->first_name));
        }

        return $guardian;
    }

    public function addCoach(array $user, array $details): Coach
    {
        return DB::transaction(fn () => User::create([...$user, 'role' => Role::Coach])->coach()->create($details));
    }

    /** Lets a child log in with their Player ID and this password. Also used to change the password. */
    public function enablePlayerLogin(Player $player, string $password): void
    {
        DB::transaction(function () use ($player, $password) {
            $login = $player->user ?? new User(['role' => Role::Player]);
            $login->fill([
                'first_name' => $player->first_name,
                'last_name' => $player->last_name,
                'password' => $password,
                'is_active' => true,
            ])->save();
            $login->tokens()->delete();

            $player->update(['user_id' => $login->id]);
            $player->setRelation('user', $login);
        });
    }

    public function disablePlayerLogin(Player $player): void
    {
        $player->user?->tokens()->delete();
        $player->user?->delete();
        $player->refresh();
    }

    /** Switching a person off logs them out everywhere. For a parent, that includes their children. */
    public function setActive(User $user, bool $active): void
    {
        $user->update(['is_active' => $active]);

        if (! $active) {
            $user->tokens()->delete();
            $user->guardian?->players()->with('user')->get()->each(fn (Player $player) => $player->user?->tokens()->delete());
        }
    }
}
