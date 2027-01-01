@php
    $list = fn (string $key) => array_combine(config("site.{$key}"), config("site.{$key}"));
    $programme = is_string(request('programme')) ? request('programme') : config('site.programmes.0');
@endphp
<form method="post" action="{{ $action }}">
    @csrf
    <p class="trap" aria-hidden="true"><label>Leave this empty <input name="website" tabindex="-1" autocomplete="off"></label></p>
    <div class="part">
        @include('site.choices', ['name' => 'programme', 'label' => 'What would you like to try?', 'options' => $list('programmes'), 'value' => $programme])
        @include('site.choices', ['name' => 'experience', 'label' => 'Your experience', 'options' => $list('experience')])
        @include('site.choices', ['name' => 'days', 'label' => 'Most convenient days', 'options' => $list('days'), 'many' => true, 'short' => true])
    </div>
    <div class="part">
        <div class="pair names">
            @include('site.field', ['name' => 'first_name', 'label' => 'First name', 'example' => 'Anna', 'auto' => 'given-name'])
            @include('site.field', ['name' => 'last_name', 'label' => 'Last name', 'example' => 'Smith', 'auto' => 'family-name'])
        </div>
        <div class="pair">
            @include('site.field', ['name' => 'email', 'label' => 'Email', 'type' => 'email', 'example' => 'name@example.com', 'auto' => 'email'])
            @include('site.field', ['name' => 'phone', 'label' => 'Mobile phone', 'type' => 'tel', 'example' => '07700 900123', 'auto' => 'tel'])
        </div>
        @include('site.field', ['name' => 'message', 'label' => 'Any other relevant information?', 'type' => 'textarea', 'example' => 'For example: the age of your child, or an injury we should know about', 'optional' => true])
        @include('site.field', ['name' => 'heard_from', 'label' => 'How did you hear about us?', 'example' => 'For example: a friend, Google, school', 'optional' => true])
        <button class="button">Send my request</button>
        <p class="hint">We use these details to arrange your session. See our <a href="{{ route('site.page', 'privacy-policy') }}" target="_blank">privacy policy</a>.</p>
    </div>
</form>
