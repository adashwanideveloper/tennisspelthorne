<?php

namespace App\Enums;

enum Attendance: string
{
    case Present = 'present';
    case Absent = 'absent';
    case Cancelled = 'cancelled';
}
