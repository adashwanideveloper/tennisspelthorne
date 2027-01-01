<?php

namespace App\Services;

use App\Mail\NoticeMail;
use App\Models\AssessmentFile;
use App\Models\Booking;
use App\Models\ClubSession;
use App\Models\Membership;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Player;
use App\Models\SessionRequest;
use App\Models\User;
use App\Support\ApiError;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Stripe\Exception\ApiErrorException;

/**
 * Deletes a family for good: the parent, the children, and everything about them.
 * Only the payments stay, because a business has to keep its records for the tax office.
 */
class AccountDeletion
{
    public function __construct(private Bookings $bookings, private Payments $payments, private StripeGateway $stripe) {}

    public function delete(User $parent): void
    {
        $players = $parent->guardian?->players()->with('user')->get() ?? collect();
        $ids = $players->modelKeys();

        // First, and outside the transaction: if Stripe does not answer, the card would be charged again for a deleted family.
        $this->stopCards($ids);

        $files = [
            ...$players->pluck('photo_path')->filter(),
            ...AssessmentFile::whereHas('assessment', fn ($assessment) => $assessment->whereIn('player_id', $ids))->pluck('path'),
        ];

        DB::transaction(function () use ($parent, $players, $ids) {
            $players->each(function (Player $player) {
                $this->bookings->releaseAll($player);
                // Sessions that are over keep the right number of people on their list.
                Booking::where('player_id', $player->id)->live()->pluck('club_session_id')
                    ->each(fn (int $session) => ClubSession::whereKey($session)->where('seats_taken', '>', 0)->decrement('seats_taken'));
                $player->user?->tokens()->delete();
                $player->user?->delete();
            });

            $orders = Order::whereIn('player_id', $ids)->orWhereRaw('lower(email) = ?', [mb_strtolower($parent->email)])->get();
            $this->keepOnlyTheMoney($parent, $players->all(), $orders->all());
            $orders->each->delete();

            SessionRequest::whereRaw('lower(email) = ?', [mb_strtolower($parent->email)])->delete();
            DB::table('verification_codes')->whereIn('email', array_filter([$parent->email, $parent->pending_email]))->delete();
            $parent->tokens()->delete();
            // The database deletes the children, bookings, results, memberships and messages with it.
            $parent->delete();
        });

        Storage::disk('local')->delete($files);

        defer(fn () => rescue(fn () => Mail::to($parent->email)->send(new NoticeMail(
            $parent->first_name,
            'Your account is deleted',
            'Your account and everything we saved about your family is deleted. Only the records of your payments stay, because the law asks us to keep them. If you did not ask for this, please contact us.',
            inApp: null,
        ))));
    }

    /** @param list<int> $players */
    private function stopCards(array $players): void
    {
        if (! $this->stripe->enabled()) {
            return;
        }

        Membership::whereIn('player_id', $players)->whereNotNull('stripe_subscription_id')->get()->each(function (Membership $membership) {
            try {
                $this->stripe->cancel($membership->stripe_subscription_id);
                // So a second try does not stop at a card that is already off.
                $membership->update(['stripe_subscription_id' => null, 'auto_renews' => false]);
            } catch (ApiErrorException $e) {
                report($e);

                throw new ApiError('payment_provider', 'The payment service did not answer, so nothing was deleted. Please try again in a few minutes.', 502);
            }
        });
    }

    /**
     * @param  list<Player>  $players
     * @param  list<Order>  $orders
     */
    private function keepOnlyTheMoney(User $parent, array $players, array $orders): void
    {
        // "Junior Tots Plan for Harry Evans" becomes "Junior Tots Plan".
        $names = array_map(fn (Player|Order $person) => $person->name, [...$players, ...$orders]);
        $parts = [...array_map(fn (string $name) => " for {$name}", $names), ...array_map(fn (string $name) => ", {$name}", $names)];

        Payment::where('guardian_id', $parent->guardian?->id ?? 0)
            ->orWhereIn('player_id', array_map(fn (Player $player) => $player->id, $players))
            ->orWhereIn('order_id', array_map(fn (Order $order) => $order->id, $orders))
            ->get()->each(function (Payment $payment) use ($parts) {
                if ($payment->isOpen()) {
                    $this->payments->drop($payment);
                }
                $payment->update(['payer_email' => null, 'description' => str_replace($parts, '', $payment->description)]);
            });
    }
}
