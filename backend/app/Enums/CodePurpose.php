<?php

namespace App\Enums;

enum CodePurpose: string
{
    case Register = 'register';
    case ResetPassword = 'reset_password';
    case ChangeEmail = 'change_email';
    /** Instead of a password. */
    case Login = 'login';
    /** Existing members on the booking form of the website. */
    case Booking = 'booking';
}
