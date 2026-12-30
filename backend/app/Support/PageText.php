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
    public static function html(string $text): HtmlString
    {
        $html = '';

        foreach (preg_split('/\R\s*\R/', trim($text)) as $block) {
            $lines = preg_split('/\R/', $block);

            if (count($lines) > 1 && mb_strlen($lines[0]) <= 80 && ! preg_match('/^- |[.,:;]$/', $lines[0])) {
                $html .= '<h2>'.self::line(array_shift($lines)).'</h2>';
            }

            $list = false;
            foreach ($lines as $line) {
                $isItem = str_starts_with($line, '- ');
                if ($isItem !== $list) {
                    $html .= $isItem ? '<ul>' : '</ul>';
                    $list = $isItem;
                }
                $html .= $isItem ? '<li>'.self::line(substr($line, 2)).'</li>' : '<p>'.self::line($line).'</p>';
            }
            $html .= $list ? '</ul>' : '';
        }

        return new HtmlString($html);
    }

    /** Email addresses become links. */
    private static function line(string $text): string
    {
        return preg_replace('/[\w.+-]+@[\w-]+(\.[\w-]+)+/', '<a href="mailto:$0">$0</a>', e($text));
    }
}
