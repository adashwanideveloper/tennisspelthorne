<?php

namespace App\Services;

use App\Enums\Gender;
use App\Enums\Role;
use App\Enums\Stage;
use App\Models\Import;
use App\Models\MembershipPlan;
use App\Models\Player;
use App\Models\Programme;
use App\Models\User;
use App\Rules\EmailAddress;
use App\Support\ApiError;
use App\Support\Phone;
use Carbon\CarbonImmutable;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use OpenSpout\Reader\CSV\Options as CsvOptions;
use OpenSpout\Reader\CSV\Reader as CsvReader;
use OpenSpout\Reader\XLSX\Options as XlsxOptions;
use OpenSpout\Reader\XLSX\Reader as XlsxReader;

/**
 * Members from another system, as a CSV or Excel file. First every row is checked and nothing is saved.
 * Then the rows are saved in small steps, so a big file does not hit the time limit of a web server.
 */
class MemberImport
{
    public const MAX_ROWS = 5000;

    private const STEP = 50;

    /** The columns of our template => other names they are found by, also those of the Coacha export. */
    private const COLUMNS = [
        'first_name' => ['First name'], 'last_name' => ['Last name', 'Surname'], 'date_of_birth' => ['Date of birth', 'DOB'], 'gender' => ['Gender', 'Sex'],
        'membership_number' => ['Membership number'], 'joined_on' => ['Date joined', 'Date joined dd mm yyyy'],
        'email' => ['Email'], 'mobile' => ['Mobile', 'Mbl'], 'telephone' => ['Telephone', 'Tel'],
        'house' => ['House', 'Address house'], 'address_line_1' => ['Address line 1'], 'address_line_2' => ['Address line 2'], 'town' => ['Town'], 'county' => ['County'], 'postcode' => ['Postcode'],
        'parent_first_name' => ['Parent first name'], 'parent_last_name' => ['Parent last name'],
        'parent_email' => ['Parent email', 'Email parents email for u18 s', 'Custom fields multiple columns email parents email for u18 s'],
        'emergency_first' => ['Emergency contact name', 'Nok first name'], 'emergency_last' => ['Nok last name'], 'emergency_relationship' => ['Relationship', 'Relation ship'], 'emergency_phone' => ['Emergency contact phone', 'Nok tel'], 'emergency_email' => ['Nok email'],
        'school_year' => ['School year', 'School year group u18 s only', 'Custom fields multiple columns school year group u18 s only'], 'medical' => ['Medical notes'], 'archived' => ['Archived', 'Status archived y', 'Archived y'],
        'plan' => ['Plan'], 'plan_start' => ['Plan start'], 'plan_end' => ['Plan end'], 'class' => ['Class', 'Member group 1'],
    ];

    public function __construct(private Accounts $accounts, private Bookings $bookings) {}

    /** @return list<string> the first row of the template */
    public static function headings(): array
    {
        return array_values(array_map(fn (array $names) => $names[0], array_diff_key(self::COLUMNS, ['emergency_last' => 1, 'emergency_email' => 1])));
    }

    /** Reads and checks the file. */
    public function check(UploadedFile $file): array
    {
        [$rows, $problems] = $this->examine($this->read($file));
        $path = 'imports/'.Str::random(40).'.json';
        Storage::disk('local')->put($path, json_encode($rows));
        $import = Import::create(['file_name' => mb_substr($file->getClientOriginalName(), -200), 'path' => $path, 'total' => count($rows), 'skipped' => count(array_filter($problems, fn ($problem) => $problem['skipped']))]);

        return [
            'id' => $import->id, 'file_name' => $import->file_name, 'total' => count($rows), 'skipped' => $import->skipped,
            'parents' => count(array_unique(array_column(array_filter($rows, fn ($row) => ! $row['known_parent']), 'email'))),
            'memberships' => count(array_filter($rows, fn ($row) => $row['plan_id'] !== null)),
            'problems' => array_slice($problems, 0, 200), 'problems_total' => count($problems),
            'sample' => array_map(fn ($row) => ['line' => $row['line'], 'name' => "{$row['player']['first_name']} {$row['player']['last_name']}", 'date_of_birth' => $row['player']['date_of_birth'], 'parent' => "{$row['parent']['first_name']} {$row['parent']['last_name']}", 'email' => $row['email'], 'plan' => $row['plan'], 'ends_on' => $row['ends_on'], 'class' => $row['class']], array_slice($rows, 0, 10)),
        ];
    }

    /** Saves the next rows. Call it until everything is processed. */
    public function step(Import $import): Import
    {
        if (! $import->path || ! Storage::disk('local')->exists($import->path)) {
            throw new ApiError('finished', 'This import is finished or its file is gone. Please choose the file again.', 409);
        }

        $rows = json_decode(Storage::disk('local')->get($import->path), true);

        // The lock keeps two open windows from saving the same rows.
        DB::transaction(function () use ($import, $rows) {
            $import->setRawAttributes(Import::whereKey($import->id)->lockForUpdate()->firstOrFail()->getAttributes(), sync: true);
            $programmes = Programme::whereIn('id', array_filter(array_column($rows, 'programme_id')))->get()->keyBy('id');
            $plans = MembershipPlan::all()->keyBy('id');

            foreach (array_slice($rows, $import->processed, self::STEP) as $row) {
                $this->save($import, $row, $plans[$row['plan_id']] ?? null, $programmes[$row['programme_id']] ?? null);
                $import->processed++;
            }

            $import->save();
        });

        if ($import->processed >= $import->total) {
            // The file holds personal data and is not needed any more.
            Storage::disk('local')->delete($import->path);
            $import->update(['path' => null]);
        }

        return $import;
    }

    /** A file that was checked but never imported holds personal data, so it does not stay longer than a day. */
    public function tidy(): void
    {
        Import::whereNotNull('path')->where('created_at', '<', now()->subDay())->get()->each(function (Import $import) {
            Storage::disk('local')->delete($import->path);
            $import->processed > 0 ? $import->update(['path' => null]) : $import->delete();
        });
    }

    /** Emails the parents of this import how to log in, a few at a time. */
    public function invite(Import $import): int
    {
        $waiting = fn () => User::where('import_id', $import->id)->where('is_active', true)->whereNull('invited_at')->whereNull('last_login_at');
        $waiting()->limit(20)->get()->each($this->accounts->invite(...));

        return $waiting()->count();
    }

    /** Takes a trial import back. People who have used their account, or have paid or booked something since, stay. */
    public function undo(Import $import): array
    {
        $kept = 0;
        Player::where('import_id', $import->id)->with('guardian.user')->get()->each(function (Player $player) use (&$kept) {
            $used = $player->guardian->user->last_login_at || $player->payments()->exists() || $player->bookings()->where('is_weekly', false)->exists() || $player->assessments()->exists();
            if ($used) {
                $kept++;

                return;
            }
            DB::transaction(function () use ($player) {
                $this->bookings->releaseAll($player);
                $player->delete();
            });
        });
        User::where('import_id', $import->id)->whereNull('last_login_at')->whereDoesntHave('guardian.players')->get()->each->delete();
        if ($import->path) {
            Storage::disk('local')->delete($import->path);
        }
        $import->update(['undone_at' => now(), 'path' => null]);

        return ['kept' => $kept];
    }

    private function save(Import $import, array $row, ?MembershipPlan $plan, ?Programme $programme): void
    {
        $user = User::where('email', $row['email'])->first();
        if (! $user) {
            $mobile = $row['mobile'] && ! User::where('mobile', $row['mobile'])->exists() ? $row['mobile'] : null;
            $user = User::create([...$row['parent'], 'email' => $row['email'], 'mobile' => $mobile, 'role' => Role::Parent, 'import_id' => $import->id]);
            $user->guardian()->create($row['address']);
            $import->parents++;
        }
        $guardian = $user->guardian()->firstOrCreate();

        // Checked before, but someone may have added the player in the meantime.
        if ($this->accounts->findPlayer($guardian, $row['player']['first_name'], $row['player']['last_name'], $row['player']['date_of_birth'])) {
            $import->skipped++;

            return;
        }

        $player = $this->accounts->playerOf($guardian, [...$row['player'], 'import_id' => $import->id, ...($programme ? ['sport_id' => $programme->sport_id, 'location_id' => $programme->location_id] : [])]);
        $import->players++;

        if (! $plan) {
            return;
        }

        $membership = $player->membership()->create([
            'membership_plan_id' => $plan->id, 'plan_name' => $plan->name, 'price_pence' => $plan->price_pence, 'billing_type' => $plan->billing_type, 'session_limit' => $plan->session_limit,
            'level' => $programme?->level, 'starts_on' => $row['starts_on'], 'ends_on' => $row['ends_on'],
        ]);
        $import->memberships++;

        if ($membership->isRunning()) {
            $player->update(['stage' => Stage::Member]);
            if ($programme && $player->is_active) {
                $this->bookings->enrol($programme, $player, notify: false);
            }
        } else {
            $membership->update(['lapsed_at' => now()]);
            $player->update(['stage' => Stage::Lapsed]);
        }
    }

    /** @return list<list<string>> */
    private function read(UploadedFile $file): array
    {
        $isExcel = str_starts_with((string) file_get_contents($file->getRealPath(), length: 4), 'PK');
        $reader = $isExcel ? new XlsxReader(new XlsxOptions(SHOULD_PRESERVE_EMPTY_ROWS: true)) : new CsvReader($this->csvOptions($file));
        $rows = [];

        try {
            $reader->open($file->getRealPath());
            foreach ($reader->getSheetIterator() as $sheet) {
                foreach ($sheet->getRowIterator() as $row) {
                    $rows[] = array_map(fn (mixed $value) => $value instanceof \DateTimeInterface ? $value->format('Y-m-d') : trim((string) (is_scalar($value) ? $value : '')), $row->toArray());
                    if (count($rows) > self::MAX_ROWS + 2) {
                        throw ValidationException::withMessages(['file' => 'One file can have up to '.number_format(self::MAX_ROWS).' members. Please split it.']);
                    }
                }
                break;
            }
            $reader->close();
        } catch (ValidationException $e) {
            throw $e;
        } catch (\Throwable $e) {
            report($e);

            throw ValidationException::withMessages(['file' => 'This file could not be read. Please save it as CSV or Excel (.xlsx) and try again.']);
        }

        return $rows;
    }

    private function csvOptions(UploadedFile $file): CsvOptions
    {
        $start = (string) file_get_contents($file->getRealPath(), length: 4000);
        $line = strtok($start, "\n") ?: '';

        return new CsvOptions(
            // So the line numbers in the messages are the ones of the file.
            SHOULD_PRESERVE_EMPTY_ROWS: true,
            FIELD_DELIMITER: substr_count($line, ';') > substr_count($line, ',') ? ';' : ',',
            // Excel on Windows often saves CSV files in its own old character set.
            ENCODING: mb_check_encoding((string) file_get_contents($file->getRealPath()), 'UTF-8') ? 'UTF-8' : 'Windows-1252',
        );
    }

    /** @return array{0: list<array>, 1: list<array{line: int, name: string, message: string, skipped: bool}>} */
    private function examine(array $lines): array
    {
        [$columns, $first] = $this->columns($lines);
        $plans = MembershipPlan::all()->keyBy(fn (MembershipPlan $plan) => mb_strtolower($plan->name));
        $classes = Programme::where('kind', 'class')->where('weekly', true)->where('is_active', true)->get()->keyBy(fn (Programme $class) => mb_strtolower($class->name));
        $rows = $problems = $seen = [];

        foreach (array_slice($lines, $first, preserve_keys: true) as $index => $cells) {
            $value = fn (string $column) => isset($columns[$column]) ? trim($cells[$columns[$column]] ?? '') : '';
            if (implode('', $cells) === '') {
                continue;
            }

            $name = trim($value('first_name').' '.$value('last_name')) ?: 'No name';
            $note = function (string $message, bool $skipped = false) use (&$problems, $index, $name) {
                $problems[] = ['line' => $index + 1, 'name' => $name, 'message' => $message, 'skipped' => $skipped];
            };

            $born = $this->date($value('date_of_birth'));
            $isChild = $born && $born->isAfter(now()->subYears(18));
            $email = mb_strtolower($value('parent_email') ?: ($value('email') ?: ($isChild ? $value('emergency_email') : '')));
            $wrong = match (true) {
                $value('first_name') === '' || $value('last_name') === '' => 'The first or last name is missing.',
                ! $born || $born->isFuture() || $born->year < 1900 => $value('date_of_birth') === '' ? 'The date of birth is missing.' : "The date of birth \"{$value('date_of_birth')}\" is not a valid date.",
                $email === '' => 'There is no email address.',
                Validator::make(['email' => $email], ['email' => [new EmailAddress, 'max:255']])->fails() => "\"{$email}\" is not a valid email address.",
                isset($seen[$key = mb_strtolower("{$email}|{$name}|{$born->toDateString()}")]) => "The same player is already in line {$seen[$key]}.",
                default => null,
            };
            if ($wrong) {
                $note($wrong, true);

                continue;
            }
            $seen[$key] = $index + 1;

            $rows[] = $this->row($index + 1, $value, $note, $email, $born, $isChild, $plans, $classes);
        }

        return $this->againstDatabase($rows, $problems);
    }

    private function row(int $line, callable $value, callable $note, string $email, CarbonImmutable $born, bool $isChild, $plans, $classes): array
    {
        $limit = fn (string $column, int $length) => mb_substr($value($column), 0, $length) ?: null;
        $phone = function (string $column, bool $mobile = false) use ($value, $note) {
            $number = $value($column);
            // Excel drops the 0 at the start.
            $number = preg_match('/^7\d{9}$/', $number) ? "0{$number}" : $number;
            if ($number !== '' && ! Phone::isValid($number, $mobile)) {
                $note("The phone number \"{$number}\" is not valid and is left out.");

                return null;
            }

            return $number === '' ? null : Phone::normalise($number);
        };

        $plan = $value('plan') === '' ? null : $plans[mb_strtolower($value('plan'))] ?? null;
        $ends = $this->date($value('plan_end'));
        if ($value('plan') !== '' && ! $plan) {
            $note("There is no plan called \"{$value('plan')}\". The player is added without a membership.");
        } elseif ($plan && ! $ends) {
            $note('The last day of the plan is missing or not valid. The player is added without a membership.');
            $plan = null;
        }
        $starts = $this->date($value('plan_start'));
        if ($plan && (! $starts || $starts->gt($ends))) {
            $starts = $ends->addDay()->subMonthNoOverflow();
        }

        $class = $value('class') === '' ? null : $classes[mb_strtolower($value('class'))] ?? null;
        if ($value('class') !== '' && ! $class) {
            $note("There is no weekly class called \"{$value('class')}\".");
        } elseif ($class && ! $plan) {
            $note('Only members with a plan can join a class.');
        }

        $archived = in_array(mb_strtolower($value('archived')), ['y', 'yes', '1', 'true'], true);
        $gender = ['m' => 'male', 'f' => 'female', 'boy' => 'male', 'girl' => 'female'][mb_strtolower($value('gender'))] ?? mb_strtolower($value('gender'));
        $joined = $this->date($value('joined_on'));
        $contact = trim($value('emergency_first').' '.$value('emergency_last'));
        $parentFirst = $value('parent_first_name') ?: ($isChild ? $value('emergency_first') : '');
        $parentLast = $value('parent_last_name') ?: ($isChild ? $value('emergency_last') : '');

        return [
            'line' => $line, 'email' => $email, 'mobile' => $phone('mobile', true), 'known_parent' => false,
            'parent' => ['first_name' => mb_substr($parentFirst ?: $value('first_name'), 0, 80), 'last_name' => mb_substr($parentLast ?: $value('last_name'), 0, 80)],
            'address' => array_filter([
                'telephone' => $phone('telephone'), 'address_line_1' => mb_substr(trim($value('house').' '.$value('address_line_1')), 0, 120) ?: null, 'address_line_2' => $limit('address_line_2', 120),
                'town' => $limit('town', 80), 'county' => $limit('county', 80), 'postcode' => mb_strtoupper((string) $limit('postcode', 12)) ?: null,
            ]),
            'player' => [
                'first_name' => $limit('first_name', 80), 'last_name' => $limit('last_name', 80), 'date_of_birth' => $born->toDateString(), 'gender' => Gender::tryFrom($gender)->value ?? Gender::NotSaid->value,
                'legacy_membership_number' => $limit('membership_number', 60), 'joined_on' => ($joined && ! $joined->isFuture() ? $joined : now())->toDateString(), 'school_year' => $limit('school_year', 40),
                'emergency_name' => mb_substr($contact, 0, 120) ?: null, 'emergency_relationship' => $limit('emergency_relationship', 60), 'emergency_phone' => $phone('emergency_phone'),
                'notes' => in_array(mb_strtolower($value('medical')), ['', 'none', 'no', 'n/a'], true) ? null : mb_substr("Medical: {$value('medical')}", 0, 2000), 'is_active' => ! $archived,
            ],
            'plan' => $plan?->name, 'plan_id' => $plan?->id, 'starts_on' => $plan ? $starts->toDateString() : null, 'ends_on' => $plan ? $ends->toDateString() : null,
            'class' => $plan ? $class?->name : null, 'programme_id' => $plan ? $class?->id : null,
        ];
    }

    /** Leaves out players who are here already, and addresses that belong to the club. */
    private function againstDatabase(array $rows, array $problems): array
    {
        $users = collect(array_unique(array_column($rows, 'email')))->chunk(500)
            ->flatMap(fn ($emails) => User::whereIn('email', $emails)->with('guardian.players')->get())->keyBy('email');

        $rows = array_values(array_filter(array_map(function (array $row) use ($users, &$problems) {
            $user = $users[$row['email']] ?? null;
            $row['known_parent'] = $user !== null;
            $name = "{$row['player']['first_name']} {$row['player']['last_name']}";
            $known = $user?->guardian?->players->contains(fn (Player $player) => mb_strtolower($player->name) === mb_strtolower($name) && $player->date_of_birth->toDateString() === $row['player']['date_of_birth']);
            $wrong = match (true) {
                $user && $user->role !== Role::Parent => 'This email belongs to a coach or the club.',
                $known === true => 'This player is already here.',
                default => null,
            };
            if ($wrong) {
                $problems[] = ['line' => $row['line'], 'name' => $name, 'message' => $wrong, 'skipped' => true];

                return null;
            }

            return $row;
        }, $rows)));
        usort($problems, fn ($a, $b) => $a['line'] <=> $b['line']);

        return [$rows, $problems];
    }

    /** @return array{0: array<string, int>, 1: int} column => position, and where the members begin */
    private function columns(array $lines): array
    {
        $tidy = fn (string $text) => trim((string) preg_replace('/[^a-z0-9]+/', ' ', mb_strtolower($text)));
        $find = function (array $headings) {
            $columns = [];
            foreach (self::COLUMNS as $column => $names) {
                $position = array_find_key($headings, fn (string $heading) => in_array($heading, array_map(fn ($name) => mb_strtolower($name), $names), true));
                if ($position !== null) {
                    $columns[$column] = $position;
                }
            }

            return $columns;
        };

        $one = $find(array_map($tidy, $lines[0] ?? []));
        // The Coacha file spreads each heading over two rows.
        $both = isset($lines[1]) ? $find(array_map(fn ($position) => $tidy(($lines[0][$position] ?? '').' '.($lines[1][$position] ?? '')), range(0, max(count($lines[0]), count($lines[1])) - 1))) : [];
        [$columns, $first] = count($both) > count($one) && ! isset($one['first_name']) ? [$both, 2] : [$one, 1];

        foreach (['first_name' => 'First name', 'last_name' => 'Last name', 'date_of_birth' => 'Date of birth'] as $column => $label) {
            if (! isset($columns[$column])) {
                throw ValidationException::withMessages(['file' => "The column \"{$label}\" is missing. Please use the template."]);
            }
        }

        return [$columns, $first];
    }

    private function date(string $text): ?CarbonImmutable
    {
        foreach (['Y-m-d', 'd-m-Y', 'd/m/Y', 'd.m.Y'] as $format) {
            $date = \DateTimeImmutable::createFromFormat("!{$format}", $text);
            if ($date && $date->format($format) === $this->padded($text, $format)) {
                return CarbonImmutable::instance($date);
            }
        }

        return null;
    }

    /** "4/1/2027" is as good as "04/01/2027". */
    private function padded(string $text, string $format): string
    {
        return $format === 'Y-m-d' ? $text : (string) preg_replace_callback('/\b\d\b/', fn ($digit) => "0{$digit[0]}", $text);
    }
}
