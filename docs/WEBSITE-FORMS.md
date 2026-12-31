# Put the club's forms on another website

There are three forms: **free session enquiry**, **membership** and **class or trial booking**. All three save directly in the Admin Panel.

First make a key: **Admin Panel > Website forms and keys > Add a key**. Give it the name of the website and, if you like, the addresses it may be used on. The key is shown once. You can renew or stop it at any time; an old key stops working at once.

Replace `https://YOUR-DOMAIN` with the address of the club's platform.

## Way 1: a link

Nothing to install. Put one of these behind a button:

| Form | Link |
| --- | --- |
| Free session | `https://YOUR-DOMAIN/embed/enquiry?key=sct_...` |
| Booking | `https://YOUR-DOMAIN/embed/booking?key=sct_...` |
| Membership, all plans | `https://YOUR-DOMAIN/embed/membership?key=sct_...` |
| Membership, one plan | `https://YOUR-DOMAIN/embed/membership/junior-tots-plan?key=sct_...` |

## Way 2: the form inside a page

Paste this where the form should appear. In WordPress, use a "Custom HTML" block. The form sets its own height.

```html
<div data-spelthorne-form="booking" data-key="sct_..."></div>
<script src="https://YOUR-DOMAIN/embed.js" async></script>
```

`data-spelthorne-form` is `enquiry`, `booking` or `membership`. For one plan, add `data-plan="junior-tots-plan"`. The Admin Panel writes this code for you.

## Way 3: your own form, with the API

For a developer who wants their own design.

- Address: `https://YOUR-DOMAIN/api/forms/...`
- Header on every request: `X-Api-Key: sct_...` and `Accept: application/json`
- Answers are JSON, with the result in `data`.
- A key used in a browser can be read by visitors. Enter the website's address with the key, so browsers on other websites are refused. Better: call the API from your server.

| Request | What it does |
| --- | --- |
| `GET /options` | Choices for the fields, and the plans with their `id` |
| `GET /sessions?kind=trial` | Dates that can be booked. `kind` is `trial`, `class`, or left out for both |
| `POST /enquiry` | Free session enquiry |
| `POST /membership` | Membership. The answer has a `payment_url` |
| `POST /booking` | Booking. The answer has a `payment_url` when there is something to pay |
| `POST /booking/code`, `POST /booking/verify` | For families with an account, see below |

Dates are written `2018-05-14`. Yes/no fields are `true` or `false`. Phone numbers have to be UK numbers.

**Enquiry**: `programme`, `first_name`, `last_name`, `email`, `phone`, `experience`, `days` (a list), and if you like `message` and `heard_from`. Take the choices from `/options`.

```bash
curl https://YOUR-DOMAIN/api/forms/enquiry \
  -H "X-Api-Key: sct_..." -H "Accept: application/json" -H "Content-Type: application/json" \
  -d '{"programme":"Junior tennis","first_name":"Alex","last_name":"Example","email":"alex@example.com","phone":"07700 900123","experience":"None","days":["Mondays"]}'
```

**Membership**: `plan_id`, `first_name`, `last_name`, `gender`, `date_of_birth`, `email`, `phone`, `emergency_name`, `emergency_phone`, `medical` ("none" if there is nothing), `terms` (has to be `true`). For a child also `guardian_name`. If you like: `school_year`, `home_phone`, `starts_on`, `photo_consent`, `marketing_consent`, `lta_registration`.

**Booking for a new family**: `session_id`, `for` (`child` or `me`), `first_name`, `last_name`, `email`, `phone`, `date_of_birth`, `gender`, `emergency_name`, `emergency_phone`, `terms` (has to be `true`). For a child also `child_first_name` and `child_last_name`. If you like: `experience`.

**Booking for a family with an account**:

1. `POST /booking/code` with `login` (email or mobile). The family gets a 6-digit code.
2. `POST /booking/verify` with `login`, `code` and `session_id`. The answer has a `member_pass` and the `players`, each with its price, or a `problem` that says why it cannot be booked.
3. `POST /booking` with `session_id`, `member_pass` and `player_id`.

**Payment**: send the visitor to `payment_url`. The booking or membership counts as paid when the money has arrived, not when the form was sent.

**Errors**

| Status | Meaning |
| --- | --- |
| `401` | The key is missing, wrong or stopped |
| `403` | The key is not allowed on this website |
| `409` | Not possible any more, for example the session is full. Show `message` |
| `422` | Something is missing or wrong. `errors` has a text for each field |
| `429` | Too many requests. Wait a minute |
