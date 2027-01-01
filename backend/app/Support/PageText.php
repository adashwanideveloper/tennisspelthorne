<?php

namespace App\Support;

use Illuminate\Support\HtmlString;

/**
 * Turns the plain text an Admin types into safe HTML. The app follows the same rules in
 * mobile/src/components/PageBody.tsx: an empty line starts a new paragraph, a short first line
 * above more text is its heading, and lines that start with "- " are a list.
 */
class PageText
{
    /**
     * The text cut at its headings, for pages that show each part as a block of its own.
     *
     * @return list<array{title: ?string, html: HtmlString}>
     */
    public static function parts(string $text): array
    {
        $parts = [];

        foreach (self::blocks($text) as [$title, $lines]) {
            if ($title !== null || $parts === []) {
                $parts[] = ['title' => $title, 'html' => ''];
            }
            $parts[array_key_last($parts)]['html'] .= self::lines($lines);
        }

        return array_map(fn (array $part) => [...$part, 'html' => new HtmlString($part['html'])], $parts);
    }

    public static function html(string $text): HtmlString
    {
        $html = '';

        foreach (self::blocks($text) as [$title, $lines]) {
            $html .= ($title === null ? '' : '<h2>'.self::line($title).'</h2>').self::lines($lines);
        }

        return new HtmlString($html);
    }

    /** @return list<array{0: ?string, 1: list<string>}> the heading and the lines below it */
    private static function blocks(string $text): array
    {
        return array_map(function (string $block) {
            $lines = preg_split('/\R/', $block);
            $hasTitle = count($lines) > 1 && mb_strlen($lines[0]) <= 80 && ! preg_match('/^- |[.,:;]$/', $lines[0]);

            return [$hasTitle ? array_shift($lines) : null, $lines];
        }, preg_split('/\R\s*\R/', trim($text)));
    }

    private static function lines(array $lines): string
    {
        $html = '';
        $list = false;

        foreach ($lines as $line) {
            $isItem = str_starts_with($line, '- ');
            if ($isItem !== $list) {
                $html .= $isItem ? '<ul>' : '</ul>';
                $list = $isItem;
            }
            $html .= $isItem ? '<li>'.self::line(substr($line, 2)).'</li>' : '<p>'.self::line($line).'</p>';
        }

        return $html.($list ? '</ul>' : '');
    }

    /** Email addresses become links. */
    private static function line(string $text): string
    {
        return preg_replace('/[\w.+-]+@[\w-]+(\.[\w-]+)+/', '<a href="mailto:$0">$0</a>', e($text));
    }
}
