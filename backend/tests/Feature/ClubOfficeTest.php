<?php

namespace Tests\Feature;

use App\Models\Banner;
use App\Models\Import;
use App\Models\Membership;
use App\Models\Payment;
use App\Models\Player;
use App\Models\Programme;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use OpenSpout\Reader\XLSX\Reader;
use Tests\TestCase;

/** Reports, export, import, banners and announcements. */
class ClubOfficeTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutDefer();
        Storage::fake('local');
        $this->travelTo(Carbon::parse('2027-01-11 09:00', 'Europe/London'));
        $this->seed();
        Mail::fake();
        $this->loginAs(User::where('email', config('club.demo_admin.email'))->sole());
    }

    private function file(string $text, string $name = 'members.csv'): UploadedFile
    {
        return UploadedFile::fake()->createWithContent($name, $text);
    }

    private function check(string $text): array
    {
        return $this->post('/api/admin/imports', ['file' => $this->file($text)], ['Accept' => 'application/json'])->assertCreated()->json('data');
    }

    public function test_the_report_counts_the_period(): void
    {
        $month = $this->getJson('/api/admin/reports?unit=month&date=2027-01-20')->assertOk()->assertJsonPath('data.label', 'January 2027')->assertJsonPath('data.next', null)->assertJsonPath('data.previous', '2026-12-01')->json('data');
        $this->assertCount(12, $month['chart']);
        $this->assertSame($month['figures']['payments']['received_pence'], $month['chart'][11]['received_pence']);
        $this->assertSame([9, 2, 0], array_slice(array_values($month['figures']['trials']), 0, 3));
        $this->assertSame([1, 1, 1, 0], array_slice(array_values($this->getJson('/api/admin/reports?unit=month&date=2026-12-30')->json('data.figures.trials')), 0, 4));
        $this->assertSame([1, 1, 1, 0], array_values($month['figures']['enquiries']));
        $this->assertSame(Membership::count(), array_sum(array_column($month['now']['states'], 'count')));

        foreach (['day' => ['Monday 11 January 2027', 14], 'week' => ['11 January to 17 January 2027', 12], 'year' => ['2027', 5]] as $unit => [$label, $count]) {
            $this->getJson("/api/admin/reports?unit={$unit}")->assertOk()->assertJsonPath('data.label', $label)->assertJsonCount($count, 'data.chart');
        }
        $this->getJson('/api/admin/reports?unit=decade')->assertUnprocessable();
    }

    public function test_a_payment_after_midnight_in_summer_counts_for_the_right_day(): void
    {
        $this->travelTo(Carbon::parse('2027-07-02 00:30', 'Europe/London'));
        Payment::where('status', 'paid')->first()->update(['paid_at' => now()]);
        $this->getJson('/api/admin/reports?unit=day')->assertJsonPath('data.from', '2027-07-02')->assertJsonPath('data.figures.payments.received', 1);
        $this->getJson('/api/admin/reports?unit=month&date=2027-06-10')->assertJsonPath('data.figures.payments.received', 0);
    }

    public function test_lists_become_files(): void
    {
        Player::where('first_name', 'Ella')->sole()->update(['last_name' => '=HYPERLINK("x")']);
        $csv = $this->get('/api/admin/export/members?format=csv&state=active')->assertOk()->streamedContent();
        $this->assertStringContainsString("'=HYPERLINK", $csv);
        $this->assertStringNotContainsString('Dana', $csv);
        $this->assertCount(1 + $this->getJson('/api/admin/memberships?state=active')->json('meta.total'), array_filter(explode("\n", $csv)));

        foreach (['bookings' => 'Booking ID', 'payments' => 'Payment ID'] as $list => $first) {
            $path = tempnam(sys_get_temp_dir(), 'x');
            file_put_contents($path, $this->get("/api/admin/export/{$list}?format=xlsx")->assertOk()->streamedContent());
            $reader = new Reader;
            $reader->open($path);
            foreach ($reader->getSheetIterator() as $sheet) {
                $rows = array_map(fn ($row) => $row->toArray(), iterator_to_array($sheet->getRowIterator()));
            }
            $this->assertSame($first, $rows[1][0]);
            $this->assertCount(1 + $this->getJson("/api/admin/{$list}")->json('meta.total'), $rows);
            unlink($path);
        }
        $this->getJson('/api/admin/export/parents?format=csv')->assertNotFound();
        $this->getJson('/api/admin/export/members')->assertUnprocessable();
    }

    public function test_members_are_checked_imported_invited_and_taken_back(): void
    {
        $template = $this->get('/api/admin/imports/template')->assertOk()->streamedContent();
        $heading = ltrim(strtok($template, "\n"), "\u{FEFF}");
        $this->assertSame([1, 0], [($first = $this->check($template))['total'], $first['skipped']]);

        $columns = str_getcsv($heading, escape: '');
        $row = fn (array $values) => implode(',', array_map(fn (string $column) => $values[$column] ?? '', $columns));
        $good = ['First name' => 'Tom', 'Last name' => 'Reed', 'Date of birth' => '4/1/2017', 'Gender' => 'M', 'Parent email' => 'reed@example.com', 'Parent first name' => 'Sue', 'Parent last name' => 'Reed', 'Mobile' => '07700900881', 'Plan' => 'junior tots plan', 'Plan start' => '01/01/2027', 'Plan end' => '31/01/2027', 'Class' => 'Junior Beginners', 'Membership number' => 'OLD-7'];
        // A file that nobody imports is gone the next day.
        $path = Import::findOrFail($first['id'])->path;
        $this->travel(25)->hours();
        $this->artisan('club:hourly')->assertSuccessful();
        Storage::disk('local')->assertMissing($path);
        Mail::fake();

        $before = [User::count(), Player::count()];
        $checked = $this->check(implode("\n", [
            $heading, $row($good), $row([...$good, 'First name' => 'Una', 'Mobile' => '', 'Class' => '', 'Plan end' => '30/11/2026', 'Plan start' => '01/11/2026']), $row($good), '',
            $row([...$good, 'First name' => 'Vic', 'Date of birth' => '31/02/2017']), $row([...$good, 'First name' => 'Wes', 'Parent email' => 'nonsense']), $row([...$good, 'First name' => 'Xia', 'Plan' => 'Gold', 'Class' => '']),
            $row(['First name' => 'Leo', 'Last name' => 'Morgan', 'Date of birth' => Player::where('first_name', 'Leo')->sole()->date_of_birth->format('d/m/Y'), 'Parent email' => 'alex.morgan@example.com']),
        ]));
        $this->assertSame([3, 4, 1, 2], [$checked['total'], $checked['skipped'], $checked['parents'], $checked['memberships']]);
        $this->assertSame([4, 6, 7, 8, 9], array_column($checked['problems'], 'line'));
        $this->assertSame($before, [User::count(), Player::count()], 'Checking saves nothing.');

        $done = $this->postJson("/api/admin/imports/{$checked['id']}/step")->assertOk()->assertJsonPath('data.is_finished', true)->json('data');
        $this->assertSame([1, 3, 2, 1], [$done['parents'], $done['players'], $done['memberships'], $done['to_invite']]);
        $this->postJson("/api/admin/imports/{$checked['id']}/step")->assertConflict();
        $tom = Player::where('first_name', 'Tom')->sole();
        $una = Player::where('first_name', 'Una')->sole();
        $this->assertSame(['active', 'expired', 'OLD-7', $tom->guardian_id], [$tom->membership->state()->value, $una->membership->state()->value, $tom->legacy_membership_number, $una->guardian_id]);
        $this->assertGreaterThan(0, $tom->bookings()->live()->count());
        Mail::assertNothingSent();

        // An announcement does not reach people who have not been invited.
        $before = $this->postJson('/api/admin/announcements', ['title' => 'Hi', 'body' => 'All', 'audience' => 'everyone'])->assertCreated()->json('data.recipients');
        $this->postJson("/api/admin/imports/{$checked['id']}/invite")->assertOk()->assertJsonPath('data.waiting', 0);
        Mail::assertSentCount(1);
        $this->assertSame($before + 1, $this->postJson('/api/admin/announcements', ['title' => 'Hi', 'body' => 'All', 'audience' => 'everyone'])->json('data.recipients'));

        $this->postJson("/api/admin/imports/{$checked['id']}/undo")->assertOk()->assertJsonPath('data.kept', 0);
        $this->assertSame([0, 0], [User::where('email', 'reed@example.com')->count(), Player::whereIn('first_name', ['Tom', 'Una', 'Xia'])->count()]);
        $this->postJson("/api/admin/imports/{$checked['id']}/undo")->assertConflict();
        $class = Programme::where('name', 'Junior Beginners')->sole();
        $class->sessions->each(fn ($session) => $this->assertSame($session->bookings()->live()->count(), $session->seats_taken));
    }

    public function test_wrong_files_are_refused(): void
    {
        $send = fn (UploadedFile $file) => $this->post('/api/admin/imports', ['file' => $file], ['Accept' => 'application/json']);
        $send($this->file("Name,Age\nTom,4"))->assertJsonValidationErrors('file');
        $send($this->file(''))->assertJsonValidationErrors('file');
        $send($this->file("PK\x03\x04 broken", 'members.xlsx'))->assertJsonValidationErrors('file');
        $this->assertSame(0, Import::count());
    }

    public function test_banners_show_on_their_days(): void
    {
        $this->postJson('/api/admin/banners', ['title' => '', 'link' => 'javascript:alert(1)', 'is_active' => true])->assertJsonValidationErrors(['title', 'link']);
        $banner = $this->postJson('/api/admin/banners', ['title' => 'Easter camp', 'text' => 'Four days', 'link' => 'https://example.com/camp', 'starts_on' => '2027-01-12', 'ends_on' => '2027-01-13', 'is_active' => true])->assertCreated()->assertJsonPath('data.status', 'Planned')->json('data');
        $this->post("/api/admin/banners/{$banner['id']}/image", ['image' => UploadedFile::fake()->create('a.pdf', 10)], ['Accept' => 'application/json'])->assertJsonValidationErrors('image');
        $image = $this->post("/api/admin/banners/{$banner['id']}/image", ['image' => UploadedFile::fake()->image('a.jpg', 900, 900)], ['Accept' => 'application/json'])->assertOk()->json('data.image_url');
        $this->assertSame([1200, 600], array_slice(getimagesizefromstring($this->get($image)->assertOk()->streamedContent()), 0, 2));

        $parent = User::where('email', 'alex.morgan@example.com')->sole();
        $titles = fn () => array_column($this->loginAs($parent)->getJson('/api/overview')->assertOk()->json('data.banners'), 'title');
        $this->assertNotContains('Easter camp', $titles());
        $this->travelTo(Carbon::parse('2027-01-13 23:30', 'Europe/London'));
        $this->assertContains('Easter camp', $titles());
        $this->travelTo(Carbon::parse('2027-01-14 00:10', 'Europe/London'));
        $this->assertNotContains('Easter camp', $titles());

        $this->loginAs(User::where('email', config('club.demo_admin.email'))->sole());
        $path = Banner::find($banner['id'])->image_path;
        $this->deleteJson("/api/admin/banners/{$banner['id']}")->assertOk();
        Storage::disk('local')->assertMissing($path);
    }

    public function test_an_announcement_reaches_the_right_families(): void
    {
        $this->postJson('/api/admin/announcements', ['title' => 'Hi', 'body' => 'x', 'audience' => 'class'])->assertJsonValidationErrors('programme_id');
        $class = Programme::where('name', 'Junior Performance')->sole();
        $this->postJson('/api/admin/announcements', ['title' => 'Match on Sunday', 'body' => 'Bring water.', 'audience' => 'class', 'programme_id' => $class->id])->assertCreated()->assertJsonPath('data.recipients', 1);
        $this->assertTrue(User::where('email', 'morgan.price@example.com')->sole()->notices()->where('title', 'Match on Sunday')->exists());
        $this->postJson('/api/admin/announcements', ['title' => 'Members', 'body' => 'x', 'audience' => 'members'])->assertCreated();
        $this->assertFalse(User::where('email', 'jordan.bennett@example.com')->sole()->notices()->where('title', 'Members')->exists());
        $this->getJson('/api/admin/announcements')->assertJsonPath('data.1.audience', 'Junior Performance');
        $this->postJson('/api/admin/announcements', ['title' => 'x', 'body' => 'x', 'audience' => 'class', 'programme_id' => Programme::where('name', 'Mini Tennis Reds')->value('id')])->assertUnprocessable()->assertJsonPath('code', 'nobody');
    }
}
