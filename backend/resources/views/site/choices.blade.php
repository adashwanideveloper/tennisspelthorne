{{-- A question with a few answers to pick from, as buttons in a row. --}}
@php
    $many ??= false; $short ??= false;
    $chosen = (array) old($name, $value ?? []);
@endphp
<fieldset class="field">
    <legend>{{ $label }}</legend>
    <div @class(['choices', 'short' => $short])>
        @foreach ($options as $key => $text)
            <label><input type="{{ $many ? 'checkbox' : 'radio' }}" name="{{ $name }}{{ $many ? '[]' : '' }}" value="{{ $key }}" @if ($short) aria-label="{{ $text }}" @endif @checked(in_array((string) $key, $chosen, true)) @required(! $many)><span>{{ $short ? mb_substr($text, 0, 3) : $text }}</span></label>
        @endforeach
    </div>
    @error($name)<p class="error">{{ $message }}</p>@enderror
</fieldset>
