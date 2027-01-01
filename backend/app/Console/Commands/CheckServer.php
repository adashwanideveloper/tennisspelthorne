<?php

namespace App\Console\Commands;

use App\Enums\Role;
use App\Models\MembershipPlan;
use App\Models\Setting;
use App\Models\User;
use App\Services\Backups;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Throwable;

/** What people forget when a website goes live. It only looks, and changes nothing. */
#[Signature('club:check')]
#[Description('Is this server ready for real families? Lists what is still missing')]
class CheckServer extends Command
{
    private int $missing = 0;

    public function handle(Backups $backups): int
    {
        $this->missing = 0;
        $url = rtrim((string) config('app.url'), '/');

        $this->section('Server');
        $this->must('Live mode', app()->isProduction(), 'Set APP_ENV=production in .env');
        $this->must('Error details are hidden', ! config('app.debug'), 'Set APP_DEBUG=false in .env');
        $this->must('Address uses https', str_starts_with($url, 'https://'), "APP_URL is {$url}");
        $answers = $this->answers("{$url}/api/health", '"ok"');
        $this->must('Website answers', $answers, "{$url}/api/health does not answer. Check the domain, the certificate and that it points to backend/public");
        $this->must('.env cannot be downloaded', $answers && ! $this->answers("{$url}/.env", 'APP_KEY'), $answers ? 'The domain has to point to backend/public, not to backend' : 'Not known until the website answers');
        $this->must('Files can be saved', is_writable(storage_path('app/private')) && is_writable(storage_path('logs')) && is_writable(base_path('bootstrap/cache')), 'The web server needs to write in storage and bootstrap/cache');

        $this->section('Data');
        $this->must('Database is up to date', $this->migrated(), 'Run: php artisan migrate --force');
        $this->must('There is an Admin with full access', User::where('role', Role::Admin)->where('is_active', true)->whereRelation('staffRole', 'is_full', true)->exists(), 'Run: php artisan admin:create');
        $this->must('Admin passwords are safe', ! User::where('role', Role::Admin)->get()->contains(fn (User $admin) => Hash::check('123456789', $admin->password) || Hash::check('password', $admin->password)), 'An Admin still uses the demo password. Run: php artisan admin:create');
        $this->must('No demo accounts', User::where('email', 'like', '%@example.com')->doesntExist(), 'Start with an empty database: delete the uploaded database.sqlite, or run php artisan migrate:fresh --seed --force before there is real data');
        $this->must('Plans are on sale', MembershipPlan::onSale()->exists(), 'Run: php artisan db:seed --force');
        $this->must('The club has an email address', filled(Setting::contact()['email']), 'Fill it in under Website and app texts');

        $this->section('Every day');
        $last = Cache::get('club.hourly');
        $this->must('Reminders and renewals run', $last && Carbon::parse($last)->gt(now()->subHours(2)), 'Add the cron job from the README, and wait an hour'.($last ? ". Last run: {$last}" : ''));
        $this->must('Emails are sent', ! in_array(config('mail.default'), ['log', 'array'], true) && ! str_ends_with((string) config('mail.from.address'), '@example.com'), 'Fill in the MAIL_ lines in .env. Without them nobody gets a login code');
        $newest = $backups->all()->first();
        $days = ['daily' => 2, 'weekly' => 8, 'monthly' => 32][config('club.backup.every')] ?? null;
        $this->must('There is a fresh backup', $newest && (! $days || filemtime($newest) > now()->subDays($days)->timestamp), 'Run: php artisan backup:make, then php artisan backup:restore --test');
        $this->must('Backups are locked', filled(config('club.backup.password')), 'Set BACKUP_PASSWORD in .env and keep a copy somewhere else');

        $this->section('Payments and logins');
        $key = (string) config('services.stripe.secret');
        $this->must('Real card payments', str_starts_with($key, 'sk_live_') || str_starts_with($key, 'rk_live_'), $key === '' ? 'STRIPE_SECRET is empty, so families can only pay at the club' : 'STRIPE_SECRET is a test key, so no money moves');
        if ($key !== '') {
            $this->must('Stripe reports back', filled(config('services.stripe.webhook_secret')), 'STRIPE_WEBHOOK_SECRET is empty, so renewals and refunds are not noticed');
        }
        $this->should('Login with Google', filled(config('services.google.client_id')), 'Optional, see docs/GO-LIVE.md');
        $this->should('Sign in with Apple', filled(config('services.apple.client_id')), 'Optional. Apple asks for it when Google is on');
        $app = Setting::app();
        $this->should('The app can be downloaded', filled($app['ios']) && filled($app['android']), 'Paste the links of the App Store and Google Play in the Admin Panel under Website and app texts. Registered families log in only there');
        $this->should('Codes by text message', config('services.sms.driver') === 'twilio', 'Optional, codes by email always work');

        $this->newLine();
        $this->missing ? $this->error(" {$this->missing} to do before real families use it. ") : $this->info('Ready for real families.');

        return $this->missing ? self::FAILURE : self::SUCCESS;
    }

    private function section(string $title): void
    {
        $this->newLine();
        $this->line("<options=bold>{$title}</>");
    }

    private function must(string $what, bool $fine, string $help): void
    {
        $this->show($what, $fine, $help, '<fg=red>TO DO</>');
        $this->missing += $fine ? 0 : 1;
    }

    private function should(string $what, bool $fine, string $help): void
    {
        $this->show($what, $fine, $help, '<fg=yellow>LATER</>');
    }

    private function show(string $what, bool $fine, string $help, string $word): void
    {
        $this->line('  '.($fine ? '<fg=green>OK</>   ' : $word)."  {$what}");
        if (! $fine) {
            $this->line("         {$help}");
        }
    }

    private function answers(string $url, string $with): bool
    {
        try {
            return str_contains(Http::timeout(8)->get($url)->body(), $with);
        } catch (Throwable) {
            return false;
        }
    }

    private function migrated(): bool
    {
        try {
            DB::table('users')->exists();

            return Artisan::call('migrate:status', ['--pending' => true]) === 0 && ! str_contains(Artisan::output(), 'Pending');
        } catch (Throwable) {
            return false;
        }
    }
}
