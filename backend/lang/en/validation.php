<?php

// Friendlier wording for the messages people see most. Everything else uses Laravel's own text.
return [
    'required' => 'Please fill in the :attribute.',
    'accepted' => 'Please accept the :attribute.',
    'email' => 'Enter a valid email address.',
    'date' => 'Enter a valid date.',
    'date_format' => 'Enter a valid date.',
    'integer' => 'Enter a whole number.',
    'image' => 'Choose a photo file.',
    'max' => [
        'string' => 'Keep the :attribute under :max characters.',
        'file' => 'Choose a smaller file, up to :max KB.',
    ],
    'min' => [
        'string' => 'Use at least :min characters.',
        'numeric' => 'Enter :min or more.',
    ],
    'attributes' => [
        'email' => 'email address',
        'mobile' => 'mobile number',
        'price_pence' => 'price',
        'validity_count' => 'number',
    ],
];
