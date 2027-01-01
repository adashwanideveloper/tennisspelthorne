<?php

namespace App\Services;

use App\Enums\Role;
use App\Mail\InviteMail;
use App\Models\Coach;
use App\Models\Guardian;
use App\Models\Location;
use App\Models\Order;
use App\Models\Page;
use App\Models\Player;
use App\Models\Sport;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;

/** Creating accounts and switching them on and off, shared by the app and the Admin Panel. */
class Accounts
{
    public function __construct(private Bookings $bookings) {}

    /**
     * Removes sign-ups that were never verified and use this email or mobile,
     * so a mistyped or abandoned attempt cannot block it for good.
     */
    public function clearAbandonedSignUps(string $email, string $mobile): void
    {
        $this->abandonedSignUps($email, $mobile)->get()->each->delete();
    }

    private function abandonedSignUps(string $email, string $mobile): Builder
    {
        return User::where('role', Role::Parent)
            ->whereNull('email_verified_at')
            ->whereNotNull('password')
            ->whereNull('last_login_at')
            ->whereDoesntHave('guardian.players')
            ->where(fn ($query) => $query->where('email', $email)->orWhere('mobile', $mobile));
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
            $this->invite($guardian->user);
        }

        return $guardian;
    }

    /** Coaches log in to the app and, like parents added by the Admin, choose their password through "Forgot password". */
    public function addCoach(array $user, array $details): Coach
    {
        return DB::transaction(fn () => User::create([...$user, 'role' => Role::Coach])->coach()->create($details));
    }

    /** The player on a membership form, in the account of the parent. Both are found again or made now. */
    public function playerFromOrder(Order $order): Player
    {
        $names = explode(' ', trim($order->guardian_name ?? ''), 2);
        $guardian = $this->familyOf([
            'first_name' => $names[0] ?: $order->first_name, 'last_name' => $names[1] ?? $order->last_name, 'email' => $order->email, 'mobile' => $order->phone,
        ], acceptedAt: $order->terms_accepted_at);

        if ($order->home_phone && ! $guardian->telephone) {
            $guardian->update(['telephone' => $order->home_phone]);
        }

        return $this->playerOf($guardian, [
            ...$order->only('first_name', 'last_name', 'gender', 'school_year', 'emergency_name', 'emergency_phone'),
            'date_of_birth' => $order->date_of_birth->toDateString(),
            // Only the club sees the notes.
            'notes' => in_array(mb_strtolower(trim($order->medical)), ['none', 'no', 'n/a', 'nil'], true) ? null : "Medical (from the membership form): {$order->medical}",
        ]);
    }

    /**
     * The parent account with this email or mobile, or a new one without a password. They log in with a code.
     *
     * @param  array{first_name: string, last_name: string, email: string, mobile: string}  $person
     */
    public function familyOf(array $person, ?CarbonInterface $acceptedAt = null): Guardian
    {
        $email = mb_strtolower($person['email']);
        $this->clearAbandonedSignUps($email, $person['mobile']);
        $user = $this->parentWith($email, $person['mobile']);

        if (! $user) {
            // A coach may have this mobile, and a number can only log in one person.
            $mobile = User::where('mobile', $person['mobile'])->exists() ? null : $person['mobile'];
            $user = User::create([...$person, 'email' => $email, 'mobile' => $mobile, 'role' => Role::Parent, 'terms_accepted_at' => $acceptedAt, 'terms_version' => $acceptedAt ? Page::termsVersion() : null]);
        }

        return $user->guardian()->firstOrCreate();
    }

    public function parentWith(string $email, ?string $mobile = null): ?User
    {
        return User::where('role', Role::Parent)->where('email', mb_strtolower($email))->first()
            ?? ($mobile ? User::where('role', Role::Parent)->where('mobile', $mobile)->first() : null);
    }

    /** The registered family with this email or mobile. They use the app, the forms for a free session are for new players. */
    public function registered(string $email, string $mobile): ?User
    {
        $email = mb_strtolower($email);
        $user = $this->parentWith($email, $mobile);

        return $user && ! $this->abandonedSignUps($email, $mobile)->whereKey($user->id)->exists() ? $user : null;
    }

    /** Coaches and the club use another kind of account, so a family cannot be made for their address. */
    public function isStaff(string $email): bool
    {
        return User::where('email', mb_strtolower($email))->where('role', '!=', Role::Parent)->exists();
    }

    public function findPlayer(Guardian $guardian, string $firstName, string $lastName, string $dateOfBirth): ?Player
    {
        return $guardian->players()->whereRaw('lower(first_name) = ?', [mb_strtolower(trim($firstName))])->whereRaw('lower(last_name) = ?', [mb_strtolower(trim($lastName))])->whereDate('date_of_birth', $dateOfBirth)->first();
    }

    /** The child with this name and date of birth, or a new one. */
    public function playerOf(Guardian $guardian, array $data): Player
    {
        return $this->findPlayer($guardian, $data['first_name'], $data['last_name'], $data['date_of_birth'])
            ?? $guardian->players()->create([
                'sport_id' => Sport::where('is_active', true)->orderBy('id')->value('id'),
                'location_id' => Location::where('is_active', true)->orderBy('id')->value('id'),
                'joined_on' => now(config('club.timezone'))->toDateString(),
                ...$data,
            ]);
    }

    public function invite(User $user): void
    {
        Mail::to($user->email)->send(new InviteMail($user->first_name));
        $user->update(['invited_at' => now()]);
    }

    /** A player who is switched off is logged out and gives back all future seats. */
    public function setPlayerActive(Player $player, bool $active): void
    {
        DB::transaction(function () use ($player, $active) {
            $player->update(['is_active' => $active]);

            if (! $active) {
                $player->user?->tokens()->delete();
                $this->bookings->releaseAll($player);
            }
        });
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

    /** Switching a person off logs them out everywhere. For a parent, that includes their children and their future bookings. */
    public function setActive(User $user, bool $active): void
    {
        $user->update(['is_active' => $active]);

        if (! $active) {
            $user->tokens()->delete();
            $user->guardian?->players()->with('user')->get()->each(function (Player $player) {
                $player->user?->tokens()->delete();
                $this->bookings->releaseAll($player);
            });
        }
    }
}
