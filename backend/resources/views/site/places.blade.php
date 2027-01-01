{{-- The locations from the Admin Panel, each with a map. --}}
<ul class="places">
    @foreach ($places as $place)
        <li>
            @include('site.icon', ['name' => 'pin'])
            <div>
                <h3><a href="https://www.google.com/maps/search/?api=1&amp;query={{ urlencode($place->name.' '.$place->address) }}">{{ $place->name }}</a></h3>
                <p>{{ $place->address }}</p>
                <p class="go">Open in Google Maps</p>
            </div>
        </li>
    @endforeach
</ul>
