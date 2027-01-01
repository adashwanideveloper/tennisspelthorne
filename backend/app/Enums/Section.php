<?php

namespace App\Enums;

/**
 * The parts of the Admin Panel a role can have access to. Every Admin route belongs to one of them (see routes/api.php),
 * and the pages and menu in backend/admin use the same names.
 */
enum Section: string
{
    case Schedule = 'schedule';
    case Bookings = 'bookings';
    case People = 'people';
    case Coaches = 'coaches';
    case Import = 'import';
    case Members = 'members';
    case Payments = 'payments';
    case Plans = 'plans';
    case Orders = 'orders';
    case Requests = 'requests';
    case News = 'news';
    case Content = 'content';
    case Forms = 'forms';
    case Reports = 'reports';
    case Lists = 'lists';

    /** @return array{group: string, label: string, see: ?string, change: ?string} what the role may do, null when that level makes no sense */
    public function facts(): array
    {
        [$group, $label, $see, $change] = match ($this) {
            self::Schedule => ['Schedule', 'Calendar, classes and trials', 'All dates, classes and trials', 'Add and edit classes, change or cancel a date'],
            self::Bookings => ['Schedule', 'Bookings and trial results', 'Who is booked, attendance, results and emergency contacts', 'Mark attendance, save results, cancel bookings, add members to classes'],
            self::People => ['People', 'Parents and players', 'Contact details, notes and emergency contacts', 'Add, edit and switch off parents and players'],
            self::Coaches => ['People', 'Coaches', 'Coaches and their contact details', 'Add, edit and switch off coaches'],
            self::Import => ['People', 'Import members', null, 'Bring members over from a file, invite them or take the import back'],
            self::Members => ['Memberships', 'Members', 'The membership of each player', 'Give, renew, change and cancel memberships, also when paid at the club'],
            self::Payments => ['Memberships', 'Payments', 'All payments and receipts', 'Mark payments as paid, refund and cancel them'],
            self::Plans => ['Memberships', 'Plans', 'Plans and prices', 'Add plans and change prices'],
            self::Orders => ['Memberships', 'Sold on the website', 'Membership forms from the website, with medical notes', 'Change their status'],
            self::Requests => ['Website and app', 'Free session requests', 'Requests from new players', 'Change status and notes'],
            self::News => ['Website and app', 'Banners and messages', 'Banners and sent messages', 'Change banners and send messages to families'],
            self::Content => ['Website and app', 'Website and app texts', 'Texts and contact details', 'Change texts and contact details'],
            self::Forms => ['Website and app', 'Website forms and keys', 'Links and code for other websites', 'Make, renew and switch off keys'],
            self::Reports => ['Reports', 'Reports', 'Numbers and charts, with the income', null],
            self::Lists => ['Settings', 'Sports and locations', 'The lists of sports and locations', 'Add and change sports and locations'],
        };

        return compact('group', 'label', 'see', 'change');
    }
}
