<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\PaymentStatus;
use App\Models\Booking;
use App\Models\Membership;
use App\Models\Payment;
use App\Services\Reports;
use App\Support\Phone;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Common\Entity\Style\Style;
use OpenSpout\Writer\CSV\Writer as CsvWriter;
use OpenSpout\Writer\XLSX\Writer as XlsxWriter;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** Reports, and lists as files for Excel. */
class ReportController
{
    public function show(Request $request, Reports $reports): JsonResponse
    {
        $data = $request->validate(['unit' => ['nullable', 'in:day,week,month,year'], 'date' => ['nullable', 'date_format:Y-m-d', 'after:2000-01-01']]);

        return response()->json(['data' => $reports->of($data['unit'] ?? 'month', isset($data['date']) ? CarbonImmutable::parse($data['date']) : Membership::today())]);
    }

    /** Takes the same filters as the list on the screen. */
    public function export(Request $request, string $list): StreamedResponse
    {
        $isExcel = $request->validate(['format' => ['required', 'in:csv,xlsx']])['format'] === 'xlsx';
        [$headings, $rows] = match ($list) {
            'members' => $this->members($request), 'bookings' => $this->bookings($request), 'payments' => $this->payments($request),
        };
        $name = "{$list}-".Membership::today()->toDateString().($isExcel ? '.xlsx' : '.csv');

        return response()->streamDownload(function () use ($isExcel, $headings, $rows) {
            $writer = $isExcel ? new XlsxWriter : new CsvWriter;
            $writer->openToFile('php://output');
            $writer->addRow(Row::fromValuesWithStyle($headings, new Style(fontBold: true)));
            foreach ($rows as $row) {
                $writer->addRow(Row::fromValues(array_map(self::safe(...), $row), detectFormulas: false));
            }
            $writer->close();
        }, $name, ['Content-Type' => $isExcel ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : 'text/csv; charset=UTF-8']);
    }

    private function members(Request $request): array
    {
        return [
            ['Membership ID', 'Player ID', 'Old number', 'First name', 'Last name', 'Date of birth', 'Status', 'Plan', 'Level', 'Starts', 'Paid until', 'Renews by itself', 'Classes', 'Parent', 'Email', 'Mobile'],
            MembershipController::filtered($request)->with('player.guardian.user', 'player.programmes')->lazy(300)->map(fn (Membership $membership) => [
                $membership->code, $membership->player->code, $membership->player->legacy_membership_number, $membership->player->first_name, $membership->player->last_name, $membership->player->date_of_birth->format('Y-m-d'),
                $membership->state()->label(), $membership->plan_name, $membership->level?->label(), $membership->starts_on->format('Y-m-d'), $membership->ends_on->format('Y-m-d'), $membership->auto_renews ? 'Yes' : 'No',
                $membership->player->programmes->pluck('name')->implode(', '), $membership->player->guardian->user->name, $membership->player->guardian->user->email, self::phone($membership->player->guardian->user->mobile),
            ]),
        ];
    }

    private function bookings(Request $request): array
    {
        return [
            ['Booking ID', 'Date', 'Time', 'Session', 'Type', 'Location', 'Coach', 'Player ID', 'Player', 'Status', 'Price', 'Paid', 'Booked on', 'Website', 'Parent', 'Mobile'],
            BookingController::filtered($request)->with('session.programme', 'session.location', 'session.coach.user', 'player.guardian.user', 'assessment')->lazy(300)->map(fn (Booking $booking) => [
                $booking->code, $booking->session->held_on->format('Y-m-d'), $booking->session->localStart()->format('H:i'), $booking->session->programme->name, ucfirst($booking->session->programme->kind->value),
                $booking->session->location->name, $booking->session->coach?->user->name, $booking->player->code, $booking->player->name, $booking->status(), $booking->price_pence / 100, $booking->price_pence === 0 ? '' : ($booking->paid_at ? 'Yes' : 'No'),
                self::local($booking->created_at, 'Y-m-d'), $booking->source, $booking->player->guardian->user->name, self::phone($booking->player->guardian->user->mobile),
            ]),
        ];
    }

    private function payments(Request $request): array
    {
        return [
            ['Payment ID', 'Created', 'Status', 'Amount', 'Currency', 'For', 'Method', 'Transaction ID', 'Paid on', 'Refunded on', 'Player ID', 'Player', 'Paid by', 'Email'],
            PaymentController::filtered($request)->with('player')->lazy(300)->map(fn (Payment $payment) => [
                $payment->code, self::local($payment->created_at), $payment->status === PaymentStatus::Pending ? 'Waiting' : $payment->status->label(), $payment->amount_pence / 100, config('club.currency'), $payment->description, $payment->method?->label(),
                $payment->reference, self::local($payment->paid_at), self::local($payment->refunded_at), $payment->player?->code, $payment->player?->name, $payment->payer_name, $payment->payer_email,
            ]),
        ];
    }

    private static function local(mixed $time, string $format = 'Y-m-d H:i'): string
    {
        return $time?->copy()->setTimezone(config('club.timezone'))->format($format) ?? '';
    }

    private static function phone(?string $number): string
    {
        return $number ? Phone::show($number) : '';
    }

    /** Names come from outside. A cell that starts like a formula must not run when the file is opened. */
    private static function safe(mixed $value): mixed
    {
        return is_string($value) && preg_match('/^[=@\t\r]|^[+-](?!\d)/', $value) ? "'{$value}" : $value;
    }
}
