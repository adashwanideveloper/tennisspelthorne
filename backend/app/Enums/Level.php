<?php

namespace App\Enums;

/** The training level of a class, and the level a coach gives after a trial. */
enum Level: string
{
    case Beginner = 'beginner';
    case Improver = 'improver';
    case Intermediate = 'intermediate';
    case Advanced = 'advanced';

    public function label(): string
    {
        return ucfirst($this->value);
    }
}
